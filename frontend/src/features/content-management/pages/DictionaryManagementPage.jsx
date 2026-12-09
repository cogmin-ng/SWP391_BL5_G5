import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  DataTable,
  StatusBadge,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { ImportDataDialog } from "../components/ImportDataDialog.jsx";
export function DictionaryManagementPage() {
  const r = useResource("contentData");
  const [level, setLevel] = useState("all");
  const [topic, setTopic] = useState("all");
  const [verified, setVerified] = useState("all");
  const [open, setOpen] = useState(false);
  return (
    <>
      <PageHeader
        title="Dữ liệu từ điển"
        description="Sửa có hiệu lực ngay và được lưu lịch sử; không qua hậu kiểm Admin."
      >
        <Button onClick={() => setOpen(true)}>Nhập CSV / JSON</Button>
      </PageHeader>
      <Card>
        {r.data ? (
          <DataTable
            caption="Kanji và từ vựng"
            searchLabel="Tìm chữ hoặc nghĩa"
            filters={<>
        <FormField
          label="Cấp"
          as="select"
          value={level}
          options={["all", "N5", "N4"]}
          onChange={(e) => setLevel(e.target.value)}
        />
        <FormField
          label="Chủ đề"
          as="select"
          value={topic}
          options={[
            { value: "all", label: "Tất cả" },
            ...(r.data?.topics || []).map((t) => ({
              value: t.id,
              label: t.name,
            })),
          ]}
          onChange={(e) => setTopic(e.target.value)}
        />
        <FormField
          label="Nghĩa"
          as="select"
          value={verified}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "pending", label: "Chưa kiểm" },
          ]}
          onChange={(e) => setVerified(e.target.value)}
        />
            </>}
            rows={r.data.items.filter(
              (i) =>
                (level === "all" || i.level === level) &&
                (topic === "all" || i.topicId === topic) &&
                (verified === "all" || !i.verified),
            )}
            columns={[
              { key: "text", label: "Nội dung" },
              { key: "meaning", label: "Nghĩa" },
              { key: "level", label: "Cấp" },
              {
                key: "verified",
                label: "Kiểm nghĩa",
                render: (i) => (
                  <StatusBadge>
                    {i.verified ? "Đã kiểm" : "Chưa kiểm"}
                  </StatusBadge>
                ),
              },
              {
                key: "action",
                label: "Mở",
                render: (i) => (
                  <ButtonLink
                    to={`/content/dictionary/${i.id}`}
                    variant="tertiary"
                  >
                    Biên tập
                  </ButtonLink>
                ),
              },
            ]}
          />
        ) : (
          <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
        )}
      </Card>
      {open && <ImportDataDialog onClose={() => setOpen(false)} />}
    </>
  );
}
