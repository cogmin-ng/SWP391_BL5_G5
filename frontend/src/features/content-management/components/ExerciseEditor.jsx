import { Button, Card } from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
export const blankExercise = () => ({
  id: crypto.randomUUID(),
  kind: "choice",
  prompt: "",
  options: ["", "", "", ""],
  correct: 0,
  explanation: "",
});
export function ExerciseEditor({
  exercises,
  onChange,
  disabled = false,
  allowCollection = true,
}) {
  return (
    <div>
      {exercises.map((q, index) => {
        function change(key, value) {
          onChange(
            exercises.map((x, i) => (i === index ? { ...q, [key]: value } : x)),
          );
        }
        return (
          <Card key={q.id} title={`Bài tập ${index + 1}`}>
            <fieldset disabled={disabled}>
              <FormField
                label="Dạng bài"
                as="select"
                value={q.kind}
                options={[
                  { value: "choice", label: "Chọn một đáp án" },
                  { value: "star", label: "Thành phần ở vị trí ★" },
                ]}
                onChange={(e) => change("kind", e.target.value)}
              />
              <FormField
                label="Nội dung (dùng ★ cho vị trí cần chọn)"
                as="textarea"
                value={q.prompt}
                onChange={(e) => change("prompt", e.target.value)}
              />
              {q.options.map((o, i) => (
                <FormField
                  key={i}
                  label={`Lựa chọn ${i + 1}`}
                  value={o}
                  onChange={(e) =>
                    change(
                      "options",
                      q.options.map((v, j) => (j === i ? e.target.value : v)),
                    )
                  }
                />
              ))}
              <FormField
                label="Đáp án đúng"
                as="select"
                value={q.correct}
                options={[0, 1, 2, 3].map((i) => ({
                  value: i,
                  label: `Lựa chọn ${i + 1}`,
                }))}
                onChange={(e) => change("correct", Number(e.target.value))}
              />
              <FormField
                label="Giải thích"
                as="textarea"
                value={q.explanation}
                onChange={(e) => change("explanation", e.target.value)}
              />
              {!disabled && allowCollection && (
                <Button
                  variant="tertiary"
                  onClick={() =>
                    onChange(exercises.filter((_, i) => i !== index))
                  }
                >
                  Bỏ bài tập này
                </Button>
              )}
            </fieldset>
          </Card>
        );
      })}
      {!disabled && allowCollection && (
        <Button
          variant="secondary"
          onClick={() => onChange([...exercises, blankExercise()])}
        >
          Thêm bài tập
        </Button>
      )}
    </div>
  );
}
