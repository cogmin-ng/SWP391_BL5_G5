import { useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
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
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ChoiceGroup } from "../../../shared/components/forms/FormField.jsx";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
export function ExamDetailPage() {
  const { id } = useParams();
  const r = useResource("getExam", id);
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const [mode, setMode] = useState("practice");
  const [abandon, setAbandon] = useState(null);
  const startKeys = useRef(new Map());
  const action = useAction();
  const exam = r.data;
  const current = exam?.attempts.find(
    (t) => t.mode === mode && t.status === "IN_PROGRESS",
  );
  function startOrContinue() {
    if (current) {
      navigate(`/exam/session?attempt=${current.id}`);
      return;
    }
    const key = `${id}:${mode}`;
    const idempotencyKey =
      startKeys.current.get(key) || crypto.randomUUID();
    startKeys.current.set(key, idempotencyKey);
    action.run(
      () => gateway.startExam({ examId: id, mode, idempotencyKey }),
      (attempt) => {
        startKeys.current.delete(key);
        navigate(`/exam/session?attempt=${attempt.id}`);
      },
    );
  }
  return (
    <>
      <PageHeader title={exam?.title || "Thông tin đề thi"}>
        <ButtonLink variant="secondary" to="/exams">
          Về kho đề
        </ButtonLink>
      </PageHeader>
      {exam ? (
        <div className={ui.overview}>
          <Card
            title={`${exam.level} · Đề ${exam.type === "shortened" ? "rút gọn" : "đầy đủ"}`}
          >
            {exam.sections.map((s, i) => (
              <div className={ui.listRow} key={s.name}>
                <div>
                  <h3>
                    {i + 1}. {s.name}
                  </h3>
                  <p>
                    {s.questionIds.length} câu · {s.minutes} phút mẫu
                  </p>
                </div>
              </div>
            ))}
            <p>Điểm luyện tập, không phải điểm JLPT chính thức.</p>
            <InlineNotice>
              Audio nghe chưa được cung cấp. Phiên mẫu có trạng thái media chưa
              khả dụng; chưa nghiệm thu phần nghe.
            </InlineNotice>
          </Card>
          <Card title="Bạn muốn luyện thế nào?">
            <ChoiceGroup
              legend="Chế độ"
              value={mode}
              onChange={setMode}
              options={[
                {
                  value: "practice",
                  label: "Luyện — không giờ, giải thích sau câu",
                },
                {
                  value: "mock",
                  label: "Thi thử — giờ riêng từng phần, xem đáp án sau cả đề",
                },
              ]}
            />
            <Button
              disabled={exam.status !== "PUBLISHED" && !current}
              isBusy={action.busy}
              onClick={startOrContinue}
            >
              {current ? "Tiếp tục lượt đang làm" : "Bắt đầu lượt mới"}
            </Button>
            {current && (
              <Button variant="tertiary" onClick={() => setAbandon(current)}>
                Bỏ lượt đang làm
              </Button>
            )}
            {exam.status !== "PUBLISHED" && (
              <InlineNotice>
                Đề không còn mở lượt mới từ kho. Lượt đã có vẫn tiếp tục được.
              </InlineNotice>
            )}
            <InlineNotice error>{action.error}</InlineNotice>
          </Card>
        </div>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
      {abandon && (
        <ActionConfirmationDialog
          title="Bỏ lượt đang làm?"
          description="Lượt chuyển ABANDONED, không chấm điểm, không XP và không tính bài giao."
          onConfirm={() => gateway.abandonExam(abandon.id)}
          onClose={() => setAbandon(null)}
        />
      )}
    </>
  );
}
