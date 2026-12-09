import { useState } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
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
  AudioPlayer,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { MediaUploadField } from "../../../shared/components/forms/MediaUploadField.jsx";
import {
  ExerciseEditor,
  blankExercise,
} from "../components/ExerciseEditor.jsx";
export function QuestionEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const r = useResource("contentData");
  const q = r.data?.questions.find((q) => q.id === id);
  return r.data && (q || id === "new") ? (
    <QuestionEditor
      key={`${id}-${params.get("group")}-${params.get("groupId")}`}
      question={q}
      data={r.data}
      groupMode={
        params.get("group") === "new" || Boolean(params.get("groupId"))
      }
      groupId={params.get("groupId")}
    />
  ) : (
    <>
      <PageHeader title="Biên tập câu / nhóm" />
      <AsyncPanel
        status={r.data ? "unavailable" : r.status}
        message={r.error}
        onRetry={r.reload}
      />
    </>
  );
}
function QuestionEditor({ question, data, groupMode, groupId }) {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const originalGroup = data.groups.find(
    (g) => g.id === (question?.groupId || groupId),
  );
  const [q, setQ] = useState(
    () =>
      question || {
        ...blankExercise(),
        level: originalGroup?.level || "N5",
        section: originalGroup?.section ?? 0,
        source: "Tự soạn",
        audio: null,
      },
  );
  const [group, setGroup] = useState(
    () =>
      originalGroup || {
        title: "",
        passage: "",
        source: "Tự soạn",
        audio: null,
      },
  );
  const [isGroup] = useState(groupMode || Boolean(originalGroup));
  const action = useAction();
  const locked = question?.locked || false;
  return (
    <>
      <PageHeader
        title={isGroup ? "Biên tập nhóm câu hỏi" : "Biên tập câu hỏi"}
        description={
          locked
            ? "Câu đã dùng trong đề đã đăng: chỉ đọc, nhân bản để sửa."
            : "Nội dung, đáp án, giải thích và nguồn."
        }
      >
        <ButtonLink variant="secondary" to="/content/questions">
          Về ngân hàng
        </ButtonLink>
      </PageHeader>
      {question?.removed && (
        <InlineNotice>
          Nội dung mang cờ bị gỡ. Chỉ Admin đặt/bỏ cờ.
        </InlineNotice>
      )}
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            action.run(
              () =>
                gateway.saveQuestion({
                  questionId: question?.id,
                  values: q,
                  group: isGroup ? group : undefined,
                }),
              (result) => navigate(`/content/questions/${result.id}`),
            );
          }}
        >
          <fieldset disabled={locked}>
            <FormField
              label="Cấp"
              as="select"
              value={q.level}
              options={["N5", "N4"]}
              onChange={(e) => setQ({ ...q, level: e.target.value })}
            />
            <FormField
              label="Phần đề thi"
              as="select"
              value={q.section}
              options={[
                { value: 0, label: "Từ vựng và chữ" },
                { value: 1, label: "Ngữ pháp & đọc hiểu" },
                { value: 2, label: "Nghe" },
              ]}
              onChange={(e) => setQ({ ...q, section: Number(e.target.value) })}
            />
            {isGroup && (
              <>
                <FormField
                  label="Tên nhóm"
                  value={group.title}
                  onChange={(e) =>
                    setGroup({ ...group, title: e.target.value })
                  }
                />
                <FormField
                  label="Đoạn văn dùng chung"
                  as="textarea"
                  value={group.passage}
                  onChange={(e) =>
                    setGroup({ ...group, passage: e.target.value })
                  }
                />
                <MediaUploadField
                  kind="audio"
                  label="Audio dùng chung nhóm"
                  onSelect={(audio) => setGroup({ ...group, audio })}
                />
                <FormField
                  label="Nguồn nhóm"
                  value={group.source}
                  onChange={(e) =>
                    setGroup({ ...group, source: e.target.value })
                  }
                />
                {originalGroup && (
                  <p>
                    {originalGroup.questionIds.length} câu trong nhóm.{" "}
                    <ButtonLink
                      variant="tertiary"
                      to={`/content/questions/new?groupId=${originalGroup.id}`}
                    >
                      Thêm câu vào nhóm
                    </ButtonLink>
                  </p>
                )}
              </>
            )}
            <ExerciseEditor
              allowCollection={false}
              exercises={[q]}
              onChange={(items) => {
                if (items[0]) setQ({ ...q, ...items[0] });
              }}
              disabled={locked}
            />
            <MediaUploadField
              kind="audio"
              onSelect={(audio) => setQ({ ...q, audio })}
            />
            <MediaUploadField onSelect={(image) => setQ({ ...q, image })} />
            <FormField
              label="Nguồn (Tự soạn / AI hỗ trợ / Tham khảo: ghi rõ)"
              required
              value={q.source}
              onChange={(e) => setQ({ ...q, source: e.target.value })}
            />
          </fieldset>
          {q.audio && <AudioPlayer src={q.audio} />}
          {q.image && (
            <img alt="Ảnh minh họa câu hỏi" src={q.image} width="320" />
          )}
          <InlineNotice error>{action.error}</InlineNotice>
          {!locked && (
            <Button type="submit" isBusy={action.busy}>
              Lưu câu / nhóm
            </Button>
          )}
          {question && (
            <Button
              variant="secondary"
              isBusy={action.busy}
              onClick={() =>
                action.run(
                  () =>
                    gateway.cloneContent({
                      kind: isGroup ? "group" : "question",
                      contentId: isGroup ? originalGroup.id : question.id,
                    }),
                  (result) => navigate(`/content/questions/${result.id}`),
                )
              }
            >
              Nhân bản để sửa
            </Button>
          )}
        </form>
      </Card>
    </>
  );
}
