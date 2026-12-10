import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader,
  Card,
  AsyncPanel,
  StatusBadge,
  ProgressIndicator,
  DataTable,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { masteryPercent } from "../../learning/index.js";
export function LearningProgressPage() {
  const { user } = useGateway();
  const [params, setParams] = useSearchParams();
  const levelParam = params.get("level");
  const practicedItem = params.get("item");
  const level = levelParam === "FOUNDATION" || levelParam === "N4" ? levelParam : "N5";
  const r = useResource("getLearningProgress", level);
  const kana = level === "FOUNDATION";
  const [range, setRange] = useState("7");
  const d = r.data;
  const items =
    d?.items.filter(
      (i) => kana ? i.kind === "kana" && i.group !== "combined"
        : i.level === level && ["kanji", "word"].includes(i.kind),
    ) || [];
  const p = d?.progress || {};
  const recent = items.find((item) => item.id === practicedItem);
  const rows = recent ? [recent, ...items.filter((item) => item !== recent)] : items;
  const percent = masteryPercent(items, p);
  const summary = d?.summary || user;
  return (
    <>
      <PageHeader title="Nhìn lại hành trình của bạn" />
      {d ? (
        <>
          <div className={ui.grid}>
            <Card title="Nhịp học">
              <p>
                Streak hiện tại: {summary.streak || 0} ngày · Kỷ lục:{" "}
                {summary.bestStreak || 0} ngày
              </p>
              <p>
                {summary.xp || 0} XP · Cấp người học{" "}
                {summary.level ?? Math.floor((summary.xp || 0) / 500) + 1}
              </p>
              <ProgressIndicator
                value={(summary.xp || 0) % 500}
                total={500}
                label="Tiến tới cấp tiếp theo"
              />
            </Card>
            <Card title="Những dấu mốc nhỏ">
              {summary.badges?.length ? (
                summary.badges.map((b) => <StatusBadge key={b}>{b}</StatusBadge>)
              ) : (
                <p>Chưa có huy hiệu. Huy hiệu đã đạt được giữ vĩnh viễn.</p>
              )}
            </Card>
          </div>
          <Card title="Mức thuộc từng mục">
            <FormField
              label="Cấp JLPT"
              as="select"
              options={[{ value: "FOUNDATION", label: "Nhập môn · Kana" }, "N5", "N4"]}
              value={level}
              onChange={(e) => setParams({ level: e.target.value }, { replace: true })}
            />
            {kana ? ["hiragana", "katakana"].map((table) => (
              <ProgressIndicator key={table} label={table === "hiragana" ? "Đã thuộc Hiragana" : "Đã thuộc Katakana"}
                total={71} value={items.filter((i) => i.table === table && (p[i.id]?.level || 0) >= 4).length} />
            )) : (
              <ProgressIndicator value={percent || 0} total={percent === null ? 0 : 100}
                label="Kanji & từ đã thuộc (mức từ 4)" />
            )}
            <DataTable
              caption="Tiến độ cá nhân"
              rows={rows}
              columns={[
                { key: "text", label: "Mục" },
                { key: kana ? "reading" : "meaning", label: kana ? "Cách đọc" : "Nghĩa" },
                {
                  key: "mastery",
                  label: "Mức",
                  render: (i) => `${p[i.id]?.level || 0}/5`,
                },
                {
                  key: "due",
                  label: "Hạn ôn",
                  render: (i) => p[i.id]?.due || "Chưa học",
                },
              ]}
            />
          </Card>
          <Card title="Hoạt động gần đây">
            <FormField
              label="Khoảng thời gian"
              as="select"
              value={range}
              options={["7", "30", "90"]}
              onChange={(e) => setRange(e.target.value)}
            />
            <p>
              {
                d.activity.filter(
                  (a) =>
                    Date.parse(a.createdAt) >=
                    Date.parse(d.now) - Number(range) * 86400000,
                ).length
              }{" "}
              lượt luyện trong {range} ngày.
            </p>
            <InlineNotice>
              Số mục mới thuộc lại sau khi tụt mức đang chờ chốt (OPEN-13).
            </InlineNotice>
          </Card>
        </>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
