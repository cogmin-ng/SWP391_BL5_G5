import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Button,
  AsyncPanel,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { ClassFormDialog } from "../components/ClassFormDialog.jsx";
import { ClassWorkspace } from "../components/ClassWorkspace.jsx";
export function TeachingClassesPage() {
  const r = useResource("listClasses", true);
  const [create, setCreate] = useState(false);
  const [status, setStatus] = useState("all");
  return (
    <>
      <PageHeader
        title="Lớp đang giảng dạy"
        description="Chỉ các lớp bạn sở hữu. Khôi phục lớp không mở lại bài đã đóng."
      >
        <Button onClick={() => setCreate(true)}>Tạo lớp</Button>
      </PageHeader>
      <div className={ui.filters}>
        <FormField
          label="Trạng thái lớp"
          as="select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "ACTIVE", label: "Đang hoạt động" },
            { value: "ARCHIVED", label: "Đã lưu trữ" },
          ]}
        />
      </div>
      {r.data ? (
        <ClassWorkspace
          classes={r.data.filter(
            (c) => status === "all" || c.status === status,
          )}
          teaching
        />
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
      {create && <ClassFormDialog onClose={() => setCreate(false)} />}
    </>
  );
}
