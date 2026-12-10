import { useCallback, useState } from 'react'
import { assignmentKinds, readVietnamDate, useClassData, useClassOperation } from '../model/classWorkspace.js'
import { ClassFeedback } from './ClassFeedback.jsx'
import styles from '../styles/classes.module.css'

const parts = [
  ['vocabulary', 'Từ vựng và chữ'],
  ['grammarReading', 'Ngữ pháp và đọc hiểu'],
  ['listening', 'Nghe'],
]

function generatedData(form) {
  const generated = { levelCode: form.get('levelCode') }
  parts.forEach(([part]) => {
    generated[`${part}Count`] = Number(form.get(`${part}Count`))
    generated[`${part}Minutes`] = Number(form.get(`${part}Minutes`))
  })
  return generated
}

function GeneratedFields() {
  return <fieldset className={styles.fields}>
    <legend>Phân bổ đề sinh tự động</legend>
    <label>Cấp đề<select name="levelCode" defaultValue="N5">
      <option value="N5">N5</option>
      <option value="N4">N4</option>
    </select></label>
    {parts.map(([part, label]) => <div className={styles.inlineForm} key={part}>
      <label>{label} · số câu<input type="number" name={`${part}Count`} min={5} max={100} defaultValue={5} required /></label>
      <label>{label} · số phút<input type="number" name={`${part}Minutes`} min={1} max={180} defaultValue={10} required /></label>
    </div>)}
  </fieldset>
}

export function AssignmentForm({ api, classroomId, onUpdate }) {
  const [kind, setKind] = useState('KANA_SET')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(new Map())
  const inBank = kind !== 'GENERATED_EXAM'
  const load = useCallback((signal) => api.options(kind, query, signal), [api, kind, query])
  const options = useClassData(load, inBank)
  const operation = useClassOperation(onUpdate)
  const isSet = kind.endsWith('_SET')
  const items = [...selected.keys()]

  function changeKind(event) {
    setKind(event.target.value)
    setQuery('')
    setSelected(new Map())
  }

  function select(option) {
    setSelected((current) => {
      const updated = isSet ? new Map(current) : new Map()
      if (current.has(option.id)) updated.delete(option.id)
      else updated.set(option.id, option)
      return updated
    })
  }

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const input = new FormData(form)
    const payload = { assignmentType: kind, title: input.get('title'), dueAt: readVietnamDate(input.get('dueAt')) }
    if (isSet) payload.itemIds = items
    else if (kind === 'EXAM') payload.examId = items[0]
    else payload.generated = generatedData(input)
    const result = await operation.operate(() => api.createAssignment(classroomId, payload), 'Đã giao bài cho lớp.')
    if (result) {
      form.reset()
      setSelected(new Map())
      setQuery('')
    }
  }

  return <form className={styles.fields} onSubmit={submit}>
    <h3>Giao bài mới</h3>
    <div className={styles.inlineForm}>
      <label>Tên bài<input name="title" maxLength={200} required /></label>
      <label>Hạn nộp theo giờ Việt Nam<input name="dueAt" type="datetime-local" required /></label>
      <label>Loại bài<select name="kind" value={kind} onChange={changeKind}>
        {Object.entries(assignmentKinds).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
      </select></label>
    </div>
    {inBank ? <fieldset className={styles.fields}>
      <legend>{isSet ? 'Chọn mục học' : 'Chọn đề đã đăng'}</legend>
      <label>Tìm trong kho<input value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} /></label>
      <ClassFeedback error={options.error} loading={!options.error && options.value === null} />
      {options.value?.length === 0 && <p>Không tìm thấy dữ liệu.</p>}
      <div className={styles.choices}>
        {options.value?.map((item) => <label key={item.id}>
          <input type={isSet ? 'checkbox' : 'radio'} name={isSet ? undefined : 'exam'} checked={selected.has(item.id)}
            onChange={() => select(item)} /> {item.label} · {item.level_code}
        </label>)}
      </div>
      {selected.size > 0 && <p>Đã chọn {Array.from(selected.values()).map((item) => item.label).join(', ')}</p>}
    </fieldset> : <GeneratedFields />}
    <button type="submit" disabled={operation.pending || (inBank && items.length === 0)}>Giao cho học viên</button>
    <ClassFeedback error={operation.error} notice={operation.notice} />
  </form>
}
