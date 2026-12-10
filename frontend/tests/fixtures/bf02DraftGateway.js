import { vietnamDay } from "../../src/shared/utils/formatDate.js";
import { createDraftQuiz } from "./bf02DraftQuiz.js";

const itemKinds = { KANA: "kana", KANJI: "kanji", VOCAB: "word", GRAMMAR: "grammar" };
const itemTypes = { kana: "KANA", kanji: "KANJI", word: "VOCAB", grammar: "GRAMMAR" };
const writingModes = { trace: "TRACE", recall: "MEMORY_WRITE", challenge: "CHALLENGE_WRITE", audio: "LISTEN_WRITE" };
const errorStates = { 401: "forbidden", 403: "forbidden", 404: "unavailable", 409: "conflict" };

function learningItem(item) {
  return {
    id: String(item.id),
    kind: itemKinds[item.item_type],
    text: item.text ?? item.title,
    reading: item.reading,
    meaning: item.meaning ?? item.reading,
    level: item.level === "FOUNDATION" ? "Nhập môn" : item.level,
    table: item.table?.toLowerCase(),
    group: item.group?.toLowerCase(),
    row: item.row,
    audio: item.audio_url,
    strokes: item.stroke_paths?.length,
    strokePaths: item.stroke_paths,
    characterStrokePaths: item.stroke_paths_by_character,
    sino: item.sino,
    on: item.on,
    kun: item.kun,
    radical: item.radical,
    mnemonic: item.mnemonic,
    related: item.related?.map(learningItem),
    partOfSpeech: item.part_of_speech,
    example: item.example,
    verified: item.verified,
  };
}

function progressById(rows) {
  return Object.fromEntries(rows.map((row) => [
    String(row.item_id),
    { level: row.mastery_level, due: row.next_review_date },
  ]));
}

function practiceResult(data, previousLevel) {
  return {
    ...(data.id != null && { id: String(data.id) }),
    passed: data.is_passed,
    before: data.previous_mastery_level != null || previousLevel != null
      ? { level: data.previous_mastery_level ?? previousLevel } : undefined,
    after: data.mastery_level != null ? { level: data.mastery_level, due: data.next_review_date } : undefined,
    xp: data.xp_awarded ?? 0,
    message: data.message,
  };
}

function grammarPoint(row) {
  return {
    id: String(row.id), title: row.title, level: row.level, order: row.order,
    current: { id: String(row.current_version_id), explanation: row.explanation },
  };
}

function sessionUser(data) {
  const roles = { LEARNER: "Learner", CONTENT_MANAGER: "Content Manager", ADMIN: "Admin", TEACHER: "Teacher" };
  const settings = data.settings ?? data;
  return {
    id: String(data.id), name: data.name ?? data.full_name, email: data.email,
    role: roles[data.effective_role ?? data.role] ?? data.role, status: data.status,
    settings: {
      level: settings.current_level === "FOUNDATION" ? "Nhập môn" : settings.current_level ?? "N5",
      goal: settings.daily_goal ?? 5, furigana: settings.show_furigana !== false,
      sino: settings.show_han_viet !== false, grid: settings.writing_grid_style !== "NONE",
    },
  };
}

// Draft DTOs exercised only against an injected test transport.
export function createBf02DraftGateway({
  user = null, accessToken, fetchImpl,
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("Cần cung cấp phản hồi HTTP mẫu cho bài test BF-02.");
  const listeners = new Set();
  let revision = 0;
  let currentUser = user;
  let token = accessToken;
  function emit() {
    revision++;
    listeners.forEach((listener) => listener());
  }
  async function request(path, { method = "GET", body, operationId } = {}) {
    const headers = { Accept: "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers["Content-Type"] = "application/json";
    if (operationId) headers["Idempotency-Key"] = operationId;
    let response;
    try {
      response = await fetchImpl(`/api/v1${path}`, {
        method, headers, ...(body ? { body: JSON.stringify(body) } : {}),
      });
    } catch {
      throw new Error("Không kết nối được API. Vui lòng thử lại.");
    }
    if (response.status === 204) return null;
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw Object.assign(new Error(payload?.message || "Không tải được dữ liệu. Vui lòng thử lại."), {
        code: errorStates[response.status] || "error",
        errorCode: payload?.error_code,
        requestId: payload?.request_id,
      });
    }
    if (!payload) throw new Error("API không trả về dữ liệu JSON hợp lệ.");
    return payload;
  }
  async function list(path, filters = {}) {
    const items = [];
    let page = 1;
    while (true) {
      const params = new URLSearchParams({ ...filters, page: String(page), page_size: "100" });
      const response = await request(`${path}?${params}`);
      if (!Array.isArray(response.items)) throw new Error("API không trả về danh sách hợp lệ.");
      items.push(...response.items);
      if (!response.items.length || items.length >= (response.total ?? items.length)) return items;
      page++;
    }
  }
  const kanaFilter = { type: "KANA", level: "FOUNDATION" };
  const { clearQuiz, ...quiz } = createDraftQuiz(request, emit, practiceResult);

  return {
    ...quiz,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => revision,
    session: () => currentUser,
    async login(email, password) {
      const data = await request("/auth/login", { method: "POST", body: { email, password } });
      currentUser = sessionUser(data.user);
      token = data.access_token;
      clearQuiz();
      emit();
      return currentUser;
    },
    async logout() {
      await request("/auth/logout", { method: "POST" });
      currentUser = null;
      token = undefined;
      clearQuiz();
      emit();
    },
    async listKana() {
      const [items, mastery] = await Promise.all([
        list("/kana"),
        currentUser ? list("/me/mastery", kanaFilter) : [],
      ]);
      return { items: items.map(learningItem), progress: progressById(mastery) };
    },
    async getItem(id, kind) {
      const payload = await request(`/${kind === "word" ? "vocabulary" : "characters"}/${encodeURIComponent(id)}`);
      const item = learningItem(payload);
      if (!currentUser || item.group === "combined") return item;
      const rows = await list("/me/mastery", item.kind === "kana" ? kanaFilter : {
        type: itemTypes[item.kind], level: payload.level,
      });
      return { ...item, mastery: progressById(rows)[item.id] };
    },
    async submitWriting({ operationId, itemId, kind, mode, strokes, usedHint, previousMastery }) {
      const result = await request("/writing-attempts", {
        method: "POST", operationId,
        body: {
          item_id: itemId, item_type: itemTypes[kind],
          activity_type: kind === "word" ? "WORD_WRITE" : writingModes[mode],
          strokes: strokes.map(({ characterIndex, points }) => ({ character_index: characterIndex, points })),
          used_hint: usedHint,
        },
      });
      emit();
      return practiceResult(result, previousMastery?.level ?? 0);
    },
    async getLearningProgress(level) {
      const kana = level === "FOUNDATION";
      const [rows, progress, xp, kanaRows] = await Promise.all([
        list("/me/mastery", kana ? kanaFilter : { level }),
        request("/me/progress"),
        request("/me/xp"),
        kana ? list("/kana") : [],
      ]);
      return {
        items: (kana ? kanaRows : rows.map(({ item }) => item)).map(learningItem),
        progress: progressById(rows),
        summary: {
          streak: progress.streak, bestStreak: progress.best_streak,
          xp: xp.xp, level: xp.level, badges: xp.achievements,
        },
        activity: (progress.activity ?? []).map((item) => ({ createdAt: item.created_at })),
        now: progress.now,
      };
    },
    async getLearnerDashboard() {
      const data = await request("/me/dashboard");
      const topic = data.current_topic;
      const counts = data.mastery_counts;
      return {
        level: data.current_level === "FOUNDATION" ? "Nhập môn" : data.current_level,
        goal: data.daily_goal, achieved: data.today_achieved, due: data.due_count,
        percent: data.mastery_percent ?? null,
        masteryCounts: counts ? [counts.mastered, counts.learning, counts.unstarted] : [0, 0, 0],
        topic: topic && { id: String(topic.id), name: topic.name, level: topic.level, description: topic.description },
        upcoming: (data.upcoming_assignments ?? []).map((entry) => ({
          id: String(entry.id), title: entry.title, className: entry.class_name, deadline: entry.deadline,
        })),
        classCount: data.class_count ?? 0,
        streak: data.streak ?? 0, bestStreak: data.best_streak ?? 0, xp: data.xp ?? 0,
      };
    },
    async getReviewQueue() {
      const { items } = await request(`/review-queue?date=${vietnamDay(Date.now())}`);
      return items.map((row) => ({
        ...learningItem(row.item ?? row),
        mastery: { level: row.mastery_level, due: row.next_review_date },
      }));
    },
    async listGrammar(level, filter) {
      const [points, mastery] = await Promise.all([
        list("/grammar-points", { level, ...(filter !== "all" && { filter }) }),
        list("/me/mastery", { type: "GRAMMAR", level }),
      ]);
      return {
        grammar: points.filter((point) => point.current_version_id != null).map(grammarPoint),
        progress: progressById(mastery), now: new Date().toISOString(),
      };
    },
    async getGrammar(id) {
      const points = await list("/grammar-points");
      const row = points.find((point) => String(point.id) === id && point.current_version_id != null);
      if (!row) throw Object.assign(new Error("Điểm ngữ pháp không còn khả dụng."), { code: "unavailable" });
      const point = grammarPoint(row);
      const detail = await request(`/grammar-points/${encodeURIComponent(id)}/versions/${encodeURIComponent(point.current.id)}`);
      return {
        ...point,
        mastery: { level: row.mastery_level ?? 0 },
        current: {
          ...point.current, version: detail.version_no, structure: detail.structure,
          explanation: detail.explanation, examples: detail.examples, source: detail.source,
          exercises: detail.exercises.map((exercise) => ({ ...exercise, id: String(exercise.id) })),
        },
      };
    },
    async submitGrammar({ versionId, exerciseIds, answers, operationId, previousMastery }) {
      const data = await request("/grammar-attempts", {
        method: "POST", operationId,
        body: { grammar_version_id: versionId, answers: exerciseIds.map((id, index) => ({
          exercise_id: id, selected_option: answers[index],
        })) },
      });
      emit();
      return {
        ...practiceResult(data, previousMastery?.level ?? 0),
        explanations: Object.fromEntries((data.exercise_results ?? []).map((entry) => [entry.exercise_id, entry.explanation])),
      };
    },
    async pronunciationData() {
      const guides = await list("/pronunciation-guides");
      return guides.map((guide) => ({
        id: String(guide.id), title: guide.title, description: guide.description,
        examples: guide.examples.map((entry) => ({ ...entry, audio: entry.audio_url })),
        listeningQuiz: guide.has_listening_quiz === true,
      }));
    },
    async sendReport({ targetType, targetId, description }) {
      if (targetType === "feedback") return request("/feedback", { method: "POST", body: { description } });
      return request("/content-reports", { method: "POST", body: { learning_item_id: targetId, description } });
    },
  };
}
