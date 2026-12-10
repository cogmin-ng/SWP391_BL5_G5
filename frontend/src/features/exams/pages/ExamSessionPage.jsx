import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader, Card, Button, ButtonLink, AsyncPanel, InlineNotice, AudioPlayer, ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ChoiceGroup } from "../../../shared/components/forms/FormField.jsx";
import { ExamTimer } from "../components/ExamTimer.jsx";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
import { ReportDialog } from "../../reports/index.js";
import styles from "./ExamSessionPage.module.css";

export function ExamSessionPage() {
  const [params] = useSearchParams();
  const attemptId = params.get("attempt");
  const attempt = useResource("getAttempt", attemptId);
  const { gateway, revision } = useGateway();
  const [cursor, setCursor] = useState({ section: 0, index: 0 });
  const [abandon, setAbandon] = useState(false);
  const [reportId, setReportId] = useState(null);
  const submitKeys = useRef(new Map());
  const question = useRef(null);
  const previousQuestion = useRef(null);
  const action = useAction();
  const navigate = useNavigate();
  const t = attempt.data;
  const timed = t?.mode === "mock";
  const currentSection = timed ? t.section : cursor.section;
  const questions = t?.questions.filter((item) => item.section === currentSection) || [];
  const index = cursor.section === currentSection ? cursor.index : 0;
  const q = questions[index];
  const questionId = q?.id;
  const answered = q && t.answers[q.id] !== undefined;
  const answeredCount = questions.filter((item) => t.answers[item.id] !== undefined).length;
  const assignmentPath = t?.assignmentId && `/assignments/${t.assignmentId}`;
  const active = t?.status === "IN_PROGRESS" && q;

  useEffect(() => {
    if (t?.status === "SUBMITTED")
      navigate(`/exam/result?attempt=${t.id}`, { replace: true });
  }, [t, navigate]);

  useEffect(() => {
    if (previousQuestion.current && previousQuestion.current !== questionId)
      question.current?.focus();
    previousQuestion.current = questionId;
  }, [questionId]);

  return (
    <>
      <PageHeader
        title={t?.title || "Phiên làm đề"}
        description={t ? timed
          ? "Thi thử · Đáp án và giải thích xuất hiện sau khi nộp cả đề."
          : "Luyện · Chọn đáp án để xem giải thích từng câu."
          : undefined}
      >
        <ButtonLink variant="secondary" to={assignmentPath || (t ? "/exam/history" : "/exams")}>
          {t ? "Rời trang, tiếp tục sau" : "Về kho đề"}
        </ButtonLink>
      </PageHeader>
      {active ? (
        <>
          <div className={styles.sessionBar}>
            <div>
              <small>Phần {currentSection + 1} / {t.sections.length}</small>
              <strong>{t.sections[currentSection].name}</strong>
            </div>
            {timed && (
              <ExamTimer
                key={`${t.id}-${t.section}-${revision}`}
                deadline={t.deadline}
                now={gateway.getDevState().now}
                onExpire={attempt.reload}
              />
            )}
          </div>
          <div className={ui.overview}>
            <Card>
              <p className={ui.muted}>Câu {index + 1} / {questions.length}</p>
              {q.groupId && <div className={styles.passage} lang="ja">{q.sharedContent}</div>}
              <h2 ref={question} tabIndex={-1} className={styles.question} lang="ja">{q.prompt}</h2>
              {q.section === 2 && <AudioPlayer key={q.id} src={q.audio} label="Audio câu nghe" />}
              <ChoiceGroup
                legend={q.kind === "star" ? "Chọn thành phần ở vị trí ★" : "Chọn một đáp án"}
                value={answered ? String(t.answers[q.id]) : null}
                options={q.options.map((label, option) => ({ value: String(option), label }))}
                onChange={(value) => action.run(
                  () => gateway.saveExamAnswer({
                    attemptId: t.id, questionId: q.id, answer: Number(value),
                  }),
                  "Đã lưu đáp án.",
                )}
              />
              {!timed && answered && q.correct !== undefined && (
                <InlineNotice>
                  <strong>{t.answers[q.id] === q.correct ? "Đúng rồi." : "Chưa đúng."}</strong>{" "}
                  Đáp án đúng: {q.options[q.correct]}. {q.explanation}
                </InlineNotice>
              )}
              <InlineNotice error>{action.error}</InlineNotice>
              <div className={ui.row}>
                <Button variant="secondary" disabled={action.busy || index === 0}
                  onClick={() => setCursor({ section: currentSection, index: index - 1 })}>
                  Câu trước
                </Button>
                <Button variant="secondary" disabled={action.busy || index === questions.length - 1}
                  onClick={() => setCursor({ section: currentSection, index: index + 1 })}>
                  Câu tiếp
                </Button>
                <Button variant="tertiary" onClick={() => setReportId(q.id)}>Báo lỗi câu</Button>
              </div>
            </Card>
            <Card title="Tiến độ làm đề">
              <p role="status">{action.busy ? "Đang xử lý…" : `Đã trả lời ${answeredCount} / ${questions.length} câu trong phần này`}</p>
              <div className={styles.sections} aria-label="Các phần của đề">
                {t.sections.map((part, partIndex) => (
                  <Button key={part.name}
                    aria-current={partIndex === currentSection ? "step" : undefined}
                    disabled={action.busy || (timed && partIndex !== currentSection)}
                    variant={partIndex === currentSection ? "primary" : "secondary"}
                    onClick={() => {
                      if (partIndex !== currentSection)
                        setCursor({ section: partIndex, index: 0 });
                    }}>
                    {partIndex + 1}. {part.name}
                    {timed && partIndex !== currentSection && (partIndex < currentSection ? " · Đã khóa" : " · Chưa mở")}
                  </Button>
                ))}
              </div>
              {timed && <p className={ui.muted}>Đồng hồ vẫn chạy khi bạn rời trang.</p>}
              <div className={ui.row}>
                <Button
                  isBusy={action.busy}
                  onClick={() => action.run(
                    () => {
                      const key = `${t.id}:${t.mode}:${t.section}`;
                      const idempotencyKey =
                        submitKeys.current.get(key) || crypto.randomUUID();
                      submitKeys.current.set(key, idempotencyKey);
                      return gateway.submitSection(t.id, t.section, {
                        mode: t.mode,
                        idempotencyKey,
                      });
                    },
                    () => {
                      submitKeys.current.delete(
                        `${t.id}:${t.mode}:${t.section}`,
                      );
                      setCursor({
                        section: timed ? currentSection + 1 : currentSection,
                        index: 0,
                      });
                    },
                  )}
                >
                  {timed && t.section < t.sections.length - 1 ? "Nộp phần và tiếp tục" : "Nộp đề"}
                </Button>
                <Button variant="tertiary" disabled={action.busy} onClick={() => setAbandon(true)}>
                  Bỏ lượt
                </Button>
              </div>
            </Card>
          </div>
        </>
      ) : (
        <AsyncPanel status={t ? "unavailable" : attempt.status} message={attempt.error} onRetry={attempt.reload} />
      )}
      {abandon && t && (
        <ActionConfirmationDialog
          title="Bỏ lượt làm đề?"
          description="Lượt này sẽ kết thúc và không được tính điểm, XP hoặc kết quả bài giao."
          onConfirm={() => gateway.abandonExam(t.id)}
          onClose={(done) => {
            setAbandon(false);
            if (done) navigate(assignmentPath || `/exams/${t.examId}`);
          }}
        />
      )}
      {active && reportId === q.id && (
        <ReportDialog targetType="question" targetId={q.id} onClose={() => setReportId(null)} />
      )}
    </>
  );
}
