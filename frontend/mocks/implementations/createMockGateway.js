import { addDays, vietnamDay } from "../../src/shared/utils/formatDate.js";
import { createStore } from "../store/createStore.js";
import { scenarios, failureModes } from "../scenarios/scenarios.js";
import { authActions } from "./auth.js";
import { learningActions } from "./learning.js";
import { examActions } from "./exams.js";
import { classActions } from "./classes.js";
import { contentActions } from "./content.js";
import { managementActions } from "./management.js";
import { learnerDashboardSnapshot } from "../../src/features/dashboard/model/dashboardContract.js";
/** One injected implementation. Mock permissions are for review, never security. */
const sessionKey = "komorebi:remembered-demo-session";
const rememberDurationMs = 7 * 24 * 60 * 60 * 1000;

export function createMockGateway(initialScenario = "guest", { rememberStorage } = {}) {
  let s = createStore(initialScenario);
  const fixtureIds = new Set(s.accounts.map(({ id }) => id));
  function readRemembered() {
    try {
      return JSON.parse(rememberStorage?.getItem(sessionKey) || "null");
    } catch {
      return null;
    }
  }
  function clearRemembered() {
    try {
      rememberStorage?.removeItem(sessionKey);
    } catch {
      // Storage can be disabled by the browser.
    }
  }
  function canRemember(account) {
    return account?.status === "ACTIVE" && !account.forcePassword && fixtureIds.has(account.id);
  }
  if (initialScenario === "guest") {
    const saved = readRemembered();
    const account = s.accounts.find(({ id }) => id === saved?.id);
    if (saved?.expiresAt > Date.now() && canRemember(account)) s.userId = account.id;
    else if (saved) clearRemembered();
  }
  const listeners = new Set();
  let revision = 0;
  const ctx = {
    get s() {
      return s;
    },
    user: () => s.accounts.find((a) => a.id === s.userId),
    publicUser: (a) =>
      a
        ? (({ password: _p, failedAttempts: _f, ...user }) =>
            structuredClone(user))(a)
        : null,
    fail(message, code = "error") {
      throw Object.assign(new Error(message), { code });
    },
    id: (prefix) => `${prefix}-${++s.counter}`,
    now: () =>
      new Date(
        Date.parse(s.now) + (Date.now() - s.clockStart) + s.offset,
      ).toISOString(),
    log(action, targetId, reason = "") {
      s.audit.unshift({
        id: ctx.id("audit"),
        actorId: s.userId,
        action,
        targetId,
        reason,
        createdAt: ctx.now(),
      });
    },
    notify(userId, message, to) {
      s.notifications.unshift({
        id: ctx.id("notification"),
        userId,
        message,
        to,
        read: false,
        createdAt: ctx.now(),
      });
    },
    currentGrammar: (g) => g.versions.find((v) => v.status === "PUBLISHED"),
  };
  ctx.updateStreak = (a, day) => {
    if (a.lastPracticeDay !== day) {
      a.streak =
        a.lastPracticeDay === addDays(day, -1) ? (a.streak || 0) + 1 : 1;
      a.bestStreak = Math.max(a.bestStreak || 0, a.streak);
      a.lastPracticeDay = day;
    }
    a.badges ||= [];
    if (a.streak >= 7 && !a.badges.includes("7 ngày cùng tiếng Nhật"))
      a.badges.push("7 ngày cùng tiếng Nhật");
  };
  ctx.need = (roles, gate = false) => {
    const a = ctx.user();
    if (!a) ctx.fail("Vui lòng đăng nhập.", "forbidden");
    if (!["ACTIVE", "PENDING_DELETION"].includes(a.status))
      ctx.fail("Phiên không còn hợp lệ.", "forbidden");
    if (!gate && (a.status === "PENDING_DELETION" || a.forcePassword))
      ctx.fail("Hãy hoàn tất cổng tài khoản.", "forbidden");
    if (roles && !roles.includes(a.role))
      ctx.fail("Bạn không có quyền thực hiện.", "forbidden");
    return a;
  };
  const buildActions = () => ({
    ...authActions(ctx),
    ...learningActions(ctx),
    ...classActions(ctx),
    ...examActions(ctx),
    ...contentActions(ctx),
    ...managementActions(ctx),
    getLearnerDashboard() {
      return learnerDashboardSnapshot(actions.listLearning(), actions.listClasses(false), gateway.session());
    },
  });
  let actions = buildActions();
  const gateway = {
    rememberSession(keep) {
      const account = ctx.user();
      if (!keep || !canRemember(account)) {
        clearRemembered();
        return;
      }
      try {
        rememberStorage?.setItem(sessionKey, JSON.stringify({
          id: account.id, expiresAt: Date.now() + rememberDurationMs,
        }));
      } catch {
        // The current session still works without storage.
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => revision,
    session: () => {
      const a = ctx.publicUser(ctx.user());
      if (
        a?.lastPracticeDay &&
        a.lastPracticeDay < addDays(vietnamDay(ctx.now()), -1)
      )
        a.streak = 0;
      return a;
    },
    getDevState: () => ({
      scenario: s.scenario,
      failure: s.failure,
      now: ctx.now(),
      scenarios,
      failureModes,
      otp: s.otp?.code,
    }),
    setScenario(value) {
      clearRemembered();
      s = createStore(value);
      actions = buildActions();
      emit();
    },
    setFailure(value) {
      s.failure = value;
      emit();
    },
    advanceTime(ms) {
      s.offset += ms;
      ctx.reconcileAttempts?.();
      emit();
    },
    reset() {
      clearRemembered();
      s = createStore(s.scenario);
      actions = buildActions();
      emit();
    },
  };
  function emit() {
    const remembered = readRemembered();
    if (remembered && (remembered.id !== s.userId || !canRemember(ctx.user()))) clearRemembered();
    revision++;
    listeners.forEach((l) => l());
  }
  ctx.onChange = emit;
  const reads = new Set([
    "listLearning",
    "listKana",
    "getLearningProgress",
    "getLearnerDashboard",
    "getReviewQueue",
    "listGrammar",
    "getItem",
    "getGrammar",
    "getQuiz",
    "listClasses",
    "getClass",
    "previewClass",
    "getAssignment",
    "assignmentOptions",
    "getGradebook",
    "listExams",
    "getExam",
    "getAttempt",
    "examHistory",
    "contentData",
    "notifications",
    "reports",
    "teacherDirectory",
    "teacherApplication",
    "adminData",
    "moderationData",
    "listResources",
    "pronunciationData",
    "previewPronunciation",
    "teacherSummary",
  ]);
  for (const name of Object.keys(actions))
    gateway[name] = async (...args) => {
      await new Promise((resolve) => setTimeout(resolve, 80));
      if (s.failure === "loading")
        await new Promise((resolve) => setTimeout(resolve, 1200));
      if (["error", "forbidden", "unavailable", "conflict"].includes(s.failure))
        ctx.fail(
          {
            error: "Lỗi mô phỏng. Thử lại sau khi chọn trạng thái sẵn sàng.",
            forbidden: "Không có quyền truy cập mẫu.",
            unavailable: "Đối tượng mẫu không khả dụng.",
            conflict: "Trạng thái mẫu đã thay đổi.",
          }[s.failure],
          s.failure,
        );
      const result = await actions[name](...args);
      if (!reads.has(name)) emit();
      return structuredClone(result);
    };
  return gateway;
}
