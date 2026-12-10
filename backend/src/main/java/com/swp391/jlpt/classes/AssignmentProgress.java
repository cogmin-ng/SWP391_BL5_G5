package com.swp391.jlpt.classes;

import static com.swp391.jlpt.classes.ClassRules.params;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

@Profile("platform")
@Service
class AssignmentProgress {
    private final NamedParameterJdbcTemplate jdbc;

    AssignmentProgress(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    void reconcile(Long classroomId, Long learnerId) {
        var bindings = params("classroomId", classroomId, "learnerId", learnerId);
        jdbc.update("""
            WITH completed AS (
                SELECT s.assignment_id, s.learner_id, ea.exam_attempt_id, ea.started_at, ea.finished_at
                FROM submission s
                JOIN assignment a ON a.assignment_id = s.assignment_id
                JOIN class_member member ON member.classroom_id = s.classroom_id AND member.learner_id = s.learner_id
                CROSS JOIN LATERAL (
                    SELECT exam_attempt_id, started_at, finished_at FROM exam_attempt
                    WHERE exam_id = a.exam_id AND learner_id = s.learner_id AND mode = 'MOCK' AND status = 'SUBMITTED'
                        AND started_at > a.assigned_at
                        AND (a.closed_at IS NULL OR finished_at <= a.closed_at)
                    ORDER BY started_at, exam_attempt_id LIMIT 1
                ) ea
                WHERE (a.status = 'OPEN' AND s.status IN ('NOT_STARTED', 'IN_PROGRESS')
                    OR a.status = 'CLOSED' AND s.status = 'MISSED')
                    AND member.status = 'ACTIVE'
                    AND (CAST(:classroomId AS BIGINT) IS NULL OR s.classroom_id = :classroomId)
                    AND (CAST(:learnerId AS BIGINT) IS NULL OR s.learner_id = :learnerId)
            )
            UPDATE submission s
            SET status = 'SUBMITTED', started_at = COALESCE(s.started_at, c.started_at),
                submitted_at = c.finished_at, exam_attempt_id = c.exam_attempt_id
            FROM completed c
            WHERE s.assignment_id = c.assignment_id AND s.learner_id = c.learner_id
                AND s.status IN ('NOT_STARTED', 'IN_PROGRESS', 'MISSED')
            """, bindings);

        jdbc.update("""
            WITH completed AS (
                SELECT s.assignment_id, s.learner_id, COALESCE(qualifying.finished_at, now()) AS finished_at
                FROM submission s
                JOIN assignment a ON a.assignment_id = s.assignment_id
                JOIN class_member member ON member.classroom_id = s.classroom_id AND member.learner_id = s.learner_id
                CROSS JOIN LATERAL (
                    SELECT MAX(result.passed_at) AS finished_at
                    FROM assignment_item ai
                    JOIN study_item item ON item.item_id = ai.item_id
                    LEFT JOIN LATERAL (
                        SELECT MIN(practiced_at) AS passed_at
                        FROM practice_attempt
                        WHERE item_id = ai.item_id AND learner_id = s.learner_id AND is_passed
                            AND practiced_at > a.assigned_at
                            AND ((a.assignment_type = 'GRAMMAR_SET' AND activity = 'GRAMMAR')
                                OR (a.assignment_type <> 'GRAMMAR_SET' AND activity IN ('RECALL', 'CHALLENGE', 'LISTEN_WRITE')))
                    ) result ON TRUE
                    WHERE ai.assignment_id = a.assignment_id
                        AND (item.item_type <> 'GRAMMAR' OR EXISTS (
                            SELECT 1 FROM grammar_version g WHERE g.item_id = item.item_id AND g.status = 'PUBLISHED'))
                    HAVING COUNT(*) FILTER (WHERE result.passed_at IS NULL) = 0
                ) qualifying
                WHERE a.status = 'OPEN' AND a.assignment_type IN ('KANA_SET', 'KANJI_SET', 'GRAMMAR_SET')
                    AND s.status IN ('NOT_STARTED', 'IN_PROGRESS') AND member.status = 'ACTIVE'
                    AND (CAST(:classroomId AS BIGINT) IS NULL OR s.classroom_id = :classroomId)
                    AND (CAST(:learnerId AS BIGINT) IS NULL OR s.learner_id = :learnerId)
            )
            UPDATE submission s
            SET status = 'SUBMITTED', started_at = COALESCE(s.started_at, c.finished_at), submitted_at = c.finished_at
            FROM completed c
            WHERE s.assignment_id = c.assignment_id AND s.learner_id = c.learner_id
                AND s.status IN ('NOT_STARTED', 'IN_PROGRESS')
            """, bindings);
    }
}
