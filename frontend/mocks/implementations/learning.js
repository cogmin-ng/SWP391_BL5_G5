import { vietnamDay } from "../../src/shared/utils/formatDate.js";
import {
  dueLearningItems,
  nextMastery,
  masteryPercent,
} from "../../src/features/learning/index.js";
export function learningActions(ctx) {
  const { s, need, fail, id, now } = ctx;
  function record({ operationId, itemId, activity, passed }) {
    const a = need(["Learner", "Teacher"]);
    if (s.operations[`${a.id}:${operationId}`])
      return s.operations[`${a.id}:${operationId}`];
    const item =
      s.items.find((i) => i.id === itemId) ||
      s.grammar.find((g) => g.id === itemId);
    if (!item) fail("Mục học không tồn tại.", "unavailable");
    if (item.versions && !ctx.currentGrammar(item))
      fail("Ngữ pháp không còn khả dụng.", "unavailable");
    if (item.group === "combined")
      return { passed, xp: 0, message: "Âm ghép không có mức thuộc riêng." };
    const day = vietnamDay(now());
    const progress = (s.progress[a.id] ||= {});
    const before = progress[itemId] || { level: 0, due: null };
    const after = nextMastery(before, passed, day, activity);
    progress[itemId] = after;
    const entries = s.activity.filter(
      (x) =>
        x.userId === a.id && x.itemId === itemId && x.day === day && x.xp > 0,
    );
    const xp =
      entries.length >= 3
        ? 0
        : activity === "trace"
          ? 2
          : passed
            ? activity === "grammar"
              ? 5
              : 10
            : 0;
    ctx.updateStreak(a, day);
    a.xp = (a.xp || 0) + xp;
    const result = {
      id: operationId,
      userId: a.id,
      itemId,
      activity,
      passed: activity === "trace" ? false : passed,
      before: { ...before },
      after: { ...after },
      xp,
      day,
      createdAt: now(),
      message:
        activity === "trace"
          ? "Tô không thay đổi mức thuộc."
          : passed && after.level === before.level
            ? "Đạt trước hạn: giữ mức và hạn ôn."
            : !passed
              ? "Chưa đạt; mức thuộc theo Leitner."
              : "Đã ghi nhận lượt đạt mô phỏng.",
    };
    s.activity.push(result);
    s.operations[`${a.id}:${operationId}`] = result;
    for (const t of s.topics) {
      const items = s.items.filter((i) => i.topicId === t.id);
      if (masteryPercent(items, progress) === 100 && !a.badges.includes(t.name))
        a.badges.push(t.name);
    }
    for (const table of ["hiragana", "katakana"]) {
      const items = s.items.filter(
        (i) => i.table === table && i.group !== "combined",
      );
      if (masteryPercent(items, progress) === 100 && !a.badges.includes(table))
        a.badges.push(table);
    }
    const n5 = s.items.filter((i) => i.level === "N5");
    if (
      masteryPercent(n5, progress) === 100 &&
      !a.badges.includes("Hoàn thành N5")
    )
      a.badges.push("Hoàn thành N5");
    ctx.updateAssignments?.();
    return result;
  }
  function listLearning() {
    const a = ctx.user();
    const canLearn = ["Learner", "Teacher"].includes(a?.role);
    return {
      items: structuredClone(s.items),
      topics: structuredClone(s.topics),
      grammar: s.grammar
        .map((g) => ({
          ...g,
          current: ctx.currentGrammar(g),
          versions: undefined,
        }))
        .filter((g) => g.current),
      progress: canLearn ? structuredClone(s.progress[a.id] || {}) : {},
      user: ctx.publicUser(a),
      now: now(),
      activity: canLearn ? s.activity.filter((x) => x.userId === a.id) : [],
    };
  }
  return {
    listLearning,
    getLearningProgress: listLearning,
    getReviewQueue() {
      const data = listLearning();
      return dueLearningItems(data).map((item) => ({ ...item, mastery: data.progress[item.id] }));
    },
    listGrammar: listLearning,
    listKana() {
      const { items, progress } = listLearning();
      return { items: items.filter((item) => item.kind === "kana"), progress };
    },
    async getItem(itemId) {
      const item = s.items.find((i) => i.id === itemId);
      if (!item) fail("Không tìm thấy mục học.", "unavailable");
      if (item.kind === "word") need(["Learner", "Teacher"]);
      else if (ctx.user() && !["Learner", "Teacher"].includes(ctx.user().role))
        fail("Không có quyền học.", "forbidden");
      const { default: strokeGuides } = await import("../../src/features/writing/model/kanjivg-paths.json");
      return {
        ...item,
        strokePaths: strokeGuides[item.text],
        related: s.items
          .filter(
            (i) => i.topicId && i.topicId === item.topicId && i.id !== item.id,
          )
          .slice(0, 5),
        mastery: ctx.user() ? s.progress[ctx.user().id]?.[item.id] : null,
      };
    },
    getGrammar(pointId) {
      need(["Learner", "Teacher"]);
      const point = s.grammar.find((g) => g.id === pointId);
      const current = point && ctx.currentGrammar(point);
      if (!current)
        fail(
          "Điểm ngữ pháp không còn khả dụng; mức thuộc được giữ.",
          "unavailable",
        );
      return { ...point, current, mastery: s.progress[s.userId]?.[point.id] };
    },
    recordLearning: record,
    submitWriting({ operationId, itemId, mode, mistakes, usedHint }) {
      const result = record({
        operationId, itemId,
        activity: mode === "trace" ? "trace" : "writing",
        passed: mistakes <= 2 && !usedHint,
      });
      return {
        ...result,
        message: result.message.replace(" lượt đạt mô phỏng", " lượt đạt"),
      };
    },
    submitGrammar({ pointId, versionId, answers, operationId }) {
      need(["Learner", "Teacher"]);
      const point = s.grammar.find((g) => g.id === pointId);
      const version = point && ctx.currentGrammar(point);
      if (!version || version.id !== versionId)
        fail("Phiên bản ngữ pháp đã thay đổi.", "conflict");
      if (
        answers.length !== version.exercises.length ||
        answers.some((a) => a === null || a === undefined)
      )
        fail("Hãy trả lời mọi bài tập.");
      const passed = version.exercises.every(
        (q, i) => q.correct === answers[i],
      );
      return {
        ...record({
          operationId,
          itemId: pointId,
          activity: "grammar",
          passed,
        }),
        exercises: version.exercises,
        answers,
      };
    },
    startQuiz({ kind, count, level = "N5", mode = "recognition" }) {
      need(["Learner", "Teacher"]);
      if (![5, 10, 20].includes(Number(count))) fail("Chọn 5, 10 hoặc 20 câu.");
      const audio = mode === "audio-recognition";
      const actual = kind === "reading" ? "word" : kind;
      const pool = s.items.filter(
        (i) =>
          i.kind === actual &&
          (actual === "kana" ? i.group !== "combined" : i.level === level) &&
          (!audio || Boolean(i.audio)),
      );
      if (audio && !pool.length)
        fail("Chưa có audio mẫu hợp lệ cho kiểu nghe này.", "unavailable");
      const p = s.progress[s.userId] || {},
        day = vietnamDay(now());
      pool.sort((a, b) => {
        const pa = p[a.id] || { level: 0 },
          pb = p[b.id] || { level: 0 };
        const rank = (x) =>
          x.level > 0 && x.due <= day ? 0 : x.level > 0 ? 1 : 2;
        return (
          rank(pa) - rank(pb) || pa.level - pb.level || a.id.localeCompare(b.id)
        );
      });
      if (pool.length < count || pool.length < 4)
        fail(
          "Chưa đủ câu và phương án hợp lệ. Không tự giảm số câu (OPEN-07).",
        );
      const key =
        audio
          ? "text"
          : kind === "kana"
          ? "reading"
          : kind === "reading"
            ? "reading"
            : mode === "meaning-word"
              ? "text"
              : "meaning";
      const quizQuestions = pool.slice(0, count).map((item) => {
        const correct = item[key];
        const distractors = [
          ...new Set(
            pool
              .filter((i) => i.id !== item.id && i[key] !== correct &&
                (!audio || (i.reading !== item.reading && i.table === item.table)))
              .map((i) => i[key]),
          ),
        ].slice(0, 3);
        if (distractors.length < 3) fail("Chưa đủ bốn phương án hợp lệ.");
        const options = [correct, ...distractors];
        const position = pool.indexOf(item) % 4;
        [options[0], options[position]] = [options[position], options[0]];
        return {
          id: id("quiz-question"),
          itemId: item.id,
          prompt: audio ? undefined : mode === "meaning-word" ? item.meaning : item.text,
          audio: audio ? item.audio : undefined,
          options,
          correct: position,
          explanation: `${item.text} — ${item.meaning} / ${item.reading}`,
        };
      });
      s.quiz = {
        id: id("quiz"),
        userId: s.userId,
        kind,
        questions: quizQuestions,
        answers: [],
        results: [],
        index: 0,
        status: "IN_PROGRESS",
      };
      return { id: s.quiz.id };
    },
    getQuiz() {
      need(["Learner", "Teacher"]);
      if (!s.quiz || s.quiz.userId !== s.userId)
        fail("Chưa có phiên quiz.", "unavailable");
      return structuredClone(s.quiz);
    },
    answerQuiz({ answer }) {
      const a = need(["Learner", "Teacher"]);
      const qz = s.quiz;
      if (!qz || qz.userId !== a.id || qz.status !== "IN_PROGRESS")
        fail("Phiên không khả dụng.");
      const q = qz.questions[qz.index];
      if (!Number.isInteger(answer) || !q.options[answer])
        fail("Chọn một đáp án.");
      if (qz.answers[qz.index] !== undefined) return qz.results[qz.index];
      const r = record({
        operationId: `${qz.id}-${q.id}`,
        itemId: q.itemId,
        activity: "quiz",
        passed: answer === q.correct,
      });
      qz.answers[qz.index] = answer;
      qz.results[qz.index] = r;
      return r;
    },
    nextQuiz() {
      need(["Learner", "Teacher"]);
      if (
        !s.quiz ||
        s.quiz.userId !== s.userId ||
        s.quiz.answers[s.quiz.index] === undefined
      )
        fail("Hãy trả lời trước khi tiếp tục.");
      if (s.quiz.index === s.quiz.questions.length - 1)
        s.quiz.status = "SUBMITTED";
      else s.quiz.index++;
      return { status: s.quiz.status };
    },
  };
}
