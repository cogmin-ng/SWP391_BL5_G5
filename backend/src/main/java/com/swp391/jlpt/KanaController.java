package com.swp391.jlpt;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import com.swp391.jlpt.platform.KanaLearnerDetails;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.io.ResourceLoader;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/kana")
class KanaController {

    private static final String CSV_HEADER = "glyph,romaji,script,group,row,column,strokeKey";
    private static final String STROKE_URL_PREFIX = "/kana-strokes/";
    private static final Comparator<Kana> GRID_ORDER = Comparator.comparing(Kana::group)
            .thenComparingInt(Kana::row)
            .thenComparingInt(Kana::column);
    private static final int MAX_QUERY_LENGTH = 64;

    private final List<Kana> kana;
    private final Map<String, Kana> byGlyph;
    private final ObjectProvider<KanaLearnerDetails> learnerDetails;

    KanaController(ResourceLoader resources, ObjectProvider<KanaLearnerDetails> learnerDetails) throws IOException {
        this.learnerDetails = learnerDetails;
        kana = loadKana(resources).stream().sorted(GRID_ORDER).toList();
        byGlyph = kana.stream().collect(Collectors.toUnmodifiableMap(Kana::glyph, item -> item));
    }

    @GetMapping
    KanaList listKana(@RequestParam(name = "script", required = false) String script,
            @RequestParam(name = "group", required = false) String group,
            @RequestParam(name = "q", required = false) String query) {
        Script selectedScript = script == null ? Script.HIRAGANA : parseFilter(Script.class, script, "script");
        Group selectedGroup = group == null || group.isEmpty() ? null : parseFilter(Group.class, group, "group");
        if (query != null && query.codePointCount(0, query.length()) > MAX_QUERY_LENGTH) {
            throw new KanaRequestException(HttpStatus.BAD_REQUEST, "INVALID_FILTER", "Từ khóa dài tối đa 64 ký tự.");
        }
        String term = query == null ? "" : normalize(query.strip()).toLowerCase(Locale.ROOT);

        List<Kana> items = kana.stream()
                .filter(item -> item.script() == selectedScript)
                .filter(item -> selectedGroup == null || item.group() == selectedGroup)
                .filter(item -> item.glyph().contains(term)
                        || item.romaji().toLowerCase(Locale.ROOT).contains(term))
                .toList();
        return new KanaList(items, items.size(), "SEED");
    }

    @GetMapping("/{glyph}")
    ResponseEntity<Kana> getKana(@PathVariable("glyph") String glyph, HttpServletRequest request) {
        Kana item = byGlyph.get(normalize(glyph));
        if (item == null) {
            throw new KanaRequestException(HttpStatus.NOT_FOUND, "KANA_NOT_FOUND", "Không tìm thấy mục Kana.");
        }
        var provider = learnerDetails.getIfAvailable();
        if (provider != null) {
            var details = provider.find(request, item.glyph());
            item = new Kana(item.glyph(), item.romaji(), item.script(), item.group(), item.row(), item.column(),
                    item.strokeUrl(), item.audioUrl(), details.itemId(), details.masteryLevel());
        }
        return ResponseEntity.ok().header("Cache-Control", "private, no-store").body(item);
    }

    @ExceptionHandler(KanaRequestException.class)
    ResponseEntity<Map<String, String>> handleError(KanaRequestException error) {
        return ResponseEntity.status(error.status).body(Map.of(
                "error_code", error.code,
                "message", error.getMessage(),
                "request_id", UUID.randomUUID().toString()));
    }

    private static <E extends Enum<E>> E parseFilter(Class<E> type, String value, String filterName) {
        try {
            return Enum.valueOf(type, value);
        } catch (IllegalArgumentException exception) {
            throw new KanaRequestException(HttpStatus.BAD_REQUEST, "INVALID_FILTER",
                    "Giá trị bộ lọc " + filterName + " không hợp lệ.");
        }
    }

    private static List<Kana> loadKana(ResourceLoader resources) throws IOException {
        List<Kana> items = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                resources.getResource("classpath:demo/kana.csv").getInputStream(), StandardCharsets.UTF_8))) {
            if (!CSV_HEADER.equals(reader.readLine())) {
                throw new IOException("Unexpected header in demo/kana.csv");
            }
            String line;
            while ((line = reader.readLine()) != null) {
                String[] fields = line.split(",", -1);
                if (fields.length != 7) {
                    throw new IOException("Unexpected row format in demo/kana.csv");
                }
                items.add(new Kana(normalize(fields[0]), fields[1], Script.valueOf(fields[2]),
                        Group.valueOf(fields[3]), Integer.parseInt(fields[4]), Integer.parseInt(fields[5]),
                        strokeUrl(resources, fields[6]), audioUrl(resources, fields[0]), null, null));
            }
        }
        return items;
    }

    private static String strokeUrl(ResourceLoader resources, String strokeKey) {
        if (strokeKey.isEmpty()) {
            return null;
        }
        String file = strokeKey.substring(strokeKey.lastIndexOf('/') + 1);
        String url = STROKE_URL_PREFIX + file;
        return resources.getResource("classpath:static" + url).exists() ? url : null;
    }

    private static String normalize(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFC);
    }

    private static String audioUrl(ResourceLoader resources, String glyph) {
        String key = glyph.codePoints().mapToObj(codePoint -> String.format(Locale.ROOT, "%05x", codePoint))
                .collect(Collectors.joining("-"));
        String url = "/learning-audio/kana-" + key + ".mp3";
        return resources.getResource("classpath:static" + url).exists() ? url : null;
    }

    enum Script {
        HIRAGANA, KATAKANA
    }

    enum Group {
        BASIC, VOICED, COMBO
    }

    record Kana(String glyph, String romaji, Script script, Group group, int row, int column, String strokeUrl,
            String audioUrl, Long itemId, Integer masteryLevel) {
    }

    record KanaList(List<Kana> items, int total, String source) {
    }

    private static final class KanaRequestException extends RuntimeException {

        private final HttpStatus status;
        private final String code;

        KanaRequestException(HttpStatus status, String code, String message) {
            super(message);
            this.status = status;
            this.code = code;
        }
    }
}
