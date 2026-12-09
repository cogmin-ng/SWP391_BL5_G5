import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  DataTable,
  DrawerPanel,
  InlineNotice,
  StatusBadge,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
export function ReportsPage() {
  const r = useResource("reports");
  const { gateway, user } = useGateway();
  const [status, setStatus] = useState("OPEN");
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState("");
  const action = useAction();
  const target = r.data?.find((r) => r.id === selected);
  return (
    <>
      <PageHeader
        title="Lắng nghe & hiệu đính"
        description={
          user.role === "Admin"
            ? "Báo lỗi đề, câu hỏi và ngữ pháp."
            : "Báo lỗi kanji, từ và góp ý chung."
        }
      />
      <FormField
        label="Trạng thái xử lý"
        as="select"
        value={status}
        options={["OPEN", "RESOLVED", "DISMISSED", "all"]}
        onChange={(e) => setStatus(e.target.value)}
      />
      <Card>
        {r.data ? (
          <DataTable
            caption="Hộp báo lỗi theo quyền xử lý"
            rows={r.data.filter((r) => status === "all" || r.status === status)}
            columns={[
              { key: "targetType", label: "Loại" },
              { key: "description", label: "Nội dung" },
              {
                key: "status",
                label: "Trạng thái",
                render: (r) => <StatusBadge>{r.status}</StatusBadge>,
              },
              {
                key: "action",
                label: "Mở",
                render: (r) => (
                  <Button
                    variant="tertiary"
                    onClick={() => {
                      setSelected(r.id);
                      setNote(r.note || "");
                    }}
                  >
                    Xem & xử lý
                  </Button>
                ),
              },
            ]}
          />
        ) : (
          <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
        )}
      </Card>
      {target && (
        <DrawerPanel
          title="Chi tiết báo lỗi / góp ý"
          onClose={() => setSelected(null)}
        >
          <p>{target.description}</p>
          <p>
            {target.targetType} · {target.targetId || "Góp ý chung"} ·{" "}
            {target.status}
          </p>
          {target.targetType !== "feedback" && (
            <ButtonLink
              variant="secondary"
              to={
                ["kanji", "word"].includes(target.targetType)
                  ? `/content/dictionary/${target.targetId}`
                  : `/admin/moderation?target=${target.targetId}`
              }
            >
              Mở nội dung để sửa / hậu kiểm
            </ButtonLink>
          )}
          {target.status === "OPEN" ? (
            <form onSubmit={(e) => e.preventDefault()}>
              <FormField
                label="Ghi chú xử lý"
                as="textarea"
                required
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <InlineNotice error>{action.error}</InlineNotice>
              <Button
                isBusy={action.busy}
                onClick={() =>
                  action.run(
                    () =>
                      gateway.resolveReport({
                        reportId: target.id,
                        status: "RESOLVED",
                        note,
                      }),
                    () => setSelected(null),
                  )
                }
              >
                Đã giải quyết
              </Button>
              <Button
                variant="secondary"
                isBusy={action.busy}
                onClick={() =>
                  action.run(
                    () =>
                      gateway.resolveReport({
                        reportId: target.id,
                        status: "DISMISSED",
                        note,
                      }),
                    () => setSelected(null),
                  )
                }
              >
                Bác bỏ có ghi chú
              </Button>
              <p>
                <small>
                  Chỉ giải quyết sau khi nội dung đã được sửa/gỡ. Chưa xong giữ
                  OPEN.
                </small>
              </p>
            </form>
          ) : (
            <p>{target.note}</p>
          )}
        </DrawerPanel>
      )}
    </>
  );
}
