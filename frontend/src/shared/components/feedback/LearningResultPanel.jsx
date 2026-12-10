import { Card, StatusBadge, InlineNotice } from "../ui/Ui.jsx";
export function LearningResultPanel({ result, sample = true }) {
  return (
    <Card
      title={
        result.passed ? "Lượt đạt đã được ghi nhận" : "Đã ghi nhận lượt luyện"
      }
    >
      <StatusBadge>
        {result.passed ? `Đạt${sample ? " (mô phỏng)" : ""}` : "Chưa đạt / Tô"}
      </StatusBadge>
      <p>
        Mức thuộc {result.before?.level ?? "—"} → {result.after?.level ?? "—"} ·
        Hạn ôn {result.after?.due || "chưa có"} · +{result.xp || 0} XP{sample ? " mẫu" : ""}
      </p>
      <InlineNotice>{result.message}</InlineNotice>
    </Card>
  );
}
