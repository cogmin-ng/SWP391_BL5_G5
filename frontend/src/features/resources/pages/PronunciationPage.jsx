import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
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
  const [id, setId] = useState("long");
  const [answer, setAnswer] = useState(null);
  const [result, setResult] = useState(false);
  const lesson = r.data?.find((l) => l.id === id);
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
                variant={l.id === id ? "primary" : "secondary"}
                onClick={() => {
                  setId(l.id);
                  setAnswer(null);
                  setResult(false);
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
                <Card key={e.text}>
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
            <InlineNotice>
              Audio bài nghe chưa được cung cấp. Có thể xem mẫu lựa chọn; chưa
              nghiệm thu bài nghe.
            </InlineNotice>
            <ChoiceGroup
              legend="Đâu là từ thứ hai trong cặp? (mẫu xem giao diện)"
              value={answer}
              onChange={setAnswer}
              options={lesson.examples.map((e, i) => ({
                value: String(i),
                label: e.text,
              }))}
            />
            <Button disabled={answer === null} onClick={() => setResult(true)}>
              Xem phản hồi mẫu
            </Button>
            {result && (
              <InlineNotice>
                {answer === "1" ? "Đúng theo mẫu." : "Chưa đúng theo mẫu."}{" "}
                Không cộng XP hoặc tiến độ cho bài nghe (OPEN-09).
              </InlineNotice>
            )}
          </Card>
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
