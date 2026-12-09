import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Bell, GraduationCap, Languages, LogIn, LogOut, PanelLeftClose,
  PanelLeftOpen, Search, Settings,
} from "lucide-react";
import { Button, ButtonLink } from "../components/ui/Ui.jsx";
import { GuestFooter } from "./GuestFooter.jsx";
import { WorkspaceBreadcrumb } from "./WorkspaceBreadcrumb.jsx";
import styles from "./RoleLayout.module.css";

const workspaceNames = {
  learner: "Không gian học tập",
  teacher: "Không gian giảng dạy",
  content: "Quản lý nội dung",
  admin: "Quản trị",
};
const roleNames = {
  Learner: "Người học",
  Teacher: "Giáo viên",
  "Content Manager": "Quản lý nội dung",
  Admin: "Quản trị viên",
};
const roleThemes = {
  Learner: "learner",
  Teacher: "teacher",
  "Content Manager": "content",
  Admin: "admin",
};
const accountLinks = [
  { to: "/notifications", label: "Thông báo", icon: Bell },
  { to: "/settings", label: "Hồ sơ & cài đặt", icon: Settings },
];

function Brand({ to = "/" }) {
  return (
    <Link to={to} className={styles.brand}>
      <span className={styles.logo} lang="ja" aria-hidden="true">木</span>
      <span>Komorebi<small>Tiếng Nhật N5–N4</small></span>
    </Link>
  );
}

export function RoleLayout({
  family = "learner",
  navigation = [],
  user,
  children,
  onLogout,
  home = "/",
}) {
  const [openedAt, setOpenedAt] = useState(null);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const location = useLocation();
  const main = useRef(null);
  const menuButton = useRef(null);
  const workspace = workspaceNames[family];
  const guestPublic = !user && (family === "public" || family === "session");
  const SidebarIcon = sidebarHidden ? PanelLeftOpen : PanelLeftClose;
  const open = openedAt === location.key;
  useEffect(() => {
    const anchor = location.hash && document.getElementById(location.hash.slice(1));
    if (anchor) {
      anchor.scrollIntoView?.({ block: "start" });
      anchor.focus({ preventScroll: true });
      return;
    }
    document.scrollingElement?.scrollTo?.(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [location.key, location.hash]);

  function closeMenu() {
    setOpenedAt(null);
  }

  return (
    <div
      className={`${styles.shell} ${styles[family] || ""} ${guestPublic ? styles.guestPublic : ""} ${open ? styles.open : ""} ${sidebarHidden ? styles.sidebarHidden : ""}`}
      data-theme={roleThemes[user?.role] || "guest"}
    >
      <a className={styles.skip} href="#main-content">Đến nội dung chính</a>
      <div className={styles.main}>
        <header className={`${styles.topbar} ${workspace ? styles.workspaceBar : ""}`}>
          {workspace ? (
            <>
              <div className={styles.compact}><Brand to={home} /></div>
              <div className={styles.desktopWorkspace}>
                <Button
                  variant="secondary"
                  className={styles.sidebarToggle}
                  aria-controls="compact-menu"
                  aria-expanded={!sidebarHidden}
                  aria-label={sidebarHidden ? "Hiện thanh bên" : "Ẩn thanh bên"}
                  title={sidebarHidden ? "Hiện thanh bên" : "Ẩn thanh bên"}
                  onClick={() => setSidebarHidden((hidden) => !hidden)}
                >
                  <SidebarIcon size={19} aria-hidden="true" />
                </Button>
                <span className={styles.topWorkspace}>{workspace}</span>
              </div>
                {!user?.forcePassword && (
                  <nav className={styles.shortcuts} aria-label="Lối tắt nhanh">
                    {navigation.flatMap(({ items }) => items.filter((item) => item.shortcut)).map(
                      ({ to, label, icon: Icon }) => (
                        <NavLink key={to} to={to} title={label} aria-label={label}>
                          <Icon size={18} aria-hidden="true" /><span>{label}</span>
                        </NavLink>
                      ),
                    )}
                    <NavLink to="/notifications" title="Thông báo" aria-label="Thông báo">
                      <Bell size={18} aria-hidden="true" />
                    </NavLink>
                    <NavLink to="/settings" title="Hồ sơ & cài đặt" aria-label="Hồ sơ & cài đặt">
                      <Settings size={18} aria-hidden="true" />
                    </NavLink>
                  </nav>
                )}
              <div className={styles.account}>
                <div className={styles.accountName}>
                  <strong>{user?.name}</strong>
                  <span>{roleNames[user?.role]}</span>
                </div>
                <span className={styles.avatar} aria-hidden="true">
                  {user?.name?.trim().split(/\s+/).at(-1)?.[0]}
                </span>
              </div>
              <button
                ref={menuButton}
                type="button"
                className={styles.menuButton}
                onKeyDown={(event) => {
                  if (open && event.key === "Escape") closeMenu();
                }}
                aria-expanded={open}
                aria-controls="compact-menu"
                onClick={() => setOpenedAt(open ? null : location.key)}
              >
                {open ? "Đóng menu" : "Menu"}
              </button>
            </>
          ) : (
            <>
              <Brand to={family === "session" && user ? home : "/"} />
              {family === "session" && <Link to={user ? home : "/"}>Về trang chủ</Link>}
              {family === "authSplit" && <Link className={styles.homeLink} to="/">Trang chủ</Link>}
              {family === "public" && (
                <nav className={styles.publicNav} aria-label="Điều hướng công khai">
                  <NavLink to="/kana"><Languages size={17} aria-hidden="true" />Kana</NavLink>
                  <NavLink to="/dictionary"><Search size={17} aria-hidden="true" />Tra cứu</NavLink>
                  <NavLink to="/teachers"><GraduationCap size={17} aria-hidden="true" />Giáo viên</NavLink>
                  {user ? (
                    <ButtonLink to={home}>Không gian của bạn</ButtonLink>
                  ) : (
                    <>
                      <NavLink to="/login"><LogIn size={17} aria-hidden="true" />Đăng nhập</NavLink>
                      <ButtonLink to="/register">Bắt đầu học</ButtonLink>
                    </>
                  )}
                </nav>
              )}
            </>
          )}
        </header>
        {workspace && <WorkspaceBreadcrumb home={home} navigation={navigation} />}
        {workspace && (
          <aside
            id="compact-menu"
            className={styles.sidebar}
            onKeyDown={(event) => {
              if (open && event.key === "Escape") {
                closeMenu();
                menuButton.current?.focus();
              }
            }}
          >
            <div className={styles.desktopBrand}><Brand to={home} /></div>
            <nav aria-label="Điều hướng chính">
              {navigation.map(({ label, items }) => (
                <div className={styles.navGroup} key={label}>
                  <p className={styles.groupLabel}>{label}</p>
                  <div className={styles.nav}>
                    {items.map(({ to, label, icon: Icon, end }) => (
                      <NavLink key={to} end={end} to={to} onClick={closeMenu}>
                        <Icon size={18} aria-hidden="true" />{label}
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
            <div className={styles.bottom}>
              <p className={styles.groupLabel}>Tài khoản</p>
              <nav className={styles.nav} aria-label="Tài khoản">
                {accountLinks.filter(({ to }) => !user?.forcePassword || to === "/settings").map(
                  ({ to, label, icon: Icon }) => (
                    <Link key={to} to={to} onClick={closeMenu}
                      aria-current={location.pathname + location.hash === to ? "location" : undefined}>
                      <Icon size={18} aria-hidden="true" />{label}
                    </Link>
                  ),
                )}
              </nav>
              <Button variant="tertiary" onClick={onLogout}>
                <LogOut size={18} aria-hidden="true" />Đăng xuất
              </Button>
            </div>
          </aside>
        )}
        <main ref={main} id="main-content" tabIndex={-1} className={styles.content}>
          {children}
        </main>
        {guestPublic && <GuestFooter />}
      </div>
    </div>
  );
}
