import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useResource } from "../../../shared/hooks/useResource.js";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import {
  PageHeader,
  Card,
  Button,
  AsyncPanel,
  DataTable,
  DrawerPanel,
  StatusBadge,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import {
  FormField,
  Checkbox,
} from "../../../shared/components/forms/FormField.jsx";
import { ActionConfirmationDialog } from "../../review-actions/index.js";
export function ModerationPage() {
  const r = useResource("moderationData");
  const { gateway } = useGateway();
  const [params] = useSearchParams();
  const [kind, setKind] = useState("exam");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(params.get("target"));
  const [checks, setChecks] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const d = r.data;
  const collection = d
    ? kind === "exam"
      ? d.exams
      : kind === "grammar"
        ? d.grammar
        : kind === "group"
          ? d.groups
          : d.questions
    : [];
  const items = [...collection]
    .filter((x) =>
      filter === "all" || filter === "ai"
        ? filter === "all" || x.source === "AI hỗ trợ"
        : !x.reviewed && x.status === "PUBLISHED",
    )
    .sort(
      (a, b) =>
        (b.source === "AI hỗ trợ") - (a.source === "AI hỗ trợ") ||
        String(a.publishedAt).localeCompare(String(b.publishedAt)),
    );
  const target = collection.find((x) => x.id === selected);
  function request(action) {
    setConfirm({ kind, contentId: target.id, action });
  }
  const checklist = [
    "Cách đọc chính xác",
    "Một đáp án đúng duy nhất",
    "Từ vựng và ngữ pháp đúng cấp",
    "Câu tự nhiên",
    "Không chép đề thật",
  ];
  return (
    <>
      <PageHeader
        title="Chăm lại nội dung đã đăng"
        description="Hậu kiểm sau xuất bản. AI hỗ trợ được ưu tiên, rồi theo thời gian đăng."
      />
      <div className={ui.filters}>
        <FormField
          label="Loại nội dung"
          as="select"
          value={kind}
          options={[
            { value: "exam", label: "Đề thi" },
            { value: "grammar", label: "Phiên bản ngữ pháp" },
            { value: "question", label: "Câu hỏi" },
            { value: "group", label: "Nhóm câu hỏi" },
          ]}
          onChange={(e) => {
            setKind(e.target.value);
            setSelected(null);
            setChecks([]);
          }}
        />
        <FormField
          label="Hàng chờ"
          as="select"
          value={filter}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "unreviewed", label: "Chưa hậu kiểm" },
            { value: "ai", label: "AI hỗ trợ" },
          ]}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      <Card>
        {d ? (
          <DataTable
            caption="Hậu kiểm và trạng thái nội dung"
            rows={items}
            columns={[
              {
                key: "title",
                label: "Nội dung",
                render: (x) => x.title || x.prompt || x.structure,
              },
              { key: "source", label: "Nguồn" },
              {
                key: "status",
                label: "Trạng thái",
                render: (x) => (
                  <StatusBadge>
                    {["question", "group"].includes(kind)
                      ? x.removed
                        ? "Cờ bị gỡ"
                        : "Không bị gỡ"
                      : `${x.status} · ${x.reviewed ? "Đã kiểm" : "Chưa hậu kiểm"}`}
                  </StatusBadge>
                ),
              },
              {
                key: "action",
                label: "Mở",
                render: (x) => (
                  <Button
                    variant="tertiary"
                    onClick={() => {
                      setSelected(x.id);
                      setChecks([]);
                    }}
                  >
                    Xem & hậu kiểm
                  </Button>
                ),
              },
            ]}
          />
        ) : (
          <AsyncPanel {...r} message={r.error} onRetry={r.reload} />
        )}
      </Card>
      {target && (
        <DrawerPanel
          title={target.title || target.structure || "Chi tiết câu hỏi"}
          onClose={() => setSelected(null)}
        >
          <p lang="ja">{target.prompt || target.structure || target.passage}</p>
          <p>{target.explanation}</p>
          {target.options?.map((o, i) => (
            <p key={i}>
              {i + 1}. {o}
              {i === target.correct ? " — Đáp án đúng" : ""}
            </p>
          ))}
          {target.sections &&
            target.sections.map((s, i) => (
              <p key={s.name}>
                Phần {i + 1} · {s.questionIds.length} câu · {s.minutes} phút
              </p>
            ))}
          {(target.sections || kind === "group") &&
            d.questions
              .filter((q) =>
                kind === "group"
                  ? target.questionIds.includes(q.id)
                  : target.sections.some((section) => section.questionIds.includes(q.id)),
              )
              .map((q) => (
                <details key={q.id}>
                  <summary lang="ja">{q.prompt}</summary>
                  <p>{q.options[q.correct]} · {q.explanation}</p>
                  <p>Nguồn: {q.source}{q.removed ? " · Bị gỡ" : ""}</p>
                </details>
              ))}
          {target.exercises &&
            target.exercises.map((q) => (
              <details key={q.id}>
                <summary>{q.prompt}</summary>
                <p>
                  {q.options[q.correct]} · {q.explanation}
                </p>
              </details>
            ))}
          {target.reason && (
            <InlineNotice>Lý do gỡ: {target.reason}</InlineNotice>
          )}
          {["question", "group"].includes(kind) ? (
            <>
              <h3>Đề đang chứa nội dung</h3>
              {d.exams
                .filter((e) =>
                  e.sections.some((section) =>
                    section.questionIds.some((id) =>
                      kind === "question"
                        ? id === target.id
                        : target.questionIds.includes(id),
                    ),
                  ),
                )
                .map((e) => (
                  <p key={e.id}>
                    {e.title} · {e.status}{" "}
                    <Button
                      variant="tertiary"
                      onClick={() => {
                        setKind("exam");
                        setSelected(e.id);
                      }}
                    >
                      Xem đề để quyết định
                    </Button>
                  </p>
                ))}
              <Button
                onClick={() => request(target.removed ? "unflag" : "flag")}
              >
                {target.removed ? "Bỏ cờ bị gỡ" : "Gỡ câu / nhóm"}
              </Button>
              <p>Đặt cờ không tự gỡ mọi đề liên quan.</p>
            </>
          ) : (
            <>
              {checklist.map((label) => (
                <Checkbox
                  key={label}
                  label={label}
                  checked={checks.includes(label)}
                  onChange={(e) =>
                    setChecks(
                      e.target.checked
                        ? [...checks, label]
                        : checks.filter((x) => x !== label),
                    )
                  }
                />
              ))}
              <div className={ui.row}>
                {target.status === "PUBLISHED" && (
                  <>
                    <Button
                      disabled={checks.length !== checklist.length}
                      onClick={() => request("review")}
                    >
                      Đánh dấu đã kiểm
                    </Button>
                    <Button variant="danger" onClick={() => request("hide")}>
                      Gỡ nội dung
                    </Button>
                  </>
                )}
                {target.status === "HIDDEN" && (
                  <Button
                    variant="secondary"
                    onClick={() => request("restore")}
                  >
                    Khôi phục nếu gỡ nhầm
                  </Button>
                )}
              </div>
            </>
          )}
        </DrawerPanel>
      )}
      {confirm && (
        <ActionConfirmationDialog
          title="Xác nhận hậu kiểm"
          description="Kiểm lại vòng đời và quyền Admin, ghi nhật ký và thông báo. Đề trong bài giao OPEN bị gỡ không tự đóng bài."
          reasonRequired={["hide", "flag", "restore"].includes(confirm.action)}
          onConfirm={(reason) => gateway.moderate({ ...confirm, reason })}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}
