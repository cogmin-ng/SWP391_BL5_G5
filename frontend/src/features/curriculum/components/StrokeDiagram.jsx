import { useEffect, useRef, useState } from 'react'
import styles from '../Curriculum.module.css'

const vendorDiagram = /^\/kana-strokes\/[a-f0-9]{5}\.svg$/i
const vendorStroke = /^kvg:[a-f0-9]{5}-s(\d+)$/i
const reducedMotion = '(prefers-reduced-motion: reduce)'
const strokeTime = 410

export function StrokeDiagram({ url, glyph }) {
  const [state, setState] = useState('loading')
  const [reduced, setReduced] = useState(() => window.matchMedia(reducedMotion).matches)
  const strokes = useRef([])
  const running = useRef([])
  const supported = vendorDiagram.test(url)

  useEffect(() => {
    const preference = window.matchMedia(reducedMotion)
    function update() {
      setReduced(preference.matches)
      if (preference.matches) running.current.forEach((animation) => animation.cancel())
    }
    preference.addEventListener('change', update)
    return () => {
      preference.removeEventListener('change', update)
      running.current.forEach((animation) => animation.cancel())
    }
  }, [])

  function prepare(event) {
    try {
      const picture = event.currentTarget.contentDocument
      const paths = Array.from(picture?.querySelectorAll('path[id]') ?? [])
      strokes.current = paths.filter((element) => vendorStroke.test(element.id)).sort((left, right) =>
        Number(left.id.match(vendorStroke)[1]) - Number(right.id.match(vendorStroke)[1]),
      )
      setState(strokes.current.length ? 'ready' : 'static')
    } catch {
      setState('static')
    }
  }

  function play() {
    if (reduced) return
    running.current.forEach((animation) => animation.cancel())
    running.current = strokes.current.map((element, index) => {
      const length = Math.ceil(element.getTotalLength())
      return element.animate(
        [
          { strokeDasharray: `${length} ${length}`, strokeDashoffset: length, opacity: 0 },
          { strokeDasharray: `${length} ${length}`, strokeDashoffset: length, opacity: 1, offset: 0.025 },
          { strokeDasharray: `${length} ${length}`, strokeDashoffset: 0, opacity: 1 },
        ],
        { duration: strokeTime, delay: strokeTime * index, fill: 'both', easing: 'ease-in-out' },
      )
    })
  }

  if (!supported || state === 'static') {
    return <img className={styles.media} width={112} height={112} src={url} alt={`Thứ tự nét chữ ${glyph}`} />
  }

  return (
    <div className={styles.form}>
      <div role="img" aria-label={`Thứ tự nét chữ ${glyph}`}>
        <object className={styles.strokeDiagram} type="image/svg+xml" data={url} width="112" height="112"
          aria-hidden="true" tabIndex={-1} onLoad={prepare} onError={() => setState('static')}>
          <span lang="ja">{glyph}</span>
        </object>
      </div>
      {reduced ? <small className={styles.muted}>Hiển thị mẫu tĩnh theo cài đặt giảm chuyển động.</small>
        : <button type="button" disabled={state !== 'ready'} onClick={play}>Phát thứ tự nét</button>}
    </div>
  )
}
