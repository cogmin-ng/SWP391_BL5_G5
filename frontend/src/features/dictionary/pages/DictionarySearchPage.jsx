import { useSearchParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader,
  AsyncPanel,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { DictionaryBrowser } from "../components/DictionaryBrowser.jsx";
export function DictionarySearchPage() {
  const { user } = useGateway();
  const [params, setParams] = useSearchParams();
  const resource = useResource("listLearning");
  const query = params.get("q") || "";
  const kind = params.get("kind") || "all";
  const normalize = (s) =>
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const items =
    resource.data?.items.filter(
      (i) =>
        i.kind !== "kana" &&
        (kind === "all" || i.kind === kind) &&
        normalize(
          [i.text, i.meaning, i.reading, i.romaji, i.sino].join(" "),
        ).includes(normalize(query)),
    ) || [];
  return (
    <>
      <PageHeader
        title="Tra cứu"
        description="Một chữ, nhiều điều để khám phá. Tìm bằng tiếng Nhật, romaji, nghĩa Việt hoặc âm Hán-Việt."
      />
      <div className={ui.filters}>
        <FormField
          label="Bạn muốn tìm gì?"
          type="search"
          value={query}
          placeholder="Ví dụ: 山, yama, núi, Sơn"
          onChange={(e) => setParams({ q: e.target.value, kind })}
        />
        <FormField
          label="Loại nội dung"
          as="select"
          value={kind}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "kanji", label: "Kanji" },
            { value: "word", label: "Từ vựng" },
          ]}
          onChange={(e) => setParams({ q: query, kind: e.target.value })}
        />
      </div>
      {resource.data ? (
        <DictionaryBrowser
          items={items}
          progress={resource.data.progress}
          showProgress={Boolean(user)}
        />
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
