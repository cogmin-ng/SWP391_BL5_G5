package com.swp391.jlpt.classes;

import static com.swp391.jlpt.classes.ClassRules.conflict;
import static com.swp391.jlpt.classes.ClassRules.invalid;
import static com.swp391.jlpt.classes.ClassRules.params;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

@Profile("platform")
@Service
class GeneratedExam {
    private final NamedParameterJdbcTemplate jdbc;

    GeneratedExam(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    long create(long teacher, String title, Input input) {
        if (input == null || !("N5".equals(input.levelCode()) || "N4".equals(input.levelCode()))) {
            throw invalid("Chọn cấp đề N5 hoặc N4.");
        }
        var parts = List.of(
            new Section("VOCABULARY", "Từ vựng và chữ", input.vocabularyCount(), input.vocabularyMinutes()),
            new Section("GRAMMAR_READING", "Ngữ pháp và đọc hiểu", input.grammarReadingCount(), input.grammarReadingMinutes()),
            new Section("LISTENING", "Nghe", input.listeningCount(), input.listeningMinutes())
        );
        var questions = new LinkedHashMap<Section, List<Long>>();
        for (Section section : parts) {
            if (section.count() < 5 || section.count() > 100 || section.minutes() < 1 || section.minutes() > 180) {
                throw invalid("Mỗi phần cần từ 5 đến 100 câu và từ 1 đến 180 phút.");
            }
            questions.put(section, pick(input.levelCode(), section));
        }
        Long exam = jdbc.queryForObject("""
            INSERT INTO exam (level_code, exam_type, title, vocabulary_minutes, grammar_reading_minutes,
                listening_minutes, status, created_by)
            VALUES (:level, 'GENERATED', :title, :vocab, :grammar, :listening, NULL, :teacher) RETURNING exam_id
            """, params("level", input.levelCode(), "title", title, "vocab", input.vocabularyMinutes(),
                "grammar", input.grammarReadingMinutes(), "listening", input.listeningMinutes(), "teacher", teacher), Long.class);
        if (exam == null) {
            throw new IllegalStateException("Generated exam insert did not return its ID.");
        }
        for (var entry : questions.entrySet()) {
            int order = 0;
            for (long question : entry.getValue()) {
                jdbc.update("""
                    INSERT INTO exam_question (exam_id, question_id, level_code, section_code, sort_order)
                    VALUES (:exam, :question, :level, :section, :ordering)
                    """, params("exam", exam, "question", question, "level", input.levelCode(),
                    "section", entry.getKey().code(), "ordering", ++order));
            }
        }
        return exam;
    }

    private List<Long> pick(String level, Section section) {
        var rows = jdbc.query("""
            WITH eligible AS (
                SELECT q.question_id, q.question_group_id, q.sort_order
                FROM question q LEFT JOIN question_group g ON g.question_group_id = q.question_group_id
                WHERE q.level_code = :level AND q.section_code = :section AND q.taken_down_at IS NULL AND g.taken_down_at IS NULL
                    AND EXISTS (
                        SELECT 1 FROM exam_question eq JOIN exam e ON e.exam_id = eq.exam_id
                        WHERE eq.question_id = q.question_id AND e.status = 'PUBLISHED')
            )
            SELECT e.question_id, e.question_group_id FROM eligible e
            WHERE e.question_group_id IS NULL OR NOT EXISTS (
                SELECT 1 FROM question other
                WHERE other.question_group_id = e.question_group_id
                    AND NOT EXISTS (SELECT 1 FROM eligible peer WHERE peer.question_id = other.question_id))
            ORDER BY random(), e.sort_order
            """, params("level", level, "section", section.code()), (rs, ignored) ->
                new Candidate(rs.getLong(1), rs.getObject(2, Long.class)));
        Map<Long, List<Long>> candidateGroups = new LinkedHashMap<>();
        for (var candidate : rows) {
            long key = candidate.groupId() == null ? -candidate.questionId() : candidate.groupId();
            candidateGroups.computeIfAbsent(key, ignored -> new ArrayList<>()).add(candidate.questionId());
        }
        var result = selectWholeGroups(new ArrayList<>(candidateGroups.values()), section.count());
        if (result.isEmpty()) {
            throw conflict("Không đủ câu hợp lệ theo số lượng và nhóm đã chọn ở phần " + section.label() + ".");
        }
        // Keep the members of each randomly selected group together in author order.
        var selected = jdbc.queryForList("""
            SELECT question_id FROM question WHERE question_id IN (:questions)
            ORDER BY COALESCE(question_group_id, -question_id), sort_order, question_id
            """, params("questions", result), Long.class);
        return selected;
    }

    static List<Long> selectWholeGroups(List<List<Long>> groups, int wanted) {
        Map<Integer, List<Long>> totals = new LinkedHashMap<>();
        totals.put(0, List.of());
        for (var group : groups) {
            for (var possible : new ArrayList<>(totals.entrySet())) {
                int total = possible.getKey() + group.size();
                if (total > wanted || totals.containsKey(total)) {
                    continue;
                }
                var items = new ArrayList<>(possible.getValue());
                items.addAll(group);
                if (total == wanted) {
                    return items;
                }
                totals.put(total, items);
            }
        }
        return List.of();
    }

    record Input(String levelCode, int vocabularyCount, int grammarReadingCount, int listeningCount,
        int vocabularyMinutes, int grammarReadingMinutes, int listeningMinutes) {}

    private record Section(String code, String label, int count, int minutes) {}
    private record Candidate(long questionId, Long groupId) {}
}
