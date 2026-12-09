import {
  Card,
  ButtonLink,
  StatusBadge,
  BrowseGrid,
} from "../../../shared/components/ui/Ui.jsx";
export function ClassWorkspace({ classes, teaching = false }) {
  return (
    <BrowseGrid rows={classes} searchableText={(entry) => `${entry.name} ${entry.description}`}
      label="Tìm lớp học"
      emptyMessage={teaching
        ? "Bạn chưa có lớp phù hợp. Đổi từ khóa hoặc tạo lớp mới."
        : "Không có lớp phù hợp. Đổi từ khóa hoặc tham gia bằng mã lớp."}>
      {(c) => (
        <Card key={c.id}>
          <StatusBadge>
            {c.status === "ACTIVE" ? "Đang hoạt động" : "Đã lưu trữ"}
          </StatusBadge>
          <h2>{c.name}</h2>
          <p>{c.description}</p>
          <p>{c.memberCount} học viên</p>
          <ButtonLink to={`${teaching ? "/teacher" : ""}/classes/${c.id}`}>
            {teaching ? "Quản lý lớp" : "Mở lớp học"}
          </ButtonLink>
        </Card>
      )}
    </BrowseGrid>
  );
}
