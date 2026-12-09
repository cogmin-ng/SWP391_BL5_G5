import { useState } from "react";

function normalize(text) {
  return text.toLocaleLowerCase("vi").normalize("NFD")
    .replace(/\p{Diacritic}/gu, "").replaceAll("đ", "d");
}

export function useListPage(rows, searchableText, pageSize = 8) {
  const [query, setQuery] = useState("");
  const [requestedPage, setPage] = useState(1);
  const term = normalize(query.trim());
  const matches = term ? rows.filter((row) => normalize(searchableText(row)).includes(term)) : rows;
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(requestedPage, pages);
  const start = (page - 1) * pageSize;
  return {
    query,
    onSearch(value) {
      setQuery(value);
      setPage(1);
    },
    page,
    pages,
    setPage,
    total: matches.length,
    start,
    items: matches.slice(start, start + pageSize),
  };
}
