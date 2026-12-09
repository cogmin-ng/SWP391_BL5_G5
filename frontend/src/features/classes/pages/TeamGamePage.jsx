import { useState } from "react";
import {
  PageHeader,
  Card,
  Button,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { FormField } from "../../../shared/components/forms/FormField.jsx";
export function TeamGamePage() {
  const [teams, setTeams] = useState(2);
  const [kind, setKind] = useState("kana");
  const [started, setStarted] = useState(false);
  return (
    <>
      <PageHeader
        title="Cùng nhau nhận diện"
        description="Phiên trình chiếu cho 2–5 đội. Không lưu tên hoặc tiến độ cá nhân."
      />
      <Card>
        {!started ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (Number.isInteger(Number(teams)) && teams >= 2 && teams <= 5)
                setStarted(true);
            }}
          >
            <FormField
              label="Nội dung"
              as="select"
              value={kind}
              options={["kana", "kanji"]}
              onChange={(e) => setKind(e.target.value)}
            />
            <FormField
              label="Số đội"
              type="number"
              min="2"
              max="5"
              step="1"
              required
              value={teams}
              onChange={(e) => setTeams(e.target.value)}
            />
            <Button type="submit">Mở trình chiếu mẫu</Button>
          </form>
        ) : (
          <>
            <div className={ui.row}>
              {Array.from({ length: Number(teams) }, (_, i) => (
                <Card key={i} title={`Đội ${i + 1}`}>
                  <p>Chưa áp dụng tính điểm</p>
                </Card>
              ))}
            </div>
            <p className={ui.glyph} lang="ja">
              {kind === "kana" ? "あ" : "山"}
            </p>
            <InlineNotice>
              Cách đội trả lời, chuyển lượt và tính điểm đang chờ quyết định
              OPEN-10. Chưa mô phỏng kết quả thắng/thua.
            </InlineNotice>
            <Button variant="secondary" onClick={() => setStarted(false)}>
              Kết thúc trình chiếu
            </Button>
          </>
        )}
      </Card>
    </>
  );
}
