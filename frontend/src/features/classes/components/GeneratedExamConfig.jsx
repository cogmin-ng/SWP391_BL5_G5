import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { InlineNotice } from "../../../shared/components/ui/Ui.jsx";
export function GeneratedExamConfig({
  level,
  counts,
  onLevelChange,
  onCountsChange,
}) {
  return (
    <fieldset>
      <legend>Cấu hình đề riêng cho bài giao</legend>
      <FormField
        label="Cấp đề"
        as="select"
        value={level}
        options={["N5", "N4"]}
        onChange={(e) => onLevelChange(e.target.value)}
      />
      {counts.map((n, i) => (
        <FormField
          key={i}
          label={`Số câu phần ${i + 1}`}
          type="number"
          min="5"
          step="1"
          value={n}
          onChange={(e) =>
            onCountsChange(
              counts.map((x, j) => (j === i ? Number(e.target.value) : x)),
            )
          }
        />
      ))}
      <InlineNotice>
        Giữ nguyên nhóm; chỉ dùng câu đã có trong đề PUBLISHED và không bị gỡ.
        Nếu không đủ hoặc không khớp nguyên nhóm, không tạo đề. Cả lớp dùng cùng
        một đề.
      </InlineNotice>
    </fieldset>
  );
}
