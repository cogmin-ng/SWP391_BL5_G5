import { useState } from 'react'
import { ClassFeedback } from './ClassFeedback.jsx'
import { responseError } from '../model/classWorkspace.js'
import styles from '../styles/classes.module.css'

function shuffle(values) {
  const shuffled = [...values]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]]
  }
  return shuffled
}

function roundsFrom(pool) {
  return shuffle(pool).flatMap((item) => {
    const correct = new Set([item.answer, ...(item.meanings ?? [])].map((answer) => answer.toLowerCase()))
    const options = new Map()
    for (const other of shuffle(pool)) {
      const normalized = other.answer.toLowerCase()
      if (other.level_code === item.level_code && !correct.has(normalized)) options.set(normalized, other.answer)
      if (options.size === 3) break
    }
    return options.size === 3 ? [{ ...item, options: shuffle([item.answer, ...options.values()]) }] : []
  }).slice(0, 10)
}

export function TeamQuiz({ api }) {
  const [game, setGame] = useState(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [round, setRound] = useState(0)
  const [answers, setAnswers] = useState({})
  const question = game?.rounds[round]
  const revealed = game && Object.keys(answers).length === game.scores.length

  async function start(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      const result = await api.projection(form.get('kind'))
      if (!result.ok) {
        setError(responseError(result))
        return
      }
      const rounds = roundsFrom(result.body)
      if (rounds.length === 0) {
        setError('Chưa có đủ câu hỏi và phương án phù hợp cùng cấp để bắt đầu.')
        return
      }
      setGame({ rounds, scores: Array.from({ length: Number(form.get('teams')) }, () => 0) })
      setRound(0)
      setAnswers({})
    } catch {
      setError('Không kết nối được với máy chủ.')
    } finally {
      setPending(false)
    }
  }

  function next() {
    const scores = game.scores.map((value, team) => value + Number(answers[team] === question.answer))
    setGame({ ...game, scores })
    setRound(round + 1)
    setAnswers({})
  }

  function stop() {
    setGame(null)
    setError('')
  }

  return <details className={styles.panel}>
    <summary>Đấu nhóm trên máy chiếu</summary>
    {!game && <form className={styles.inlineForm} onSubmit={start}>
      <label>Loại chữ<select name="kind" defaultValue="KANA"><option value="KANA">Kana</option><option value="KANJI">Kanji</option></select></label>
      <label>Số đội<input type="number" name="teams" min={2} max={5} defaultValue={2} required /></label>
      <button type="submit" disabled={pending}>Bắt đầu đấu nhóm</button>
    </form>}
    {game && <div className={styles.projection}>
      {question ? <>
        <p>Câu {round + 1}/{game.rounds.length}</p>
        <strong lang="ja">{question.label}</strong>
        <ol type="A">{question.options.map((option) => <li key={option}>{option}</li>)}</ol>
        <div className={styles.inlineForm}>
          {game.scores.map((_, index) => <label key={index}>Đội {index + 1}
            <select value={answers[index] ?? ''} disabled={revealed}
              onChange={(event) => setAnswers((prev) => {
                const answer = event.target.value
                if (answer) return { ...prev, [index]: answer }
                return Object.fromEntries(Object.entries(prev).filter(([team]) => Number(team) !== index))
              })}>
              <option value="">Chọn đáp án</option>
              {question.options.map((option) => <option value={option} key={option}>{option}</option>)}
            </select>
          </label>)}
        </div>
        {revealed && <><p role="status">Đáp án {question.answer}</p><button type="button" onClick={next}>
          {round + 1 === game.rounds.length ? 'Xem kết quả' : 'Câu tiếp theo'}
        </button></>}
      </> : <><h3>Kết quả</h3><ol>{game.scores.map((score, index) =>
        <li key={index}>Đội {index + 1} · {score}/{game.rounds.length}</li>)}</ol></>}
      <button type="button" onClick={stop}>{question ? 'Dừng trận' : 'Đấu trận mới'}</button>
    </div>}
    <ClassFeedback error={error} loading={pending} />
  </details>
}
