/** CSV handles quoted commas, CRLF, escaped quotes and embedded newlines. */
export function parseCsv(text) {
  const rows = [];
  let row = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (!quoted && cell.length)
        throw new Error("Dấu nháy CSV không hợp lệ.");
      else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted) throw new Error("CSV còn dấu nháy chưa đóng.");
  row.push(cell);
  if (row.some(Boolean)) rows.push(row);
  const headers =
    rows.shift()?.map((h) => h.trim().replace(/^\uFEFF/, "")) || [];
  return rows.map((row) =>
    Object.fromEntries(headers.map((h, i) => [h, row[i] || ""])),
  );
}
export function importRows(ctx, { text, format, kind }) {
  const { s, need, fail, id, now } = ctx;
  need(["Content Manager"]);
  if (!["kanji", "word"].includes(kind)) fail("Chọn kanji hoặc từ vựng.");
  let rows;
  try {
    rows = format === "json" ? JSON.parse(text) : parseCsv(text);
  } catch {
    fail("Tệp JSON/CSV không hợp lệ; chưa thay đổi dữ liệu.");
  }
  if (!Array.isArray(rows)) fail("JSON phải là một mảng bản ghi.");
  const report = { created: 0, updated: 0, skipped: 0, errors: [] };
  rows.forEach((values, index) => {
    if (
      !values ||
      typeof values !== "object" ||
      typeof values.text !== "string" ||
      !values.text.trim() ||
      typeof values.meaning !== "string" ||
      !values.meaning.trim() ||
      !["N5", "N4"].includes(values.level) ||
      !s.topics.some((t) => t.id === values.topicId && t.level === values.level)
    ) {
      report.skipped++;
      report.errors.push({
        id: `row-${index + 1}`,
        row: index + 1,
        message: "Cần text, meaning, level N5/N4 và topicId cùng cấp.",
      });
      return;
    }
    let item = s.items.find((i) => i.kind === kind && i.text === values.text);
    if (item) {
      const before = structuredClone(item);
      for (const key of ["meaning", "reading", "romaji", "sino", "topicId"])
        if (values[key] !== undefined && !item.protectedFields?.includes(key) &&
            !(key === "topicId" && item.level === "N5" && values.level === "N4"))
          item[key] = values[key];
      if (item.level === "N4" && values.level === "N5") {
        item.level = "N5";
        if (!item.protectedFields?.includes("topicId"))
          item.topicId = values.topicId;
      }
      const topic = s.topics.find((t) => t.id === item.topicId);
      if (topic?.level !== item.level) {
        Object.assign(item, before);
        report.skipped++;
        report.errors.push({
          id: `row-${index + 1}`,
          row: index + 1,
          message:
            "Cấp thấp hơn xung đột chủ đề được bảo vệ; cần xử lý thủ công.",
        });
        return;
      }
      report.updated++;
      s.history.unshift({
        id: id("history"),
        itemId: item.id,
        actorId: s.userId,
        createdAt: now(),
        before,
        after: structuredClone(item),
      });
    } else {
      item = {
        ...values,
        id: id(kind),
        kind,
        verified: false,
        source: "Nhập tệp mẫu",
        protectedFields: [],
      };
      s.items.push(item);
      report.created++;
      s.history.unshift({
        id: id("history"),
        itemId: item.id,
        actorId: s.userId,
        createdAt: now(),
        before: null,
        after: structuredClone(item),
      });
    }
  });
  return report;
}
