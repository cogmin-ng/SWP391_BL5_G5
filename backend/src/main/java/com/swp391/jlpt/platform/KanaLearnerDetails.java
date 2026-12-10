package com.swp391.jlpt.platform;

import com.swp391.jlpt.account.AccountAccess;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
@Profile("platform")
public class KanaLearnerDetails {
    private final AccountAccess access;
    private final JdbcClient jdbc;

    public KanaLearnerDetails(AccountAccess access, JdbcClient jdbc) {
        this.access = access;
        this.jdbc = jdbc;
    }

    public Details find(HttpServletRequest request, String glyph) {
        var actor = access.optional(request);
        boolean learner = actor != null && "LEARNER".equals(actor.role());
        Long id = learner ? actor.userId() : null;
        return jdbc.sql("""
                SELECT i.item_id, CASE WHEN :learner IS NOT NULL AND i.kana_group <> 'COMBO'
                    THEN coalesce(m.mastery_level, 0) END
                FROM study_item i LEFT JOIN mastery m ON m.item_id = i.item_id AND m.learner_id = :learner
                WHERE i.item_type = 'KANA' AND i.item_text = :glyph
                """).param("learner", id, java.sql.Types.BIGINT).param("glyph", glyph)
                .query((row, index) -> new Details(row.getLong(1), row.getObject(2, Integer.class)))
                .optional().orElse(new Details(null, null));
    }

    public record Details(Long itemId, Integer masteryLevel) { }
}
