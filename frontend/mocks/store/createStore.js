import { accounts, applications } from "../fixtures/accounts.mock.js";
import {
  kana,
  combinations,
  kanji,
  words,
  grammar,
  topics,
} from "../fixtures/learning.mock.js";
import { classes, assignments } from "../fixtures/classes.mock.js";
import { exams, questions, groups } from "../fixtures/exams.mock.js";
import { MOCK_NOW, scenarios } from "../scenarios/scenarios.js";
export function createStore(scenario = "guest") {
  const data = structuredClone({
    accounts,
    applications,
    items: [...kana, ...combinations, ...kanji, ...words],
    grammar,
    topics,
    classes,
    assignments,
    exams,
    questions,
    groups,
  });
  const store = {
    ...data,
    userId: scenarios.find((s) => s.id === scenario)?.userId || null,
    scenario,
    failure: "ready",
    now: MOCK_NOW,
    clockStart: Date.now(),
    offset: 0,
    counter: 100,
    progress: {},
    activity: [],
    attempts: [],
    quiz: null,
    submissions: [],
    operations: {},
    history: [],
    reports: [
      {
        id: "report-1",
        userId: "learner",
        targetType: "kanji",
        targetId: "kanji-1",
        description: "Xin kiểm tra cách diễn đạt nghĩa.",
        status: "OPEN",
        createdAt: "2026-12-08T08:00:00Z",
      },
      {
        id: "report-2",
        userId: "learner",
        targetType: "exam",
        targetId: "exam-n5-2",
        description: "Có câu cần hiệu đính.",
        status: "OPEN",
        createdAt: "2026-12-08T08:00:00Z",
      },
    ],
    notifications: [
      {
        id: "notification-1",
        userId: "learner",
        message: "Bạn có bài giao mới: Viết những con số đầu tiên",
        to: "/assignments/assignment-1",
        read: false,
        createdAt: "2026-12-08T08:00:00Z",
      },
    ],
    audit: [
      {
        id: "audit-1",
        actorId: "cm",
        action: "PUBLISH",
        targetId: "exam-n5-1",
        reason: "Đăng đề rút gọn",
        createdAt: "2026-12-08T08:00:00Z",
      },
    ],
    resources: [
      {
        id: "resource-1",
        title: "Tài liệu giới thiệu JLPT",
        level: "N5",
        url: "https://www.jlpt.jp/e/",
        source: "Trang thông tin JLPT; liên kết tham khảo, không nhập dữ liệu",
      },
    ],
  };
  for (const user of store.accounts.filter((a) =>
    ["Learner", "Teacher"].includes(a.role),
  ))
    store.progress[user.id] = Object.fromEntries(
      [
        ...store.items.filter((i) => i.group !== "combined").slice(0, 12),
        ...kanji.slice(0, 7),
        ...words.slice(0, 5),
        ...grammar,
      ].map((i, n) => [
        i.id,
        { level: n % 6, due: n % 3 === 0 ? "2026-12-12" : "2026-12-09" },
      ]),
    );
  for (const a of assignments)
    for (const userId of ["learner", "student-2"])
      store.submissions.push({
        id: `${a.id}-${userId}`,
        assignmentId: a.id,
        userId,
        status: a.status === "CLOSED" ? "MISSED" : "NOT_STARTED",
        comment: "",
      });
  if (scenario === "empty") {
    store.progress.learner = {};
    Object.assign(store.accounts[0], {
      xp: 0,
      streak: 0,
      bestStreak: 0,
      badges: [],
      lastPracticeDay: null,
    });
    store.notifications = [];
    store.classes.forEach(
      (c) => (c.members = c.members.filter((m) => m.userId !== "learner")),
    );
  }
  if (scenario === "hidden-assignment")
    store.exams.find((e) => e.id === "exam-n5-1").status = "HIDDEN";
  if (scenario === "removed-grammar")
    store.grammar
      .filter((g) => g.level === "N5")
      .forEach((g) => (g.versions[0].status = "HIDDEN"));
  if (scenario === "full-class") {
    store.classes[1].members = Array.from({ length: 50 }, (_, n) => ({
      userId: `mock-member-${n}`,
      status: "ACTIVE",
    }));
  }
  if (scenario === "blocked")
    ((store.classes[0].members.find((m) => m.userId === "learner").status =
      "LEFT"),
      (store.classes[0].members.find((m) => m.userId === "learner").blocked =
        true));
  if (scenario === "question-flag") store.questions[0].removed = true;
  if (scenario === "suspended") {
    store.accounts.find((a) => a.id === "teacher").teacherState = "SUSPENDED";
    store.applications[0].status = "SUSPENDED";
    store.classes
      .filter((c) => c.ownerId === "teacher")
      .forEach((c) => (c.status = "ARCHIVED"));
    store.assignments.forEach((a) => (a.status = "CLOSED"));
    store.submissions.forEach((s) => (s.status = "MISSED"));
  }
  return store;
}
