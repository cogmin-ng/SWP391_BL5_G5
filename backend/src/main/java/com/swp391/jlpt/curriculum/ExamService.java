package com.swp391.jlpt.curriculum;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import static com.swp391.jlpt.curriculum.CurriculumValues.*;

@Service
@Profile("platform")
class ExamService {
    private static final String ATTEMPT = """
            SELECT a.*,e.level_code,e.exam_type,e.title,e.vocabulary_minutes,e.grammar_reading_minutes,e.listening_minutes
            FROM exam_attempt a JOIN exam e USING(exam_id)
            WHERE a.exam_attempt_id=:id AND a.learner_id=:learner
            """;

    private final NamedParameterJdbcTemplate db;
    private final DictionaryService dictionary;
    private final AuthoringService authoring;
    private final TransactionTemplate transactions;

    ExamService(NamedParameterJdbcTemplate db, DictionaryService dictionary, AuthoringService authoring,
                TransactionTemplate transactions) {
        this.db = db;
        this.dictionary = dictionary;
        this.authoring = authoring;
        this.transactions = transactions;
    }

    List<Map<String, Object>> list(String level, String type, long learner) {
        String filter = type == null ? "" : type;
        if (!List.of("", "FULL", "SHORT").contains(filter)) throw bad("Loại đề không hợp lệ.");
        return db.queryForList("""
                SELECT e.exam_id,e.title,e.level_code,e.exam_type,e.vocabulary_minutes,e.grammar_reading_minutes,e.listening_minutes,
                    (SELECT max(s.total_score) FROM v_exam_attempt_score s WHERE s.exam_id=e.exam_id AND s.learner_id=:learner) best_score,
                    (SELECT count(*) FROM exam_attempt a WHERE a.exam_id=e.exam_id AND a.learner_id=:learner AND a.status='SUBMITTED') attempt_count
                FROM exam e WHERE e.status='PUBLISHED' AND e.exam_type<>'GENERATED'
                AND (:level='' OR e.level_code=:level) AND (:type='' OR e.exam_type=:type) ORDER BY e.published_at DESC,e.exam_id
                """, params("level", DictionaryService.filterLevel(level), "type", filter, "learner", learner));
    }

    @Transactional
    Map<String, Object> start(long exam, Map<String, Object> body, long learner) {
        String mode = choice(body, "mode", "PRACTICE", "MOCK");
        Long assignment = id(body, "assignmentId", false);
        var args = params("exam", exam, "learner", learner, "mode", mode, "assignment", assignment);
        lockLearner(learner);
        var available = dictionary.row("SELECT exam_id,exam_type,status FROM exam WHERE exam_id=:exam FOR SHARE", args, "đề");
        if (assignment != null) {
            if (!mode.equals("MOCK")) throw bad("Bài giao đề dùng chế độ Thi thử.");
            dictionary.row("""
                    SELECT a.assignment_id,a.assigned_at FROM assignment a JOIN classroom c USING(classroom_id)
                    JOIN class_member m USING(classroom_id) WHERE a.assignment_id=:assignment AND a.exam_id=:exam
                         AND a.status='OPEN' AND c.status='ACTIVE' AND m.status='ACTIVE' AND m.learner_id=:learner
                    """, args, "bài giao khả dụng");
        }
        var existing = db.queryForList("""
                SELECT exam_attempt_id FROM exam_attempt WHERE exam_id=:exam AND learner_id=:learner AND mode=:mode AND status='IN_PROGRESS'
                """, args, Long.class);
        if (!existing.isEmpty()) return details(catchUp(existing.get(0), learner), learner);
        if (assignment == null && (!"PUBLISHED".equals(available.get("status")) || "GENERATED".equals(available.get("exam_type")))) {
            throw missing("đề công khai đang mở");
        }
        long id = db.queryForObject("""
                INSERT INTO exam_attempt(learner_id,exam_id,mode) VALUES(:learner,:exam,:mode) RETURNING exam_attempt_id
                """, args, Long.class);
        return details(locked(id, learner), learner);
    }

    @Transactional
    Map<String, Object> attempt(long id, long learner) {
        lockLearner(learner);
        return details(catchUp(id, learner), learner);
    }

    @Transactional
    List<Map<String, Object>> history(long learner) {
        lockLearner(learner);
        var learnerArgs = params("learner", learner);
        var open = db.queryForList("""
                SELECT exam_attempt_id FROM exam_attempt WHERE learner_id=:learner AND mode='MOCK' AND status='IN_PROGRESS'
                """, learnerArgs, Long.class);
        open.forEach(id -> catchUp(id, learner));
        return db.queryForList("""
                SELECT a.exam_attempt_id,a.exam_id,a.mode,a.status,a.started_at,a.finished_at,e.title,e.level_code,e.exam_type,
                       s.language_score,s.listening_score,s.total_score,s.is_passed,s.is_provisional
                FROM exam_attempt a JOIN exam e USING(exam_id) LEFT JOIN v_exam_attempt_score s USING(exam_attempt_id)
                WHERE a.learner_id=:learner ORDER BY a.started_at DESC,a.exam_attempt_id DESC
                """, learnerArgs);
    }

    @Transactional(noRollbackFor = com.swp391.jlpt.platform.ApiException.class)
    Map<String, Object> saveAnswer(long id, Map<String, Object> body, long learner) {
        long question = id(body, "questionId", true);
        int option = integer(body, "option", 1, 4);
        lockLearner(learner);
        var attempt = catchUp(id, learner);
        if (!open(attempt)) throw conflict("Lượt này đã kết thúc.");
        var args = params("id", id, "exam", attempt.get("exam_id"), "question", question, "option", option);
        var selected = dictionary.row("""
                SELECT eq.section_code FROM exam_question eq JOIN question_option o USING(question_id)
                WHERE eq.exam_id=:exam AND eq.question_id=:question AND o.option_no=:option
                """, args, "câu hỏi hoặc đáp án của đề");
        if (mock(attempt) && !selected.get("section_code").equals(SECTIONS.get(part(attempt) - 1))) {
            throw conflict("Chỉ trả lời được phần Thi thử đang mở.");
        }
        db.update("""
                INSERT INTO exam_answer(exam_attempt_id,exam_id,question_id,option_no) VALUES(:id,:exam,:question,:option)
                ON CONFLICT(exam_attempt_id,question_id) DO UPDATE SET option_no=excluded.option_no,answered_at=now()
                """, args);
        return details(attempt, learner);
    }

    @Transactional
    Map<String, Object> action(long id, Map<String, Object> body, long learner) {
        String action = choice(body, "action", "SUBMIT", "ABANDON");
        Integer requested = body.get("part") == null ? null : integer(body, "part", 1, 3);
        lockLearner(learner);
        var attempt = catchUp(id, learner);
        if (!open(attempt)) return details(attempt, learner);
        if (action.equals("ABANDON")) {
            db.update("UPDATE exam_attempt SET status='ABANDONED',finished_at=now() WHERE exam_attempt_id=:id", params("id", id));
        } else if (!mock(attempt)) {
            finish(attempt, Instant.now(), learner);
        } else if (requested == null) {
            throw bad("Thi thử phải gửi số phần đang nộp.");
        } else if (requested == part(attempt)) {
            advance(attempt, Instant.now(), learner);
        }
        return details(locked(id, learner), learner);
    }

    private Map<String, Object> catchUp(long id, long learner) {
        var attempt = locked(id, learner);
        var now = Instant.now();
        while (open(attempt) && mock(attempt)) {
            Instant deadline = deadline(attempt);
            if (now.isBefore(deadline)) break;
            advance(attempt, deadline, learner);
            attempt = locked(id, learner);
        }
        return attempt;
    }

    @Scheduled(fixedDelayString = "${komorebi.exam.sweep-ms:15000}", initialDelayString = "${komorebi.exam.sweep-ms:15000}")
    void expireTimedAttempts() {
        var due = db.queryForList("""
                SELECT a.exam_attempt_id,a.learner_id FROM exam_attempt a JOIN exam e USING(exam_id)
                WHERE a.status='IN_PROGRESS' AND a.mode='MOCK' AND
                    CASE WHEN a.part1_submitted_at IS NULL THEN a.started_at + e.vocabulary_minutes*interval '1 minute'
                         WHEN a.part2_submitted_at IS NULL THEN a.part1_submitted_at + e.grammar_reading_minutes*interval '1 minute'
                         ELSE a.part2_submitted_at + e.listening_minutes*interval '1 minute' END <= now()
                ORDER BY a.started_at,a.exam_attempt_id LIMIT 200
                """, Map.of());
        for (var entry : due) {
            long id = ((Number) entry.get("exam_attempt_id")).longValue();
            long learner = ((Number) entry.get("learner_id")).longValue();
            transactions.executeWithoutResult(transaction -> {
                lockLearner(learner);
                catchUp(id, learner);
            });
        }
    }

    private void advance(Map<String, Object> attempt, Instant time, long learner) {
        int part = part(attempt);
        if (part == 3) {
            finish(attempt, time, learner);
        } else {
            String column = part == 1 ? "part1_submitted_at" : "part2_submitted_at";
            db.update("UPDATE exam_attempt SET " + column + "=:finished WHERE exam_attempt_id=:id",
                    params("id", attempt.get("exam_attempt_id"), "finished", jdbcTime(time)));
        }
    }

    private void finish(Map<String, Object> attempt, Instant time, long learner) {
        var args = params("id", attempt.get("exam_attempt_id"), "exam", attempt.get("exam_id"), "learner", learner, "finished", jdbcTime(time));
        db.update("""
                UPDATE exam_attempt a SET status='SUBMITTED',finished_at=:finished,
                    xp_awarded=CASE WHEN EXISTS(SELECT 1 FROM exam_attempt x
                        WHERE x.learner_id=:learner AND x.exam_id=:exam AND x.status='SUBMITTED'
                        AND vn_date(x.finished_at)=vn_date(cast(:finished AS timestamptz))) THEN 0 ELSE 50 END
                WHERE a.exam_attempt_id=:id AND a.status='IN_PROGRESS'
                """, args);
    }

    private Map<String, Object> locked(long id, long learner) {
        return dictionary.row(ATTEMPT + " FOR UPDATE OF a", params("id", id, "learner", learner), "lượt làm của bạn");
    }

    private void lockLearner(long learner) {
        dictionary.row("SELECT user_id FROM user_account WHERE user_id=:learner FOR UPDATE", params("learner", learner), "học viên");
    }

    private Map<String, Object> details(Map<String, Object> attempt, long learner) {
        boolean submitted = "SUBMITTED".equals(attempt.get("status"));
        boolean mock = mock(attempt);
        int part = part(attempt);
        var result = params("exam_attempt_id", attempt.get("exam_attempt_id"), "exam_id", attempt.get("exam_id"), "title", attempt.get("title"),
                "level_code", attempt.get("level_code"), "exam_type", attempt.get("exam_type"), "status", attempt.get("status"),
                "mode", attempt.get("mode"), "started_at", attempt.get("started_at"), "finished_at", attempt.get("finished_at"),
                "part", mock ? part : null, "deadline", open(attempt) && mock ? deadline(attempt) : null);
        String section = mock && !submitted ? SECTIONS.get(part - 1) : "";
        var questions = "ABANDONED".equals(attempt.get("status")) ? List.<Map<String,Object>>of() : db.queryForList("""
                SELECT q.question_id,q.prompt,q.question_type,eq.section_code,
                   q.image_key,q.audio_key,q.question_group_id,g.passage,g.audio_key group_audio_key,g.image_key group_image_key,
                   ans.option_no selected_option
                FROM exam_question eq JOIN question q USING(question_id)
                LEFT JOIN question_group g ON g.question_group_id=q.question_group_id
                LEFT JOIN exam_answer ans ON ans.exam_attempt_id=:id AND ans.question_id=q.question_id
                WHERE eq.exam_id=:exam AND (:section='' OR eq.section_code=:section)
                ORDER BY array_position(ARRAY['VOCABULARY','GRAMMAR_READING','LISTENING'],eq.section_code::text),eq.sort_order
                """, params("id", attempt.get("exam_attempt_id"), "exam", attempt.get("exam_id"), "section", section));
        for (var question : questions) {
            long questionId = ((Number) question.get("question_id")).longValue();
            boolean reveal = submitted || !mock && question.get("selected_option") != null;
            question.put("options", authoring.options(questionId, reveal));
            if (reveal) {
                question.put("explanation", db.queryForObject("SELECT explanation FROM question WHERE question_id=:id",
                        params("id", questionId), String.class));
            }
        }
        result.put("questions", questions);
        if (submitted) {
            var scores = dictionary.row("SELECT * FROM v_exam_attempt_score WHERE exam_attempt_id=:id AND learner_id=:learner",
                    params("id", attempt.get("exam_attempt_id"), "learner", learner), "điểm lượt làm");
            scores.put("sections", db.queryForList("""
                    SELECT eq.section_code,count(*) total,count(*) FILTER (WHERE selected.is_correct) correct
                    FROM exam_question eq LEFT JOIN exam_answer a ON a.exam_attempt_id=:id AND a.question_id=eq.question_id
                    LEFT JOIN question_option selected ON selected.question_id=a.question_id AND selected.option_no=a.option_no
                    WHERE eq.exam_id=:exam GROUP BY eq.section_code
                    ORDER BY array_position(ARRAY['VOCABULARY','GRAMMAR_READING','LISTENING'],eq.section_code::text)
                    """, params("id", attempt.get("exam_attempt_id"), "exam", attempt.get("exam_id"))));
            result.put("score", scores);
        }
        return result;
    }

    private static boolean open(Map<String, Object> attempt) {
        return "IN_PROGRESS".equals(attempt.get("status"));
    }

    private static boolean mock(Map<String, Object> attempt) {
        return "MOCK".equals(attempt.get("mode"));
    }

    private static int part(Map<String, Object> attempt) {
        if (attempt.get("part1_submitted_at") == null) return 1;
        return attempt.get("part2_submitted_at") == null ? 2 : 3;
    }

    private static Instant deadline(Map<String, Object> attempt) {
        return switch (part(attempt)) {
            case 1 -> instant(attempt.get("started_at")).plus(((Number) attempt.get("vocabulary_minutes")).longValue(), ChronoUnit.MINUTES);
            case 2 -> instant(attempt.get("part1_submitted_at")).plus(((Number) attempt.get("grammar_reading_minutes")).longValue(), ChronoUnit.MINUTES);
            default -> instant(attempt.get("part2_submitted_at")).plus(((Number) attempt.get("listening_minutes")).longValue(), ChronoUnit.MINUTES);
        };
    }

    private static Instant instant(Object value) {
        return value instanceof OffsetDateTime offset ? offset.toInstant() : ((Timestamp) value).toInstant();
    }

    private static OffsetDateTime jdbcTime(Instant value) {
        return value.atOffset(ZoneOffset.UTC);
    }
}
