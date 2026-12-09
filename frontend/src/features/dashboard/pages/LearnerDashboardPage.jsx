import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader, Card, ButtonLink, AsyncPanel, ProgressIndicator, StatusBadge, ui,
} from "../../../shared/components/ui/Ui.jsx";
import { DashboardPanel } from "../components/DashboardPanel.jsx";
import { DashboardInsights } from "../components/DashboardInsights.jsx";
import { dueLearningItems, masteryPercent } from "../../learning/index.js";
import { vietnamDay, formatDate } from "../../../shared/utils/formatDate.js";
import styles from "./LearnerDashboardPage.module.css";

export function LearnerDashboardPage() {
  const learning = useResource("listLearning");
  const classes = useResource("listClasses", false);
  const { user } = useGateway();
  const data = learning.data;
  const { level, goal } = user.settings;
  const due = data ? dueLearningItems(data).length : 0;
  const items = data?.items.filter(
    (item) => item.level === level && ["kanji", "word"].includes(item.kind),
  ) || [];
  const percent = masteryPercent(items, data?.progress);
  const mastered = items.filter((item) => (data?.progress[item.id]?.level || 0) >= 4).length;
  const started = items.filter((item) => (data?.progress[item.id]?.level || 0) > 0).length;
  const achieved = data ? new Set(data.activity
    .filter((entry) => entry.day === vietnamDay(data.now) && entry.passed && entry.itemId)
    .map((entry) => entry.itemId)).size : 0;
  const topic = data?.topics
    .filter((entry) => entry.level === level)
    .toSorted((a, b) => a.order - b.order)
    .find((entry) => {
      const progress = masteryPercent(
        items.filter((item) => item.topicId === entry.id), data.progress,
      );
      return progress !== null && progress < 100;
    });
  const upcoming = classes.data
    ?.flatMap((entry) => entry.nextAssignment
      ? [{ ...entry.nextAssignment, className: entry.name }]
      : [])
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  return (
    <>
      <PageHeader
        title="Hôm nay của bạn"
        description={`Chào ${user.name.split(" ").at(-1)}! Bạn đang học JLPT ${level}.`}
      />
      {data ? (
        <>
          <div className={styles.study}>
            <Card title="Ôn tập hôm nay" className={styles.review}>
              <div>
                <strong className={styles.count}>{due}</strong>
                <p>{due ? "mục đến hạn cần ôn" : "mục đến hạn. Bạn đã ôn xong hôm nay."}</p>
                <ButtonLink to={due ? "/review" : "/quiz"}>
                  {due ? "Ôn ngay" : "Làm Quiz"}
                </ButtonLink>
              </div>
              <span className={styles.glyph} aria-hidden="true" lang="ja">復習</span>
            </Card>
            <Card title="Mục tiêu hôm nay">
              <strong className={styles.goal}>{achieved} / {goal}</strong>
              <ProgressIndicator
                value={Math.min(achieved, goal)}
                total={goal}
                label="Mục học đã đạt"
                valueLabel={`${Math.min(100, Math.round(100 * achieved / goal))}%`}
              />
              <ButtonLink to="/settings?tab=learning" variant="tertiary">Điều chỉnh mục tiêu</ButtonLink>
            </Card>
          </div>
          <div className={styles.study}>
            <Card title="Chặng học tiếp theo">
              <StatusBadge>{level}</StatusBadge>
              <h3>{topic?.name || "Khám phá bảng chữ Kana"}</h3>
              <p>{topic?.description || "Ôn lại hiragana và katakana theo nhịp của bạn."}</p>
              <ButtonLink to={topic ? `/topics?topic=${topic.id}&level=${topic.level}` : "/kana"}>
                {topic ? "Học tiếp chủ đề" : "Mở bảng Kana"}
              </ButtonLink>
            </Card>
            <Card title="Hạn nộp gần nhất">
              {!classes.data ? (
                <AsyncPanel {...classes} message={classes.error} onRetry={classes.reload} />
              ) : upcoming.length ? (
                upcoming.map((assignment) => (
                  <div key={assignment.id} className={ui.listRow}>
                    <div>
                      <h3>{assignment.title}</h3>
                      <p>{assignment.className}</p>
                      <p>Hạn nộp <time dateTime={assignment.deadline}>{formatDate(assignment.deadline)}</time></p>
                    </div>
                    <ButtonLink variant="secondary" to={`/assignments/${assignment.id}`}>
                      Mở bài giao
                    </ButtonLink>
                  </div>
                ))
              ) : (
                <>
                  <p>{classes.data.length ? "Bạn không có bài giao nào sắp đến hạn." : "Tham gia lớp để xem bài giao từ giáo viên."}</p>
                  <ButtonLink variant="secondary" to="/classes">
                    {classes.data.length ? "Xem lớp học" : "Tham gia lớp"}
                  </ButtonLink>
                </>
              )}
            </Card>
          </div>
          <DashboardPanel
            metrics={[
              { label: "Chuỗi ngày học", value: `${user.streak || 0} ngày`, to: "/progress", link: `Kỷ lục ${user.bestStreak || 0} ngày` },
              { label: `Đã thuộc cấp ${level}`, value: percent === null ? "Chưa có mục học" : `${percent}%`, to: "/progress", link: "Xem tiến độ" },
              { label: "Điểm kinh nghiệm", value: `${user.xp || 0} XP`, to: "/progress", link: `Cấp người học ${Math.floor((user.xp || 0) / 500) + 1}` },
            ]}
          />
          <DashboardInsights
            title={`Mức thuộc Kanji và từ vựng ${level}`}
            description="Số mục của cấp đang học theo mức độ ghi nhớ."
            series={[
              { label: "Đã thuộc", value: mastered },
              { label: "Đang học", value: started - mastered },
              { label: "Chưa bắt đầu", value: items.length - started },
            ]}
            source="Tính trên Kanji và từ vựng của cấp đang chọn. Mức 4 trở lên là đã thuộc, mức 1–3 là đang học, mức 0 hoặc chưa có tiến độ là chưa bắt đầu."
            usage="Xem phần kiến thức còn cần luyện để chọn giữa ôn mục đến hạn và học chặng tiếp theo."
            actions={[
              { to: "/review", label: "Mở danh sách ôn tập", description: "Xem các mục đang đến hạn." },
              { to: "/progress", label: "Xem tiến độ chi tiết", description: "Theo dõi kết quả qua các lượt học." },
            ]}
          />
        </>
      ) : (
        <AsyncPanel {...learning} message={learning.error} onRetry={learning.reload} />
      )}
    </>
  );
}
