import { useResource } from "../../../shared/hooks/useResource.js";
import { useSearchParams } from "react-router-dom";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  StatusBadge,
  AudioPlayer,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
export function QuizResultPage() {
  const [params] = useSearchParams();
  const resource = useResource("getQuiz", params.get("session"));
  const listening = params.get("returnTo") === "/pronunciation";
  const q = resource.data;
  return (
    <>
      <PageHeader
        title="Một bước tiến nhỏ"
        description="Kết quả Quiz và cập nhật tiến độ."
      />
      {q?.status === "SUBMITTED" ? (
        <>
          <Card
            title={`${q.results.filter((r) => r.passed).length} / ${q.questions.length} câu đúng`}
          >
            <p>+{q.results.reduce((n, r) => n + r.xp, 0)} XP</p>
            <div className={ui.row}>
              <ButtonLink to={listening ? "/pronunciation" : "/review"}>
                {listening ? "Về phát âm" : "Ôn tiếp"}
              </ButtonLink>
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
                  <h3 lang="ja">{question.prompt || `Câu ${i + 1}`}</h3>
                  {question.audio && <AudioPlayer src={question.audio} label={`Nghe câu ${i + 1}`} />}
                  <p>
                    Bạn chọn: {question.options[q.answers[i]] || "—"} · Đáp án:{" "}
                    {question.options[question.correct] || "—"}
                  </p>
                  <small>{q.results[i]?.message || question.explanation}</small>
                </div>
                <div>
                  <StatusBadge>
                    {q.results[i]?.passed ? "Đúng" : "Sai"}
                  </StatusBadge>
                  <p>
                    {q.results[i]?.after && <>Mức {q.results[i].before?.level ?? "—"} →{" "}
                      {q.results[i].after.level} · </>}+{q.results[i]?.xp ?? 0} XP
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
