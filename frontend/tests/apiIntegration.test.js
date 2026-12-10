import { describe, expect, it, vi } from "vitest";
import { createConfiguredGateway } from "../src/app/providers.jsx";
import { createApiGateway } from "../src/app/createApiGateway.js";
import { createExamApi } from "../src/features/exams/api/examApi.js";
import { createGrammarApi } from "../src/features/grammar/api/grammarApi.js";
import { createHttpClient } from "../src/shared/api/httpClient.js";

const baseUrl = "http://localhost:8080/api/v1";
const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: vi.fn().mockResolvedValue(body),
});

describe("BF-04 API mode", () => {
  it("sends the configured base path, Bearer token and idempotency key", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      jsonResponse({ exam_attempt_id: "9001" }, 201),
    );
    const request = createHttpClient({
      baseUrl,
      getAccessToken: async () => "test-access-token",
      fetchImpl,
    });

    await request("/exam-attempts", {
      method: "POST",
      authRequired: true,
      idempotencyKey: "attempt-operation",
      body: { exam_id: "701", mode: "EXAM" },
    });

    const [url, options] = fetchImpl.mock.calls[0];
    expect(url.href).toBe(`${baseUrl}/exam-attempts`);
    expect(options.headers.get("Authorization")).toBe(
      "Bearer test-access-token",
    );
    expect(options.headers.get("Idempotency-Key")).toBe("attempt-operation");
    expect(JSON.parse(options.body)).toEqual({
      exam_id: "701",
      mode: "EXAM",
    });
  });

  it("does not send protected requests without an auth provider", async () => {
    const fetchImpl = vi.fn();
    const request = createHttpClient({ baseUrl, fetchImpl });

    await expect(
      request("/exam-attempts", { authRequired: true }),
    ).rejects.toMatchObject({ code: "auth_provider_unavailable" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("uses the section-submit route and required idempotency header without inventing a section enum", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({}));
    const request = createHttpClient({
      baseUrl,
      getAccessToken: () => "access-token",
      fetchImpl,
    });
    const api = createExamApi(request);

    await api.submitSection("9001", "contract-section-code", "section-op");

    const [url, options] = fetchImpl.mock.calls[0];
    expect(url.pathname).toBe(
      "/api/v1/exam-attempts/9001/sections/contract-section-code/submit",
    );
    expect(options.method).toBe("POST");
    expect(options.headers.get("Idempotency-Key")).toBe("section-op");
    expect(options.body).toBeUndefined();
  });

  it("keeps grammar IDs as strings and requires a reason for restore", async () => {
    const request = vi.fn().mockResolvedValue({});
    const api = createGrammarApi(request);

    await api.restoreVersion("501", "Gỡ nhầm");
    expect(request).toHaveBeenCalledWith(
      "/content/grammar-versions/501/restore",
      {
        method: "POST",
        authRequired: true,
        body: { reason: "Gỡ nhầm" },
      },
    );
    expect(() => api.getVersion(501)).toThrow(
      "API ID must be a non-empty string.",
    );
    expect(() => api.restoreVersion("501", " ")).toThrow(
      "A reason is required by the API contract.",
    );
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("keeps API mode separate from mock and maps only confirmed exam mutations", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ exam_attempt_id: "9001" }, 201))
      .mockResolvedValueOnce(
        jsonResponse({
          question_id: "801",
          option_no: 2,
          answered_at: "2026-01-01T00:00:00Z",
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ exam_id: "701", status: "ACTIVE" }))
      .mockResolvedValueOnce(jsonResponse({ review_status: "REVIEWED" }));
    const gateway = createApiGateway({
      baseUrl,
      fetchImpl,
      authProvider: { getAccessToken: () => "access-token" },
    });
    const listener = vi.fn();
    gateway.subscribe(listener);

    await expect(
      gateway.startExam({
        examId: "701",
        mode: "mock",
        idempotencyKey: "start-1",
      }),
    ).resolves.toEqual({ id: "9001" });
    await gateway.saveExamAnswer({
      attemptId: "9001",
      questionId: "801",
      answer: 1,
    });
    await gateway.moderate({
      kind: "exam",
      contentId: "701",
      action: "restore",
      reason: "Gỡ nhầm",
    });
    await gateway.reviewContent({
      contentType: "EXAM",
      contentId: "701",
      reviewNote: "Đã kiểm tra.",
    });

    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({
      exam_id: "701",
      mode: "EXAM",
    });
    expect(JSON.parse(fetchImpl.mock.calls[1][1].body)).toEqual({
      option_no: 2,
    });
    expect(fetchImpl.mock.calls[2][0].pathname).toBe(
      "/api/v1/content/exams/701/restore",
    );
    expect(JSON.parse(fetchImpl.mock.calls[2][1].body)).toEqual({
      reason: "Gỡ nhầm",
    });
    expect(fetchImpl.mock.calls[3][0].pathname).toBe(
      "/api/v1/admin/content-review-queue/EXAM/701/review",
    );
    expect(JSON.parse(fetchImpl.mock.calls[3][1].body)).toEqual({
      review_note: "Đã kiểm tra.",
    });
    expect(listener).toHaveBeenCalledTimes(4);

    await expect(gateway.contentData()).rejects.toMatchObject({
      code: "needs_confirmation",
    });
    await expect(gateway.listLearning()).rejects.toMatchObject({
      code: "needs_confirmation",
    });
    await expect(
      gateway.startExam({
        examId: "701",
        mode: "mock",
        assignmentId: "assignment-1",
        idempotencyKey: "assignment-start",
      }),
    ).rejects.toMatchObject({ code: "needs_confirmation" });
    await expect(
      gateway.startExam({ examId: "701", mode: "mock" }),
    ).rejects.toMatchObject({ code: "needs_confirmation" });
    expect(fetchImpl).toHaveBeenCalledTimes(4);
  });

  it("uses configured API mode without silently creating a mock gateway", async () => {
    const fetchImpl = vi.fn();
    const gateway = createConfiguredGateway("api", {
      baseUrl,
      fetchImpl,
    });

    expect(gateway.mode).toBe("api");
    await expect(gateway.abandonExam("9001")).rejects.toMatchObject({
      code: "auth_provider_unavailable",
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("does not expose backend error bodies or parse a 204 response", async () => {
    const errorResponse = {
      ok: false,
      status: 500,
      json: vi.fn(),
    };
    const errorFetch = vi.fn().mockResolvedValue(errorResponse);
    const errorRequest = createHttpClient({ baseUrl, fetchImpl: errorFetch });
    await expect(errorRequest("/exams")).rejects.toMatchObject({
      code: "http_500",
      message: "Yêu cầu không thành công. Hãy thử lại sau.",
    });
    expect(errorResponse.json).not.toHaveBeenCalled();

    const noContent = { ok: true, status: 204, json: vi.fn() };
    const successRequest = createHttpClient({
      baseUrl,
      fetchImpl: vi.fn().mockResolvedValue(noContent),
    });
    await expect(successRequest("/content/exams/701", {
      method: "DELETE",
    })).resolves.toBeUndefined();
    expect(noContent.json).not.toHaveBeenCalled();
  });

  it("rejects malformed or credential-bearing API base URLs", () => {
    expect(() => createHttpClient({ baseUrl: "not-a-url" })).toThrow(
      "VITE_API_BASE_URL phải là URL hợp lệ.",
    );
    expect(() =>
      createHttpClient({ baseUrl: "http://user:password@localhost/api/v1" }),
    ).toThrow("không chứa thông tin đăng nhập");
  });
});
