import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { GraduationCap, KeyRound, UserRound, UserRoundX } from "lucide-react";
import { LearningSettingsForm } from "../components/LearningSettingsForm.jsx";
import { AccountForm } from "../components/AccountForm.jsx";
import { ReportDialog } from "../../reports/index.js";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
import {
  Card,
  PageHeader,
  Button,
  StatusBadge,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import { downloadFile } from "../../../shared/utils/formatDate.js";
import { homeFor } from "../../../shared/utils/roleHome.js";

const accountTabs = [
  { id: "profile", label: "Hồ sơ", icon: UserRound },
  { id: "password", label: "Đổi mật khẩu", icon: KeyRound },
  { id: "delete", label: "Xóa tài khoản", icon: UserRoundX },
];

export function SettingsPage() {
  const { gateway, user } = useGateway();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const [dialog, setDialog] = useState("");
  const action = useAction();
  const learner = user.role === "Learner";
  const tabs = learner
    ? [...accountTabs.slice(0, 2), { id: "learning", label: "Học tập", icon: GraduationCap }, accountTabs[2]]
    : accountTabs;
  const requested = params.get("tab") || {
    "#mat-khau": "password",
    "#xoa-tai-khoan": "delete",
  }[hash];
  const tab = user.forcePassword ? "password"
    : tabs.some(({ id }) => id === requested) ? requested : "profile";
  return (
    <>
      <PageHeader
        title={user.forcePassword ? "Đổi mật khẩu lần đầu" : "Hồ sơ & cài đặt"}
        description={
          user.forcePassword
            ? "Bạn cần đổi mật khẩu trước khi sử dụng chức năng nghiệp vụ."
            : "Quản lý thông tin, bảo mật và dữ liệu tài khoản."
        }
      />
      {!user.forcePassword && (
        <nav className={ui.sectionTabs} aria-label="Nhóm cài đặt">
          {tabs.map(({ id, label, icon: Icon }) => (
            <Link key={id} to={id === "profile" ? "/settings" : `/settings?tab=${id}`}
              aria-current={tab === id ? "page" : undefined}>
              <Icon size={17} aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>
      )}
      {tab === "learning" && (
        <Card title="Tùy chọn học tập">
          <LearningSettingsForm user={user} onSave={gateway.saveSettings} />
        </Card>
      )}
      {tab === "password" && (
        <Card title="Đổi mật khẩu" className={ui.settingsCard}>
          <AccountForm
            mode="change"
            onSubmit={async (values) => {
              await gateway.changePassword(values);
              if (user.forcePassword) navigate(homeFor(user));
              else action.run(async () => {}, "Đã đổi mật khẩu mẫu.");
            }}
          />
          <InlineNotice error>{action.error}</InlineNotice>
          <InlineNotice>{action.message}</InlineNotice>
        </Card>
      )}
      {tab === "profile" && (
        <>
            <Card title="Thông tin tài khoản">
              <p><strong>{user.name}</strong> · {user.email}</p>
              <StatusBadge>{user.verified ? "Email đã xác minh" : "Email chưa xác minh"}</StatusBadge>
            </Card>
              <Card title="Dữ liệu và hỗ trợ">
                <div className={ui.row}>
                  {learner && (
                    <Button
                      variant="secondary"
                      onClick={() =>
                        action.run(
                          () => gateway.exportLearning(),
                          (data) =>
                            downloadFile(
                              "komorebi-learning.json",
                              JSON.stringify(data, null, 2),
                              "application/json",
                            ),
                        )
                      }
                    >
                      Xuất dữ liệu học JSON
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    onClick={() => setDialog("feedback")}
                  >
                    Gửi góp ý
                  </Button>
                </div>
                <InlineNotice error>{action.error}</InlineNotice>
              </Card>
        </>
      )}
      {tab === "delete" && (
        <Card title="Xóa tài khoản">
          <p>Tài khoản sẽ chờ xóa trong 30 ngày. Trong thời gian này, bạn có thể đăng nhập lại để hủy yêu cầu.</p>
          <Button variant="danger" onClick={() => setDialog("delete")}>Yêu cầu xóa tài khoản</Button>
        </Card>
      )}
      {dialog === "feedback" && <ReportDialog onClose={() => setDialog("")} />}
      {dialog === "delete" && (
        <ActionConfirmationDialog
          title="Yêu cầu xóa tài khoản?"
          description="Tài khoản sẽ chờ xóa trong 30 ngày. Bạn có thể đăng nhập lại và hủy trong thời gian này. Kết quả lớp được giữ với tên ẩn danh khi xóa hẳn."
          confirmLabel="Yêu cầu xóa"
          onConfirm={() => gateway.requestDeletion()}
          onClose={(done) => {
            setDialog("");
            if (done) navigate("/login");
          }}
        />
      )}
    </>
  );
}
