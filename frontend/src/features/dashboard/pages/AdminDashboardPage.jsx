import { useResource } from "../../../shared/hooks/useResource.js";
import { PageHeader, AsyncPanel } from "../../../shared/components/ui/Ui.jsx";
import { DashboardPanel } from "../components/DashboardPanel.jsx";
import { DashboardInsights } from "../components/DashboardInsights.jsx";
const roles = [
  ["Learner", "Người học"], ["Teacher", "Giáo viên"],
  ["Content Manager", "Quản lý nội dung"], ["Admin", "Quản trị viên"],
];
export function AdminDashboardPage() {
  const r = useResource("adminData");
  const mod = useResource("moderationData");
  const reports = useResource("reports");
  return (
    <>
      <PageHeader
        title="Giữ một không gian học đáng tin"
        description="Tổng quan quản trị · dữ liệu mẫu"
      />
      {r.data ? (
        <>
          <DashboardPanel
            metrics={[
              {
                label: "Tài khoản",
                value: r.data.accounts.length,
                to: "/admin/accounts",
              },
              {
                label: "Đơn giáo viên chờ",
                value: r.data.applications.filter((a) => a.status === "PENDING")
                  .length,
                to: "/admin/teachers",
              },
              {
                label: "Nội dung chưa hậu kiểm",
                value: mod.data
                  ? [...mod.data.exams, ...mod.data.grammar].filter(
                      (e) => e.status === "PUBLISHED" && !e.reviewed,
                    ).length
                  : null,
                to: "/admin/moderation",
              },
              {
                label: "Báo lỗi nội dung OPEN",
                value: reports.data?.filter((r) => r.status === "OPEN").length,
                to: "/reports",
              },
            ]}
          />
          <DashboardInsights
            title="Tài khoản theo vai trò"
            description="Số tài khoản trong danh sách quản trị, chia theo vai trò."
            series={roles.map(([role, label]) => ({
              label, value: r.data.accounts.filter((account) => account.role === role).length,
            }))}
            source="Đếm mỗi tài khoản một lần theo vai trò hiện tại, gồm các trạng thái có trong danh sách quản trị. Số này khác số người hoạt động hằng ngày."
            usage="Xem cơ cấu tài khoản trước khi kiểm tra quyền hoặc rà soát các tài khoản theo từng vai trò."
            actions={[
              { to: "/admin/teachers", label: "Xem đơn giáo viên", description: "Rà các đơn đăng ký đang chờ xử lý." },
              { to: "/admin/moderation", label: "Mở hàng hậu kiểm", description: "Kiểm tra nội dung đã công bố." },
            ]}
          />
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
