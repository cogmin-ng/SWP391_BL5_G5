import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  Card,
  Button,
  AsyncPanel,
  DataTable,
  DrawerPanel,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { downloadFile } from "../../../shared/utils/formatDate.js";
function csvCell(value) {
  return `"${String(value ?? "")
    .replace(/^\s*[=+@-]/, "'")
    .replaceAll('"', '""')}"`;
}
export function Gradebook({ classId, assignmentId = "" }) {
  const r = useResource("getGradebook", classId, assignmentId);
  const { gateway } = useGateway();
  const [student, setStudent] = useState(null);
  const [comment, setComment] = useState("");
  const action = useAction();
  const submitted = r.data?.filter((row) => row.status === "SUBMITTED") || [];
  const scores = submitted.map((row) => row.score).filter(Number.isFinite);
  const average = scores.length
    ? new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 })
      .format(scores.reduce((sum, score) => sum + score, 0) / scores.length)
    : "Chưa có điểm";
  return (
    <Card title="Theo dõi kết quả">
      {r.data ? (
        <>
          <dl className={ui.metrics}>
            <div className={ui.card}><dt>Điểm trung bình</dt><dd><strong>{average}</strong></dd></div>
            <div className={ui.card}><dt>Lượt đã nộp</dt><dd><strong>{submitted.length} / {r.data.length}</strong></dd></div>
            <div className={ui.card}><dt>Nộp trễ</dt><dd><strong>{submitted.filter((row) => row.isLate).length}</strong></dd></div>
          </dl>
          <p className={ui.muted}>Điểm trung bình chỉ tính {scores.length} lượt có điểm số trong phạm vi đang xem.</p>
          <Button
            variant="secondary"
            onClick={() => {
              const rows = [
                [
                  "Học viên",
                  "Bài giao",
                  "Trạng thái",
                  "Trễ",
                  "Điểm",
                  "Nhận xét",
                ],
                ...r.data.map((row) => [
                  row.name,
                  row.assignmentTitle,
                  row.status,
                  row.isLate ? "Trễ" : "",
                  row.score ?? "",
                  row.comment,
                ]),
              ];
              downloadFile(
                "komorebi-gradebook.csv",
                "\ufeff" +
                  rows.map((row) => row.map(csvCell).join(",")).join("\r\n"),
                "text/csv;charset=utf-8",
              );
            }}
          >
            Xuất CSV
          </Button>
          <DataTable
            caption="Kết quả thuộc lớp sở hữu"
            rows={r.data}
            columns={[
              {
                key: "name",
                label: "Học viên",
                render: (row) => (
                  <>
                    {row.name}
                    {row.left && <small> · Đã rời lớp</small>}
                  </>
                ),
              },
              { key: "assignmentTitle", label: "Bài giao" },
              {
                key: "status",
                label: "Trạng thái",
                render: (row) => `${row.status}${row.isLate ? " · Trễ" : ""}`,
              },
              {
                key: "score",
                label: "Điểm",
                render: (row) => row.score ?? "—",
              },
              {
                key: "summary",
                label: "Tiến độ",
                render: (row) => `${row.streak} ngày · ${row.mastery ?? "—"}%`,
              },
              {
                key: "detail",
                label: "Chi tiết",
                render: (row) => (
                  <Button
                    variant="tertiary"
                    onClick={() => {
                      setStudent(row);
                      setComment(row.comment || "");
                    }}
                  >
                    Nhận xét
                  </Button>
                ),
              },
            ]}
          />
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
      {student && (
        <DrawerPanel
          title={`Nhận xét · ${student.name}`}
          onClose={() => setStudent(null)}
        >
          <p>
            {student.assignmentTitle} · {student.status}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              action.run(
                () =>
                  gateway.saveComment({ submissionId: student.id, comment }),
                () => setStudent(null),
              );
            }}
          >
            <FormField
              label="Nhận xét cho học viên"
              as="textarea"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <InlineNotice error>{action.error}</InlineNotice>
            <Button type="submit" isBusy={action.busy}>
              Lưu nhận xét
            </Button>
          </form>
          <p>Điểm tự động không chỉnh sửa tại đây.</p>
        </DrawerPanel>
      )}
    </Card>
  );
}
