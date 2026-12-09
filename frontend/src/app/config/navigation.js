import {
  Activity, BookOpen, ClipboardCheck, ClipboardList, FileClock, FilePlus2,
  FileQuestion, FileText, FolderOpen, GraduationCap, House, Languages,
  LayoutDashboard, LibraryBig, ListTree, MessageSquareWarning, Mic,
  Puzzle, RotateCcw, Search, ShieldCheck, UserPlus, Users,
} from "lucide-react";

const item = (to, label, icon, { end = false, shortcut = false } = {}) => ({
  to, label, icon, end, shortcut,
});
const group = (label, ...items) => ({ label, items });

export function navigationFor(user, family) {
  if (user?.role === "Teacher" && user.teacherState === "SUSPENDED") return [];
  if (family === "teacher")
    return [
      group("Giảng dạy",
        item("/teacher", "Tổng quan giảng dạy", LayoutDashboard, { end: true }),
        item("/teacher/classes", "Lớp giảng dạy", Users, { shortcut: true }),
        item("/teacher/assignments/new", "Giao bài", FilePlus2, { shortcut: true }),
        item("/teacher/gradebook", "Bảng điểm", ClipboardCheck),
        item("/teacher/team-game", "Đấu nhóm", Puzzle),
      ),
    ];
  if (user?.role === "Content Manager")
    return [
      group("Nội dung",
        item("/content", "Tổng quan nội dung", LayoutDashboard, { end: true }),
        item("/content/dictionary", "Dữ liệu từ điển", LibraryBig),
        item("/content/topics", "Chủ đề", ListTree),
        item("/content/questions", "Ngân hàng câu hỏi", FileQuestion, { shortcut: true }),
        item("/content/exams", "Đề thi", FileText, { shortcut: true }),
        item("/content/grammar", "Ngữ pháp", BookOpen),
      ),
      group("Vận hành",
        item("/reports", "Báo lỗi & góp ý", MessageSquareWarning),
        item("/resources", "Tài nguyên", FolderOpen),
      ),
    ];
  if (user?.role === "Admin")
    return [
      group("Quản trị",
        item("/admin", "Tổng quan quản trị", LayoutDashboard, { end: true }),
        item("/admin/accounts", "Tài khoản", Users, { shortcut: true }),
        item("/admin/teachers", "Đơn & giáo viên", GraduationCap),
        item("/admin/moderation", "Hậu kiểm nội dung", ShieldCheck, { shortcut: true }),
        item("/reports", "Báo lỗi nội dung", MessageSquareWarning),
        item("/admin/audit", "Nhật ký", FileClock),
      ),
    ];
  return [
    group("Tự học",
      item("/dashboard", "Hôm nay của bạn", House),
      item("/kana", "Bảng chữ Kana", Languages),
      item("/dictionary", "Tra cứu", Search, { shortcut: true }),
      item("/topics", "Chặng học", ListTree),
      item("/grammar", "Ngữ pháp", BookOpen),
      item("/pronunciation", "Phát âm", Mic),
    ),
    group("Luyện tập",
      item("/review", "Ôn tập hôm nay", RotateCcw, { shortcut: true }),
      item("/quiz", "Quiz", ClipboardList),
      item("/exams", "Đề JLPT", FileText),
      item("/kana-game", "Trò chơi Kana", Puzzle),
      item("/progress", "Tiến độ", Activity),
    ),
    group("Lớp học",
      item("/classes", "Lớp đang tham gia", Users),
      item("/teachers", "Tìm giáo viên", GraduationCap),
      ...(user?.role === "Learner"
        ? [item("/teacher-application", "Đăng ký giáo viên", UserPlus)]
        : []),
    ),
  ];
}

export { homeFor } from "../../shared/utils/roleHome.js";

