package com.swp391.jlpt.practice;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.swp391.jlpt.account.AccountAccess;
import com.swp391.jlpt.platform.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("platform")
@RequestMapping("/api/v1/practice")
class PracticeController {
    private final AccountAccess access;
    private final JdbcClient jdbc;
    private final PracticeLedger ledger;
    private final PracticeQuiz quiz;
    private final PracticeWriting writing;

    PracticeController(AccountAccess access, JdbcClient jdbc, PracticeLedger ledger,
            PracticeQuiz quiz, PracticeWriting writing) {
        this.access = access;
        this.jdbc = jdbc;
        this.ledger = ledger;
        this.quiz = quiz;
        this.writing = writing;
    }

    @GetMapping("/dashboard")
    Map<String, Object> dashboard(HttpServletRequest request) {
        long learner = learner(request);
        ledger.awardBadges(learner);
        var overview = jdbc.sql("""
                SELECT coalesce(s.current_streak, 0) current_streak, coalesce(s.best_streak, 0) best_streak,
                    coalesce(x.total_xp, 0) total_xp, coalesce(x.learner_level, 1) learner_level,
                    u.daily_goal, u.current_level,
                    (SELECT count(DISTINCT item_id) FROM practice_attempt p WHERE p.learner_id = u.user_id
                        AND p.is_passed AND vn_date(p.practiced_at) = vn_date(now())) today_completed,
                    (SELECT count(*) FROM v_due_item d WHERE d.learner_id = u.user_id) due_total
                FROM user_account u
                LEFT JOIN v_learner_streak s ON s.learner_id = u.user_id
                LEFT JOIN v_learner_xp x ON x.learner_id = u.user_id WHERE u.user_id = :learner
                """).param("learner", learner).query().singleRow();
        var progress = jdbc.sql("""
                SELECT 'LEVEL' scope_type, l.level scope_key, l.level label, coalesce(p.percent, 0) percent,
                    coalesce(p.mastered_count, 0) mastered_count
                FROM (VALUES ('N5'), ('N4')) l(level)
                LEFT JOIN v_learner_progress p ON p.scope_type = 'LEVEL' AND p.scope_key = l.level
                    AND p.learner_id = :learner
                UNION ALL
                SELECT 'KANA_TABLE', k.script, k.script, coalesce(p.percent, 0), coalesce(p.mastered_count, 0)
                FROM (VALUES ('HIRAGANA'), ('KATAKANA')) k(script)
                LEFT JOIN v_learner_progress p ON p.scope_type = 'KANA_TABLE' AND p.scope_key = k.script
                    AND p.learner_id = :learner
                """).param("learner", learner).query().listOfRows();
        var upcoming = jdbc.sql("""
                SELECT a.assignment_id, a.title, a.due_at, s.status, c.class_name
                FROM submission s JOIN assignment a USING (assignment_id)
                JOIN classroom c ON c.classroom_id = a.classroom_id
                JOIN class_member m ON m.classroom_id = c.classroom_id AND m.learner_id = s.learner_id
                WHERE s.learner_id = :learner AND m.status = 'ACTIVE' AND a.status = 'OPEN'
                    AND s.status IN ('NOT_STARTED', 'IN_PROGRESS')
                ORDER BY a.due_at LIMIT 5
                """).param("learner", learner).query().listOfRows();
        var topic = jdbc.sql("""
                SELECT t.topic_id, t.topic_name, coalesce(p.percent, 0) percent
                FROM topic t JOIN user_account u ON u.current_level = t.level_code
                LEFT JOIN v_learner_progress p ON p.scope_type = 'TOPIC' AND p.scope_key = t.topic_id::text
                    AND p.learner_id = u.user_id
                WHERE u.user_id = :learner AND coalesce(p.percent, 0) < 100 ORDER BY t.sort_order LIMIT 1
                """).param("learner", learner).query().listOfRows();
        return Map.of("overview", overview, "progress", progress, "upcoming", upcoming, "topics", topic,
                "badges", ledger.badges(learner));
    }

    @GetMapping("/items")
    Map<String, Object> items(HttpServletRequest request, @RequestParam(defaultValue = "KANA") String kind,
            @RequestParam(required = false) String level, @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) Long itemId) {
        long learner = learner(request);
        if (!List.of("KANA", "KANJI", "WORD", "GRAMMAR").contains(kind) || q.length() > 64
                || (level != null && !List.of("INTRO", "N5", "N4").contains(level))) {
            throw invalid("Loại mục, cấp hoặc từ khóa không hợp lệ.");
        }
        return Map.of("items", jdbc.sql("""
                SELECT i.item_id, i.item_type, i.item_text, i.level_code, i.kana_group,
                    i.romaji, i.reading, coalesce(m.mastery_level, 0) mastery_level, m.due_on
                FROM study_item i LEFT JOIN mastery m ON m.item_id = i.item_id AND m.learner_id = :learner
                WHERE (i.item_id = :target OR (i.item_type = :kind AND (:level IS NULL OR i.level_code = :level)))
                    AND (:q = '' OR position(lower(:q) in lower(i.item_text)) > 0
                        OR position(lower(:q) in lower(coalesce(i.romaji, i.reading, ''))) > 0)
                    AND (i.item_type <> 'GRAMMAR' OR EXISTS (
                        SELECT 1 FROM grammar_version g WHERE g.item_id = i.item_id AND g.status = 'PUBLISHED'))
                ORDER BY i.script, i.row_no, i.col_no, i.level_code, i.item_id LIMIT 300
                """).param("learner", learner).param("kind", kind).param("level", level, java.sql.Types.VARCHAR)
                .param("target", itemId, java.sql.Types.BIGINT).param("q", q.strip()).query().listOfRows());
    }

    @GetMapping("/queue")
    Map<String, Object> queue(HttpServletRequest request) {
        return Map.of("items", jdbc.sql("""
                SELECT d.item_id, d.item_type, i.item_text, i.level_code, d.mastery_level, d.due_on
                FROM v_due_item d JOIN study_item i USING (item_id) WHERE d.learner_id = :learner
                ORDER BY d.due_on, d.mastery_level, d.item_id
                """).param("learner", learner(request)).query().listOfRows());
    }

    @GetMapping("/activity")
    Map<String, Object> activity(HttpServletRequest request, @RequestParam(defaultValue = "7") int days) {
        long learner = learner(request);
        if (!List.of(7, 30, 90).contains(days)) {
            throw invalid("Chọn khoảng thống kê 7, 30 hoặc 90 ngày.");
        }
        return Map.of("days", jdbc.sql("""
                WITH per_day AS (
                    SELECT vn_date(practiced_at) AS practiced_on, count(*) AS total FROM practice_attempt
                    WHERE learner_id = :learner GROUP BY vn_date(practiced_at)
                    UNION ALL SELECT vn_date(finished_at), count(*) FROM exam_attempt
                    WHERE learner_id = :learner AND status = 'SUBMITTED' GROUP BY vn_date(finished_at)
                )
                SELECT calendar.on_date::date AS day, coalesce((SELECT sum(p.total) FROM per_day p
                        WHERE p.practiced_on = calendar.on_date::date), 0) AS attempts,
                    (SELECT count(DISTINCT item_id) FROM practice_mastered_event n
                        WHERE n.learner_id = :learner AND n.mastered_on = calendar.on_date::date) AS new_mastered
                FROM generate_series(vn_date(now()) - (:days - 1), vn_date(now()), interval '1 day') calendar(on_date)
                ORDER BY calendar.on_date
                """).param("learner", learner).param("days", days).query().listOfRows());
    }

    @PostMapping("/quizzes")
    @ResponseStatus(HttpStatus.CREATED)
    PracticeQuiz.QuizView quiz(HttpServletRequest request, @RequestBody PracticeQuiz.QuizInput input) {
        return quiz.create(learner(request), input);
    }

    @PostMapping("/quizzes/{quizId}/answers")
    PracticeQuiz.AnswerView answer(HttpServletRequest request, @PathVariable UUID quizId,
            @RequestBody PracticeQuiz.Choice input) {
        return quiz.answer(learner(request), quizId, input);
    }

    @PostMapping("/writing")
    @ResponseStatus(HttpStatus.CREATED)
    PracticeWriting.View beginWriting(HttpServletRequest request, @RequestBody PracticeWriting.Begin input) {
        return writing.begin(learner(request), input);
    }

    @PostMapping("/writing/{sessionId}/strokes")
    PracticeWriting.View stroke(HttpServletRequest request, @PathVariable UUID sessionId,
            @RequestBody PracticeWriting.Stroke input) {
        return writing.stroke(learner(request), sessionId, input);
    }

    @PostMapping("/writing/{sessionId}/hint")
    PracticeWriting.View hint(HttpServletRequest request, @PathVariable UUID sessionId) {
        return writing.hint(learner(request), sessionId);
    }

    @PostMapping("/writing/{sessionId}/expire")
    PracticeWriting.View expire(HttpServletRequest request, @PathVariable UUID sessionId) {
        return writing.expire(learner(request), sessionId);
    }

    private long learner(HttpServletRequest request) {
        var actor = access.require(request);
        if (!"LEARNER".equals(actor.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "LEARNER_REQUIRED", "Cần đăng nhập với tài khoản người học.");
        }
        return actor.userId();
    }

    static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_INPUT", message);
    }

    static String mediaUrl(String key) {
        if (key == null || key.isBlank()) {
            return null;
        }
        URI uri;
        try {
            uri = URI.create(key);
        } catch (IllegalArgumentException ignored) {
            return null;
        }
        if (key.startsWith("/") && !key.startsWith("//") && uri.getHost() == null) {
            return key;
        }
        return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null && uri.getUserInfo() == null
                ? key : null;
    }
}
