package com.swp391.jlpt.account;

import com.swp391.jlpt.account.AccountAccess.Actor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Profile;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@Profile("platform")
@EnableScheduling
class AccountAdministration {
    private static final Set<String> ROLES = Set.of("LEARNER", "CONTENT_MANAGER", "ADMIN");
    private static final Set<String> STAFF = Set.of("CONTENT_MANAGER", "ADMIN");
    private static final Set<String> STATUSES = Set.of("ACTIVE", "INACTIVE", "PENDING_DELETION", "DELETED");
    private static final Set<String> ACTIONS = Set.of("DEACTIVATE", "REACTIVATE", "UNLOCK");
    private static final String ACCOUNT_FIELDS = """
            user_id AS "userId", account_type AS role, full_name AS "fullName", email, status,
            locked_until AS "lockedUntil", coalesce(locked_until > now(), false) AS locked,
            email_verified AS "emailVerified", created_at AS "createdAt"
            """;

    private final NamedParameterJdbcTemplate jdbc;
    private final AccountAccess access;
    private final AccountAuthentication login;
    private final String adminEmail;
    private final String adminName;
    private final String adminPassword;

    AccountAdministration(NamedParameterJdbcTemplate jdbc, AccountAccess access, AccountAuthentication login,
                          @Value("${jlpt.bootstrap.admin-email:}") String adminEmail,
                          @Value("${jlpt.bootstrap.admin-name:Quản trị Komorebi}") String adminName,
                          @Value("${jlpt.bootstrap.admin-password:}") String adminPassword) {
        this.jdbc = jdbc;
        this.access = access;
        this.login = login;
        this.adminEmail = adminEmail;
        this.adminName = adminName;
        this.adminPassword = adminPassword;
    }

    List<Map<String, Object>> users(Actor admin, String query, String role, String status) {
        requireAdmin(admin);
        String safeQuery = query == null || query.isBlank() ? "" : AccountInputs.text(query, "Tìm kiếm", 100);
        return jdbc.queryForList("SELECT " + ACCOUNT_FIELDS + """
                FROM user_account WHERE (:role = '' OR account_type = :role) AND (:status = '' OR status = :status)
                    AND (:query = '' OR strpos(lower(coalesce(email, '') || ' ' || coalesce(full_name, '')),
                        lower(:query)) > 0)
                ORDER BY user_id DESC LIMIT 100
                """, Map.of("query", safeQuery, "role", filter(role, ROLES, "Vai trò"),
                "status", filter(status, STATUSES, "Trạng thái")));
    }

    @Transactional
    Map<String, Object> addStaff(Actor admin, String name, String email, String password, String role) {
        requireAdmin(admin);
        long id = login.create(name, email, password, AccountInputs.choice(role, STAFF, "Vai trò"), true);
        audit(admin.userId(), id, "CREATE_ACCOUNT", "Tạo tài khoản nhân sự");
        return user(id);
    }

    @Transactional
    Map<String, Object> changeStatus(Actor admin, long id, String change, String reason) {
        requireAdmin(admin);
        String action = AccountInputs.choice(change, ACTIONS, "Thao tác");
        String note = AccountInputs.text(reason, "Lý do", 1000);
        lockAdminRoster();
        Map<String, Object> account = lockAccount(id);
        String status = (String) account.get("status");
        if ("DEACTIVATE".equals(action)) {
            if (id == admin.userId()) {
                throw AccountInputs.conflict("ACCOUNT_SELF_DEACTIVATE", "Không thể vô hiệu hóa chính tài khoản của mình.");
            }
            if (!"ACTIVE".equals(status)) {
                throw transition();
            }
            checkLastAdmin(account);
            jdbc.update("UPDATE user_account SET status = 'INACTIVE' WHERE user_id = :id", Map.of("id", id));
            access.revoke(id);
        } else if ("REACTIVATE".equals(action)) {
            if (!"INACTIVE".equals(status)) {
                throw transition();
            }
            jdbc.update("UPDATE user_account SET status = 'ACTIVE' WHERE user_id = :id", Map.of("id", id));
        } else {
            if ("DELETED".equals(status) || jdbc.update("""
                    UPDATE user_account SET locked_until = NULL, failed_login_count = 0
                    WHERE user_id = :id AND locked_until > now()
                    """, Map.of("id", id)) == 0) {
                throw transition();
            }
        }
        audit(admin.userId(), id, action, note);
        return user(id);
    }

    List<Map<String, Object>> audits(Actor admin, Long actorId, String action, LocalDate from, LocalDate to) {
        requireAdmin(admin);
        if ((from != null && to != null && from.isAfter(to)) || (actorId != null && actorId < 1)) {
            throw AccountInputs.invalid("Bộ lọc nhật ký không hợp lệ.");
        }
        var parameters = new org.springframework.jdbc.core.namedparam.MapSqlParameterSource()
                .addValue("actor", actorId, java.sql.Types.BIGINT)
                .addValue("action", action == null || action.isBlank() ? "" : AccountInputs.text(action, "Thao tác", 20))
                .addValue("from", from, java.sql.Types.DATE).addValue("to", to, java.sql.Types.DATE);
        return jdbc.queryForList("""
                SELECT a.audit_log_id AS id, a.actor_id AS "actorId", u.full_name AS "actorName", a.action,
                    a.target_user_id AS "targetUserId", a.target_application_id AS "targetApplicationId",
                    a.target_exam_id AS "targetExamId", a.target_grammar_version_id AS "targetGrammarVersionId",
                    a.target_question_id AS "targetQuestionId", a.target_question_group_id AS "targetQuestionGroupId",
                    a.reason, a.created_at AS "createdAt"
                FROM audit_log a JOIN user_account u ON u.user_id = a.actor_id
                WHERE a.created_at >= now() - interval '180 days'
                    AND (:actor IS NULL OR a.actor_id = :actor) AND (:action = '' OR a.action = :action)
                    AND (:from IS NULL OR vn_date(a.created_at) >= :from) AND (:to IS NULL OR vn_date(a.created_at) <= :to)
                ORDER BY a.created_at DESC, a.audit_log_id DESC LIMIT 100
                """, parameters);
    }

    Map<String, Object> dashboard(Actor admin) {
        requireAdmin(admin);
        return jdbc.queryForMap("""
                SELECT (SELECT count(*) FROM user_account WHERE account_type = 'LEARNER' AND status <> 'DELETED') AS learners,
                    (SELECT count(*) FROM v_teacher) AS teachers,
                    (SELECT count(*) FROM user_account WHERE account_type = 'CONTENT_MANAGER' AND status <> 'DELETED') AS "contentManagers",
                    (SELECT count(*) FROM user_account WHERE account_type = 'ADMIN' AND status <> 'DELETED') AS admins,
                    (SELECT count(*) FROM teacher_application WHERE status = 'PENDING') AS "pendingApplications",
                    ((SELECT count(*) FROM exam WHERE status = 'PUBLISHED' AND reviewed_at IS NULL) +
                     (SELECT count(*) FROM grammar_version WHERE status = 'PUBLISHED' AND reviewed_at IS NULL)) AS "pendingReview",
                    (SELECT count(*) FROM content_report WHERE status = 'OPEN') AS "openReports",
                    (SELECT count(*) FROM (
                        SELECT learner_id FROM practice_attempt WHERE vn_date(practiced_at) = vn_date(now())
                        UNION
                        SELECT learner_id FROM exam_attempt WHERE status = 'SUBMITTED' AND vn_date(finished_at) = vn_date(now())
                    ) daily) AS "activeLearnersToday"
                """, Map.of());
    }

    @Transactional
    void requestDeletion(Actor actor) {
        lockAdminRoster();
        Map<String, Object> account = lockAccount(actor.userId());
        if (!"ACTIVE".equals(account.get("status"))) {
            throw transition();
        }
        checkLastAdmin(account);
        Boolean openClass = jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM classroom WHERE teacher_id = :id AND status = 'ACTIVE')
                """, Map.of("id", actor.userId()), Boolean.class);
        if (Boolean.TRUE.equals(openClass)) {
            throw AccountInputs.conflict("ACCOUNT_HAS_ACTIVE_CLASSES", "Cần lưu trữ hết lớp đang mở trước khi yêu cầu xóa.");
        }
        jdbc.update("""
                UPDATE user_account SET status = 'PENDING_DELETION', deletion_requested_at = now()
                WHERE user_id = :id
                """, Map.of("id", actor.userId()));
        access.revoke(actor.userId());
    }

    @Transactional
    AccountAccess.Session cancelDeletion(AccountAccess.Session session) {
        int updated = jdbc.update("""
                UPDATE user_account SET status = 'ACTIVE', deletion_requested_at = NULL
                WHERE user_id = :id AND status = 'PENDING_DELETION'
                      AND deletion_requested_at > now() - interval '30 days'
                """, Map.of("id", session.userId()));
        if (updated == 0) {
            throw transition();
        }
        return access.byId(session.userId());
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void bootstrap() {
        if (adminEmail.isBlank() && adminPassword.isBlank()) {
            return;
        }
        lockAdminRoster();
        Integer count = jdbc.queryForObject("SELECT count(*) FROM user_account WHERE account_type = 'ADMIN'",
                Map.of(), Integer.class);
        if (count != null && count == 0) {
            login.create(adminName, adminEmail, adminPassword, "ADMIN", true);
        }
    }

    @Scheduled(fixedDelayString = "${jlpt.auth.cleanup-ms:3600000}", initialDelayString = "${jlpt.auth.cleanup-ms:3600000}")
    @Transactional
    public void cleanExpired() {
        jdbc.update("DELETE FROM account_session WHERE expires_at <= now()", Map.of());
        List<Long> expired = jdbc.queryForList("""
                UPDATE user_account SET email = NULL, full_name = NULL, google_sub = NULL, password_hash = NULL,
                    avatar_key = NULL, reset_otp_hash = NULL, reset_otp_expires_at = NULL, reset_otp_failed_count = 0,
                    failed_login_count = 0, locked_until = NULL, last_login_at = NULL, current_level = NULL,
                    email_verified = false, must_change_password = false, status = 'DELETED', deleted_at = now(),
                    deletion_requested_at = NULL
                WHERE status = 'PENDING_DELETION' AND deletion_requested_at <= now() - interval '30 days'
                RETURNING user_id
                """, Map.of(), Long.class);
        for (long id : expired) {
            access.revoke(id);
            jdbc.update("DELETE FROM account_avatar WHERE user_id = :id", Map.of("id", id));
            jdbc.update("DELETE FROM notification WHERE recipient_id = :id", Map.of("id", id));
            jdbc.update("""
                    UPDATE teacher_application SET experience = '', certificate = NULL, specialty = 'Đã xóa',
                        region = 'Đã xóa', contact_channel = '', is_experience_public = false,
                        is_certificate_public = false, is_contact_public = false
                    WHERE applicant_id = :id
                    """, Map.of("id", id));
        }
    }

    private void checkLastAdmin(Map<String, Object> account) {
        if ("ADMIN".equals(account.get("role"))) {
            Integer count = jdbc.queryForObject("""
                    SELECT count(*) FROM user_account WHERE account_type = 'ADMIN' AND status = 'ACTIVE'
                    """, Map.of(), Integer.class);
            if (count != null && count <= 1) {
                throw AccountInputs.conflict("LAST_ACTIVE_ADMIN", "Cần giữ ít nhất một Admin đang hoạt động.");
            }
        }
    }

    private void lockAdminRoster() {
        jdbc.queryForObject("SELECT 1 FROM pg_advisory_xact_lock(39101)", Map.of(), Integer.class);
    }

    private Map<String, Object> lockAccount(long id) {
        return jdbc.queryForList("SELECT " + ACCOUNT_FIELDS + " FROM user_account WHERE user_id = :id FOR UPDATE",
                Map.of("id", id)).stream().findFirst()
                .orElseThrow(() -> AccountInputs.missing("Không tìm thấy tài khoản."));
    }

    private Map<String, Object> user(long id) {
        return jdbc.queryForMap("SELECT " + ACCOUNT_FIELDS + " FROM user_account WHERE user_id = :id", Map.of("id", id));
    }

    private void audit(long actor, long id, String action, String note) {
        jdbc.update("""
                INSERT INTO audit_log (actor_id, action, target_user_id, reason)
                VALUES (:actor, :action, :id, :note)
                """, Map.of("actor", actor, "action", action, "id", id, "note", note));
    }

    private static void requireAdmin(Actor actor) {
        if (!actor.role().equals("ADMIN")) {
            throw AccountInputs.denied("Chức năng chỉ dành cho Admin.");
        }
    }

    private static String filter(String value, Set<String> members, String label) {
        return value == null || value.isBlank() ? "" : AccountInputs.choice(value, members, label);
    }

    private static RuntimeException transition() {
        return AccountInputs.conflict("ACCOUNT_STATE_CONFLICT", "Thao tác không phù hợp với trạng thái tài khoản hiện tại.");
    }
}
