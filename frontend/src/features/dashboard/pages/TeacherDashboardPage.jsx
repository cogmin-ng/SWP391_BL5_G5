import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { DashboardPanel } from "../components/DashboardPanel.jsx";
import { DashboardInsights } from "../components/DashboardInsights.jsx";
export function TeacherDashboardPage() {
  const r = useResource("listClasses", true);
  const summary = useResource("teacherSummary");
  return (
    <>
      <PageHeader
        title="Một lớp học, nhiều khởi đầu"
        description="Không gian giảng dạy của bạn."
      />
      {r.data ? (
        <>
          <DashboardPanel
            metrics={[
              {
                label: "Lớp sở hữu",
                value: r.data.length,
                to: "/teacher/classes",
              },
              {
                label: "Học viên trong các lớp",
                value: r.data.reduce((n, c) => n + c.memberCount, 0),
                to: "/teacher/gradebook",
              },
              {
                label: "Bài giao đang mở",
                value: summary.data?.openAssignments,
                to: "/teacher/gradebook",
              },
              {
                label: "Bài chưa nộp",
                value: summary.data?.notSubmitted,
                to: "/teacher/gradebook",
              },
            ]}
          />
          <DashboardInsights
            title="Học viên theo lớp"
            description="Số thành viên đang tham gia trong mỗi lớp bạn sở hữu."
            series={r.data.map((entry) => ({ label: entry.name, value: entry.memberCount }))}
            source="Lấy từ danh sách lớp của giáo viên và đếm thành viên có trạng thái đang tham gia trong từng lớp. Một người ở hai lớp được tính ở cả hai lớp."
            usage="So sánh quy mô lớp để chuẩn bị bài giao và theo dõi kết quả theo lớp."
            actions={[
              { to: "/teacher/assignments/new", label: "Tạo bài giao", description: "Chọn lớp, nội dung và hạn nộp." },
              { to: "/teacher/gradebook", label: "Mở bảng điểm", description: "Xem tiến độ nộp bài của học viên." },
            ]}
          />
          <Card title="Lớp đang đồng hành">
            {r.data.map((c) => (
              <div className={ui.listRow} key={c.id}>
                <div>
                  <h3>{c.name}</h3>
                  <p>
                    {c.status} · {c.memberCount} học viên
                  </p>
                </div>
                <ButtonLink variant="secondary" to={`/teacher/classes/${c.id}`}>
                  Quản lý lớp
                </ButtonLink>
              </div>
            ))}
            <ButtonLink to="/teacher/classes">Xem tất cả lớp</ButtonLink>
          </Card>
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
