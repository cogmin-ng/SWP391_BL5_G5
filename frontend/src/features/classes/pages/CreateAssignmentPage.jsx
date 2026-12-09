import { useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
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
import {
  FormField,
  Checkbox,
} from "../../../shared/components/forms/FormField.jsx";
import { GeneratedExamConfig } from "../components/GeneratedExamConfig.jsx";
import { TeacherClassTabs } from "../components/TeacherClassTabs.jsx";
import styles from "../components/AssignmentForm.module.css";
export function CreateAssignmentPage() {
  const r = useResource("assignmentOptions");
  const { gateway } = useGateway();
  const [params] = useSearchParams();
  const { classId } = useParams();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    classId: classId || "",
    title: "",
    type: "characters",
    itemIds: [],
    examId: "",
    deadline: "",
  });
  const [level, setLevel] = useState("N5");
  const [counts, setCounts] = useState([5, 5, 5]);
  const [itemQuery, setItemQuery] = useState("");
  const action = useAction();
  const set = (k) => (e) => setValues({ ...values, [k]: e.target.value });
  const oldClass = params.get("class");
  const selectedClass = r.data?.classes.find((entry) => entry.id === classId);
  const visibleItems = (values.type === "grammar" ? r.data?.grammar : r.data?.items)
    ?.filter((item) => `${item.text || item.title} ${item.level} ${item.reading || ""} ${item.meaning || ""}`
      .toLowerCase().includes(itemQuery.trim().toLowerCase())) || [];
  if (!classId && oldClass) {
    return <Navigate to={`/teacher/classes/${encodeURIComponent(oldClass)}/assignments/new`} replace />;
  }
  return (
    <>
      <PageHeader
        title="Một bài giao cho cả lớp"
        description={selectedClass?.name || "Hạn ở tương lai; quá hạn vẫn nhận bài cho tới khi bạn đóng."}
      />
      {selectedClass && <TeacherClassTabs classId={classId} />}
      {classId && r.data && !selectedClass ? (
        <AsyncPanel status="unavailable" message="Lớp này không khả dụng để giao bài." />
      ) : r.data ? (
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const targetClass = values.classId || r.data.classes[0]?.id;
              action.run(
                () =>
                  gateway.createAssignment({
                    ...values,
                    classId: targetClass,
                    deadline: values.deadline
                      ? new Date(`${values.deadline}:00+07:00`).toISOString()
                      : "",
                    level,
                    counts,
                  }),
                (a) => navigate(`/teacher/classes/${targetClass}/assignments/${a.id}`),
              );
            }}
          >
            {selectedClass ? <p><strong>Lớp giảng dạy</strong> · {selectedClass.name}</p> : <FormField
              label="Lớp đang hoạt động"
              as="select"
              value={values.classId || r.data.classes[0]?.id || ""}
              options={r.data.classes.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
              onChange={set("classId")}
              required
            />}
            <FormField
              label="Tên bài giao"
              value={values.title}
              onChange={set("title")}
              required
            />
            <FormField
              label="Loại bài"
              as="select"
              value={values.type}
              options={[
                { value: "characters", label: "Bộ kana / kanji" },
                { value: "grammar", label: "Bộ ngữ pháp" },
                { value: "exam", label: "Đề JLPT trong kho" },
                { value: "generated", label: "Sinh đề tự động" },
              ]}
              onChange={(e) => {
                setItemQuery("");
                setValues({ ...values, type: e.target.value, itemIds: [] });
              }}
            />
            {values.type === "generated" ? (
              <GeneratedExamConfig
                level={level}
                counts={counts}
                onLevelChange={setLevel}
                onCountsChange={setCounts}
              />
            ) : values.type === "exam" ? (
              <FormField
                label="Đề đang PUBLISHED"
                as="select"
                value={values.examId}
                options={[
                  { value: "", label: "Chọn đề" },
                  ...r.data.exams.map((e) => ({ value: e.id, label: e.title })),
                ]}
                required
                onChange={set("examId")}
              />
            ) : (
              <fieldset>
                <legend>Chọn mục cần hoàn thành</legend>
                <FormField label="Tìm mục để giao" type="search" value={itemQuery}
                  onChange={(event) => setItemQuery(event.target.value)} />
                <div className={styles.choices} tabIndex={0} role="region" aria-label="Danh sách mục có thể giao">
                {visibleItems.length === 0 && <p>Không có mục phù hợp.</p>}
                {visibleItems.map((i) => (
                  <Checkbox
                    key={i.id}
                    label={`${i.text || i.title} · ${i.level}`}
                    checked={values.itemIds.includes(i.id)}
                    onChange={(e) =>
                      setValues({
                        ...values,
                        itemIds: e.target.checked
                          ? [...values.itemIds, i.id]
                          : values.itemIds.filter((id) => id !== i.id),
                      })
                    }
                  />
                ))}
                </div>
                <p className={styles.summary}>Đã chọn {values.itemIds.length} mục.</p>
              </fieldset>
            )}
            <FormField
              label="Hạn nộp (giờ Việt Nam)"
              type="datetime-local"
              required
              value={values.deadline}
              onChange={set("deadline")}
            />
            <InlineNotice error>{action.error}</InlineNotice>
            <Button type="submit" isBusy={action.busy}>
              Giao bài
            </Button>
            <ButtonLink
              variant="tertiary"
              to={
                values.classId
                  ? `/teacher/classes/${values.classId}/assignments`
                  : "/teacher/classes"
              }
            >
              Hủy
            </ButtonLink>
          </form>
        </Card>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
