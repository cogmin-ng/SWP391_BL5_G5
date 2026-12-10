import { describe, expect, it, vi } from "vitest";
import { createApiGateway } from "../src/app/createApiGateway.js";

const baseUrl = "http://localhost:8080/api/v1";
const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: vi.fn().mockResolvedValue(body),
});

function setup(body = {}, status = 200) {
  const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(body, status));
  const gateway = createApiGateway({
    baseUrl,
    fetchImpl,
    authProvider: { getAccessToken: () => "access-token" },
  });
  const call = (i = 0) => {
    const [url, options] = fetchImpl.mock.calls[i];
    return {
      path: url.pathname.replace("/api/v1", ""),
      query: Object.fromEntries(url.searchParams),
      method: options.method,
      body: options.body && JSON.parse(options.body),
    };
  };
  return { gateway, fetchImpl, call };
}

describe("BF-03 API mode", () => {
  it("sends a content report with API enums", async () => {
    const { gateway, call } = setup({ report_id: "51", status: "OPEN" }, 201);
    await gateway.sendReport({
      targetType: "word",
      targetId: "301",
      description: "Nghĩa sai.",
    });
    expect(call()).toMatchObject({
      path: "/content-reports",
      method: "POST",
      body: { target_type: "WORD", target_id: "301", description: "Nghĩa sai." },
    });
  });

  it("keeps general feedback out of the content report API", async () => {
    const { gateway, fetchImpl } = setup();
    await expect(
      gateway.sendReport({ targetType: "feedback", description: "Góp ý" }),
    ).rejects.toMatchObject({ code: "needs_confirmation" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("maps the OPEN report queue to the UI shape", async () => {
    const { gateway, call } = setup({
      items: [
        {
          report_id: "51",
          target_type: "KANJI",
          target_id: "229",
          target_text: "学",
          description: "Sai âm Hán-Việt.",
          status: "OPEN",
          reporter: { user_id: "40", full_name: "Learner" },
          created_at: "2026-12-10T05:00:00Z",
          handler_note: null,
        },
      ],
      page: 1,
      size: 20,
      total: 1,
    });
    const [report] = await gateway.reports();
    expect(call()).toMatchObject({ path: "/content-reports", query: { status: "OPEN" } });
    expect(report).toMatchObject({
      id: "51",
      targetType: "kanji",
      targetId: "229",
      userId: "40",
      status: "OPEN",
    });
  });

  it("resolves a report with the required handler note", async () => {
    const { gateway, call } = setup({ report_id: "51", status: "RESOLVED" });
    await gateway.resolveReport({ reportId: "51", status: "RESOLVED", note: "Đã sửa." });
    expect(call()).toMatchObject({
      path: "/content-reports/51/resolve",
      method: "POST",
      body: { status: "RESOLVED", handler_note: "Đã sửa." },
    });
  });

  it("imports a file and keys each row error for the report table", async () => {
    const { gateway, call } = setup({
      created: 1,
      updated: 0,
      skipped: 1,
      errors: [{ row: 3, message: "topic_id không cùng cấp." }],
    });
    const report = await gateway.importData({ text: "item_text\n学", format: "csv", kind: "kanji" });
    expect(call().body).toEqual({ item_type: "KANJI", format: "CSV", content: "item_text\n学" });
    expect(report.errors[0]).toMatchObject({ id: "row-3", row: 3 });
  });

  it("saves a dictionary edit and confirms the meaning", async () => {
    const { gateway, call } = setup({ item_id: "229" });
    await gateway.saveDictionary({
      itemId: "229",
      values: {
        meaning: "học",
        sino: "Học",
        topicId: "3",
        mnemonic: "",
        example: { text: "学校で学ぶ。", reading: "", meaning: "Học ở trường." },
      },
      confirm: true,
    });
    expect(call()).toMatchObject({
      path: "/content/dictionary-items/229",
      method: "PATCH",
      body: {
        meanings: ["học"],
        han_viet: "Học",
        topic_id: "3",
        examples: [{ sentence_ja: "学校で学ぶ。", meaning_vi: "Học ở trường." }],
        confirm_meaning: true,
      },
    });
  });

  it("refuses to drop a mnemonic the API cannot store", async () => {
    const { gateway, fetchImpl } = setup();
    await expect(
      gateway.saveDictionary({ itemId: "229", values: { meaning: "học", mnemonic: "Con ở dưới mái nhà" } }),
    ).rejects.toMatchObject({ code: "needs_confirmation" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("creates a new topic and updates an existing one", async () => {
    const { gateway, call } = setup({ topic_id: "3" });
    const values = { name: "Trường học", level: "N5", order: "2", itemIds: ["229"] };
    await gateway.saveTopic(values);
    await gateway.saveTopic({ ...values, topicId: "3" });
    const body = { level_code: "N5", topic_name: "Trường học", sort_order: 2, item_ids: ["229"] };
    expect(call(0)).toMatchObject({ path: "/content/topics", method: "POST", body });
    expect(call(1)).toMatchObject({ path: "/content/topics/3", method: "PUT", body });
  });
});
