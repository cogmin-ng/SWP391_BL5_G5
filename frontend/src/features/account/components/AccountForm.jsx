import { useState } from "react";
import { Link } from "react-router-dom";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { Button, InlineNotice } from "../../../shared/components/ui/Ui.jsx";
import { useAction } from "../../../shared/hooks/useAction.js";
import styles from "./AccountAccess.module.css";
export function AccountForm({ mode = "login", onSubmit, beforeSubmit, children }) {
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    current: "",
    code: "",
  });
  const [visible, setVisible] = useState(false);
  const action = useAction();
  const inlineToggle = mode === "login" || mode === "register";
  const change = (k) => (e) => setValues({ ...values, [k]: e.target.value });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        action.run(() => onSubmit(values));
      }}
    >
      {mode === "register" && (
        <FormField
          label="Họ tên"
          value={values.name}
          onChange={change("name")}
          required
          autoComplete="name"
        />
      )}
      {["login", "register", "forgot"].includes(mode) && (
        <FormField
          label="Email"
          type="email"
          value={values.email}
          onChange={change("email")}
          required
          autoComplete="email"
        />
      )}
      {mode === "reset" && (
        <FormField
          label="Mã OTP"
          value={values.code}
          onChange={change("code")}
          required
          inputMode="numeric"
          pattern="[0-9]{6}"
          helper="Mã gồm 6 số, có hiệu lực 10 phút."
        />
      )}
      {mode === "change" && (
        <FormField
          label="Mật khẩu hiện tại"
          type="password"
          value={values.current}
          onChange={change("current")}
          autoComplete="current-password"
          required
        />
      )}
      {mode !== "forgot" && (
        <>
          <FormField
            label={mode === "login" ? "Mật khẩu" : "Mật khẩu mới"}
            type={visible ? "text" : "password"}
            value={values.password}
            onChange={change("password")}
            required
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            labelAction={mode === "login" && (
              <Link className={styles.forgot} to="/forgot-password">Quên mật khẩu?</Link>
            )}
            controlAction={inlineToggle && (
              <button
                type="button"
                className={styles.passwordToggle}
                aria-label="Hiện mật khẩu"
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? "Ẩn" : "Hiện"}
              </button>
            )}
            minLength={mode === "login" ? undefined : 8}
            pattern={mode === "login" ? undefined : "(?=.*[A-Za-z])(?=.*[0-9]).{8,}"}
            helper={
              mode !== "login" ? "Từ 8 ký tự, có cả chữ và số." : undefined
            }
          />
          {!inlineToggle && (
            <Button
              variant="tertiary"
              aria-pressed={visible}
              onClick={() => setVisible(!visible)}
            >
              {visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            </Button>
          )}
        </>
      )}
      {beforeSubmit}
      <InlineNotice error>{action.error}</InlineNotice>
      <Button type="submit" isBusy={action.busy}>
        {
          {
            login: "Đăng nhập",
            register: "Tạo tài khoản",
            forgot: "Yêu cầu mã khôi phục",
            reset: "Đặt lại mật khẩu",
            change: "Đổi mật khẩu",
          }[mode]
        }
      </Button>
      {children}
    </form>
  );
}
