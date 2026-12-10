package com.swp391.jlpt.practice;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.swp391.jlpt.platform.ApiException;
import com.swp391.jlpt.practice.StrokeTemplate.Glyph;
import com.swp391.jlpt.practice.StrokeTemplate.Point;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Profile("platform")
class PracticeWriting {
    private final JdbcClient jdbc;
    private final PracticeLedger ledger;

    PracticeWriting(JdbcClient jdbc, PracticeLedger ledger) {
        this.jdbc = jdbc;
        this.ledger = ledger;
    }

    @Transactional
    public View begin(long learner, Begin input) {
        if (input.itemId() == null || input.itemId() < 1 || input.mode() == null) {
            throw PracticeController.invalid("Chọn mục học và chế độ viết.");
        }
        Item item = jdbc.sql("SELECT item_type, item_text, audio_key FROM study_item WHERE item_id = :item")
                .param("item", input.itemId()).query(PracticeWriting::item).optional()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ITEM_NOT_FOUND", "Không tìm thấy mục học."));
        String required = input.mode() == Mode.WORD_WRITE ? "WORD" : null;
        if ((required != null && !item.kind().equals(required))
                || (required == null && !List.of("KANA", "KANJI").contains(item.kind()))) {
            throw PracticeController.invalid("Chế độ viết không phù hợp với mục học đã chọn.");
        }
        if (input.mode() == Mode.LISTEN_WRITE && PracticeController.mediaUrl(item.audio()) == null) {
            throw new ApiException(HttpStatus.CONFLICT, "AUDIO_MISSING", "Mục này chưa có âm thanh để nghe rồi viết.");
        }
        List<Glyph> models = models(item);
        UUID id = UUID.randomUUID();
        int timeout = input.mode() == Mode.CHALLENGE ? 45 : 900;
        OffsetDateTime until = jdbc.sql("""
                INSERT INTO writing_session (session_id, learner_id, item_id, mode, expires_at)
                VALUES (:id, :learner, :item, :mode, now() + make_interval(secs => :timeout)) RETURNING expires_at
                """).param("id", id).param("learner", learner).param("item", input.itemId())
                .param("mode", input.mode().name()).param("timeout", timeout)
                .query(OffsetDateTime.class).single();
        Session initial = new Session(id, input.itemId(), input.mode(), item, 0, 0, 0, 0, false, until, false);
        return view(initial, models, new Outcome(0, 0, 0, false, false, false, false, input.mode() == Mode.TRACE), null);
    }

    @Transactional
    public View stroke(long learner, UUID id, Stroke input) {
        if (input.requestId() == null) {
            throw PracticeController.invalid("Lượt gửi nét phải có mã yêu cầu.");
        }
        List<Point> points = validate(input.points());
        Session session = locked(learner, id);
        List<Glyph> models = models(session.item());
        Optional<Outcome> previous = jdbc.sql("""
                SELECT glyph_index, stroke_index, error_count, used_hint, accepted, finished, expired, show_guide
                FROM writing_stroke_result WHERE session_id = :id AND request_id = :request
                """).param("id", id).param("request", input.requestId())
                .query((row, index) -> new Outcome(row.getInt(1), row.getInt(2), row.getInt(3), row.getBoolean(4),
                        row.getBoolean(5), row.getBoolean(6), row.getBoolean(7), row.getBoolean(8))).optional();
        if (previous.isPresent()) {
            Outcome result = previous.get();
            return view(session, models, result, result.finished() ? record(learner, session, result) : null);
        }
        if (session.finished()) {
            throw closed();
        }
        boolean expired = !session.expiresAt().isAfter(OffsetDateTime.now());
        Glyph model = models.get(session.glyphIndex());
        boolean accepted = !expired && StrokeTemplate.matches(model.geometry().get(session.strokeIndex()), points);
        int errors = session.errorCount() + (!expired && !accepted ? 1 : 0);
        int currentErrors = accepted ? 0 : session.currentErrors() + (expired ? 0 : 1);
        boolean showGuide = session.mode() == Mode.TRACE || currentErrors >= 3;
        boolean usedHint = session.usedHint() || (session.mode() != Mode.TRACE && currentErrors >= 3);
        int glyphIndex = session.glyphIndex();
        int strokeIndex = session.strokeIndex() + (accepted ? 1 : 0);
        if (strokeIndex == model.paths().size()) {
            glyphIndex++;
            strokeIndex = 0;
        }
        boolean finished = expired || glyphIndex == models.size();
        Outcome result = new Outcome(glyphIndex, strokeIndex, errors, usedHint, accepted, finished, expired, showGuide);
        jdbc.sql("""
                UPDATE writing_session SET glyph_index = :glyph, stroke_index = :stroke, error_count = :errors,
                    current_errors = :current, used_hint = :hint,
                    finished_at = CASE WHEN :finished THEN now() ELSE NULL END
                WHERE session_id = :id
                """).param("glyph", glyphIndex).param("stroke", strokeIndex).param("errors", errors)
                .param("current", currentErrors).param("hint", usedHint).param("finished", finished).param("id", id).update();
        jdbc.sql("""
                INSERT INTO writing_stroke_result (session_id, request_id, glyph_index, stroke_index, error_count,
                    used_hint, accepted, finished, expired, show_guide)
                VALUES (:id, :request, :glyph, :stroke, :errors, :hint, :accepted, :finished, :expired, :guide)
                """).param("id", id).param("request", input.requestId()).param("glyph", glyphIndex)
                .param("stroke", strokeIndex).param("errors", errors).param("hint", usedHint)
                .param("accepted", accepted).param("finished", finished).param("expired", expired)
                .param("guide", showGuide).update();
        return view(session, models, result, finished ? record(learner, session, result) : null);
    }

    @Transactional
    public View hint(long learner, UUID id) {
        Session session = locked(learner, id);
        if (session.finished() || !session.expiresAt().isAfter(OffsetDateTime.now())) {
            throw closed();
        }
        jdbc.sql("UPDATE writing_session SET used_hint = true WHERE session_id = :id").param("id", id).update();
        return view(session, models(session.item()), new Outcome(session.glyphIndex(), session.strokeIndex(),
                session.errorCount(), true, false, false, false, true), null);
    }

    @Transactional
    public View expire(long learner, UUID id) {
        Session session = locked(learner, id);
        if (session.mode() != Mode.CHALLENGE || session.expiresAt().isAfter(OffsetDateTime.now())
                || (session.finished() && session.glyphIndex() == models(session.item()).size())) {
            throw closed();
        }
        if (!session.finished()) {
            jdbc.sql("UPDATE writing_session SET finished_at = now() WHERE session_id = :id").param("id", id).update();
        }
        Outcome result = new Outcome(session.glyphIndex(), session.strokeIndex(), session.errorCount(),
                session.usedHint(), false, true, true, false);
        return view(session, models(session.item()), result, record(learner, session, result));
    }

    private Session locked(long learner, UUID id) {
        return jdbc.sql("""
                SELECT w.session_id, w.item_id, w.mode, w.glyph_index, w.stroke_index, w.error_count,
                    w.current_errors, w.used_hint, w.expires_at, w.finished_at IS NOT NULL,
                    i.item_type, i.item_text, i.audio_key
                FROM writing_session w JOIN study_item i USING (item_id)
                WHERE w.session_id = :id AND w.learner_id = :learner FOR UPDATE OF w
                """).param("id", id).param("learner", learner).query((row, index) ->
                new Session(row.getObject(1, UUID.class), row.getLong(2), Mode.valueOf(row.getString(3)),
                        new Item(row.getString(11), row.getString(12), row.getString(13)), row.getInt(4),
                        row.getInt(5), row.getInt(6), row.getInt(7), row.getBoolean(8),
                        row.getObject(9, OffsetDateTime.class), row.getBoolean(10))).optional()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "WRITING_NOT_FOUND",
                        "Không tìm thấy lượt viết của bạn."));
    }

    private PracticeLedger.Result record(long learner, Session session, Outcome result) {
        Boolean passed = session.mode() == Mode.TRACE ? null
                : !result.expired() && result.errors() <= 2 && !result.hint();
        return ledger.record(learner, session.itemId(), session.id(), session.mode().name(), null, passed,
                result.errors(), result.hint());
    }

    private static List<Glyph> models(Item item) {
        return item.text().codePoints().mapToObj(codePoint -> StrokeTemplate.lookup(codePoint)
                .orElseThrow(() -> new ApiException(HttpStatus.CONFLICT, "STROKES_MISSING",
                        "Mục này chưa có dữ liệu thứ tự nét cho mọi ký tự."))).toList();
    }

    private static List<Point> validate(List<List<Double>> points) {
        if (points == null || points.size() < 2 || points.size() > 512 || points.stream().anyMatch(pair ->
                pair == null || pair.size() != 2 || pair.stream().anyMatch(number ->
                        number == null || !Double.isFinite(number) || number < 0 || number > 1))) {
            throw PracticeController.invalid("Nét viết phải có 2–512 điểm trong khung viết.");
        }
        return points.stream().map(pair -> new Point(pair.get(0), pair.get(1))).toList();
    }

    private static View view(Session session, List<Glyph> models, Outcome outcome, PracticeLedger.Result progress) {
        int index = Math.min(outcome.glyphIndex(), models.size() - 1);
        Glyph glyph = models.get(index);
        List<String> guide = outcome.showGuide() && !outcome.finished() ? glyph.paths() : List.of();
        String character = new String(new int[]{session.item().text().codePoints().toArray()[index]}, 0, 1);
        if (session.mode() == Mode.LISTEN_WRITE && !outcome.showGuide() && !outcome.finished()) {
            character = null;
        }
        return new View(session.id(), session.mode(), character, index, models.size(), outcome.strokeIndex(),
                glyph.paths().size(), outcome.errors(), outcome.hint(), outcome.accepted(), outcome.finished(),
                outcome.expired(), session.expiresAt(), PracticeController.mediaUrl(session.item().audio()), guide,
                progress);
    }

    private static ApiException closed() {
        return new ApiException(HttpStatus.CONFLICT, "WRITING_CLOSED", "Lượt viết đã kết thúc hoặc hết hạn.");
    }

    private static Item item(ResultSet row, int index) throws SQLException {
        return new Item(row.getString(1), row.getString(2), row.getString(3));
    }

    enum Mode { TRACE, RECALL, CHALLENGE, LISTEN_WRITE, WORD_WRITE }
    record Begin(Long itemId, Mode mode) { }
    record Stroke(UUID requestId, List<List<Double>> points) { }
    record View(UUID sessionId, Mode mode, String glyph, int glyphIndex, int glyphCount, int strokeIndex,
            int strokeCount, int errorCount, boolean usedHint, boolean accepted, boolean finished, boolean expired,
            OffsetDateTime expiresAt, String audioUrl, List<String> guide, PracticeLedger.Result progress) { }
    private record Item(String kind, String text, String audio) { }
    private record Session(UUID id, long itemId, Mode mode, Item item, int glyphIndex, int strokeIndex,
            int errorCount, int currentErrors, boolean usedHint, OffsetDateTime expiresAt, boolean finished) { }
    private record Outcome(int glyphIndex, int strokeIndex, int errors, boolean hint, boolean accepted,
            boolean finished, boolean expired, boolean showGuide) { }
}
