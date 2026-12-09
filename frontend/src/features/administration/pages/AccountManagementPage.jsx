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
import { CreateStaffAccountDialog } from "../components/CreateStaffAccountDialog.jsx";
export function AccountManagementPage() {
  const r = useResource("adminData");
  const { gateway } = useGateway();
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState(null);
  const [create, setCreate] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const target = r.data?.accounts.find((a) => a.id === selected);
  return (
    <>
      <PageHeader
        title="Quản lý tài khoản"
        description="Tài khoản, trạng thái và khóa tạm. Mọi thao tác quản trị được ghi nhật ký."
      >
        <Button onClick={() => setCreate(true)}>Tạo tài khoản nội bộ</Button>
      </PageHeader>
      <Card>
        {r.data ? (
          <DataTable
            caption="Danh sách tài khoản"
            searchLabel="Tìm họ tên hoặc email"
            filters={<>
        <FormField
          label="Vai trò"
          as="select"
          value={role}
          options={["all", "Learner", "Teacher", "Content Manager", "Admin"]}
          onChange={(e) => setRole(e.target.value)}
        />
        <FormField
          label="Trạng thái"
          as="select"
          value={status}
          options={["all", "ACTIVE", "INACTIVE", "PENDING_DELETION", "DELETED"]}
          onChange={(e) => setStatus(e.target.value)}
        />
            </>}
            rows={r.data.accounts.filter(
              (a) =>
                (role === "all" || a.role === role) &&
                (status === "all" || a.status === status),
            )}
            columns={[
              { key: "name", label: "Họ tên" },
              { key: "email", label: "Email" },
              { key: "role", label: "Vai trò" },
              {
                key: "status",
                label: "Trạng thái",
                render: (a) => (
                  <StatusBadge>
                    {a.status}
                    {a.lockedUntil ? " · Khóa tạm" : ""}
                  </StatusBadge>
                ),
              },
              {
                key: "action",
                label: "Mở",
                render: (a) => (
                  <Button variant="tertiary" onClick={() => setSelected(a.id)}>
                    Chi tiết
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
        <DrawerPanel title={target.name} onClose={() => setSelected(null)}>
          <p>
            {target.email} · {target.role}
          </p>
          <p>{target.status}</p>
          <p>
            {target.forcePassword
              ? "Cần đổi mật khẩu lần đầu"
              : "Đã qua bước mật khẩu"}
          </p>
          <div className={ui.row}>
            {target.status === "ACTIVE" && (
              <Button
                variant="danger"
                onClick={() =>
                  setConfirm({ accountId: target.id, action: "deactivate" })
                }
              >
                Vô hiệu hóa
              </Button>
            )}
            {target.status === "INACTIVE" && (
              <Button
                onClick={() =>
                  setConfirm({ accountId: target.id, action: "activate" })
                }
              >
                Kích hoạt lại
              </Button>
            )}
            {target.lockedUntil && (
              <Button
                variant="secondary"
                onClick={() =>
                  setConfirm({ accountId: target.id, action: "unlock" })
                }
              >
                Mở khóa tạm
              </Button>
            )}
          </div>
        </DrawerPanel>
      )}
      {create && <CreateStaffAccountDialog onClose={() => setCreate(false)} />}
      {confirm && (
        <ActionConfirmationDialog
          title="Xác nhận thay đổi tài khoản"
          description="Hệ thống kiểm lại trạng thái, không tự vô hiệu hóa Admin hiện tại và bảo toàn Admin ACTIVE cuối cùng."
          onConfirm={() => gateway.changeAccount(confirm)}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}
