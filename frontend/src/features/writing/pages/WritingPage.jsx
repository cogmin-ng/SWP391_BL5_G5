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
  const resource = useResource("getItem", id);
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
  const returnTo = assignmentId
    ? `/assignments/${assignmentId}`
    : params.get("returnTo")?.startsWith("/")
      ? params.get("returnTo")
      : `/${item.kind === "word" ? "words" : "characters"}/${item.id}`;
  const [mode, setMode] = useState("trace");
  const [paths, setPaths] = useState([]);
  const [stroke, setStroke] = useState(0);
  const [errors, setErrors] = useState(0);
  const [sameErrors, setSameErrors] = useState(0);
  const [hint, setHint] = useState(false);
  const [charIndex, setCharIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [trial, setTrial] = useState(false);
  const [outcome, setOutcome] = useState("pass");
  const [operationId, setOperationId] = useState(() => crypto.randomUUID());
  const action = useAction();
  const glyphs = [...item.text];
  const word = item.kind === "word";
  const glyph = glyphs[charIndex];
  const guide = strokeGuides[glyph];
  const guideVisible = mode === "trace" || hint;
  const required = guide?.length ?? (word ? 2 : item.strokes || 2);
  const finished =
    stroke >= required && (!word || charIndex === glyphs.length - 1);
  function reset() {
    setPaths([]);
    setStroke(0);
    setErrors(0);
    setSameErrors(0);
    setHint(false);
    setCharIndex(0);
    setResult(null);
    setTrial(false);
    setOperationId(crypto.randomUUID());
  }
  function handleStroke(path) {
    if (stroke >= required) return;
    setPaths((p) => [...p, path]);
    if (outcome === "fail") {
      setErrors((e) => e + 1);
      setSameErrors((e) => e + 1);
      if (sameErrors >= 2) setHint(true);
    } else {
      setStroke((n) => n + 1);
      setSameErrors(0);
    }
  }
  return (
    <>
      <PageHeader
        title={word ? "Luyện viết cả từ" : "Chậm lại, viết một nét"}
        description={`${item.text} · ${item.meaning}`}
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
          />
          {mode === "challenge" ? (
            <InlineNotice>
              Thời lượng Thử thách đang chờ quyết định (OPEN-05). Chưa bắt đầu
              hoặc đánh giá theo ngưỡng tự đặt.
            </InlineNotice>
          ) : mode === "audio" && !item.audio ? (
            <>
              <AudioPlayer src={item.audio} />
              <InlineNotice>
                Chưa có audio hợp lệ để bắt đầu Nghe rồi viết.
              </InlineNotice>
            </>
          ) : (
            <>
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
                  {guide
                    ? stroke < required
                      ? `Nét ${stroke + 1} / ${required} · Bắt đầu ở chấm số ${stroke + 1}, rồi đi theo đường màu đậm.`
                      : "Đã hoàn tất các nét của chữ này."
                    : "Chữ này chưa có dữ liệu thứ tự nét. Bạn có thể viết theo mẫu chữ mờ."}
                </p>
              )}
              <WritingPad
                paths={paths}
                onStroke={handleStroke}
                ghost={guideVisible ? glyph : undefined}
                guide={guideVisible ? guide : undefined}
                strokeIndex={stroke}
                grid={user?.settings?.grid !== false}
              />
              <div className={styles.tools}>
                <Button variant="secondary" onClick={reset}>
                  Viết lại
                </Button>
                {mode !== "trace" && (
                  <Button variant="secondary" onClick={() => setHint(true)}>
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
                      }}
                    >
                      Chữ tiếp theo
                    </Button>
                  )}
              </div>
              <p className={styles.feedback} role="status">
                {errors > 0
                  ? `Nét sai: ${errors}. ${sameErrors >= 3 ? "Đã hiện gợi ý sau 3 lần sai cùng nét." : ""}`
                  : stroke
                    ? "Đã nhận nét (phản hồi mô phỏng)."
                    : "Viết vào khung để bắt đầu."}
                {hint ? " Đã xem gợi ý; lượt này không đạt." : ""}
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
                      gateway.recordLearning({
                        operationId,
                        itemId: item.id,
                        activity: mode === "trace" ? "trace" : "writing",
                        passed: errors <= 2 && !hint,
                      }),
                    setResult,
                  );
                }}
              >
                Hoàn thành lượt {user ? "mẫu" : "thử"}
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
            <p className={ui.muted}>
              Nhận dạng nét chưa tích hợp. Nét vẽ được giữ trong phiên; phản hồi
              và kết quả là mô phỏng, không đánh giá độ chính xác chữ viết.
            </p>
            {!user && (
              <InlineNotice>
                Chế độ Guest không lưu tiến độ và không cộng XP.
              </InlineNotice>
            )}
            <details>
              <summary>Điều khiển phản hồi mẫu</summary>
              <FormField
                label="Kết quả từng nét mô phỏng"
                as="select"
                value={outcome}
                options={[
                  { value: "pass", label: "Nét được chấp nhận" },
                  { value: "fail", label: "Nét sai lặp lại" },
                ]}
                onChange={(e) => setOutcome(e.target.value)}
              />
            </details>
          </Card>
          {result && <LearningResultPanel result={result} />}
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
            <ButtonLink to={returnTo}>Quay lại tiếp tục học</ButtonLink>
          )}
        </div>
      </div>
    </>
  );
}
