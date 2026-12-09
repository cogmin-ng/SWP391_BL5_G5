import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./Ui.module.css";
import { ListPagination, ListSearch } from "./ListControls.jsx";
import { useListPage } from "../../hooks/useListPage.js";
export { styles as ui };
export function Button({
  children,
  variant = "primary",
  isBusy,
  disabled,
  type = "button",
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      className={`${styles.button} ${styles[variant] || ""} ${className}`}
      disabled={disabled || isBusy}
      aria-busy={isBusy || undefined}
      {...props}
    >
      {children}
      {isBusy ? "…" : ""}
    </button>
  );
}
export function ButtonLink({ children, to, variant = "primary", className = "", ...props }) {
  return (
    <Link
      className={`${styles.button} ${styles[variant] || ""} ${className}`}
      to={to}
      {...props}
    >
      {children}
    </Link>
  );
}
export function Card({ children, title, className = "", ...props }) {
  return (
    <section className={`${styles.card} ${className}`} {...props}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
export function PageHeader({
  title,
  description,
  eyebrow,
  children,
}) {
  return (
    <header className={styles.header}>
      <div>
        {eyebrow && <div className={styles.eyebrow}>{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className={styles.row}>{children}</div>}
    </header>
  );
}
export function StatusBadge({ children, tone = "" }) {
  return (
    <span className={`${styles.badge} ${styles[tone] || ""}`}>{children}</span>
  );
}
export function InlineNotice({ children, error = false }) {
  return children ? (
    <div
      className={`${styles.notice} ${error ? styles.noticeError : ""}`}
      role={error ? "alert" : "status"}
    >
      {children}
    </div>
  ) : null;
}
export function AsyncPanel({ status, message, onRetry }) {
  if (status === "ready") return null;
  const titles = {
    loading: "Đang tải…",
    empty: "Chưa có nội dung",
    error: "Không thể tải dữ liệu",
    forbidden: "Bạn không có quyền truy cập",
    unavailable: "Nội dung không còn khả dụng",
    conflict: "Dữ liệu đã thay đổi",
  };
  return (
    <div
      className={styles.empty}
      role={status === "error" || status === "conflict" ? "alert" : "status"}
    >
      <h2>{titles[status] || message}</h2>
      {message && message !== titles[status] && <p>{message}</p>}
      {onRetry && ["error", "conflict"].includes(status) && (
        <Button variant="secondary" onClick={onRetry}>
          Thử lại
        </Button>
      )}
    </div>
  );
}
export function ProgressIndicator({ value, total, label, valueLabel }) {
  return (
    <div>
      <div className={styles.progressLabel}>
        <span>{label}</span>
        <span>{valueLabel || (total ? `${value} / ${total}` : "Chưa có dữ liệu")}</span>
      </div>
      {total > 0 && (
        <progress
          className={styles.progress}
          value={value}
          max={total}
          aria-label={label}
          aria-valuetext={valueLabel}
        />
      )}
    </div>
  );
}
export function DataTable({
  columns,
  rows,
  caption,
  emptyMessage = "Không có kết quả phù hợp.",
  filters,
  browse = true,
  searchLabel,
}) {
  const list = useListPage(rows, (row) => columns
    .map(({ key, searchValue }) => searchValue ? searchValue(row) : row[key])
    .filter((value) => typeof value === "string" || typeof value === "number")
    .join(" "));
  const visibleRows = browse ? list.items : rows;
  const tableId = useId();
  return (
    <div className={styles.tablePanel}>
      <div className={styles.tableToolbar}>
        <h2 id={tableId}>{caption}</h2>
        {browse && <ListSearch {...list} label={searchLabel || `Tìm trong ${caption.toLowerCase()}`} />}
      </div>
      {filters && <div className={styles.tableFilters}>{filters}</div>}
      {visibleRows.length ? (
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-labelledby={tableId}>
          <table className={styles.table}>
            <caption className={styles.visuallyHidden}>{caption}</caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key} scope="col">{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.id}>
                  {columns.map((column) => (
                    <td key={column.key} className={column.key === "action" ? styles.actionCell : undefined}>
                      {column.render ? column.render(row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <AsyncPanel status="empty" message={emptyMessage} />}
      {browse && <ListPagination {...list} />}
    </div>
  );
}
export function BrowseGrid({ rows, searchableText, label, emptyMessage, children }) {
  const list = useListPage(rows, searchableText);
  return (
    <div className={styles.stack}>
      <ListSearch {...list} label={label} />
      {list.items.length ? (
        <div className={styles.grid}>{list.items.map(children)}</div>
      ) : (
        <AsyncPanel status="empty" message={emptyMessage} />
      )}
      <ListPagination {...list} />
    </div>
  );
}
export function JapaneseText({
  text,
  reading,
  showFurigana = true,
  glyph = false,
}) {
  return (
    <span lang="ja" className={glyph ? styles.big : styles.jp}>
      {reading && showFurigana ? (
        <ruby>
          {text}
          <rt>{reading}</rt>
        </ruby>
      ) : (
        text
      )}
    </span>
  );
}
export function AudioPlayer({ src, label = "Nghe phát âm" }) {
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  return (
    <div>
      <small>{label}</small>
      {src && !failed ? (
        <audio
          key={retry}
          src={src}
          controls
          preload="none"
          aria-label={label}
          onError={() => setFailed(true)}
        />
      ) : (
        <div>
          <span className={styles.muted}>Audio chưa khả dụng. </span>
          <Button
            variant="tertiary"
            onClick={() => {
              setFailed(false);
              setRetry(retry + 1);
            }}
          >
            Thử tải audio lại
          </Button>
        </div>
      )}
    </div>
  );
}
/** Native modal owns focus; mandatory gates cancel neither on Escape nor backdrop. */
export function DialogFrame({
  title,
  children,
  onClose,
  mandatory = false,
  drawer = false,
}) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => {
      dialog.close();
      previous?.focus?.();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`${styles.dialog} ${drawer ? styles.drawer : ""}`}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        if (!mandatory) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !mandatory) {
          const r = e.target.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className={styles.dialogTop}>
        <h2 id={id}>{title}</h2>
        {!mandatory && (
          <Button
            variant="tertiary"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
          >
            Đóng
          </Button>
        )}
      </div>
      {children}
    </dialog>
  );
}
export function DrawerPanel(props) {
  return <DialogFrame {...props} drawer />;
}
