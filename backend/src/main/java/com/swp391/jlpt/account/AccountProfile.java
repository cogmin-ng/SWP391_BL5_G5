package com.swp391.jlpt.account;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@Profile("platform")
class AccountProfile {
    record Settings(String fullName, String currentLevel, Integer dailyGoal, Boolean showFurigana,
                    Boolean showHanViet, String writingGrid, Boolean showStrokeHint, Boolean soundEnabled) {
    }

    record Avatar(String contentType, byte[] bytes) {
    }

    private static final int MAX_IMAGE_BYTES = 2 * 1024 * 1024;
    private static final Set<String> LEVELS = Set.of("INTRO", "N5", "N4");
    private static final Set<String> GRIDS = Set.of("CROSS", "PLAIN");
    private static final String FEEDBACK_COLUMNS = """
            feedback_id AS id, reporter_id AS "reporterId", description, status,
            created_at AS "createdAt", handler_note AS "handlerNote", handled_at AS "handledAt"
            """;
    private final NamedParameterJdbcTemplate jdbc;
    private final AccountAccess access;

    AccountProfile(NamedParameterJdbcTemplate jdbc, AccountAccess access) {
        this.jdbc = jdbc;
        this.access = access;
    }

    @Transactional
    AccountAccess.Session updateSettings(long id, Settings settings) {
        if (settings == null || settings.dailyGoal() == null || settings.dailyGoal() < 1 || settings.dailyGoal() > 20
                || settings.showFurigana() == null || settings.showHanViet() == null
                || settings.showStrokeHint() == null || settings.soundEnabled() == null) {
            throw AccountInputs.invalid("Cần nhập đủ cài đặt và chọn mục tiêu từ 1 đến 20.");
        }
        jdbc.update("""
                UPDATE user_account SET full_name = :name, current_level = :level, daily_goal = :goal,
                    show_furigana = :furigana, show_han_viet = :hanViet, writing_grid = :grid,
                    show_stroke_hint = :hint, sound_enabled = :sound
                WHERE user_id = :id AND status = 'ACTIVE'
                """, Map.of("name", AccountInputs.text(settings.fullName(), "Họ tên", 100),
                "level", AccountInputs.choice(settings.currentLevel(), LEVELS, "Cấp học"),
                "goal", settings.dailyGoal(), "furigana", settings.showFurigana(), "hanViet", settings.showHanViet(),
                "grid", AccountInputs.choice(settings.writingGrid(), GRIDS, "Lưới viết"),
                "hint", settings.showStrokeHint(), "sound", settings.soundEnabled(), "id", id));
        return access.byId(id);
    }

    @Transactional
    AccountAccess.Session updateAvatar(long id, String content) {
        Avatar avatar = parseAvatar(content);
        jdbc.update("""
                INSERT INTO account_avatar (user_id, content_type, image_bytes) VALUES (:id, :type, :bytes)
                ON CONFLICT (user_id) DO UPDATE SET content_type = EXCLUDED.content_type,
                    image_bytes = EXCLUDED.image_bytes
                """, Map.of("id", id, "type", avatar.contentType(), "bytes", avatar.bytes()));
        jdbc.update("UPDATE user_account SET avatar_key = :key WHERE user_id = :id",
                Map.of("key", "account-avatar/" + id, "id", id));
        return access.byId(id);
    }

    Avatar avatar(long id) {
        return jdbc.query("SELECT content_type, image_bytes FROM account_avatar WHERE user_id = :id", Map.of("id", id),
                (rs, row) -> new Avatar(rs.getString("content_type"), rs.getBytes("image_bytes")))
                .stream().findFirst().orElseThrow(() -> AccountInputs.missing("Chưa có ảnh đại diện."));
    }

    @Transactional
    AccountAccess.Session removeAvatar(long id) {
        jdbc.update("DELETE FROM account_avatar WHERE user_id = :id", Map.of("id", id));
        jdbc.update("UPDATE user_account SET avatar_key = NULL WHERE user_id = :id", Map.of("id", id));
        return access.byId(id);
    }

    Map<String, Object> exportAccount(long id) {
        Map<String, Long> key = Map.of("id", id);
        return Map.of("profile", access.byId(id),
                "mastery", jdbc.queryForList("""
                        SELECT item_id, mastery_level, due_on, updated_at
                        FROM mastery WHERE learner_id = :id ORDER BY item_id
                        """, key),
                "practice", jdbc.queryForList("""
                        SELECT item_id, activity, is_passed, xp_awarded, practiced_at
                        FROM practice_attempt WHERE learner_id = :id ORDER BY practiced_at
                        """, key),
                "examAttempts", jdbc.queryForList("""
                        SELECT exam_attempt_id, exam_id, mode, status, started_at, finished_at, xp_awarded
                        FROM exam_attempt WHERE learner_id = :id ORDER BY started_at
                        """, key),
                "submissions", jdbc.queryForList("""
                        SELECT assignment_id, classroom_id, status, started_at, submitted_at, teacher_comment
                        FROM submission WHERE learner_id = :id ORDER BY assignment_id
                        """, key));
    }

    List<Map<String, Object>> notifications(long id) {
        return jdbc.queryForList("""
                SELECT notification_id AS id, event_type AS "eventType", message, link_path AS "linkPath",
                    created_at AS "createdAt", read_at AS "readAt"
                FROM notification WHERE recipient_id = :id ORDER BY created_at DESC, notification_id DESC LIMIT 100
                """, Map.of("id", id));
    }

    void readNotification(long user, long id) {
        if (jdbc.update("""
                UPDATE notification SET read_at = coalesce(read_at, now())
                WHERE notification_id = :id AND recipient_id = :user
                """, Map.of("id", id, "user", user)) == 0) {
            throw AccountInputs.missing("Không tìm thấy thông báo.");
        }
    }

    List<Map<String, Object>> feedback(AccountAccess.Actor actor) {
        return jdbc.queryForList("SELECT " + FEEDBACK_COLUMNS + """
                FROM general_feedback
                WHERE (:manager AND status = 'OPEN') OR reporter_id = :reporter
                ORDER BY created_at DESC, feedback_id DESC LIMIT 100
                """, Map.of("manager", actor.role().equals("CONTENT_MANAGER"), "reporter", actor.userId()));
    }

    Map<String, Object> addFeedback(long id, String text) {
        return jdbc.queryForMap("""
                INSERT INTO general_feedback (reporter_id, description) VALUES (:id, :text) RETURNING
                """ + FEEDBACK_COLUMNS, Map.of("id", id, "text", AccountInputs.text(text, "Nội dung góp ý", 1000)));
    }

    @Transactional
    Map<String, Object> handleFeedback(AccountAccess.Actor actor, long id, String status, String note) {
        if (!actor.role().equals("CONTENT_MANAGER")) {
            throw AccountInputs.denied("Chức năng chỉ dành cho Content Manager.");
        }
        String decision = AccountInputs.choice(status, Set.of("RESOLVED", "DISMISSED"), "Trạng thái");
        String memo = AccountInputs.text(note, "Ghi chú", 1000);
        if (jdbc.update("""
                UPDATE general_feedback SET status = :status, handler_note = :note,
                    handled_at = now(), handled_by = :user
                WHERE feedback_id = :id AND status = 'OPEN'
                """, Map.of("status", decision, "note", memo, "user", actor.userId(), "id", id)) == 0) {
            throw AccountInputs.conflict("FEEDBACK_ALREADY_HANDLED", "Góp ý không còn trong hàng chờ.");
        }
        jdbc.update("""
                INSERT INTO notification (recipient_id, event_type, message, link_path)
                SELECT reporter_id, 'REPORT_HANDLED', 'Góp ý của bạn đã được xử lý.', '/#/account'
                FROM general_feedback WHERE feedback_id = :id
                """, Map.of("id", id));
        return jdbc.queryForMap("SELECT " + FEEDBACK_COLUMNS + " FROM general_feedback WHERE feedback_id = :id",
                Map.of("id", id));
    }

    private static Avatar parseAvatar(String content) {
        if (content == null || content.length() > ((MAX_IMAGE_BYTES + 2) / 3) * 4) {
            throw AccountInputs.invalid("Ảnh cần là JPG hoặc PNG, tối đa 2 MB.");
        }
        try {
            byte[] source = Base64.getDecoder().decode(content);
            if (source.length == 0 || source.length > MAX_IMAGE_BYTES) {
                throw AccountInputs.invalid("Ảnh cần là JPG hoặc PNG, tối đa 2 MB.");
            }
            return convertAvatar(source);
        } catch (IllegalArgumentException | IOException exception) {
            throw AccountInputs.invalid("Ảnh JPG hoặc PNG không hợp lệ.");
        }
    }

    private static Avatar convertAvatar(byte[] bytes) throws IOException {
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw AccountInputs.invalid("Ảnh cần là JPG hoặc PNG.");
            }
            ImageReader reader = readers.next();
            try {
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!format.equals("jpeg") && !format.equals("png")) {
                    throw AccountInputs.invalid("Ảnh cần là JPG hoặc PNG.");
                }
                reader.setInput(input, true, true);
                if (reader.getWidth(0) > 2048 || reader.getHeight(0) > 2048) {
                    throw AccountInputs.invalid("Kích thước ảnh tối đa là 2048 × 2048 px.");
                }
                BufferedImage image = reader.read(0);
                var output = new ByteArrayOutputStream();
                if (!ImageIO.write(image, format, output) || output.size() > MAX_IMAGE_BYTES) {
                    throw AccountInputs.invalid("Ảnh sau khi xử lý lớn hơn 2 MB hoặc không hợp lệ.");
                }
                return new Avatar("image/" + format, output.toByteArray());
            } finally {
                reader.dispose();
            }
        }
    }
}
