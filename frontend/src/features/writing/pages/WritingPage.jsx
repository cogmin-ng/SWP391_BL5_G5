import { useState } from "react";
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
  InlineNotice,
  ProgressIndicator,
  AudioPlayer,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { LearningResultPanel } from "../../../shared/components/feedback/LearningResultPanel.jsx";
import { WritingPad } from "../components/WritingPad.jsx";
import strokeGuides from "../model/kanjivg-paths.json";
import styles from "../components/WritingWorkspace.module.css";
export function WritingPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const resource = useResource("getItem", id, params.get("kind"));
  return resource.data ? (
    <WritingSession key={id} item={resource.data} />
  ) : (
    <>
      <PageHeader title="Luyện viết" />
      <AsyncPanel
        {...resource}
        message={resource.error}
        onRetry={resource.reload}
      />
    </>
  );
}
function WritingSession({ item }) {
  const { gateway, user } = useGateway();
  const [params] = useSearchParams();
  const assignmentId = params.get("assignment");
  const requestedReturn = params.get("returnTo");
  const returnTo = assignmentId
    ? `/assignments/${assignmentId}`
    : requestedReturn?.startsWith("/") && !/^\/[/\\]/.test(requestedReturn)
      ? requestedReturn
      : `/${item.kind === "word" ? "words" : "characters"}/${item.id}`;
  const [mode, setMode] = useState("trace");
  const [paths, setPaths] = useState([]);
  const [attemptStrokes, setAttemptStrokes] = useState([]);
  const [stroke, setStroke] = useState(0);
  const [errors, setErrors] = useState(0);
  const [sameErrors, setSameErrors] = useState(0);
  const [hint, setHint] = useState(false);
  const [charIndex, setCharIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [trial, setTrial] = useState(false);
  const [lastStroke, setLastStroke] = useState(null);
  const [operationId, setOperationId] = useState(() => crypto.randomUUID());
  const action = useAction();
  const glyphs = [...item.text];
  const word = item.kind === "word";
  const glyph = glyphs[charIndex];
  const guide = word ? item.characterStrokePaths?.[charIndex] ?? strokeGuides[glyph] : item.strokePaths;
  const progressTo = item.kind === "kana"
    ? `/progress?${new URLSearchParams({ level: "FOUNDATION", item: item.id })}`
    : "/progress";
  const guideVisible = mode === "trace" || hint;
  const required = guide?.length || 0;
  const finished =
    required > 0 && stroke >= required && (!word || charIndex === glyphs.length - 1);
  function reset() {
    setPaths([]);
    setAttemptStrokes([]);
    setStroke(0);
    setErrors(0);
    setSameErrors(0);
    setHint(false);
    setCharIndex(0);
    setResult(null);
    setTrial(false);
    setLastStroke(null);
    setOperationId(crypto.randomUUID());
  }
  function handleStroke(points, correct) {
    if (stroke >= required || action.busy || result || trial) return;
    setAttemptStrokes((strokes) => [...strokes, { characterIndex: charIndex, points }]);
    setLastStroke(correct);
    if (!correct) {
      setErrors((e) => e + 1);
      setSameErrors((e) => e + 1);
      if (sameErrors >= 2) setHint(true);
    } else {
      setPaths((previous) => [...previous, points]);
      setStroke((n) => n + 1);
      setSameErrors(0);
    }
  }
  return (
    <>
      <PageHeader
        title={word ? "Luyện viết cả từ" : "Chậm lại, viết một nét"}
        description={mode === "audio" ? "Nghe phát âm rồi viết chữ tương ứng." : `${item.text} · ${item.meaning}`}
      >
        <ButtonLink to={returnTo} variant="secondary">
          Thoát về nội dung
        </ButtonLink>
      </PageHeader>
      <div className={ui.overview}>
        <Card>
          <FormField
            label="Chế độ viết"
            as="select"
            value={mode}
            options={[
              { value: "trace", label: "Tô" },
              { value: "recall", label: "Nhớ viết" },
              { value: "challenge", label: "Thử thách" },
              { value: "audio", label: "Nghe rồi viết" },
            ]}
            onChange={(e) => {
              setMode(e.target.value);
              reset();
            }}
            disabled={action.busy}
          />
          {mode === "challenge" ? (
            <InlineNotice>
              Thời lượng Thử thách đang chờ quyết định (OPEN-05). Chưa bắt đầu
              hoặc đánh giá theo ngưỡng tự đặt.
            </InlineNotice>
          ) : !required ? (
            <InlineNotice>Chữ này chưa có dữ liệu nét để luyện viết.</InlineNotice>
          ) : mode === "audio" && !item.audio ? (
            <>
              <AudioPlayer src={item.audio} />
              <InlineNotice>
                Chưa có audio hợp lệ để bắt đầu Nghe rồi viết.
              </InlineNotice>
            </>
          ) : (
            <>
              {mode === "audio" && <AudioPlayer src={item.audio} />}
              <ProgressIndicator
                value={stroke}
                total={required}
                label={
                  word
                    ? `Chữ ${charIndex + 1} / ${glyphs.length}`
                    : "Tiến độ từng nét"
                }
              />
              {guideVisible && (
                <p className={styles.guideInstruction} role="status">
                  {stroke < required
                    ? `Nét ${stroke + 1} / ${required} · Bắt đầu ở chấm số ${stroke + 1}, rồi đi theo đường màu đậm.`
                    : "Đã hoàn tất các nét của chữ này."}
                </p>
              )}
              <WritingPad
                paths={paths}
                onStroke={handleStroke}
                showGuide={guideVisible}
                guide={guide}
                disabled={action.busy || Boolean(result) || trial}
                strokeIndex={stroke}
                grid={user?.settings?.grid !== false}
              />
              <div className={styles.tools}>
                <Button variant="secondary" onClick={reset} disabled={action.busy}>
                  Viết lại
                </Button>
                {mode !== "trace" && (
                  <Button variant="secondary" onClick={() => setHint(true)}
                    disabled={action.busy || finished}>
                    Xem gợi ý
                  </Button>
                )}
                {word &&
                  stroke >= required &&
                  charIndex < glyphs.length - 1 && (
                    <Button
                      onClick={() => {
                        setCharIndex((n) => n + 1);
                        setStroke(0);
                        setPaths([]);
                        setLastStroke(null);
                      }}
                    >
                      Chữ tiếp theo
                    </Button>
                  )}
              </div>
              <p className={styles.feedback} role="status">
                {lastStroke === null ? "Viết vào khung để bắt đầu."
                  : `${lastStroke ? "Nét đúng." : "Nét sai, hãy thử lại."} Số nét sai: ${errors}.`}
                {sameErrors === 3 && " Đã hiện gợi ý sau 3 lần sai cùng nét."}
                {hint && mode !== "trace" && " Đã dùng gợi ý; lượt này không đạt."}
              </p>
              <Button
                disabled={!finished || Boolean(result) || trial}
                isBusy={action.busy}
                onClick={() => {
                  if (!user) {
                    setTrial(true);
                    return;
                  }
                  action.run(
                    () =>
                      gateway.submitWriting({
                        operationId,
                        itemId: item.id,
                        kind: item.kind,
                        mode,
                        strokes: attemptStrokes,
                        mistakes: errors,
                        usedHint: hint && mode !== "trace",
                        previousMastery: item.mastery,
                      }),
                    setResult,
                  );
                }}
              >
                Hoàn thành lượt{!user && " thử"}
              </Button>
            </>
          )}
        </Card>
        <div className={ui.stack}>
          <Card title="Một nét, một lần ghi nhớ">
            <p>
              Viết xong mọi nét, không quá 2 nét sai và không xem gợi ý để có
              lượt đạt. Tô giúp làm quen, không tăng mức thuộc.
            </p>
            {!user && (
              <InlineNotice>
                Chế độ Guest không lưu tiến độ và không cộng XP.
              </InlineNotice>
            )}
          </Card>
          {result && <LearningResultPanel result={result} sample={false} />}
          {trial && (
            <InlineNotice>
              Đã thử viết. Kết quả không được lưu.{" "}
              <ButtonLink to="/register" variant="tertiary">
                Tạo tài khoản để học
              </ButtonLink>
            </InlineNotice>
          )}
          <InlineNotice error>{action.error}</InlineNotice>
          {result && (
            <div className={ui.row}>
              <ButtonLink to={returnTo}>Quay lại tiếp tục học</ButtonLink>
              <ButtonLink variant="secondary" to={progressTo}>
                Xem tiến độ
              </ButtonLink>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
