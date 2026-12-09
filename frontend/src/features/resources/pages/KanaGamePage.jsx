import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  InlineNotice,
  ProgressIndicator,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ChoiceGroup } from "../../../shared/components/forms/FormField.jsx";
export function KanaGamePage() {
  const { gateway } = useGateway();
  const [started, setStarted] = useState(false);
  const [answer, setAnswer] = useState(null);
  const action = useAction();
  const r = useResource("getQuiz");
  const quiz = started ? r.data : null;
  const q = quiz?.questions[quiz.index];
  const done = quiz?.status === "SUBMITTED";
  const answered = quiz?.answers[quiz.index] !== undefined;
  return (
    <>
      <PageHeader
        title="Một trò nhỏ cùng Kana"
        description="Nhận diện 5 chữ. Kết quả được tính như Quiz, cùng giới hạn XP."
      />
      <Card>
        {!started ? (
          <>
            <p>Nhìn một chữ, chọn một âm. Không cần vội.</p>
            <Button
              isBusy={action.busy}
              onClick={() =>
                action.run(
                  () =>
                    gateway.startQuiz({
                      kind: "kana",
                      count: 5,
                      level: "Nhập môn",
                    }),
                  () => setStarted(true),
                )
              }
            >
              Bắt đầu trò chơi
            </Button>
          </>
        ) : done ? (
          <>
            <h2>{quiz.results.filter((r) => r.passed).length} / 5 câu đúng</h2>
            <p>+{quiz.results.reduce((n, r) => n + r.xp, 0)} XP mẫu</p>
            <Button onClick={() => setStarted(false)}>Chơi lượt khác</Button>
            <ButtonLink variant="secondary" to="/progress">
              Xem tiến độ
            </ButtonLink>
          </>
        ) : q ? (
          <>
            <ProgressIndicator
              value={quiz.index + 1}
              total={5}
              label="Tiến độ trò chơi"
            />
            <p className={ui.glyph} lang="ja">
              {q.prompt}
            </p>
            <ChoiceGroup
              legend="Chọn âm"
              value={answered ? String(quiz.answers[quiz.index]) : answer}
              options={q.options.map((label, i) => ({
                value: String(i),
                label,
              }))}
              onChange={setAnswer}
              disabled={answered}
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
                      () => setAnswer(null),
                    )
                  }
                >
                  Chữ tiếp
                </Button>
              </>
            ) : (
              <Button
                disabled={answer === null}
                isBusy={action.busy}
                onClick={() =>
                  action.run(() =>
                    gateway.answerQuiz({ answer: Number(answer) }),
                  )
                }
              >
                Chọn đáp án
              </Button>
            )}
          </>
        ) : (
          <p role="status">Đang chuẩn bị phiên mẫu…</p>
        )}
        <InlineNotice error>
          {action.error || (started && r.error)}
        </InlineNotice>
      </Card>
    </>
  );
}
