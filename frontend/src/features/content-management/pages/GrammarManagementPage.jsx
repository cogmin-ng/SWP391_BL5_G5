import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import {
  PageHeader,
  Card,
  ButtonLink,
  AsyncPanel,
  StatusBadge,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { ContentActions } from "../components/ContentActions.jsx";
export function GrammarManagementPage() {
  const r = useResource("contentData");
  const [level, setLevel] = useState("all");
  return (
    <>
      <PageHeader
        title="Quản lý ngữ pháp"
        description="Mã điểm cố định, cấp và thứ tự bài. Mỗi điểm tối đa một phiên bản DRAFT."
      >
        <ButtonLink to="/content/grammar/new">Tạo điểm ngữ pháp</ButtonLink>
      </PageHeader>
      <FormField
        label="Cấp"
        as="select"
        value={level}
        options={["all", "N5", "N4"]}
        onChange={(e) => setLevel(e.target.value)}
      />
      {r.data ? (
        <div className={ui.stack}>
          {r.data.grammar
            .filter((g) => level === "all" || g.level === level)
            .map((g) => (
              <Card
                key={g.id}
                title={`${g.level} · Bài ${g.order} · ${g.title}`}
              >
                {g.versions.map((v) => (
                  <section className={ui.listRow} key={v.id}>
                    <div>
                      <StatusBadge>
                        {v.status} · v{v.version}
                      </StatusBadge>
                      <p>{v.reviewed ? "Đã kiểm" : "Chưa hậu kiểm"}</p>
                      <ButtonLink
                        variant="tertiary"
                        to={`/content/grammar/${g.id}?version=${v.id}`}
                      >
                        Mở phiên bản
                      </ButtonLink>
                    </div>
                    <ContentActions kind="grammar" item={v} pointId={g.id} />
                  </section>
                ))}
              </Card>
            ))}
        </div>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
    </>
  );
}
