import { useState } from "react";
import { useParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
import {
  PageHeader,
  Card,
  Button,
  ButtonLink,
  AsyncPanel,
  InlineNotice,
  DataTable,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { formatDate } from "../../../shared/utils/formatDate.js";
export function DictionaryEditorPage() {
  const { id } = useParams();
  const r = useResource("contentData");
  const entry = r.data?.items.find((i) => i.id === id);
  return entry ? (
    <EntryEditor
      key={id}
      entry={entry}
      topics={r.data.topics}
      history={r.data.history.filter((h) => h.itemId === id)}
    />
  ) : (
    <>
      <PageHeader title="Biên tập mục từ" />
      <AsyncPanel
        status={r.data ? "unavailable" : r.status}
        message={r.error}
        onRetry={r.reload}
      />
    </>
  );
}
function EntryEditor({ entry, topics, history }) {
  const { gateway } = useGateway();
  const [values, setValues] = useState({
    meaning: entry.meaning,
    sino: entry.sino || "",
    topicId: entry.topicId,
    mnemonic: entry.mnemonic || "",
    example: entry.example || { text: "", reading: "", meaning: "" },
  });
  const [tab, setTab] = useState("edit");
  const action = useAction();
  return (
    <>
      <PageHeader
        title={`Biên tập · ${entry.text}`}
        description={`${entry.level} · ${entry.kind}`}
      >
        <ButtonLink variant="secondary" to="/content/dictionary">
          Về dữ liệu từ điển
        </ButtonLink>
      </PageHeader>
      <div className={ui.row}>
        <Button variant="secondary" onClick={() => setTab("edit")}>
          Nội dung
        </Button>
        <Button variant="secondary" onClick={() => setTab("history")}>
          Lịch sử sửa
        </Button>
      </div>
      <Card>
        {tab === "history" ? (
          <DataTable
            caption="Ai sửa, lúc nào, trước và sau"
            rows={history}
            columns={[
              { key: "actorId", label: "Người sửa" },
              {
                key: "createdAt",
                label: "Thời điểm",
                render: (h) => formatDate(h.createdAt),
              },
              {
                key: "before",
                label: "Trước",
                render: (h) => h.before?.meaning || "Mục mới",
              },
              {
                key: "after",
                label: "Sau",
                render: (h) =>
                  `${h.after?.meaning} · ${h.after?.mnemonic || ""}`,
              },
            ]}
          />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              action.run(
                () => gateway.saveDictionary({ itemId: entry.id, values }),
                "Đã lưu; trường sửa được bảo vệ khi nhập lại.",
              );
            }}
          >
            <FormField
              label="Nghĩa tiếng Việt"
              required
              value={values.meaning}
              onChange={(e) =>
                setValues({ ...values, meaning: e.target.value })
              }
            />
            {entry.kind === "kanji" && (
              <>
                <FormField
                  label="Âm Hán-Việt"
                  value={values.sino}
                  onChange={(e) =>
                    setValues({ ...values, sino: e.target.value })
                  }
                />
                <FormField
                  label="Mẹo nhớ"
                  as="textarea"
                  value={values.mnemonic}
                  onChange={(e) =>
                    setValues({ ...values, mnemonic: e.target.value })
                  }
                />
              </>
            )}
            <FormField
              label="Chủ đề cùng cấp"
              as="select"
              value={values.topicId}
              options={topics
                .filter((t) => t.level === entry.level)
                .map((t) => ({ value: t.id, label: t.name }))}
              onChange={(e) =>
                setValues({ ...values, topicId: e.target.value })
              }
            />
            {[
              ["text", "Câu ví dụ"],
              ["reading", "Furigana ví dụ"],
              ["meaning", "Nghĩa ví dụ"],
            ].map(([k, label]) => (
              <FormField
                key={k}
                label={label}
                value={values.example[k]}
                onChange={(e) =>
                  setValues({
                    ...values,
                    example: { ...values.example, [k]: e.target.value },
                  })
                }
              />
            ))}
            <InlineNotice error>{action.error}</InlineNotice>
            <InlineNotice>{action.message}</InlineNotice>
            <Button type="submit" isBusy={action.busy}>
              Lưu thay đổi
            </Button>
            {!entry.verified && (
              <Button
                variant="secondary"
                isBusy={action.busy}
                onClick={() =>
                  action.run(
                    () =>
                      gateway.saveDictionary({
                        itemId: entry.id,
                        values,
                        confirm: true,
                      }),
                    "Đã xác nhận nghĩa mẫu.",
                  )
                }
              >
                Lưu & xác nhận nghĩa
              </Button>
            )}
          </form>
        )}
      </Card>
    </>
  );
}
