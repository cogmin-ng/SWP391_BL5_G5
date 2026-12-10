package com.swp391.jlpt.classes;

import static com.swp391.jlpt.classes.ClassRules.conflict;
import static com.swp391.jlpt.classes.ClassRules.futureDate;
import static com.swp391.jlpt.classes.ClassRules.invalid;
import static com.swp391.jlpt.classes.ClassRules.notFound;
import static com.swp391.jlpt.classes.ClassRules.optional;
import static com.swp391.jlpt.classes.ClassRules.params;
import static com.swp391.jlpt.classes.ClassRules.required;

import com.swp391.jlpt.account.AccountAccess;
import jakarta.servlet.http.HttpServletRequest;
import java.time.OffsetDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@Profile("platform")
@RestController
@RequestMapping("/api/v1/classes")
class AssignmentController {
    private static final Map<String, String> SET_KIND = Map.of("KANA_SET", "KANA", "KANJI_SET", "KANJI", "GRAMMAR_SET", "GRAMMAR");
    private static final String ASSIGNMENT_PATH = "/{classroomId}/assignments/{assignmentId}";
    private final AccountAccess accounts;
    private final ClassroomAccess classes;
    private final AssignmentProgress progress;
    private final GeneratedExam generatedExam;
    private final AssignmentNotifications notices;
    private final NamedParameterJdbcTemplate jdbc;

    AssignmentController(AccountAccess accounts, ClassroomAccess classes, AssignmentProgress progress,
            GeneratedExam generatedExam, AssignmentNotifications notices, NamedParameterJdbcTemplate jdbc) {
        this.accounts = accounts;
        this.classes = classes;
        this.progress = progress;
        this.generatedExam = generatedExam;
        this.notices = notices;
        this.jdbc = jdbc;
    }

    @GetMapping("/options")
    List<Map<String, Object>> choices(HttpServletRequest request, @RequestParam String kind, @RequestParam(defaultValue = "") String q) {
        classes.teacher(accounts.require(request));
        q = q.strip();
        if (q.length() > 100) {
            throw invalid("Từ khóa tìm bài dài quá 100 ký tự.");
        }
        if ("EXAM".equals(kind) || "GENERATED_EXAM".equals(kind)) {
            return jdbc.queryForList("""
                SELECT exam_id AS id, title AS label, level_code FROM exam
                WHERE status = 'PUBLISHED' AND strpos(lower(title), lower(:q)) > 0
                ORDER BY level_code, title, exam_id LIMIT 200
                """, params("q", q));
        }
        String expected = SET_KIND.get(kind);
        if (expected == null) {
            throw invalid("Loại bài giao không hợp lệ.");
        }
        return jdbc.queryForList("""
            SELECT i.item_id AS id, i.item_text AS label, i.level_code
            FROM study_item i
            WHERE i.item_type = :kind AND i.kana_group IS DISTINCT FROM 'COMBO'
                AND strpos(lower(i.item_text || ' ' || COALESCE(i.romaji, '')), lower(:q)) > 0
                AND (i.item_type <> 'GRAMMAR' OR EXISTS (
                    SELECT 1 FROM grammar_version g WHERE g.item_id = i.item_id AND g.status = 'PUBLISHED'))
            ORDER BY i.level_code, i.item_id LIMIT 250
            """, params("kind", expected, "q", q));
    }

    @GetMapping("/projection")
    List<Map<String, Object>> projection(HttpServletRequest request, @RequestParam String kind) {
        classes.teacher(accounts.require(request));
        if (!("KANA".equals(kind) || "KANJI".equals(kind))) {
            throw invalid("Chọn Kana hoặc Kanji cho chế độ đấu nhóm.");
        }
        return jdbc.query("""
            SELECT i.item_id AS id, i.item_text AS label, i.level_code,
                COALESCE(i.romaji, first_meaning.meaning_vi) AS answer,
                ARRAY(SELECT m.meaning_vi FROM item_meaning m WHERE m.item_id = i.item_id ORDER BY m.sort_order) AS meanings
            FROM study_item i LEFT JOIN LATERAL (
                SELECT m.meaning_vi FROM item_meaning m WHERE m.item_id = i.item_id ORDER BY m.sort_order LIMIT 1
            ) first_meaning ON TRUE
            WHERE i.item_type = :kind AND COALESCE(i.romaji, first_meaning.meaning_vi) IS NOT NULL
            ORDER BY random() LIMIT 120
            """, params("kind", kind), (result, row) -> {
                var meanings = result.getArray("meanings");
                try {
                    return Map.<String, Object>of("id", result.getLong("id"), "label", result.getString("label"),
                        "level_code", result.getString("level_code"), "answer", result.getString("answer"),
                        "meanings", meanings.getArray());
                } finally {
                    meanings.free();
                }
            });
    }

    @PostMapping("/{classroomId}/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    Map<String, Object> create(HttpServletRequest request, @PathVariable long classroomId, @RequestBody AssignmentInput input) {
        var actor = accounts.require(request);
        var classroom = classes.owned(classroomId, actor, true);
        classes.activeClassroom(classroom);
        String kind = required(input.assignmentType(), 20, "loại bài");
        String title = required(input.title(), 200, "tên bài");
        OffsetDateTime due = futureDate(input.dueAt());
        Long examId;
        List<Long> itemIds;
        switch (kind) {
            case "EXAM" -> {
                examId = publishedExam(input.examId());
                itemIds = List.of();
            }
            case "GENERATED_EXAM" -> {
                examId = generatedExam.create(actor.userId(), title, input.generated());
                itemIds = List.of();
            }
            case "KANA_SET", "KANJI_SET", "GRAMMAR_SET" -> {
                itemIds = checkItems(kind, input.itemIds());
                examId = null;
            }
            default -> throw invalid("Loại bài giao không hợp lệ.");
        }
        var assignment = jdbc.queryForMap("""
            INSERT INTO assignment (classroom_id, assignment_type, title, exam_id, due_at)
            VALUES (:classroom, :kind, :title, :exam, :due) RETURNING *
            """, params("classroom", classroomId, "kind", kind, "title", title, "exam", examId, "due", due));
        long assignmentId = ((Number) assignment.get("assignment_id")).longValue();
        var keys = params("classroom", classroomId, "assignment", assignmentId);
        if (!itemIds.isEmpty()) {
            jdbc.update("""
                INSERT INTO assignment_item (assignment_id, item_id)
                SELECT :assignment, item_id FROM study_item WHERE item_id IN (:items)
                """, params("assignment", assignmentId, "items", itemIds));
        }
        jdbc.update("""
            INSERT INTO submission (assignment_id, classroom_id, learner_id)
            SELECT :assignment, classroom_id, learner_id FROM class_member
            WHERE classroom_id = :classroom AND status = 'ACTIVE'
            """, keys);
        notices.newAssignment(assignmentId);
        return assignment;
    }

    @PatchMapping(ASSIGNMENT_PATH)
    @Transactional
    Map<String, Object> change(HttpServletRequest request, @PathVariable long classroomId, @PathVariable long assignmentId,
            @RequestBody AssignmentChange input) {
        classes.owned(classroomId, accounts.require(request), true);
        var assignment = assignment(classroomId, assignmentId, true);
        open(assignment);
        var keys = params("assignment", assignmentId);
        String action = required(input.action(), 12, "thao tác");
        switch (action) {
            case "DUE_DATE" -> jdbc.update("UPDATE assignment SET due_at = :due WHERE assignment_id = :assignment",
                keys.addValue("due", futureDate(input.dueAt())));
            case "CLOSE" -> {
                progress.reconcile(classroomId, null);
                jdbc.update("""
                    UPDATE submission SET status = 'MISSED'
                    WHERE assignment_id = :assignment AND status IN ('NOT_STARTED', 'IN_PROGRESS')
                    """, keys);
                jdbc.update("UPDATE assignment SET status = 'CLOSED', closed_at = now() WHERE assignment_id = :assignment", keys);
            }
            default -> throw invalid("Thao tác với bài giao không hợp lệ.");
        }
        return assignment(classroomId, assignmentId, false);
    }

    @PostMapping(ASSIGNMENT_PATH + "/submission")
    @Transactional
    Map<String, Object> submission(HttpServletRequest request, @PathVariable long classroomId, @PathVariable long assignmentId,
            @RequestBody SubmissionChange input) {
        var actor = accounts.require(request);
        classes.classroom(classroomId, true);
        classes.activeMember(classroomId, actor);
        var assignment = assignment(classroomId, assignmentId, true);
        var keys = params("assignment", assignmentId, "learner", actor.userId());
        String action = required(input.action(), 10, "thao tác");
        if (!("START".equals(action) || "SUBMIT".equals(action))) {
            throw invalid("Thao tác bài làm không hợp lệ.");
        }
        var row = submissionStatus(keys);
        if ("SUBMITTED".equals(row.get("submission_status"))) {
            return row;
        }
        open(assignment);
        progress.reconcile(classroomId, actor.userId());
        if ("START".equals(action)) {
            jdbc.update("""
                UPDATE submission SET status = 'IN_PROGRESS', started_at = now()
                WHERE assignment_id = :assignment AND learner_id = :learner AND status = 'NOT_STARTED'
                """, keys);
        }
        row = submissionStatus(keys);
        if ("SUBMIT".equals(action) && !"SUBMITTED".equals(row.get("submission_status"))) {
            throw conflict("Bạn cần hoàn thành các mục luyện hoặc nộp lượt Thi thử hợp lệ trước khi nộp bài.");
        }
        return row;
    }

    @GetMapping(ASSIGNMENT_PATH + "/submissions")
    @Transactional
    List<Map<String, Object>> gradebook(HttpServletRequest request, @PathVariable long classroomId, @PathVariable long assignmentId) {
        classes.owned(classroomId, accounts.require(request), false);
        assignment(classroomId, assignmentId, false);
        progress.reconcile(classroomId, null);
        return grades(assignmentId);
    }

    @PatchMapping(ASSIGNMENT_PATH + "/submissions/{learnerId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    void comment(HttpServletRequest request, @PathVariable long classroomId, @PathVariable long assignmentId, @PathVariable long learnerId,
            @RequestBody SubmissionComment input) {
        classes.owned(classroomId, accounts.require(request), true);
        assignment(classroomId, assignmentId, false);
        int updated = jdbc.update("""
            UPDATE submission SET teacher_comment = :comment,
                commented_at = CASE WHEN CAST(:comment AS TEXT) IS NOT NULL THEN now() ELSE NULL END
            WHERE assignment_id = :assignment AND learner_id = :learner
            """, params("comment", optional(input.comment(), 1000, "Nhận xét"), "assignment", assignmentId, "learner", learnerId));
        if (updated == 0) {
            throw notFound("Không tìm thấy bài làm của học viên.");
        }
    }

    @GetMapping(value = ASSIGNMENT_PATH + "/submissions.csv", produces = "text/csv")
    @Transactional
    ResponseEntity<String> csv(HttpServletRequest request, @PathVariable long classroomId, @PathVariable long assignmentId) {
        classes.owned(classroomId, accounts.require(request), false);
        assignment(classroomId, assignmentId, false);
        progress.reconcile(classroomId, null);
        List<String> columns = List.of("full_name", "member_status", "status", "is_late", "total_score", "current_streak",
            "level_percent", "teacher_comment", "submitted_at");
        StringBuilder csv = new StringBuilder("\uFEFFHọ tên,Thành viên,Trạng thái,Trễ,Điểm,Streak,% thuộc,Nhận xét,Ngày nộp\r\n");
        for (var row : grades(assignmentId)) {
            var cells = columns.stream().map(column -> csvValue(row.get(column))).toList();
            csv.append(String.join(",", cells)).append("\r\n");
        }
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"diem-lop-" + assignmentId + ".csv\"")
            .cacheControl(org.springframework.http.CacheControl.noStore())
            .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8")).body(csv.toString());
    }

    private long publishedExam(Long id) {
        if (id == null) {
            throw invalid("Chọn đề thi đã đăng.");
        }
        return jdbc.queryForList("SELECT exam_id FROM exam WHERE exam_id = :exam AND status = 'PUBLISHED' FOR SHARE",
            params("exam", id), Long.class).stream().findFirst().orElseThrow(() -> conflict("Đề thi chưa đăng hoặc đã bị gỡ."));
    }

    private List<Long> checkItems(String kind, List<Long> itemIds) {
        if (itemIds == null || itemIds.isEmpty() || itemIds.size() > 100 || itemIds.stream().anyMatch(id -> id == null || id < 1)) {
            throw invalid("Chọn từ 1 đến 100 mục học cho bài giao.");
        }
        var unique = new LinkedHashSet<>(itemIds);
        var found = jdbc.queryForList("""
            SELECT item_id FROM study_item i WHERE item_id IN (:items) AND item_type = :type
                AND kana_group IS DISTINCT FROM 'COMBO' AND (item_type <> 'GRAMMAR' OR EXISTS (
                    SELECT 1 FROM grammar_version g WHERE g.item_id = i.item_id AND g.status = 'PUBLISHED'))
            """, params("items", unique, "type", SET_KIND.get(kind)), Long.class);
        if (found.size() != unique.size()) {
            throw invalid("Có mục học khác loại, chưa đăng hoặc không dùng cho bài viết.");
        }
        return found;
    }

    private Map<String, Object> assignment(long classroomId, long assignmentId, boolean lock) {
        return jdbc.queryForList("SELECT * FROM assignment WHERE classroom_id = :classroom AND assignment_id = :assignment"
            + (lock ? " FOR UPDATE" : ""), params("classroom", classroomId, "assignment", assignmentId)).stream().findFirst()
            .orElseThrow(() -> notFound("Không tìm thấy bài giao."));
    }

    private void open(Map<String, Object> assignment) {
        if (!"OPEN".equals(assignment.get("status"))) {
            throw conflict("Bài giao đã đóng.");
        }
    }

    private Map<String, Object> submissionStatus(org.springframework.jdbc.core.namedparam.MapSqlParameterSource keys) {
        return jdbc.queryForList("""
            SELECT a.title, a.assignment_id, a.classroom_id, a.assignment_type, a.exam_id, a.due_at, a.assigned_at,
                a.status, s.status AS submission_status, s.is_late, s.teacher_comment, s.submitted_at, score.total_score
            FROM v_submission s JOIN assignment a ON a.assignment_id = s.assignment_id
            LEFT JOIN v_exam_attempt_score score ON score.exam_attempt_id = s.exam_attempt_id
            WHERE s.assignment_id = :assignment AND s.learner_id = :learner
            """, keys).stream().findFirst().orElseThrow(() -> notFound("Không có bài làm cho học viên này."));
    }

    private List<Map<String, Object>> grades(long assignmentId) {
        return jdbc.queryForList("""
            SELECT s.learner_id, COALESCE(u.full_name, 'Học viên đã xóa tài khoản') AS full_name,
                m.status AS member_status, s.status, s.is_late, s.started_at, s.submitted_at, s.teacher_comment,
                score.total_score, COALESCE(streak.current_streak, 0) AS current_streak,
                COALESCE(progress.percent, 0) AS level_percent
            FROM v_submission s
            JOIN class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
            JOIN user_account u ON u.user_id = s.learner_id
            LEFT JOIN v_exam_attempt_score score ON score.exam_attempt_id = s.exam_attempt_id
            LEFT JOIN v_learner_streak streak ON streak.learner_id = u.user_id
            LEFT JOIN v_learner_progress progress ON progress.learner_id = u.user_id
                AND progress.scope_type = 'LEVEL' AND progress.scope_key = u.current_level
            WHERE s.assignment_id = :assignment ORDER BY u.full_name NULLS LAST, s.learner_id
            """, params("assignment", assignmentId));
    }

    static String csvValue(Object value) {
        String raw = value == null ? "" : value.toString();
        String stripped = raw.stripLeading();
        if (!stripped.isEmpty() && "=+-@".indexOf(stripped.charAt(0)) >= 0) {
            raw = "'" + raw;
        }
        return "\"" + raw.replace("\"", "\"\"") + "\"";
    }

    record AssignmentInput(String assignmentType, String title, String dueAt, List<Long> itemIds, Long examId,
        GeneratedExam.Input generated) {}
    record AssignmentChange(String action, String dueAt) {}
    record SubmissionChange(String action) {}
    record SubmissionComment(String comment) {}
}
