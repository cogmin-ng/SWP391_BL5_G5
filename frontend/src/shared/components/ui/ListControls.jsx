import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import styles from "./Ui.module.css";

export function ListSearch({ query, onSearch, label }) {
  return (
    <div className={styles.listSearch}>
      <Search size={17} aria-hidden="true" />
      <input type="search" aria-label={label} placeholder="Tìm trong danh sách"
        value={query} onChange={(event) => onSearch(event.target.value)} />
    </div>
  );
}

export function ListPagination({ page, pages, setPage, total, start, items }) {
  return (
    <div className={styles.pagination}>
      <span role="status">{total ? `${start + 1}–${start + items.length} / ${total} kết quả` : "0 kết quả"}</span>
      {pages > 1 && (
        <nav aria-label="Phân trang">
          <button type="button" aria-label="Trang trước" disabled={page === 1}
            onClick={() => setPage(page - 1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <span>Trang {page} / {pages}</span>
          <button type="button" aria-label="Trang sau" disabled={page === pages}
            onClick={() => setPage(page + 1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
