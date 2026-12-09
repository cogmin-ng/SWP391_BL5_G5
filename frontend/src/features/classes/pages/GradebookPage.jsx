import { Navigate, useSearchParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { PageHeader, AsyncPanel } from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { Gradebook } from "../components/Gradebook.jsx";
export function GradebookPage() {
  const [params, setParams] = useSearchParams();
  const r = useResource("listClasses", true);
  const classId = params.get("class") || r.data?.[0]?.id;
  const current = useResource("getClass", classId, true);
  const assignmentId = params.get("assignment") || "";
  if (params.get("class")) {
    const filter = assignmentId ? `?assignment=${encodeURIComponent(assignmentId)}` : "";
    return <Navigate to={`/teacher/classes/${encodeURIComponent(classId)}/gradebook${filter}`} replace />;
  }
  return (
    <>
      <PageHeader
        title="Những bước tiến trong lớp"
        description="Bài làm, streak và tỷ lệ thuộc cấp của học viên thuộc lớp bạn sở hữu."
      />
      {r.data ? (
        <>
          <FormField
            label="Lớp giảng dạy"
            as="select"
            value={classId || ""}
            options={r.data.map((c) => ({ value: c.id, label: c.name }))}
            onChange={(e) => setParams({ class: e.target.value })}
          />
          {classId && (
            <FormField
              label="Bài giao"
              as="select"
              value={assignmentId}
              options={[
                { value: "", label: "Tất cả bài" },
                ...(current.data?.assignments || []).map((a) => ({
                  value: a.id,
                  label: a.title,
                })),
              ]}
              onChange={(e) =>
                setParams({ class: classId, assignment: e.target.value })
              }
            />
          )}
          {classId ? (
            <Gradebook
              key={`${classId}-${assignmentId}`}
              classId={classId}
              assignmentId={assignmentId}
            />
          ) : (
            <AsyncPanel status="empty" message="Chưa có lớp để xem kết quả." />
          )}
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
