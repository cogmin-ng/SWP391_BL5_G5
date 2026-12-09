import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  StatusBadge,
  InlineNotice,
} from "../../../shared/components/ui/Ui.jsx";
import {
  FormField,
  Checkbox,
} from "../../../shared/components/forms/FormField.jsx";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
export function TeacherApplicationPage() {
  const r = useResource("teacherApplication");
  const { gateway, user } = useGateway();
  const [values, setValues] = useState({
    experience: "",
    certificate: "",
    specialty: "",
    region: "",
    contact: "",
    publicFields: [],
  });
  const [withdraw, setWithdraw] = useState(false);
  const action = useAction();
  const application = r.data;
  const editable =
    r.status === "ready" &&
    (!application || application.status === "REJECTED") &&
    user.role === "Learner";
  return (
    <>
      <PageHeader
        title="Chia sẻ điều bạn biết"
        description="Nộp hồ sơ để trở thành giáo viên. Quyền giảng dạy chỉ có sau khi Admin duyệt."
      />
      {r.status !== "ready" ? (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      ) : (
        <Card>
          {application && (
            <>
              <StatusBadge>{application.status}</StatusBadge>
              <p>{application.reason || application.previousReason}</p>
              {application.status === "PENDING" && (
                <Button variant="secondary" onClick={() => setWithdraw(true)}>
                  Rút đơn đang chờ
                </Button>
              )}
              {application.status === "WITHDRAWN" && (
                <InlineNotice>
                  Nộp lại sau khi rút đơn còn chờ quyết định OPEN-04.
                </InlineNotice>
              )}
              {application.status === "SUSPENDED" && (
                <InlineNotice>
                  Chỉ Admin có thể khôi phục quyền giáo viên; bạn vẫn có thể tự
                  học.
                </InlineNotice>
              )}
              {application.status === "APPROVED" && (
                <ButtonLink to="/teacher">Mở không gian giảng dạy</ButtonLink>
              )}
            </>
          )}
          {editable && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                action.run(
                  () => gateway.submitApplication(values),
                  "Đã gửi hồ sơ mẫu.",
                );
              }}
            >
              {[
                ["experience", "Kinh nghiệm"],
                ["certificate", "Chứng chỉ"],
                ["specialty", "Chuyên môn"],
                ["region", "Khu vực"],
                ["contact", "Kênh liên hệ"],
              ].map(([key, label]) => (
                <div key={key}>
                  <FormField
                    label={label}
                    as={key === "experience" ? "textarea" : "input"}
                    required
                    value={values[key]}
                    onChange={(e) =>
                      setValues({ ...values, [key]: e.target.value })
                    }
                  />
                  <Checkbox
                    label={`Cho phép công khai ${label.toLowerCase()}`}
                    checked={values.publicFields.includes(key)}
                    onChange={(e) =>
                      setValues({
                        ...values,
                        publicFields: e.target.checked
                          ? [...values.publicFields, key]
                          : values.publicFields.filter((k) => k !== key),
                      })
                    }
                  />
                </div>
              ))}
              <InlineNotice error>{action.error}</InlineNotice>
              <Button type="submit" isBusy={action.busy}>
                Gửi hồ sơ giáo viên
              </Button>
            </form>
          )}
        </Card>
      )}
      {withdraw && (
        <ActionConfirmationDialog
          title="Rút đơn giáo viên?"
          description="Đơn chuyển WITHDRAWN. Quy tắc nộp lại sau rút chưa được chốt."
          onConfirm={() => gateway.withdrawApplication(application.id)}
          onClose={() => setWithdraw(false)}
        />
      )}
    </>
  );
}
