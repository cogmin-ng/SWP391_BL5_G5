export const MOCK_NOW = "2026-12-09T13:00:00Z";
export const scenarios = [
  { id: "guest", label: "Guest — xem thử", userId: null },
  { id: "learner", label: "Learner — có tiến độ", userId: "learner" },
  { id: "teacher", label: "Teacher — học và dạy", userId: "teacher" },
  { id: "content", label: "Content Manager", userId: "cm" },
  { id: "admin", label: "Admin", userId: "admin" },
  {
    id: "force-password",
    label: "Nhân sự đổi mật khẩu lần đầu",
    userId: "staff-new",
  },
  {
    id: "pending-deletion",
    label: "Cổng tài khoản chờ xóa",
    userId: "pending",
  },
  { id: "suspended", label: "Teacher bị tạm ngưng", userId: "teacher" },
  { id: "empty", label: "Learner — chưa có hoạt động", userId: "learner" },
  {
    id: "hidden-assignment",
    label: "Learner — bài giao dùng đề bị gỡ",
    userId: "learner",
  },
  {
    id: "removed-grammar",
    label: "Learner — bộ ngữ pháp bị gỡ hết",
    userId: "learner",
  },
  { id: "full-class", label: "Learner — lớp đủ 50 người", userId: "learner" },
  { id: "blocked", label: "Learner — bị xóa khỏi lớp", userId: "learner" },
  { id: "question-flag", label: "Admin — câu/nhóm bị gỡ", userId: "admin" },
];
export const failureModes = [
  "ready",
  "loading",
  "empty",
  "error",
  "forbidden",
  "unavailable",
  "conflict",
];
