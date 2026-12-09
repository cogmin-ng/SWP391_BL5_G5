import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  AsyncPanel,
  DataTable,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { formatDate } from "../../../shared/utils/formatDate.js";
export function AuditLogPage() {
  const r = useResource("adminData");
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  return (
    <>
      <PageHeader
        title="Nhật ký quản trị"
        description="Chỉ đọc. Người thực hiện, thời điểm, đối tượng và lý do; thời hạn lưu 180 ngày."
      />
      <div className={ui.filters}>
        <FormField
          label="Người thực hiện"
          value={actor}
          onChange={(e) => setActor(e.target.value)}
        />
        <FormField
          label="Loại thao tác"
          value={action}
          onChange={(e) => setAction(e.target.value)}
        />
        <FormField
          label="Từ ngày (VN)"
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <FormField
          label="Đến ngày (VN)"
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>
      <Card>
        {r.data ? (
          <DataTable
            caption="Lịch sử thao tác"
            rows={r.data.audit.filter(
              (r) =>
                r.actorId.includes(actor) &&
                r.action.includes(action.toUpperCase()) &&
                (!from || r.createdAt >= `${from}T00:00:00+07:00`) &&
                (!to ||
                  Date.parse(r.createdAt) <=
                    Date.parse(`${to}T23:59:59+07:00`)),
            )}
            columns={[
              { key: "actorId", label: "Người làm" },
              { key: "action", label: "Thao tác" },
              { key: "targetId", label: "Đối tượng" },
              {
                key: "createdAt",
                label: "Thời điểm",
                render: (r) => formatDate(r.createdAt),
              },
              { key: "reason", label: "Lý do" },
            ]}
          />
        ) : (
          <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
        )}
      </Card>
    </>
  );
}
