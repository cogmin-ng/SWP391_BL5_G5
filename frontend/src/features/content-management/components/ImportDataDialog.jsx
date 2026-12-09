import { useState } from "react";
import {
  DialogFrame,
  Button,
  InlineNotice,
  DataTable,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
import { useGateway } from "../../../shared/hooks/GatewayContext.js";
import { useAction } from "../../../shared/hooks/useAction.js";
export function ImportDataDialog({ onClose }) {
  const { gateway } = useGateway();
  const [file, setFile] = useState(null);
  const [kind, setKind] = useState("kanji");
  const [report, setReport] = useState(null);
  const action = useAction();
  return (
    <DialogFrame title="Nhập dữ liệu & báo cáo" onClose={onClose}>
      <p>
        CSV/JSON: text, meaning, reading, level, topicId. Dòng lỗi được bỏ qua;
        không xóa tiến độ hoặc ghi đè trường đã bảo vệ.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (file)
            action.run(
              async () =>
                gateway.importData({
                  text: await file.text(),
                  format: file.name.toLowerCase().endsWith(".json")
                    ? "json"
                    : "csv",
                  kind,
                }),
              setReport,
            );
        }}
      >
        <FormField
          label="Loại dữ liệu"
          as="select"
          options={["kanji", "word"]}
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        />
        <FormField
          label="Tệp CSV hoặc JSON"
          type="file"
          accept=".csv,.json"
          required
          onChange={(e) => {
            setFile(e.target.files[0]);
            setReport(null);
          }}
        />
        <InlineNotice error>{action.error}</InlineNotice>
        <Button
          type="submit"
          isBusy={action.busy}
          disabled={!file || Boolean(report)}
        >
          Thực hiện nhập
        </Button>
      </form>
      {report && (
        <>
          <InlineNotice>
            Tạo mới {report.created} · Cập nhật {report.updated} · Bỏ qua{" "}
            {report.skipped}
          </InlineNotice>
          <DataTable
            caption="Các dòng cần sửa"
            rows={report.errors}
            columns={[
              { key: "row", label: "Dòng" },
              { key: "message", label: "Lý do" },
            ]}
          />
        </>
      )}
    </DialogFrame>
  );
}
