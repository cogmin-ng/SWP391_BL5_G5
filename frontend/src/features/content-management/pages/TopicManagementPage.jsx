import { useState } from "react";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  AsyncPanel,
  DataTable,
  DrawerPanel,
  InlineNotice,
} from "../../../shared/components/ui/Ui.jsx";
import {
  FormField,
  Checkbox,
} from "../../../shared/components/forms/FormField.jsx";
export function TopicManagementPage() {
  const r = useResource("contentData");
  const { gateway } = useGateway();
  const [values, setValues] = useState(null);
  const action = useAction();
  return (
    <>
      <PageHeader
        title="Sắp những chặng học"
        description="Chủ đề chỉ dành cho kanji và từ; ngữ pháp có số thứ tự bài riêng."
      >
        <Button
          onClick={() =>
            setValues({ name: "", level: "N5", order: 1, itemIds: [] })
          }
        >
          Tạo chủ đề
        </Button>
      </PageHeader>
      <Card>
        {r.data ? (
          <DataTable
            caption="Chủ đề theo cấp và thứ tự"
            rows={[...r.data.topics].sort(
              (a, b) => a.level.localeCompare(b.level) || a.order - b.order,
            )}
            columns={[
              { key: "name", label: "Chủ đề" },
              { key: "level", label: "Cấp" },
              { key: "order", label: "Thứ tự" },
              {
                key: "action",
                label: "Sửa",
                render: (t) => (
                  <Button
                    variant="tertiary"
                    onClick={() =>
                      setValues({ ...t, topicId: t.id, itemIds: [] })
                    }
                  >
                    Sửa & gán mục
                  </Button>
                ),
              },
            ]}
          />
        ) : (
          <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
        )}
      </Card>
      {values && (
        <DrawerPanel title="Thông tin chủ đề" onClose={() => setValues(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              action.run(
                () => gateway.saveTopic(values),
                () => setValues(null),
              );
            }}
          >
            <FormField
              label="Tên chủ đề"
              required
              value={values.name}
              onChange={(e) => setValues({ ...values, name: e.target.value })}
            />
            <FormField
              label="Cấp"
              as="select"
              value={values.level}
              options={["N5", "N4"]}
              onChange={(e) =>
                setValues({ ...values, level: e.target.value, itemIds: [] })
              }
            />
            <FormField
              label="Thứ tự hiển thị"
              type="number"
              value={values.order}
              onChange={(e) => setValues({ ...values, order: e.target.value })}
            />
            <fieldset>
              <legend>Chuyển các mục được chọn vào chủ đề này</legend>
              {r.data.items
                .filter((i) => i.level === values.level)
                .map((i) => (
                  <Checkbox
                    key={i.id}
                    label={`${i.text} · ${i.meaning}`}
                    checked={values.itemIds.includes(i.id)}
                    onChange={(e) =>
                      setValues({
                        ...values,
                        itemIds: e.target.checked
                          ? [...values.itemIds, i.id]
                          : values.itemIds.filter((id) => id !== i.id),
                      })
                    }
                  />
                ))}
            </fieldset>
            <InlineNotice error>{action.error}</InlineNotice>
            <Button type="submit" isBusy={action.busy}>
              Lưu chủ đề
            </Button>
          </form>
        </DrawerPanel>
      )}
    </>
  );
}
