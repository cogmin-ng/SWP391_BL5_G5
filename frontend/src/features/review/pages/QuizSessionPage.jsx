import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ChoiceGroup } from "../../../shared/components/forms/FormField.jsx";
export function QuizSessionPage() {
  const resource = useResource("getQuiz");
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const action = useAction();
  const quiz = resource.data;
  const q = quiz?.questions[quiz.index];
  const answered = quiz?.answers[quiz.index] !== undefined;
  return (
    <>
      <PageHeader title="Tập trung vào một câu">
        <ButtonLink variant="secondary" to="/quiz">
          Về thiết lập
        </ButtonLink>
      </PageHeader>
      {quiz ? (
        <Card>
          <ProgressIndicator
            value={quiz.index + 1}
            total={quiz.questions.length}
            label="Tiến độ Quiz"
          />
          <p lang="ja" className={ui.glyph}>
            {q.prompt}
          </p>
          <ChoiceGroup
            legend="Chọn đáp án"
            value={answered ? String(quiz.answers[quiz.index]) : selected}
            onChange={setSelected}
            disabled={answered || quiz.status === "SUBMITTED"}
            options={q.options.map((label, i) => ({ value: String(i), label }))}
          />
          {answered ? (
            <>
              <InlineNotice>
                {quiz.answers[quiz.index] === q.correct
                  ? "Đúng rồi!"
                  : "Chưa đúng."}{" "}
                {q.explanation}
              </InlineNotice>
              <Button
                isBusy={action.busy}
                onClick={() =>
                  action.run(
                    () => gateway.nextQuiz(),
                    (r) => {
                      setSelected(null);
                      if (r.status === "SUBMITTED") navigate("/quiz/result");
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
                  gateway.answerQuiz({ answer: Number(selected) }),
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
          {...resource}
          message={resource.error}
          onRetry={resource.reload}
        />
      )}
    </>
  );
}
