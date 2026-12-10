import { pronunciation } from "../fixtures/resources.mock.js";
export function managementActions(ctx) {
  const { s, need, fail, id, log, notify, now } = ctx;
  function reportAllowed(r, a) {
    return a.role === "Content Manager"
      ? ["kanji", "word", "feedback"].includes(r.targetType)
      : a.role === "Admin" &&
          ["question", "group", "exam", "grammar"].includes(r.targetType);
  }
  return {
    notifications() {
      const a = need();
      return s.failure === "empty"
        ? []
        : s.notifications.filter((n) => n.userId === a.id);
    },
    markRead(notificationId) {
      const a = need();
      const n = s.notifications.find(
        (n) => n.id === notificationId && n.userId === a.id,
      );
      if (!n) fail("Thông báo không khả dụng.", "forbidden");
      n.read = true;
    },
    sendReport({ targetType, targetId, description }) {
      const a = need(
        targetType === "feedback" ? undefined : ["Learner", "Teacher"],
      );
      if (!description.trim()) fail("Nhập nội dung mô tả.");
      if (targetType !== "feedback") {
        if (
          !["kanji", "word", "question", "exam", "grammar"].includes(targetType)
        )
          fail("Loại nội dung không hỗ trợ báo lỗi.");
        const exists =
          targetType === "grammar"
            ? s.grammar.some((g) => g.id === targetId && ctx.currentGrammar(g))
            : targetType === "exam"
              ? s.exams.some(
                  (e) => e.id === targetId && e.status === "PUBLISHED",
                ) ||
                s.attempts.some(
                  (t) => t.userId === a.id && t.examId === targetId,
                )
              : targetType === "question"
                ? s.attempts.some(
                    (t) =>
                      t.userId === a.id &&
                      t.questions.some((q) => q.id === targetId),
                  )
                : s.items.some(
                    (i) => i.id === targetId && i.kind === targetType,
                  );
        if (!exists) fail("Không truy cập được nội dung nguồn.", "forbidden");
        if (
          s.reports.some(
            (r) =>
              r.userId === a.id &&
              r.targetId === targetId &&
              r.targetType === targetType &&
              r.status === "OPEN",
          )
        )
          fail("Bạn đã có một báo lỗi OPEN cho nội dung này.");
      }
      const r = {
        id: id("report"),
        userId: a.id,
        targetType,
        targetId,
        description,
        status: "OPEN",
        createdAt: now(),
      };
      s.reports.push(r);
      return r;
    },
    reports() {
      const a = need(["Content Manager", "Admin"]);
      return s.failure === "empty"
        ? []
        : s.reports.filter((r) => reportAllowed(r, a));
    },
    resolveReport({ reportId, status, note }) {
      const a = need(["Content Manager", "Admin"]);
      const r = s.reports.find((r) => r.id === reportId);
      if (!r || !reportAllowed(r, a))
        fail("Không có quyền xử lý báo lỗi này.", "forbidden");
      if (r.status !== "OPEN") fail("Báo lỗi đã được xử lý.", "conflict");
      if (!note.trim() || !["RESOLVED", "DISMISSED"].includes(status))
        fail("Cần ghi chú xử lý.");
      if (status === "RESOLVED" && r.targetType !== "feedback") {
        const fixed = ["kanji", "word"].includes(r.targetType)
          ? s.history.some(
              (h) => h.itemId === r.targetId && h.createdAt >= r.createdAt,
            )
          : r.targetType === "grammar"
            ? s.grammar
                .find((g) => g.id === r.targetId)
                ?.versions.some((v) => v.status === "HIDDEN")
            : r.targetType === "exam"
              ? s.exams.find((e) => e.id === r.targetId)?.status === "HIDDEN"
              : s.questions.find((q) => q.id === r.targetId)?.removed;
        if (!fixed) fail("Nội dung chưa được sửa/gỡ; giữ OPEN.");
      }
      Object.assign(r, { status, note, resolvedAt: now() });
      notify(r.userId, `Báo lỗi/góp ý đã xử lý: ${note}`, "/notifications");
    },
    teacherDirectory() {
      return s.applications
        .filter((r) => r.status === "APPROVED")
        .map((r) => ({
          id: r.userId,
          name: s.accounts.find((a) => a.id === r.userId)?.name,
          ...Object.fromEntries(r.publicFields.map((k) => [k, r[k]])),
        }));
    },
    teacherApplication() {
      const a = need(["Learner", "Teacher"]);
      return s.applications.filter((r) => r.userId === a.id).at(-1) || null;
    },
    submitApplication(values) {
      const a = need(["Learner"]);
      const old = s.applications.filter((r) => r.userId === a.id).at(-1);
      if (old && old.status !== "REJECTED")
        fail(
          old.status === "WITHDRAWN"
            ? "Nộp lại sau rút đơn chưa được chốt (OPEN-04)."
            : "Bạn đã có đơn đang chờ hoặc quyền giáo viên.",
        );
      if (
        ["experience", "certificate", "specialty", "region", "contact"].some(
          (k) => !values[k]?.trim(),
        )
      )
        fail("Bổ sung thông tin hồ sơ giáo viên.");
      const r = {
        ...values,
        id: id("application"),
        userId: a.id,
        status: "PENDING",
        previousReason: old?.reason || "",
        createdAt: now(),
      };
      s.applications.push(r);
    },
    withdrawApplication(applicationId) {
      const a = need(["Learner"]);
      const r = s.applications.find(
        (r) => r.id === applicationId && r.userId === a.id,
      );
      if (!r || r.status !== "PENDING") fail("Chỉ rút đơn PENDING.");
      r.status = "WITHDRAWN";
    },
    adminData() {
      need(["Admin"]);
      return {
        accounts: s.accounts.map(ctx.publicUser),
        applications: s.applications.map((r) => ({
          ...r,
          name: s.accounts.find((a) => a.id === r.userId)?.name,
        })),
        audit: s.audit.filter(
          (r) => Date.parse(r.createdAt) >= Date.parse(now()) - 180 * 86400000,
        ),
      };
    },
    changeAccount({ accountId, action }) {
      const a = need(["Admin"]);
      const target = s.accounts.find((a) => a.id === accountId);
      if (!target) fail("Tài khoản không tồn tại.");
      if (action === "deactivate") {
        if (target.id === a.id) fail("Không thể tự vô hiệu hóa mình.");
        if (target.status !== "ACTIVE") fail("Chỉ vô hiệu hóa ACTIVE.");
        if (
          target.role === "Admin" &&
          s.accounts.filter((x) => x.role === "Admin" && x.status === "ACTIVE")
            .length <= 1
        )
          fail("Phải giữ Admin ACTIVE cuối cùng.");
        target.status = "INACTIVE";
      } else if (action === "activate") {
        if (target.status !== "INACTIVE") fail("Chỉ kích hoạt lại INACTIVE.");
        target.status = "ACTIVE";
      } else if (action === "unlock") {
        target.failedAttempts = 0;
        target.lockedUntil = null;
      } else fail("Thao tác không hợp lệ.");
      log(action.toUpperCase(), target.id);
    },
    changeTeacher({ applicationId, action, reason = "" }) {
      need(["Admin"]);
      const r = s.applications.find((r) => r.id === applicationId);
      if (!r) fail("Đơn không tồn tại.");
      const a = s.accounts.find((a) => a.id === r.userId);
      if (["reject", "suspend"].includes(action) && !reason.trim())
        fail("Lý do là bắt buộc.");
      const transitions = {
        approve: ["PENDING", "APPROVED"],
        reject: ["PENDING", "REJECTED"],
        suspend: ["APPROVED", "SUSPENDED"],
        restore: ["SUSPENDED", "APPROVED"],
      };
      const transition = transitions[action];
      if (!transition || r.status !== transition[0])
        fail("Trạng thái đã thay đổi.", "conflict");
      r.status = transition[1];
      r.reason = reason;
      if (["approve", "restore"].includes(action)) {
        a.role = "Teacher";
        a.teacherState = "APPROVED";
      }
      if (action === "suspend") {
        a.teacherState = "SUSPENDED";
        for (const c of s.classes.filter((c) => c.ownerId === a.id)) {
          c.status = "ARCHIVED";
          for (const assignment of s.assignments.filter(
            (x) => x.classId === c.id && x.status === "OPEN",
          )) {
            assignment.status = "CLOSED";
            s.submissions
              .filter(
                (x) =>
                  x.assignmentId === assignment.id && x.status !== "SUBMITTED",
              )
              .forEach((x) => (x.status = "MISSED"));
          }
        }
      }
      log(action.toUpperCase(), r.id, reason);
      notify(
        a.id,
        `Trạng thái giáo viên: ${r.status}. ${reason}`,
        "/teacher-application",
      );
    },
    moderationData() {
      need(["Admin"]);
      return {
        exams: s.exams.filter((e) => !e.generated),
        grammar: s.grammar.flatMap((g) =>
          g.versions.map((v) => ({
            ...v,
            pointId: g.id,
            title: g.title,
            level: g.level,
          })),
        ),
        questions: s.questions,
        groups: s.groups,
      };
    },
    moderate({ kind, contentId, action, reason = "" }) {
      need(["Admin"]);
      if (["hide", "flag"].includes(action) && !reason.trim())
        fail("Cần lý do gỡ nội dung.");
      let target, point;
      if (kind === "exam")
        target = s.exams.find((e) => e.id === contentId && !e.generated);
      else if (kind === "grammar") {
        point = s.grammar.find((g) =>
          g.versions.some((v) => v.id === contentId),
        );
        target = point?.versions.find((v) => v.id === contentId);
      } else
        target = (kind === "group" ? s.groups : s.questions).find(
          (q) => q.id === contentId,
        );
      if (!target) fail("Đối tượng không khả dụng.");
      if (["question", "group"].includes(kind)) {
        if (!["flag", "unflag"].includes(action))
          fail("Câu/nhóm chỉ đặt hoặc bỏ cờ bị gỡ.");
        target.removed = action === "flag";
        target.reason = reason;
      } else if (action === "review") {
        if (target.status !== "PUBLISHED") fail("Chỉ hậu kiểm PUBLISHED.");
        target.reviewed = true;
      } else if (action === "hide") {
        if (target.status !== "PUBLISHED") fail("Chỉ gỡ PUBLISHED.");
        target.status = "HIDDEN";
        target.reason = reason;
      } else if (action === "restore") {
        if (
          target.status !== "HIDDEN" ||
          point?.versions.some(
            (v) =>
              v.version > target.version &&
              ["PUBLISHED", "ARCHIVED"].includes(v.status),
          )
        )
          fail("Không khôi phục phiên bản cũ đã được thay thế.");
        target.status = "PUBLISHED";
      } else fail("Thao tác không hợp lệ.");
      log(action.toUpperCase(), target.id, reason);
      notify(
        target.ownerId || "cm",
        `Nội dung ${target.id}: ${action}. ${reason}`,
        kind === "grammar" ? "/content/grammar" : "/content/exams",
      );
      if (kind === "exam" && action === "hide")
        for (const assignment of s.assignments.filter(
          (a) => a.examId === target.id && a.status === "OPEN",
        ))
          notify(
            s.classes.find((c) => c.id === assignment.classId).ownerId,
            "Đề trong bài giao bị gỡ; bạn quyết định có đóng bài. ",
            `/teacher/classes/${assignment.classId}/assignments/${assignment.id}`,
          );
    },
    pronunciationData() {
      need(["Learner", "Teacher"]);
      return pronunciation.map((guide) => ({ ...guide, hasPreview: guide.examples.length >= 2 }));
    },
    previewPronunciation({ guideId, answer }) {
      need(["Learner", "Teacher"]);
      const guide = pronunciation.find((entry) => entry.id === guideId);
      if (!guide?.examples.some((entry) => entry.text === answer)) {
        fail("Chọn một từ trong bài nghe mẫu.");
      }
      return { passed: answer === guide.examples[1]?.text };
    },
    listResources() {
      need(["Content Manager"]);
      return s.resources;
    },
    saveResource(values) {
      need(["Content Manager"]);
      if (
        !values.title?.trim() ||
        !values.source?.trim() ||
        !/^https?:\/\//.test(values.url)
      )
        fail("Cần tên, nguồn và liên kết HTTP(S).");
      const r = s.resources.find((r) => r.id === values.id);
      if (r) Object.assign(r, values);
      else s.resources.push({ ...values, id: id("resource") });
    },
    removeResource(resourceId) {
      need(["Content Manager"]);
      s.resources = s.resources.filter((r) => r.id !== resourceId);
    },
  };
}
