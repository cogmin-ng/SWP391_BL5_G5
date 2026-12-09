import { addDays, vietnamDay } from "../../src/shared/utils/formatDate.js";
export function authActions(ctx) {
  const { s, need, fail, id, log, now } = ctx;
  const passwordValid = (p) =>
    typeof p === "string" &&
    p.length >= 8 &&
    /[A-Za-z]/.test(p) &&
    /\d/.test(p);
  const emailValid = (e) =>
    typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  function login(email, password, google = false) {
    const a = s.accounts.find(
      (a) => a.email.toLowerCase() === email.toLowerCase(),
    );
    if (a?.lockedUntil && a.lockedUntil > now())
      fail("Tài khoản đang khóa tạm. Thử lại sau 15 phút.");
    if (!a || (!google && (!a.password || a.password !== password))) {
      if (a) {
        a.failedAttempts++;
        if (a.failedAttempts >= 5)
          a.lockedUntil = new Date(Date.parse(now()) + 900000).toISOString();
      }
      fail("Email hoặc mật khẩu không đúng.");
    }
    if (google && !["Learner", "Teacher"].includes(a.role))
      fail("Tài khoản nhân sự chỉ đăng nhập bằng mật khẩu.");
    if (["INACTIVE", "DELETED"].includes(a.status))
      fail("Không thể đăng nhập tài khoản này.");
    if (
      a.status === "PENDING_DELETION" &&
      Date.parse(a.deletionAt) + 30 * 86400000 <= Date.parse(now())
    ) {
      a.status = "DELETED";
      fail("Không thể đăng nhập tài khoản này.");
    }
    a.failedAttempts = 0;
    if (google) {
      if (!a.verified) a.password = null;
      a.verified = true;
    }
    s.userId = a.id;
    return ctx.publicUser(a);
  }
  return {
    login,
    logout() {
      s.userId = null;
    },
    googleLogin(email, { deferNewSession = false } = {}) {
      if (!emailValid(email))
        fail("Nhập email hợp lệ để mô phỏng kết quả Google.");
      if (
        !s.accounts.some((a) => a.email.toLowerCase() === email.toLowerCase())
      ) {
        const a = {
          ...structuredClone(s.accounts[0]),
          id: id("user"),
          email,
          name: "Người học Google",
          password: null,
          verified: true,
          xp: 0,
          streak: 0,
          bestStreak: 0,
          badges: [],
          lastPracticeDay: null,
        };
        s.accounts.push(a);
        s.progress[a.id] = {};
        if (deferNewSession) return null;
      }
      return login(email, null, true);
    },
    register({ name, email, password }) {
      if (!name.trim() || !emailValid(email) || !passwordValid(password))
        fail(
          "Nhập họ tên, email hợp lệ và mật khẩu ít nhất 8 ký tự có chữ và số.",
        );
      if (s.accounts.some((a) => a.email.toLowerCase() === email.toLowerCase()))
        fail("Email đã được sử dụng.");
      const a = {
        ...structuredClone(s.accounts[0]),
        id: id("user"),
        name: name.trim(),
        email,
        role: "Learner",
        password,
        status: "ACTIVE",
        xp: 0,
        streak: 0,
        bestStreak: 0,
        lastPracticeDay: null,
        badges: [],
        verified: false,
      };
      delete a.lockedUntil;
      s.accounts.push(a);
      s.progress[a.id] = {};
      return {
        user: ctx.publicUser(a),
      };
    },
    requestOtp(email) {
      if (!emailValid(email)) fail("Nhập email hợp lệ.");
      const generation = (s.otp?.generation || 0) + 1;
      s.otp = {
        email,
        code: generation % 2 ? "012345" : "654321",
        generation,
        expiresAt: new Date(Date.parse(now()) + 600000).toISOString(),
        attempts: 0,
      };
      return {
        message:
          "Nếu tài khoản phù hợp, mã khôi phục sẽ được gửi. Bản mẫu không gửi email.",
      };
    },
    resetPassword({ code, password }) {
      if (!s.otp || s.otp.expiresAt <= now() || s.otp.attempts > 5)
        fail("Mã đã hết hạn hoặc bị hủy. Hãy yêu cầu mã mới.");
      if (!/^\d{6}$/.test(code) || code !== s.otp.code) {
        s.otp.attempts++;
        fail("Mã không hợp lệ hoặc đã hết hạn.");
      }
      if (!passwordValid(password)) fail("Mật khẩu từ 8 ký tự, có chữ và số.");
      const a = s.accounts.find(
        (a) => a.email.toLowerCase() === s.otp.email.toLowerCase(),
      );
      if (!a) fail("Mã không hợp lệ hoặc đã hết hạn.");
      a.password = password;
      a.verified = true;
      s.otp = null;
      s.userId = null;
    },
    changePassword({ current, password }) {
      const a = need(undefined, true);
      if (a.status !== "ACTIVE")
        fail("Hãy hủy yêu cầu xóa trước khi đổi mật khẩu.");
      if (a.password && current !== a.password)
        fail("Mật khẩu hiện tại không đúng.");
      if (!passwordValid(password)) fail("Mật khẩu từ 8 ký tự, có chữ và số.");
      a.password = password;
      a.forcePassword = false;
    },
    saveSettings(values) {
      const a = need(["Learner", "Teacher"]);
      if (
        !["Nhập môn", "N5", "N4"].includes(values.level) ||
        !Number.isInteger(Number(values.goal)) ||
        values.goal < 1 ||
        values.goal > 20
      )
        fail("Cấp học hợp lệ; mục tiêu là số nguyên từ 1 đến 20.");
      if (values.name !== undefined && !values.name.trim())
        fail("Họ tên không được để trống.");
      a.settings = { ...a.settings, ...values, goal: Number(values.goal) };
      if (values.name) a.name = values.name.trim();
      if (values.avatar) a.avatar = values.avatar;
      return ctx.publicUser(a);
    },
    requestDeletion() {
      const a = need();
      if (
        a.role === "Teacher" &&
        s.classes.some((c) => c.ownerId === a.id && c.status === "ACTIVE")
      )
        fail("Hãy lưu trữ mọi lớp ACTIVE trước khi yêu cầu xóa.");
      if (
        a.role === "Admin" &&
        s.accounts.filter((x) => x.role === "Admin" && x.status === "ACTIVE")
          .length <= 1
      )
        fail("Không thể xóa Admin ACTIVE cuối cùng.");
      a.status = "PENDING_DELETION";
      a.deletionAt = now();
      s.userId = null;
      return { deletionDay: addDays(vietnamDay(now()), 30) };
    },
    cancelDeletion() {
      const a = need(undefined, true);
      if (
        a.status !== "PENDING_DELETION" ||
        Date.parse(a.deletionAt) + 30 * 86400000 <= Date.parse(now())
      )
        fail("Yêu cầu không còn khả dụng.");
      a.status = "ACTIVE";
      delete a.deletionAt;
    },
    exportLearning() {
      const a = need(["Learner", "Teacher"]);
      return {
        account: { id: a.id, name: a.name },
        progress: s.progress[a.id] || {},
        activity: s.activity.filter((x) => x.userId === a.id),
      };
    },
    createStaff({ name, email, password, role }) {
      need(["Admin"]);
      if (
        !["Content Manager", "Admin"].includes(role) ||
        !name.trim() ||
        !emailValid(email) ||
        !passwordValid(password)
      )
        fail("Thông tin nhân sự không hợp lệ.");
      if (s.accounts.some((a) => a.email.toLowerCase() === email.toLowerCase()))
        fail("Email đã được sử dụng.");
      const a = {
        id: id("staff"),
        name,
        email,
        password,
        role,
        status: "ACTIVE",
        forcePassword: true,
        verified: false,
        failedAttempts: 0,
      };
      s.accounts.push(a);
      log("CREATE_STAFF", a.id);
      return ctx.publicUser(a);
    },
  };
}
