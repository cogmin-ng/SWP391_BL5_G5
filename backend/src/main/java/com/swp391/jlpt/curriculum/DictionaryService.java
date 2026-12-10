package com.swp391.jlpt.curriculum;

import com.swp391.jlpt.platform.ApiException;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

import static com.swp391.jlpt.curriculum.CurriculumValues.*;

@Service
@Profile("platform")
class DictionaryService {
    private static final String ITEMS = """
            SELECT i.item_id,i.item_type,i.item_text,i.level_code,i.topic_id,t.topic_name,i.reading,
                   i.furigana,i.part_of_speech,i.onyomi,i.kunyomi,i.han_viet,i.radical,i.stroke_count,
                   i.stroke_svg_key,i.audio_key,i.meaning_en,i.meaning_vi_verified,i.mnemonic,
                   coalesce(m.mastery_level,0) mastery_level,m.due_on
            FROM study_item i LEFT JOIN topic t USING(topic_id)
            LEFT JOIN mastery m ON m.item_id=i.item_id AND m.learner_id=:learner
            """;
    private static final String TOPIC_FILTER = " AND (:level = '' OR level_code=:level)";
    private static final Map<String, String> ITEM_COLUMNS = Map.ofEntries(
            Map.entry("levelCode", "level_code"), Map.entry("topicId", "topic_id"),
            Map.entry("reading", "reading"), Map.entry("furigana", "furigana"), Map.entry("partOfSpeech", "part_of_speech"),
            Map.entry("onyomi", "onyomi"), Map.entry("kunyomi", "kunyomi"), Map.entry("hanViet", "han_viet"),
            Map.entry("radical", "radical"), Map.entry("strokeCount", "stroke_count"),
            Map.entry("strokeSvgKey", "stroke_svg_key"), Map.entry("audioKey", "audio_key"),
            Map.entry("meaningEn", "meaning_en"), Map.entry("verified", "meaning_vi_verified"), Map.entry("mnemonic", "mnemonic"));
    private static final Pattern CSV_CELL = Pattern.compile("(?:^|,)(?:\"((?:[^\"]|\"\")*)\"|([^,\"]*))");

    private final NamedParameterJdbcTemplate db;
    private final ObjectMapper json;
    private final TransactionTemplate transactions;

    DictionaryService(NamedParameterJdbcTemplate db, ObjectMapper json, TransactionTemplate transactions) {
        this.db = db;
        this.json = json;
        this.transactions = transactions;
    }

    List<Map<String, Object>> topics(String level, long learner) {
        return db.queryForList("""
                SELECT t.*, coalesce(p.percent,0) percent,
                       (SELECT count(*) FROM study_item i WHERE i.topic_id=t.topic_id) item_count
                FROM topic t LEFT JOIN v_learner_progress p ON p.learner_id=:learner
                            AND p.scope_type='TOPIC' AND p.scope_key=t.topic_id::text
                WHERE (:level='' OR t.level_code=:level)
                ORDER BY t.level_code DESC,t.sort_order
                """, params("learner", learner, "level", filterLevel(level)));
    }

    @Transactional
    Map<String, Object> topic(Long id, Map<String, Object> body) {
        String level = level(body);
        int order = integer(body, "sortOrder", 1, 32767);
        String name = text(body, "topicName", 100, true);
        var values = params("id", id, "level", level, "name", name, "order", order);
        // Lock this level while rearranging. Swap existing slots using a valid temporary positive position.
        int occupiedCount = db.queryForList("SELECT topic_id FROM topic WHERE level_code=:level FOR UPDATE", values).size();
        if (id == null) {
            return db.queryForMap("""
                    INSERT INTO topic(level_code, topic_name, sort_order) VALUES(:level,:name,:order) RETURNING *
                    """, values);
        }
        var old = row("SELECT * FROM topic WHERE topic_id=:id", values, "chủ đề");
        if (!level.equals(old.get("level_code"))) throw bad("Chủ đề phải giữ nguyên cấp.");
        int previous = ((Number) old.get("sort_order")).intValue();
        if (previous != order && !db.queryForList("""
                SELECT 1 FROM topic WHERE level_code=:level AND sort_order=:order
                """, values).isEmpty()) {
            if (occupiedCount >= 32767) throw conflict("Không còn vị trí để đổi thứ tự chủ đề.");
            Integer temporary = db.queryForObject("""
                    SELECT min(n) FROM generate_series(1,32767) n
                    WHERE NOT EXISTS (SELECT 1 FROM topic t WHERE t.level_code=:level AND t.sort_order=n)
                    """, values, Integer.class);
            values.put("temporary", temporary);
            values.put("previous", previous);
            db.update("UPDATE topic SET sort_order=:temporary WHERE topic_id=:id", values);
            db.update("UPDATE topic SET sort_order=:previous WHERE level_code=:level AND sort_order=:order", values);
        }
        return db.queryForMap("UPDATE topic SET topic_name=:name,sort_order=:order WHERE topic_id=:id RETURNING *", values);
    }

    List<Map<String, Object>> items(String query, String type, String level, Long topicId, long learner) {
        String q = query == null ? "" : Normalizer.normalize(query.strip(), Normalizer.Form.NFKC);
        if (q.length() > 100) throw bad("Từ khóa tối đa 100 ký tự.");
        String itemType = type == null ? "" : type;
        if (!List.of("", "KANJI", "WORD").contains(itemType)) throw bad("Loại từ điển không hợp lệ.");
        String hira = romaji(q, "HIRAGANA");
        String kata = romaji(q, "KATAKANA");
        var args = params("learner", learner, "term", q, "hira", hira, "kata", kata,
                "type", itemType, "level", filterLevel(level), "topic", topicId);
        return db.queryForList(ITEMS + """
                WHERE i.item_type IN ('KANJI','WORD')
                  AND (:type='' OR i.item_type=:type) AND (:level='' OR i.level_code=:level)
                  AND (cast(:topic as bigint) IS NULL OR i.topic_id=:topic)
                  AND (:term='' OR position(lower(:term) in lower(i.item_text))>0
                  OR position(lower(:term) in lower(coalesce(i.reading,'') || ' ' || coalesce(i.onyomi,'') || ' ' || coalesce(i.kunyomi,'')))>0
                  OR (:hira<>'' AND position(:hira in coalesce(i.reading,'') || ' ' || coalesce(i.kunyomi,''))>0)
                  OR (:kata<>'' AND position(:kata in coalesce(i.onyomi,''))>0)
                  OR position(f_unaccent(lower(:term)) in f_unaccent(lower(coalesce(i.han_viet,''))))>0
                  OR EXISTS (SELECT 1 FROM item_meaning v WHERE v.item_id=i.item_id
                         AND position(f_unaccent(lower(:term)) in f_unaccent(lower(v.meaning_vi)))>0))
                ORDER BY t.sort_order NULLS LAST,i.item_type,i.item_text,i.item_id
                """, args).stream().map(item -> {
            item.put("meanings", meanings(((Number) item.get("item_id")).longValue()));
            return item;
        }).toList();
    }

    private String romaji(String input, String script) {
        String normalized = input.toLowerCase(Locale.ROOT).replace("'", "").replace(" ", "");
        if (!normalized.matches("[a-z]+")) return "";
        var syllables = db.query("SELECT romaji,item_text FROM study_item WHERE script=:script ORDER BY length(romaji) DESC,row_no,col_no",
                params("script", script), (row, index) -> Map.entry(row.getString(1), row.getString(2)));
        StringBuilder result = new StringBuilder();
        int index = 0;
        while (index < normalized.length()) {
            String remaining = normalized.substring(index);
            char next = remaining.charAt(0);
            if (remaining.length() > 1 && remaining.charAt(1) == next && "bcdfghjklmpqrstvwxyz".indexOf(next) >= 0) {
                result.append(script.equals("HIRAGANA") ? "っ" : "ッ");
                index++;
                continue;
            }
            var syllable = syllables.stream().filter(entry -> remaining.startsWith(entry.getKey())).findFirst().orElse(null);
            if (syllable == null) return "";
            result.append(syllable.getValue());
            index += syllable.getKey().length();
        }
        return result.toString();
    }

    Map<String, Object> item(long id, long learner) {
        var item = row(ITEMS + " WHERE i.item_id=:id AND i.item_type IN ('KANJI','WORD')",
                params("learner", learner, "id", id), "mục từ điển");
        item.put("meanings", meanings(id));
        item.put("examples", db.queryForList("""
                SELECT sentence_ja,meaning_vi,source,source_ref FROM example_sentence WHERE item_id=:id ORDER BY sort_order
                """, params("id", id)));
        item.put("related_words", !"KANJI".equals(item.get("item_type")) ? List.of() : db.queryForList("""
                SELECT item_id,item_text,reading FROM study_item WHERE item_type='WORD' AND position(:glyph in item_text)>0
                ORDER BY level_code DESC,item_id LIMIT 20
                """, params("glyph", item.get("item_text"))));
        return item;
    }

    private List<String> meanings(long id) {
        return db.queryForList("SELECT meaning_vi FROM item_meaning WHERE item_id=:id ORDER BY sort_order", params("id", id), String.class);
    }

    List<Map<String, Object>> history(long id) {
        return db.queryForList("""
                SELECT c.*,u.full_name FROM item_change c JOIN user_account u ON u.user_id=c.changed_by
                WHERE item_id=:id ORDER BY changed_at DESC,item_change_id DESC
                """, params("id", id));
    }

    @Transactional
    Map<String, Object> edit(long id, Map<String, Object> body, long actor) {
        return saveItem(id, body, actor, "MANUAL");
    }

    Map<String, Object> importItems(Map<String, Object> body, long actor) {
        String format = choice(body, "format", "CSV", "JSON");
        String content = text(body, "content", 1_000_000, true);
        List<?> input;
        try {
            input = format.equals("JSON") ? list(params("rows", json.readValue(content, List.class)), "rows", 1, 5000) : csv(content);
        } catch (ApiException error) {
            throw error;
        } catch (RuntimeException error) {
            throw bad("Nội dung tệp nhập không hợp lệ.");
        }
        int saved = 0;
        var errors = new ArrayList<Map<String, Object>>();
        for (int index = 0; index < input.size(); index++) {
            int line = index + (format.equals("CSV") ? 2 : 1);
            try {
                var data = object(input.get(index), "dòng " + line);
                transactions.executeWithoutResult(transaction -> saveItem(null, data, actor, "IMPORT"));
                saved++;
            } catch (ApiException error) {
                errors.add(params("row", line, "message", error.getMessage()));
            } catch (DataIntegrityViolationException error) {
                errors.add(params("row", line, "message", "Dòng dữ liệu trùng hoặc không thỏa ràng buộc của từ điển."));
            }
        }
        return params("saved", saved, "total", input.size(), "errors", errors);
    }

    private List<Map<String, Object>> csv(String content) {
        var lines = content.replaceFirst("^\uFEFF", "").lines().toList();
        if (lines.size() < 2 || lines.size() > 5001) throw bad("CSV phải có từ 1 đến 5.000 dòng dữ liệu.");
        var header = csvLine(lines.get(0));
        if (!header.containsAll(List.of("itemType", "itemText", "levelCode", "topicId", "meanings"))
                || new LinkedHashSet<>(header).size() != header.size()) {
            throw bad("Dòng đầu CSV thiếu tên cột hoặc có tên cột trùng.");
        }
        var rows = new ArrayList<Map<String, Object>>();
        for (int index = 1; index < lines.size(); index++) {
            var fields = csvLine(lines.get(index));
            if (fields.size() != header.size()) {
                rows.add(params("csvError", "Số cột hoặc dấu nháy ở dòng CSV không hợp lệ."));
                continue;
            }
            var row = new LinkedHashMap<String, Object>();
            for (int column = 0; column < header.size(); column++) {
                String name = header.get(column);
                String value = fields.get(column);
                if (!value.isBlank()) row.put(name, name.equals("meanings") ? List.of(value.split("\\|")) : value);
            }
            rows.add(row);
        }
        return rows;
    }

    private List<String> csvLine(String line) {
        var matcher = CSV_CELL.matcher(line);
        var fields = new ArrayList<String>();
        int previousEnd = 0;
        while (matcher.find()) {
            if (matcher.start() != previousEnd) return List.of();
            fields.add(matcher.group(1) == null ? matcher.group(2).strip() : matcher.group(1).replace("\"\"", "\"").strip());
            previousEnd = matcher.end();
        }
        return previousEnd == line.length() ? fields : List.of();
    }

    private Map<String, Object> saveItem(Long id, Map<String, Object> body, long actor, String source) {
        if (body.containsKey("csvError")) throw bad(String.valueOf(body.get("csvError")));
        var data = validatedItem(body);
        var old = id == null
                ? db.queryForList("""
                    SELECT * FROM study_item WHERE item_type=:itemType AND item_text=:itemText
                        AND (:itemType='KANJI' OR reading=:reading) FOR UPDATE
                    """, data).stream().findFirst().orElse(null)
                : row("SELECT * FROM study_item WHERE item_id=:id AND item_type IN ('KANJI','WORD') FOR UPDATE",
                        params("id", id), "mục từ điển");
        if (old != null && (!Objects.equals(old.get("item_type"), data.get("itemType"))
                || !Objects.equals(old.get("item_text"), data.get("itemText")))) {
            throw bad("Loại và chữ của mục từ điển đã được cố định.");
        }
        List<String> oldMeanings = List.of();
        List<Map<String, Object>> oldExamples = List.of();
        if (old != null) {
            id = ((Number) old.get("item_id")).longValue();
            oldMeanings = meanings(id);
            oldExamples = item(id, 0).get("examples") instanceof List<?> results
                    ? results.stream().map(result -> object(result, "ví dụ")).toList() : List.of();
            if (source.equals("IMPORT")) {
                var lockedFields = db.queryForList("""
                        SELECT DISTINCT field_name FROM item_change WHERE item_id=:id AND change_source='MANUAL'
                        """, params("id", id), String.class);
                for (var field : ITEM_COLUMNS.entrySet()) {
                    if (lockedFields.contains(fieldName(field.getKey(), field.getValue()))) {
                        data.put(field.getKey(), old.get(field.getValue()));
                    } else if (!body.containsKey(field.getKey()) && !List.of("levelCode", "topicId").contains(field.getKey())) {
                        data.put(field.getKey(), old.get(field.getValue()));
                    }
                }
                if (Boolean.TRUE.equals(old.get("meaning_vi_verified")) || lockedFields.contains("MEANING_VI")) data.put("meanings", oldMeanings);
                if (Boolean.TRUE.equals(old.get("meaning_vi_verified"))) data.put("verified", true);
                if (!body.containsKey("examples") || lockedFields.contains("EXAMPLE")) data.put("examples", null);
                if ("N5".equals(old.get("level_code")) && "N4".equals(data.get("levelCode"))) {
                    data.put("levelCode", "N5");
                    data.put("topicId", old.get("topic_id"));
                }
            }
        }
        if (db.queryForList("SELECT 1 FROM topic WHERE topic_id=:topicId AND level_code=:levelCode", data).isEmpty()) {
            throw bad("Chọn chủ đề thuộc đúng cấp của mục từ điển.");
        }
        var shared = """
                level_code=:levelCode,topic_id=:topicId,reading=:reading,furigana=:furigana,part_of_speech=:partOfSpeech,
                onyomi=:onyomi,kunyomi=:kunyomi,han_viet=:hanViet,radical=:radical,stroke_count=:strokeCount,
                stroke_svg_key=:strokeSvgKey,audio_key=:audioKey,meaning_en=:meaningEn,
                meaning_vi_verified=:verified,mnemonic=:mnemonic
                """;
        if (old == null) {
            id = db.queryForObject("""
                    INSERT INTO study_item(item_type,item_text,level_code,topic_id,reading,furigana,part_of_speech,
                    onyomi,kunyomi,han_viet,radical,stroke_count,stroke_svg_key,audio_key,meaning_en,meaning_vi_verified,mnemonic)
                    VALUES(:itemType,:itemText,:levelCode,:topicId,:reading,:furigana,:partOfSpeech,:onyomi,:kunyomi,
                           :hanViet,:radical,:strokeCount,:strokeSvgKey,:audioKey,:meaningEn,:verified,:mnemonic) RETURNING item_id
                    """, data, Long.class);
        } else {
            data.put("id", id);
            db.update("UPDATE study_item SET " + shared + " WHERE item_id=:id", data);
        }
        for (var field : ITEM_COLUMNS.entrySet()) {
            auditChange(id, fieldName(field.getKey(), field.getValue()), old == null ? null : old.get(field.getValue()),
                    data.get(field.getKey()), actor, source);
        }
        if (!oldMeanings.equals(data.get("meanings"))) {
            db.update("DELETE FROM item_meaning WHERE item_id=:id", params("id", id));
            int order = 0;
            for (Object meaning : (List<?>) data.get("meanings")) {
                db.update("INSERT INTO item_meaning(item_id,sort_order,meaning_vi) VALUES(:id,:order,:meaning)",
                        params("id", id, "order", ++order, "meaning", meaning));
            }
            auditChange(id, "MEANING_VI", oldMeanings, data.get("meanings"), actor, source);
        }
        if (data.get("examples") instanceof List<?> examples) {
            db.update("DELETE FROM example_sentence WHERE item_id=:id", params("id", id));
            saveExamples(id, null, examples);
            auditChange(id, "EXAMPLE", oldExamples, data.get("examples"), actor, source);
        }
        return item(id, 0);
    }

    private Map<String, Object> validatedItem(Map<String, Object> data) {
        String type = choice(data, "itemType", "KANJI", "WORD");
        boolean kanji = type.equals("KANJI");
        String glyph = text(data, "itemText", 100, true);
        String stroke = kanji ? media(data, "strokeSvgKey") : null;
        if (kanji && (glyph.codePointCount(0, glyph.length()) != 1 || stroke == null)) throw bad("Kanji cần đúng một ký tự và khóa SVG nét.");
        var meanings = new LinkedHashSet<String>();
        for (Object meaning : list(data, "meanings", 1, 25)) {
            meanings.add(text(params("meaning", meaning), "meaning", 200, true));
        }
        return params("itemType", type, "itemText", glyph, "levelCode", level(data), "topicId", id(data, "topicId", true),
                "meanings", List.copyOf(meanings), "strokeSvgKey", stroke, "strokeCount", kanji ? integer(data, "strokeCount", 1, 30) : null,
                "reading", kanji ? null : text(data, "reading", 40, true),
                "furigana", kanji ? null : text(data, "furigana", 200, false),
                "partOfSpeech", kanji ? null : text(data, "partOfSpeech", 50, false),
                "hanViet", kanji ? text(data, "hanViet", 100, false) : null, "onyomi", kanji ? text(data, "onyomi", 100, false) : null,
                "kunyomi", kanji ? text(data, "kunyomi", 100, false) : null, "radical", kanji ? text(data, "radical", 10, false) : null,
                "meaningEn", text(data, "meaningEn", 300, false), "verified", bool(data, "verified"), "audioKey", media(data, "audioKey"),
                "mnemonic", kanji ? text(data, "mnemonic", 300, false) : null, "examples", data.containsKey("examples") ? list(data, "examples", 0, 50) : null);
    }

    void saveExamples(Long item, Long grammar, List<?> examples) {
        int order = 0;
        for (Object raw : examples) {
            var example = object(raw, "ví dụ");
            String source = example.get("source") == null ? "SELF" : choice(example, "source", "SELF", "AI_ASSISTED", "TATOEBA");
            db.update("""
                    INSERT INTO example_sentence(item_id,grammar_version_id,sort_order,sentence_ja,meaning_vi,source,source_ref)
                    VALUES(:item,:grammar,:order,:sentence,:meaning,:type,:reference)
                    """, params("item", item, "grammar", grammar, "order", ++order, "sentence", text(example, "sentenceJa", 500, true),
                    "meaning", text(example, "meaningVi", 500, false), "type", source, "reference", text(example, "sourceRef", 50, source.equals("TATOEBA"))));
        }
    }

    private String fieldName(String field, String column) {
        return switch (field) {
            case "levelCode" -> "LEVEL";
            case "topicId" -> "TOPIC";
            default -> column.toUpperCase(Locale.ROOT);
        };
    }

    private void auditChange(long id, String field, Object oldValue, Object newValue, long actor, String source) {
        String oldText = oldValue == null ? null : String.valueOf(oldValue);
        String newText = newValue == null ? null : String.valueOf(newValue);
        if (Objects.equals(oldText, newText)) return;
        db.update("""
                INSERT INTO item_change(item_id,field_name,old_value,new_value,change_source,changed_by)
                VALUES(:id,:field,:old,:new,:source,:actor)
                """, params("id", id, "field", field, "old", oldText, "new", newText, "source", source, "actor", actor));
    }

    List<Map<String, Object>> resources(String level) {
        return db.queryForList("""
                SELECT resource_id,level_code,title,url,source FROM reference_resource WHERE true
                """ + TOPIC_FILTER + " ORDER BY level_code DESC,resource_id", params("level", filterLevel(level)));
    }

    Map<String, Object> resource(Map<String, Object> body, long actor) {
        String url = text(body, "url", 500, true);
        try {
            URI parsed = URI.create(url);
            if (!"https".equals(parsed.getScheme()) || parsed.getHost() == null || parsed.getUserInfo() != null) throw new IllegalArgumentException();
        } catch (IllegalArgumentException error) {
            throw bad("Liên kết tham khảo phải là URL HTTPS.");
        }
        return db.queryForMap("""
                INSERT INTO reference_resource(level_code,title,url,source,created_by)
                VALUES(:level,:title,:url,:source,:actor) RETURNING resource_id,level_code,title,url,source
                """, params("level", level(body), "title", text(body, "title", 150, true), "url", url,
                "source", text(body, "source", 300, true), "actor", actor));
    }

    void deleteResource(long id) {
        if (db.update("DELETE FROM reference_resource WHERE resource_id=:id", params("id", id)) == 0) throw missing("tài nguyên");
    }

    Map<String, Object> row(String sql, Map<String, Object> values, String label) {
        return db.queryForList(sql, values).stream().findFirst().orElseThrow(() -> missing(label));
    }

    static String filterLevel(String level) {
        if (level == null || level.isBlank()) return "";
        if (!List.of("N5", "N4").contains(level)) throw bad("Cấp phải là N5 hoặc N4.");
        return level;
    }
}
