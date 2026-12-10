import { dueLearningItems, masteryPercent } from "../../learning/index.js";
import { vietnamDay } from "../../../shared/utils/formatDate.js";

/**
 * @typedef {{items?:Array,progress?:Object,accounts?:Array,applications?:Array}} DashboardSnapshot
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: getLearnerDashboard(), listClasses(teaching), contentData(), adminData(), reports(), moderationData().
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * Implementation is injected at app/providers.jsx; actual mock code lives in mocks/implementations.
 */
export function learnerDashboardSnapshot(data, classes, user) {
  const { level, goal } = user.settings;
  const items = data.items.filter((item) =>
    item.level === level && ["kanji", "word"].includes(item.kind));
  const mastery = (item) => data.progress[item.id]?.level || 0;
  const mastered = items.filter((item) => mastery(item) >= 4).length;
  const started = items.filter((item) => mastery(item) > 0).length;
  const today = vietnamDay(data.now);
  const achieved = new Set(data.activity.filter((entry) =>
    entry.day === today && entry.passed && entry.itemId).map((entry) => entry.itemId)).size;
  const topic = data.topics.filter((entry) => entry.level === level)
    .toSorted((a, b) => a.order - b.order)
    .find((entry) => {
      const progress = masteryPercent(items.filter((item) => item.topicId === entry.id), data.progress);
      return progress !== null && progress < 100;
    });
  const upcoming = classes.flatMap((entry) => entry.nextAssignment
    ? [{ ...entry.nextAssignment, className: entry.name }] : [])
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  return {
    level, goal, achieved, due: dueLearningItems(data).length,
    percent: masteryPercent(items, data.progress), masteryCounts: [mastered, started - mastered, items.length - started],
    topic, upcoming, classCount: classes.length, streak: user.streak || 0,
    bestStreak: user.bestStreak || 0, xp: user.xp || 0,
  };
}
