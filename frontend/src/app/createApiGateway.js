import { createHttpClient, ApiRequestError } from "../shared/api/httpClient.js";
import { createGrammarApi } from "../features/grammar/api/grammarApi.js";
import { createContentApi } from "../features/content-management/api/contentApi.js";
import { createExamApi } from "../features/exams/api/examApi.js";
import { createModerationApi } from "../features/moderation/api/moderationApi.js";
import { createDictionaryApi } from "../features/dictionary/api/dictionaryApi.js";
import { createReportsApi } from "../features/reports/api/reportsApi.js";

function needsConfirmation(operation, detail) {
  return new ApiRequestError(
    "needs_confirmation",
    `${operation} BLOCKED / NEEDS_CONFIRMATION: ${detail}`,
  );
}

function unsupported(method) {
  return needsConfirmation(
    method,
    "API mode không dùng mock và nghiệp vụ này chưa có adapter BF-04 đã xác nhận.",
  );
}

export function createApiGateway({
  baseUrl,
  fetchImpl,
  authProvider,
} = {}) {
  const request = createHttpClient({
    baseUrl,
    fetchImpl,
    getAccessToken: () => authProvider?.getAccessToken?.(),
  });
  const grammar = createGrammarApi(request);
  const content = createContentApi(request);
  const exams = createExamApi(request);
  const moderation = createModerationApi(request);
  const dictionary = createDictionaryApi(request);
  const reportsApi = createReportsApi(request);
  const listeners = new Set();
  let revision = 0;
  const emit = () => {
    revision += 1;
    listeners.forEach((listener) => listener());
  };
  const mutate = (operation) => async (...args) => {
    const result = await operation(...args);
    emit();
    return result;
  };
  const blocked = (method, detail) => async () => {
    throw needsConfirmation(method, detail);
  };
  const gateway = {
    mode: "api",
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => revision,
    session: () => authProvider?.session?.() || null,
    login: async () => {
      if (authProvider?.login) return authProvider.login();
      throw needsConfirmation(
        "Đăng nhập API",
        "Auth provider chưa được nối; không dùng session mock trong API mode.",
      );
    },
    logout: async () => {
      if (authProvider?.logout) return authProvider.logout();
      throw needsConfirmation(
        "Đăng xuất API",
        "Auth provider chưa được nối.",
      );
    },
    listExams: blocked(
      "GET /exams",
      "response DTO chưa đủ field để dựng danh mục UI.",
    ),
    getExam: blocked(
      "GET /exams/{examId}",
      "response DTO chưa đủ field để dựng thông tin đề và attempt hiện có.",
    ),
    startExam: mutate(async ({ examId, mode, idempotencyKey, assignmentId }) => {
      if (assignmentId)
        throw needsConfirmation(
          "POST /exam-attempts",
          "assignment context ngoài phạm vi BF-04 và không có trong request schema đã duyệt.",
        );
      if (typeof idempotencyKey !== "string" || !idempotencyKey.trim())
        throw needsConfirmation(
          "POST /exam-attempts",
          "UI chưa cung cấp Idempotency-Key.",
        );
      const apiMode = { practice: "PRACTICE", mock: "EXAM" }[mode];
      if (!apiMode)
        throw needsConfirmation(
          "POST /exam-attempts",
          `mode ${mode} chưa được định nghĩa trong API_SPEC_BF04_Updated.md.`,
        );
      const result = await exams.startAttempt(
        { exam_id: examId, mode: apiMode },
        idempotencyKey,
      );
      if (typeof result?.exam_attempt_id !== "string")
        throw needsConfirmation(
          "POST /exam-attempts",
          "response thiếu exam_attempt_id theo contract.",
        );
      return { id: result.exam_attempt_id };
    }),
    getAttempt: blocked(
      "GET /exam-attempts/{attemptId}",
      "response DTO và question/section schema chưa đầy đủ.",
    ),
    saveExamAnswer: mutate(({ attemptId, questionId, answer }) => {
      if (!Number.isInteger(answer) || answer < 0 || answer > 3)
        throw needsConfirmation(
          "PUT /exam-attempts/{attemptId}/answers/{questionId}",
          "UI answer index không nằm trong miền lựa chọn hiện có.",
        );
      return exams.saveAnswer(attemptId, questionId, {
        option_no: answer + 1,
      });
    }),
    submitSection: (attemptId, expectedSection, options = {}) => {
      if (options.mode === "practice")
        return mutate(() => exams.submitPracticeAttempt(attemptId))();
      if (options.mode === "mock") {
        if (!Number.isInteger(expectedSection))
          return blocked(
            "POST /exam-attempts/{attemptId}/sections/{sectionCode}/submit",
            "UI section index chưa hợp lệ.",
          )();
        if (!options.sectionCode)
          return blocked(
            "POST /exam-attempts/{attemptId}/sections/{sectionCode}/submit",
            "sectionCode enum chưa được chốt.",
          )();
        if (
          typeof options.idempotencyKey !== "string" ||
          !options.idempotencyKey.trim()
        )
          return blocked(
            "POST /exam-attempts/{attemptId}/sections/{sectionCode}/submit",
            "UI chưa cung cấp Idempotency-Key.",
          )();
        return mutate(() =>
          exams.submitSection(
            attemptId,
            options.sectionCode,
            options.idempotencyKey,
          ),
        )();
      }
      return blocked(
        "Nộp lượt thi",
        "UI mode phải được ánh xạ sang PRACTICE hoặc EXAM; tải lại trạng thái từ Backend trước.",
      )();
    },
    abandonExam: mutate((attemptId) => exams.abandonAttempt(attemptId)),
    examHistory: blocked(
      "GET /me/exam-attempts",
      "response/pagination và best_score/is_best_attempt chưa có DTO đầy đủ.",
    ),
    contentData: blocked(
      "BF-04 CMS reads",
      "schema list/detail của study item, grammar version, question, group và exam chưa đủ để dựng contentData.",
    ),
    moderationData: blocked(
      "GET /admin/content-review-queue",
      "queue item/detail response chưa có schema đủ để dựng drawer và lịch sử.",
    ),
    saveGrammar: blocked(
      "Lưu grammar version",
      "chưa chốt schema mapping nhiều request cho study item, version, examples và exercises.",
    ),
    newGrammarVersion: blocked(
      "Tạo grammar version",
      "UI chỉ có item ID; API clone cần version ID hoặc create cần version_no đã xác nhận.",
    ),
    publishGrammar: mutate(({ versionId }) =>
      grammar.publishVersion(versionId),
    ),
    saveQuestion: blocked(
      "Lưu question/group",
      "section_code, question_type, option_no và media key mapping chưa đủ contract.",
    ),
    saveExam: blocked(
      "Lưu exam",
      "schema sections, section_code và thứ tự question ID chưa được định nghĩa đầy đủ.",
    ),
    publishExam: mutate((examId) => content.publishExam(examId)),
    cloneContent: blocked(
      "Nhân bản nội dung",
      "response tạo mới chưa xác nhận field ID để điều hướng an toàn.",
    ),
    transitionContent: mutate(({ kind, contentId, action }) => {
      if (kind === "grammar" && action === "delete")
        return grammar.deleteVersion(contentId);
      if (kind === "grammar" && action === "archive")
        return grammar.archiveVersion(contentId);
      if (kind === "exam" && action === "delete")
        return content.deleteExam(contentId);
      if (kind === "exam" && action === "archive")
        return content.archiveExam(contentId);
      throw needsConfirmation(
        "Chuyển trạng thái nội dung",
        `thao tác ${kind}/${action} chưa có mapping đã xác nhận.`,
      );
    }),
    moderate: mutate(({ kind, contentId, action, reason }) => {
      if (action === "review")
        throw needsConfirmation(
          "Đánh dấu đã hậu kiểm",
          "UI chưa thu review_note theo request body trong API specification.",
        );
      if (kind === "grammar" && action === "hide")
        return grammar.hideVersion(contentId, reason);
      if (kind === "grammar" && action === "restore")
        return grammar.restoreVersion(contentId, reason);
      if (kind === "exam" && action === "hide")
        return content.takeDownExam(contentId, reason);
      if (kind === "exam" && action === "restore")
        return content.restoreExam(contentId, reason);
      if (kind === "question" && action === "flag")
        return content.takeDownQuestion(contentId, reason);
      if (kind === "question" && ["unflag", "restore"].includes(action))
        return content.restoreQuestion(contentId, reason);
      if (kind === "group" && action === "flag")
        return content.takeDownGroup(contentId, reason);
      if (kind === "group" && ["unflag", "restore"].includes(action))
        return content.restoreGroup(contentId, reason);
      throw needsConfirmation(
        "Hậu kiểm nội dung",
        `thao tác ${kind}/${action} chưa có mapping đã xác nhận.`,
      );
    }),
    reviewContent: mutate(({ contentType, contentId, reviewNote }) => {
      if (typeof reviewNote !== "string")
        throw needsConfirmation(
          "POST /admin/content-review-queue/{contentType}/{contentId}/review",
          "UI chưa cung cấp review_note theo request contract.",
        );
      return moderation.reviewContent(contentType, contentId, {
        review_note: reviewNote,
      });
    }),
    // BF-03: UI keeps lower-case kinds and camelCase; the API uses enums and snake_case.
    sendReport: mutate(({ targetType, targetId, description }) => {
      if (targetType === "feedback")
        throw needsConfirmation(
          "Gửi góp ý chung",
          "góp ý FR-112 thuộc API BF-01, không đi qua /content-reports.",
        );
      return reportsApi.create({
        target_type: targetType.toUpperCase(),
        target_id: targetId,
        description,
      });
    }),
    reports: async () =>
      (await reportsApi.list({ status: "OPEN" })).items.map((r) => ({
        id: r.report_id,
        userId: r.reporter?.user_id,
        reporterName: r.reporter?.full_name,
        targetType: r.target_type.toLowerCase(),
        targetId: r.target_id,
        targetText: r.target_text,
        description: r.description,
        status: r.status,
        createdAt: r.created_at,
        note: r.handler_note,
      })),
    resolveReport: mutate(({ reportId, status, note }) =>
      reportsApi.resolve(reportId, { status, handler_note: note }),
    ),
    importData: mutate(async ({ text, format, kind }) => {
      const report = await dictionary.importItems({
        item_type: kind.toUpperCase(),
        format: format.toUpperCase(),
        content: text,
      });
      return {
        ...report,
        errors: report.errors.map((e) => ({ ...e, id: `row-${e.row}` })),
      };
    }),
    saveDictionary: mutate(({ itemId, values, confirm = false }) => {
      if (values.mnemonic?.trim())
        throw needsConfirmation(
          "Lưu mẹo nhớ",
          "FR-209 (Could) chưa có cột trong CSDL và chưa có trong API BF-03.",
        );
      return dictionary.updateItem(itemId, {
        // shortcut: UI edits only the main meaning; extra meanings need a list editor first.
        meanings: [values.meaning],
        han_viet: values.sino || null,
        topic_id: values.topicId,
        examples: values.example?.text?.trim()
          ? [
              {
                sentence_ja: values.example.text,
                meaning_vi: values.example.meaning,
              },
            ]
          : [],
        confirm_meaning: confirm,
      });
    }),
    saveTopic: mutate(({ topicId, name, level, order, itemIds = [] }) => {
      const body = {
        level_code: level,
        topic_name: name,
        sort_order: Number(order),
        item_ids: itemIds,
      };
      return topicId
        ? dictionary.updateTopic(topicId, body)
        : dictionary.createTopic(body);
    }),
  };

  return new Proxy(gateway, {
    get(target, property, receiver) {
      if (Reflect.has(target, property))
        return Reflect.get(target, property, receiver);
      if (typeof property === "string")
        return async () => {
          throw unsupported(property);
        };
      return undefined;
    },
  });
}
