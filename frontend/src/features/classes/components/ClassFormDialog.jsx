import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DialogFrame,
  Button,
  InlineNotice,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
export function ClassFormDialog({ classInfo, onClose }) {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const [name, setName] = useState(classInfo?.name || "");
  const [description, setDescription] = useState(classInfo?.description || "");
  const action = useAction();
  return (
    <DialogFrame
      title={classInfo ? "Sửa thông tin lớp" : "Tạo một lớp học"}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action.run(
            () =>
              gateway.saveClass({ classId: classInfo?.id, name, description }),
            (c) => {
              onClose();
              navigate(`/teacher/classes/${c.id}`);
            },
          );
        }}
      >
        <FormField
          label="Tên lớp"
          value={name}
          onChange={(e) => setName(e.target.value)}
          helper="Trường đề xuất của prototype; chưa là schema API cuối."
        />
        <FormField
          as="textarea"
          label="Mô tả lớp"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <p>
          <small>Mã tham gia được hệ thống mẫu tạo khi lưu.</small>
        </p>
        <InlineNotice error>{action.error}</InlineNotice>
        <Button type="submit" isBusy={action.busy}>
          Lưu lớp
        </Button>
      </form>
    </DialogFrame>
  );
}
