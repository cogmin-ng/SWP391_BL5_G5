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
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import {
  ExerciseEditor,
  blankExercise,
} from "../components/ExerciseEditor.jsx";
import { ContentActions } from "../components/ContentActions.jsx";
export function GrammarVersionEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const r = useResource("contentData");
  const point = r.data?.grammar.find((g) => g.id === id);
  const version =
    point?.versions.find((v) => v.id === params.get("version")) ||
    point?.versions.at(-1);
  return r.data && (point || id === "new") ? (
    <GrammarEditor
      key={`${id}-${version?.id}`}
      point={point}
      version={version}
    />
  ) : (
    <>
      <PageHeader title="Biên tập ngữ pháp" />
      <AsyncPanel
        status={r.data ? "unavailable" : r.status}
        message={r.error}
        onRetry={r.reload}
      />
    </>
  );
}
function GrammarEditor({ point, version }) {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const [values, setValues] = useState(() => ({
    level: point?.level || "N5",
    order: point?.order || 1,
    structure: version?.structure || "",
    explanation: version?.explanation || "",
    source: version?.source || "Tự soạn",
    examples: version?.examples || [{ text: "", reading: "", meaning: "" }],
    exercises: version?.exercises || [blankExercise(), blankExercise()],
  }));
  const action = useAction();
  const locked = version && version.status !== "DRAFT";
  return (
    <>
      <PageHeader
        title={
          point ? `${point.id} · v${version.version}` : "Điểm ngữ pháp mới"
        }
        description={
          locked
            ? "Phiên bản đã đăng chỉ đọc; tạo nháp mới để thay đổi."
            : "Bài tập thuộc riêng phiên bản, không có trường phần đề thi hoặc chủ đề."
        }
      >
        <ButtonLink variant="secondary" to="/content/grammar">
          Về danh sách ngữ pháp
        </ButtonLink>
      </PageHeader>
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            action.run(
              () =>
                gateway.saveGrammar({
                  pointId: point?.id,
                  versionId: version?.id,
                  values,
                }),
              (r) =>
                navigate(`/content/grammar/${r.id}?version=${r.versionId}`),
            );
          }}
        >
          <fieldset disabled={locked}>
            <FormField
              label="Cấp"
              as="select"
              value={values.level}
              options={["N5", "N4"]}
              onChange={(e) => setValues({ ...values, level: e.target.value })}
            />
            <FormField
              label="Số thứ tự bài trong cấp"
              type="number"
              value={values.order}
              onChange={(e) => setValues({ ...values, order: e.target.value })}
            />
            <FormField
              label="Cấu trúc"
              value={values.structure}
              onChange={(e) =>
                setValues({ ...values, structure: e.target.value })
              }
            />
            <FormField
              label="Giải thích"
              as="textarea"
              value={values.explanation}
              onChange={(e) =>
                setValues({ ...values, explanation: e.target.value })
              }
            />
            {values.examples.map((example, i) => (
              <Card key={i} title={`Ví dụ ${i + 1}`}>
                {[
                  ["text", "Câu tiếng Nhật"],
                  ["reading", "Furigana"],
                  ["meaning", "Nghĩa tiếng Việt"],
                ].map(([k, label]) => (
                  <FormField
                    key={k}
                    label={label}
                    value={example[k]}
                    onChange={(e) =>
                      setValues({
                        ...values,
                        examples: values.examples.map((x, j) =>
                          j === i ? { ...x, [k]: e.target.value } : x,
                        ),
                      })
                    }
                  />
                ))}
              </Card>
            ))}
            <Button
              variant="secondary"
              onClick={() =>
                setValues({
                  ...values,
                  examples: [
                    ...values.examples,
                    { text: "", reading: "", meaning: "" },
                  ],
                })
              }
            >
              Thêm ví dụ
            </Button>
            <ExerciseEditor
              exercises={values.exercises}
              onChange={(exercises) => setValues({ ...values, exercises })}
              disabled={locked}
            />
            <FormField
              label="Nguồn"
              value={values.source}
              onChange={(e) => setValues({ ...values, source: e.target.value })}
            />
          </fieldset>
          <InlineNotice error>{action.error}</InlineNotice>
          {!locked && (
            <Button type="submit" isBusy={action.busy}>
              Lưu phiên bản nháp
            </Button>
          )}
        </form>
        {version && (
          <ContentActions kind="grammar" item={version} pointId={point.id} />
        )}
      </Card>
    </>
  );
}
