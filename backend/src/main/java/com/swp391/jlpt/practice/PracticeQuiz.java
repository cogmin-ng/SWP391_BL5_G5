package com.swp391.jlpt.practice;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

import com.swp391.jlpt.platform.ApiException;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Profile("platform")
class PracticeQuiz {
    private final JdbcClient jdbc;
    private final PracticeLedger ledger;

    PracticeQuiz(JdbcClient jdbc, PracticeLedger ledger) {
        this.jdbc = jdbc;
        this.ledger = ledger;
    }

    @Transactional
    public QuizView create(long learner, QuizInput input) {
        if (input.mode() == null || input.count() == null || !List.of(5, 10, 20).contains(input.count())
                || (input.itemId() != null && input.itemId() < 1)) {
            throw PracticeController.invalid("Chọn chế độ và số câu 5, 10 hoặc 20.");
        }
        Mode mode = input.mode();
        String level = mode.itemType.equals("KANA") ? "INTRO" : input.level();
        if (level == null || !List.of("INTRO", "N5", "N4").contains(level)
                || (!mode.itemType.equals("KANA") && level.equals("INTRO"))) {
            throw PracticeController.invalid("Chọn cấp JLPT N5 hoặc N4.");
        }
        List<Candidate> candidates = jdbc.sql("""
                SELECT s.item_id, s.item_text, s.romaji, s.reading, s.confusable_group, s.audio_key, s.script,
                    ARRAY(SELECT meaning_vi FROM item_meaning im WHERE im.item_id = s.item_id ORDER BY sort_order)
                FROM study_item s
                LEFT JOIN mastery m ON m.item_id = s.item_id AND m.learner_id = :learner
                WHERE s.item_type = :kind AND s.level_code = :level
                ORDER BY CASE WHEN s.item_id = :preferred THEN -1 WHEN m.due_on <= vn_date(now()) THEN 0
                              WHEN m.mastery_level IS NOT NULL THEN 1 ELSE 2 END,
                         m.mastery_level NULLS LAST, m.due_on NULLS LAST,
                         s.script, s.row_no, s.col_no, s.item_id
                """).param("learner", learner).param("preferred", input.itemId(), java.sql.Types.BIGINT)
                .param("kind", mode.itemType).param("level", level)
                .query(PracticeQuiz::candidate).list();
        List<Draft> questions = new ArrayList<>();
        for (Candidate candidate : candidates) {
            Draft draft = question(candidate, candidates, mode);
            if (draft != null) {
                questions.add(draft);
            }
            if (questions.size() == input.count()) {
                break;
            }
        }
        if (questions.size() < input.count()) {
            throw new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_ITEMS",
                    "Cấp này chưa đủ dữ liệu và phương án khác nhau cho số câu đã chọn.");
        }
        UUID quizId = UUID.randomUUID();
        jdbc.sql("""
                INSERT INTO recognition_quiz (quiz_id, learner_id, quiz_mode, expires_at)
                VALUES (:id, :learner, :mode, now() + interval '1 hour')
                """).param("id", quizId).param("learner", learner).param("mode", mode.name()).update();
        List<QuestionView> result = new ArrayList<>();
        for (Draft draft : questions) {
            UUID questionId = UUID.randomUUID();
            jdbc.sql("""
                    INSERT INTO recognition_question
                        (question_id, quiz_id, item_id, position, prompt, audio_key, options, correct_option)
                    VALUES (:id, :quiz, :item, :position, :prompt, :audio, CAST(:options AS text[]), :answer)
                    """).param("id", questionId).param("quiz", quizId).param("item", draft.itemId())
                    .param("position", result.size() + 1).param("prompt", draft.prompt()).param("audio", draft.audio())
                    .param("options", draft.options().toArray(String[]::new)).param("answer", draft.answer()).update();
            result.add(new QuestionView(questionId, draft.prompt(), PracticeController.mediaUrl(draft.audio()),
                    draft.options()));
        }
        return new QuizView(quizId, mode, result);
    }

    private static Candidate candidate(ResultSet row, int index) throws SQLException {
        return new Candidate(row.getLong(1), row.getString(2), row.getString(3), row.getString(4),
                row.getString(5), row.getString(6), row.getString(7),
                List.of((String[]) row.getArray(8).getArray()));
    }

    private static Draft question(Candidate chosen, List<Candidate> others, Mode mode) {
        String correct = mode.answer(chosen);
        String prompt = mode.prompt(chosen);
        if (blank(correct) || blank(prompt) || (mode.listening && PracticeController.mediaUrl(chosen.audio()) == null)
                || (mode == Mode.WORD_READING && chosen.text().codePoints().noneMatch(PracticeQuiz::isHan))) {
            return null;
        }
        List<String> valid = new ArrayList<>();
        valid.add(key(correct));
        if (mode == Mode.KANJI_MEANING || mode == Mode.WORD_MEANING) {
            chosen.meanings().forEach(meaning -> valid.add(key(meaning)));
        }
        List<Candidate> shuffled = new ArrayList<>(others);
        Collections.shuffle(shuffled);
        if (chosen.script() != null) {
            shuffled.sort(Comparator.comparingInt(other -> other.script().equals(chosen.script())
                    ? (chosen.confusable() != null && chosen.confusable().equals(other.confusable()) ? 0 : 1) : 2));
        }
        Map<String, String> wrong = new LinkedHashMap<>();
        for (Candidate other : shuffled) {
            String label = mode.answer(other);
            if (blank(label) || valid.contains(key(label)) || other.text().equals(chosen.text())
                    || (mode == Mode.MEANING_WORD && other.meanings().stream().anyMatch(m -> key(m).equals(key(prompt))))
                    || (mode == Mode.KANA_LISTEN && Objects.equals(chosen.romaji(), other.romaji()))
                    || (mode == Mode.WORD_LISTEN && Objects.equals(chosen.reading(), other.reading()))) {
                continue;
            }
            wrong.putIfAbsent(key(label), label);
            if (wrong.size() == 3) {
                List<String> options = new ArrayList<>(wrong.values());
                options.add(correct);
                Collections.shuffle(options);
                return new Draft(chosen.id(), prompt, mode.listening ? chosen.audio() : null,
                        List.copyOf(options), options.indexOf(correct) + 1);
            }
        }
        return null;
    }

    @Transactional
    public AnswerView answer(long learner, UUID quizId, Choice input) {
        if (input.questionId() == null || input.option() == null || input.option() < 1 || input.option() > 4) {
            throw PracticeController.invalid("Chọn một trong bốn phương án.");
        }
        Saved question = jdbc.sql("""
                SELECT q.item_id, q.correct_option, q.chosen_option, rq.expires_at < now()
                FROM recognition_question q JOIN recognition_quiz rq USING (quiz_id)
                WHERE q.question_id = :question AND rq.quiz_id = :quiz AND rq.learner_id = :learner
                FOR UPDATE OF q
                """).param("question", input.questionId()).param("quiz", quizId).param("learner", learner)
                .query((row, index) -> new Saved(row.getLong(1), row.getInt(2), row.getObject(3, Integer.class),
                        row.getBoolean(4)))
                .optional().orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "QUIZ_NOT_FOUND",
                        "Không tìm thấy câu hỏi của lượt luyện."));
        if (question.chosen() == null && question.expired()) {
            throw new ApiException(HttpStatus.CONFLICT, "QUIZ_EXPIRED", "Lượt quiz đã hết hạn.");
        }
        int chosen = question.chosen() == null ? input.option() : question.chosen();
        if (question.chosen() == null) {
            jdbc.sql("UPDATE recognition_question SET chosen_option = :chosen WHERE question_id = :question")
                    .param("chosen", chosen).param("question", input.questionId()).update();
        }
        boolean correct = chosen == question.correct();
        var progress = ledger.record(learner, question.itemId(), input.questionId(), "QUIZ", null, correct, null, null);
        return new AnswerView(chosen, question.correct(), correct, progress);
    }

    private static boolean isHan(int codePoint) {
        return Character.UnicodeScript.of(codePoint) == Character.UnicodeScript.HAN;
    }

    private static boolean blank(String text) {
        return text == null || text.isBlank();
    }

    private static String key(String value) {
        return value.strip().toLowerCase(Locale.ROOT);
    }

    enum Mode {
        KANA_ROMAJI("KANA", false), KANA_LISTEN("KANA", true),
        KANJI_MEANING("KANJI", false), WORD_READING("WORD", false),
        WORD_MEANING("WORD", false), MEANING_WORD("WORD", false), WORD_LISTEN("WORD", true);

        private final String itemType;
        private final boolean listening;

        Mode(String itemType, boolean listening) {
            this.itemType = itemType;
            this.listening = listening;
        }

        String answer(Candidate value) {
            return switch (this) {
                case KANA_ROMAJI -> value.romaji();
                case WORD_READING -> value.reading();
                case KANA_LISTEN, WORD_LISTEN, MEANING_WORD -> value.text();
                case KANJI_MEANING, WORD_MEANING -> value.firstMeaning();
            };
        }

        String prompt(Candidate value) {
            if (listening) {
                return "Nghe và chọn đáp án";
            }
            return this == MEANING_WORD ? value.firstMeaning() : value.text();
        }
    }

    record QuizInput(Mode mode, Integer count, String level, Long itemId) { }
    record Choice(UUID questionId, Integer option) { }
    record QuestionView(UUID questionId, String prompt, String audioUrl, List<String> options) { }
    record QuizView(UUID quizId, Mode mode, List<QuestionView> questions) { }
    record AnswerView(int chosen, int correctOption, boolean correct, PracticeLedger.Result progress) { }
    private record Saved(long itemId, int correct, Integer chosen, boolean expired) { }
    private record Draft(long itemId, String prompt, String audio, List<String> options, int answer) { }
    private record Candidate(long id, String text, String romaji, String reading, String confusable,
            String audio, String script, List<String> meanings) {
        String firstMeaning() {
            return meanings.isEmpty() ? null : meanings.get(0);
        }
    }
}
