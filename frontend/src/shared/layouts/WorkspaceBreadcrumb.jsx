import { ChevronRight, House } from "lucide-react";
import { generatePath, Link, matchPath, useLocation } from "react-router-dom";
import styles from "./RoleLayout.module.css";

const routes = [
  ["/words/:id", "Chi tiết từ vựng", "/dictionary"],
  ["/characters/:id", "Chi tiết chữ", "/kana"],
  ["/writing/:id", "Luyện viết", "/dictionary"],
  ["/quiz/session", "Làm quiz", "/quiz"],
  ["/quiz/result", "Kết quả quiz", "/quiz"],
  ["/grammar/:id", "Bài ngữ pháp", "/grammar"],
  ["/exams/:id", "Thông tin đề", "/exams"],
  ["/exam/session", "Làm đề", "/exams"],
  ["/exam/result", "Kết quả làm đề", "/exams"],
  ["/exam/history", "Lịch sử làm đề", "/exams"],
  ["/teachers/:id", "Hồ sơ giáo viên", "/teachers"],
  ["/classes/:id", "Chi tiết lớp", "/classes"],
  ["/assignments/:id", "Chi tiết bài giao", "/classes"],
  ["/teacher/classes/:id", "Chi tiết lớp", "/teacher/classes"],
  ["/teacher/classes/:id/assignments", "Bài giao", "/teacher/classes", [
    ["/teacher/classes/:id", "Tổng quan lớp"],
  ]],
  ["/teacher/classes/:id/gradebook", "Bảng điểm", "/teacher/classes", [
    ["/teacher/classes/:id", "Tổng quan lớp"],
  ]],
  ["/teacher/classes/:classId/assignments/new", "Giao bài mới", "/teacher/classes", [
    ["/teacher/classes/:classId", "Tổng quan lớp"],
    ["/teacher/classes/:classId/assignments", "Bài giao"],
  ]],
  ["/teacher/classes/:classId/assignments/:id", "Chi tiết bài giao", "/teacher/classes", [
    ["/teacher/classes/:classId", "Tổng quan lớp"],
    ["/teacher/classes/:classId/assignments", "Bài giao"],
  ]],
  ["/teacher/assignments/:id", "Chi tiết bài giao", "/teacher/classes"],
  ["/content/dictionary/:id", "Biên tập từ điển", "/content/dictionary"],
  ["/content/questions/:id", "Biên tập câu hỏi", "/content/questions"],
  ["/content/exams/:id", "Biên tập đề", "/content/exams"],
  ["/content/grammar/:id", "Biên tập ngữ pháp", "/content/grammar"],
  ["/settings", "Hồ sơ & cài đặt"],
  ["/notifications", "Thông báo"],
  ["/onboarding", "Thiết lập mục tiêu"],
  ["/privacy", "Chính sách bảo mật"],
  ["/terms", "Điều khoản sử dụng"],
];

export function WorkspaceBreadcrumb({ home, navigation }) {
  const { pathname } = useLocation();
  const items = navigation.flatMap((group) => group.items);
  const exact = items.find(({ to }) => to === pathname);
  const match = routes.find(([path]) => matchPath(path, pathname));
  const matchedParams = match ? matchPath(match[0], pathname).params : {};
  const parentPath = pathname.startsWith("/writing/") && /\/(hiragana|katakana)-/.test(pathname)
    ? "/kana" : match?.[2];
  const parent = !exact && items.find(({ to }) => to === parentPath);
  const trail = parent ? [parent] : [];
  if (!exact) {
    for (const [pattern, label] of match?.[3] || []) {
      trail.push({
        to: generatePath(pattern, Object.fromEntries(Object.entries(matchedParams)
          .map(([key, value]) => [key, encodeURIComponent(value)]))),
        label,
      });
    }
  }
  const current = exact?.label || match?.[1] || "Trang hiện tại";
  const atHome = pathname === home;
  return (
    <nav aria-label="Đường dẫn điều hướng" className={styles.breadcrumb}>
      <ol>
        <li>
          {atHome ? <span aria-current="page"><House size={15} aria-hidden="true" /> Tổng quan</span>
            : <Link to={home}><House size={15} aria-hidden="true" /> Tổng quan</Link>}
        </li>
        {trail.map(({ to, label }) => (
          <li key={to}><ChevronRight size={14} aria-hidden="true" /><Link to={to}>{label}</Link></li>
        ))}
        {!atHome && (
          <li><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{current}</span></li>
        )}
      </ol>
    </nav>
  );
}
