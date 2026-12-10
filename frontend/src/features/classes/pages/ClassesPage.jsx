import { useCallback, useState } from 'react'
import { ClassAssignments } from '../components/ClassAssignments.jsx'
import { ClassFeedback } from '../components/ClassFeedback.jsx'
import { TeamQuiz } from '../components/TeamQuiz.jsx'
import { useClassData, useClassOperation } from '../model/classWorkspace.js'
import styles from '../styles/classes.module.css'

function ClassIntake({ api, teacher, onChoice }) {
  const operation = useClassOperation(onChoice)

  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (data.has('joinCode')) {
      operation.operate(() => api.join({ joinCode: data.get('joinCode'), consent: data.has('consent') }), 'Đã tham gia lớp.')
    } else {
      operation.operate(() => api.createClassroom({ className: data.get('className'), description: data.get('description') }), 'Đã tạo lớp.')
    }
  }

  return <section className={styles.panel}>
    <h2>Tham gia lớp</h2>
    <form className={styles.fields} onSubmit={submit}>
      <p id="class-data-notice">Giáo viên lớp này sẽ thấy bài làm, kết quả, số ngày học liên tiếp và tỷ lệ thuộc của bạn ở cấp đang học.</p>
      <label>Mã lớp<input name="joinCode" required minLength={6} maxLength={6} pattern="[a-zA-Z0-9]{6}" autoCapitalize="characters" /></label>
      <label className={styles.checkLine}><input type="checkbox" name="consent" required aria-describedby="class-data-notice" />
        Tôi đồng ý chia sẻ dữ liệu trên với giáo viên của lớp.</label>
      <button type="submit" disabled={operation.pending}>Vào lớp</button>
    </form>
    {teacher && <form className={styles.fields} onSubmit={submit}>
      <h3>Tạo lớp mới</h3>
      <label>Tên lớp<input name="className" maxLength={100} required /></label>
      <label>Mô tả<textarea name="description" rows={2} maxLength={500} /></label>
      <button type="submit" disabled={operation.pending}>Tạo lớp</button>
    </form>}
    <ClassFeedback error={operation.error} notice={operation.notice} />
  </section>
}

function ClassMember({ api, classroomId, member, onUpdate }) {
  const operation = useClassOperation(onUpdate)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const labels = {
    ACTIVE: 'Đang học',
    LEFT: 'Đã rời lớp',
    REMOVED: member.is_blocked ? 'Đã rời lớp · Đang bị chặn' : 'Đã rời lớp · Đã bỏ chặn',
  }
  return <li className={styles.card}>
    <strong>{member.full_name}</strong>
    <p>{labels[member.status]} · {member.current_streak} ngày liên tiếp · {member.level_percent}% thuộc</p>
    {member.status === 'ACTIVE' && <div className={styles.actions}>
      <button type="button" onClick={() => setConfirmRemove(!confirmRemove)}>{confirmRemove ? 'Hủy' : 'Xóa khỏi lớp'}</button>
      {confirmRemove && <button type="button" disabled={operation.pending} onClick={() => operation.operate(() =>
        api.changeMember(classroomId, member.learner_id, 'REMOVE'), 'Đã đưa học viên ra khỏi lớp.')}>Xác nhận xóa</button>}
    </div>}
    {member.is_blocked && <button type="button" disabled={operation.pending} onClick={() => operation.operate(() =>
      api.changeMember(classroomId, member.learner_id, 'UNBLOCK'), 'Đã bỏ chặn học viên.')}>Bỏ chặn</button>}
    <ClassFeedback error={operation.error} notice={operation.notice} />
  </li>
}

function ClassSettings({ api, classroom, onUpdate, onLeave }) {
  const operation = useClassOperation(onUpdate)
  const leaveOperation = useClassOperation(onLeave)
  const [confirmAction, setConfirmAction] = useState('')
  const classroomId = classroom.classroom_id
  const active = classroom.status === 'ACTIVE'
  function save(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    operation.operate(() => api.changeClassroom(classroomId, {
      action: 'EDIT', className: data.get('className'), description: data.get('description'),
    }), 'Đã cập nhật lớp.')
  }

  return <section className={styles.panel}>
    <h2>{classroom.class_name}</h2>
    <p>{active ? 'Đang hoạt động' : 'Đã lưu trữ'}</p>
    {classroom.description && <p>{classroom.description}</p>}
    {classroom.is_owner ? <>
      <p>Mã tham gia <strong className={styles.joinCode}>{classroom.join_code}</strong></p>
      <div className={styles.actions}>
        <button type="button" disabled={operation.pending} onClick={() => operation.operate(
          () => api.changeClassroom(classroomId, { action: 'ROTATE_CODE' }), 'Đã cấp mã mới.',
        )}>Đổi mã tham gia</button>
        {active
          ? <button type="button" onClick={() => setConfirmAction(confirmAction ? '' : 'ARCHIVE')}>Lưu trữ lớp</button>
          : <button type="button" disabled={operation.pending} onClick={() => operation.operate(
            () => api.changeClassroom(classroomId, { action: 'RESTORE' }), 'Đã khôi phục lớp.',
          )}>Khôi phục lớp</button>}
        {confirmAction === 'ARCHIVE' && <button type="button" disabled={operation.pending} onClick={async () => {
          const updated = await operation.operate(() => api.changeClassroom(classroomId, { action: 'ARCHIVE' }), 'Đã lưu trữ lớp.')
          if (updated) setConfirmAction('')
        }}>Lưu trữ và đóng các bài đang mở</button>}
      </div>
      <details>
        <summary>Sửa thông tin lớp</summary>
        <form className={styles.fields} onSubmit={save}>
          <label>Tên lớp<input name="className" required maxLength={100} defaultValue={classroom.class_name} /></label>
          <label>Mô tả<textarea name="description" maxLength={500} rows={2} defaultValue={classroom.description ?? ''} /></label>
          <button type="submit" disabled={operation.pending}>Lưu thay đổi</button>
        </form>
      </details>
    </> : <div className={styles.actions}>
      <button type="button" onClick={() => setConfirmAction(confirmAction ? '' : 'LEAVE')}>Rời lớp</button>
      {confirmAction === 'LEAVE' && <button type="button" disabled={leaveOperation.pending} onClick={() =>
        leaveOperation.operate(() => api.leave(classroomId), 'Đã rời lớp.')}>Xác nhận rời lớp</button>}
    </div>}
    <ClassFeedback error={operation.error || leaveOperation.error} notice={operation.notice || leaveOperation.notice} />
  </section>
}

function ClassroomDetail({ api, classroomId, refreshList, leave, highlightedAssignment }) {
  const load = useCallback((signal) => api.classroom(classroomId, signal), [api, classroomId])
  const detail = useClassData(load)
  function refresh() {
    detail.reload()
    refreshList()
  }
  const classroom = detail.value
  if (!classroom) return <ClassFeedback error={detail.error} loading={!detail.error} />

  return <>
    <ClassSettings api={api} classroom={classroom} onUpdate={refresh} onLeave={leave} />
    {classroom.is_owner && <details className={styles.panel}>
      <summary>Thành viên lớp ({classroom.members?.length ?? 0})</summary>
      <ul className={styles.grid}>{classroom.members?.map((member) => <ClassMember api={api} key={member.learner_id}
        member={member} classroomId={classroomId} onUpdate={refresh} />)}</ul>
    </details>}
    <ClassAssignments api={api} classroom={classroom} onUpdate={refresh} highlightedAssignment={highlightedAssignment} />
  </>
}

function LearnerClasses({ api, session, routeParams }) {
  const [chosen, setChosen] = useState(null)
  const selected = chosen ?? Number(routeParams?.get('classroomId'))
  const highlightedAssignment = Number(routeParams?.get('assignmentId'))
  const load = useCallback((signal) => api.classes(signal), [api])
  const classes = useClassData(load)
  const rows = classes.value ?? []
  const owned = rows.filter((classroom) => classroom.is_owner)

  function newClass(classroom) {
    classes.reload()
    setChosen(classroom.classroom_id)
  }

  function leftClass() {
    setChosen(0)
    classes.reload()
  }

  return <>
    <ClassIntake api={api} teacher={session.teacher} onChoice={newClass} />
    {session.teacher && <TeamQuiz api={api} />}
    <section className={styles.panel}>
      <h2>Lớp học của tôi</h2>
      {session.teacher && <p>{owned.length} lớp sở hữu · {owned.reduce((sum, row) => sum + row.member_count, 0)} học viên ·
        {' '}{owned.reduce((sum, row) => sum + row.open_assignments, 0)} bài đang mở ·
        {' '}{owned.reduce((sum, row) => sum + row.pending_submissions, 0)} bài chưa nộp</p>}
      <ClassFeedback error={classes.error} loading={!classes.error && classes.value === null} />
      {classes.value?.length === 0 && <p>Bạn chưa tham gia lớp nào.</p>}
      <div className={styles.grid}>
        {rows.map((classroom) => <article className={styles.card} key={classroom.classroom_id}>
          <h3>{classroom.class_name}</h3>
          <p>{classroom.is_owner ? 'Lớp bạn phụ trách' : classroom.teacher_name}
            {' · '}{classroom.status === 'ACTIVE' ? 'Đang mở' : 'Đã lưu trữ'}</p>
          <p>{classroom.member_count} học viên · {classroom.open_assignments} bài đang mở</p>
          <button type="button" aria-pressed={selected === classroom.classroom_id} onClick={() => setChosen(classroom.classroom_id)}>
            Xem lớp
          </button>
        </article>)}
      </div>
    </section>
    {selected > 0 && <ClassroomDetail key={selected} api={api} classroomId={selected} refreshList={classes.reload} leave={leftClass}
      highlightedAssignment={highlightedAssignment} />}
  </>
}

export function ClassesPage({ api, session, routeParams }) {
  return <section className={styles.workspace} aria-labelledby="classroom-heading">
    <header><h1 id="classroom-heading">Lớp học</h1><p>Tham gia lớp, theo dõi bài giao và xem kết quả.</p></header>
    {session?.role === 'LEARNER'
      ? <LearnerClasses api={api} session={session} routeParams={routeParams} />
      : <p>{!session ? <><a href="#account">Đăng nhập</a> để tham gia lớp học.</> : 'Khu vực lớp học dành cho người học và giáo viên.'}</p>}
  </section>
}
