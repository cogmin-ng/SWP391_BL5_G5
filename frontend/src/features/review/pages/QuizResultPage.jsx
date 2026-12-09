import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
export function QuizResultPage() {
  const resource = useResource("getQuiz");
  const q = resource.data;
  return (
    <>
      <PageHeader
        title="Một bước tiến nhỏ"
        description="Kết quả Quiz và cập nhật tiến độ mô phỏng."
      />
      {q?.status === "SUBMITTED" ? (
        <>
          <Card
            title={`${q.results.filter((r) => r.passed).length} / ${q.questions.length} câu đúng`}
          >
            <p>+{q.results.reduce((n, r) => n + r.xp, 0)} XP mẫu</p>
            <div className={ui.row}>
              <ButtonLink to="/review">Ôn tiếp</ButtonLink>
              <ButtonLink to="/quiz" variant="secondary">
                Quiz mới
              </ButtonLink>
              <ButtonLink to="/progress" variant="tertiary">
                Xem tiến độ
              </ButtonLink>
            </div>
          </Card>
          <Card title="Nhìn lại từng câu">
            {q.questions.map((question, i) => (
              <div className={ui.listRow} key={question.id}>
                <div>
                  <h3 lang="ja">{question.prompt}</h3>
                  <p>
                    Bạn chọn: {question.options[q.answers[i]]} · Đáp án:{" "}
                    {question.options[question.correct]}
                  </p>
                  <small>{q.results[i].message}</small>
                </div>
                <div>
                  <StatusBadge>
                    {q.results[i].passed ? "Đúng" : "Sai"}
                  </StatusBadge>
                  <p>
                    Mức {q.results[i].before?.level} →{" "}
                    {q.results[i].after?.level} · +{q.results[i].xp} XP
                  </p>
                </div>
              </div>
            ))}
          </Card>
        </>
      ) : (
        <AsyncPanel
          status={q ? "unavailable" : resource.status}
          message={q ? "Hãy hoàn tất Quiz để xem tổng kết." : resource.error}
          onRetry={resource.reload}
        />
      )}
    </>
  );
}
