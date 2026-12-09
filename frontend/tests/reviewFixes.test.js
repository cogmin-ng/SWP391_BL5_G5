import { it, expect } from "vitest";
import { createMockGateway } from "../mocks/implementations/createMockGateway.js";
import { validateMedia } from "../src/shared/utils/validateMedia.js";

it("rejects malformed import and skips numeric JSON fields without a partial crash", async () => {
  const g = createMockGateway("content");
  await expect(g.importData({ text: "{", format: "json", kind: "kanji" })).rejects.toThrow("không hợp lệ");
  const result = await g.importData({ text: JSON.stringify([{text: 123, meaning: "x", level: "N5", topicId: "topic-1"}]), format: "json", kind: "kanji" });
  expect(result.skipped).toBe(1);
  expect(result.created).toBe(0);
});

it("rejects replaying a submitted exam section", async () => {
  const g = createMockGateway("learner");
  const attempt = await g.startExam({examId: "exam-n5-1", mode: "mock"});
  await g.submitSection(attempt.id, 0);
  await expect(g.submitSection(attempt.id, 0)).rejects.toThrow("Phần đã chuyển");
  expect((await g.getAttempt(attempt.id)).section).toBe(1);
});

it("validates media contents and size independently of the claimed MIME type", async () => {
  const file = (bytes, size = bytes.length) => ({size, slice: () => ({arrayBuffer: async () => new Uint8Array(bytes).buffer})});
  await expect(validateMedia(file([0x89,0x50,0x4e,0x47]), "image")).resolves.toBeUndefined();
  await expect(validateMedia(file([0,0,0]), "image")).rejects.toThrow("định dạng");
  await expect(validateMedia(file([0x89,0x50,0x4e,0x47], 2*1024*1024+1), "image")).rejects.toThrow("dung lượng");
  await expect(validateMedia(file([0x49,0x44,0x33], 5*1024*1024+1), "audio")).rejects.toThrow("dung lượng");
});

