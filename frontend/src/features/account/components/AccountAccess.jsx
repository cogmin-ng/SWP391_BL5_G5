import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Button, DialogFrame, InlineNotice, ui } from "../../../shared/components/ui/Ui.jsx";
import { Checkbox, FormField } from "../../../shared/components/forms/FormField.jsx";
import { useAction } from "../../../shared/hooks/useAction.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { homeFor } from "../../../shared/utils/roleHome.js";
import { AccountForm } from "./AccountForm.jsx";
import styles from "./AccountAccess.module.css";

export function AccountAccess({ mode }) {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const [google, setGoogle] = useState(false);
  const [email, setEmail] = useState("");
  const [remember, setRemember] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const action = useAction();
  const register = mode === "register";
  const returnTo = params.get("returnTo");
  const switchPath = register ? "/login" : "/register";
  const switchTo = returnTo
    ? `${switchPath}?returnTo=${encodeURIComponent(returnTo)}`
    : switchPath;

  function finish(user) {
    gateway.rememberSession?.(!register && remember);
    navigate(
      user.forcePassword || user.status === "PENDING_DELETION"
        ? "/settings"
        : returnTo?.startsWith("/") && !/^\/[\\/]/.test(returnTo)
          ? returnTo
          : homeFor(user),
      { replace: true },
    );
  }

  function showRegistrationSuccess() {
    navigate(switchTo, { replace: true, state: { registrationSucceeded: true } });
  }

  return (
    <div className={styles.layout}>
      <section className={styles.formSide} aria-labelledby="access-title">
        <div className={styles.formContent}>
          <header className={styles.heading}>
            <h1 id="access-title">{register ? "Tạo tài khoản" : "Chào bạn trở lại"}</h1>
            <p>
              {register
                ? "Bắt đầu học tiếng Nhật N5–N4 theo nhịp của bạn."
                : "Đăng nhập để tiếp tục bài học và ôn những mục đến hạn."}
            </p>
          </header>
          {!register && state?.registrationSucceeded && (
            <InlineNotice>Đăng ký tài khoản thành công. Vui lòng đăng nhập để tiếp tục.</InlineNotice>
          )}
          <AccountForm
            mode={mode}
            beforeSubmit={register ? (
              <Checkbox checked={acceptedTerms} required onChange={(event) => setAcceptedTerms(event.target.checked)}
                label={<span>Tôi đồng ý với <Link to="/terms" target="_blank" rel="noopener noreferrer">Điều khoản sử dụng</Link> và{" "}
                  <Link to="/privacy" target="_blank" rel="noopener noreferrer">Chính sách bảo mật</Link>.</span>} />
            ) : gateway.rememberSession ? (
              <div className={styles.sessionOption}>
                <Checkbox checked={remember} onChange={(event) => setRemember(event.target.checked)}
                  label="Giữ trạng thái đăng nhập" />
                {remember && <small>Ghi nhớ tài khoản mẫu có sẵn trên thiết bị này trong 7 ngày.</small>}
              </div>
            ) : null}
            onSubmit={async (values) => {
              if (register) {
                if (!acceptedTerms) throw new Error("Bạn cần đồng ý với điều khoản và chính sách bảo mật.");
                await gateway.register(values);
                showRegistrationSuccess();
              } else {
                finish(await gateway.login(values.email, values.password));
              }
            }}
          />
          {gateway.googleLogin && <>
            <div className={styles.divider}>Hoặc</div>
            <Button variant="secondary" disabled={register && !acceptedTerms} onClick={() => setGoogle(true)}>
              Tiếp tục với Google
            </Button>
            <p className={styles.mock}>Google được mô phỏng trong bản prototype.</p>
          </>}
          {gateway.register && <p className={styles.switch}>
            {register ? "Bạn đã có tài khoản?" : "Bạn chưa có tài khoản?"}{" "}
            <Link to={switchTo}>{register ? "Đăng nhập" : "Đăng ký"}</Link>
          </p>}
        </div>
      </section>

      <aside className={styles.studySide} aria-labelledby="study-title">
        <div className={styles.studyContent}>
          <figure className={styles.preview}>
            <div className={styles.paper}><span lang="ja">日</span></div>
            <figcaption>
              <span className={styles.level}>Kanji · N5</span>
              <span lang="ja" className={styles.reading}>にち · ひ</span>
              <span>Ngày, mặt trời</span>
            </figcaption>
          </figure>
          <h2 id="study-title">Từ nét đầu tiên<br />đến JLPT</h2>
          <p>Luyện viết kana và kanji, ôn đúng lúc và theo dõi tiến độ qua từng chặng học.</p>
        </div>
      </aside>

      {google && (
        <DialogFrame title="Mô phỏng kết quả Google" onClose={() => setGoogle(false)}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              action.run(
                () => gateway.googleLogin(email, { deferNewSession: register }),
                (user) => {
                  if (user) finish(user);
                  else showRegistrationSuccess();
                },
              );
            }}
          >
            <FormField
              label="Email do Google trả về (mẫu)"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <InlineNotice error>{action.error}</InlineNotice>
            <div className={ui.row}>
              <Button type="submit" isBusy={action.busy}>Tiếp tục mô phỏng</Button>
              <Button variant="tertiary" onClick={() => setGoogle(false)}>Hủy</Button>
            </div>
          </form>
        </DialogFrame>
      )}
    </div>
  );
}
