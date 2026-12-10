import { Link } from "react-router-dom";
import {
  Card,
  StatusBadge,
  JapaneseText,
  AsyncPanel,
  ui,
} from "../../../shared/components/ui/Ui.jsx";
import styles from "./DictionaryBrowser.module.css";
export function DictionaryBrowser({
  items,
  progress = {},
  kana = false,
  showProgress = false,
}) {
  if (!items.length)
    return (
      <AsyncPanel
        status="empty"
        message="Không có mục phù hợp. Hãy đổi bộ lọc."
      />
    );
  return (
    <div className={kana ? styles.kana : styles.items}>
      {items.map((item, index) =>
        kana ? (
          <Link
            className={styles.tile}
            key={item.id}
            to={`/characters/${item.id}`}
            style={item.row !== items[index - 1]?.row ? { gridColumnStart: 1 } : undefined}
          >
            <span lang="ja" className={styles.letter}>
              {item.text}
            </span>
            <span className={styles.reading}>{item.reading}</span>
            {showProgress && item.group !== "combined" && (
              <small>Mức {progress[item.id]?.level || 0}</small>
            )}
          </Link>
        ) : (
          <Card key={item.id}>
            <StatusBadge>
              {item.level} · {item.kind === "kanji" ? "Kanji" : "Từ vựng"}
            </StatusBadge>
            <h2>
              <Link
                to={`/${item.kind === "word" ? "words" : "characters"}/${item.id}`}
              >
                <JapaneseText
                  text={item.text}
                  reading={item.kind === "word" ? item.reading : undefined}
                />
              </Link>
            </h2>
            <p>{item.meaning}</p>
            <p className={ui.muted}>
              {item.reading} {item.sino && `· ${item.sino}`}
            </p>
            {showProgress && (
              <small>Mức thuộc {progress[item.id]?.level || 0} / 5</small>
            )}
            {item.verified === false && (
              <StatusBadge tone="warning">Nghĩa chưa kiểm</StatusBadge>
            )}
          </Card>
        ),
      )}
    </div>
  );
}
