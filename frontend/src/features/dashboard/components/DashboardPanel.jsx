import { Link } from "react-router-dom";
import { Card, ui } from "../../../shared/components/ui/Ui.jsx";
export function DashboardPanel({ metrics }) {
  return (
    <div className={ui.metrics}>
      {metrics.map((m) => (
        <Card key={m.label} className={ui.metric}>
          <small className={ui.muted}>{m.label}</small>
          <strong>{m.value ?? "Chưa xác định"}</strong>
          {m.to && <Link className={ui.metricLink} to={m.to}>{m.link || "Xem chi tiết →"}</Link>}
        </Card>
      ))}
    </div>
  );
}
