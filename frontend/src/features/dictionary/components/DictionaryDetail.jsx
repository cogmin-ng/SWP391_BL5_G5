import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Card,
  JapaneseText,
  StatusBadge,
  Button,
  ButtonLink,
  AudioPlayer,
  InlineNotice,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import { ReportDialog } from "../../reports/index.js";
export function DictionaryDetail({ entry, user }) {
  const [report, setReport] = useState(false);
  const [animation, setAnimation] = useState(false);
  const learner = ["Learner", "Teacher"].includes(user?.role);
  return (
    <>
      <div className={ui.overview}>
        <div className={ui.glyph}>
          <JapaneseText text={entry.text} />
        </div>
        <Card>
          <StatusBadge>{entry.level}</StatusBadge>
          <h2>{entry.meaning}</h2>
          <p>
            <JapaneseText text={entry.reading} />
          </p>
          {entry.kind === "kanji" && (
            <dl>
              <dt>Âm Hán-Việt</dt>
              <dd>
                {user?.settings?.sino === false
                  ? "Đang ẩn theo cài đặt"
                  : entry.sino}
              </dd>
              <dt>Âm on / âm kun</dt>
              <dd>
                {entry.on} / {entry.kun || "—"}
              </dd>
              <dt>Bộ thủ · số nét</dt>
              <dd>
                {entry.radical} · {entry.strokes} nét
              </dd>
            </dl>
          )}
          {entry.kind === "word" && <p>{entry.partOfSpeech}</p>}
          {learner && entry.group !== "combined" && (
            <p>Mức thuộc: {entry.mastery?.level || 0} / 5</p>
          )}
          {entry.verified === false && (
            <StatusBadge tone="warning">Nghĩa chưa kiểm</StatusBadge>
          )}
          <AudioPlayer src={entry.audio} />
          <div className={ui.row}>
            <ButtonLink
              to={`/writing/${entry.id}?returnTo=/${entry.kind === "word" ? "words" : "characters"}/${entry.id}`}
            >
              {learner ? "Luyện viết" : "Thử viết"}
            </ButtonLink>
            {learner && (
              <Button onClick={() => setReport(true)} variant="tertiary">
                Báo lỗi
              </Button>
            )}
          </div>
        </Card>
      </div>
      {entry.example && (
        <Card title="Một câu ví dụ">
          <p>
            <JapaneseText
              text={entry.example.text}
              reading={entry.example.reading}
              showFurigana={user?.settings?.furigana !== false}
            />
          </p>
          <p>{entry.example.meaning}</p>
          <small>{entry.source}</small>
        </Card>
      )}
      {entry.kind !== "word" && (
        <Card title="Cách viết">
          <Button variant="secondary" onClick={() => setAnimation(!animation)}>
            {animation ? "Dừng hoạt ảnh mẫu" : "Xem thứ tự nét mẫu"}
          </Button>
          {animation && (
            <InlineNotice>
              Minh họa thứ tự nét mô phỏng:{" "}
              {Array.from({ length: entry.strokes || 2 }, (_, i) => i + 1).join(
                " → ",
              )}
              . Dữ liệu KanjiVG chưa tích hợp.
            </InlineNotice>
          )}
        </Card>
      )}
      {learner && entry.kind === "kanji" && (
        <Card title="Mẹo nhớ">
          <p>{entry.mnemonic || "Chưa có mẹo nhớ cho chữ này."}</p>
        </Card>
      )}
      <Card title="Khám phá thêm">
        <div className={ui.row}>
          {entry.related?.map((i) => (
            <Link
              key={i.id}
              to={`/${i.kind === "word" ? "words" : "characters"}/${i.id}`}
            >
              {i.text} · {i.meaning}
            </Link>
          ))}
        </div>
        {learner && (
          <ButtonLink
            to={`/quiz?kind=${entry.kind === "word" ? "word" : entry.kind === "kana" ? "kana" : "kanji"}`}
            variant="secondary"
          >
            Quiz nhận diện
          </ButtonLink>
        )}
      </Card>
      {report && (
        <ReportDialog
          targetType={entry.kind}
          targetId={entry.id}
          onClose={() => setReport(false)}
        />
      )}
    </>
  );
}
