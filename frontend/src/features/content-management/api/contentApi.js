import { pathId, requiredReason } from "../../../shared/api/requestHelpers.js";

export function createContentApi(request) {
  return {
    listStudyItems(query) {
      return request("/content/study-items", { authRequired: true, query });
    },
    getStudyItem(itemId) {
      return request(`/content/study-items/${pathId(itemId)}`, {
        authRequired: true,
      });
    },
    listGroups(query) {
      return request("/content/question-groups", {
        authRequired: true,
        query,
      });
    },
    createGroup(body) {
      return request("/content/question-groups", {
        method: "POST",
        authRequired: true,
        body,
      });
    },
    getGroup(groupId) {
      return request(`/content/question-groups/${pathId(groupId)}`, {
        authRequired: true,
      });
    },
    updateGroup(groupId, body) {
      return request(`/content/question-groups/${pathId(groupId)}`, {
        method: "PATCH",
        authRequired: true,
        body,
      });
    },
    deleteGroup(groupId) {
      return request(`/content/question-groups/${pathId(groupId)}`, {
        method: "DELETE",
        authRequired: true,
      });
    },
    cloneGroup(groupId) {
      return request(`/content/question-groups/${pathId(groupId)}/clone`, {
        method: "POST",
        authRequired: true,
      });
    },
    takeDownGroup(groupId, reason) {
      return request(
        `/content/question-groups/${pathId(groupId)}/take-down`,
        {
          method: "POST",
          authRequired: true,
          body: requiredReason(reason),
        },
      );
    },
    restoreGroup(groupId, reason) {
      return request(`/content/question-groups/${pathId(groupId)}/restore`, {
        method: "POST",
        authRequired: true,
        body: requiredReason(reason),
      });
    },
    listQuestions(query) {
      return request("/content/questions", { authRequired: true, query });
    },
    createQuestion(body) {
      return request("/content/questions", {
        method: "POST",
        authRequired: true,
        body,
      });
    },
    getQuestion(questionId) {
      return request(`/content/questions/${pathId(questionId)}`, {
        authRequired: true,
      });
    },
    updateQuestion(questionId, body) {
      return request(`/content/questions/${pathId(questionId)}`, {
        method: "PATCH",
        authRequired: true,
        body,
      });
    },
    deleteQuestion(questionId) {
      return request(`/content/questions/${pathId(questionId)}`, {
        method: "DELETE",
        authRequired: true,
      });
    },
    cloneQuestion(questionId) {
      return request(`/content/questions/${pathId(questionId)}/clone`, {
        method: "POST",
        authRequired: true,
      });
    },
    takeDownQuestion(questionId, reason) {
      return request(
        `/content/questions/${pathId(questionId)}/take-down`,
        {
          method: "POST",
          authRequired: true,
          body: requiredReason(reason),
        },
      );
    },
    restoreQuestion(questionId, reason) {
      return request(`/content/questions/${pathId(questionId)}/restore`, {
        method: "POST",
        authRequired: true,
        body: requiredReason(reason),
      });
    },
    listExams(query) {
      return request("/content/exams", { authRequired: true, query });
    },
    createExam(body) {
      return request("/content/exams", {
        method: "POST",
        authRequired: true,
        body,
      });
    },
    getExam(examId) {
      return request(`/content/exams/${pathId(examId)}`, {
        authRequired: true,
      });
    },
    updateExam(examId, body) {
      return request(`/content/exams/${pathId(examId)}`, {
        method: "PATCH",
        authRequired: true,
        body,
      });
    },
    publishExam(examId) {
      return request(`/content/exams/${pathId(examId)}/publish`, {
        method: "POST",
        authRequired: true,
      });
    },
    deleteExam(examId) {
      return request(`/content/exams/${pathId(examId)}`, {
        method: "DELETE",
        authRequired: true,
      });
    },
    cloneExam(examId) {
      return request(`/content/exams/${pathId(examId)}/clone`, {
        method: "POST",
        authRequired: true,
      });
    },
    archiveExam(examId) {
      return request(`/content/exams/${pathId(examId)}/archive`, {
        method: "POST",
        authRequired: true,
      });
    },
    takeDownExam(examId, reason) {
      return request(`/content/exams/${pathId(examId)}/take-down`, {
        method: "POST",
        authRequired: true,
        body: requiredReason(reason),
      });
    },
    restoreExam(examId, reason) {
      return request(`/content/exams/${pathId(examId)}/restore`, {
        method: "POST",
        authRequired: true,
        body: requiredReason(reason),
      });
    },
  };
}
