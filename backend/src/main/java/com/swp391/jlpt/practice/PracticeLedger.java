package com.swp391.jlpt.practice;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Profile("platform")
public class PracticeLedger {
    private static final int[] REVIEW_DAYS = {0, 1, 2, 4, 8, 16};
    private final JdbcClient jdbc;

    public PracticeLedger(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public void recordGrammar(long learnerId, long itemId, long grammarVersionId, UUID clientAttemptId,
            boolean passed) {
        record(learnerId, itemId, clientAttemptId, "GRAMMAR", grammarVersionId, passed, null, null);
    }

    @Transactional
    public Result record(long learnerId, long itemId, UUID clientAttemptId, String activity,
            Long grammarVersionId, Boolean passed, Integer errors, Boolean usedHint) {
        jdbc.sql("SELECT user_id FROM user_account WHERE user_id = :learner FOR UPDATE")
                .param("learner", learnerId).query(Long.class).single();
        var previous = jdbc.sql("""
                SELECT item_id, is_passed, xp_awarded FROM practice_attempt
                WHERE learner_id = :learner AND client_attempt_id = :attempt
                """).param("learner", learnerId).param("attempt", clientAttemptId)
                .query((row, index) -> new Previous(row.getLong(1), row.getObject(2, Boolean.class), row.getInt(3)))
                .optional();
        if (previous.isPresent()) {
            Previous existing = previous.get();
            Mastery current = mastery(learnerId, existing.itemId());
            return new Result(existing.passed(), current.level(), current.dueOn(), existing.xp());
        }
        LocalDate today = jdbc.sql("SELECT vn_date(now())").query(LocalDate.class).single();
        Mastery before = mastery(learnerId, itemId);
        boolean compoundKana = jdbc.sql("""
                SELECT coalesce(kana_group = 'COMBO', false) FROM study_item WHERE item_id = :item
                """).param("item", itemId).query(Boolean.class).single();
        Mastery after = compoundKana ? before : next(before, passed, today);
        if (!after.equals(before)) {
            jdbc.sql("""
                    INSERT INTO mastery (learner_id, item_id, mastery_level, due_on) VALUES (:learner, :item, :level, :due)
                    ON CONFLICT (learner_id, item_id) DO UPDATE
                    SET mastery_level = excluded.mastery_level, due_on = excluded.due_on, updated_at = now()
                    """).param("learner", learnerId).param("item", itemId).param("level", after.level())
                    .param("due", after.dueOn()).update();
        }
        int xp = awardXp(learnerId, itemId, activity, passed, today);
        long attempt = jdbc.sql("""
                INSERT INTO practice_attempt (learner_id, client_attempt_id, activity, item_id, grammar_version_id,
                    is_passed, stroke_error_count, used_hint, xp_awarded)
                VALUES (:learner, :attempt, :activity, :item, :version, :passed, :errors, :hint, :xp)
                RETURNING practice_attempt_id
                """).param("learner", learnerId).param("attempt", clientAttemptId).param("activity", activity)
                .param("item", itemId).param("version", grammarVersionId).param("passed", passed)
                .param("errors", errors).param("hint", usedHint).param("xp", xp).query(Long.class).single();
        if (before.level() < 4 && after.level() >= 4) {
            jdbc.sql("""
                    INSERT INTO practice_mastered_event VALUES (:attempt, :learner, :item, :day)
                    """).param("attempt", attempt).param("learner", learnerId).param("item", itemId)
                    .param("day", today).update();
        }
        awardBadges(learnerId);
        return new Result(passed, after.level(), after.dueOn(), xp);
    }

    private Mastery mastery(long learnerId, long itemId) {
        return jdbc.sql("SELECT mastery_level, due_on FROM mastery WHERE learner_id = :learner AND item_id = :item")
                .param("learner", learnerId).param("item", itemId)
                .query((row, index) -> new Mastery(row.getInt(1), row.getObject(2, LocalDate.class)))
                .optional().orElse(new Mastery(0, null));
    }

    static Mastery next(Mastery before, Boolean passed, LocalDate today) {
        if (passed == null || (!passed && before.level() == 0)) {
            return before;
        }
        if (!passed) {
            return new Mastery(1, today.plusDays(1));
        }
        if (before.level() != 0 && before.dueOn().isAfter(today)) {
            return before;
        }
        int next = Math.min(5, before.level() + 1);
        return new Mastery(next, today.plusDays(REVIEW_DAYS[next]));
    }

    private int awardXp(long learner, long item, String activity, Boolean passed, LocalDate today) {
        int proposed = switch (activity) {
            case "TRACE" -> 2;
            case "GRAMMAR" -> Boolean.TRUE.equals(passed) ? 5 : 0;
            default -> Boolean.TRUE.equals(passed) ? 10 : 0;
        };
        if (proposed == 0) {
            return 0;
        }
        int previousAwards = jdbc.sql("""
                SELECT count(*) FROM practice_attempt WHERE learner_id = :learner AND item_id = :item
                    AND practiced_at >= (:day::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
                    AND xp_awarded > 0
                """).param("learner", learner).param("item", item).param("day", today).query(Integer.class).single();
        return previousAwards < 3 ? proposed : 0;
    }

    public void awardBadges(long learner) {
        jdbc.sql("""
                INSERT INTO learner_badge (learner_id, badge_code)
                SELECT :learner, 'STREAK_7' WHERE EXISTS (
                    SELECT 1 FROM v_learner_streak WHERE learner_id = :learner AND best_streak >= 7
                )
                UNION ALL
                SELECT :learner, scope_type || ':' || scope_key FROM v_learner_progress
                WHERE learner_id = :learner AND percent = 100
                    AND (scope_type IN ('KANA_TABLE','TOPIC') OR (scope_type = 'LEVEL' AND scope_key = 'N5'))
                ON CONFLICT DO NOTHING
                """).param("learner", learner).update();
    }

    public List<java.util.Map<String, Object>> badges(long learner) {
        return jdbc.sql("SELECT badge_code, earned_at FROM learner_badge WHERE learner_id = :learner ORDER BY earned_at")
                .param("learner", learner).query().listOfRows();
    }

    record Mastery(int level, LocalDate dueOn) { }
    private record Previous(long itemId, Boolean passed, int xp) { }
    public record Result(Boolean passed, int masteryLevel, LocalDate dueOn, int xpAwarded) { }
}
