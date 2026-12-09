import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader,
  Card,
  Button,
  AsyncPanel,
  DataTable,
  DrawerPanel,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
export function TeacherManagementPage() {
  const r = useResource("adminData");
  const { gateway } = useGateway();
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const target = r.data?.applications.find((a) => a.id === selected);
  return (
    <>
      <PageHeader
        title="Đơn & trạng thái giáo viên"
        description="Duyệt cấp thêm quyền Teacher; tạm ngưng giữ quyền Learner của tài khoản hợp lệ."
      />
      <FormField
        label="Trạng thái đơn"
        as="select"
        value={status}
        options={[
          "all",
          "PENDING",
          "APPROVED",
          "REJECTED",
          "WITHDRAWN",
          "SUSPENDED",
        ]}
        onChange={(e) => setStatus(e.target.value)}
      />
      <Card>
        {r.data ? (
          <DataTable
            caption="Hồ sơ và trạng thái giáo viên"
            rows={r.data.applications.filter(
              (a) => status === "all" || a.status === status,
            )}
            columns={[
              { key: "name", label: "Người nộp" },
              { key: "certificate", label: "Chứng chỉ" },
              {
                key: "status",
                label: "Trạng thái",
                render: (a) => <StatusBadge>{a.status}</StatusBadge>,
              },
              {
                key: "action",
                label: "Mở",
                render: (a) => (
                  <Button variant="tertiary" onClick={() => setSelected(a.id)}>
                    Xem hồ sơ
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
          title={`Hồ sơ · ${target.name}`}
          onClose={() => setSelected(null)}
        >
          {["experience", "certificate", "specialty", "region", "contact"].map(
            (k) => (
              <p key={k}>{target[k]}</p>
            ),
          )}
          <p>Lý do từ chối trước: {target.previousReason || "Không có"}</p>
          <p>Lý do hiện hành: {target.reason || "Không có"}</p>
          <div className={ui.row}>
            {(target.status === "PENDING"
              ? ["approve", "reject"]
              : target.status === "APPROVED"
                ? ["suspend"]
                : target.status === "SUSPENDED"
                  ? ["restore"]
                  : []
            ).map((action) => (
              <Button
                key={action}
                variant={action === "approve" ? "primary" : "secondary"}
                onClick={() => setConfirm({ action, applicationId: target.id })}
              >
                {
                  {
                    approve: "Duyệt",
                    reject: "Từ chối",
                    suspend: "Tạm ngưng",
                    restore: "Khôi phục",
                  }[action]
                }
              </Button>
            ))}
          </div>
        </DrawerPanel>
      )}
      {confirm && (
        <ActionConfirmationDialog
          title={
            {
              approve: "Duyệt đơn giáo viên?",
              reject: "Từ chối đơn?",
              suspend: "Tạm ngưng giáo viên?",
              restore: "Khôi phục giáo viên?",
            }[confirm.action]
          }
          description={
            confirm.action === "suspend"
              ? "Ẩn hồ sơ, lưu trữ mọi lớp và đóng bài OPEN."
              : confirm.action === "restore"
                ? "Khôi phục quyền; mọi lớp vẫn ARCHIVED."
                : "Thay đổi được ghi nhật ký và gửi thông báo cho người nộp."
          }
          reasonRequired={["reject", "suspend"].includes(confirm.action)}
          onConfirm={(reason) => gateway.changeTeacher({ ...confirm, reason })}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}
