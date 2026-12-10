import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  BrowseGrid,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { vietnamDay } from "../../../shared/utils/formatDate.js";
export function GrammarLibraryPage() {
  const [level, setLevel] = useState("N5");
  const [filter, setFilter] = useState("all");
  const resource = useResource("listGrammar", level, filter);
  const d = resource.data;
  const points =
    d?.grammar
      .filter(
        (g) =>
          g.level === level &&
          (filter === "all" || filter === "mastered"
            ? filter === "all" || d.progress[g.id]?.level >= 4
            : d.progress[g.id]?.due && d.progress[g.id].due <= vietnamDay(d.now)),
      )
      .sort((a, b) => a.order - b.order) || [];
  return (
    <>
      <PageHeader
        title="Gỡ từng nút ngữ pháp"
        description="Một cấu trúc, những câu chuyện mới. Bài học theo thứ tự trong mỗi cấp."
      />
      <div className={ui.filters}>
        <FormField
          label="Cấp"
          as="select"
          value={level}
          options={["N5", "N4"]}
          onChange={(e) => setLevel(e.target.value)}
        />
        <FormField
          label="Tiến độ"
          as="select"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "due", label: "Đến hạn" },
            { value: "mastered", label: "Đã thuộc" },
          ]}
        />
      </div>
      {d ? (
        <BrowseGrid rows={points} searchableText={(grammar) => `${grammar.title} ${grammar.current.explanation}`}
          label="Tìm bài ngữ pháp" emptyMessage="Không có bài phù hợp bộ lọc.">
            {(g) => (
              <Card key={g.id}>
                <StatusBadge>
                  {g.level} · Bài {g.order}
                </StatusBadge>
                <h2 lang="ja">{g.title}</h2>
                <p>{g.current.explanation}</p>
                <p>Mức {d.progress[g.id]?.level || 0} / 5</p>
                <ButtonLink to={`/grammar/${g.id}`}>Mở bài học</ButtonLink>
              </Card>
            )}
        </BrowseGrid>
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
