import { scoreExam } from "../../src/features/exams/model/examContract.js";
import { vietnamDay } from "../../src/shared/utils/formatDate.js";
export function examActions(ctx) {
  const { s, need, fail, id, now } = ctx;
  function mine(attemptId) {
    const a = need(["Learner", "Teacher"]);
    const t = s.attempts.find((t) => t.id === attemptId && t.userId === a.id);
    if (!t) fail("Không truy cập được lượt làm này.", "forbidden");
    return t;
  }
  function finish(t, at) {
    t.status = "SUBMITTED";
    t.submittedAt = at;
    t.result = scoreExam(t.sections, t.questions, t.answers);
    const a = s.accounts.find((a) => a.id === t.userId),
      day = vietnamDay(at);
    const previous = s.activity.some(
      (r) => r.userId === a.id && r.examId === t.examId && r.day === day,
    );
    const xp = previous ? 0 : 50;
    a.xp = (a.xp || 0) + xp;
    ctx.updateStreak(a, day);
    s.activity.push({
      id: `exam-${t.id}`,
      userId: a.id,
      examId: t.examId,
      day,
      xp,
      activity: "exam",
      createdAt: at,
    });
    ctx.updateAssignments?.();
  }
  function next(t, at) {
    if (t.section === 2) finish(t, at);
    else {
      t.section++;
      t.deadline = new Date(
        Date.parse(at) + t.sections[t.section].minutes * 60000,
      ).toISOString();
    }
  }
  function reconcile() {
    let changed = false;
    for (const t of s.attempts.filter(
      (t) => t.status === "IN_PROGRESS" && t.mode === "mock",
    ))
      while (t.status === "IN_PROGRESS" && t.deadline <= now()) {
        next(t, t.deadline);
        changed = true;
      }
    if (changed) ctx.onChange?.();
  }
  function view(t) {
    return {
      ...t,
      questions: t.questions.map((q) => {
        if (
          t.status === "SUBMITTED" ||
          (t.mode === "practice" && t.answers[q.id] !== undefined)
        )
          return q;
        const { correct: _c, explanation: _e, ...safe } = q;
        return safe;
      }),
    };
  }
  ctx.reconcileAttempts = reconcile;
  return {
    listExams() {
      need(["Learner", "Teacher"]);
      return s.failure === "empty"
        ? []
        : s.exams
            .filter((e) => e.status === "PUBLISHED" && !e.generated)
            .map((e) => ({
              ...e,
              questionCount: e.sections.reduce(
                (n, s) => n + s.questionIds.length,
                0,
              ),
            }));
    },
    getExam(examId) {
      const a = need(["Learner", "Teacher"]);
      const exam = s.exams.find((e) => e.id === examId && !e.generated);
      if (!exam) fail("Đề không còn khả dụng.", "unavailable");
      return {
        ...exam,
        attempts: s.attempts
          .filter((t) => t.userId === a.id && t.examId === examId)
          .map((t) => ({ id: t.id, mode: t.mode, status: t.status })),
      };
    },
    startExam({ examId, mode, assignmentId }) {
      const a = need(["Learner", "Teacher"]);
      reconcile();
      if (!["practice", "mock"].includes(mode)) fail("Chế độ không hợp lệ.");
      const exam = s.exams.find((e) => e.id === examId);
      if (!exam) fail("Đề không tồn tại.", "unavailable");
      let assignment;
      if (assignmentId) {
        assignment = s.assignments.find(
          (x) => x.id === assignmentId && x.examId === examId,
        );
        if (!assignment) fail("Ngữ cảnh bài giao không hợp lệ.", "forbidden");
        ctx.memberClass(assignment.classId);
        if (assignment.status !== "OPEN" || mode !== "mock")
          fail("Bài giao phải OPEN và làm ở Thi thử.");
      }
      const existing = s.attempts.find(
        (t) =>
          t.userId === a.id &&
          t.examId === examId &&
          t.mode === mode &&
          t.status === "IN_PROGRESS",
      );
      if (existing) return { id: existing.id };
      if (
        exam.status !== "PUBLISHED" &&
        !(exam.status === "HIDDEN" && assignment)
      )
        fail("Không mở lượt mới từ kho cho đề đã gỡ/lưu trữ.", "unavailable");
      if (exam.generated && !assignment)
        fail("Đề chỉ dùng trong bài giao.", "forbidden");
      const t = {
        id: id("attempt"),
        userId: a.id,
        examId,
        mode,
        assignmentId,
        status: "IN_PROGRESS",
        section: 0,
        startedAt: now(),
        deadline:
          mode === "mock"
            ? new Date(
                Date.parse(now()) + exam.sections[0].minutes * 60000,
              ).toISOString()
            : null,
        sections: structuredClone(exam.sections),
        questions: structuredClone(
          s.questions
            .filter((q) =>
              exam.sections.some((section) =>
                section.questionIds.includes(q.id),
              ),
            )
            .map((q) => ({
              ...q,
              sharedContent: s.groups.find((g) => g.id === q.groupId)?.passage,
            })),
        ),
        answers: {},
        title: exam.title,
        level: exam.level,
        type: exam.type,
      };
      s.attempts.push(t);
      return { id: t.id };
    },
    getAttempt(attemptId) {
      const t = mine(attemptId);
      reconcile();
      return view(t);
    },
    saveExamAnswer({ attemptId, questionId, answer }) {
      const t = mine(attemptId);
      reconcile();
      if (t.status !== "IN_PROGRESS") fail("Lượt đã kết thúc.", "conflict");
      const q = t.questions.find((q) => q.id === questionId);
      if (!q || !Number.isInteger(answer) || answer < 0 || answer > 3)
        fail("Đáp án không hợp lệ.");
      if (t.mode === "mock" && q.section !== t.section)
        fail("Phần đã khóa hoặc chưa mở.", "conflict");
      t.answers[questionId] = answer;
      return { saved: true };
    },
    submitSection(attemptId, expectedSection) {
      const t = mine(attemptId);
      const section = t.section;
      reconcile();
      if (expectedSection !== undefined && expectedSection !== t.section)
        fail("Phần đã chuyển; hãy đồng bộ trạng thái trước khi nộp tiếp.", "conflict");
      if (t.status !== "IN_PROGRESS" || section !== t.section)
        return { status: t.status };
      if (t.mode === "practice") finish(t, now());
      else next(t, now());
      return { status: t.status };
    },
    abandonExam(attemptId) {
      const t = mine(attemptId);
      reconcile();
      if (t.status !== "IN_PROGRESS") fail("Lượt đã kết thúc.", "conflict");
      t.status = "ABANDONED";
      return { examId: t.examId, assignmentId: t.assignmentId };
    },
    examHistory() {
      need(["Learner", "Teacher"]);
      reconcile();
      return s.failure === "empty"
        ? []
        : s.attempts
            .filter((t) => t.userId === s.userId)
            .map((t) => ({
              id: t.id,
              title: t.title,
              examId: t.examId,
              mode: t.mode,
              status: t.status,
              result: t.result,
              startedAt: t.startedAt,
            }));
    },
  };
}
