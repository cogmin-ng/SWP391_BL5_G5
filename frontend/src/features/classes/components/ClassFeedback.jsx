export function ClassFeedback({ error, notice, loading = false }) {
  return <>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {loading && <p role="status">Đang tải…</p>}
  </>
}
