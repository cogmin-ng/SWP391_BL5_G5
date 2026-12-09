import { useState } from "react";
import {
  FormField,
  Checkbox,
} from "../../../shared/components/forms/FormField.jsx";
import { MediaUploadField } from "../../../shared/components/forms/MediaUploadField.jsx";
import { Button, InlineNotice } from "../../../shared/components/ui/Ui.jsx";
import { useAction } from "../../../shared/hooks/useAction.js";
export function LearningSettingsForm({ user, onSave, onboarding = false }) {
  const [values, setValues] = useState({ ...user.settings, name: user.name });
  const action = useAction();
  const set = (k) => (e) => setValues({ ...values, [k]: e.target.value });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        action.run(() => onSave(values), "Đã lưu cài đặt mẫu.");
      }}
    >
      {!onboarding && (
        <>
          <FormField
            label="Họ tên"
            value={values.name}
            required
            onChange={set("name")}
          />
          <MediaUploadField
            onSelect={(avatar) => setValues({ ...values, avatar })}
          />
          {values.avatar && (
            <img
              src={values.avatar}
              width="80"
              height="80"
              alt="Ảnh đại diện đã chọn"
            />
          )}
        </>
      )}
      <FormField
        label="Cấp đang học"
        as="select"
        value={values.level}
        onChange={set("level")}
        options={["Nhập môn", "N5", "N4"]}
      />
      <FormField
        label="Mục tiêu mỗi ngày"
        type="number"
        min="1"
        max="20"
        step="1"
        value={values.goal}
        onChange={set("goal")}
        helper="Số mục có lượt đạt; không quyết định streak."
        required
      />
      {(onboarding
        ? ["furigana"]
        : ["furigana", "sino", "grid", "hints", "sound"]
      ).map((k) => (
        <Checkbox
          key={k}
          label={
            {
              furigana: "Hiện furigana",
              sino: "Hiện âm Hán-Việt",
              grid: "Lưới viết có đường chữ thập",
              hints: "Gợi ý nét",
              sound: "Âm thanh",
            }[k]
          }
          checked={values[k]}
          onChange={(e) => setValues({ ...values, [k]: e.target.checked })}
        />
      ))}
      <InlineNotice error>{action.error}</InlineNotice>
      <InlineNotice>{action.message}</InlineNotice>
      <Button type="submit" isBusy={action.busy}>
        {onboarding ? "Bắt đầu hành trình" : "Lưu cài đặt"}
      </Button>
    </form>
  );
}
