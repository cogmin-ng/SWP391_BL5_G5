import styles from '../KanaWorkspace.module.css'
import { invalidFilterPath, kanaDetailPath } from '../api/kanaApi.js'
import { useApiExplorer } from '../model/useApiExplorer.js'

export function ApiExplorer({ api, listPath, glyph }) {
  const { result, run } = useApiExplorer(api)

  const statusClass = result?.kind === 'response' && result.status >= 400
    ? [styles['api-status'], styles['is-error']].join(' ')
    : styles['api-status']

  return (
    <section id="api" className={[styles['panel'], styles['api-panel']].join(' ')} aria-labelledby="api-title">
      <div className={styles['api-description']}>
        <h2 id="api-title">Thử API bảng chữ</h2>
        <p>Bản demo dùng dữ liệu seed. Chọn một yêu cầu GET để xem mã HTTP và JSON từ Spring.</p>
        <div className={styles['api-actions']}>
          <button type="button" onClick={() => void run(listPath)}>Danh sách hiện tại</button>
          <button type="button" disabled={!glyph} onClick={() => glyph && void run(kanaDetailPath(glyph))}>
            Chi tiết chữ đã chọn
          </button>
          <button type="button" onClick={() => void run(invalidFilterPath())}>Bộ lọc sai · 400</button>
          <button type="button" onClick={() => void run(kanaDetailPath('漢'))}>Không tìm thấy · 404</button>
        </div>
        <a className={styles['api-contract-link']} href="/swagger-ui/index.html" target="_blank" rel="noreferrer">Mở Swagger UI</a>
      </div>
      <div className={styles['api-output']}>
        <div className={styles['api-output-header']}>
          <code title={result?.path}>{result ? `GET ${result.path}` : 'GET /api/v1/kana'}</code>
          <span className={statusClass} role="status">
            {result?.kind === 'response' && `HTTP ${result.status}`}
            {result?.kind === 'pending' && 'Đang tải…'}
            {result?.kind === 'error' && 'Lỗi kết nối'}
          </span>
        </div>
        {result?.kind === 'response' ? (
          <pre tabIndex={0} aria-label="Nội dung phản hồi JSON">{result.body === null ? 'Phản hồi không có nội dung JSON.' : JSON.stringify(result.body, null, 2)}</pre>
        ) : (
          <p className={styles['api-output-hint']}>
            {result?.kind === 'error' ? 'Không kết nối được tới API.' : result?.kind === 'pending' ? 'Đang chờ phản hồi…' : 'Phản hồi JSON sẽ hiển thị tại đây.'}
          </p>
        )}
      </div>
    </section>
  )
}
