import { Link, useNavigate } from "react-router-dom";
import { AccountForm } from "../components/AccountForm.jsx";
import { Card, PageHeader } from "../../../shared/components/ui/Ui.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
export function ForgotPasswordPage() {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        title="Tìm lại lối vào"
        description="Nhập email để yêu cầu mã khôi phục. Bản mẫu không gửi email thật."
      />
      <Card>
        <AccountForm
          mode="forgot"
          onSubmit={async (values) => {
            await gateway.requestOtp(values.email);
            navigate("/reset-password");
          }}
        />
        <hr />
        <Link to="/login">Quay lại đăng nhập</Link>
      </Card>
    </>
  );
}
