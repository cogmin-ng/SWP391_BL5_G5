import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  DataTable,
  StatusBadge,
} from "../../../shared/components/ui/Ui.jsx";
import { formatDate } from "../../../shared/utils/formatDate.js";
export function ExamHistoryPage() {
  const r = useResource("examHistory");
  return (
    <>
      <PageHeader
        title="Những lần thử sức"
        description="Mỗi lượt là một dấu mốc. Điểm cao nhất gộp giữa chế độ đang chờ quyết định (OPEN-11)."
      />
      <Card>
        {r.data ? (
          <DataTable
            caption="Lịch sử làm đề cá nhân"
            rows={r.data}
            columns={[
              { key: "title", label: "Đề" },
              {
                key: "mode",
                label: "Chế độ",
                render: (t) => (t.mode === "mock" ? "Thi thử" : "Luyện"),
              },
              {
                key: "startedAt",
                label: "Bắt đầu",
                render: (t) => formatDate(t.startedAt),
              },
              {
                key: "status",
                label: "Trạng thái",
                render: (t) => <StatusBadge>{t.status}</StatusBadge>,
              },
              {
                key: "result",
                label: "Điểm",
                render: (t) => (t.result ? `${t.result.total}/180` : "—"),
              },
              {
                key: "action",
                label: "Mở",
                render: (t) =>
                  t.status === "SUBMITTED" ? (
                    <ButtonLink
                      variant="tertiary"
                      to={`/exam/result?attempt=${t.id}`}
                    >
                      Kết quả
                    </ButtonLink>
                  ) : t.status === "IN_PROGRESS" ? (
                    <ButtonLink
                      variant="tertiary"
                      to={`/exam/session?attempt=${t.id}`}
                    >
                      Tiếp tục
                    </ButtonLink>
                  ) : (
                    <span>Đã bỏ lượt</span>
                  ),
              },
            ]}
          />
        ) : (
          <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
        )}
      </Card>
      <ButtonLink to="/exams" variant="secondary">
        Tìm một đề mới
      </ButtonLink>
    </>
  );
}
