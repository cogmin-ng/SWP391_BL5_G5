import { useState } from "react";
import {
  DialogFrame,
  Button,
  InlineNotice,
} from "../../../shared/components/ui/Ui.jsx";

import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
export function CreateStaffAccountDialog({ onClose }) {
  const { gateway } = useGateway();
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    role: "Content Manager",
  });
  const action = useAction();
  return (
    <DialogFrame title="Tạo tài khoản nội bộ" onClose={onClose}>
      <p>
        Tài khoản riêng, bắt buộc đổi mật khẩu lần đầu. Không chuyển vai trò
        Learner.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action.run(
            () => gateway.createStaff(values),
            () => onClose(),
          );
        }}
      >
        {[
          ["name", "Họ tên", "text"],
          ["email", "Email", "email"],
          ["password", "Mật khẩu khởi tạo", "password"],
        ].map(([k, label, type]) => (
          <FormField
            key={k}
            label={label}
            type={type}
            value={values[k]}
            required
            autoComplete={k === "password" ? "new-password" : undefined}
            onChange={(e) => setValues({ ...values, [k]: e.target.value })}
          />
        ))}
        <FormField
          label="Vai trò nhân sự"
          as="select"
          options={["Content Manager", "Admin"]}
          value={values.role}
          onChange={(e) => setValues({ ...values, role: e.target.value })}
        />
        <InlineNotice error>{action.error}</InlineNotice>
        <Button type="submit" isBusy={action.busy}>
          Tạo nhân sự
        </Button>
      </form>
    </DialogFrame>
  );
}
