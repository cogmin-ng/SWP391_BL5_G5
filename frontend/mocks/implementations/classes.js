import { masteryPercent } from "../../src/features/learning/model/learningContract.js";
export function classActions(ctx) {
  const { s, need, fail, id, now, log, notify } = ctx;
  function owned(classId) {
    const a = need(["Teacher"]);
    if (a.teacherState === "SUSPENDED")
      fail("Quyền giảng dạy đang tạm ngưng.", "forbidden");
    const c = s.classes.find((c) => c.id === classId && c.ownerId === a.id);
    if (!c) fail("Không truy cập được lớp này.", "forbidden");
    return c;
  }
  function member(classId) {
    const a = need(["Learner", "Teacher"]);
    const c = s.classes.find(
      (c) =>
        c.id === classId &&
        c.members.some((m) => m.userId === a.id && m.status === "ACTIVE"),
    );
    if (!c) fail("Bạn không còn là thành viên lớp.", "forbidden");
    return c;
  }
  function closeAssignment(a) {
    if (a.status !== "OPEN") fail("Bài giao đã đóng.", "conflict");
    a.status = "CLOSED";
    s.submissions
      .filter(
        (r) =>
          r.assignmentId === a.id &&
          ["NOT_STARTED", "IN_PROGRESS"].includes(r.status),
      )
      .forEach((r) => (r.status = "MISSED"));
  }
  function preview(code) {
    const a = need(["Learner", "Teacher"]);
    if (code.length !== 6) fail("Mã lớp gồm 6 ký tự.");
    const c = s.classes.find((c) => c.code === code);
    if (!c || c.status !== "ACTIVE")
      fail("Mã không hợp lệ hoặc lớp không nhận học viên.");
    if (c.ownerId === a.id) fail("Không thể tham gia lớp của chính mình.");
    if (c.members.some((m) => m.userId === a.id && m.blocked))
      fail("Bạn đang bị chặn; giáo viên cần bỏ chặn.");
    if (c.members.some((m) => m.userId === a.id && m.status === "ACTIVE"))
      fail("Bạn đã tham gia lớp.");
    if (c.members.filter((m) => m.status === "ACTIVE").length >= 50)
      fail("Lớp đã đủ 50 học viên.");
    return c;
  }
  function criteria(assignment) {
    return assignment.type === "grammar"
      ? assignment.itemIds.filter((itemId) => {
          const g = s.grammar.find((g) => g.id === itemId);
          return g && ctx.currentGrammar(g);
        })
      : assignment.itemIds || [];
  }
  function updateAssignments() {
    for (const sub of s.submissions) {
      const a = s.assignments.find((a) => a.id === sub.assignmentId);
      if (a.status !== "OPEN" || ["SUBMITTED", "MISSED"].includes(sub.status))
        continue;
      if (a.type === "exam") {
        const attempt = s.attempts
          .filter(
            (t) =>
              t.userId === sub.userId &&
              t.examId === a.examId &&
              t.mode === "mock" &&
              t.status === "SUBMITTED" &&
              t.startedAt >= a.createdAt &&
              t.submittedAt <= now(),
          )
          .sort((x, y) => x.startedAt.localeCompare(y.startedAt))[0];
        if (attempt) {
          sub.status = "SUBMITTED";
          sub.attemptId = attempt.id;
          sub.score = attempt.result.total;
          sub.submittedAt = attempt.submittedAt;
          sub.isLate = attempt.submittedAt > a.deadline;
        }
      } else {
        const effective = criteria(a);
        if (!effective.length) continue;
        const results = s.activity.filter(
          (r) =>
            r.userId === sub.userId &&
            r.passed &&
            r.createdAt >= a.createdAt &&
            (a.type === "grammar"
              ? r.activity === "grammar"
              : r.activity === "writing"),
        );
        if (
          effective.every((itemId) => results.some((r) => r.itemId === itemId))
        ) {
          sub.status = "SUBMITTED";
          sub.submittedAt = now();
          sub.isLate = sub.submittedAt > a.deadline;
        }
      }
    }
  }
  ctx.ownedClass = owned;
  ctx.memberClass = member;
  ctx.updateAssignments = updateAssignments;
  return {
    teacherSummary() {
      const a = need(["Teacher"]);
      if (a.teacherState === "SUSPENDED")
        fail("Quyền giảng dạy đang tạm ngưng.", "forbidden");
      const ownedIds = s.classes
        .filter((c) => c.ownerId === a.id)
        .map((c) => c.id);
      const open = s.assignments.filter(
        (a) => ownedIds.includes(a.classId) && a.status === "OPEN",
      );
      return {
        openAssignments: open.length,
        notSubmitted: s.submissions.filter(
          (r) =>
            open.some((a) => a.id === r.assignmentId) &&
            r.status !== "SUBMITTED",
        ).length,
      };
    },
    listClasses(teaching = false) {
      const a = need(["Learner", "Teacher"]);
      if (teaching && a.teacherState === "SUSPENDED")
        fail(
          "Quyền giảng dạy đang tạm ngưng. Bạn vẫn có thể tự học.",
          "forbidden",
        );
      const currentTime = now();
      return s.failure === "empty"
        ? []
        : s.classes
            .filter((c) =>
              teaching
                ? c.ownerId === a.id && a.role === "Teacher"
                : c.members.some(
                    (m) => m.userId === a.id && m.status === "ACTIVE",
                  ),
            )
            .map((c) => {
              // shortcut: show the nearest future deadline until OPEN-15 defines the reminder window.
              const next = teaching ? null : s.assignments
                .filter((assignment) =>
                  assignment.classId === c.id &&
                  assignment.status === "OPEN" &&
                  assignment.deadline > currentTime &&
                  !s.submissions.some((submission) =>
                    submission.assignmentId === assignment.id &&
                    submission.userId === a.id &&
                    submission.status === "SUBMITTED",
                  ),
                )
                .sort((x, y) => x.deadline.localeCompare(y.deadline))[0];
              return {
                ...c,
                memberCount: c.members.filter((m) => m.status === "ACTIVE").length,
                nextAssignment: next && { id: next.id, title: next.title, deadline: next.deadline },
              };
            });
    },
    getClass(classId, teaching = false) {
      const c = teaching ? owned(classId) : member(classId);
      return {
        ...c,
        teacher: ctx.publicUser(s.accounts.find((a) => a.id === c.ownerId)),
        members: teaching
          ? c.members.map((m) => ({
              ...m,
              name:
                s.accounts.find((a) => a.id === m.userId)?.name ||
                "Học viên mẫu",
            }))
          : undefined,
        assignments: s.assignments
          .filter((a) => a.classId === classId)
          .map((a) => ({
            ...a,
            submission: s.submissions.find(
              (r) => r.assignmentId === a.id && r.userId === s.userId,
            ),
          })),
      };
    },
    previewClass(code) {
      const c = preview(code);
      return {
        id: c.id,
        name: c.name,
        memberCount: c.members.filter((m) => m.status === "ACTIVE").length,
      };
    },
    joinClass({ code, consent }) {
      const c = preview(code);
      if (!consent)
        fail(
          "Cần đồng ý chia sẻ bài làm, streak và tỷ lệ thuộc cấp với giáo viên.",
        );
      const m = c.members.find((m) => m.userId === s.userId);
      if (m) m.status = "ACTIVE";
      else
        c.members.push({ userId: s.userId, status: "ACTIVE", blocked: false });
      for (const a of s.assignments.filter(
        (a) => a.classId === c.id && a.status === "OPEN",
      ))
        if (
          !s.submissions.some(
            (r) => r.assignmentId === a.id && r.userId === s.userId,
          )
        )
          s.submissions.push({
            id: `${a.id}-${s.userId}`,
            assignmentId: a.id,
            userId: s.userId,
            status: "NOT_STARTED",
            comment: "",
          });
      return { id: c.id };
    },
    saveClass({ classId, name, description }) {
      const a = need(["Teacher"]);
      if (a.teacherState === "SUSPENDED")
        fail("Quyền giảng dạy đang tạm ngưng.", "forbidden");
      if (classId) {
        const c = owned(classId);
        Object.assign(c, { name, description });
        return { id: c.id };
      }
      const c = {
        id: id("class"),
        name: name || "Lớp chưa đặt tên",
        description,
        ownerId: a.id,
        code: String(s.counter).padStart(6, "0"),
        status: "ACTIVE",
        members: [],
        createdAt: now(),
      };
      s.classes.push(c);
      return { id: c.id };
    },
    changeClass({ classId, action, userId }) {
      const c = action === "leave" ? member(classId) : owned(classId);
      if (action === "leave") {
        c.members.find((m) => m.userId === s.userId).status = "LEFT";
        return;
      }
      if (action === "archive") {
        if (c.status !== "ACTIVE")
          fail("Trạng thái lớp đã thay đổi.", "conflict");
        c.status = "ARCHIVED";
        s.assignments
          .filter((a) => a.classId === c.id && a.status === "OPEN")
          .forEach(closeAssignment);
        log("ARCHIVE_CLASS", c.id);
      } else if (action === "restore") {
        if (c.status !== "ARCHIVED") fail("Lớp không ở trạng thái lưu trữ.");
        c.status = "ACTIVE";
        log("RESTORE_CLASS", c.id);
      } else if (action === "rotate") {
        c.code = String(++s.counter).padStart(6, "0");
      } else if (["remove", "unblock"].includes(action)) {
        const m = c.members.find((m) => m.userId === userId);
        if (!m) fail("Không tìm thấy học viên.");
        if (action === "remove") {
          m.status = "LEFT";
          m.blocked = true;
          notify(userId, "Bạn đã được xóa khỏi lớp.", "/classes");
        } else m.blocked = false;
      } else fail("Thao tác không hợp lệ.");
    },
    getAssignment(assignmentId, teaching = false) {
      const a = s.assignments.find((a) => a.id === assignmentId);
      if (!a) fail("Không tìm thấy bài giao.", "unavailable");
      const c = teaching ? owned(a.classId) : member(a.classId);
      const effective = criteria(a);
      return {
        ...a,
        className: c.name,
        items: (a.itemIds || []).map((itemId) => {
          const item =
            s.items.find((i) => i.id === itemId) ||
            s.grammar.find((g) => g.id === itemId);
          return {
            ...item,
            removed: a.type === "grammar" && !effective.includes(itemId),
            completed: s.activity.some(
              (r) =>
                r.userId === s.userId &&
                r.itemId === itemId &&
                r.passed &&
                r.createdAt >= a.createdAt &&
                (a.type === "grammar"
                  ? r.activity === "grammar"
                  : r.activity === "writing"),
            ),
          };
        }),
        exam: s.exams.find((e) => e.id === a.examId),
        effectiveCriteria: effective,
        submission: s.submissions.find(
          (r) => r.assignmentId === a.id && r.userId === s.userId,
        ),
      };
    },
    beginAssignment(assignmentId) {
      const a = s.assignments.find((a) => a.id === assignmentId);
      if (!a) fail("Bài không tồn tại.");
      member(a.classId);
      if (a.status !== "OPEN") fail("Bài đã CLOSED; không nhận kết quả mới.");
      const r = s.submissions.find(
        (r) => r.assignmentId === a.id && r.userId === s.userId,
      );
      if (r?.status === "NOT_STARTED") r.status = "IN_PROGRESS";
      return a;
    },
    saveDeadline({ assignmentId, deadline }) {
      const a = s.assignments.find((a) => a.id === assignmentId);
      if (!a) fail("Bài không tồn tại.");
      owned(a.classId);
      if (a.status !== "OPEN") fail("Chỉ sửa hạn bài OPEN.", "conflict");
      if (!Number.isFinite(Date.parse(deadline)) || deadline <= now())
        fail("Hạn mới phải ở tương lai.");
      a.deadline = deadline;
    },
    closeAssignment(assignmentId) {
      const a = s.assignments.find((a) => a.id === assignmentId);
      if (!a) fail("Bài không tồn tại.");
      owned(a.classId);
      closeAssignment(a);
      log("CLOSE_ASSIGNMENT", a.id);
    },
    assignmentOptions() {
      need(["Teacher"]);
      return {
        classes: s.classes.filter(
          (c) => c.ownerId === s.userId && c.status === "ACTIVE",
        ),
        items: s.items.filter(
          (i) => ["kana", "kanji"].includes(i.kind) && i.group !== "combined",
        ),
        grammar: s.grammar.filter((g) => ctx.currentGrammar(g)),
        exams: s.exams.filter((e) => e.status === "PUBLISHED" && !e.generated),
      };
    },
    createAssignment({
      classId,
      title,
      type,
      itemIds,
      examId,
      deadline,
      level,
      counts,
    }) {
      const c = owned(classId);
      if (c.status !== "ACTIVE") fail("Không giao bài cho lớp ARCHIVED.");
      if (
        !title.trim() ||
        !Number.isFinite(Date.parse(deadline)) ||
        deadline <= now()
      )
        fail("Nhập tên bài và hạn nộp tương lai.");
      let generated;
      if (type === "generated") {
        const sections = ctx.generateSections(level, counts);
        generated = {
          id: id("generated-exam"),
          title,
          level,
          type: "shortened",
          generated: true,
          status: "PUBLISHED",
          sections,
        };
        examId = generated.id;
        type = "exam";
      }
      if (
        type === "exam" &&
        !generated &&
        !s.exams.some(
          (e) => e.id === examId && e.status === "PUBLISHED" && !e.generated,
        )
      )
        fail("Chọn đề đang PUBLISHED.");
      if (!["exam", "characters", "grammar"].includes(type))
        fail("Loại bài không hợp lệ.");
      if (
        type !== "exam" &&
        (!itemIds?.length ||
          itemIds.some((itemId) =>
            type === "grammar"
              ? !s.grammar.some((g) => g.id === itemId && ctx.currentGrammar(g))
              : !s.items.some(
                  (i) =>
                    i.id === itemId &&
                    ["kana", "kanji"].includes(i.kind) &&
                    i.group !== "combined",
                ),
          ))
      )
        fail("Chọn bộ mục hợp lệ.");
      if (generated) s.exams.push(generated);
      const a = {
        id: id("assignment"),
        classId,
        title,
        type,
        itemIds,
        examId,
        deadline,
        createdAt: now(),
        status: "OPEN",
      };
      s.assignments.push(a);
      for (const m of c.members.filter((m) => m.status === "ACTIVE")) {
        s.submissions.push({
          id: `${a.id}-${m.userId}`,
          assignmentId: a.id,
          userId: m.userId,
          status: "NOT_STARTED",
          comment: "",
        });
        notify(m.userId, `Bài giao mới: ${title}`, `/assignments/${a.id}`);
      }
      return { id: a.id };
    },
    getGradebook(classId, assignmentId = "") {
      const c = owned(classId);
      return s.submissions
        .filter(
          (r) =>
            s.assignments.some(
              (a) => a.id === r.assignmentId && a.classId === c.id,
            ) &&
            (!assignmentId || r.assignmentId === assignmentId),
        )
        .map((r) => {
          const a = s.accounts.find((a) => a.id === r.userId);
          const m = c.members.find((m) => m.userId === r.userId);
          return {
            ...r,
            name:
              a?.status === "DELETED"
                ? "Học viên đã xóa tài khoản"
                : a?.name || "Học viên mẫu",
            left: m?.status !== "ACTIVE",
            assignmentTitle: s.assignments.find((a) => a.id === r.assignmentId)
              ?.title,
            streak: a?.streak || 0,
            mastery: masteryPercent(
              s.items.filter((i) => i.level === (a?.settings?.level || "N5")),
              s.progress[r.userId] || {},
            ),
          };
        });
    },
    saveComment({ submissionId, comment }) {
      const sub = s.submissions.find((r) => r.id === submissionId);
      const a = sub && s.assignments.find((a) => a.id === sub.assignmentId);
      if (!a) fail("Không tìm thấy bài làm.");
      owned(a.classId);
      sub.comment = comment;
    },
  };
}
