const types = { kana: "KANA", kanji: "KANJI", reading: "KANJI_READING", word: "VOCAB", pronunciation: "PRONUNCIATION" };
const modes = { recognition: "RECOGNITION", "audio-recognition": "AUDIO_RECOGNITION", "meaning-word": "MEANING_WORD" };

const optionValue = (option, index) => typeof option === "object" ? option.id : index;
const optionIndex = (question, value) => question.optionValues.findIndex((id) => String(id) === String(value));

export function createDraftQuiz(request, notify, practiceResult) {
  let activeId;
  let activeQuiz;

  async function getQuiz(id) {
    id ??= activeId;
    if (!id) throw Object.assign(new Error("Chưa có phiên quiz."), { code: "unavailable" });
    if (activeQuiz?.id === id) return activeQuiz;
    if (activeId !== id) {
      activeId = id;
      activeQuiz = undefined;
    }
    const data = await request(`/quiz-sessions/${encodeURIComponent(id)}`);
    if (activeQuiz?.id === id) return activeQuiz;
    const questions = data.questions.map((q) => ({
      id: String(q.id), prompt: q.prompt, audio: q.audio_url,
      options: q.options.map((option) => typeof option === "object" ? option.text : option),
      optionValues: q.options.map(optionValue),
    }));
    const answers = [];
    const results = [];
    for (const entry of data.answers ?? []) {
      const index = questions.findIndex((q) => q.id === String(entry.question_id));
      if (index === -1) continue;
      const q = questions[index];
      answers[index] = optionIndex(q, entry.selected_option);
      q.correct = optionIndex(q, entry.correct_option);
      q.explanation = entry.explanation;
      results[index] = practiceResult(entry);
    }
    const next = questions.findIndex((_, index) => answers[index] === undefined);
    const index = Math.max(0, Math.min(questions.length - 1, data.current_index ??
      (next === -1 ? questions.length - 1 : next)));
    const quiz = { id, status: data.status, index, questions, answers, results };
    if (activeId === id) activeQuiz = quiz;
    return quiz;
  }

  return {
    getQuiz,
    clearQuiz() {
      activeId = undefined;
      activeQuiz = undefined;
    },
    async startQuiz({ kind, count, level, mode = "recognition", guideId, purpose, operationId }) {
      const data = await request("/quiz-sessions", {
        method: "POST", operationId,
        body: {
          quiz_type: types[kind], question_count: count, mode: modes[mode],
          ...(kind !== "pronunciation" && { level: kind === "kana" ? "FOUNDATION" : level }),
          ...(guideId && { guide_id: guideId }),
          ...(purpose === "kana-game" && { purpose: "KANA_GAME" }),
        },
      });
      activeId = String(data.id);
      activeQuiz = undefined;
      notify();
      return { id: activeId };
    },
    async answerQuiz({ sessionId, answer }) {
      const quiz = await getQuiz(sessionId);
      const index = quiz.index;
      const question = quiz.questions[index];
      if (quiz.answers[index] !== undefined) return quiz.results[index];
      if (!question || quiz.status !== "IN_PROGRESS" || !Number.isInteger(answer)
          || question.optionValues[answer] === undefined) throw new Error("Chọn một đáp án hợp lệ.");
      const entry = await request(`/quiz-sessions/${encodeURIComponent(quiz.id)}/answers`, {
        method: "POST",
        operationId: `quiz:${quiz.id}:question:${question.id}`,
        body: { question_id: question.id, selected_option: question.optionValues[answer] },
      });
      quiz.answers[index] = answer;
      quiz.results[index] = practiceResult(entry);
      question.correct = optionIndex(question, entry.correct_option);
      question.explanation = entry.explanation;
      if (activeId === quiz.id) notify();
      return quiz.results[index];
    },
    async nextQuiz({ sessionId } = {}) {
      const quiz = await getQuiz(sessionId);
      if (quiz.status === "SUBMITTED") return { status: quiz.status };
      if (quiz.answers[quiz.index] === undefined) throw new Error("Hãy trả lời trước khi tiếp tục.");
      if (quiz.index + 1 < quiz.questions.length) quiz.index++;
      else {
        await request(`/quiz-sessions/${encodeURIComponent(quiz.id)}/submit`, {
          method: "POST", operationId: `quiz:${quiz.id}:submit`,
        });
        quiz.status = "SUBMITTED";
      }
      if (activeId === quiz.id) notify();
      return { status: quiz.status };
    },
  };
}
