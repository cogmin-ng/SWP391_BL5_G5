import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FlaskConical, X } from "lucide-react";
import { useGateway } from "../shared/hooks/GatewayContext.js";
import { FormField } from "../shared/components/forms/FormField.jsx";
import { Button, ui } from "../shared/components/ui/Ui.jsx";
import { homeFor } from "./config/navigation.js";
import styles from "./DevTools.module.css";
export function DevTools() {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const details = useRef(null);
  const d = gateway.getDevState?.();
  if (!d) return null;
  return (
    <details className={styles.dev} ref={details} onKeyDown={(event) => {
      if (event.key === "Escape" && details.current.open) {
        details.current.open = false;
        details.current.querySelector("summary").focus();
      }
    }}>
      <summary><FlaskConical size={18} aria-hidden="true" /> Công cụ mẫu</summary>
      <div className={styles.panel}>
        <div className={styles.heading}>
          <h2>Công cụ mẫu</h2>
          <Button variant="tertiary" aria-label="Đóng công cụ mẫu" onClick={() => {
            details.current.open = false;
            details.current.querySelector("summary").focus();
          }}>
            <X size={18} aria-hidden="true" />
          </Button>
        </div>
        <p>Chỉ dành cho phát triển. Đổi kịch bản sẽ đặt lại dữ liệu mẫu.</p>
        <FormField
          label="Kịch bản"
          as="select"
          value={d.scenario}
          options={d.scenarios.map((s) => ({ value: s.id, label: s.label }))}
          onChange={(e) => {
            details.current.open = false;
            gateway.setScenario(e.target.value);
            navigate(homeFor(gateway.session()));
          }}
        />
        <FormField
          label="Trạng thái truy cập mẫu"
          as="select"
          value={d.failure}
          options={d.failureModes}
          onChange={(e) => gateway.setFailure(e.target.value)}
        />
        <div className={ui.row}>
          <Button variant="secondary" onClick={() => gateway.reset()}>
            Reset kịch bản
          </Button>
          <Button
            variant="secondary"
            onClick={() => gateway.advanceTime(360000)}
          >
            Tăng giờ mẫu 6 phút
          </Button>
          <Button
            variant="secondary"
            onClick={() => gateway.advanceTime(86400000)}
          >
            Tăng ngày mẫu
          </Button>
        </div>
        <p>
          Đồng hồ: {d.now} ·{" "}
          {d.otp ? `OTP mẫu: ${d.otp}` : "OTP mẫu xem sau yêu cầu mã"}
        </p>
        <p>
          Tài khoản: learner@komorebi.test, teacher@komorebi.test,
          content@komorebi.test, admin@komorebi.test. Mật khẩu mẫu: Komorebi123.
          Mã lớp: KOMO26 / KANA26. Không dùng dữ liệu thật.
        </p>
      </div>
    </details>
  );
}
