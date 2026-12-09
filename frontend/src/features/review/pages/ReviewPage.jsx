import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader, Card, Button, ButtonLink, AsyncPanel, StatusBadge, JapaneseText, ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { dueLearningItems } from "../../learning/index.js";

const kinds = {
  kana: "Kana", kanji: "Kanji", word: "Từ vựng", grammar: "Ngữ pháp",
};
const date = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh",
});

export function ReviewPage() {
  const resource = useResource("listLearning");
  const [kind, setKind] = useState("all");
  const data = resource.data;
  const due = data ? dueLearningItems(data) : [];
  const visible = kind === "all" ? due : due.filter((item) => item.kind === kind);
  return (
    <>
      <PageHeader title="Ôn tập hôm nay" description={data ? `${due.length} mục đến hạn` : undefined}>
        <ButtonLink variant="secondary" to="/quiz">Thiết lập Quiz</ButtonLink>
      </PageHeader>
      {!data ? (
        <AsyncPanel {...resource} message={resource.error} onRetry={resource.reload} />
      ) : (
        <Card title="Mục cần ôn">
          {due.length > 0 && (
            <div className={ui.filters}>
              <FormField
                label="Loại mục học"
                as="select"
                value={kind}
                onChange={(event) => setKind(event.target.value)}
                options={[
                  { value: "all", label: "Tất cả" },
                  ...Object.entries(kinds).map(([value, label]) => ({ value, label })),
                ]}
              />
            </div>
          )}
          {visible.length ? visible.map((item) => (
            <div key={item.id} className={ui.listRow}>
              <div>
                <h3><JapaneseText text={item.text} /></h3>
                {item.meaning && <p>{item.meaning}</p>}
                <p>Mức {data.progress[item.id].level} · Hạn ôn{" "}
                  <time dateTime={data.progress[item.id].due}>
                    {date.format(new Date(data.progress[item.id].due))}
                  </time>
                </p>
                <StatusBadge>{kinds[item.kind]}</StatusBadge>
              </div>
              <div className={ui.row}>
                {item.kind === "grammar" ? (
                  <ButtonLink to={`/grammar/${item.id}?returnTo=/review`}>Ôn bài tập</ButtonLink>
                ) : (
                  <>
                    <ButtonLink to={`/writing/${item.id}?returnTo=/review`}>Ôn viết</ButtonLink>
                    <ButtonLink variant="secondary" to={`/quiz?kind=${item.kind}&returnTo=/review`}>Quiz</ButtonLink>
                  </>
                )}
              </div>
            </div>
          )) : due.length ? (
            <>
              <p role="status">Không có mục {kinds[kind]} đến hạn.</p>
          <Button variant="secondary" onClick={() => setKind("all")}>
                Xem tất cả mục đến hạn
          </Button>
            </>
          ) : (
            <>
              <p role="status">Hôm nay bạn không có mục nào đến hạn ôn.</p>
              <ButtonLink to="/topics">Khám phá chủ đề</ButtonLink>
            </>
          )}
        </Card>
      )}
    </>
  );
}
