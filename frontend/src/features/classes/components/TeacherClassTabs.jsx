import { NavLink } from "react-router-dom";
import { ClipboardCheck, ClipboardList, LayoutDashboard } from "lucide-react";
import { ui } from "../../../shared/components/ui/Ui.jsx";

export function TeacherClassTabs({ classId }) {
  const base = `/teacher/classes/${classId}`;
  return (
    <nav className={ui.sectionTabs} aria-label="Các trang của lớp">
      <NavLink to={base} end><LayoutDashboard size={17} aria-hidden="true" />Tổng quan lớp</NavLink>
      <NavLink to={`${base}/assignments`}><ClipboardList size={17} aria-hidden="true" />Bài giao</NavLink>
      <NavLink to={`${base}/gradebook`}><ClipboardCheck size={17} aria-hidden="true" />Bảng điểm</NavLink>
    </nav>
  );
}
