import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  InlineNotice,
} from "../../../shared/components/ui/Ui.jsx";
import {
  FormField,
  ChoiceGroup,
} from "../../../shared/components/forms/FormField.jsx";
export function QuizSetupPage() {
  const { gateway } = useGateway();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [kind, setKind] = useState(params.get("kind") || "kana");
  const [count, setCount] = useState("5");
  const [level, setLevel] = useState("N5");
  const [mode, setMode] = useState("recognition");
  const action = useAction();
  return (
    <>
      <PageHeader
        title="Một lượt Quiz nhỏ"
        description="Ưu tiên mục đến hạn, rồi mức thấp và mục mới. Mỗi câu có một đáp án đúng."
      />
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            action.run(
              () =>
                gateway.startQuiz({ kind, count: Number(count), level, mode }),
              () => navigate("/quiz/session"),
            );
          }}
        >
          <FormField
            label="Nội dung"
            as="select"
            value={kind}
            options={[
              { value: "kana", label: "Kana → romaji" },
              { value: "kanji", label: "Kanji → nghĩa" },
              { value: "reading", label: "Từ có kanji → cách đọc" },
              { value: "word", label: "Từ vựng" },
            ]}
            onChange={(e) => setKind(e.target.value)}
          />
          <ChoiceGroup
            legend="Số câu"
            value={count}
            onChange={setCount}
            options={["5", "10", "20"]}
          />
          {kind !== "kana" && (
            <FormField
              label="Cấp"
              as="select"
              value={level}
              options={["N5", "N4"]}
              onChange={(e) => setLevel(e.target.value)}
            />
          )}
          <FormField
            label="Kiểu nhận diện"
            as="select"
            value={mode}
            options={[
              { value: "recognition", label: "Xem nội dung → chọn đáp án" },
              ...(kind === "word"
                ? [{ value: "meaning-word", label: "Nghĩa → chọn từ" }]
                : []),
              {
                value: "audio-recognition",
                label: "Nghe → chọn đáp án (cần audio)",
              },
            ]}
            onChange={(e) => setMode(e.target.value)}
          />
          <InlineNotice error>{action.error}</InlineNotice>
          <Button type="submit" isBusy={action.busy}>
            Bắt đầu Quiz
          </Button>
        </form>
      </Card>
    </>
  );
}
