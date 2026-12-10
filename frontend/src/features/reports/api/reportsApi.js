import { pathId } from "../../../shared/api/requestHelpers.js";

/** BF-03 content report endpoints, see docs/bf03/API_SPEC_BF03.md. */
export function createReportsApi(request) {
  return {
    create(body) {
      return request("/content-reports", {
        method: "POST",
        authRequired: true,
        body,
      });
    },
    list(query) {
      return request("/content-reports", { authRequired: true, query });
    },
    resolve(reportId, body) {
      return request(`/content-reports/${pathId(reportId)}/resolve`, {
        method: "POST",
        authRequired: true,
        body,
      });
    },
  };
}
