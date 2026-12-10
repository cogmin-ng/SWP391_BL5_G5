package com.swp391.jlpt.account;

import com.swp391.jlpt.platform.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;

@Service
@Profile("platform")
class AccountAuthentication {
    record Credential(long id, String role, String status, String passwordHash, String googleSub, boolean verified,
                      boolean locked, boolean pendingExpired) {
    }

    record Login(AccountAccess.Session session, String token) {
    }

    private static final String CREDENTIAL = """
            SELECT u.user_id, u.account_type, u.status, u.password_hash, u.google_sub, u.email_verified,
                   coalesce(u.locked_until > now(), false) AS locked,
                   coalesce(u.deletion_requested_at <= now() - interval '30 days', false) AS pending_expired
            FROM user_account u
            """;

    private final NamedParameterJdbcTemplate jdbc;
    private final AccountAccess access;
    private final AccountMail mail;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    private final String dummy = passwords.encode(AccountAccess.randomToken());
    private final SecretKeySpec otpKey;

    AccountAuthentication(NamedParameterJdbcTemplate jdbc, AccountAccess access, AccountMail mail,
                          @Value("${jlpt.auth.otp-secret:}") String otpSecret) {
        this.jdbc = jdbc;
        this.access = access;
        this.mail = mail;
        this.otpKey = new SecretKeySpec((otpSecret.isBlank() ? AccountAccess.randomToken() : otpSecret)
                .getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    @Transactional
    Login register(String name, String email, String password) {
        long id = create(name, email, password, "LEARNER", false);
        return authenticated(id);
    }

    long create(String name, String email, String password, String role, boolean mustChangePassword) {
        String validatedName = AccountInputs.text(name, "Họ tên", 100);
        String address = AccountInputs.email(email);
        String raw = AccountInputs.password(password);
        try {
            return jdbc.queryForObject("""
                    INSERT INTO user_account (account_type, email, full_name, password_hash, must_change_password)
                    VALUES (:role, :email, :name, :hash, :mustChangePassword) RETURNING user_id
                    """, Map.of("role", role, "email", address, "name", validatedName,
                    "hash", passwords.encode(raw), "mustChangePassword", mustChangePassword), Long.class);
        } catch (DuplicateKeyException exception) {
            throw AccountInputs.conflict("EMAIL_ALREADY_USED", "Email đã được sử dụng.");
        }
    }

    @Transactional(noRollbackFor = ApiException.class)
    Login login(String email, String password) {
        String address;
        try {
            address = AccountInputs.email(email);
        } catch (ApiException exception) {
            throw AccountInputs.invalidLogin();
        }
        Credential account = credential(CREDENTIAL + " WHERE lower(u.email) = :email FOR UPDATE",
                Map.of("email", address));
        boolean match = matches(password, account == null ? null : account.passwordHash());
        if (available(account) && match) {
            return authenticated(account.id());
        }
        if (available(account)) {
            jdbc.update("""
                    UPDATE user_account
                    SET failed_login_count = CASE WHEN locked_until <= now() THEN 1 ELSE failed_login_count + 1 END,
                        locked_until = CASE WHEN locked_until <= now() THEN NULL
                                            WHEN failed_login_count >= 4 THEN now() + interval '15 minutes'
                                            ELSE NULL END
                    WHERE user_id = :id
                    """, Map.of("id", account.id()));
            Integer fails = jdbc.queryForObject("SELECT failed_login_count FROM user_account WHERE user_id = :id",
                    Map.of("id", account.id()), Integer.class);
            if (fails != null && fails >= 5) {
                access.revoke(account.id());
            }
        }
        throw AccountInputs.invalidLogin();
    }

    @Transactional
    Login google(GoogleIdentity.Claims identity) {
        Credential linked = credential(CREDENTIAL + " WHERE u.google_sub = :sub FOR UPDATE",
                Map.of("sub", identity.sub()));
        if (linked != null) {
            if (!available(linked) || !linked.role().equals("LEARNER")) {
                throw AccountInputs.invalidLogin();
            }
            return authenticated(linked.id());
        }

        String email = AccountInputs.email(identity.email());
        Credential existing = credential(CREDENTIAL + " WHERE lower(u.email) = :email FOR UPDATE",
                Map.of("email", email));
        long id;
        if (existing == null) {
            if (!identity.authoritative()) {
                throw AccountInputs.invalidLogin();
            }
            String name = identity.name() == null || identity.name().isBlank() ? "Học viên" : identity.name().strip();
            name = name.substring(0, Math.min(name.length(), 100));
            try {
                id = jdbc.queryForObject("""
                        INSERT INTO user_account (email, full_name, google_sub, email_verified)
                        VALUES (:email, :name, :sub, true) RETURNING user_id
                        """, Map.of("email", email, "name", name, "sub", identity.sub()), Long.class);
            } catch (DuplicateKeyException exception) {
                throw AccountInputs.invalidLogin();
            }
        } else {
            if (!identity.authoritative() || !available(existing) || !existing.role().equals("LEARNER")
                    || existing.googleSub() != null) {
                throw AccountInputs.invalidLogin();
            }
            id = existing.id();
            jdbc.update("""
                    UPDATE user_account SET google_sub = :sub, email_verified = true,
                        password_hash = CASE WHEN email_verified THEN password_hash ELSE NULL END,
                        reset_otp_hash = NULL, reset_otp_expires_at = NULL, reset_otp_failed_count = 0
                    WHERE user_id = :id
                    """, Map.of("sub", identity.sub(), "id", id));
            if (!existing.verified()) {
                access.revoke(id);
            }
        }
        return authenticated(id);
    }

    @Transactional
    void forgotPassword(String email) {
        String address = AccountInputs.email(email);
        if (!mail.enabled()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "ACCOUNT_EMAIL_UNAVAILABLE",
                    "Kênh gửi OTP chưa được cấu hình.");
        }
        // Every syntactically valid address gets the same HTTP response.
        String code = String.format(Locale.ROOT, "%06d", AccountAccess.RANDOM.nextInt(1_000_000));
        int changed = jdbc.update("""
                UPDATE user_account
                SET reset_otp_hash = :hash, reset_otp_expires_at = now() + interval '10 minutes',
                    reset_otp_failed_count = 0
                WHERE lower(email) = :email AND status IN ('ACTIVE', 'PENDING_DELETION')
                  AND (reset_otp_expires_at IS NULL OR reset_otp_expires_at < now() + interval '9 minutes')
                """, Map.of("hash", otpHash(address, code), "email", address));
        if (changed > 0) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    mail.send(address, "Mã đặt lại mật khẩu Komorebi",
                            "Mã OTP của bạn là " + code + ". Mã có hiệu lực trong 10 phút.");
                }
            });
        }
    }

    @Transactional(noRollbackFor = ApiException.class)
    void resetPassword(String email, String code, String password) {
        String address = AccountInputs.email(email);
        if (code == null || !code.matches("[0-9]{6}")) {
            throw AccountInputs.invalid("Mã OTP cần gồm 6 chữ số.");
        }
        AccountInputs.password(password);
        String expected = otpHash(address, code);
        Long target = jdbc.query("""
                SELECT user_id FROM user_account
                WHERE lower(email) = :email AND status IN ('ACTIVE', 'PENDING_DELETION')
                    AND reset_otp_hash = :hash AND reset_otp_expires_at > now() FOR UPDATE
                """, Map.of("email", address, "hash", expected), (rs, row) -> rs.getLong("user_id"))
                .stream().findFirst().orElse(null);
        if (target == null) {
            jdbc.update("""
                    UPDATE user_account SET
                        reset_otp_failed_count = reset_otp_failed_count + 1,
                        reset_otp_hash = CASE WHEN reset_otp_failed_count >= 5 THEN NULL ELSE reset_otp_hash END,
                        reset_otp_expires_at = CASE WHEN reset_otp_failed_count >= 5 THEN NULL ELSE reset_otp_expires_at END
                    WHERE lower(email) = :email AND reset_otp_expires_at > now()
                    """, Map.of("email", address));
            throw AccountInputs.invalid("Mã OTP sai hoặc đã hết hạn.");
        }
        replacePassword(target, password, true);
        access.revoke(target);
    }

    @Transactional
    Login changePassword(AccountAccess.Session session, String existing, String next) {
        if (!session.status().equals("ACTIVE")) {
            throw AccountInputs.denied("Hủy yêu cầu xóa trước khi đổi mật khẩu.");
        }
        AccountInputs.password(next);
        Credential account = credential(CREDENTIAL + " WHERE u.user_id = :id FOR UPDATE",
                Map.of("id", session.userId()));
        if (!available(account) || !matches(existing, account.passwordHash())) {
            throw AccountInputs.invalid("Mật khẩu hiện tại không hợp lệ.");
        }
        replacePassword(session.userId(), next, false);
        access.revoke(session.userId());
        return authenticated(session.userId());
    }

    private void replacePassword(long id, String password, boolean verified) {
        jdbc.update("""
                UPDATE user_account SET password_hash = :hash, must_change_password = false,
                    email_verified = :verified OR email_verified,
                    reset_otp_hash = NULL, reset_otp_expires_at = NULL, reset_otp_failed_count = 0
                WHERE user_id = :id
                """, Map.of("hash", passwords.encode(password), "verified", verified, "id", id));
    }

    private boolean matches(String raw, String hash) {
        if (raw == null || raw.getBytes(StandardCharsets.UTF_8).length > 72) {
            return false;
        }
        return passwords.matches(raw, hash == null ? dummy : hash) && hash != null;
    }

    private Credential credential(String sql, Map<String, ?> parameters) {
        return jdbc.query(sql, parameters, (rs, row) -> new Credential(rs.getLong("user_id"),
                rs.getString("account_type"), rs.getString("status"), rs.getString("password_hash"),
                rs.getString("google_sub"), rs.getBoolean("email_verified"), rs.getBoolean("locked"),
                rs.getBoolean("pending_expired"))).stream().findFirst().orElse(null);
    }

    private static boolean available(Credential account) {
        return account != null && !account.locked() && !account.pendingExpired()
                && (account.status().equals("ACTIVE") || account.status().equals("PENDING_DELETION"));
    }

    private Login authenticated(long id) {
        jdbc.update("""
                UPDATE user_account SET last_login_at = now(), failed_login_count = 0, locked_until = NULL
                WHERE user_id = :id
                """, Map.of("id", id));
        return new Login(access.byId(id), access.issue(id));
    }

    private String otpHash(String address, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(otpKey);
            return HexFormat.of().formatHex(mac.doFinal((address + "|" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("HmacSHA256 unavailable", exception);
        }
    }
}
