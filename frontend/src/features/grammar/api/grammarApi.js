import { pathId, requiredReason } from "../../../shared/api/requestHelpers.js";

export function createGrammarApi(request) {
  return {
    listVersions(query) {
      return request("/content/grammar-versions", {
        authRequired: true,
        query,
      });
    },
    getVersion(versionId) {
      return request(`/content/grammar-versions/${pathId(versionId)}`, {
        authRequired: true,
      });
    },
    createStudyItem(body) {
      return request("/content/study-items", {
        method: "POST",
        authRequired: true,
        body,
      });
    },
    updateStudyItem(itemId, body) {
      return request(`/content/study-items/${pathId(itemId)}`, {
        method: "PATCH",
        authRequired: true,
        body,
      });
    },
    addExample(itemId, body) {
      return request(`/content/study-items/${pathId(itemId)}/examples`, {
        method: "POST",
        authRequired: true,
        body,
      });
    },
    createVersion(body) {
      return request("/content/grammar-versions", {
        method: "POST",
        authRequired: true,
        body,
      });
    },
    updateVersion(versionId, body) {
      return request(`/content/grammar-versions/${pathId(versionId)}`, {
        method: "PATCH",
        authRequired: true,
        body,
      });
    },
    publishVersion(versionId) {
      return request(
        `/content/grammar-versions/${pathId(versionId)}/publish`,
        { method: "POST", authRequired: true },
      );
    },
    hideVersion(versionId, reason) {
      return request(`/content/grammar-versions/${pathId(versionId)}/hide`, {
        method: "POST",
        authRequired: true,
        body: requiredReason(reason),
      });
    },
    deleteVersion(versionId) {
      return request(`/content/grammar-versions/${pathId(versionId)}`, {
        method: "DELETE",
        authRequired: true,
      });
    },
    cloneVersion(versionId) {
      return request(
        `/content/grammar-versions/${pathId(versionId)}/clone`,
        { method: "POST", authRequired: true },
      );
    },
    archiveVersion(versionId) {
      return request(
        `/content/grammar-versions/${pathId(versionId)}/archive`,
        { method: "POST", authRequired: true },
      );
    },
    restoreVersion(versionId, reason) {
      return request(
        `/content/grammar-versions/${pathId(versionId)}/restore`,
        {
          method: "POST",
          authRequired: true,
          body: requiredReason(reason),
        },
      );
    },
    listExercises(versionId) {
      return request(
        `/content/grammar-versions/${pathId(versionId)}/exercises`,
        { authRequired: true },
      );
    },
    addExercise(versionId, body) {
      return request(
        `/content/grammar-versions/${pathId(versionId)}/exercises`,
        { method: "POST", authRequired: true, body },
      );
    },
    updateExercise(exerciseId, body) {
      return request(`/content/grammar-exercises/${pathId(exerciseId)}`, {
        method: "PATCH",
        authRequired: true,
        body,
      });
    },
    deleteExercise(exerciseId) {
      return request(`/content/grammar-exercises/${pathId(exerciseId)}`, {
        method: "DELETE",
        authRequired: true,
      });
    },
  };
}
