package com.swp391.jlpt.curriculum;

import com.swp391.jlpt.practice.PracticeLedger;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

import static com.swp391.jlpt.curriculum.CurriculumValues.*;

@Service
@Profile("platform")
class AuthoringService {
    private record Catalog(String table, String id, String target, boolean stateful) {}
    private static final Map<String, Catalog> CATALOG = Map.of(
            "exams", new Catalog("exam", "exam_id", "target_exam_id", true),
            "grammar-versions", new Catalog("grammar_version", "grammar_version_id", "target_grammar_version_id", true),
            "groups", new Catalog("question_group", "question_group_id", "target_question_group_id", false),
            "questions", new Catalog("question", "question_id", "target_question_id", false));

    private final NamedParameterJdbcTemplate db;
    private final DictionaryService dictionary;
    private final PracticeLedger practice;
    private final String n5FullCounts;
    private final String n4FullCounts;

    AuthoringService(NamedParameterJdbcTemplate db, DictionaryService dictionary, PracticeLedger practice,
                     @Value("${komorebi.exam.n5-full-counts:}") String n5FullCounts,
                     @Value("${komorebi.exam.n4-full-counts:}") String n4FullCounts) {
        this.db = db;
        this.dictionary = dictionary;
        this.practice = practice;
        this.n5FullCounts = n5FullCounts;
        this.n4FullCounts = n4FullCounts;
    }

    List<Map<String, Object>> grammar(String level, String filter, long learner) {
        String selected = filter == null ? "" : filter;
        if (!List.of("", "DUE", "MASTERED").contains(selected)) throw bad("Bộ lọc ngữ pháp không hợp lệ.");
        return db.queryForList("""
                SELECT i.item_id,i.item_text,i.level_code,i.lesson_no,i.point_code,g.grammar_version_id,g.structure,
                       coalesce(m.mastery_level,0) mastery_level,m.due_on
                FROM grammar_version g JOIN study_item i USING(item_id)
                LEFT JOIN mastery m ON m.learner_id=:learner AND m.item_id=i.item_id
                WHERE g.status='PUBLISHED' AND (:level='' OR i.level_code=:level)
                    AND (:filter='' OR (:filter='DUE' AND m.due_on<=vn_date(now())) OR (:filter='MASTERED' AND m.mastery_level>=4))
                ORDER BY i.level_code DESC,i.lesson_no
                """, params("level", DictionaryService.filterLevel(level), "filter", selected, "learner", learner));
    }

    Map<String, Object> lesson(long id) {
        var lesson = dictionary.row("""
                SELECT g.grammar_version_id,g.item_id,g.structure,g.explanation,g.source,g.source_note,
                       i.item_text,i.level_code,i.point_code,i.lesson_no
                FROM grammar_version g JOIN study_item i USING(item_id) WHERE g.status='PUBLISHED' AND i.item_id=:id
                """, params("id", id), "điểm ngữ pháp đã đăng");
        long version = ((Number) lesson.get("grammar_version_id")).longValue();
        lesson.put("examples", examples(version));
        lesson.put("questions", grammarQuestions(version, false));
        return lesson;
    }

    @Transactional
    Map<String, Object> submitGrammar(long id, Map<String, Object> body, long learner) {
        var lesson = dictionary.row("""
                SELECT grammar_version_id FROM grammar_version WHERE status='PUBLISHED' AND item_id=:id FOR SHARE
                """, params("id", id), "điểm ngữ pháp đã đăng");
        long version = ((Number) lesson.get("grammar_version_id")).longValue();
        var supplied = object(body.get("answers"), "answers");
        var questions = grammarQuestions(version, true);
        var results = new ArrayList<Map<String, Object>>();
        if (supplied.size() != questions.size()) throw bad("Trả lời hết các bài tập của điểm ngữ pháp.");
        boolean passed = true;
        for (var question : questions) {
            long questionId = ((Number) question.get("question_id")).longValue();
            var correct = ((Number) question.get("correct_option")).intValue();
            int selected = (int) number(supplied.get(Long.toString(questionId)), "đáp án", 1, 4);
            passed &= selected == correct;
            results.add(params("question_id", questionId, "selected_option", selected, "correct_option", correct,
                    "explanation", question.get("explanation")));
        }
        practice.recordGrammar(learner, id, version, uuid(body, "clientAttemptId"), passed);
        return params("passed", passed, "results", results);
    }

    Map<String, Object> authoring() {
        var grammar = db.queryForList("""
                SELECT g.*, i.point_code, i.item_text, i.level_code, i.lesson_no
                FROM grammar_version g JOIN study_item i USING(item_id)
                ORDER BY i.level_code DESC,i.lesson_no,g.version_no DESC
                """, Map.of());
        for (var row : grammar) {
            long id = ((Number) row.get("grammar_version_id")).longValue();
            row.put("examples", examples(id));
            row.put("questions", grammarQuestions(id, true));
        }
        var questions = db.queryForList("SELECT * FROM question WHERE grammar_version_id IS NULL ORDER BY question_id", Map.of());
        questions.forEach(row -> row.put("options", options(((Number) row.get("question_id")).longValue(), true)));
        var exams = db.queryForList("SELECT * FROM exam WHERE exam_type<>'GENERATED' ORDER BY exam_id DESC", Map.of());
        exams.forEach(exam -> exam.put("question_ids", db.queryForList("""
                SELECT question_id FROM exam_question WHERE exam_id=:id
                ORDER BY array_position(ARRAY['VOCABULARY','GRAMMAR_READING','LISTENING'],section_code::text),sort_order
                """, params("id", exam.get("exam_id")), Long.class)));
        return params("grammarVersions", grammar, "questions", questions,
                "groups", db.queryForList("SELECT * FROM question_group ORDER BY question_group_id", Map.of()), "exams", exams);
    }

    private List<Map<String, Object>> examples(long version) {
        return db.queryForList("""
                SELECT sentence_ja,meaning_vi,source,source_ref FROM example_sentence
                WHERE grammar_version_id=:id ORDER BY sort_order
                """, params("id", version));
    }

    private List<Map<String, Object>> grammarQuestions(long version, boolean answer) {
        var questions = db.queryForList(answer ? """
                SELECT q.*, (SELECT option_no FROM question_option WHERE question_id=q.question_id AND is_correct) correct_option
                FROM question q WHERE grammar_version_id=:version ORDER BY sort_order
                """ : """
                SELECT question_id,question_type,prompt,sort_order,audio_key,image_key
                FROM question WHERE grammar_version_id=:version ORDER BY sort_order
                """, params("version", version));
        questions.forEach(row -> row.put("options", options(((Number) row.get("question_id")).longValue(), answer)));
        return questions;
    }

    List<Map<String, Object>> options(long question, boolean answer) {
        return db.queryForList("SELECT option_no,content" + (answer ? ",is_correct" : "")
                + " FROM question_option WHERE question_id=:question ORDER BY option_no", params("question", question));
    }

    @Transactional
    Map<String, Object> save(String kind, Long id, Map<String, Object> body, long actor) {
        return switch (kind) {
            case "grammar-versions" -> saveGrammar(id, body, actor);
            case "groups" -> saveGroup(id, body, actor);
            case "questions" -> saveQuestion(id, body, actor);
            case "exams" -> saveExam(id, body, actor);
            default -> throw missing("phân hệ soạn nội dung");
        };
    }

    private Map<String, Object> saveGrammar(Long id, Map<String, Object> body, long actor) {
        Long point = id(body, "itemId", false);
        if (id != null) {
            var current = locked("grammar-versions", id);
            assertDraft(current);
            point = ((Number) current.get("item_id")).longValue();
        } else if (point == null) {
            point = db.queryForObject("""
                    INSERT INTO study_item(item_type,item_text,level_code,point_code,lesson_no)
                    VALUES('GRAMMAR',:name,:level,:code,:lesson) RETURNING item_id
                    """, params("name", text(body, "itemText", 100, true), "level", level(body),
                    "code", text(body, "pointCode", 20, true), "lesson", integer(body, "lessonNo", 1, 32767)), Long.class);
        }
        dictionary.row("SELECT item_id FROM study_item WHERE item_id=:id AND item_type='GRAMMAR' FOR UPDATE",
                params("id", point), "điểm ngữ pháp");
        var source = choice(body, "source", "SELF", "AI_ASSISTED", "REFERENCE");
        var args = params("id", id, "item", point, "actor", actor, "source", source, "note", sourceNote(body, source),
                "structure", text(body, "structure", 300, true), "explanation", text(body, "explanation", 10000, true));
        var version = id == null ? db.queryForMap("""
                INSERT INTO grammar_version(item_id,version_no,structure,explanation,source,source_note,created_by)
                SELECT :item,coalesce(max(version_no),0)+1,:structure,:explanation,:source,:note,:actor
                FROM grammar_version WHERE item_id=:item RETURNING *
                """, args) : db.queryForMap("""
                UPDATE grammar_version SET structure=:structure,explanation=:explanation,source=:source,source_note=:note
                WHERE grammar_version_id=:id RETURNING *
                """, args);
        id = ((Number) version.get("grammar_version_id")).longValue();
        db.update("DELETE FROM example_sentence WHERE grammar_version_id=:id", params("id", id));
        dictionary.saveExamples(null, id, list(body, "examples", 0, 50));
        return version;
    }

    private Map<String, Object> saveGroup(Long id, Map<String, Object> body, long actor) {
        String source = choice(body, "source", "SELF", "AI_ASSISTED", "REFERENCE");
        var args = params("id", id, "level", level(body), "section", choice(body, "sectionCode", SECTIONS.toArray(String[]::new)),
                "passage", text(body, "passage", 10000, false), "audio", media(body, "audioKey"), "image", media(body, "imageKey"),
                "source", source, "note", sourceNote(body, source), "actor", actor);
        if (args.get("passage") == null && args.get("audio") == null && args.get("image") == null) {
            throw bad("Nhóm câu hỏi cần đoạn văn, hình hoặc audio.");
        }
        if (id == null) return db.queryForMap("""
                INSERT INTO question_group(level_code,section_code,passage,audio_key,image_key,source,source_note,created_by)
                VALUES(:level,:section,:passage,:audio,:image,:source,:note,:actor) RETURNING *
                """, args);
        locked("groups", id);
        assertUnused("EXISTS(SELECT 1 FROM question q JOIN exam_question eq USING(question_id) JOIN exam e USING(exam_id)"
                + " WHERE q.question_group_id=:id AND e.status IS DISTINCT FROM 'DRAFT')", id);
        return db.queryForMap("""
                UPDATE question_group SET level_code=:level,section_code=:section,passage=:passage,audio_key=:audio,image_key=:image,
                source=:source,source_note=:note WHERE question_group_id=:id RETURNING *
                """, args);
    }

    private Map<String, Object> saveQuestion(Long id, Map<String, Object> body, long actor) {
        Long grammar = id(body, "grammarVersionId", false);
        Long group = id(body, "questionGroupId", false);
        if (grammar != null && group != null) throw bad("Bài tập ngữ pháp không vào nhóm câu hỏi của đề thi.");
        if (grammar != null) assertDraft(locked("grammar-versions", grammar));
        if (group != null) {
            locked("groups", group);
            assertUnused("EXISTS(SELECT 1 FROM question q JOIN exam_question eq USING(question_id) JOIN exam e USING(exam_id)"
                    + " WHERE q.question_group_id=:id AND e.status IS DISTINCT FROM 'DRAFT')", group);
        }
        if (id != null) {
            var current = locked("questions", id);
            if (current.get("grammar_version_id") != null) {
                assertDraft(locked("grammar-versions", ((Number) current.get("grammar_version_id")).longValue()));
            }
            assertUnused("EXISTS(SELECT 1 FROM exam_question eq JOIN exam e USING(exam_id)"
                    + " WHERE eq.question_id=:id AND e.status IS DISTINCT FROM 'DRAFT')", id);
        }
        String source = grammar == null ? choice(body, "source", "SELF", "AI_ASSISTED", "REFERENCE") : null;
        var args = params("id", id, "grammar", grammar, "group", group, "level", grammar == null ? level(body) : null,
                "section", grammar == null ? choice(body, "sectionCode", SECTIONS.toArray(String[]::new)) : null,
                "order", grammar != null || group != null ? integer(body, "sortOrder", 1, 32767) : null,
                "type", choice(body, "questionType", "SINGLE_CHOICE", "STAR_ORDER"),
                "prompt", text(body, "prompt", 10000, true), "audio", media(body, "audioKey"), "image", media(body, "imageKey"),
                "explanation", text(body, "explanation", 10000, false), "source", source,
                "note", source == null ? null : sourceNote(body, source), "actor", actor);
        if ("LISTENING".equals(args.get("section")) && group == null && args.get("audio") == null) throw bad("Câu nghe đứng riêng cần audio.");
        var choices = new LinkedHashSet<String>();
        for (Object raw : list(body, "options", 4, 4)) {
            choices.add(text(params("option", raw), "option", 500, true));
        }
        if (choices.size() != 4) throw bad("Bốn lựa chọn phải khác nhau.");
        int correct = integer(body, "correctOption", 1, 4);
        var question = id == null ? db.queryForMap("""
                INSERT INTO question(grammar_version_id,question_group_id,level_code,section_code,sort_order,question_type,
                                     prompt,audio_key,image_key,explanation,source,source_note,created_by)
                VALUES(:grammar,:group,:level,:section,:order,:type,:prompt,:audio,:image,:explanation,:source,:note,:actor)
                RETURNING *
                """, args) : db.queryForMap("""
                UPDATE question SET grammar_version_id=:grammar,question_group_id=:group,level_code=:level,
                section_code=:section,sort_order=:order,question_type=:type,prompt=:prompt,audio_key=:audio,image_key=:image,
                explanation=:explanation,source=:source,source_note=:note WHERE question_id=:id RETURNING *
                """, args);
        id = ((Number) question.get("question_id")).longValue();
        db.update("UPDATE question_option SET is_correct=false WHERE question_id=:id AND is_correct", params("id", id));
        int option = 0;
        for (String choice : choices) {
            db.update("""
                    INSERT INTO question_option(question_id,option_no,content,is_correct) VALUES(:id,:option,:content,:correct)
                    ON CONFLICT(question_id,option_no) DO UPDATE SET content=excluded.content,is_correct=excluded.is_correct
                    """, params("id", id, "option", ++option, "content", choice, "correct", option == correct));
        }
        return question;
    }

    private Map<String, Object> saveExam(Long id, Map<String, Object> body, long actor) {
        if (id != null) assertDraft(locked("exams", id));
        var args = params("id", id, "level", level(body), "type", choice(body, "examType", "SHORT", "FULL"),
                "title", text(body, "title", 200, true), "first", integer(body, "vocabularyMinutes", 1, 32767),
                "second", integer(body, "grammarReadingMinutes", 1, 32767), "third", integer(body, "listeningMinutes", 1, 32767),
                "actor", actor);
        var selected = new LinkedHashSet<Long>();
        for (Object raw : list(body, "questionIds", 0, 500)) selected.add(number(raw, "questionIds", 1, Long.MAX_VALUE));
        if (id != null) db.update("DELETE FROM exam_question WHERE exam_id=:id", args);
        var exam = id == null ? db.queryForMap("""
                INSERT INTO exam(level_code,exam_type,title,vocabulary_minutes,grammar_reading_minutes,listening_minutes,created_by)
                VALUES(:level,:type,:title,:first,:second,:third,:actor) RETURNING *
                """, args) : db.queryForMap("""
                UPDATE exam SET level_code=:level,exam_type=:type,title=:title,
                vocabulary_minutes=:first,grammar_reading_minutes=:second,listening_minutes=:third
                WHERE exam_id=:id RETURNING *
                """, args);
        id = ((Number) exam.get("exam_id")).longValue();
        var sections = params("VOCABULARY", 0, "GRAMMAR_READING", 0, "LISTENING", 0);
        var wholeGroups = new LinkedHashSet<Long>();
        for (long questionId : selected) {
            var question = eligibleQuestion(questionId, args.get("level"));
            if (question.get("question_group_id") instanceof Number group) {
                if (wholeGroups.add(group.longValue())) {
                    for (long member : db.queryForList("""
                            SELECT question_id FROM question WHERE question_group_id=:group ORDER BY sort_order
                            """, params("group", group), Long.class)) addExamQuestion(id, eligibleQuestion(member, args.get("level")), sections);
                }
            } else addExamQuestion(id, question, sections);
        }
        return exam;
    }

    private Map<String, Object> eligibleQuestion(long id, Object level) {
        return dictionary.row("""
                SELECT q.question_id,q.question_group_id,q.level_code,q.section_code FROM question q
                LEFT JOIN question_group g ON g.question_group_id=q.question_group_id
                WHERE q.question_id=:id AND q.level_code=:level AND q.grammar_version_id IS NULL
                      AND q.taken_down_at IS NULL AND g.taken_down_at IS NULL
                """, params("id", id, "level", level), "câu hỏi hợp lệ và cùng cấp");
    }

    private void addExamQuestion(long exam, Map<String, Object> question, Map<String, Object> sections) {
        String section = (String) question.get("section_code");
        int order = ((Number) sections.get(section)).intValue() + 1;
        sections.put(section, order);
        db.update("""
                INSERT INTO exam_question(exam_id,question_id,level_code,section_code,sort_order)
                VALUES(:exam,:question,:level,:section,:order)
                """, params("exam", exam, "question", question.get("question_id"), "level", question.get("level_code"), "section", section, "order", order));
    }

    private void assertUnused(String predicate, long id) {
        if (Boolean.TRUE.equals(db.queryForObject("SELECT " + predicate, params("id", id), Boolean.class))) {
            throw conflict("Nội dung đã được dùng trong đề đã đăng hoặc bài giao. Hãy nhân bản để chỉnh sửa.");
        }
    }

    private String sourceNote(Map<String, Object> body, String source) {
        return text(body, "sourceNote", 300, source.equals("REFERENCE"));
    }

    @Transactional
    void deleteDraft(String kind, long id) {
        assertDraft(locked(kind, id));
        Catalog spec = catalog(kind);
        db.update("DELETE FROM " + spec.table() + " WHERE " + spec.id() + "=:id", params("id", id));
    }

    @Transactional
    Map<String, Object> clone(String kind, long id, long actor) {
        var old = locked(kind, id);
        return switch (kind) {
            case "grammar-versions" -> {
                var cloned = saveGrammar(null, params("itemId", old.get("item_id"), "structure", old.get("structure"),
                        "explanation", old.get("explanation"), "source", old.get("source"), "sourceNote", old.get("source_note"),
                        "examples", examples(id).stream().map(example -> params("sentenceJa", example.get("sentence_ja"),
                                "meaningVi", example.get("meaning_vi"), "source", example.get("source"), "sourceRef", example.get("source_ref"))).toList()), actor);
                long version = ((Number) cloned.get("grammar_version_id")).longValue();
                for (var question : grammarQuestions(id, true)) copyQuestion(question, null, version, actor);
                yield cloned;
            }
            case "exams" -> cloneExam(id, old, actor);
            case "groups" -> {
                if (old.get("taken_down_at") != null) throw conflict("Nhóm bị gỡ chưa thể nhân bản.");
                var cloned = saveGroup(null, params("levelCode", old.get("level_code"), "sectionCode", old.get("section_code"),
                        "passage", old.get("passage"), "audioKey", old.get("audio_key"), "imageKey", old.get("image_key"),
                        "source", old.get("source"), "sourceNote", old.get("source_note")), actor);
                long groupId = ((Number) cloned.get("question_group_id")).longValue();
                db.update("UPDATE question_group SET cloned_from_id=:old WHERE question_group_id=:id", params("old", id, "id", groupId));
                for (var question : db.queryForList("""
                        SELECT * FROM question WHERE question_group_id=:id AND taken_down_at IS NULL ORDER BY sort_order
                        """, params("id", id))) copyQuestion(question, groupId, null, actor);
                yield cloned;
            }
            case "questions" -> copyQuestion(old, null, null, actor);
            default -> throw bad("Loại nội dung không hỗ trợ nhân bản.");
        };
    }

    private Map<String, Object> cloneExam(long id, Map<String, Object> exam, long actor) {
        if ("GENERATED".equals(exam.get("exam_type"))) throw bad("Đề sinh riêng cho lớp không được nhân bản.");
        var identifiers = db.queryForList("""
                SELECT eq.question_id FROM exam_question eq JOIN question q USING(question_id)
                LEFT JOIN question_group g ON g.question_group_id=q.question_group_id
                WHERE eq.exam_id=:id AND q.taken_down_at IS NULL AND g.taken_down_at IS NULL
                    AND NOT EXISTS(SELECT 1 FROM question removed WHERE removed.question_group_id=g.question_group_id AND removed.taken_down_at IS NOT NULL)
                ORDER BY array_position(ARRAY['VOCABULARY','GRAMMAR_READING','LISTENING'],eq.section_code::text),eq.sort_order
                """, params("id", id), Long.class);
        var newExam = saveExam(null, params("title", "Bản sao – " + exam.get("title").toString().substring(0, Math.min(184, exam.get("title").toString().length())),
                "levelCode", exam.get("level_code"), "examType", exam.get("exam_type"), "vocabularyMinutes", exam.get("vocabulary_minutes"),
                "grammarReadingMinutes", exam.get("grammar_reading_minutes"), "listeningMinutes", exam.get("listening_minutes"),
                "questionIds", identifiers), actor);
        db.update("UPDATE exam SET cloned_from_id=:old WHERE exam_id=:id", params("old", id, "id", newExam.get("exam_id")));
        return newExam;
    }

    private Map<String, Object> copyQuestion(Map<String, Object> old, Long group, Long version, long actor) {
        if (old.get("taken_down_at") != null) throw conflict("Câu hỏi bị gỡ chưa thể nhân bản.");
        long oldId = ((Number) old.get("question_id")).longValue();
        var options = options(oldId, true);
        var correct = options.stream().filter(option -> Boolean.TRUE.equals(option.get("is_correct"))).findFirst()
                .orElseThrow(() -> bad("Câu hỏi nguồn thiếu đáp án đúng."));
        if (version == null && old.get("grammar_version_id") != null) throw bad("Hãy nhân bản cả phiên bản chứa bài tập này.");
        Object audio = old.get("audio_key");
        if (group == null && audio == null && old.get("question_group_id") != null) {
            audio = locked("groups", ((Number) old.get("question_group_id")).longValue()).get("audio_key");
        }
        var cloned = saveQuestion(null, params("grammarVersionId", version, "questionGroupId", group, "sortOrder", old.get("sort_order"),
                "levelCode", old.get("level_code"), "sectionCode", old.get("section_code"), "questionType", old.get("question_type"),
                "prompt", old.get("prompt"), "audioKey", audio, "imageKey", old.get("image_key"), "explanation", old.get("explanation"),
                "source", old.get("source"), "sourceNote", old.get("source_note"), "correctOption", correct.get("option_no"),
                "options", options.stream().map(option -> option.get("content")).toList()), actor);
        if (version == null) {
            db.update("UPDATE question SET cloned_from_id=:old WHERE question_id=:id", params("old", oldId, "id", cloned.get("question_id")));
        }
        return cloned;
    }

    Map<String, Object> moderation(String filter) {
        String selection = filter == null ? "PENDING" : filter;
        if (!List.of("ALL", "AI_ASSISTED", "PENDING").contains(selection)) throw bad("Bộ lọc hậu kiểm không hợp lệ.");
        var query = params("selection", selection);
        var grammar = db.queryForList("""
                SELECT g.*,i.item_text,i.level_code FROM grammar_version g JOIN study_item i USING(item_id)
                WHERE g.status IN ('PUBLISHED','HIDDEN') AND (:selection='ALL' OR g.reviewed_at IS NULL)
                    AND (:selection<>'AI_ASSISTED' OR g.source='AI_ASSISTED')
                ORDER BY (g.source='AI_ASSISTED') DESC,g.published_at
                """, query);
        for (var entry : grammar) {
            long id = ((Number) entry.get("grammar_version_id")).longValue();
            entry.put("examples", examples(id));
            entry.put("questions", grammarQuestions(id, true));
        }
        var exam = db.queryForList("""
                SELECT subset.* FROM (
                    SELECT e.*, EXISTS(SELECT 1 FROM exam_question eq JOIN question q USING(question_id)
                         LEFT JOIN question_group g ON g.question_group_id=q.question_group_id
                         WHERE eq.exam_id=e.exam_id AND (q.source='AI_ASSISTED' OR g.source='AI_ASSISTED')) ai_assisted
                    FROM exam e WHERE e.status IN ('PUBLISHED','HIDDEN')) subset
                WHERE (:selection='ALL' OR reviewed_at IS NULL) AND (:selection<>'AI_ASSISTED' OR ai_assisted)
                ORDER BY ai_assisted DESC,published_at
                """, query);
        for (var entry : exam) {
            var items = db.queryForList("""
                    SELECT q.question_id,q.prompt,q.question_type,q.explanation,q.audio_key,q.image_key,eq.section_code,
                           g.passage,g.audio_key group_audio_key,g.image_key group_image_key
                    FROM exam_question eq JOIN question q USING(question_id) LEFT JOIN question_group g USING(question_group_id)
                    WHERE eq.exam_id=:id
                    ORDER BY array_position(ARRAY['VOCABULARY','GRAMMAR_READING','LISTENING'],eq.section_code::text),eq.sort_order
                    """, params("id", entry.get("exam_id")));
            addReviewOptions(items);
            entry.put("questions", items);
        }
        var questions = db.queryForList("""
                SELECT q.question_id,q.prompt,q.question_type,q.explanation,q.audio_key,q.image_key,q.level_code,q.section_code,
                       q.source,q.source_note,q.taken_down_at,q.take_down_reason
                FROM question q WHERE grammar_version_id IS NULL
                ORDER BY q.taken_down_at DESC NULLS LAST,q.question_id
                """, Map.of());
        addReviewOptions(questions);
        for (var entry : questions) {
            entry.put("exam_ids", db.queryForList("SELECT exam_id FROM exam_question WHERE question_id=:id ORDER BY exam_id",
                    params("id", entry.get("question_id")), Long.class));
        }
        var groups = db.queryForList("""
                SELECT g.* FROM question_group g ORDER BY g.taken_down_at DESC NULLS LAST,g.question_group_id
                """, Map.of());
        for (var entry : groups) {
            entry.put("exam_ids", db.queryForList("""
                    SELECT DISTINCT eq.exam_id FROM exam_question eq JOIN question q USING(question_id)
                    WHERE q.question_group_id=:id ORDER BY eq.exam_id
                    """, params("id", entry.get("question_group_id")), Long.class));
            var members = db.queryForList("""
                    SELECT question_id,prompt,question_type,explanation,audio_key,image_key,section_code
                    FROM question WHERE question_group_id=:id ORDER BY sort_order
                    """, params("id", entry.get("question_group_id")));
            addReviewOptions(members);
            entry.put("questions", members);
        }
        return params("grammarVersions", grammar, "exams", exam, "questions", questions, "groups", groups);
    }

    private void addReviewOptions(List<Map<String, Object>> questions) {
        for (var question : questions) {
            question.put("options", options(((Number) question.get("question_id")).longValue(), true));
        }
    }

    @Transactional
    Map<String, Object> transition(String kind, long id, Map<String, Object> body, long actor, String role) {
        String action = choice(body, "action", "PUBLISH", "ARCHIVE", "MARK_REVIEWED", "TAKE_DOWN", "RESTORE");
        boolean editorial = List.of("PUBLISH", "ARCHIVE").contains(action);
        if (!role.equals(editorial ? "CONTENT_MANAGER" : "ADMIN")) {
            throw new com.swp391.jlpt.platform.ApiException(org.springframework.http.HttpStatus.FORBIDDEN,
                    "CURRICULUM_FORBIDDEN", "Vai trò hiện tại không thực hiện được thao tác này.");
        }
        Catalog type = catalog(kind);
        var current = locked(kind, id);
        var args = params("id", id, "actor", actor, "reason", text(body, "reason", 1000, action.equals("TAKE_DOWN")), "action", action);
        String status = (String) current.get("status");
        String update = type.stateful()
                ? stateUpdate(kind, current, id, action, status, args)
                : flagUpdate(kind, current, action);
        var result = db.queryForMap("UPDATE " + type.table() + " SET " + update + " WHERE " + type.id() + "=:id RETURNING *", args);
        audit(type, args);
        if (List.of("TAKE_DOWN", "RESTORE").contains(action)) {
            String target = action.equals("TAKE_DOWN") ? "CONTENT_TAKEN_DOWN" : "CONTENT_RESTORED";
            db.update("""
                    INSERT INTO notification(recipient_id,event_type,message,link_path) VALUES(:recipient,:type,:message,'#content-management')
                    """, params("recipient", current.get("created_by"), "type", target,
                    "message", action.equals("TAKE_DOWN") ? "Nội dung đã bị gỡ." : "Nội dung đã được khôi phục."));
            if (kind.equals("exams") && action.equals("TAKE_DOWN")) {
                db.update("""
                        INSERT INTO notification(recipient_id,event_type,message,link_path)
                        SELECT DISTINCT c.teacher_id,'ASSIGNED_EXAM_TAKEN_DOWN','Một đề đang giao đã bị gỡ khỏi kho đề.','#classes'
                        FROM assignment a JOIN classroom c USING(classroom_id)
                        WHERE a.exam_id=:id AND a.status='OPEN'
                        """, args);
            }
        }
        return result;
    }

    private String stateUpdate(String kind, Map<String, Object> current, long id, String action, String status, Map<String, Object> args) {
        if (status == null) throw bad("Đề sinh riêng cho lớp không thay đổi được trạng thái kho đề.");
        return switch (action) {
            case "PUBLISH" -> {
                assertDraft(current);
                if (kind.equals("exams")) validateExamPublication(current, id);
                else validateGrammarPublication(current, id, args);
                yield "status='PUBLISHED',published_at=now()";
            }
            case "ARCHIVE" -> {
                if (!List.of("PUBLISHED", "HIDDEN").contains(status)) throw conflict("Chỉ lưu trữ nội dung đã đăng.");
                yield "status='ARCHIVED',hidden_by=null,hidden_at=null,hidden_reason=null";
            }
            case "MARK_REVIEWED" -> {
                if (!status.equals("PUBLISHED")) throw conflict("Chỉ đánh dấu đã kiểm khi nội dung đang hiển thị.");
                yield "reviewed_by=:actor,reviewed_at=now()";
            }
            case "TAKE_DOWN" -> {
                if (!status.equals("PUBLISHED")) throw conflict("Chỉ gỡ nội dung đang hiển thị.");
                yield "status='HIDDEN',hidden_by=:actor,hidden_at=now(),hidden_reason=:reason";
            }
            case "RESTORE" -> {
                if (!status.equals("HIDDEN")) throw conflict("Chỉ khôi phục nội dung đang bị gỡ.");
                yield "status='PUBLISHED',hidden_by=null,hidden_at=null,hidden_reason=null";
            }
            default -> throw bad("Thao tác không hợp lệ.");
        };
    }

    private String flagUpdate(String kind, Map<String, Object> current, String action) {
        if (kind.equals("questions") && current.get("grammar_version_id") != null) throw bad("Hậu kiểm cả phiên bản cho bài tập ngữ pháp.");
        return switch (action) {
            case "TAKE_DOWN" -> {
                if (current.get("taken_down_at") != null) throw conflict("Nội dung đã bị gỡ.");
                yield "taken_down_by=:actor,taken_down_at=now(),take_down_reason=:reason";
            }
            case "RESTORE" -> {
                if (current.get("taken_down_at") == null) throw conflict("Nội dung chưa bị gỡ.");
                yield "taken_down_by=null,taken_down_at=null,take_down_reason=null";
            }
            default -> throw bad("Câu hỏi hoặc nhóm chỉ có thao tác gỡ và khôi phục.");
        };
    }

    private void validateExamPublication(Map<String, Object> exam, long id) {
        boolean full = "FULL".equals(exam.get("exam_type"));
        var counts = db.queryForList("""
                SELECT eq.section_code,count(*) total,
                       count(*) FILTER (WHERE q.taken_down_at IS NOT NULL OR g.taken_down_at IS NOT NULL
                           OR (eq.section_code='LISTENING' AND coalesce(q.audio_key,g.audio_key) IS NULL)
                           OR (SELECT count(*) FROM question_option o WHERE o.question_id=q.question_id)<>4
                           OR NOT EXISTS(SELECT 1 FROM question_option o WHERE o.question_id=q.question_id AND o.is_correct)
                           OR EXISTS(SELECT 1 FROM question member WHERE member.question_group_id=g.question_group_id
                              AND NOT EXISTS(SELECT 1 FROM exam_question included WHERE included.exam_id=eq.exam_id
                                             AND included.question_id=member.question_id))) invalid
                FROM exam_question eq JOIN question q USING(question_id)
                LEFT JOIN question_group g ON g.question_group_id=q.question_group_id WHERE eq.exam_id=:id
                GROUP BY eq.section_code
                """, params("id", id));
        if (counts.size() != 3 || counts.stream().anyMatch(section -> ((Number) section.get("invalid")).longValue() > 0)) {
            throw bad("Đề cần đủ 3 phần và câu hỏi hợp lệ. Phần Nghe cần audio.");
        }
        if (!full) {
            if (counts.stream().anyMatch(section -> ((Number) section.get("total")).longValue() < 5)) {
                throw bad("Đề rút gọn cần ít nhất 5 câu hợp lệ mỗi phần.");
            }
            return;
        }
        boolean n5 = "N5".equals(exam.get("level_code"));
        String configured = n5 ? n5FullCounts : n4FullCounts;
        if (configured.isBlank()) {
            throw conflict("Phụ lục A chưa chốt số câu cho đề đầy đủ. Có thể đăng đề rút gọn.");
        }
        String[] expected = configured.split(",", -1);
        if (expected.length != 3 || java.util.Arrays.stream(expected).anyMatch(value -> !value.strip().matches("[1-9][0-9]{0,2}"))) {
            throw conflict("Cấu hình số câu đề đầy đủ phải có ba số nguyên dương theo thứ tự các phần.");
        }
        for (var count : counts) {
            int order = SECTIONS.indexOf(count.get("section_code"));
            if (((Number) count.get("total")).intValue() != Integer.parseInt(expected[order].strip())) {
                throw bad("Số câu của đề đầy đủ phải đúng theo Phụ lục A cho từng phần.");
            }
        }
        if (((Number) exam.get("vocabulary_minutes")).intValue() != (n5 ? 20 : 25)
                || ((Number) exam.get("grammar_reading_minutes")).intValue() != (n5 ? 40 : 55)
                || ((Number) exam.get("listening_minutes")).intValue() != (n5 ? 30 : 35)) {
            throw bad("Thời gian từng phần của đề đầy đủ phải đúng theo Phụ lục A.");
        }
    }

    private void validateGrammarPublication(Map<String, Object> version, long id, Map<String, Object> args) {
        var questions = grammarQuestions(id, true);
        if (questions.size() < 2 || questions.stream().anyMatch(row -> row.get("correct_option") == null
                || ((List<?>) row.get("options")).size() != 4)
                || examples(id).stream().noneMatch(example -> example.get("sentence_ja").toString().matches("(?s).*\\{[^{}|]+\\|[^{}|]+}.*"))) {
            throw bad("Phiên bản ngữ pháp cần một ví dụ có furigana {chữ|cách đọc} và ít nhất hai bài tập đủ đáp án.");
        }
        args.put("item", version.get("item_id"));
        // Current and draft share a parent. Serialise publication using the parent row.
        dictionary.row("SELECT item_id FROM study_item WHERE item_id=:item FOR UPDATE", args, "điểm ngữ pháp");
        var priorVersions = db.queryForList("""
                UPDATE grammar_version SET status='ARCHIVED',hidden_by=null,hidden_at=null,hidden_reason=null
                WHERE item_id=:item AND status IN ('PUBLISHED','HIDDEN') RETURNING grammar_version_id
                """, args, Long.class);
        for (Long prior : priorVersions) audit(catalog("grammar-versions"), params("id", prior, "actor", args.get("actor"),
                "action", "ARCHIVE", "reason", "Phiên bản mới được đăng."));
    }

    private void audit(Catalog type, Map<String, Object> args) {
        db.update("INSERT INTO audit_log(actor_id,action," + type.target() + ",reason) VALUES(:actor,:action,:id,:reason)", args);
    }

    private Catalog catalog(String kind) {
        Catalog result = CATALOG.get(kind);
        if (result == null) throw missing("loại nội dung");
        return result;
    }

    private Map<String, Object> locked(String kind, long id) {
        Catalog table = catalog(kind);
        return dictionary.row("SELECT * FROM " + table.table() + " WHERE " + table.id() + "=:id FOR UPDATE", params("id", id), "nội dung");
    }

    private void assertDraft(Map<String, Object> row) {
        if (!"DRAFT".equals(row.get("status"))) throw conflict("Chỉ chỉnh sửa hoặc xóa được bản nháp.");
    }
}
