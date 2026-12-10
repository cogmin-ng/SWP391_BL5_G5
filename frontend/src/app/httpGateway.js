const itemKinds = { KANA: "kana", KANJI: "kanji", VOCAB: "word", GRAMMAR: "grammar" };
const itemTypes = { kana: "KANA", kanji: "KANJI", word: "VOCAB", grammar: "GRAMMAR" };
const writingModes = { trace: "TRACE", recall: "MEMORY_WRITE", challenge: "CHALLENGE_WRITE", audio: "LISTEN_WRITE" };
const errorStates = { 401: "forbidden", 403: "forbidden", 404: "unavailable", 409: "conflict" };

function learningItem(item) {
  return {
    id: String(item.id),
    kind: itemKinds[item.item_type],
    text: item.text,
    reading: item.reading,
    meaning: item.meaning ?? item.reading,
    level: item.level === "FOUNDATION" ? "Nhập môn" : item.level,
    table: item.table?.toLowerCase(),
    group: item.group?.toLowerCase(),
    row: item.row,
    audio: item.audio_url,
    strokes: item.stroke_paths?.length,
    strokePaths: item.stroke_paths,
    sino: item.sino,
    on: item.on,
    kun: item.kun,
    radical: item.radical,
    mnemonic: item.mnemonic,
    related: item.related?.map(learningItem),
  };
}

function progressById(rows) {
  return Object.fromEntries(rows.map((row) => [
    String(row.item_id),
    { level: row.mastery_level, due: row.next_review_date },
  ]));
}

// BF-02 S07/S09/S12/S24. The caller supplies the authenticated session when available.
export function createHttpGateway({
  user = null, accessToken, baseUrl = "/api/v1", fetchImpl = globalThis.fetch,
} = {}) {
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
      response = await fetchImpl(`${baseUrl.replace(/\/$/, "")}${path}`, {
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

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => revision,
    session: () => currentUser,
    async logout() {
      await request("/auth/logout", { method: "POST" });
      currentUser = null;
      token = undefined;
      emit();
    },
    async listKana() {
      const [items, mastery] = await Promise.all([
        list("/kana"),
        currentUser ? list("/me/mastery", kanaFilter) : [],
      ]);
      return { items: items.map(learningItem), progress: progressById(mastery) };
    },
    async getItem(id) {
      const payload = await request(`/characters/${encodeURIComponent(id)}`);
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
          strokes, used_hint: usedHint,
        },
      });
      emit();
      return {
        ...(result.id != null && { id: String(result.id) }),
        passed: result.is_passed,
        before: { level: previousMastery?.level ?? 0 },
        after: { level: result.mastery_level, due: result.next_review_date },
        xp: result.xp_awarded,
        message: result.message,
      };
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
  };
}
