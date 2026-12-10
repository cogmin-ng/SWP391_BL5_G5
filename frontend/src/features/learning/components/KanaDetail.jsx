import styles from '../KanaWorkspace.module.css'
import { useState } from 'react'
import { groupLabels, scriptLabels } from '../model/kanaLabels.js'
import { boardSize, usePen } from '../model/usePen.js'

function WritingPractice({ kana }) {
  const [imageFailed, setImageFailed] = useState(false)
  const pen = usePen()

  return (
    <>
      <div className={styles['detail-kana']}>
        {kana.strokeUrl && !imageFailed ? (
          <img
            src={kana.strokeUrl}
            alt={`Mẫu và thứ tự nét chữ ${kana.glyph}`}
            width="96"
            height="96"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className={styles['large-glyph']} lang="ja">{kana.glyph}</span>
        )}
        <div>
          <p className={styles['romaji']}>{kana.romaji}</p>
          <p className={styles['kana-meta']}>{scriptLabels[kana.script]} <span aria-hidden="true">·</span> {groupLabels[kana.group]}</p>
          {kana.masteryLevel != null && <p className={styles['kana-meta']}>Mức thuộc {kana.masteryLevel}/5</p>}
          {(!kana.strokeUrl || imageFailed) && <p className={styles['model-note']}>Chưa có mẫu thứ tự nét.</p>}
        </div>
      </div>
      {kana.audioUrl && <audio className={styles['kana-audio']} controls preload="none" src={kana.audioUrl}
        aria-label={'Nghe chữ ' + kana.glyph} />}
      {kana.masteryLevel != null && kana.itemId && kana.strokeUrl &&
        <p><a href={'#writing?' + new URLSearchParams({ itemId: kana.itemId, kind: 'KANA' })}>Mở lượt luyện có chấm nét</a></p>}
      <div className={styles['practice-heading']}>
        <h3>Tập viết</h3>
        <button type="button" className={styles['clear-button']} disabled={!pen.hasInk} onClick={pen.clear}>
          Xóa nét
        </button>
      </div>
      <div className={styles['practice-board']}>
        <span className={styles['practice-guide']} lang="ja" aria-hidden="true">{kana.glyph}</span>
        <canvas
          aria-label={`Vùng tập viết chữ ${kana.glyph} bằng chuột hoặc cảm ứng`}
          width={boardSize}
          height={boardSize}
          ref={pen.canvasRef}
          onPointerDown={pen.onPointerDown}
          onPointerMove={pen.onPointerMove}
          onPointerUp={pen.stopStroke}
          onPointerCancel={pen.stopStroke}
          onLostPointerCapture={pen.stopStroke}
        >
          Trình duyệt cần hỗ trợ canvas để tập viết.
        </canvas>
      </div>
      <p className={styles['practice-note']}>Dùng chuột hoặc ngón tay. Nét viết không được lưu.</p>
    </>
  )
}

export function KanaDetail({ glyph, item, loading, error, onRetry }) {
  return (
    <aside className={[styles['panel'], styles['detail-panel']].join(' ')} id="chi-tiet" tabIndex={-1} aria-labelledby="detail-title">
      <div className={styles['detail-heading']}>
        <h2 id="detail-title">Chi tiết chữ</h2>
        <a className={styles['back-to-chart']} href="#bang-chu">Về bảng chữ</a>
      </div>
      {error && (
        <div className={styles['detail-empty']}>
          <p role="alert">{error}</p>
          <button type="button" className={styles['plain-button']} onClick={onRetry}>Thử lại</button>
        </div>
      )}
      {loading && <p className={styles['detail-empty']} role="status">Đang tải chữ đã chọn…</p>}
      {!glyph && <p className={styles['detail-empty']}>Chọn một chữ trong bảng để xem mẫu và thử viết.</p>}
      {item && <WritingPractice key={item.glyph} kana={item} />}
    </aside>
  )
}
