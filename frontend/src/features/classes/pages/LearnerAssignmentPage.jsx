import { useNavigate, useParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  StatusBadge,
  InlineNotice,
  ProgressIndicator,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { formatDate } from "../../../shared/utils/formatDate.js";
export function LearnerAssignmentPage() {
  const { id } = useParams();
  const r = useResource("getAssignment", id, false);
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const action = useAction();
  const a = r.data;
  async function start(item) {
    await gateway.beginAssignment(id);
    if (a.type === "exam") {
      const t = await gateway.startExam({
        examId: a.examId,
        mode: "mock",
        assignmentId: id,
      });
      navigate(`/exam/session?attempt=${t.id}`);
    } else
      navigate(
        `${a.type === "grammar" ? "/grammar" : "/writing"}/${item.id}?assignment=${id}`,
      );
  }
  return (
    <>
      <PageHeader
        title={a?.title || "Chi tiết bài giao"}
        description={a?.className}
      />
      {a ? (
        <>
          <Card>
            <div className={ui.row}>
              <StatusBadge>{a.status}</StatusBadge>
              <StatusBadge>
                {a.submission?.status || "NOT_STARTED"}
                {a.submission?.isLate ? " · Trễ" : ""}
              </StatusBadge>
            </div>
            <p>
              Được giao: {formatDate(a.createdAt)}
              <br />
              Hạn nộp: {formatDate(a.deadline)}
            </p>
            <p>
              {a.type === "exam"
                ? "Hoàn thành lượt Thi thử đầu tiên bắt đầu sau lúc giao."
                : a.type === "grammar"
                  ? "Đúng mọi bài tập của từng điểm sau lúc giao. Điểm đang bị gỡ không tính."
                  : "Mỗi chữ có lượt viết đạt sau lúc giao. Tô không tính."}
            </p>
            {a.status === "CLOSED" && (
              <InlineNotice>
                Bài đã đóng, không nhận kết quả mới; bài chưa nộp là MISSED.
              </InlineNotice>
            )}
            {a.exam?.status === "HIDDEN" && a.status === "OPEN" && (
              <InlineNotice>
                Đề đã gỡ khỏi kho nhưng vẫn làm và nộp được trong bài giao OPEN
                này.
              </InlineNotice>
            )}
            {a.type === "exam" ? (
              <Button
                disabled={
                  a.status !== "OPEN" || a.submission?.status === "SUBMITTED"
                }
                isBusy={action.busy}
                onClick={() => action.run(() => start())}
              >
                Bắt đầu / tiếp tục Thi thử
              </Button>
            ) : (
              <>
                <ProgressIndicator
                  value={
                    a.items.filter((i) => i.completed && !i.removed).length
                  }
                  total={a.effectiveCriteria.length}
                  label="Tiêu chí hoàn thành"
                />
                {!a.effectiveCriteria.length && (
                  <InlineNotice>
                    Bộ bài không còn mục hợp lệ. Chưa tự hoàn thành; chờ quyết
                    định OPEN-25.
                  </InlineNotice>
                )}
                {a.items.map((i) => (
                  <div className={ui.listRow} key={i.id}>
                    <div>
                      <h3 lang="ja">{i.text || i.title}</h3>
                      <StatusBadge>
                        {i.removed
                          ? "Đã gỡ — không tính"
                          : i.completed
                            ? "Đã đạt sau lúc giao"
                            : "Chưa đạt"}
                      </StatusBadge>
                    </div>
                    {!i.removed && (
                      <Button
                        variant="secondary"
                        disabled={
                          a.status !== "OPEN" ||
                          a.submission?.status === "SUBMITTED"
                        }
                        isBusy={action.busy}
                        onClick={() => action.run(() => start(i))}
                      >
                        {i.completed ? "Luyện thêm" : "Bắt đầu"}
                      </Button>
                    )}
                  </div>
                ))}
              </>
            )}
            {a.submission?.attemptId && (
              <ButtonLink to={`/exam/result?attempt=${a.submission.attemptId}`}>
                Xem kết quả
              </ButtonLink>
            )}
            <InlineNotice error>{action.error}</InlineNotice>
          </Card>
          <ButtonLink variant="secondary" to={`/classes/${a.classId}`}>
            Quay lại lớp
          </ButtonLink>
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
