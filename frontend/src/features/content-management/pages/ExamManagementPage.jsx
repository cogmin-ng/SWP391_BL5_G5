import { useState } from "react";
import { Link } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  DataTable,
  StatusBadge,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { ContentActions } from "../components/ContentActions.jsx";
const statusLabels = {
  DRAFT: "Bản nháp",
  PUBLISHED: "Đã đăng",
  HIDDEN: "Đã ẩn",
  ARCHIVED: "Đã lưu trữ",
};
export function ExamManagementPage() {
  const r = useResource("contentData");
  const [status, setStatus] = useState("all");
  return (
    <>
      <PageHeader
        title="Quản lý đề thi"
        description="Đăng ngay khi đủ điều kiện, Admin hậu kiểm sau. Bản đã đăng được khóa."
      >
        <ButtonLink to="/content/exams/new">Tạo đề</ButtonLink>
      </PageHeader>
      <Card>
        {r.data ? (
          <DataTable
            caption="Đề thi theo vòng đời"
            filters={<FormField
              label="Vòng đời"
              as="select"
              value={status}
              options={[
                { value: "all", label: "Tất cả trạng thái" },
                ...Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
              ]}
              onChange={(e) => setStatus(e.target.value)}
            />}
            rows={r.data.exams.filter(
              (e) => status === "all" || e.status === status,
            )}
            columns={[
              {
                key: "title",
                label: "Tên đề",
                render: (e) => (
                  <Link to={`/content/exams/${e.id}`}>
                    {e.title}
                  </Link>
                ),
              },
              { key: "level", label: "Cấp" },
              {
                key: "status",
                label: "Trạng thái",
                searchValue: (e) => statusLabels[e.status] || e.status,
                render: (e) => (
                  <StatusBadge>
                    {statusLabels[e.status] || e.status} · {e.reviewed ? "Đã kiểm" : "Chưa hậu kiểm"}
                  </StatusBadge>
                ),
              },
              {
                key: "action",
                label: "Thao tác",
                render: (e) => <ContentActions kind="exam" item={e} />,
              },
            ]}
          />
        ) : (
          <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
        )}
      </Card>
    </>
  );
}
