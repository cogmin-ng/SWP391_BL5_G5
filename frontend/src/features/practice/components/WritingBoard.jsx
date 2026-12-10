import { useEffect, useRef, useState } from 'react'
import styles from '../pages/Practice.module.css'

const boardSize = 109
const bound = (number) => Math.max(0, Math.min(1, number))
const asPoints = (points) => points.map(([x, y]) => x * boardSize + ',' + y * boardSize).join(' ')

export function WritingBoard({ api, initial, onRestart, plainGrid }) {
  const [view, setView] = useState(initial)
  const [drawing, setDrawing] = useState([])
  const [accepted, setAccepted] = useState([])
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [retry, setRetry] = useState(null)
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((Date.parse(initial.expiresAt) - Date.now()) / 1000)))
  const active = useRef(null)

  useEffect(() => {
    if (view.mode !== 'CHALLENGE' || view.finished) return
    const tick = () => setSeconds(Math.max(0, Math.ceil((Date.parse(view.expiresAt) - Date.now()) / 1000)))
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [view.expiresAt, view.finished, view.mode])

  const isTimed = view.mode === 'CHALLENGE'
  const isClosed = view.finished || (isTimed && seconds === 0)

  useEffect(() => {
    if (!isTimed || seconds !== 0 || view.finished || busy) return
    const controller = new AbortController()
    let timer
    let attempts = 0
    async function expire() {
      try {
        const response = await api.expire(view.sessionId, controller.signal)
        if (controller.signal.aborted) return
        if (response.ok) setView(response.body)
        else if (response.status === 409 && attempts++ < 3) timer = setTimeout(expire, 1500)
        else setError(response.body?.message ?? 'Chưa lưu được lượt hết giờ.')
      } catch {
        if (!controller.signal.aborted) setError('Mất kết nối khi lưu lượt hết giờ.')
      }
    }
    timer = setTimeout(expire, 500)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [api, busy, isTimed, seconds, view.finished, view.sessionId])

  function point(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    return [bound((event.clientX - rect.left) / rect.width), bound((event.clientY - rect.top) / rect.height)]
  }

  function start(event) {
    if (isClosed || busy || retry || active.current || event.button !== 0) return
    const next = [point(event)]
    active.current = { id: event.pointerId, points: next }
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrawing(next)
  }

  function draw(event) {
    if (active.current?.id !== event.pointerId) return
    const points = active.current.points
    if (points.length < 511) points.push(point(event))
    setDrawing([...points])
  }

  function finish(event) {
    const stroke = active.current
    if (!stroke || stroke.id !== event.pointerId) return
    active.current = null
    setDrawing([])
    if (stroke.points.length < 2) return
    const input = { requestId: crypto.randomUUID(), points: [...stroke.points, point(event)] }
    void submit(input)
  }

  function cancel(event) {
    if (active.current?.id !== event.pointerId) return
    active.current = null
    setDrawing([])
  }

  async function submit(input) {
    setBusy(true)
    setError('')
    try {
      const response = await api.stroke(view.sessionId, input)
      if (!response.ok) {
        setRetry(null)
        setError(response.body?.message ?? 'Không chấm được nét viết.')
        return
      }
      const next = response.body
      if (next.glyphIndex !== view.glyphIndex) setAccepted([])
      else if (next.accepted) setAccepted((existing) => [...existing, input.points])
      setView(next)
      setRetry(null)
      setFeedback(next.expired ? 'Đã hết thời gian.' : next.accepted ? 'Nét đúng.' : 'Nét chưa đúng, hãy thử lại.')
    } catch {
      setRetry(input)
      setError('Mất kết nối khi chấm. Bạn có thể gửi lại nét này.')
    } finally {
      setBusy(false)
    }
  }

  async function hint() {
    setBusy(true)
    setError('')
    try {
      const response = await api.hint(view.sessionId)
      if (response.ok) setView(response.body)
      else setError(response.body?.message ?? 'Không tải được gợi ý.')
    } catch {
      setError('Không kết nối được để tải gợi ý.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={styles.panel} aria-label="Vùng luyện viết">
      <div className={styles.boardHeader}>
        <div>
          <h2>Tập viết {view.glyph && <span lang="ja">{view.glyph}</span>}</h2>
          <p>Chữ {view.glyphIndex + 1}/{view.glyphCount} · Nét {Math.min(view.strokeIndex + 1, view.strokeCount)}/{view.strokeCount} · {view.errorCount} lỗi</p>
        </div>
        {isTimed && <strong aria-label={'Còn ' + seconds + ' giây'}>{seconds}s</strong>}
      </div>
      {view.audioUrl && <audio controls preload="none" aria-label="Nghe phát âm" src={view.audioUrl} />}
      <svg className={styles.board} viewBox="0 0 109 109" role="img" aria-label="Viết theo nét bằng chuột, cảm ứng hoặc bút"
        onPointerDown={start} onPointerMove={draw} onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={cancel}>
        {!plainGrid && <path className={styles.cross} d="M 54.5 0 V 109 M 0 54.5 H 109" />}
        {view.guide.map((path, index) => <path key={path} d={path} className={index === view.strokeIndex ? styles.activeGuide : styles.guide} />)}
        {accepted.map((stroke) => <polyline key={asPoints(stroke)} points={asPoints(stroke)} className={styles.ink} />)}
        <polyline points={asPoints(drawing)} className={styles.ink} />
      </svg>
      <div className={styles.controls}>
        {!isClosed && view.mode !== 'TRACE' && <button type="button" disabled={busy || Boolean(retry)} onClick={hint}>Xem gợi ý</button>}
        {retry && <button type="button" disabled={busy} onClick={() => submit(retry)}>Gửi lại nét</button>}
        <button type="button" disabled={busy} onClick={onRestart}>Chọn lượt khác</button>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <p role="status">{isTimed && seconds === 0 && !view.finished ? 'Đã hết thời gian.' : feedback}</p>
      {view.progress && <p>
        {view.progress.passed === null ? 'Đã ghi lượt tô' : view.progress.passed ? 'Lượt viết đạt' : 'Lượt viết chưa đạt'}.
        {' '}Mức thuộc {view.progress.masteryLevel} · +{view.progress.xpAwarded} XP.
      </p>}
    </section>
  )
}
