package com.swp391.jlpt.curriculum;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.UUID;

import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;

import com.swp391.jlpt.account.AccountAccess;
import com.swp391.jlpt.platform.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@Profile("platform")
@RequestMapping("/api/v1/curriculum/media")
class CurriculumMediaController {
    static final String KEY_PREFIX = "/api/v1/curriculum/media/";
    private static final String AUDIO = "audio/mpeg";
    private static final int MIB = 1024 * 1024;
    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a};
    private final AccountAccess access;
    private final JdbcClient jdbc;

    CurriculumMediaController(AccountAccess access, JdbcClient jdbc) {
        this.access = access;
        this.jdbc = jdbc;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Uploaded upload(HttpServletRequest request, @RequestParam("file") MultipartFile file) throws IOException {
        var actor = access.require(request);
        if (!"CONTENT_MANAGER".equals(actor.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "EDITOR_REQUIRED", "Cần quyền biên tập nội dung.");
        }
        if (file.getSize() > 5L * MIB) {
            throw tooLarge();
        }
        byte[] content = file.getBytes();
        String type = detect(content);
        if (type == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_MEDIA", "Tệp phải là MP3, PNG hoặc JPG hợp lệ.");
        }
        if (!AUDIO.equals(type) && content.length > 2 * MIB) {
            throw tooLarge();
        }
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                INSERT INTO curriculum_media (media_id, creator_id, media_type, content) VALUES (:id, :creator, :type, :content)
                """).param("id", id).param("creator", actor.userId()).param("type", type)
                .param("content", content).update();
        return new Uploaded(KEY_PREFIX + id, type);
    }

    @GetMapping("/{id}")
    ResponseEntity<Resource> get(HttpServletRequest request, @PathVariable UUID id) {
        var actor = access.optional(request);
        long actorId = actor == null ? 0 : actor.userId();
        boolean admin = actor != null && "ADMIN".equals(actor.role());
        String key = KEY_PREFIX + id;
        var media = jdbc.sql("""
                SELECT media_type, content FROM curriculum_media
                WHERE media_id = :id AND (creator_id = :actor OR :admin
                    OR EXISTS (SELECT 1 FROM study_item i WHERE i.audio_key = :key AND i.item_type IN ('KANJI','WORD','KANA'))
                    OR (:actor > 0 AND EXISTS (
                        SELECT 1 FROM question q
                        LEFT JOIN question_group g ON g.question_group_id = q.question_group_id
                        LEFT JOIN grammar_version v ON v.grammar_version_id = q.grammar_version_id
                        WHERE :key IN (q.audio_key, q.image_key, g.audio_key, g.image_key)
                            AND (v.status = 'PUBLISHED' OR EXISTS (
                                SELECT 1 FROM exam_question eq JOIN exam e ON e.exam_id = eq.exam_id
                                WHERE eq.question_id = q.question_id
                                    AND (e.status = 'PUBLISHED' OR EXISTS (
                                        SELECT 1 FROM exam_attempt a WHERE a.exam_id = e.exam_id
                                            AND a.learner_id = :actor AND a.status <> 'ABANDONED'
                                    ))
                            ))
                    )))
                """).param("id", id).param("actor", actorId).param("admin", admin).param("key", key)
                .query((row, index) -> new Stored(row.getString(1), row.getBytes(2))).optional()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MEDIA_NOT_FOUND", "Không tìm thấy tệp này."));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(media.type())).body(new ByteArrayResource(media.bytes()));
    }

    private static String detect(byte[] bytes) throws IOException {
        if (bytes.length < 16) {
            return null;
        }
        if (mp3(bytes)) {
            return AUDIO;
        }
        boolean png = Arrays.equals(Arrays.copyOf(bytes, PNG_SIGNATURE.length), PNG_SIGNATURE);
        boolean jpg = (bytes[0] & 255) == 255 && (bytes[1] & 255) == 216 && (bytes[2] & 255) == 255;
        if (!png && !jpg) {
            return null;
        }
        try (var image = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var formats = ImageIO.getImageReaders(image);
            if (!formats.hasNext()) {
                return null;
            }
            var reader = formats.next();
            try {
                reader.setInput(image);
                return (long) reader.getWidth(0) * reader.getHeight(0) <= 12_000_000 && reader.read(0) != null
                        ? png ? "image/png" : "image/jpeg" : null;
            } catch (IOException | RuntimeException invalidImage) {
                return null;
            } finally {
                reader.dispose();
            }
        }
    }

    private static boolean mp3(byte[] bytes) {
        int start = 0;
        if (bytes[0] == 'I' && bytes[1] == 'D' && bytes[2] == '3') {
            start = 10;
            for (int i = 6; i <= 9; i++) {
                if ((bytes[i] & 0x80) != 0) {
                    return false;
                }
                start += (bytes[i] & 127) << (7 * (9 - i));
            }
        }
        int end = Math.min(bytes.length - 4, start + 32);
        for (int i = start; i <= end; i++) {
            int version = (bytes[i + 1] >>> 3) & 3;
            int layer = (bytes[i + 1] >>> 1) & 3;
            int bitrate = (bytes[i + 2] >>> 4) & 15;
            int rate = (bytes[i + 2] >>> 2) & 3;
            if ((bytes[i] & 255) == 255 && (bytes[i + 1] & 224) == 224
                    && version != 1 && layer == 1 && bitrate > 0 && bitrate < 15 && rate < 3) {
                return true;
            }
        }
        return false;
    }

    private static ApiException tooLarge() {
        return new ApiException(HttpStatus.valueOf(413), "UPLOAD_TOO_LARGE", "Ảnh tối đa 2 MB và MP3 tối đa 5 MB.");
    }

    record Uploaded(String key, String mediaType) { }
    private record Stored(String type, byte[] bytes) { }
}
