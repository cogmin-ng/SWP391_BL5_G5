import { useCallback, useEffect, useState } from 'react'
import { Choices, Examples, Feedback, Field, Japanese, LevelField, Loading } from '../components/Layout.jsx'
import { ReportForm } from '../components/ReportForm.jsx'
import { hashQuery, sections, useCommand, useRead } from '../model/useCurriculum.js'
import styles from '../Curriculum.module.css'

export function GrammarPage({ api, session }) {
  const [level, setLevel] = useState(session?.currentLevel === 'N4' ? 'N4' : 'N5')
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState(() => hashQuery().get('itemId') ?? '')
  const list = useRead(useCallback((signal) => api.grammar({ levelCode: level, filter }, signal), [api, level, filter]))
  const loadLesson = useCallback((signal) => api.lesson(selected, signal), [api, selected])
  const lesson = useRead(selected ? loadLesson : null)

  return (
    <>
      <header className={styles.heading}><h2>Ngữ pháp</h2><p>Học cấu trúc, làm bài tập và ôn các điểm đến hạn.</p></header>
      <div className={styles.columns}>
        <section className={styles.panel}>
          <div className={styles.inline}>
            <LevelField value={level} onChange={({ target }) => setLevel(target.value)} />
            <Field label="Mức thuộc"><select value={filter} onChange={({ target }) => setFilter(target.value)}>
              <option value="">Tất cả</option><option value="DUE">Đến hạn</option><option value="MASTERED">Đã thuộc</option>
            </select></Field>
          </div>
          <Loading state={list} empty="Chưa có điểm ngữ pháp phù hợp." />
          <ul className={styles.results}>{list.data?.map((row) => (
            <li key={row.item_id}><button type="button" className={styles.entry} aria-pressed={String(row.item_id) === String(selected)} onClick={() => setSelected(row.item_id)}>
              <Japanese text={row.item_text} /><span><Japanese text={row.structure} /></span><small>Bài {row.lesson_no} · {row.mastery_level}/5</small>
            </button></li>
          ))}</ul>
        </section>
        <section className={styles.panel}>
          <Loading state={lesson} />
          {!selected && <p className={styles.empty}>Chọn một điểm ngữ pháp để học.</p>}
          {lesson.data && <GrammarLesson key={lesson.data.grammar_version_id} api={api} lesson={lesson.data} onCompletion={list.reload} />}
        </section>
      </div>
    </>
  )
}

function GrammarLesson({ api, lesson, onCompletion }) {
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(() => crypto.randomUUID())
  const command = useCommand()
  const complete = Object.keys(answers).length === lesson.questions.length
  return (
    <>
      <h3><Japanese text={lesson.item_text} /></h3>
      <p><Japanese text={lesson.structure} /></p>
      <p>{lesson.explanation}</p>
      <Examples entries={lesson.examples} />
      <form className={styles.form} onSubmit={async (event) => {
        event.preventDefault()
        const response = await command.run(() => api.submitGrammar(lesson.item_id, { answers, clientAttemptId: attempt }))
        if (response) { setResult(response); onCompletion() }
      }}>
        <h3>Bài tập</h3>
        {lesson.questions.map((question) => {
          const review = result?.results.find(({ question_id }) => question_id === question.question_id)
          const view = review ? {
            ...question,
            explanation: review.explanation,
            options: question.options.map((option) => ({ ...option, is_correct: option.option_no === review.correct_option })),
          } : question
          return <Choices key={question.question_id} question={view} selected={answers[question.question_id]} disabled={Boolean(result) || command.busy}
            onSelect={(id, option) => setAnswers((draft) => ({ ...draft, [id]: option }))} />
        })}
        <Feedback command={command} />
        {result ? (
          <>
            <p role="status">{result.passed ? 'Đã làm đúng toàn bộ. Hệ thống đã ghi nhận lượt đạt.' : 'Lượt này chưa đạt. Xem lại đáp án để ôn.'}</p>
            <button type="button" onClick={() => { setAnswers({}); setResult(null); setAttempt(crypto.randomUUID()) }}>Làm lại</button>
          </>
        ) : <button className={styles.primary} type="submit" disabled={!complete || command.busy}>Nộp bài tập</button>}
      </form>
      <ReportForm api={api} target="ITEM" targetId={lesson.item_id} />
    </>
  )
}

export function ExamPage({ api, session }) {
  const [level, setLevel] = useState(session?.currentLevel === 'N4' ? 'N4' : 'N5')
  const [type, setType] = useState('')
  const [mode, setMode] = useState('PRACTICE')
  const [attempt, setAttempt] = useState(null)
  const assignmentId = hashQuery().get('assignmentId')
  const assignedExam = hashQuery().get('examId')
  const list = useRead(useCallback((signal) => api.exams({ levelCode: level, type }, signal), [api, level, type]))
  const history = useRead(useCallback((signal) => api.attempts(signal), [api]))
  const command = useCommand()

  async function open(action) {
    const response = await command.run(action)
    if (response) { setAttempt(response); history.reload() }
  }

  return (
    <>
      <header className={styles.heading}><h2>Luyện đề JLPT</h2><p>Chế độ Luyện hiện giải thích sau mỗi câu. Chế độ Thi thử tính giờ theo từng phần.</p></header>
      <div className={styles.columns}>
        <section className={styles.panel}>
          <h3>Kho đề</h3>
          {assignmentId && assignedExam && <button type="button" className={styles.primary} disabled={command.busy}
            onClick={() => open(() => api.startExam(assignedExam, { mode: 'MOCK', assignmentId: Number(assignmentId) }))}>Mở đề được giao</button>}
          <div className={styles.inline}>
            <LevelField value={level} onChange={({ target }) => setLevel(target.value)} />
            <Field label="Loại đề"><select value={type} onChange={({ target }) => setType(target.value)}>
              <option value="">Tất cả</option><option value="SHORT">Rút gọn</option><option value="FULL">Đầy đủ</option>
            </select></Field>
            <Field label="Chế độ"><select value={mode} onChange={({ target }) => setMode(target.value)}>
              <option value="PRACTICE">Luyện</option><option value="MOCK">Thi thử</option>
            </select></Field>
          </div>
          <Loading state={list} empty="Chưa có đề đã đăng ở cấp và loại được chọn." />
          <Feedback command={command} />
          <ul className={styles.results}>{list.data?.map((exam) => (
            <li key={exam.exam_id}><button type="button" className={styles.entry} disabled={command.busy} onClick={() => open(() => api.startExam(exam.exam_id, { mode }))}>
              <strong>{exam.title}</strong><span>{exam.exam_type === 'SHORT' ? 'Rút gọn' : 'Đầy đủ'}</span>
              <small>{exam.best_score != null ? `Cao nhất ${exam.best_score}/180` : 'Bắt đầu'}</small>
            </button></li>
          ))}</ul>
          <h3>Lịch sử</h3>
          <Loading state={history} empty="Bạn chưa có lượt làm đề." />
          <ul className={styles.results}>{history.data?.map((row) => (
            <li key={row.exam_attempt_id}><button type="button" className={styles.entry} disabled={command.busy} onClick={() => open(() => api.attempt(row.exam_attempt_id))}>
              <strong>{row.title}</strong><span>{row.mode === 'MOCK' ? 'Thi thử' : 'Luyện'} · {attemptLabel[row.status]}</span>
              <small>{row.total_score != null ? `${row.total_score}/180` : 'Mở'}</small>
            </button></li>
          ))}</ul>
        </section>
        <section className={styles.panel}>
          {!attempt && <p className={styles.empty}>Chọn đề để bắt đầu hoặc mở một lượt trong lịch sử.</p>}
          {attempt && <ExamAttempt attempt={attempt} setAttempt={setAttempt} api={api} onCompletion={() => { history.reload(); list.reload() }} />}
        </section>
      </div>
    </>
  )
}

const attemptLabel = { IN_PROGRESS: 'Đang làm', ABANDONED: 'Đã bỏ', SUBMITTED: 'Đã nộp' }
const sectionList = Object.values(sections)

function ExamAttempt({ attempt, setAttempt, api, onCompletion }) {
  const [now, setNow] = useState(Date.now)
  const command = useCommand()
  const id = attempt.exam_attempt_id
  const deadline = attempt.deadline ? new Date(attempt.deadline).getTime() : null
  const seconds = deadline == null ? null : Math.max(0, Math.ceil((deadline - now) / 1000))
  const running = attempt.status === 'IN_PROGRESS'
  const isMock = attempt.mode === 'MOCK'

  useEffect(() => {
    if (deadline == null) return undefined
    const abort = new AbortController()
    let refreshing = false
    function tick() {
      const time = Date.now()
      setNow(time)
      if (time < deadline || refreshing) return
      refreshing = true
      api.attempt(id, abort.signal).then(
        ({ ok, body }) => {
          if (ok && !abort.signal.aborted) setAttempt((current) => current?.exam_attempt_id === id ? body : current)
          else refreshing = false
        },
        () => { refreshing = false },
      )
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => { window.clearInterval(timer); abort.abort() }
  }, [api, id, deadline, setAttempt])

  async function send(action, refresh = false) {
    const response = await command.run(action)
    if (!response) return
    setAttempt((current) => current?.exam_attempt_id === id ? response : current)
    if (refresh || response.status !== 'IN_PROGRESS') onCompletion()
  }

  return (
    <>
      <h3>{attempt.title}</h3>
      <p>{attemptLabel[attempt.status]}{isMock && running ? ` · Phần ${attempt.part} · ${sectionList[attempt.part - 1]}` : ''}</p>
      {seconds !== null && <p>Thời gian còn lại <strong>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</strong></p>}
      {attempt.score && <ExamScore score={attempt.score} />}
      <Feedback command={command} />
      {attempt.questions.map((question) => (
        <div className={styles.form} key={question.question_id}>
          <Choices question={question} selected={question.selected_option} disabled={!running || command.busy || seconds === 0}
            onSelect={(questionId, option) => send(() => api.answer(id, { questionId, option }))} />
          {attempt.status === 'SUBMITTED' && <ReportForm api={api} target="QUESTION" targetId={question.question_id} />}
        </div>
      ))}
      {running && <div className={styles.inline}>
        <button className={styles.primary} type="button" disabled={command.busy || seconds === 0}
          onClick={() => send(() => api.attemptAction(id, { action: 'SUBMIT', part: isMock ? attempt.part : undefined }), true)}>
          {isMock && attempt.part < 3 ? 'Nộp phần hiện tại' : 'Nộp đề'}
        </button>
        <button type="button" disabled={command.busy} onClick={() => {
          if (window.confirm('Bỏ lượt làm? Lượt đã bỏ sẽ không được chấm.')) send(() => api.attemptAction(id, { action: 'ABANDON' }), true)
        }}>Bỏ lượt</button>
      </div>}
      <ReportForm api={api} target="EXAM" targetId={attempt.exam_id} />
    </>
  )
}

function ExamScore({ score }) {
  return (
    <div className={styles.form}>
      <p><strong>{score.total_score}/180</strong> · Hai phần đầu {score.language_score}/120 · Nghe {score.listening_score}/60</p>
      {score.is_passed != null && <p>{score.is_passed ? 'Đỗ' : 'Trượt'}{score.is_provisional ? ' dự kiến' : ''}</p>}
      <p className={styles.muted}>Điểm luyện tập. Kết quả chính thức do đơn vị tổ chức JLPT công bố.</p>
      <ul className={styles.examples}>{score.sections?.map((section) => <li key={section.section_code}>{sections[section.section_code]}: {section.correct}/{section.total} câu đúng</li>)}</ul>
    </div>
  )
}
