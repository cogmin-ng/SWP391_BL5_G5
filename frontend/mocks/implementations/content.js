import { importRows } from "./importRows.js";
export function contentActions(ctx) {
  const { s, need, fail, id, now, log } = ctx;
  function cm() {
    return need(["Content Manager"]);
  }
  function questionLocked(q) {
    return s.exams.some(
      (e) =>
        e.status !== "DRAFT" &&
        e.sections.some((section) => section.questionIds.includes(q.id)),
    );
  }
  function validateQuestion(q, groupAudio) {
    if (
      !q.prompt?.trim() ||
      !["N5", "N4"].includes(q.level) ||
      ![0, 1, 2].includes(Number(q.section)) ||
      !["choice", "star"].includes(q.kind) ||
      q.options?.length !== 4 ||
      q.options.some((o) => !o.trim()) ||
      new Set(q.options).size !== 4 ||
      !Number.isInteger(q.correct) ||
      q.correct < 0 ||
      q.correct > 3 ||
      !q.explanation?.trim() ||
      !q.source?.trim()
    )
      fail(
        "Cần nội dung, cấp/phần, 4 lựa chọn riêng biệt, một đáp án đúng, giải thích và nguồn.",
      );
    if (Number(q.section) === 2 && !q.audio && !groupAudio)
      fail("Câu nghe cần audio hợp lệ ở câu hoặc nhóm.");
  }
  function validateExam(exam) {
    if (!["N5", "N4"].includes(exam.level) || exam.sections.length !== 3)
      fail("Đề cần cấp N5/N4 và đủ 3 phần.");
    if (exam.type === "full")
      fail("Chưa thể đăng đề đầy đủ: cấu trúc Phụ lục A còn mở (OPEN-03).");
    for (const section of exam.sections) {
      if (!(section.minutes > 0) || !Number.isFinite(Number(section.minutes)))
        fail("Mỗi phần phải có thời gian lớn hơn 0.");
      if (section.questionIds.length < 5)
        fail("Đề rút gọn cần ít nhất 5 câu mỗi phần.");
      for (const qid of section.questionIds) {
        const q = s.questions.find((q) => q.id === qid);
        if (
          !q ||
          q.level !== exam.level ||
          q.removed ||
          Number(q.section) !== exam.sections.indexOf(section)
        )
          fail("Câu hỏi sai cấp/phần hoặc bị gỡ.");
        const group = q.groupId && s.groups.find((g) => g.id === q.groupId);
        if (group?.removed) fail("Nhóm câu hỏi bị gỡ.");
        if (
          group &&
          !group.questionIds.every((x) => section.questionIds.includes(x))
        )
          fail("Phải chọn nguyên nhóm câu hỏi.");
      }
    }
  }
  ctx.generateSections = (level, counts) => {
    if (
      !["N5", "N4"].includes(level) ||
      counts.length !== 3 ||
      counts.some((n) => !Number.isInteger(Number(n)) || n < 5)
    )
      fail("Chọn cấp và ít nhất 5 câu mỗi phần.");
    return [0, 1, 2].map((section) => {
      const eligible = s.questions.filter(
        (q) =>
          q.level === level &&
          q.section === section &&
          !q.removed &&
          (!q.groupId || !s.groups.find((g) => g.id === q.groupId)?.removed) &&
          s.exams.some(
            (e) =>
              !e.generated &&
              e.status === "PUBLISHED" &&
              e.sections.some((x) => x.questionIds.includes(q.id)),
          ),
      );
      const units = [];
      const seen = new Set();
      for (const q of eligible) {
        const key = q.groupId || q.id;
        if (seen.has(key)) continue;
        seen.add(key);
        units.push(
          q.groupId
            ? eligible.filter((x) => x.groupId === q.groupId).map((x) => x.id)
            : [q.id],
        );
      }
      const target = Number(counts[section]);
      let selected = null;
      function choose(i, ids) {
        if (ids.length === target) {
          selected = ids;
          return true;
        }
        if (i >= units.length || ids.length > target) return false;
        return choose(i + 1, [...ids, ...units[i]]) || choose(i + 1, ids);
      }
      choose(0, []);
      if (!selected)
        fail(
          `Phần ${section + 1} chưa đủ hoặc không khớp nguyên nhóm (${eligible.length}/${target}); OPEN-12. Không tạo đề.`,
        );
      return {
        name: ["Từ vựng và chữ", "Ngữ pháp và đọc hiểu", "Nghe"][section],
        minutes: 5,
        questionIds: selected,
      };
    });
  };
  return {
    contentData() {
      cm();
      return {
        items:
          s.failure === "empty" ? [] : s.items.filter((i) => i.kind !== "kana"),
        topics: s.topics,
        questions: s.questions.map((q) => ({
          ...q,
          locked: questionLocked(q),
        })),
        groups: s.groups,
        exams: s.exams.filter((e) => !e.generated),
        grammar: s.grammar,
        history: s.history,
      };
    },
    importData(values) {
      return importRows(ctx, values);
    },
    saveDictionary({ itemId, values, confirm = false }) {
      cm();
      const item = s.items.find((i) => i.id === itemId && i.kind !== "kana");
      if (!item) fail("Mục không khả dụng.");
      if (!values.meaning?.trim()) fail("Nghĩa không được để trống.");
      const topic = s.topics.find(
        (t) => t.id === values.topicId && t.level === item.level,
      );
      if (!topic) fail("Chủ đề phải cùng cấp.");
      const before = structuredClone(item);
      for (const key of ["meaning", "sino", "topicId", "example", "mnemonic"])
        if (values[key] !== undefined) item[key] = values[key];
      item.protectedFields = [
        ...new Set([...(item.protectedFields || []), ...Object.keys(values)]),
      ];
      if (confirm) {
        item.verified = true;
        if (!item.protectedFields.includes("meaning"))
          item.protectedFields.push("meaning");
      }
      s.history.unshift({
        id: id("history"),
        itemId,
        actorId: s.userId,
        createdAt: now(),
        before,
        after: structuredClone(item),
      });
    },
    saveTopic({ topicId, name, level, order, itemIds = [] }) {
      cm();
      if (
        !name.trim() ||
        !["N5", "N4"].includes(level) ||
        !Number.isFinite(Number(order))
      )
        fail("Tên, cấp và thứ tự không hợp lệ.");
      if (
        itemIds.some(
          (itemId) =>
            !s.items.some(
              (i) => i.id === itemId && i.level === level && i.kind !== "kana",
            ),
        )
      )
        fail("Mục phải cùng cấp với chủ đề.");
      let topic = s.topics.find((t) => t.id === topicId);
      if (
        topic &&
        topic.level !== level &&
        s.items.some((i) => i.topicId === topic.id)
      )
        fail("Không đổi cấp khi còn mục được gán.");
      if (topic) Object.assign(topic, { name, level, order: Number(order) });
      else {
        topic = { id: id("topic"), name, level, order: Number(order) };
        s.topics.push(topic);
      }
      for (const itemId of itemIds) {
        const item = s.items.find((i) => i.id === itemId);
        const before = structuredClone(item);
        item.topicId = topic.id;
        item.protectedFields = [
          ...new Set([...(item.protectedFields || []), "topicId"]),
        ];
        s.history.push({
          id: id("history"),
          itemId,
          actorId: s.userId,
          createdAt: now(),
          before,
          after: structuredClone(item),
        });
      }
      return { id: topic.id };
    },
    saveQuestion({ questionId, values, group }) {
      cm();
      const existingGroup =
        group?.id && s.groups.find((g) => g.id === group.id);
      if (
        existingGroup &&
        s.questions.some(
          (q) => q.groupId === existingGroup.id && questionLocked(q),
        )
      )
        fail("Nhóm đã khóa; hãy nhân bản.");
      if (
        group &&
        (!group.source?.trim() ||
          (!group.passage?.trim() && !group.audio && !group.image))
      )
        fail("Nhóm cần nội dung dùng chung và nguồn.");
      if (
        existingGroup &&
        (existingGroup.level !== values.level ||
          existingGroup.section !== Number(values.section))
      )
        fail("Câu phải cùng cấp và phần với nhóm.");
      const old = s.questions.find((q) => q.id === questionId);
      if (old && questionLocked(old))
        fail("Câu đã khóa; hãy nhân bản.", "conflict");
      const q = {
        ...old,
        ...values,
        section: Number(values.section),
        correct: Number(values.correct),
      };
      validateQuestion(q, group?.audio);
      if (old) Object.assign(old, q);
      else {
        q.id = id("question");
        q.ownerId = s.userId;
        q.removed = false;
        s.questions.push(q);
      }
      if (group) {
        let g = s.groups.find((g) => g.id === group.id);
        if (
          g &&
          s.questions.some((q) => q.groupId === g.id && questionLocked(q))
        )
          fail("Nhóm đã khóa; hãy nhân bản.");
        if (!g) {
          g = {
            id: id("group"),
            level: q.level,
            section: q.section,
            questionIds: [],
            removed: false,
          };
          s.groups.push(g);
        }
        Object.assign(g, {
          title: group.title,
          passage: group.passage,
          audio: group.audio,
          source: group.source,
        });
        if (!g.questionIds.includes(q.id)) g.questionIds.push(q.id);
        q.groupId = g.id;
      }
      return { id: q.id };
    },
    saveExam({ examId, values }) {
      cm();
      let exam = s.exams.find((e) => e.id === examId);
      if (exam && exam.status !== "DRAFT")
        fail("Đề đã đăng chỉ đọc.", "conflict");
      if (!values.title?.trim()) fail("Nhập tên đề.");
      if (!["N5", "N4"].includes(values.level)) fail("Cấp không hợp lệ.");
      for (const section of values.sections) {
        for (const qid of section.questionIds) {
          const q = s.questions.find((q) => q.id === qid);
          if (!q || q.removed || q.level !== values.level)
            fail("Không chọn câu sai cấp hoặc bị gỡ.");
          const g = s.groups.find((g) => g.id === q.groupId);
          if (
            g &&
            (g.removed ||
              !g.questionIds.every((x) => section.questionIds.includes(x)))
          )
            fail("Không dùng nhóm bị gỡ; phải chọn nguyên nhóm.");
        }
      }
      if (exam) Object.assign(exam, values);
      else {
        exam = {
          ...values,
          id: id("exam"),
          ownerId: s.userId,
          status: "DRAFT",
          reviewed: false,
        };
        s.exams.push(exam);
      }
      return { id: exam.id };
    },
    publishExam(examId) {
      cm();
      const exam = s.exams.find((e) => e.id === examId);
      if (!exam || exam.status !== "DRAFT") fail("Chỉ đăng DRAFT.");
      validateExam(exam);
      exam.status = "PUBLISHED";
      exam.reviewed = false;
      exam.publishedAt = now();
      log("PUBLISH", exam.id);
    },
    cloneContent({ kind, contentId }) {
      cm();
      if (kind === "question" || kind === "group") {
        const source =
          kind === "group"
            ? s.groups.find((g) => g.id === contentId)
            : s.questions.find((q) => q.id === contentId);
        if (!source || source.removed)
          fail("Không nhân bản nội dung bị gỡ (OPEN-27).");
        if (kind === "group") {
          const children = s.questions.filter((q) =>
            source.questionIds.includes(q.id),
          );
          if (children.some((q) => q.removed))
            fail("Nhóm có câu bị gỡ; chưa tạo bản sao.");
          const g = {
            ...structuredClone(source),
            id: id("group"),
            questionIds: [],
          };
          for (const child of children) {
            const q = {
              ...structuredClone(child),
              id: id("question"),
              groupId: g.id,
            };
            s.questions.push(q);
            g.questionIds.push(q.id);
          }
          s.groups.push(g);
          return { id: g.questionIds[0] };
        }
        const q = {
          ...structuredClone(source),
          id: id("question"),
          groupId: null,
        };
        s.questions.push(q);
        return { id: q.id };
      }
      const source = s.exams.find((e) => e.id === contentId);
      if (!source || source.generated)
        fail("Không nhân bản đề riêng bài giao.");
      if (
        source.sections.some((section) =>
          section.questionIds.some((qid) => {
            const q = s.questions.find((q) => q.id === qid);
            return (
              q?.removed || s.groups.find((g) => g.id === q?.groupId)?.removed
            );
          }),
        )
      )
        fail("Đề chứa câu/nhóm bị gỡ. Chưa tạo bản sao (OPEN-27).");
      const copy = {
        ...structuredClone(source),
        id: id("exam"),
        title: `${source.title} — bản sao`,
        status: "DRAFT",
        reviewed: false,
      };
      s.exams.push(copy);
      return { id: copy.id };
    },
    saveGrammar({ pointId, versionId, values }) {
      cm();
      let point = s.grammar.find((g) => g.id === pointId);
      if (
        !["N5", "N4"].includes(values.level) ||
        !Number.isFinite(Number(values.order))
      )
        fail("Cần cấp và số thứ tự bài.");
      if (!point) {
        point = {
          id: id("grammar"),
          level: values.level,
          order: Number(values.order),
          title: values.structure,
          versions: [],
        };
        s.grammar.push(point);
      }
      let version = point.versions.find((v) => v.id === versionId);
      if (version && version.status !== "DRAFT")
        fail("Phiên bản đã đăng chỉ đọc.");
      if (!version) {
        version = point.versions.find((v) => v.status === "DRAFT");
        if (!version) {
          version = {
            id: id("version"),
            version: Math.max(0, ...point.versions.map((v) => v.version)) + 1,
            status: "DRAFT",
            ownerId: s.userId,
          };
          point.versions.push(version);
        }
      }
      Object.assign(point, {
        level: values.level,
        order: Number(values.order),
        title: values.structure,
      });
      Object.assign(version, {
        structure: values.structure,
        explanation: values.explanation,
        examples: values.examples,
        exercises: values.exercises,
        source: values.source,
      });
      return { id: point.id, versionId: version.id };
    },
    newGrammarVersion(pointId) {
      cm();
      const point = s.grammar.find((g) => g.id === pointId);
      if (!point) fail("Điểm không tồn tại.");
      const existing = point.versions.find((v) => v.status === "DRAFT");
      if (existing) return { id: point.id, versionId: existing.id };
      const old = point.versions.at(-1);
      const version = {
        ...structuredClone(old),
        id: id("version"),
        version: old.version + 1,
        status: "DRAFT",
        reviewed: false,
        ownerId: s.userId,
      };
      point.versions.push(version);
      return { id: point.id, versionId: version.id };
    },
    publishGrammar({ pointId, versionId }) {
      cm();
      const point = s.grammar.find((g) => g.id === pointId);
      const version = point?.versions.find((v) => v.id === versionId);
      if (!version || version.status !== "DRAFT")
        fail("Chỉ đăng phiên bản DRAFT.");
      if (
        !version.structure?.trim() ||
        !version.explanation?.trim() ||
        !version.source?.trim() ||
        !version.examples?.some((e) => e.text?.trim() && e.reading?.trim()) ||
        version.exercises?.length < 2
      )
        fail(
          "Cần cấu trúc, giải thích, nguồn, ví dụ furigana và ít nhất 2 bài tập.",
        );
      for (const q of version.exercises)
        validateQuestion(
          { ...q, level: point.level, section: 0, source: version.source },
          null,
        );
      point.versions
        .filter((v) => ["PUBLISHED", "HIDDEN"].includes(v.status))
        .forEach((v) => (v.status = "ARCHIVED"));
      Object.assign(version, {
        status: "PUBLISHED",
        reviewed: false,
        publishedAt: now(),
      });
      log("PUBLISH_GRAMMAR", version.id);
    },
    transitionContent({ kind, contentId, action, pointId }) {
      cm();
      let collection = s.exams;
      let target = collection.find((e) => e.id === contentId);
      if (kind === "grammar") {
        const point = s.grammar.find((g) => g.id === pointId);
        collection = point?.versions || [];
        target = collection.find((v) => v.id === contentId);
      }
      if (!target) fail("Nội dung không tồn tại.", "unavailable");
      if (action === "delete") {
        if (target.status !== "DRAFT") fail("Chỉ xóa bản nháp.");
        collection.splice(collection.indexOf(target), 1);
      } else if (action === "archive") {
        if (target.status !== "PUBLISHED") fail("Chỉ lưu trữ PUBLISHED.");
        target.status = "ARCHIVED";
        log("ARCHIVE", target.id);
      } else fail("Thao tác không hợp lệ.");
    },
  };
}
