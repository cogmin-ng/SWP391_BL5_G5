import { useState } from "react";
import {
  DialogFrame,
  Button,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
export function ReportDialog({ targetType = "feedback", targetId, onClose }) {
  const { gateway } = useGateway();
  const [description, setDescription] = useState("");
  const action = useAction();
  const feedback = targetType === "feedback";
  return (
    <DialogFrame
      title={feedback ? "Gửi góp ý" : "Báo lỗi nội dung"}
      onClose={onClose}
    >
      <p>
        {feedback
          ? "Góp ý của bạn được chuyển đến Content Manager."
          : `Nội dung: ${targetId}. Người tiếp nhận: ${["kanji", "word"].includes(targetType) ? "Content Manager" : "Admin"}. Báo lỗi không tự ẩn nội dung.`}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action.run(
            () => gateway.sendReport({ targetType, targetId, description }),
            () => onClose(),
          );
        }}
      >
        <FormField
          as="textarea"
          label={feedback ? "Nội dung góp ý" : "Mô tả lỗi"}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <InlineNotice error>{action.error}</InlineNotice>
        <div className={ui.row}>
          <Button variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" isBusy={action.busy}>
            Gửi {feedback ? "góp ý" : "báo lỗi"}
          </Button>
        </div>
      </form>
    </DialogFrame>
  );
}
