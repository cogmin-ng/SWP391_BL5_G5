package com.swp391.jlpt.account;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Component
@Profile("platform")
public class AccountAccess {
    public record Actor(long userId, String role, boolean teacher) {
    }

    public record Session(long userId, String role, boolean teacher, String fullName, String email,
                          String status, boolean emailVerified, boolean mustChangePassword, String currentLevel,
                          int dailyGoal, boolean showFurigana, boolean showHanViet, String writingGrid,
                          boolean showStrokeHint, boolean soundEnabled, String avatarUrl) {
        boolean active() {
            return status.equals("ACTIVE") && !mustChangePassword;
        }

        Actor actor() {
            return new Actor(userId, role, teacher);
        }
    }

    static final String COOKIE = "komorebi_access";
    static final Duration SESSION_AGE = Duration.ofMinutes(15);
    static final SecureRandom RANDOM = new SecureRandom();
    private static final Pattern TOKEN = Pattern.compile("[A-Za-z0-9_-]{43}");
    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS");
    private static final String SELECT_SESSION = """
            SELECT u.user_id, u.account_type, u.full_name, u.email, u.status, u.email_verified,
                   u.must_change_password, u.current_level, u.daily_goal, u.show_furigana, u.show_han_viet,
                   u.writing_grid, u.show_stroke_hint, u.sound_enabled, u.avatar_key,
                   EXISTS (SELECT 1 FROM v_teacher t WHERE t.teacher_id = u.user_id) AS is_teacher
            FROM user_account u
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public AccountAccess(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Actor require(HttpServletRequest request) {
        Session session = requireSession(request);
        if (!session.active()) {
            throw AccountInputs.denied("Hoàn tất yêu cầu tài khoản trước khi sử dụng chức năng này.");
        }
        return session.actor();
    }

    public Actor optional(HttpServletRequest request) {
        Session session = current(request);
        return session == null || !session.active() ? null : session.actor();
    }

    Session requireSession(HttpServletRequest request) {
        Session current = current(request);
        if (current == null) {
            throw AccountInputs.unauthorized();
        }
        return current;
    }

    Session current(HttpServletRequest request) {
        requireSameOriginForMutation(request);
        String token = cookieValue(request, COOKIE);
        if (token == null || !TOKEN.matcher(token).matches()) {
            return null;
        }
        return jdbc.query(SELECT_SESSION + """
                JOIN account_session s ON s.user_id = u.user_id
                WHERE s.token_hash = :hash AND s.expires_at > now()
                  AND u.status IN ('ACTIVE', 'PENDING_DELETION')
                  AND (u.deletion_requested_at IS NULL OR u.deletion_requested_at > now() - interval '30 days')
                  AND (u.locked_until IS NULL OR u.locked_until <= now())
                """, Map.of("hash", digest(token)), (rs, row) -> mapSession(rs)).stream().findFirst().orElse(null);
    }

    Session byId(long id) {
        return jdbc.queryForObject(SELECT_SESSION + " WHERE u.user_id = :id", Map.of("id", id),
                (rs, row) -> mapSession(rs));
    }

    String issue(long id) {
        String token = randomToken();
        jdbc.update("""
                INSERT INTO account_session (token_hash, user_id, expires_at)
                VALUES (:hash, :id, now() + interval '15 minutes')
                """, Map.of("hash", digest(token), "id", id));
        return token;
    }

    void end(HttpServletRequest request) {
        requireSameOriginForMutation(request);
        String value = cookieValue(request, COOKIE);
        if (value != null && TOKEN.matcher(value).matches()) {
            jdbc.update("DELETE FROM account_session WHERE token_hash = :hash", Map.of("hash", digest(value)));
        }
    }

    void revoke(long userId) {
        jdbc.update("DELETE FROM account_session WHERE user_id = :id", Map.of("id", userId));
    }

    static void cookie(HttpHeaders headers, HttpServletRequest request, String name, String value, Duration age) {
        ResponseCookie cookie = ResponseCookie.from(name, value).httpOnly(true).secure(request.isSecure())
                .sameSite("Strict").path("/").maxAge(age).build();
        headers.add(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    static String cookieValue(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if (name.equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        return null;
    }

    static String randomToken() {
        byte[] randomBytes = new byte[32];
        RANDOM.nextBytes(randomBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
    }

    static String digest(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 unavailable", exception);
        }
    }

    private static void requireSameOriginForMutation(HttpServletRequest request) {
        String site = request.getHeader("Sec-Fetch-Site");
        if (!SAFE_METHODS.contains(request.getMethod()) && ("cross-site".equals(site) || "same-site".equals(site))) {
            throw AccountInputs.denied("Yêu cầu thay đổi phải xuất phát từ giao diện Komorebi.");
        }
    }

    private static Session mapSession(java.sql.ResultSet result) throws java.sql.SQLException {
        String avatarKey = result.getString("avatar_key");
        String avatarUrl = avatarKey == null ? null : "/api/v1/account/avatar";
        return new Session(result.getLong("user_id"), result.getString("account_type"), result.getBoolean("is_teacher"),
                result.getString("full_name"), result.getString("email"), result.getString("status"),
                result.getBoolean("email_verified"), result.getBoolean("must_change_password"),
                result.getString("current_level"), result.getInt("daily_goal"), result.getBoolean("show_furigana"),
                result.getBoolean("show_han_viet"), result.getString("writing_grid"), result.getBoolean("show_stroke_hint"),
                result.getBoolean("sound_enabled"), avatarUrl);
    }
}
