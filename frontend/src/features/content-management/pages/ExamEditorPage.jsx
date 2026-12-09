import { useState } from "react";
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
import {
  FormField,
  Checkbox,
} from "../../../shared/components/forms/FormField.jsx";
import { ContentActions } from "../components/ContentActions.jsx";
export function ExamEditorPage() {
  const { id } = useParams();
  const r = useResource("contentData");
  const exam = r.data?.exams.find((e) => e.id === id);
  return r.data && (exam || id === "new") ? (
    <ExamEditor key={id} exam={exam} data={r.data} />
  ) : (
    <>
      <PageHeader title="Biên tập đề" />
      <AsyncPanel
        status={r.data ? "unavailable" : r.status}
        message={r.error}
        onRetry={r.reload}
      />
    </>
  );
}
function ExamEditor({ exam, data }) {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const [values, setValues] = useState(
    () =>
      exam || {
        title: "",
        level: "N5",
        type: "shortened",
        source: "Tự soạn",
        sections: ["Từ vựng và chữ", "Ngữ pháp và đọc hiểu", "Nghe"].map(
          (name) => ({ name, minutes: 0, questionIds: [] }),
        ),
      },
  );
  const action = useAction();
  const locked = exam && exam.status !== "DRAFT";
  function updateSection(index, key, value) {
    setValues({
      ...values,
      sections: values.sections.map((s, i) =>
        i === index ? { ...s, [key]: value } : s,
      ),
    });
  }
  return (
    <>
      <PageHeader
        title={exam?.title || "Một đề thi mới"}
        description={
          locked
            ? "Đã đăng: chỉ đọc. Nhân bản để sửa."
            : "Lưu bản nháp trước khi đăng; không có bước gửi duyệt."
        }
      >
        <ButtonLink variant="secondary" to="/content/exams">
          Về danh sách đề
        </ButtonLink>
      </PageHeader>
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            action.run(
              () => gateway.saveExam({ examId: exam?.id, values }),
              (r) => navigate(`/content/exams/${r.id}`),
            );
          }}
        >
          <fieldset disabled={locked}>
            <FormField
              label="Tên đề"
              required
              value={values.title}
              onChange={(e) => setValues({ ...values, title: e.target.value })}
            />
            <div className={ui.grid}>
              <FormField
                label="Cấp"
                as="select"
                value={values.level}
                options={["N5", "N4"]}
                onChange={(e) =>
                  setValues({
                    ...values,
                    level: e.target.value,
                    sections: values.sections.map((s) => ({
                      ...s,
                      questionIds: [],
                    })),
                  })
                }
              />
              <FormField
                label="Loại đề"
                as="select"
                value={values.type}
                options={[
                  { value: "shortened", label: "Rút gọn" },
                  { value: "full", label: "Đầy đủ — chưa chốt cấu trúc" },
                ]}
                onChange={(e) => setValues({ ...values, type: e.target.value })}
              />
            </div>
            <FormField
              label="Nguồn"
              value={values.source}
              onChange={(e) => setValues({ ...values, source: e.target.value })}
            />
            {values.sections.map((section, index) => {
              const pool = data.questions.filter(
                (q) =>
                  q.level === values.level &&
                  q.section === index &&
                  !q.removed &&
                  !data.groups.find((g) => g.id === q.groupId)?.removed,
              );
              const units = pool.filter(
                (q) =>
                  !q.groupId ||
                  data.groups.find((g) => g.id === q.groupId)
                    ?.questionIds[0] === q.id,
              );
              return (
                <Card
                  key={section.name}
                  title={`${index + 1}. ${section.name}`}
                >
                  <FormField
                    label="Thời gian phần (phút)"
                    type="number"
                    value={section.minutes}
                    onChange={(e) =>
                      updateSection(index, "minutes", Number(e.target.value))
                    }
                  />
                  <p>
                    {section.questionIds.length} câu đã chọn · rút gọn tối thiểu
                    5
                  </p>
                  {units.map((q) => {
                    const group = data.groups.find((g) => g.id === q.groupId);
                    const ids = group ? group.questionIds : [q.id];
                    return (
                      <Checkbox
                        key={q.id}
                        label={`${group ? `Nguyên nhóm: ${group.title} (${ids.length} câu)` : q.prompt}`}
                        checked={ids.every((id) =>
                          section.questionIds.includes(id),
                        )}
                        onChange={(e) =>
                          updateSection(
                            index,
                            "questionIds",
                            e.target.checked
                              ? [...new Set([...section.questionIds, ...ids])]
                              : section.questionIds.filter(
                                  (id) => !ids.includes(id),
                                ),
                          )
                        }
                      />
                    );
                  })}
                </Card>
              );
            })}
          </fieldset>
          {values.type === "full" && (
            <InlineNotice>
              OPEN-03: Chưa thể đăng hợp lệ đề đầy đủ khi Phụ lục A chưa chốt.
            </InlineNotice>
          )}
          <InlineNotice error>{action.error}</InlineNotice>
          {!locked && (
            <Button type="submit" isBusy={action.busy}>
              Lưu bản nháp
            </Button>
          )}
        </form>
        {exam && <ContentActions kind="exam" item={exam} />}
      </Card>
    </>
  );
}
