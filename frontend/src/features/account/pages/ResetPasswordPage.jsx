import { Link, useNavigate } from "react-router-dom";
import { AccountForm } from "../components/AccountForm.jsx";
import {
  Card,
  PageHeader,
  InlineNotice,
  ProgressIndicator,
} from "../../../shared/components/ui/Ui.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
export function ResetPasswordPage() {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        title="Đặt lại mật khẩu"
        description="Xác nhận mã và chọn mật khẩu mới."
      />
      <Card>
        <ProgressIndicator value={1} total={2} label="Khôi phục tài khoản" />
        <InlineNotice>
          Nếu tài khoản phù hợp, mã khôi phục sẽ được gửi. Trong bản mẫu, xem mã
          ở Công cụ mẫu.
        </InlineNotice>
        <AccountForm
          mode="reset"
          onSubmit={async (values) => {
            await gateway.resetPassword(values);
            navigate("/login?reset=success");
          }}
        />
        <hr />
        <Link to="/forgot-password">
          Yêu cầu mã mới — mã cũ sẽ hết hiệu lực
        </Link>
      </Card>
    </>
  );
}
