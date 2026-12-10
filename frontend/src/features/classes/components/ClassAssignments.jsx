import { useCallback, useState } from 'react'
import { assignmentKinds, displayDate, readVietnamDate, submissionStatuses, useClassData, useClassOperation } from '../model/classWorkspace.js'
import { AssignmentForm } from './AssignmentForm.jsx'
import { ClassFeedback } from './ClassFeedback.jsx'
import styles from '../styles/classes.module.css'

function CommentForm({ api, classroomId, assignmentId, row, reload }) {
  const operation = useClassOperation(reload)
  function save(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    operation.operate(() => api.comment(classroomId, assignmentId, row.learner_id, data.get('comment')), 'Đã lưu nhận xét.')
  }
  return <form className={styles.fields} onSubmit={save}>
    <label>Nhận xét {row.full_name}
      <textarea name="comment" rows={2} maxLength={1000} defaultValue={row.teacher_comment ?? ''} />
    </label>
    <button type="submit" disabled={operation.pending}>Lưu nhận xét</button>
    <ClassFeedback error={operation.error} notice={operation.notice} />
  </form>
}

function Gradebook({ api, classroomId, assignmentId }) {
  const load = useCallback((signal) => api.gradebook(classroomId, assignmentId, signal), [api, classroomId, assignmentId])
  const grades = useClassData(load)
  return <div className={styles.fields}>
    <div className={styles.actions}>
      <button type="button" onClick={grades.reload}>Làm mới bảng điểm</button>
      <a href={api.gradebookCsv(classroomId, assignmentId)}>Xuất CSV</a>
    </div>
    <ClassFeedback error={grades.error} loading={!grades.error && grades.value === null} />
    {grades.value?.length === 0 && <p>Bài này chưa có học viên.</p>}
    {grades.value?.length > 0 && <div className={styles.scroll}><table className={styles.table}>
      <caption>Trạng thái bài làm của từng học viên</caption>
      <thead><tr><th scope="col">Học viên</th><th scope="col">Trạng thái</th><th scope="col">Điểm</th>
        <th scope="col">Tiến độ</th><th scope="col">Nhận xét</th></tr></thead>
      <tbody>{grades.value.map((row) => <tr key={row.learner_id}>
        <th scope="row">{row.full_name}{row.member_status !== 'ACTIVE' && <small>Đã rời lớp</small>}</th>
        <td>{submissionStatuses[row.status]}{row.is_late && <strong> · Trễ</strong>}</td>
        <td>{row.total_score == null ? '—' : `${row.total_score}/180`}</td>
        <td>{row.current_streak} ngày liên tiếp · {row.level_percent}% thuộc</td>
        <td><CommentForm key={row.teacher_comment ?? ''} api={api} classroomId={classroomId} assignmentId={assignmentId}
          row={row} reload={grades.reload} /></td>
      </tr>)}</tbody>
    </table></div>}
  </div>
}

function TeacherAssignment({ api, classroomId, item, reload, autoOpen = false }) {
  const id = item.assignment_id
  const [showGrades, setShowGrades] = useState(autoOpen)
  const [confirmClose, setConfirmClose] = useState(false)
  const operation = useClassOperation(reload)

  function saveDue(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    operation.operate(() => api.changeAssignment(classroomId, id, {
      action: 'DUE_DATE', dueAt: readVietnamDate(data.get('dueAt')),
    }), 'Đã đổi hạn nộp.')
  }

  return <article className={styles.card} id={`assignment-${id}`}>
    <h3>{item.title}</h3>
    <p>{assignmentKinds[item.assignment_type]} · {item.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}</p>
    <p>Hạn nộp {displayDate(item.due_at)}</p>
    {item.status === 'OPEN' && <>
      <form className={styles.inlineForm} onSubmit={saveDue}>
        <label>Hạn mới theo giờ Việt Nam<input name="dueAt" type="datetime-local" required /></label>
        <button type="submit" disabled={operation.pending}>Đổi hạn</button>
      </form>
      <div className={styles.actions}>
        <button type="button" disabled={operation.pending} onClick={() => setConfirmClose(!confirmClose)}>
          {confirmClose ? 'Quay lại' : 'Đóng bài giao'}
        </button>
        {confirmClose && <button type="button" disabled={operation.pending} onClick={() => operation.operate(
          () => api.changeAssignment(classroomId, id, { action: 'CLOSE' }), 'Bài giao đã đóng.',
        )}>Đóng và đánh dấu bài chưa nộp là bỏ lỡ</button>}
      </div>
    </>}
    <ClassFeedback error={operation.error} notice={operation.notice} />
    <button type="button" aria-expanded={showGrades} onClick={() => setShowGrades(!showGrades)}>
      {showGrades ? 'Ẩn bảng điểm' : 'Xem bảng điểm'}
    </button>
    {showGrades && <Gradebook api={api} classroomId={classroomId} assignmentId={id} />}
  </article>
}

function workLink(assignment, item) {
  const id = assignment.assignment_id
  if (assignment.exam_id) return `#exams?assignmentId=${id}&examId=${assignment.exam_id}`
  if (assignment.assignment_type === 'GRAMMAR_SET') return `#grammar?assignmentId=${id}&itemId=${item.item_id}`
  return `#practice?assignmentId=${id}&itemId=${item.item_id}&kind=${assignment.assignment_type}`
}

function LearnerAssignment({ api, classroomId, item, reload }) {
  const operation = useClassOperation(reload)
  const submission = item.submission_status
  const working = item.status === 'OPEN' && ['NOT_STARTED', 'IN_PROGRESS'].includes(submission)

  function change(action, success) {
    operation.operate(() => api.updateSubmission(classroomId, item.assignment_id, action), success)
  }

  return <article className={styles.card} id={`assignment-${item.assignment_id}`}>
    <h3>{item.title}</h3>
    <p>{assignmentKinds[item.assignment_type]} · Hạn nộp {displayDate(item.due_at)}</p>
    <p>{submissionStatuses[submission] ?? (item.status === 'CLOSED' ? 'Đã đóng' : 'Đang mở')}
      {item.is_late && <strong> · Trễ</strong>}</p>
    {item.total_score != null && <p>Điểm luyện tập {item.total_score}/180</p>}
    {item.teacher_comment && <p>Nhận xét của giáo viên {item.teacher_comment}</p>}
    {working && <div className={styles.actions}>
      {submission === 'NOT_STARTED'
        ? <button type="button" disabled={operation.pending} onClick={() => change('START', 'Đã bắt đầu làm bài.')}>Bắt đầu bài</button>
        : <>
          {item.exam_id
            ? <a href={workLink(item)}>Làm đề ở chế độ Thi thử</a>
            : item.items?.map((lesson) => <a href={workLink(item, lesson)} key={lesson.item_id}>Luyện {lesson.item_text}</a>)}
          <button type="button" disabled={operation.pending} onClick={() => change('SUBMIT', 'Đã ghi nhận bài nộp.')}>Kiểm tra và nộp bài</button>
        </>}
    </div>}
    <ClassFeedback error={operation.error} notice={operation.notice} />
  </article>
}

export function ClassAssignments({ api, classroom, onUpdate, highlightedAssignment }) {
  const entries = classroom.assignments ?? []
  const classroomId = classroom.classroom_id
  return <section className={styles.panel} aria-label="Bài giao">
    <h2>Bài giao</h2>
    {classroom.is_owner && classroom.status === 'ACTIVE' && <AssignmentForm api={api} classroomId={classroomId} onUpdate={onUpdate} />}
    {entries.length === 0 && <p>Lớp chưa có bài giao.</p>}
    {entries.map((item) => classroom.is_owner
      ? <TeacherAssignment key={item.assignment_id} api={api} item={item} classroomId={classroomId} reload={onUpdate}
        autoOpen={highlightedAssignment === item.assignment_id} />
      : <LearnerAssignment key={item.assignment_id} api={api} item={item} classroomId={classroomId} reload={onUpdate} />)}
  </section>
}
