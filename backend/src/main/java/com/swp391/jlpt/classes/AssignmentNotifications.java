package com.swp391.jlpt.classes;

import static com.swp391.jlpt.classes.ClassRules.params;

import com.swp391.jlpt.account.AccountMail;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Profile("platform")
@Service
class AssignmentNotifications {
    private final NamedParameterJdbcTemplate jdbc;
    private final AccountMail mail;
    private final AssignmentProgress progress;

    AssignmentNotifications(NamedParameterJdbcTemplate jdbc, AccountMail mail, AssignmentProgress progress) {
        this.jdbc = jdbc;
        this.mail = mail;
        this.progress = progress;
    }

    void newAssignment(long assignmentId) {
        var recipients = jdbc.queryForList("""
            WITH created AS (
                INSERT INTO notification (recipient_id, event_type, message, link_path)
                SELECT m.learner_id, 'ASSIGNMENT_CREATED', 'Có bài mới: ' || a.title,
                    '/#classes?classroomId=' || a.classroom_id || '&assignmentId=' || a.assignment_id
                FROM assignment a JOIN class_member m ON m.classroom_id = a.classroom_id
                JOIN user_account u ON u.user_id = m.learner_id
                WHERE a.assignment_id = :id AND m.status = 'ACTIVE' AND u.status = 'ACTIVE'
                RETURNING recipient_id, message
            )
            SELECT u.email, n.message FROM created n JOIN user_account u ON u.user_id = n.recipient_id
            """, params("id", assignmentId));
        afterCommit(recipients);
    }

    @Scheduled(initialDelayString = "${jlpt.classes.sweep-initial-delay:120000}",
        fixedDelayString = "${jlpt.classes.sweep-delay:60000}")
    @Transactional
    public void scan() {
        progress.reconcile(null, null);
        var reminders = jdbc.queryForList("""
            WITH created AS (
                INSERT INTO notification (recipient_id, event_type, message, link_path)
                SELECT s.learner_id, 'ASSIGNMENT_DUE_SOON', 'Bài sắp đến hạn: ' || a.title,
                    '/#classes?classroomId=' || a.classroom_id || '&assignmentId=' || a.assignment_id
                FROM submission s JOIN assignment a ON a.assignment_id = s.assignment_id
                JOIN class_member m ON m.classroom_id = s.classroom_id AND m.learner_id = s.learner_id
                JOIN user_account u ON u.user_id = m.learner_id
                WHERE a.status = 'OPEN' AND a.due_at > now() AND a.due_at <= now() + INTERVAL '24 hours'
                    AND s.status IN ('NOT_STARTED', 'IN_PROGRESS') AND m.status = 'ACTIVE' AND u.status = 'ACTIVE'
                ON CONFLICT DO NOTHING RETURNING recipient_id, message
            )
            SELECT u.email, n.message FROM created n JOIN user_account u ON u.user_id = n.recipient_id
            """, Map.of());
        afterCommit(reminders);
    }

    private void afterCommit(List<Map<String, Object>> notices) {
        if (notices.isEmpty() || !mail.enabled()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                for (var notice : notices) {
                    mail.send((String) notice.get("email"), "Nhắc học từ Komorebi", (String) notice.get("message"));
                }
            }
        });
    }
}
