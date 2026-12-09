import { describe, it, expect } from "vitest";
import { createMockGateway } from "../mocks/implementations/createMockGateway.js";
import {
  nextMastery,
  masteryPercent,
} from "../src/features/learning/model/learningContract.js";
import {
  isPassed,
  scoreExam,
} from "../src/features/exams/model/examContract.js";
import { parseCsv } from "../mocks/implementations/importRows.js";
import { vietnamDay } from "../src/shared/utils/formatDate.js";

describe("BF-01 accounts and gates", () => {
  it("remembers only the demo account ID and clears it on logout", async () => {
    const values = new Map();
    const rememberStorage = {
      getItem: (key) => values.get(key),
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    };
    const g = createMockGateway("guest", { rememberStorage });
    await g.login("learner@komorebi.test", "Komorebi123");
    g.rememberSession(true);
    const [saved] = values.values();
    expect(JSON.parse(saved)).toEqual({ id: "learner", expiresAt: expect.any(Number) });
    const restored = createMockGateway("guest", { rememberStorage });
    expect(restored.session()?.role).toBe("Learner");
    await restored.logout();
    expect(values.size).toBe(0);
  });
  it("BR-01/02/06 creates only Learner; rejects duplicate case and weak passwords", async () => {
    const g = createMockGateway();
    await expect(
      g.register({
        name: "An",
        email: "LEARNER@komorebi.test",
        password: "Komorebi123",
      }),
    ).rejects.toThrow("đã được");
    await expect(
      g.register({ name: "An", email: "a@test.vn", password: "abcdefgh" }),
    ).rejects.toThrow("mật khẩu");
    await g.register({
      name: "An",
      email: "newperson@test.vn",
      password: "Study123",
    });
    expect(g.session()).toBeNull();
    await g.login("newperson@test.vn", "Study123");
    expect(g.session().role).toBe("Learner");
    expect(g.session().verified).toBe(false);
  });
  it("BR-04/05 five failures lock password and Google with generic errors", async () => {
    const g = createMockGateway();
    for (let n = 0; n < 5; n++)
      await expect(g.login("learner@komorebi.test", "wrong")).rejects.toThrow(
        "Email hoặc mật khẩu",
      );
    await expect(g.googleLogin("learner@komorebi.test")).rejects.toThrow(
      "khóa",
    );
    g.advanceTime(16 * 60000);
    await g.login("learner@komorebi.test", "Komorebi123");
    expect(g.session().role).toBe("Learner");
  });
  it("BR-08 Google removes old unverified password and rejects staff", async () => {
    const g = createMockGateway();
    await g.googleLogin("learner@komorebi.test");
    expect(g.session().verified).toBe(true);
    await g.logout();
    await expect(
      g.login("learner@komorebi.test", "Komorebi123"),
    ).rejects.toThrow();
    await expect(g.googleLogin("admin@komorebi.test")).rejects.toThrow(
      "nhân sự",
    );
  });
  it("BR-07 OTP preserves leading zero, expires/reissues and cancels after sixth wrong attempt", async () => {
    const g = createMockGateway();
    await g.requestOtp("learner@komorebi.test");
    expect(g.getDevState().otp).toBe("012345");
    for (let n = 0; n < 6; n++)
      await expect(
        g.resetPassword({ code: "111111", password: "Newpass123" }),
      ).rejects.toThrow();
    await expect(
      g.resetPassword({ code: "012345", password: "Newpass123" }),
    ).rejects.toThrow("hủy");
    await g.requestOtp("learner@komorebi.test");
    const old = g.getDevState().otp;
    await g.requestOtp("learner@komorebi.test");
    await expect(
      g.resetPassword({ code: old, password: "Newpass123" }),
    ).rejects.toThrow();
    const code = g.getDevState().otp;
    await g.resetPassword({ code, password: "Newpass123" });
    await g.login("learner@komorebi.test", "Newpass123");
    expect(g.session().verified).toBe(true);
    await g.requestOtp("learner@komorebi.test");
    g.advanceTime(11 * 60000);
    await expect(
      g.resetPassword({ code: g.getDevState().otp, password: "Newpass123" }),
    ).rejects.toThrow("hết hạn");
  });
  it("BR-02 force-password allows password change but blocks business; no API mock leak", async () => {
    const g = createMockGateway("force-password");
    await expect(g.contentData()).rejects.toThrow("cổng");
    await g.changePassword({ current: "Komorebi123", password: "Changed123" });
    expect(g.session().forcePassword).toBe(false);
    expect((await g.contentData()).exams.length).toBeGreaterThan(0);
    expect(g.session()).not.toHaveProperty("password");
  });
  it("BR-03/09/10 deletion gate and last Admin/active Teacher protections", async () => {
    const g = createMockGateway("pending-deletion");
    await expect(g.listLearning()).resolves.toBeDefined();
    await expect(g.saveSettings({ goal: 5, level: "N5" })).rejects.toThrow(
      "cổng",
    );
    await g.cancelDeletion();
    expect(g.session().status).toBe("ACTIVE");
    g.setScenario("admin");
    await expect(g.requestDeletion()).rejects.toThrow("Admin");
    g.setScenario("teacher");
    await expect(g.requestDeletion()).rejects.toThrow("lưu trữ");
    g.setScenario("learner");
    await g.requestDeletion();
    expect(g.session()).toBeNull();
    await g.login("learner@komorebi.test", "Komorebi123");
    expect(g.session().status).toBe("PENDING_DELETION");
    g.advanceTime(31 * 86400000);
    await g.logout();
    await expect(
      g.login("learner@komorebi.test", "Komorebi123"),
    ).rejects.toThrow();
  });
  it("BR-09 staff accounts do not convert existing Learners; cannot deactivate self or revive DELETED", async () => {
    const g = createMockGateway("admin");
    await expect(
      g.createStaff({
        name: "CM",
        email: "learner@komorebi.test",
        password: "Start123",
        role: "Content Manager",
      }),
    ).rejects.toThrow("đã được");
    await expect(
      g.changeAccount({ accountId: "admin", action: "deactivate" }),
    ).rejects.toThrow("tự");
    await expect(
      g.changeAccount({ accountId: "deleted", action: "activate" }),
    ).rejects.toThrow("INACTIVE");
    await g.changeAccount({ accountId: "inactive", action: "activate" });
    const data = await g.adminData();
    expect(data.accounts.find((a) => a.id === "inactive").status).toBe(
      "ACTIVE",
    );
    expect(data.audit.some((a) => a.action === "ACTIVATE")).toBe(true);
  });
});

describe("BF-02 learning and time", () => {
  it("BR-12/13/14/35 trace, early pass, new failures and due pass follow Leitner", () => {
    expect(
      nextMastery({ level: 4, due: "2026-12-20" }, true, "2026-12-09", "trace"),
    ).toEqual({ level: 4, due: "2026-12-20" });
    expect(
      nextMastery(
        { level: 4, due: "2026-12-20" },
        true,
        "2026-12-09",
        "writing",
      ).level,
    ).toBe(4);
    expect(
      nextMastery({ level: 0, due: null }, false, "2026-12-09", "quiz").level,
    ).toBe(0);
    expect(
      nextMastery({ level: 4, due: "2026-12-20" }, false, "2026-12-09", "quiz"),
    ).toEqual({ level: 1, due: "2026-12-10" });
    expect(
      nextMastery(
        { level: 3, due: "2026-12-09" },
        true,
        "2026-12-09",
        "writing",
      ),
    ).toEqual({ level: 4, due: "2026-12-17" });
  });
  it("BR-11 Guest cannot mutate progress or obtain word details", async () => {
    const g = createMockGateway();
    await expect(
      g.recordLearning({
        operationId: "x",
        itemId: "kanji-1",
        passed: true,
        activity: "writing",
      }),
    ).rejects.toThrow();
    await expect(g.getItem("word-1")).rejects.toThrow();
    expect((await g.listLearning()).progress).toEqual({});
  });
  it("BR-16/17 deduplicates, caps daily XP, counts streak once and resets after a gap", async () => {
    const g = createMockGateway("learner");
    const initial = g.session().xp;
    const input = {
      operationId: "once",
      itemId: "kanji-1",
      passed: true,
      activity: "writing",
    };
    await g.recordLearning(input);
    await g.recordLearning(input);
    for (let n = 0; n < 4; n++)
      await g.recordLearning({ ...input, operationId: `next-${n}` });
    expect(g.session().xp - initial).toBe(30);
    expect(g.session().streak).toBe(5);
    g.advanceTime(2 * 86400000);
    await g.recordLearning({ ...input, operationId: "after-gap" });
    expect(g.session().streak).toBe(1);
    expect(g.session().bestStreak).toBe(7);
  });
  it("BR-18 floor percentage and zero denominator do not grant completion", () => {
    expect(
      masteryPercent([{ id: "a" }, { id: "b" }, { id: "c" }], {
        a: { level: 4 },
        b: { level: 2 },
      }),
    ).toBe(33);
    expect(masteryPercent([], {})).toBeNull();
    expect(vietnamDay("2026-12-09T17:00:00Z")).toBe("2026-12-10");
    expect(vietnamDay("2026-12-09T16:59:59Z")).toBe("2026-12-09");
  });
  it("BR-15 quiz validates 5/10/20 and reading updates only word", async () => {
    const g = createMockGateway("learner");
    await expect(g.startQuiz({ kind: "kanji", count: 4 })).rejects.toThrow();
    await expect(
      g.startQuiz({ kind: "kanji", count: 5, level: "N4" }),
    ).rejects.toThrow("đủ");
    const before = (await g.listLearning()).progress;
    await g.startQuiz({ kind: "reading", count: 5, level: "N5" });
    const quiz = await g.getQuiz();
    expect(quiz.questions[0].options).toHaveLength(4);
    await g.answerQuiz({ answer: quiz.questions[0].correct });
    const after = (await g.listLearning()).progress;
    for (const key of Object.keys(before).filter((k) => k.startsWith("kanji")))
      expect(after[key]).toEqual(before[key]);
  });
  it("BR-27/35 grammar requires every exercise correct; hidden point cannot be studied", async () => {
    const g = createMockGateway("learner");
    const point = await g.getGrammar("grammar-1");
    const result = await g.submitGrammar({
      pointId: point.id,
      versionId: point.current.id,
      answers: [0, 0],
      operationId: "g-wrong",
    });
    expect(result.passed).toBe(false);
    const pass = await g.submitGrammar({
      pointId: point.id,
      versionId: point.current.id,
      answers: point.current.exercises.map((q) => q.correct),
      operationId: "g-pass",
    });
    expect(pass.passed).toBe(true);
    g.setScenario("removed-grammar");
    await expect(g.getGrammar("grammar-1")).rejects.toThrow("khả dụng");
    expect(
      (await g.listLearning()).grammar.some((g) => g.id === "grammar-1"),
    ).toBe(false);
  });
});

describe("BF-04 exam transitions and visibility", () => {
  it("BR-25 groups first two sections into /120 with floors and N5/N4 thresholds", () => {
    const qs = [
      { id: "a", correct: 0 },
      { id: "b", correct: 0 },
      { id: "c", correct: 0 },
    ];
    const result = scoreExam(
      [{ questionIds: ["a"] }, { questionIds: ["b"] }, { questionIds: ["c"] }],
      qs,
      { a: 0, b: 0, c: 0 },
    );
    expect(result).toMatchObject({ first: 120, listening: 60, total: 180 });
    expect(isPassed({ total: 100, first: 90, listening: 10 }, "N5")).toBe(
      false,
    );
    expect(isPassed({ total: 85, first: 60, listening: 25 }, "N5")).toBe(true);
    expect(isPassed({ total: 85, first: 60, listening: 25 }, "N4")).toBe(false);
  });
  it("BR-26 one active attempt per mode, no mock answers early, locked sections and timer across reads", async () => {
    const g = createMockGateway("learner");
    const t = await g.startExam({ examId: "exam-n5-1", mode: "mock" });
    expect((await g.startExam({ examId: "exam-n5-1", mode: "mock" })).id).toBe(
      t.id,
    );
    const a = await g.getAttempt(t.id);
    expect(a.questions[0]).not.toHaveProperty("correct");
    expect(a.questions[0]).not.toHaveProperty("explanation");
    await g.saveExamAnswer({
      attemptId: t.id,
      questionId: "q-N5-1",
      answer: 0,
    });
    await g.submitSection(t.id);
    await expect(
      g.saveExamAnswer({ attemptId: t.id, questionId: "q-N5-1", answer: 1 }),
    ).rejects.toThrow("khóa");
    g.advanceTime(11 * 60000);
    const result = await g.getAttempt(t.id);
    expect(result.status).toBe("SUBMITTED");
    expect(result.questions[0]).toHaveProperty("correct");
  });
  it("BR-26 practice reveals after answer only; abandonment earns no score/XP", async () => {
    const g = createMockGateway("learner");
    const t = await g.startExam({ examId: "exam-n5-1", mode: "practice" });
    expect((await g.getAttempt(t.id)).deadline).toBeNull();
    await g.saveExamAnswer({
      attemptId: t.id,
      questionId: "q-N5-1",
      answer: 0,
    });
    expect((await g.getAttempt(t.id)).questions[0].explanation).toBeTruthy();
    const xp = g.session().xp;
    await g.abandonExam(t.id);
    const a = await g.getAttempt(t.id);
    expect(a.result).toBeUndefined();
    expect(g.session().xp).toBe(xp);
  });
  it("BR-24 hidden exam only starts with eligible OPEN assignment context", async () => {
    const g = createMockGateway("hidden-assignment");
    await expect(
      g.startExam({ examId: "exam-n5-1", mode: "mock" }),
    ).rejects.toThrow("kho");
    await expect(
      g.startExam({
        examId: "exam-n5-1",
        mode: "mock",
        assignmentId: "assignment-2",
      }),
    ).resolves.toHaveProperty("id");
    await expect(
      g.startExam({
        examId: "exam-hidden",
        mode: "mock",
        assignmentId: "assignment-2",
      }),
    ).rejects.toThrow("Ngữ cảnh");
  });
});

describe("BF-03 content import and reporting", () => {
  it("BR-19/20 CSV parser preserves quotes and imports valid rows while protecting edited fields", async () => {
    expect(
      parseCsv('text,meaning\r\n"山","núi, cao"\r\n"川","a ""quote"""')[1]
        .meaning,
    ).toBe('a "quote"');
    expect(() => parseCsv('a,b\n"unterminated')).toThrow();
    const g = createMockGateway("content");
    await g.saveDictionary({
      itemId: "kanji-1",
      values: { meaning: "Một — đã hiệu đính", topicId: "topic-numbers" },
      confirm: true,
    });
    const report = await g.importData({
      format: "json",
      kind: "kanji",
      text: JSON.stringify([
        {
          text: "一",
          meaning: "Bị ghi đè",
          reading: "いち",
          level: "N5",
          topicId: "topic-numbers",
        },
        { text: "", meaning: "Lỗi", level: "N5", topicId: "topic-numbers" },
      ]),
    });
    expect(report.updated).toBe(1);
    expect(report.skipped).toBe(1);
    expect(
      (await g.contentData()).items.find((i) => i.id === "kanji-1").meaning,
    ).toBe("Một — đã hiệu đính");
  });
  it("BR-21 duplicate OPEN report blocked, reports routed by role and unresolved cannot fake resolve", async () => {
    const g = createMockGateway("learner");
    await expect(
      g.sendReport({
        targetType: "kanji",
        targetId: "kanji-1",
        description: "Trùng",
      }),
    ).rejects.toThrow("OPEN");
    await g.logout();
    await g.login("content@komorebi.test", "Komorebi123");
    const reports = await g.reports();
    expect(
      reports.every((r) =>
        ["kanji", "word", "feedback"].includes(r.targetType),
      ),
    ).toBe(true);
    await expect(
      g.resolveReport({
        reportId: "report-1",
        status: "RESOLVED",
        note: "Chưa sửa",
      }),
    ).rejects.toThrow("chưa được");
    await g.saveDictionary({
      itemId: "kanji-1",
      values: { meaning: "Một", topicId: "topic-numbers" },
    });
    await g.resolveReport({
      reportId: "report-1",
      status: "RESOLVED",
      note: "Đã sửa nghĩa",
    });
    await g.logout();
    await g.login("learner@komorebi.test", "Komorebi123");
    expect(
      (await g.notifications()).some((n) => n.message.includes("Đã sửa nghĩa")),
    ).toBe(true);
  });
  it("BR-22/23 immutable questions, whole groups, full exam decision and draft delete restrictions", async () => {
    const g = createMockGateway("content");
    const d = await g.contentData();
    const q = d.questions[0];
    await expect(
      g.saveQuestion({ questionId: q.id, values: q }),
    ).rejects.toThrow("khóa");
    const full = { ...d.exams[0], title: "Full", type: "full" };
    const draft = await g.saveExam({ values: full });
    await expect(g.publishExam(draft.id)).rejects.toThrow("OPEN-03");
    await expect(
      g.transitionContent({
        kind: "exam",
        contentId: "exam-n5-1",
        action: "delete",
      }),
    ).rejects.toThrow("nháp");
    await g.transitionContent({
      kind: "exam",
      contentId: draft.id,
      action: "delete",
    });
    expect((await g.contentData()).exams.some((e) => e.id === draft.id)).toBe(
      false,
    );
  });
  it("BR-24 flagging a question does not hide containing exam; clone rejects it", async () => {
    const g = createMockGateway("admin");
    await g.moderate({
      kind: "question",
      contentId: "q-N5-1",
      action: "flag",
      reason: "Cần sửa",
    });
    const d = await g.moderationData();
    expect(d.exams.find((e) => e.id === "exam-n5-1").status).toBe("PUBLISHED");
    await g.logout();
    await g.login("content@komorebi.test", "Komorebi123");
    await expect(
      g.cloneContent({ kind: "exam", contentId: "exam-n5-1" }),
    ).rejects.toThrow("bị gỡ");
  });
  it("BR-27 new grammar publication archives HIDDEN old version and preserves mastery", async () => {
    const g = createMockGateway("learner");
    const before = (await g.listLearning()).progress["grammar-1"];
    await g.logout();
    await g.login("admin@komorebi.test", "Komorebi123");
    await g.moderate({
      kind: "grammar",
      contentId: "gv-1",
      action: "hide",
      reason: "Hiệu đính",
    });
    await g.logout();
    await g.login("content@komorebi.test", "Komorebi123");
    const version = await g.newGrammarVersion("grammar-1");
    expect((await g.newGrammarVersion("grammar-1")).versionId).toBe(
      version.versionId,
    );
    await g.publishGrammar({
      pointId: "grammar-1",
      versionId: version.versionId,
    });
    const point = (await g.contentData()).grammar.find(
      (g) => g.id === "grammar-1",
    );
    expect(point.versions[0].status).toBe("ARCHIVED");
    await g.logout();
    await g.login("learner@komorebi.test", "Komorebi123");
    expect((await g.listLearning()).progress["grammar-1"]).toEqual(before);
  });
});

describe("BF-05 classes, permissions and cross-role handoff", () => {
  it("BR-28/29 approval keeps Admin session, suspended Teacher can learn, restore does not reopen classes", async () => {
    const g = createMockGateway("admin");
    await g.changeTeacher({
      applicationId: "application-pending",
      action: "approve",
    });
    expect(g.session().role).toBe("Admin");
    await g.changeTeacher({
      applicationId: "application-teacher",
      action: "suspend",
      reason: "Tạm kiểm tra",
    });
    expect((await g.teacherDirectory()).some((t) => t.id === "teacher")).toBe(
      false,
    );
    await g.logout();
    await g.login("teacher@komorebi.test", "Komorebi123");
    await expect(g.listClasses(true)).rejects.toThrow("tạm ngưng");
    await expect(g.getItem("word-1")).resolves.toHaveProperty("text");
    await g.logout();
    await g.login("admin@komorebi.test", "Komorebi123");
    await g.changeTeacher({
      applicationId: "application-teacher",
      action: "restore",
    });
    await g.logout();
    await g.login("teacher@komorebi.test", "Komorebi123");
    expect(
      (await g.listClasses(true)).every((c) => c.status === "ARCHIVED"),
    ).toBe(true);
  });
  it("BR-30/33 consent, capacity, owner, blocked membership and unblock without autojoin", async () => {
    const g = createMockGateway("learner");
    await expect(
      g.joinClass({ code: "KANA26", consent: false }),
    ).rejects.toThrow("đồng ý");
    expect((await g.listClasses()).some((c) => c.id === "class-2")).toBe(false);
    await g.joinClass({ code: "KANA26", consent: true });
    expect((await g.listClasses()).some((c) => c.id === "class-2")).toBe(true);
    g.setScenario("full-class");
    await expect(g.previewClass("KANA26")).rejects.toThrow("50");
    g.setScenario("blocked");
    await expect(g.getClass("class-1")).rejects.toThrow("thành viên");
    await expect(g.previewClass("KOMO26")).rejects.toThrow("chặn");
    await g.logout();
    await g.login("teacher@komorebi.test", "Komorebi123");
    await expect(g.previewClass("KOMO26")).rejects.toThrow("chính mình");
    await g.changeClass({
      classId: "class-1",
      action: "unblock",
      userId: "learner",
    });
    await g.logout();
    await g.login("learner@komorebi.test", "Komorebi123");
    expect((await g.listClasses()).some((c) => c.id === "class-1")).toBe(false);
  });
  it("BR-31 archive closes OPEN assignments, MISSED stays, restore does not reopen, only owned gradebook", async () => {
    const g = createMockGateway("teacher");
    await expect(g.getGradebook("class-other")).rejects.toThrow("lớp");
    await g.changeClass({ classId: "class-1", action: "archive" });
    await g.changeClass({ classId: "class-1", action: "restore" });
    expect(
      (await g.getClass("class-1", true)).assignments.every(
        (a) => a.status === "CLOSED",
      ),
    ).toBe(true);
    expect(
      (await g.getGradebook("class-1")).every((r) => r.status === "MISSED"),
    ).toBe(true);
    await expect(
      g.saveDeadline({
        assignmentId: "assignment-1",
        deadline: "2026-12-20T08:00:00Z",
      }),
    ).rejects.toThrow("OPEN");
  });
  it("BR-31 character criteria require post-assignment non-trace passing results; late stays a flag", async () => {
    const g = createMockGateway("learner");
    await g.recordLearning({
      operationId: "trace-a",
      itemId: "kanji-1",
      activity: "trace",
      passed: true,
    });
    expect((await g.getAssignment("assignment-1")).submission.status).not.toBe(
      "SUBMITTED",
    );
    for (const itemId of ["kanji-1", "kanji-2", "kanji-3"])
      await g.recordLearning({
        operationId: `pass-${itemId}`,
        itemId,
        activity: "writing",
        passed: true,
      });
    expect((await g.getAssignment("assignment-1")).submission.status).toBe(
      "SUBMITTED",
    );
  });
  it("BR-31 closed submissions do not count; all removed grammar does not auto-complete", async () => {
    const g = createMockGateway("learner");
    await g.logout();
    await g.login("teacher@komorebi.test", "Komorebi123");
    await g.closeAssignment("assignment-1");
    await g.logout();
    await g.login("learner@komorebi.test", "Komorebi123");
    for (const itemId of ["kanji-1", "kanji-2", "kanji-3"])
      await g.recordLearning({
        operationId: itemId,
        itemId,
        activity: "writing",
        passed: true,
      });
    expect((await g.getAssignment("assignment-1")).submission.status).toBe(
      "MISSED",
    );
    g.setScenario("removed-grammar");
    const a = await g.getAssignment("assignment-3");
    expect(a.effectiveCriteria).toHaveLength(0);
    expect(a.submission.status).not.toBe("SUBMITTED");
  });
  it("BR-32 generated exam remains private and deficient section creates no assignment", async () => {
    const g = createMockGateway("teacher");
    const created = await g.createAssignment({
      classId: "class-1",
      title: "Đề riêng",
      type: "generated",
      deadline: "2026-12-20T08:00:00Z",
      level: "N5",
      counts: [5, 5, 5],
    });
    const assignment = await g.getAssignment(created.id, true);
    expect(assignment.exam.generated).toBe(true);
    await expect(
      g.cloneContent({ kind: "exam", contentId: assignment.examId }),
    ).rejects.toThrow();
    const before = (await g.getClass("class-1", true)).assignments.length;
    await expect(
      g.createAssignment({
        classId: "class-1",
        title: "Thiếu câu",
        type: "generated",
        deadline: "2026-12-20T08:00:00Z",
        level: "N5",
        counts: [100, 5, 5],
      }),
    ).rejects.toThrow("Phần 1");
    expect((await g.getClass("class-1", true)).assignments.length).toBe(before);
  });
});
