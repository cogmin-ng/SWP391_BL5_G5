import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ReportDialog } from "../../reports/index.js";
import { isPassed } from "../model/examContract.js";
export function ExamResultPage() {
  const [params] = useSearchParams();
  const r = useResource("getAttempt", params.get("attempt"));
  const [report, setReport] = useState(false);
  const t = r.data;
  return (
    <>
      <PageHeader
        title="Nhìn lại bước tiến"
        description="Điểm luyện tập mô phỏng, không phải điểm JLPT chính thức."
      />
      {t?.status === "SUBMITTED" ? (
        <>
          <div className={ui.overview}>
            <Card title={`${t.result.total} / 180`}>
              <p>
                Hai phần đầu: {t.result.first} / 120 · Nghe:{" "}
                {t.result.listening} / 60
              </p>
              {t.mode === "mock" && (
                <StatusBadge>
                  {isPassed(t.result, t.level) ? "Đỗ" : "Trượt"}
                  {t.type === "shortened" ? " dự kiến" : ""}
                </StatusBadge>
              )}
              <p>
                {t.mode === "practice"
                  ? "Chế độ Luyện không kết luận đỗ/trượt."
                  : `Mốc tổng ${t.level === "N4" ? 90 : 80}, sàn hai phần đầu 38, nghe 19.`}
              </p>
              <div className={ui.row}>
                <ButtonLink to={`/exams/${t.examId}`}>
                  Về thông tin đề
                </ButtonLink>
                <ButtonLink variant="secondary" to="/exam/history">
                  Lịch sử
                </ButtonLink>
                {t.assignmentId && (
                  <ButtonLink
                    to={`/assignments/${t.assignmentId}`}
                    variant="secondary"
                  >
                    Về bài giao
                  </ButtonLink>
                )}
                <Button variant="tertiary" onClick={() => setReport(true)}>
                  Báo lỗi đề
                </Button>
              </div>
            </Card>
            <Card title="Theo từng phần">
              {t.sections.map((s, i) => (
                <p key={s.name}>
                  {s.name}: {t.result.counts[i].correct} /{" "}
                  {t.result.counts[i].total} câu đúng
                </p>
              ))}
            </Card>
          </div>
          <Card title="Đáp án & giải thích">
            {t.questions.map((q, i) => (
              <details key={q.id}>
                <summary>
                  {i + 1}. {q.prompt}
                </summary>
                <p>
                  Bạn chọn: {q.options[t.answers[q.id]] || "Chưa trả lời"} · Đáp
                  án: {q.options[q.correct]}
                </p>
                <p>{q.explanation}</p>
              </details>
            ))}
          </Card>
        </>
      ) : (
        <AsyncPanel
          status={t ? "unavailable" : r.status}
          message={
            r.error ||
            "Chỉ xem đáp án sau khi nộp cả đề; lượt bỏ không có điểm."
          }
          onRetry={r.reload}
        />
      )}
      {report && t && (
        <ReportDialog
          targetType="exam"
          targetId={t.examId}
          onClose={() => setReport(false)}
        />
      )}
    </>
  );
}
