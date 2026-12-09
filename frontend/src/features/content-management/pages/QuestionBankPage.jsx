import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  DataTable,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
export function QuestionBankPage() {
  const r = useResource("contentData");
  const [level, setLevel] = useState("all");
  const [section, setSection] = useState("all");
  const [kind, setKind] = useState("all");
  const [source, setSource] = useState("all");
  return (
    <>
      <PageHeader
        title="Ngân hàng câu hỏi"
        description="Câu và nhóm dùng trong đề thi; bài tập ngữ pháp được quản lý riêng."
      >
        <ButtonLink to="/content/questions/new">Tạo câu hỏi</ButtonLink>
        <ButtonLink variant="secondary" to="/content/questions/new?group=new">
          Tạo nhóm câu hỏi
        </ButtonLink>
      </PageHeader>
      <div className={ui.filters}>
        <FormField
          label="Cấp"
          as="select"
          value={level}
          options={["all", "N5", "N4"]}
          onChange={(e) => setLevel(e.target.value)}
        />
        <FormField
          label="Phần"
          as="select"
          value={section}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "0", label: "Từ vựng" },
            { value: "1", label: "Ngữ pháp & đọc" },
            { value: "2", label: "Nghe" },
          ]}
          onChange={(e) => setSection(e.target.value)}
        />
        <FormField
          label="Dạng"
          as="select"
          value={kind}
          options={["all", "choice", "star"]}
          onChange={(e) => setKind(e.target.value)}
        />
        <FormField
          label="Nguồn"
          as="select"
          value={source}
          options={["all", "Tự soạn", "AI hỗ trợ"]}
          onChange={(e) => setSource(e.target.value)}
        />
      </div>
      <Card>
        {r.data ? (
          <DataTable
            caption="Câu hỏi và nhóm liên quan"
            rows={r.data.questions.filter(
              (q) =>
                (level === "all" || q.level === level) &&
                (section === "all" || q.section === Number(section)) &&
                (kind === "all" || q.kind === kind) &&
                (source === "all" || q.source === source),
            )}
            columns={[
              { key: "prompt", label: "Nội dung" },
              { key: "groupId", label: "Nhóm" },
              { key: "level", label: "Cấp" },
              { key: "section", label: "Phần", render: (q) => q.section + 1 },
              {
                key: "state",
                label: "Tình trạng",
                render: (q) => (
                  <StatusBadge>
                    {q.removed
                      ? "Bị gỡ"
                      : q.locked
                        ? "Đã khóa sửa"
                        : "Có thể sửa"}
                  </StatusBadge>
                ),
              },
              {
                key: "action",
                label: "Mở",
                render: (q) => (
                  <ButtonLink
                    variant="tertiary"
                    to={`/content/questions/${q.id}`}
                  >
                    Xem / biên tập
                  </ButtonLink>
                ),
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
