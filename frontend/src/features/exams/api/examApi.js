import { pathId } from "../../../shared/api/requestHelpers.js";

function requireIdempotencyKey(key) {
  if (typeof key !== "string" || !key.trim())
    throw new TypeError("Idempotency-Key is required by the API contract.");
}

export function createExamApi(request) {
  return {
    listExams(query) {
      return request("/exams", { query });
    },
    getExam(examId) {
      return request(`/exams/${pathId(examId)}`, { authRequired: true });
    },
    startAttempt(body, idempotencyKey) {
      requireIdempotencyKey(idempotencyKey);
      return request("/exam-attempts", {
        method: "POST",
        authRequired: true,
        body,
        idempotencyKey,
      });
    },
    getAttempt(attemptId) {
      return request(`/exam-attempts/${pathId(attemptId)}`, {
        authRequired: true,
      });
    },
    saveAnswer(attemptId, questionId, body) {
      return request(
        `/exam-attempts/${pathId(attemptId)}/answers/${pathId(questionId)}`,
        { method: "PUT", authRequired: true, body },
      );
    },
    submitPracticeAttempt(attemptId) {
      return request(`/exam-attempts/${pathId(attemptId)}/submit`, {
        method: "POST",
        authRequired: true,
      });
    },
    submitSection(attemptId, sectionCode, idempotencyKey) {
      requireIdempotencyKey(idempotencyKey);
      return request(
        `/exam-attempts/${pathId(attemptId)}/sections/${pathId(sectionCode)}/submit`,
        { method: "POST", authRequired: true, idempotencyKey },
      );
    },
    abandonAttempt(attemptId) {
      return request(`/exam-attempts/${pathId(attemptId)}/abandon`, {
        method: "POST",
        authRequired: true,
      });
    },
    getResult(attemptId) {
      return request(`/exam-attempts/${pathId(attemptId)}/result`, {
        authRequired: true,
      });
    },
    getHistory(query) {
      return request("/me/exam-attempts", { authRequired: true, query });
    },
  };
}
