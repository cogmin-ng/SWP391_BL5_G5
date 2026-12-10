import { useCallback, useDeferredValue, useState } from 'react'
import { ContentEditor, DictionaryEditor, EditorField } from '../components/EditorForms.jsx'
import { AudioClip, Choices, Examples, Feedback, Field, Japanese, LevelField, Loading } from '../components/Layout.jsx'
import { ReportQueue } from '../components/ReportForm.jsx'
import { mediaPath, sections, useCommand, useRead } from '../model/useCurriculum.js'
import styles from '../Curriculum.module.css'

const categories = {
  'grammar-versions': { label: 'Phiên bản ngữ pháp', value: 'grammarVersions', id: 'grammar_version_id', title: 'item_text' },
  groups: { label: 'Nhóm câu hỏi', value: 'groups', id: 'question_group_id', title: 'passage' },
  questions: { label: 'Ngân hàng câu hỏi', value: 'questions', id: 'question_id', title: 'prompt' },
  exams: { label: 'Đề JLPT', value: 'exams', id: 'exam_id', title: 'title' },
}

export function ContentPage({ api }) {
  const [view, setView] = useState('dictionary')
  const reports = useRead(useCallback((signal) => api.reports(signal), [api]))
  return (
    <>
      <header className={styles.heading}><h2>Quản lý nội dung</h2></header>
      <div className={styles.inline} role="group" aria-label="Phần biên tập">
        <button type="button" aria-pressed={view === 'dictionary'} onClick={() => setView('dictionary')}>Từ điển và chủ đề</button>
        <button type="button" aria-pressed={view === 'authoring'} onClick={() => setView('authoring')}>Ngữ pháp và đề JLPT</button>
        <button type="button" aria-pressed={view === 'reports'} onClick={() => setView('reports')}>Báo lỗi từ điển</button>
      </div>
      {view === 'dictionary' && <DictionaryAdmin api={api} />}
      {view === 'authoring' && <Authoring api={api} />}
      {view === 'reports' && <ReportQueue api={api} state={reports} />}
    </>
  )
}

function DictionaryAdmin({ api }) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState('')
  const [topic, setTopic] = useState('')
  const term = useDeferredValue(query)
  const list = useRead(useCallback((signal) => api.items({ q: term }, signal), [api, term]))
  const topics = useRead(useCallback((signal) => api.topics({}, signal), [api]))
  const readItem = useCallback((signal) => api.item(editing, signal), [api, editing])
  const readHistory = useCallback((signal) => api.itemHistory(editing, signal), [api, editing])
  const details = useRead(editing ? readItem : null)
  const history = useRead(editing ? readHistory : null)

  function reload() { list.reload(); details.reload(); history.reload() }

  return (
    <>
      <div className={styles.columns}>
        <section className={styles.panel}>
          <h3>Chủ đề</h3>
          <Loading state={topics} empty="Chưa có chủ đề." />
          <Field label="Chủ đề chỉnh sửa">
            <select value={topic} onChange={({ target }) => setTopic(target.value)}>
              <option value="">Tạo chủ đề mới</option>
              {topics.data?.map((row) => <option key={row.topic_id} value={row.topic_id}>{row.level_code} · {row.topic_name}</option>)}
            </select>
          </Field>
          <TopicEditor key={topic} api={api} selected={topics.data?.find((row) => String(row.topic_id) === topic)}
            onSaved={() => { topics.reload(); list.reload() }} />
        </section>
        <ImportPanel api={api} onSaved={reload} />
      </div>
      <div className={styles.columns}>
        <section className={styles.panel}>
          <h3>Mục từ điển</h3>
          <Field label="Tìm mục cần sửa"><input value={query} onChange={({ target }) => setQuery(target.value)} maxLength={100} /></Field>
          <Loading state={list} empty="Không có mục phù hợp." />
          <ul className={styles.results}>{list.data?.map((row) => (
            <li key={row.item_id}><button className={styles.entry} type="button" aria-pressed={editing === row.item_id} onClick={() => setEditing(row.item_id)}>
              <Japanese text={row.item_text} /><span>{row.meanings?.join(', ')}</span>
              <small>{row.meaning_vi_verified ? 'Đã kiểm' : 'Chưa kiểm'}</small>
            </button></li>
          ))}</ul>
        </section>
        <div className={styles.form}>
          <Loading state={details} />
          {details.data && topics.data && <DictionaryEditor key={details.data.item_id} api={api} item={details.data} topics={topics.data} saved={reload} />}
          {editing && <section className={styles.panel}>
            <h3>Lịch sử thay đổi</h3>
            <Loading state={history} empty="Chưa có thay đổi đã ghi." />
            <ul className={styles.rows}>{history.data?.map((row) => (
              <li className={styles.article} key={row.item_change_id}>
                <strong>{row.field_name} · {row.change_source === 'MANUAL' ? 'Sửa tay' : 'Nhập tệp'}</strong>
                <p>{row.old_value ?? 'Trống'} → {row.new_value ?? 'Trống'}</p>
                <small>{row.full_name} · {formatTime(row.changed_at)}</small>
              </li>
            ))}</ul>
          </section>}
        </div>
      </div>
    </>
  )
}

function TopicEditor({ api, selected, onSaved }) {
  const command = useCommand()
  return (
    <form className={styles.form} onSubmit={async (event) => {
      event.preventDefault()
      const form = event.currentTarget
      const body = Object.fromEntries(new FormData(form))
      if (selected) body.levelCode = selected.level_code
      if (await command.run(() => api.saveTopic(selected?.topic_id, body), 'Đã lưu chủ đề.')) {
        if (!selected) form.reset()
        onSaved()
      }
    }}>
      {selected ? <p>Cấp {selected.level_code}</p> : <LevelField name="levelCode" />}
      <EditorField name="topicName" label="Tên chủ đề" value={selected?.topic_name} maxLength={100} required />
      <EditorField name="sortOrder" label="Vị trí" value={selected?.sort_order} type="number" min={1} max={32767} required />
      <Feedback command={command} />
      <button type="submit" disabled={command.busy}>Lưu chủ đề</button>
    </form>
  )
}

function ImportPanel({ api, onSaved }) {
  const command = useCommand()
  const [report, setReport] = useState(null)
  const [fileError, setFileError] = useState('')
  return (
    <form className={styles.panel} onSubmit={async (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const file = data.get('file')
      if (!(file instanceof File) || !file.size || file.size > 1_000_000) {
        setFileError('Chọn tệp CSV hoặc JSON không quá 1 MB.')
        return
      }
      const format = file.name.toLowerCase().endsWith('.csv') ? 'CSV' : 'JSON'
      if (!/\.(csv|json)$/i.test(file.name)) { setFileError('Định dạng tệp phải là .csv hoặc .json.'); return }
      setFileError('')
      const response = await command.run(async () => api.importItems({ format, content: await file.text() }))
      if (response) { setReport(response); onSaved() }
    }}>
      <h3>Nhập tệp từ điển</h3>
      <p>CSV dùng các cột itemType, itemText, levelCode, topicId, meanings. Tách nhiều nghĩa bằng dấu |. JSON dùng mảng các mục.</p>
      <p className={styles.muted}>Kanji cần strokeCount và strokeSvgKey. Từ vựng cần reading.</p>
      <Field label="Tệp CSV hoặc JSON"><input required type="file" name="file" accept=".csv,.json,text/csv,application/json" /></Field>
      {fileError && <p className={styles.error} role="alert">{fileError}</p>}
      <Feedback command={command} />
      <button type="submit" disabled={command.busy}>Nhập từ điển</button>
      {report && <div className={styles.form} role="status">
        <p>Lưu được {report.saved}/{report.total} dòng.</p>
        <ul className={styles.examples}>{report.errors.map((error) => <li key={error.row}>Dòng {error.row} · {error.message}</li>)}</ul>
      </div>}
    </form>
  )
}

function Authoring({ api }) {
  const state = useRead(useCallback((signal) => api.authoring(signal), [api]))
  const command = useCommand()
  const [kind, setKind] = useState('grammar-versions')
  const [editor, setEditor] = useState(null)
  const group = categories[kind]

  async function mutate(action, confirmation) {
    if (confirmation && !window.confirm(confirmation)) return
    if (await command.run(action, 'Đã cập nhật nội dung.')) state.reload()
  }

  return (
    <div className={styles.form}>
      <section className={styles.panel}>
        <div className={styles.inline}>
          <Field label="Loại nội dung">
            <select value={kind} onChange={({ target }) => { setKind(target.value); setEditor(null) }}>
              {Object.entries(categories).map(([key, category]) => <option key={key} value={key}>{category.label}</option>)}
            </select>
          </Field>
          <button type="button" className={styles.primary} onClick={() => setEditor({ kind })}>Tạo bản soạn</button>
        </div>
        <Loading state={state} />
        <Feedback command={command} />
        {state.data && !state.data[group.value].length && <p className={styles.empty}>Chưa có nội dung loại này.</p>}
        <ul className={styles.rows}>{state.data?.[group.value].map((row) => {
          const id = row[group.id]
          const stateful = kind === 'exams' || kind === 'grammar-versions'
          const draft = row.status === 'DRAFT'
          return (
            <li key={id} className={styles.article}>
              <strong>#{id} · <Japanese text={row[group.title] || 'Nội dung dùng chung'} /></strong>
              <p>{row.level_code}{row.section_code ? ` · ${sections[row.section_code]}` : ''}{row.status ? ` · ${row.status}` : ''}{row.taken_down_at ? ' · Đã gỡ' : ''}</p>
              {kind === 'grammar-versions' && <p>Phiên bản {row.version_no} · {row.questions.length} bài tập</p>}
              <div className={styles.inline}>
                {(!stateful || draft) && <button type="button" onClick={() => setEditor({ kind, draft: row })}>Chỉnh sửa</button>}
                {!row.taken_down_at && <button type="button" disabled={command.busy} onClick={() => mutate(() => api.cloneContent(kind, id))}>Nhân bản</button>}
                {kind === 'grammar-versions' && draft && <button type="button" onClick={() => setEditor({ kind: 'questions', parentVersion: id })}>Thêm bài tập</button>}
                {draft && <button type="button" disabled={command.busy} onClick={() => mutate(() => api.contentAction(kind, id, { action: 'PUBLISH' }))}>Đăng</button>}
                {draft && <button type="button" disabled={command.busy} onClick={() => mutate(() => api.deleteContent(kind, id), 'Xóa bản nháp này?')}>Xóa nháp</button>}
                {['PUBLISHED', 'HIDDEN'].includes(row.status) && <button type="button" disabled={command.busy}
                  onClick={() => mutate(() => api.contentAction(kind, id, { action: 'ARCHIVE' }), 'Lưu trữ nội dung này?')}>Lưu trữ</button>}
              </div>
              {kind === 'grammar-versions' && draft && row.questions.map((question) => (
                <button key={question.question_id} type="button" onClick={() => setEditor({ kind: 'questions', draft: question, parentVersion: id })}>
                  Sửa bài tập {question.sort_order}
                </button>
              ))}
            </li>
          )
        })}</ul>
      </section>
      {state.data && editor && <ContentEditor key={JSON.stringify(editor)} api={api} kind={editor.kind}
        draft={editor.draft} parentVersion={editor.parentVersion} data={state.data}
        saved={() => { state.reload(); setEditor(null) }} close={() => setEditor(null)} />}
    </div>
  )
}

export function ModerationPage({ api }) {
  const [filter, setFilter] = useState('PENDING')
  const [kind, setKind] = useState('exams')
  const board = useRead(useCallback((signal) => api.moderation(filter, signal), [api, filter]))
  const reports = useRead(useCallback((signal) => api.reports(signal), [api]))
  const group = categories[kind]
  return (
    <>
      <header className={styles.heading}><h2>Hậu kiểm nội dung</h2><p>Đối chiếu cách đọc, đáp án, cấp JLPT, tính tự nhiên và nguồn.</p></header>
      <section className={styles.panel}>
        <h3>Danh sách hậu kiểm</h3>
        <div className={styles.inline}>
          <Field label="Loại nội dung"><select value={kind} onChange={({ target }) => setKind(target.value)}>
            {Object.entries(categories).map(([key, category]) => <option key={key} value={key}>{category.label}</option>)}
          </select></Field>
          <Field label="Hàng chờ"><select value={filter} onChange={({ target }) => setFilter(target.value)}>
            <option value="PENDING">Chưa hậu kiểm</option><option value="AI_ASSISTED">AI hỗ trợ</option><option value="ALL">Tất cả trạng thái</option>
          </select></Field>
        </div>
        <Loading state={board} />
        {board.data?.[group.value].length === 0 && <p>Không có nội dung phù hợp.</p>}
        <ul className={styles.rows}>{board.data?.[group.value].map((row) => (
          <ModerationRow key={row[group.id]} api={api} kind={kind} row={row} group={group} reload={board.reload} />
        ))}</ul>
      </section>
      <ReportQueue api={api} state={reports} />
    </>
  )
}

function ModerationRow({ api, kind, row, group, reload }) {
  const command = useCommand()
  const removed = row.status === 'HIDDEN' || row.taken_down_at
  const stateful = kind === 'exams' || kind === 'grammar-versions'

  async function action(value) {
    if (await command.run(() => api.contentAction(kind, row[group.id], value), 'Đã cập nhật hậu kiểm.')) reload()
  }

  return (
    <li className={styles.article}>
      <strong>#{row[group.id]} · <Japanese text={row[group.title] || 'Nội dung dùng chung'} /></strong>
      <p>{row.level_code} · {removed ? 'Đã gỡ' : row.reviewed_at ? 'Đã kiểm' : row.status || 'Ngân hàng'}</p>
      {(row.source || row.ai_assisted) && <p>Nguồn {row.ai_assisted ? 'AI hỗ trợ' : row.source}</p>}
      {row.source_note && <p>{row.source_note}</p>}
      {row.exam_ids?.length > 0 && <p>Đề sử dụng: {row.exam_ids.join(', ')}</p>}
      {row.structure && <p><Japanese text={row.structure} /> · {row.explanation}</p>}
      <Examples entries={row.examples} />
      {row.passage && <p><Japanese text={row.passage} /></p>}
      {row.audio_key && kind === 'groups' && <AudioClip mediaKey={row.audio_key} />}
      {row.image_key && kind === 'groups' && <img className={styles.media} alt="Hình dùng chung" src={mediaPath(row.image_key)} />}
      {(row.questions?.length > 0 || row.options?.length > 0) && <details>
        <summary>Xem câu hỏi và đáp án</summary>
        <div className={styles.form}>
          {(row.questions || [row]).map((question) => (
            <Choices key={question.question_id} question={question} disabled />
          ))}
        </div>
      </details>}
      <Feedback command={command} />
      {removed ? (
        <button type="button" disabled={command.busy} onClick={() => action({ action: 'RESTORE' })}>Khôi phục</button>
      ) : (
        <>
          {stateful && !row.reviewed_at && <button type="button" disabled={command.busy} onClick={() => action({ action: 'MARK_REVIEWED' })}>Đánh dấu đã kiểm</button>}
          <form className={styles.inline} onSubmit={(event) => {
            event.preventDefault()
            const reason = new FormData(event.currentTarget).get('reason')
            action({ action: 'TAKE_DOWN', reason })
          }}>
            <EditorField name="reason" label="Lý do gỡ" maxLength={1000} required />
            <button type="submit" disabled={command.busy}>Gỡ nội dung</button>
          </form>
        </>
      )}
    </li>
  )
}

function formatTime(value) {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value))
}
