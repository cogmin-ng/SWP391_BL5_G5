package com.swp391.jlpt.classes;

import static com.swp391.jlpt.classes.ClassRules.conflict;
import static com.swp391.jlpt.classes.ClassRules.invalid;
import static com.swp391.jlpt.classes.ClassRules.notFound;
import static com.swp391.jlpt.classes.ClassRules.optional;
import static com.swp391.jlpt.classes.ClassRules.params;
import static com.swp391.jlpt.classes.ClassRules.required;

import com.swp391.jlpt.account.AccountAccess;
import jakarta.servlet.http.HttpServletRequest;
import java.security.SecureRandom;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@Profile("platform")
@RestController
@RequestMapping("/api/v1/classes")
class ClassroomController {
    private static final char[] CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private final SecureRandom random = new SecureRandom();
    private final AccountAccess accounts;
    private final ClassroomAccess classes;
    private final AssignmentProgress progress;
    private final NamedParameterJdbcTemplate jdbc;

    ClassroomController(AccountAccess accounts, ClassroomAccess classes, AssignmentProgress progress, NamedParameterJdbcTemplate jdbc) {
        this.accounts = accounts;
        this.classes = classes;
        this.progress = progress;
        this.jdbc = jdbc;
    }

    @GetMapping
    @Transactional
    List<Map<String, Object>> list(HttpServletRequest request) {
        var actor = accounts.require(request);
        classes.learner(actor);
        progress.reconcile(null, actor.userId());
        return jdbc.queryForList("""
            SELECT c.classroom_id, c.class_name, c.description, c.status, u.full_name AS teacher_name,
                c.teacher_id = :actor AS is_owner,
                (SELECT count(*) FROM class_member cm WHERE cm.classroom_id = c.classroom_id AND cm.status = 'ACTIVE') AS member_count,
                (SELECT count(*) FROM assignment a WHERE a.classroom_id = c.classroom_id AND a.status = 'OPEN') AS open_assignments,
                (SELECT count(*) FROM submission s JOIN class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
                    WHERE s.classroom_id = c.classroom_id AND s.status IN ('NOT_STARTED', 'IN_PROGRESS') AND m.status = 'ACTIVE'
                        AND (c.teacher_id = :actor OR s.learner_id = :actor)) AS pending_submissions
            FROM classroom c JOIN user_account u ON u.user_id = c.teacher_id
            WHERE (c.teacher_id = :actor AND :teacher)
                OR EXISTS (SELECT 1 FROM class_member m WHERE m.classroom_id = c.classroom_id AND m.learner_id = :actor AND m.status = 'ACTIVE')
            ORDER BY CASE WHEN c.status = 'ACTIVE' THEN 0 ELSE 1 END, c.class_name, c.classroom_id
            """, params("actor", actor.userId(), "teacher", actor.teacher()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    Map<String, Object> create(HttpServletRequest request, @RequestBody ClassroomInput input) {
        var actor = accounts.require(request);
        classes.lockTeacher(actor);
        String name = required(input.className(), 100, "tên lớp");
        String description = optional(input.description(), 500, "Mô tả");
        for (int attempt = 0; attempt < 6; attempt++) {
            var result = jdbc.queryForList("""
                INSERT INTO classroom (teacher_id, class_name, description, join_code)
                VALUES (:actor, :name, :description, :code) ON CONFLICT (join_code) DO NOTHING RETURNING *
                """, params("actor", actor.userId(), "name", name, "description", description, "code", code()));
            if (!result.isEmpty()) {
                return result.get(0);
            }
        }
        throw conflict("Chưa cấp được mã vào lớp. Vui lòng thử lại.");
    }

    @PostMapping("/join")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    Map<String, Object> join(HttpServletRequest request, @RequestBody JoinInput input) {
        var actor = accounts.require(request);
        classes.learner(actor);
        String joinCode = required(input.joinCode(), 6, "mã lớp").toUpperCase(Locale.ROOT);
        if (!input.consent() || !joinCode.matches("[A-Z0-9]{6}")) {
            throw invalid("Cần nhập mã lớp 6 ký tự và đồng ý điều kiện chia sẻ dữ liệu.");
        }
        var classroom = jdbc.queryForList("""
            SELECT classroom_id, teacher_id, class_name, description, status
            FROM classroom WHERE join_code = :code FOR UPDATE
            """, params("code", joinCode)).stream().findFirst().orElseThrow(() -> notFound("Không tìm thấy mã lớp."));
        classes.activeClassroom(classroom);
        if (classes.owner(classroom, actor)) {
            throw conflict("Giáo viên không tham gia lớp do mình sở hữu.");
        }
        long classroomId = ((Number) classroom.get("classroom_id")).longValue();
        var bindings = params("classroom", classroomId, "learner", actor.userId());
        var membership = jdbc.queryForList("""
            SELECT status, is_blocked FROM class_member WHERE classroom_id = :classroom AND learner_id = :learner
            """, bindings).stream().findFirst();
        if (membership.filter(member -> Boolean.TRUE.equals(member.get("is_blocked"))).isPresent()) {
            throw conflict("Giáo viên cần bỏ chặn trước khi bạn có thể vào lại lớp.");
        }
        if (membership.filter(member -> "ACTIVE".equals(member.get("status"))).isPresent()) {
            return classroom;
        }
        Long count = jdbc.queryForObject("""
            SELECT count(*) FROM class_member WHERE classroom_id = :classroom AND status = 'ACTIVE'
            """, bindings, Long.class);
        if (count != null && count >= 50) {
            throw conflict("Lớp đã đủ 50 học viên.");
        }
        jdbc.update("""
            INSERT INTO class_member (classroom_id, learner_id) VALUES (:classroom, :learner)
            ON CONFLICT (classroom_id, learner_id) DO UPDATE SET status = 'ACTIVE', joined_at = now(), left_at = NULL
            """, bindings);
        jdbc.update("""
            INSERT INTO submission (assignment_id, classroom_id, learner_id)
            SELECT assignment_id, classroom_id, :learner FROM assignment WHERE classroom_id = :classroom AND status = 'OPEN'
            ON CONFLICT DO NOTHING
            """, bindings);
        return classroom;
    }

    @GetMapping("/{classroomId}")
    @Transactional
    Map<String, Object> detail(HttpServletRequest request, @PathVariable long classroomId) {
        var actor = accounts.require(request);
        classes.learner(actor);
        var classroom = classes.classroom(classroomId, false);
        boolean owner = actor.teacher() && classes.owner(classroom, actor);
        if (!owner) {
            classes.activeMember(classroomId, actor);
        }
        progress.reconcile(classroomId, owner ? null : actor.userId());
        var bindings = params("classroom", classroomId, "learner", actor.userId());
        var output = new LinkedHashMap<String, Object>(classroom);
        output.put("is_owner", owner);
        if (owner) {
            output.put("members", jdbc.queryForList("""
                SELECT m.learner_id, m.joined_at, m.left_at, m.status, m.is_blocked,
                    COALESCE(u.full_name, 'Học viên đã xóa tài khoản') AS full_name,
                    COALESCE(streak.current_streak, 0) AS current_streak, COALESCE(progress.percent, 0) AS level_percent,
                    u.current_level
                FROM class_member m JOIN user_account u ON u.user_id = m.learner_id
                LEFT JOIN v_learner_streak streak ON streak.learner_id = u.user_id
                LEFT JOIN v_learner_progress progress ON progress.learner_id = u.user_id
                    AND progress.scope_type = 'LEVEL' AND progress.scope_key = u.current_level
                WHERE m.classroom_id = :classroom ORDER BY u.full_name NULLS LAST, m.learner_id
                """, bindings));
        } else {
            output.remove("join_code");
        }
        var assignments = jdbc.queryForList("""
            SELECT a.assignment_id, a.classroom_id, a.assignment_type, a.title, a.exam_id, a.due_at,
                a.status, a.assigned_at, s.status AS submission_status, s.is_late, s.teacher_comment,
                s.submitted_at, score.total_score
            FROM assignment a
            LEFT JOIN v_submission s ON s.assignment_id = a.assignment_id AND s.learner_id = :learner
            LEFT JOIN v_exam_attempt_score score ON score.exam_attempt_id = s.exam_attempt_id
            WHERE a.classroom_id = :classroom AND (:owner OR s.learner_id IS NOT NULL)
            ORDER BY CASE WHEN a.status = 'OPEN' THEN 0 ELSE 1 END, a.due_at, a.assignment_id
            """, bindings.addValue("owner", owner));
        var items = jdbc.queryForList("""
            SELECT ai.assignment_id, item.item_id, item.item_type, item.item_text
            FROM assignment_item ai JOIN assignment a ON a.assignment_id = ai.assignment_id
            JOIN study_item item ON item.item_id = ai.item_id
            WHERE a.classroom_id = :classroom
                AND (item.item_type <> 'GRAMMAR' OR EXISTS (SELECT 1 FROM grammar_version g WHERE g.item_id = item.item_id AND g.status = 'PUBLISHED'))
            ORDER BY item.item_id
            """, bindings);
        assignments.forEach(assignment -> assignment.put("items", items.stream()
            .filter(item -> item.get("assignment_id").equals(assignment.get("assignment_id"))).toList()));
        output.put("assignments", assignments);
        return output;
    }

    @PatchMapping("/{classroomId}")
    @Transactional
    Map<String, Object> change(HttpServletRequest request, @PathVariable long classroomId, @RequestBody ClassroomChange input) {
        var actor = accounts.require(request);
        var classroom = classes.owned(classroomId, actor, true);
        String action = required(input.action(), 16, "thao tác");
        var binding = params("classroom", classroomId);
        switch (action) {
            case "EDIT" -> jdbc.update("""
                UPDATE classroom SET class_name = :name, description = :description WHERE classroom_id = :classroom
                """, binding.addValue("name", required(input.className(), 100, "tên lớp"))
                    .addValue("description", optional(input.description(), 500, "Mô tả")));
            case "ARCHIVE" -> {
                classes.activeClassroom(classroom);
                classes.archive(classroomId);
            }
            case "RESTORE" -> {
                if (!"ARCHIVED".equals(classroom.get("status"))) {
                    throw conflict("Chỉ khôi phục được lớp đã lưu trữ.");
                }
                jdbc.update("UPDATE classroom SET status = 'ACTIVE', archived_at = NULL WHERE classroom_id = :classroom", binding);
            }
            case "ROTATE_CODE" -> rotateCode(classroomId);
            default -> throw invalid("Thao tác lớp học không hợp lệ.");
        }
        return classes.classroom(classroomId, false);
    }

    @DeleteMapping("/{classroomId}/membership")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    void leave(HttpServletRequest request, @PathVariable long classroomId) {
        var actor = accounts.require(request);
        classes.classroom(classroomId, true);
        classes.activeMember(classroomId, actor);
        progress.reconcile(classroomId, actor.userId());
        jdbc.update("""
            UPDATE class_member SET status = 'LEFT', left_at = now()
            WHERE classroom_id = :classroom AND learner_id = :learner AND status = 'ACTIVE'
            """, params("classroom", classroomId, "learner", actor.userId()));
    }

    @PatchMapping("/{classroomId}/members/{learnerId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    void changeMember(HttpServletRequest request, @PathVariable long classroomId, @PathVariable long learnerId,
            @RequestBody MemberChange input) {
        var actor = accounts.require(request);
        classes.owned(classroomId, actor, true);
        var bindings = params("classroom", classroomId, "learner", learnerId);
        String action = required(input.action(), 10, "thao tác");
        int changed;
        switch (action) {
            case "REMOVE" -> {
                progress.reconcile(classroomId, learnerId);
                changed = jdbc.update("""
                    UPDATE class_member SET status = 'REMOVED', left_at = now(), is_blocked = true
                    WHERE classroom_id = :classroom AND learner_id = :learner AND status = 'ACTIVE'
                    """, bindings);
                if (changed != 0) {
                    jdbc.update("""
                        INSERT INTO notification (recipient_id, event_type, message, link_path)
                        VALUES (:learner, 'REMOVED_FROM_CLASS', 'Giáo viên đã đưa bạn ra khỏi một lớp học.', '/#classes')
                        """, bindings);
                }
            }
            case "UNBLOCK" -> changed = jdbc.update("""
                UPDATE class_member SET is_blocked = false
                WHERE classroom_id = :classroom AND learner_id = :learner AND status = 'REMOVED' AND is_blocked
                """, bindings);
            default -> throw invalid("Thao tác thành viên không hợp lệ.");
        }
        if (changed == 0) {
            throw conflict("Học viên không ở trạng thái phù hợp để thực hiện thao tác.");
        }
    }

    private String code() {
        char[] code = new char[6];
        for (int index = 0; index < code.length; index++) {
            code[index] = CODE_CHARS[random.nextInt(CODE_CHARS.length)];
        }
        return new String(code);
    }

    private void rotateCode(long classroomId) {
        for (int attempt = 0; attempt < 6; attempt++) {
            var bindings = params("classroom", classroomId, "code", code());
            int rotated;
            try {
                rotated = jdbc.update("""
                    UPDATE classroom SET join_code = :code WHERE classroom_id = :classroom
                        AND NOT EXISTS (SELECT 1 FROM classroom c WHERE c.join_code = :code)
                    """, bindings);
            } catch (DuplicateKeyException collision) {
                throw conflict("Chưa cấp được mã vào lớp mới. Vui lòng thử lại.");
            }
            if (rotated == 1) {
                return;
            }
        }
        throw conflict("Chưa cấp được mã vào lớp mới. Vui lòng thử lại.");
    }

    record ClassroomInput(String className, String description) {}
    record ClassroomChange(String action, String className, String description) {}
    record JoinInput(String joinCode, boolean consent) {}
    record MemberChange(String action) {}
}
