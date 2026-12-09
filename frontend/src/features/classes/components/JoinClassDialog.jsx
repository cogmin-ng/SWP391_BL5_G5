import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DialogFrame,
  Button,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import {
  FormField,
  Checkbox,
} from "../../../shared/components/forms/FormField.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
export function JoinClassDialog({ onClose }) {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [preview, setPreview] = useState(null);
  const [consent, setConsent] = useState(false);
  const action = useAction();
  return (
    <DialogFrame title="Cùng vào một lớp học" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!preview)
            action.run(() => gateway.previewClass(code), setPreview);
          else
            action.run(
              () => gateway.joinClass({ code, consent }),
              (c) => {
                onClose();
                navigate(`/classes/${c.id}`);
              },
            );
        }}
      >
        <FormField
          label="Mã lớp 6 ký tự"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setPreview(null);
            setConsent(false);
          }}
          required
          minLength={6}
          maxLength={6}
        />
        {preview && (
          <>
            <h3>{preview.name}</h3>
            <p>{preview.memberCount} / 50 học viên</p>
            <InlineNotice>
              Giáo viên sẽ thấy bài làm của bạn trong lớp, streak và tỷ lệ thuộc
              cấp. Giáo viên không được xem dữ liệu riêng khác.
            </InlineNotice>
            <Checkbox
              label="Tôi đồng ý chia sẻ những dữ liệu trên và tham gia lớp"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
          </>
        )}
        <InlineNotice error>{action.error}</InlineNotice>
        <div className={ui.row}>
          <Button variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="submit"
            isBusy={action.busy}
            disabled={Boolean(preview) && !consent}
          >
            {preview ? "Đồng ý tham gia" : "Kiểm tra mã"}
          </Button>
        </div>
      </form>
    </DialogFrame>
  );
}
