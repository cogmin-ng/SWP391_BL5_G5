import { useState } from "react";
import { ArrowUpRight, CircleHelp } from "lucide-react";
import { Button, ButtonLink, Card, DialogFrame, ui } from "../../../shared/components/ui/Ui.jsx";
import styles from "./DashboardInsights.module.css";

export function DashboardInsights({ title, series, description, source, usage, actions }) {
  const [showNotes, setShowNotes] = useState(false);
  const maximum = Math.max(1, ...series.map(({ value }) => value));
  return (
    <div className={ui.overview}>
      <Card>
        <div className={styles.chartHeading}>
          <h2>{title}</h2>
          <Button variant="tertiary" onClick={() => setShowNotes(true)}>
            <CircleHelp size={17} aria-hidden="true" /> Cách tính số liệu
          </Button>
        </div>
        <p className={ui.muted}>{description}</p>
        {series.length ? (
          <ul className={styles.bars} aria-label={title}>
            {series.map(({ label, value }, index) => (
              <li key={index}>
                <span>{label}</span>
                <div className={styles.track} aria-hidden="true">
                  <div style={{ width: `${100 * value / maximum}%` }} />
                </div>
                <strong>{value}</strong>
              </li>
            ))}
          </ul>
        ) : <p>Chưa có dữ liệu để vẽ biểu đồ.</p>}
      </Card>
      <Card title="Việc có thể làm ngay">
        <div className={styles.actions}>
          {actions.map(({ label, to, description: detail }, index) => (
            <div key={to}>
              <ButtonLink to={to} variant={index === 0 ? "primary" : "secondary"}>
                {label}<ArrowUpRight size={16} aria-hidden="true" />
              </ButtonLink>
              <p>{detail}</p>
            </div>
          ))}
        </div>
      </Card>
      {showNotes && (
        <DialogFrame title={`Cách tính · ${title}`} onClose={() => setShowNotes(false)}>
          <dl className={styles.notes}>
            <dt>Nguồn và cách tính</dt>
            <dd>{source}</dd>
            <dt>Dùng để làm gì?</dt>
            <dd>{usage}</dd>
            <dt>Phạm vi dữ liệu</dt>
            <dd>Số liệu lấy từ dữ liệu mô phỏng của phiên Komorebi hiện tại.</dd>
          </dl>
        </DialogFrame>
      )}
    </div>
  );
}
