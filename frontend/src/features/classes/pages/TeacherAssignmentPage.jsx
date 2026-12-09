import { useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  InlineNotice,
  StatusBadge,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { formatDate } from "../../../shared/utils/formatDate.js";
import { TeacherClassTabs } from "../components/TeacherClassTabs.jsx";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
export function TeacherAssignmentPage() {
  const { id, classId } = useParams();
  const r = useResource("getAssignment", id, true);
  const { gateway } = useGateway();
  const [deadline, setDeadline] = useState("");
  const [close, setClose] = useState(false);
  const action = useAction();
  const a = r.data;
  if (a && !classId) return <Navigate to={`/teacher/classes/${a.classId}/assignments/${id}`} replace />;
  if (a && a.classId !== classId) {
    return <><PageHeader title="Bài giao của giáo viên" />
      <AsyncPanel status="unavailable" message="Bài giao không thuộc lớp trong đường dẫn." /></>;
  }
  return (
    <>
      <PageHeader
        title={a?.title || "Bài giao của giáo viên"}
        description={a?.className}
      />
      {a && <TeacherClassTabs classId={classId} />}
      {a ? (
        <>
          <Card title="Thông tin & hạn nộp">
            <StatusBadge>{a.status}</StatusBadge>
            <p>Hạn hiện hành: {formatDate(a.deadline)}</p>
            {a.status === "OPEN" ? (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    action.run(
                      () =>
                        gateway.saveDeadline({
                          assignmentId: id,
                          deadline: new Date(
                            `${deadline}:00+07:00`,
                          ).toISOString(),
                        }),
                      "Đã cập nhật hạn mẫu.",
                    );
                  }}
                >
                  <FormField
                    label="Hạn mới (giờ Việt Nam)"
                    type="datetime-local"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    isBusy={action.busy}
                  >
                    Lưu hạn mới
                  </Button>
                </form>
                <Button variant="danger" onClick={() => setClose(true)}>
                  Đóng bài giao
                </Button>
              </>
            ) : (
              <InlineNotice>
                Bài CLOSED không mở lại. Hãy tạo bài giao mới nếu cần.
              </InlineNotice>
            )}
            {a.exam?.status === "HIDDEN" && (
              <InlineNotice>
                Đề bị gỡ. Bài OPEN vẫn cho học viên bắt đầu và nộp mới; bạn
                quyết định có đóng bài.
              </InlineNotice>
            )}
            {a.items?.some((i) => i.removed) && (
              <InlineNotice>
                Điểm ngữ pháp đang bị gỡ không tính tiêu chí. Bộ rỗng chưa tự
                hoàn thành (OPEN-25/26).
              </InlineNotice>
            )}
            <InlineNotice error>{action.error}</InlineNotice>
            <InlineNotice>{action.message}</InlineNotice>
            <ButtonLink variant="tertiary" to={`/teacher/classes/${classId}/assignments`}>
              Quay lại bài giao của lớp
            </ButtonLink>
            <ButtonLink variant="secondary" to={`/teacher/classes/${classId}/gradebook?assignment=${id}`}>
              Xem kết quả bài giao
            </ButtonLink>
          </Card>
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
      {close && (
        <ActionConfirmationDialog
          title="Đóng bài giao?"
          description="Bài chưa nộp chuyển MISSED. Lượt nộp sau đóng không tính cho bài giao; không thể mở lại."
          onConfirm={() => gateway.closeAssignment(id)}
          onClose={() => setClose(false)}
        />
      )}
    </>
  );
}
