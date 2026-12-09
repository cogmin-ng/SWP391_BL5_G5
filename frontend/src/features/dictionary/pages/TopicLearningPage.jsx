import { useSearchParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Button,
  Card,
  ProgressIndicator,
  AsyncPanel,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { DictionaryBrowser } from "../components/DictionaryBrowser.jsx";
import { masteryPercent } from "../../learning/index.js";
export function TopicLearningPage() {
  const [params, setParams] = useSearchParams();
  const resource = useResource("listLearning");
  const level = params.get("level") || "N5";
  const topics =
    resource.data?.topics
      .filter((t) => t.level === level)
      .sort((a, b) => a.order - b.order) || [];
  const selected = params.get("topic") || topics[0]?.id;
  const items =
    resource.data?.items.filter((i) => i.topicId === selected) || [];
  const percent = masteryPercent(items, resource.data?.progress || {});
  return (
    <>
      <PageHeader
        title="Từng chặng, một hành trình"
        description="Gợi ý thứ tự để bạn dễ bắt đầu. Các chủ đề luôn mở để bạn tự khám phá."
      />
      <FormField
        label="Cấp JLPT"
        as="select"
        value={level}
        options={["N5", "N4"]}
        onChange={(e) => setParams({ level: e.target.value })}
      />
      {resource.data ? (
        <>
          <div className={ui.row}>
            {topics.map((t) => (
              <Button
                key={t.id}
                variant={t.id === selected ? "primary" : "secondary"}
                onClick={() => setParams({ level, topic: t.id })}
              >
                {t.order}. {t.name}
              </Button>
            ))}
          </div>
          <Card>
            <h2>
              {topics.find((t) => t.id === selected)?.name || "Chưa có chủ đề"}
            </h2>
            <ProgressIndicator
              value={percent || 0}
              total={percent === null ? 0 : 100}
              label="Tỷ lệ kanji và từ đã thuộc"
            />
          </Card>
          <DictionaryBrowser
            items={items}
            progress={resource.data.progress}
            showProgress
          />
        </>
      ) : (
        <AsyncPanel
          {...resource}
          message={resource.error}
          onRetry={resource.reload}
        />
      )}
    </>
  );
}
