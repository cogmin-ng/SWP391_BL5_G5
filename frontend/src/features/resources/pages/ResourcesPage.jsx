import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  AsyncPanel,
  DrawerPanel,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
export function ResourcesPage() {
  const r = useResource("listResources");
  const { gateway } = useGateway();
  const [values, setValues] = useState(null);
  const [remove, setRemove] = useState(null);
  const [level, setLevel] = useState("all");
  const action = useAction();
  return (
    <>
      <PageHeader
        title="Tài nguyên tham khảo"
        description="Content Manager quản lý; quyền đọc Learner/Teacher còn mở (OPEN-20)."
      >
        <Button
          onClick={() =>
            setValues({ title: "", url: "", source: "", level: "N5" })
          }
        >
          Thêm tài nguyên
        </Button>
      </PageHeader>
      <FormField
        label="Cấp"
        as="select"
        value={level}
        options={["all", "N5", "N4"]}
        onChange={(e) => setLevel(e.target.value)}
      />
      {r.data ? (
        <div className={ui.grid}>
          {r.data
            .filter((x) => level === "all" || x.level === level)
            .map((x) => (
              <Card key={x.id} title={x.title}>
                <p>
                  {x.level} · {x.source}
                </p>
                <a href={x.url} target="_blank" rel="noreferrer">
                  Mở tài nguyên bên ngoài ↗
                </a>
                <div className={ui.row}>
                  <Button variant="secondary" onClick={() => setValues(x)}>
                    Sửa tài nguyên
                  </Button>
                  <Button variant="tertiary" onClick={() => setRemove(x.id)}>
                    Gỡ theo yêu cầu chủ sở hữu
                  </Button>
                </div>
              </Card>
            ))}
        </div>
      ) : (
        <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
      )}
      {values && (
        <DrawerPanel
          title="Thông tin tài nguyên"
          onClose={() => setValues(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              action.run(
                () => gateway.saveResource(values),
                () => setValues(null),
              );
            }}
          >
            {[
              ["title", "Tên tài nguyên"],
              ["url", "Liên kết"],
              ["source", "Nguồn"],
            ].map(([k, label]) => (
              <FormField
                key={k}
                label={label}
                value={values[k]}
                required
                type={k === "url" ? "url" : "text"}
                onChange={(e) => setValues({ ...values, [k]: e.target.value })}
              />
            ))}
            <FormField
              label="Cấp"
              as="select"
              value={values.level}
              options={["N5", "N4"]}
              onChange={(e) => setValues({ ...values, level: e.target.value })}
            />
            <InlineNotice error>{action.error}</InlineNotice>
            <Button type="submit" isBusy={action.busy}>
              Lưu tài nguyên
            </Button>
          </form>
        </DrawerPanel>
      )}
      {remove && (
        <ActionConfirmationDialog
          title="Gỡ tài nguyên tham khảo?"
          description="Gỡ mục theo yêu cầu chủ sở hữu. Không tải video hoặc sao chép nội dung ngoài."
          onConfirm={() => gateway.removeResource(remove)}
          onClose={() => setRemove(null)}
        />
      )}
    </>
  );
}
