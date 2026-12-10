import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  AsyncPanel,
  JapaneseText,
  AudioPlayer,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ChoiceGroup } from "../../../shared/components/forms/FormField.jsx";
export function PronunciationPage() {
  const r = useResource("pronunciationData");
  const { gateway } = useGateway();
  const action = useAction();
  const navigate = useNavigate();
  const operation = useRef(null);
  const [id, setId] = useState(null);
  const [answer, setAnswer] = useState(null);
  const [result, setResult] = useState(null);
  const lesson = id === null ? r.data?.[0] : r.data?.find((l) => l.id === id);
  return (
    <>
      <PageHeader
        title="Lắng nghe từng nhịp"
        description="Trường âm, âm ngắt và âm mũi. Không sử dụng microphone hoặc chấm phát âm."
      />
      {lesson ? (
        <>
          <div className={ui.row}>
            {r.data.map((l) => (
              <Button
                key={l.id}
                variant={l.id === lesson.id ? "primary" : "secondary"}
                disabled={action.busy}
                onClick={() => {
                  setId(l.id);
                  setAnswer(null);
                  setResult(null);
                }}
              >
                {l.title}
              </Button>
            ))}
          </div>
          <Card title={lesson.title}>
            <p>{lesson.description}</p>
            <div className={ui.grid}>
              {lesson.examples.map((e) => (
                <Card key={e.id ?? e.text}>
                  <p className={ui.big}>
                    <JapaneseText text={e.text} />
                  </p>
                  <p>
                    {e.reading} · {e.meaning}
                  </p>
                  <AudioPlayer src={e.audio} label={`Nghe ${e.text}`} />
                </Card>
              ))}
            </div>
            <h3>Phân biệt cặp âm</h3>
            {lesson.listeningQuiz ? (
              <>
                <Button isBusy={action.busy} onClick={() => {
                  if (operation.current?.lesson !== lesson.id) {
                    operation.current = { lesson: lesson.id, id: crypto.randomUUID() };
                  }
                  action.run(() => gateway.startQuiz({
                    kind: "pronunciation", mode: "audio-recognition", guideId: lesson.id,
                    count: 1, operationId: operation.current.id,
                  }), ({ id }) => navigate(`/quiz/session?${new URLSearchParams({ session: id, returnTo: "/pronunciation" })}`));
                }}>Bắt đầu bài nghe</Button>
                <InlineNotice error>{action.error}</InlineNotice>
              </>
            ) : lesson.hasPreview && gateway.previewPronunciation ? (
              <>
                <InlineNotice>Audio bài nghe chưa được cung cấp. Bạn có thể thử chọn đáp án mẫu.</InlineNotice>
                <ChoiceGroup
                  legend="Đâu là từ thứ hai trong cặp? (mẫu xem giao diện)"
                  value={answer}
                  onChange={(value) => { setAnswer(value); setResult(null); }}
                  disabled={action.busy}
                  options={lesson.examples.map((example) => ({
                    value: example.text, label: example.text,
                  }))}
                />
                <Button disabled={answer === null} isBusy={action.busy} onClick={() =>
                  action.run(() => gateway.previewPronunciation({ guideId: lesson.id, answer }), setResult)
                }>
                  Xem phản hồi mẫu
                </Button>
                {result && (
                  <InlineNotice>
                    {result.passed ? "Đúng theo mẫu." : "Chưa đúng theo mẫu."}{" "}
                    Bài mẫu không cộng XP hoặc tiến độ.
                  </InlineNotice>
                )}
                <InlineNotice error>{action.error}</InlineNotice>
              </>
            ) : <InlineNotice>Chưa có bài nghe cho hướng dẫn này.</InlineNotice>}
          </Card>
        </>
      ) : (
        <AsyncPanel {...r} status={r.data ? "empty" : r.status}
          message={r.data ? "Chưa có hướng dẫn phát âm." : r.error} onRetry={r.reload} />
      )}
    </>
  );
}
