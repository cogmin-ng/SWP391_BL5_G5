import { useCallback, useDeferredValue, useState } from 'react'
import { WritingBoard } from '../components/WritingBoard.jsx'
import { usePracticeRequest } from '../model/usePracticeRequest.js'
import styles from './Practice.module.css'

const types = { KANA: 'Kana', KANJI: 'Kanji', WORD: 'Từ vựng' }
const modes = {
  KANA_ROMAJI: 'Nhìn Kana, chọn romaji', KANA_LISTEN: 'Nghe và chọn Kana',
  KANJI_MEANING: 'Nhìn Kanji, chọn nghĩa', WORD_READING: 'Chọn cách đọc của từ',
  WORD_MEANING: 'Nhìn từ, chọn nghĩa', MEANING_WORD: 'Nhìn nghĩa, chọn từ', WORD_LISTEN: 'Nghe và chọn từ',
}
const writingModes = { TRACE: 'Tô', RECALL: 'Nhớ viết', CHALLENGE: 'Thử thách', LISTEN_WRITE: 'Nghe rồi viết' }

function initialModes(kind) {
  return kind === 'KANJI' ? ['KANJI_MEANING', 'WORD_READING']
    : kind === 'WORD' ? ['WORD_MEANING', 'MEANING_WORD', 'WORD_LISTEN', 'WORD_READING']
    : ['KANA_ROMAJI', 'KANA_LISTEN']
}

export function PracticeWorkspace({ api, session, routeParams, section }) {
  if (section === 'kana-game') return <KanaGame api={api} />
  return <PracticeOptions api={api} session={session} routeParams={routeParams} section={section} />
}

function PracticeOptions({ api, session, routeParams, section }) {
  const target = Number(routeParams?.get('itemId')) || null
  const fromRoute = routeParams?.get('kind') ?? ''
  const [kind, setKind] = useState(fromRoute in types ? fromRoute : fromRoute.replace('_SET', '') in types ? fromRoute.replace('_SET', '') : 'KANA')
  const [level, setLevel] = useState(session?.currentLevel === 'N4' ? 'N4' : 'N5')
  const [count, setCount] = useState(5)
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState(null)
  const [writingMode, setWritingMode] = useState('TRACE')
  const [quizMode, setQuizMode] = useState(initialModes(kind)[0])
  const [quiz, setQuiz] = useState(null)
  const [writing, setWriting] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const search = useDeferredValue(query)
  const load = useCallback((signal) => api.items(kind, kind === 'KANA' ? 'INTRO' : level, search, signal, target), [api, kind, level, search, target])
  const items = usePracticeRequest(load)
  const list = items.data?.items ?? []
  const selected = list.find((item) => item.item_id === (chosen ?? target)) ?? list[0]
  const writingKind = selected?.item_type ?? kind

  function chooseKind(next) {
    setKind(next)
    setChosen(null)
    setQuizMode(initialModes(next)[0])
  }

  async function open(which) {
    setBusy(true)
    setError('')
    try {
      const response = which === 'quiz'
        ? await api.newQuiz({ mode: quizMode, count, level, ...(target ? { itemId: target } : {}) })
        : await api.beginWriting({ itemId: selected?.item_id, mode: writingKind === 'WORD' ? 'WORD_WRITE' : writingMode })
      if (!response.ok) {
        setError(response.body?.message ?? 'Không mở được lượt luyện.')
      } else if (which === 'quiz') {
        setQuiz(response.body)
      } else {
        setWriting(response.body)
      }
    } catch {
      setError('Không kết nối được API luyện tập.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={styles.page} aria-labelledby="practice-title">
      <h1 id="practice-title">{section === 'writing' ? 'Luyện viết' : 'Luyện tập'}</h1>
      {quiz && <RecognitionQuiz api={api} quiz={quiz} onRestart={() => setQuiz(null)} />}
      {writing && <WritingBoard key={writing.sessionId} api={api} initial={writing} onRestart={() => setWriting(null)} plainGrid={session.writingGrid === 'PLAIN'} />}
      {!quiz && !writing && <section className={styles.panel}>
        <div className={styles.controls}>
          <label>Loại mục <select value={kind} onChange={(event) => chooseKind(event.target.value)}>
            {Object.entries(types).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>
          {kind !== 'KANA' && <label>Cấp JLPT <select value={level} onChange={(event) => setLevel(event.target.value)}>
            <option>N5</option><option>N4</option>
          </select></label>}
          <label>Tìm mục luyện <input type="search" maxLength="64" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        </div>
        <div className={styles.columns}>
          <section>
            <h2>Luyện viết</h2>
            {items.loading && <p role="status">Đang tìm mục học…</p>}
            {items.error && <p className={styles.error} role="alert">{items.error}</p>}
            {selected && <div className={styles.controls}>
              <label>Mục luyện <select value={selected.item_id} onChange={(event) => setChosen(Number(event.target.value))}>
                {list.map((item) => <option key={item.item_id} value={item.item_id}>{item.item_text} {item.romaji ?? item.reading ?? ''}</option>)}
              </select></label>
              {writingKind !== 'WORD' && <label>Chế độ <select value={writingMode} onChange={(event) => setWritingMode(event.target.value)}>
                {Object.entries(writingModes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select></label>}
            </div>}
            {selected && <p>Mức thuộc {selected.mastery_level}/5{selected.due_on && ' · Ngày ôn ' + selected.due_on}</p>}
            {!items.loading && !items.error && !selected && <p>Chưa có mục hợp với lựa chọn.</p>}
            <button type="button" disabled={busy || !selected || selected.kana_group === 'COMBO'} onClick={() => open('writing')}>Bắt đầu viết</button>
          </section>
          {section !== 'writing' && <section>
            <h2>Quiz nhận diện</h2>
            <div className={styles.controls}>
              <label>Dạng quiz <select value={quizMode} onChange={(event) => setQuizMode(event.target.value)}>
                {initialModes(kind).map((mode) => <option key={mode} value={mode}>{modes[mode]}</option>)}
              </select></label>
              <label>Số câu <select value={count} onChange={(event) => setCount(Number(event.target.value))}>
                {[5, 10, 20].map((size) => <option key={size} value={size}>{size} câu</option>)}
              </select></label>
            </div>
            <button type="button" disabled={busy} onClick={() => open('quiz')}>Bắt đầu quiz</button>
            {kind === 'KANA' && <p><a href="#kana-game">Chơi 5 thẻ Kana</a></p>}
          </section>}
        </div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </section>}
    </section>
  )
}

function KanaGame({ api }) {
  const [quiz, setQuiz] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function openRound() {
    setBusy(true)
    setError('')
    try {
      const response = await api.newQuiz({ mode: 'KANA_ROMAJI', count: 5, level: 'INTRO' })
      if (response.ok) setQuiz(response.body)
      else setError(response.body?.message ?? 'Không mở được bộ thẻ.')
    } catch {
      setError('Không kết nối được API luyện tập.')
    } finally {
      setBusy(false)
    }
  }

  return <section className={styles.page} aria-labelledby="kana-game-title">
    <h1 id="kana-game-title">5 thẻ Kana</h1>
    {quiz ? <RecognitionQuiz key={quiz.quizId} api={api} quiz={quiz} onRestart={() => setQuiz(null)} game /> :
      <section className={styles.panel}>
        <p>Chọn romaji cho từng thẻ. Thử trả lời đúng liên tiếp cả 5 thẻ.</p>
        <button type="button" disabled={busy} onClick={openRound}>Lật thẻ đầu tiên</button>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </section>}
  </section>
}

function RecognitionQuiz({ api, quiz, onRestart, game = false }) {
  const [position, setPosition] = useState(0)
  const [answers, setAnswers] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const question = quiz.questions[position]
  const current = answers[position]
  const round = answers.reduce(({ streak, best }, answer) => {
    const next = answer.correct ? streak + 1 : 0
    return { streak: next, best: Math.max(best, next) }
  }, { streak: 0, best: 0 })

  async function choose(option) {
    setBusy(true)
    setError('')
    try {
      const response = await api.answer(quiz.quizId, { questionId: question.questionId, option })
      if (response.ok) setAnswers((values) => [...values, response.body])
      else setError(response.body?.message ?? 'Không lưu được câu trả lời.')
    } catch {
      setError('Không kết nối được API. Bạn có thể gửi lại câu trả lời.')
    } finally {
      setBusy(false)
    }
  }

  if (!question) return <section className={styles.panel}>
    <h2>{game ? 'Đã lật hết thẻ' : 'Đã hoàn thành quiz'}</h2>
    <p>Đúng {answers.filter((answer) => answer.correct).length}/{quiz.questions.length} câu.</p>
    {game && <p>Chuỗi đúng dài nhất {round.best} thẻ.</p>}
    <button type="button" onClick={onRestart}>{game ? 'Chơi ván khác' : 'Làm quiz khác'}</button>
  </section>

  return (
    <section className={styles.panel}>
      <h2>{game ? 'Thẻ' : 'Câu'} {position + 1}/{quiz.questions.length}</h2>
      {game && <p>Chuỗi đúng hiện tại {round.streak}</p>}
      <p className={styles.prompt}>{question.prompt}</p>
      {question.audioUrl && <audio controls preload="none" src={question.audioUrl} aria-label="Nghe câu hỏi" />}
      <div className={styles.quizOptions}>
        {question.options.map((value, index) => <button key={value} type="button"
          disabled={busy || Boolean(current)} onClick={() => choose(index + 1)}>{value}</button>)}
      </div>
      {current && <>
        <p role="status">{current.correct ? 'Đúng' : 'Chưa đúng'}. Đáp án {question.options[current.correctOption - 1]} · +{current.progress.xpAwarded} XP.</p>
        <button type="button" onClick={() => setPosition((value) => value + 1)}>
          {position + 1 === quiz.questions.length ? 'Xem kết quả' : game ? 'Lật thẻ tiếp' : 'Câu tiếp theo'}
        </button>
      </>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>
  )
}
