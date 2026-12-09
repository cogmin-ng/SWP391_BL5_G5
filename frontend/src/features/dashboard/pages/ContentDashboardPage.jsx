import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  AsyncPanel,
  DataTable,
} from "../../../shared/components/ui/Ui.jsx";
import { DashboardPanel } from "../components/DashboardPanel.jsx";
import { DashboardInsights } from "../components/DashboardInsights.jsx";
export function ContentDashboardPage() {
  const r = useResource("contentData");
  const reports = useResource("reports");
  const d = r.data;
  return (
    <>
      <PageHeader
        title="Chăm chút từng nội dung"
        description="Từ dữ liệu chính xác đến một trải nghiệm học tốt hơn."
      />
      {d ? (
        <>
          <DashboardPanel
            metrics={[
              {
                label: "Nghĩa chưa kiểm",
                value: d.items.filter((i) => !i.verified).length,
                to: "/content/dictionary",
              },
              {
                label: "Nội dung bị gỡ",
                value:
                  d.exams.filter((e) => e.status === "HIDDEN").length +
                  d.grammar
                    .flatMap((g) => g.versions)
                    .filter((v) => v.status === "HIDDEN").length,
                to: "/content/exams",
              },
              {
                label: "Báo lỗi & góp ý OPEN",
                value: reports.data?.filter((r) => r.status === "OPEN").length,
                to: "/reports",
              },
              {
                label: "Bản nháp đề",
                value: d.exams.filter((e) => e.status === "DRAFT").length,
                to: "/content/exams",
              },
            ]}
          />
          <DashboardInsights
            title="Câu hỏi có thể dùng theo cấp"
            description="So sánh số câu hỏi chưa bị gỡ giữa N5 và N4."
            series={["N5", "N4"].map((level) => ({
              label: level, value: d.questions.filter((question) => question.level === level && !question.removed).length,
            }))}
            source="Lấy từ ngân hàng câu hỏi. Mỗi câu chưa bị gỡ được tính một lần ở cấp JLPT của nó, kể cả câu thuộc nhóm."
            usage="Nhận ra cấp nào cần bổ sung câu hỏi trước khi biên tập đề thi."
            actions={[
              { to: "/content/questions/new", label: "Tạo câu hỏi", description: "Bổ sung câu vào ngân hàng theo cấp và phần." },
              { to: "/content/exams", label: "Mở danh sách đề thi", description: "Tiếp tục biên tập hoặc xem trạng thái đề." },
            ]}
          />
          <Card title="Ngân hàng câu hỏi">
            <DataTable
              caption="Câu theo cấp và phần"
              rows={["N5", "N4"].flatMap((level) =>
                [0, 1, 2].map((section) => ({
                  id: `${level}-${section}`,
                  level,
                  section: section + 1,
                  count: d.questions.filter(
                    (q) => q.level === level && q.section === section,
                  ).length,
                })),
              )}
              columns={[
                { key: "level", label: "Cấp" },
                { key: "section", label: "Phần" },
                { key: "count", label: "Số câu" },
              ]}
            />
          </Card>
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
