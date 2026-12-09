import { addDays, vietnamDay } from "../../../shared/utils/formatDate.js";
/** @typedef {{level:number,due:string|null}} Mastery */
/** Provisional frontend contract: listLearning(), recordLearning({operationId,itemId,activity,passed}); API DTOs remain unapproved. */
export function nextMastery(current, passed, day, activity) {
  if (activity === "trace") return { ...current };
  const level = current.level || 0;
  if (passed && level > 0 && current.due > day) return { ...current };
  const next = passed ? Math.min(level + 1, 5) : level === 0 ? 0 : 1;
  return {
    level: next,
    due: next ? addDays(day, [0, 1, 2, 4, 8, 16][next]) : null,
  };
}
export function masteryPercent(items, progress) {
  if (!items.length) return null;
  return Math.floor(
    (items.filter((i) => (progress[i.id]?.level || 0) >= 4).length /
      items.length) *
      100,
  );
}

export function dueLearningItems({ items, grammar, progress, now }) {
  const day = vietnamDay(now);
  return [
    ...items.filter((item) => item.group !== "combined"),
    ...grammar.map((entry) => ({ ...entry, kind: "grammar", text: entry.title })),
  ].filter(({ id }) => progress[id]?.level > 0 && progress[id].due <= day);
}
