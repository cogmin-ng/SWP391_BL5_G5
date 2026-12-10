import styles from '../Curriculum.module.css'
import { mediaPath } from '../model/useCurriculum.js'

export function Loading({ state, empty }) {
  if (state.error) {
    return <p role="alert" className={styles.error}>{state.error} <button type="button" onClick={state.reload}>Thử lại</button></p>
  }
  if (state.busy) return <p role="status">Đang tải…</p>
  if (empty && state.data?.length === 0) return <p className={styles.empty}>{empty}</p>
  return null
}

export function Feedback({ command }) {
  if (command.error) return <p role="alert" className={styles.error}>{command.error}</p>
  if (command.message) return <p role="status" className={styles.success}>{command.message}</p>
  return null
}

export function Field({ label, children }) {
  return <label className={styles.field}><span>{label}</span>{children}</label>
}

export function LevelField({ all = false, ...props }) {
  return (
    <Field label="Cấp JLPT">
      <select {...props}>
        {all && <option value="">Tất cả</option>}
        <option value="N5">N5</option>
        <option value="N4">N4</option>
      </select>
    </Field>
  )
}

export function Japanese({ text }) {
  if (typeof text !== 'string') return null
  return (
    <span lang="ja">
      {text.split(/(\{[^{}|]+\|[^{}|]+\})/).map((part, i) => {
        const match = part.match(/^\{([^{}|]+)\|([^{}|]+)\}$/)
        return match ? <ruby key={i}>{match[1]}<rt>{match[2]}</rt></ruby> : part
      })}
    </span>
  )
}

export function AudioClip({ mediaKey }) {
  const url = mediaPath(mediaKey)
  return url && <audio controls preload="none" src={url} className={styles.audio} aria-label="Phát âm thanh" />
}

export function Examples({ entries }) {
  if (!entries?.length) return null
  return (
    <div>
      <h3>Ví dụ</h3>
      <ul className={styles.examples}>
        {entries.map((entry) => (
          <li key={entry.sentence_ja}>
            <Japanese text={entry.sentence_ja} /> {entry.meaning_vi && <span> · {entry.meaning_vi}</span>}
            {entry.source_ref && <small> · {entry.source} {entry.source_ref}</small>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Choices({ question, onSelect, selected, disabled = false }) {
  return (
    <fieldset className={styles.question} disabled={disabled}>
      <legend><Japanese text={question.prompt} /></legend>
      {question.question_type === 'STAR_ORDER' && <p className={styles.muted}>Chọn thành phần đứng ở vị trí ★.</p>}
      {question.passage && <p><Japanese text={question.passage} /></p>}
      {(question.audio_key || question.group_audio_key) && <AudioClip mediaKey={question.audio_key || question.group_audio_key} />}
      {(question.image_key || question.group_image_key) && (
        <img className={styles.media} alt="Hình minh họa câu hỏi" src={mediaPath(question.image_key || question.group_image_key)} />
      )}
      {question.options.map((option) => (
        <label key={option.option_no} className={styles.option}>
          <input type="radio" name={`question-${question.question_id}`} checked={selected === option.option_no}
            onChange={() => onSelect(question.question_id, option.option_no)} />
          <Japanese text={option.content} /> {option.is_correct && <span className={styles.correct}> · Đáp án đúng</span>}
        </label>
      ))}
      {question.explanation && <p>{question.explanation}</p>}
    </fieldset>
  )
}
