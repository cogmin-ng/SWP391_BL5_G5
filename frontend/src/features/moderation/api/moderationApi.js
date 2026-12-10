import { pathId } from "../../../shared/api/requestHelpers.js";

export function createModerationApi(request) {
  return {
    getReviewQueue(query) {
      return request("/admin/content-review-queue", {
        authRequired: true,
        query,
      });
    },
    reviewContent(contentType, contentId, body) {
      return request(
        `/admin/content-review-queue/${pathId(contentType)}/${pathId(contentId)}/review`,
        { method: "POST", authRequired: true, body },
      );
    },
  };
}
