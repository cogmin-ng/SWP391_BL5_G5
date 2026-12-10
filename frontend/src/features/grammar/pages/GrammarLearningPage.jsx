import { useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  JapaneseText,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ChoiceGroup } from "../../../shared/components/forms/FormField.jsx";
import { LearningResultPanel } from "../../../shared/components/feedback/LearningResultPanel.jsx";
import { ReportDialog } from "../../reports/index.js";
export function GrammarLearningPage() {
  const { id } = useParams();
  const resource = useResource("getGrammar", id);
  return resource.data ? (
    <GrammarLesson
      key={`${id}-${resource.data.current.id}`}
      point={resource.data}
    />
  ) : (
    <>
      <PageHeader title="Học & ôn ngữ pháp" />
      <AsyncPanel
        {...resource}
        message={resource.error}
        onRetry={resource.reload}
      />
    </>
  );
}
function GrammarLesson({ point }) {
  const { gateway, user } = useGateway();
  const [params] = useSearchParams();
  const [answers, setAnswers] = useState({});
  const [report, setReport] = useState(false);
  const [result, setResult] = useState(null);
  const operation = useRef(null);
  const action = useAction();
  const v = point.current;
  const returnTo = params.get("assignment")
    ? `/assignments/${params.get("assignment")}`
    : params.get("returnTo") === "/review" ? "/review" : "/grammar";
  return (
    <>
      <PageHeader
        title={point.title}
        description={`${point.level} · Bài ${point.order} · Phiên bản ${v.version}`}
      >
        <ButtonLink to={returnTo} variant="secondary">
          Về danh sách
        </ButtonLink>
        <Button variant="tertiary" onClick={() => setReport(true)}>
          Báo lỗi
        </Button>
      </PageHeader>
      <div className={ui.overview}>
        <Card title="Cấu trúc">
          <p className={ui.big}>{v.structure}</p>
          <p>{v.explanation}</p>
          <h3>Đọc trong một câu</h3>
          {v.examples.map((e, i) => (
            <div key={e.id ?? i}>
              <p>
                <JapaneseText
                  text={e.text}
                  reading={e.reading}
                  showFurigana={user.settings?.furigana !== false}
                />
              </p>
              <p>{e.meaning}</p>
            </div>
          ))}
          <small>Nguồn: {v.source}</small>
        </Card>
        <Card title="Thử một chút">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              action.run(
                () => {
                  if (v.exercises.some((q) => answers[q.id] === undefined)) {
                    throw new Error("Hãy trả lời mọi bài tập.");
                  }
                  const values = v.exercises.map((q) => answers[q.id]);
                  const key = JSON.stringify(values);
                  if (operation.current?.key !== key) operation.current = { key, id: crypto.randomUUID() };
                  return gateway.submitGrammar({
                    pointId: point.id,
                    versionId: v.id,
                    exerciseIds: v.exercises.map((q) => q.id),
                    answers: values,
                    operationId: operation.current.id,
                    previousMastery: point.mastery,
                  });
                },
                setResult,
              );
            }}
          >
            {v.exercises.map((q, i) => (
              <div key={q.id}>
                <p lang="ja">
                  {i + 1}. {q.prompt}
                </p>
                <ChoiceGroup
                  legend={
                    q.kind === "star" ? "Thành phần tại ★" : "Chọn đáp án"
                  }
                  options={q.options.map((label, n) => ({
                    value: String(n),
                    label,
                  }))}
                  value={
                    answers[q.id] === undefined ? null : String(answers[q.id])
                  }
                  onChange={(value) =>
                    setAnswers({ ...answers, [q.id]: Number(value) })
                  }
                  disabled={Boolean(result) || action.busy}
                />
                {result && <InlineNotice>{result.explanations?.[q.id] ?? q.explanation}</InlineNotice>}
              </div>
            ))}
            <InlineNotice error>{action.error}</InlineNotice>
            {!result && (
              <Button type="submit" isBusy={action.busy}>
                Nộp lượt bài tập
              </Button>
            )}
          </form>
          <p>
            <small>Đúng mọi bài tập trong một lượt mới được tính đạt.</small>
          </p>
        </Card>
      </div>
      {result && (
        <>
          <LearningResultPanel result={result} sample={false} />
          <Button
            variant="secondary"
            onClick={() => {
              setResult(null);
              setAnswers({});
              operation.current = null;
            }}
          >
            Làm lại một lượt
          </Button>
        </>
      )}
      {report && (
        <ReportDialog
          targetType="grammar"
          targetId={point.id}
          onClose={() => setReport(false)}
        />
      )}
    </>
  );
}
