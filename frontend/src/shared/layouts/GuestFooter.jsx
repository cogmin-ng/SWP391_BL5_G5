import { BookOpen, FileText, GraduationCap, Info, Languages, LogIn, PenLine, Search, ShieldCheck, UserRoundPlus } from "lucide-react";
import { Link } from "react-router-dom";
import styles from "./GuestFooter.module.css";

const groups = [
  {
    title: "Khám phá",
    links: [
      { to: "/kana", label: "Bảng chữ Kana", icon: Languages },
      { to: "/dictionary", label: "Tra cứu từ vựng", icon: Search },
      { to: "/writing/hiragana-a-0", label: "Thử luyện viết", icon: PenLine },
    ],
  },
  {
    title: "Thông tin",
    links: [
      { to: "/teachers", label: "Tìm giáo viên", icon: GraduationCap },
      { to: "/credits", label: "Nguồn dữ liệu và giấy phép", icon: Info },
      { to: "/terms", label: "Điều khoản sử dụng", icon: FileText },
      { to: "/privacy", label: "Chính sách bảo mật", icon: ShieldCheck },
    ],
  },
  {
    title: "Tài khoản",
    links: [
      { to: "/login", label: "Đăng nhập", icon: LogIn },
      { to: "/register", label: "Tạo tài khoản", icon: UserRoundPlus },
    ],
  },
];

export function GuestFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.columns}>
          <div className={styles.intro}>
            <Link to="/" className={styles.brand}>
              <span lang="ja" aria-hidden="true">木</span> Komorebi
            </Link>
            <p>Học tiếng Nhật từ bảng chữ Kana đến JLPT N5–N4.</p>
          </div>
          {groups.map(({ title, links }) => (
            <nav key={title} aria-label={`Chân trang · ${title}`}>
              <h2>{title}</h2>
              <ul>
                {links.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <Link to={to}><Icon size={16} aria-hidden="true" />{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className={styles.bottom}>
          <span><BookOpen size={15} aria-hidden="true" /> Tài nguyên học tiếng Nhật N5–N4</span>
          <span>© {new Date().getFullYear()} Komorebi</span>
        </div>
      </div>
    </footer>
  );
}
