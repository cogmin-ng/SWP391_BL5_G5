import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, InlineNotice, ui } from "../../../shared/components/ui/Ui.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
export function ContentActions({ kind, item, pointId }) {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const action = useAction();
  const [confirm, setConfirm] = useState(null);
  const grammar = kind === "grammar";
  return (
    <>
      <div className={ui.row}>
        {item.status === "DRAFT" && (
            <Button
              className={ui.compact}
              isBusy={action.busy}
              onClick={() =>
                action.run(
                  () =>
                    grammar
                      ? gateway.publishGrammar({ pointId, versionId: item.id })
                      : gateway.publishExam(item.id),
                  "Đã đăng ngay; chưa hậu kiểm.",
                )
              }
            >
              Đăng ngay
            </Button>
        )}
        {item.status === "PUBLISHED" && (
          <Button variant="secondary" className={ui.compact} onClick={() => setConfirm("archive")}>
            Lưu trữ
          </Button>
        )}
        {grammar ? (
          <Button
            variant="secondary"
            className={ui.compact}
            onClick={() =>
              action.run(
                () => gateway.newGrammarVersion(pointId),
                (r) =>
                  navigate(`/content/grammar/${r.id}?version=${r.versionId}`),
              )
            }
          >
            Tạo / mở phiên bản nháp
          </Button>
        ) : (
          <Button
            variant="secondary"
            className={ui.compact}
            isBusy={action.busy}
            onClick={() =>
              action.run(
                () => gateway.cloneContent({ kind, contentId: item.id }),
                (r) =>
                  navigate(
                    `/content/${kind === "exam" ? "exams" : "questions"}/${r.id}`,
                  ),
              )
            }
          >
            Nhân bản để sửa
          </Button>
        )}
        {item.status === "DRAFT" && (
          <Button variant="tertiary" className={`${ui.compact} ${ui.criticalAction}`}
            onClick={() => setConfirm("delete")}>
            Xóa bản nháp
          </Button>
        )}
      </div>
      <InlineNotice error>{action.error}</InlineNotice>
      <InlineNotice>{action.message}</InlineNotice>
      {confirm && (
        <ActionConfirmationDialog
          title={confirm === "delete" ? "Xóa bản nháp?" : "Lưu trữ nội dung?"}
          description={
            confirm === "delete"
              ? "Chỉ xóa DRAFT chưa từng đăng; không xóa câu dùng chung hoặc tiến độ."
              : "Ngừng cung cấp cho lượt mới. Giữ dữ liệu lịch sử."
          }
          onConfirm={() =>
            gateway.transitionContent({
              kind,
              contentId: item.id,
              pointId,
              action: confirm,
            })
          }
          onClose={(done) => {
            setConfirm(null);
            if (done) navigate(`/content/${grammar ? "grammar" : "exams"}`);
          }}
        />
      )}
    </>
  );
}
