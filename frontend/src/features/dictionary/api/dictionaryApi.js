import { pathId } from "../../../shared/api/requestHelpers.js";

/** BF-03 dictionary and topic endpoints, see docs/bf03/API_SPEC_BF03.md. */
export function createDictionaryApi(request) {
  return {
    searchItems(query) {
      return request("/dictionary/items", { query });
    },
    getItem(itemId) {
      return request(`/dictionary/items/${pathId(itemId)}`);
    },
    listTopics(query) {
      return request("/topics", { query });
    },
    topicProgress(query) {
      return request("/me/topic-progress", { authRequired: true, query });
    },
    createTopic(body) {
      return request("/content/topics", {
        method: "POST",
        authRequired: true,
        body,
      });
    },
    updateTopic(topicId, body) {
      return request(`/content/topics/${pathId(topicId)}`, {
        method: "PUT",
        authRequired: true,
        body,
      });
    },
    updateItem(itemId, body) {
      return request(`/content/dictionary-items/${pathId(itemId)}`, {
        method: "PATCH",
        authRequired: true,
        body,
      });
    },
    itemChanges(itemId) {
      return request(`/content/dictionary-items/${pathId(itemId)}/changes`, {
        authRequired: true,
      });
    },
    importItems(body) {
      return request("/content/dictionary-imports", {
        method: "POST",
        authRequired: true,
        body,
      });
    },
  };
}
