import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  BrowseGrid,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
export function ExamCatalogPage() {
  const r = useResource("listExams");
  const [level, setLevel] = useState("all");
  const [type, setType] = useState("all");
  const exams = r.data?.filter(
    (e) =>
      (level === "all" || e.level === level) &&
      (type === "all" || e.type === type),
  );
  return (
    <>
      <PageHeader
        title="Đo một bước tiến"
        description="Luyện theo nhịp riêng, hoặc thử sức trong một phiên có giờ."
      >
        <ButtonLink to="/exam/history" variant="secondary">
          Lịch sử làm đề
        </ButtonLink>
      </PageHeader>
      <div className={ui.filters}>
        <FormField
          label="Cấp JLPT"
          as="select"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          options={[{ value: "all", label: "Tất cả" }, "N5", "N4"]}
        />
        <FormField
          label="Loại đề"
          as="select"
          value={type}
          onChange={(e) => setType(e.target.value)}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "shortened", label: "Rút gọn" },
            { value: "full", label: "Đầy đủ" },
          ]}
        />
      </div>
      {r.data ? (
        <BrowseGrid rows={exams} searchableText={(exam) => `${exam.title} ${exam.level}`}
          label="Tìm đề JLPT" emptyMessage="Chưa có đề phù hợp.">
            {(e) => (
              <Card key={e.id}>
                <StatusBadge>
                  {e.level} · {e.type === "shortened" ? "Rút gọn" : "Đầy đủ"}
                </StatusBadge>
                <h2>{e.title}</h2>
                <p>
                  {e.questionCount} câu · 3 phần ·{" "}
                  {e.sections.reduce((n, s) => n + s.minutes, 0)} phút mẫu
                </p>
                <p>
                  <small>
                    {e.reviewed ? "Đã hậu kiểm" : "Chưa hậu kiểm"} · {e.source}
                  </small>
                </p>
                <ButtonLink to={`/exams/${e.id}`}>Xem thông tin đề</ButtonLink>
              </Card>
            )}
        </BrowseGrid>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
