import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  AsyncPanel,
  ProgressIndicator,
  Button,
  ButtonLink,
  InlineNotice,
  AudioPlayer,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ChoiceGroup } from "../../../shared/components/forms/FormField.jsx";
export function QuizSessionPage() {
  const [params] = useSearchParams();
  const sessionId = params.get("session");
  const resource = useResource("getQuiz", sessionId);
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const action = useAction();
  const quiz = resource.data;
  const q = quiz?.questions[quiz.index];
  const answered = quiz?.answers[quiz.index] !== undefined;
  const resultLink = `/quiz/result${params.size ? `?${params}` : ""}`;
  const listening = params.get("returnTo") === "/pronunciation";
  return (
    <>
      <PageHeader title="Tập trung vào một câu">
        <ButtonLink variant="secondary" to={listening ? "/pronunciation" : "/quiz"}>
          {listening ? "Về phát âm" : "Về thiết lập"}
        </ButtonLink>
      </PageHeader>
      {quiz?.status === "SUBMITTED" ? (
        <ButtonLink to={resultLink}>Xem kết quả Quiz</ButtonLink>
      ) : q ? (
        <Card>
          <ProgressIndicator
            value={quiz.index + 1}
            total={quiz.questions.length}
            label="Tiến độ Quiz"
          />
          {q.audio && <AudioPlayer src={q.audio} label="Nghe câu hỏi" />}
          {q.prompt && <p lang="ja" className={ui.glyph}>
            {q.prompt}
          </p>}
          <ChoiceGroup
            legend="Chọn đáp án"
            value={answered ? String(quiz.answers[quiz.index]) : selected}
            onChange={setSelected}
            disabled={answered || action.busy}
            options={q.options.map((label, i) => ({ value: String(i), label }))}
          />
          {answered ? (
            <>
              <InlineNotice>
                {quiz.results[quiz.index]?.passed
                  ? "Đúng rồi!"
                  : "Chưa đúng."}{" "}
                {q.explanation}
              </InlineNotice>
              <Button
                isBusy={action.busy}
                onClick={() =>
                  action.run(
                    () => gateway.nextQuiz({ sessionId }),
                    (r) => {
                      setSelected(null);
                      if (r.status === "SUBMITTED") navigate(resultLink);
                    },
                  )
                }
              >
                Tiếp tục
              </Button>
            </>
          ) : (
            <Button
              disabled={selected === null}
              isBusy={action.busy}
              onClick={() =>
                action.run(() =>
                  gateway.answerQuiz({ sessionId, answer: Number(selected) }),
                )
              }
            >
              Kiểm tra đáp án
            </Button>
          )}
          <InlineNotice error>{action.error}</InlineNotice>
        </Card>
      ) : (
        <AsyncPanel
          {...resource} status={quiz ? "unavailable" : resource.status}
          message={quiz ? "Phiên quiz chưa có câu hỏi khả dụng." : resource.error}
          onRetry={resource.reload}
        />
      )}
    </>
  );
}
