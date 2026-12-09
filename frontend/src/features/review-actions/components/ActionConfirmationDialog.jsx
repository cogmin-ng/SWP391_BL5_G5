import { useState } from "react";
import {
  DialogFrame,
  Button,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { useAction } from "../../../shared/hooks/useAction.js";
/** Feature owner supplies the action and performs permission/lifecycle validation. */
export function ActionConfirmationDialog({
  title,
  description,
  reasonRequired = false,
  onConfirm,
  onClose,
  mandatory = false,
  cancelLabel = "Hủy",
  confirmLabel = "Xác nhận",
}) {
  const [reason, setReason] = useState("");
  const action = useAction();
  return (
    <DialogFrame title={title} mandatory={mandatory} onClose={onClose}>
      <p>{description}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action.run(
            () => onConfirm(reason),
            () => onClose(true),
          );
        }}
      >
        {reasonRequired && (
          <FormField
            as="textarea"
            label="Lý do"
            value={reason}
            required
            onChange={(e) => setReason(e.target.value)}
          />
        )}
        <InlineNotice error>{action.error}</InlineNotice>
        <div className={ui.row}>
          <Button
            variant="secondary"
            onClick={() => onClose(false)}
            disabled={action.busy}
          >
            {cancelLabel}
          </Button>
          <Button type="submit" isBusy={action.busy}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </DialogFrame>
  );
}
