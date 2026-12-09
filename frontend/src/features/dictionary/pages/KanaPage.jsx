import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader,
  Button,
  ButtonLink,
  Card,
  AsyncPanel,
  ProgressIndicator,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { DictionaryBrowser } from "../components/DictionaryBrowser.jsx";
export function KanaPage() {
  const { user } = useGateway();
  const resource = useResource("listLearning");
  const [table, setTable] = useState("hiragana");
  const [group, setGroup] = useState("basic");
  const data = resource.data;
  return (
    <>
      <PageHeader
        title="Bảng chữ Kana"
        description="Từng hàng chữ, từng khởi đầu. Bạn có thể học theo bất kỳ thứ tự nào."
      >
        <ButtonLink variant="secondary" to="/quiz?kind=kana">
          Quiz Kana
        </ButtonLink>
      </PageHeader>
      <div className={ui.row}>
        {["hiragana", "katakana"].map((t) => (
          <Button
            key={t}
            variant={table === t ? "primary" : "secondary"}
            onClick={() => setTable(t)}
          >
            {t === "hiragana" ? "Hiragana" : "Katakana"}
          </Button>
        ))}
      </div>
      <Card>
        <div className={ui.row}>
          {[
            ["basic", "Âm cơ bản"],
            ["voiced", "Âm có dấu"],
            ["combined", "Âm ghép"],
          ].map(([g, label]) => (
            <Button
              key={g}
              variant={group === g ? "primary" : "tertiary"}
              onClick={() => setGroup(g)}
            >
              {label}
            </Button>
          ))}
        </div>
        {data ? (
          <>
            <br />
            {user && (
              <ProgressIndicator
                label={`Đã thuộc bảng ${table}`}
                value={
                  data.items.filter(
                    (i) =>
                      i.table === table &&
                      i.group !== "combined" &&
                      (data.progress[i.id]?.level || 0) >= 4,
                  ).length
                }
                total={71}
              />
            )}
            <DictionaryBrowser
              kana
              items={data.items.filter(
                (i) => i.table === table && i.group === group,
              )}
              progress={data.progress}
              showProgress={Boolean(user)}
            />
          </>
        ) : (
          <AsyncPanel
            {...resource}
            message={resource.error}
            onRetry={resource.reload}
          />
        )}
      </Card>
    </>
  );
}
