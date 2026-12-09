import { useNavigate } from "react-router-dom";
import { LearningSettingsForm } from "../components/LearningSettingsForm.jsx";
import { Card, PageHeader } from "../../../shared/components/ui/Ui.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
export function OnboardingPage() {
  const { gateway, user } = useGateway();
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        title="Chọn nhịp học của bạn"
        description="Bắt đầu từ nơi bạn thấy thoải mái. Bạn có thể đổi các lựa chọn sau."
      />
      <Card>
        <LearningSettingsForm
          user={user}
          onboarding
          onSave={async (values) => {
            await gateway.saveSettings(values);
            navigate("/dashboard");
          }}
        />
      </Card>
    </>
  );
}
