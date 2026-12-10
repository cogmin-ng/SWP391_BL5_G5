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
  AsyncPanel,
  ProgressIndicator,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ChoiceGroup } from "../../../shared/components/forms/FormField.jsx";
export function KanaGamePage() {
  const { gateway } = useGateway();
  const [sessionId, setSessionId] = useState(null);
  const [answer, setAnswer] = useState(null);
  const [operationId, setOperationId] = useState(() => crypto.randomUUID());
  const action = useAction();
  const r = useResource(sessionId ? "getQuiz" : null, sessionId);
  const quiz = sessionId && r.data?.id === sessionId ? r.data : null;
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
        {!sessionId ? (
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
                      purpose: "kana-game",
                      operationId,
                    }),
                  ({ id }) => setSessionId(id),
                )
              }
            >
              Bắt đầu trò chơi
            </Button>
          </>
        ) : done ? (
          <>
            <h2>{quiz.results.filter((r) => r.passed).length} / 5 câu đúng</h2>
            <p>+{quiz.results.reduce((n, r) => n + r.xp, 0)} XP</p>
            <Button onClick={() => { setSessionId(null); setOperationId(crypto.randomUUID()); }}>Chơi lượt khác</Button>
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
              disabled={answered || action.busy}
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
                    gateway.answerQuiz({ sessionId, answer: Number(answer) }),
                  )
                }
              >
                Chọn đáp án
              </Button>
            )}
          </>
        ) : (
          <AsyncPanel status={r.status === "ready" ? "empty" : r.status}
            message={r.status === "ready" ? "Phiên trò chơi chưa có câu hỏi." : r.error}
            onRetry={r.reload} />
        )}
        <InlineNotice error>{action.error}</InlineNotice>
      </Card>
    </>
  );
}
