import { useState } from "react";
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
  const r = useResource("listLearning");
  const { user } = useGateway();
  const [level, setLevel] = useState("N5");
  const [range, setRange] = useState("7");
  const d = r.data;
  const items =
    d?.items.filter(
      (i) => i.level === level && ["kanji", "word"].includes(i.kind),
    ) || [];
  const p = d?.progress || {};
  const percent = masteryPercent(items, p);
  return (
    <>
      <PageHeader
        title="Nhìn lại hành trình của bạn"
        description="Mỗi lần quay lại đều đáng ghi nhận. Tất cả tiến độ dưới đây là dữ liệu mẫu."
      />
      {d ? (
        <>
          <div className={ui.grid}>
            <Card title="Nhịp học">
              <p>
                Streak hiện tại: {user.streak || 0} ngày · Kỷ lục:{" "}
                {user.bestStreak || 0} ngày
              </p>
              <p>
                {user.xp || 0} XP · Cấp người học{" "}
                {Math.floor((user.xp || 0) / 500) + 1}
              </p>
              <ProgressIndicator
                value={(user.xp || 0) % 500}
                total={500}
                label="Tiến tới cấp tiếp theo"
              />
            </Card>
            <Card title="Những dấu mốc nhỏ">
              {user.badges?.length ? (
                user.badges.map((b) => <StatusBadge key={b}>{b}</StatusBadge>)
              ) : (
                <p>Chưa có huy hiệu. Huy hiệu đã đạt được giữ vĩnh viễn.</p>
              )}
            </Card>
          </div>
          <Card title="Mức thuộc từng mục">
            <FormField
              label="Cấp JLPT"
              as="select"
              options={["N5", "N4"]}
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            />
            <ProgressIndicator
              value={percent || 0}
              total={percent === null ? 0 : 100}
              label="Kanji & từ đã thuộc (mức từ 4)"
            />
            <DataTable
              caption="Tiến độ cá nhân"
              rows={items}
              columns={[
                { key: "text", label: "Mục" },
                { key: "meaning", label: "Nghĩa" },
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
