import { useCallback, useState } from 'react'
import { ClassFeedback } from '../components/ClassFeedback.jsx'
import { displayDate, teacherStatuses, useClassData, useClassOperation } from '../model/classWorkspace.js'
import styles from '../styles/classes.module.css'

function directoryUrl(channel) {
  if (!channel) return ''
  if (/^[^\s:@]+@[^\s:@]+\.[^\s:@]+$/.test(channel)) return `mailto:${channel}`
  try {
    const parsed = new URL(channel)
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol) ? parsed.href : ''
  } catch {
    return ''
  }
}

function Directory({ api }) {
  const [query, setQuery] = useState({ region: '', specialty: '' })
  const load = useCallback((signal) => api.teachers(query, signal), [api, query])
  const directory = useClassData(load)

  function filter(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setQuery({ region: String(form.get('region')).trim(), specialty: String(form.get('specialty')).trim() })
  }

  return <article className={styles.panel}>
    <h2>Tìm giáo viên</h2>
    <form className={styles.inlineForm} onSubmit={filter}>
      <label>Khu vực<input name="region" maxLength={100} /></label>
      <label>Chuyên môn<input name="specialty" maxLength={200} /></label>
      <button type="submit">Tìm</button>
    </form>
    <ClassFeedback error={directory.error} loading={!directory.error && directory.value === null} />
    {directory.value?.length === 0 && <p>Chưa có giáo viên phù hợp.</p>}
    <div className={styles.grid}>
      {directory.value?.map((teacher) => <details className={styles.card} key={teacher.teacher_id}>
        <summary>{teacher.full_name} · {teacher.specialty}</summary>
        <p>Khu vực {teacher.region}</p>
        {teacher.experience && <p>{teacher.experience}</p>}
        {teacher.certificate && <p>Chứng chỉ {teacher.certificate}</p>}
        {directoryUrl(teacher.contact_channel)
          ? <a href={directoryUrl(teacher.contact_channel)} target="_blank" rel="noreferrer">Liên hệ giáo viên</a>
          : teacher.contact_channel && <p>Liên hệ {teacher.contact_channel}</p>}
      </details>)}
    </div>
  </article>
}

function ApplicationForm({ api, onUpdate }) {
  const status = useClassOperation(onUpdate)
  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const input = new FormData(form)
    const result = await status.operate(() => api.apply({
      experience: input.get('experience'),
      certificate: input.get('certificate'),
      specialty: input.get('specialty'),
      region: input.get('region'),
      contactChannel: input.get('contact'),
      experiencePublic: input.has('experiencePublic'),
      certificatePublic: input.has('certificatePublic'),
      contactPublic: input.has('contactPublic'),
    }), 'Đã gửi đơn giáo viên.')
    if (result) form.reset()
  }

  return <form className={styles.fields} onSubmit={submit}>
    <h3>Nộp đơn giáo viên</h3>
    <label>Kinh nghiệm<textarea name="experience" rows={3} maxLength={2000} required /></label>
    <label>Chứng chỉ<input name="certificate" maxLength={200} /></label>
    <label>Chuyên môn<input name="specialty" maxLength={200} required /></label>
    <label>Khu vực<input name="region" maxLength={100} required /></label>
    <label>Kênh liên hệ<input name="contact" maxLength={300} required /></label>
    <fieldset className={styles.checks}>
      <legend>Thông tin bạn chọn hiển thị công khai</legend>
      <p>Tên, khu vực và chuyên môn sẽ hiện khi hồ sơ được duyệt.</p>
      <label><input type="checkbox" name="experiencePublic" /> Kinh nghiệm</label>
      <label><input type="checkbox" name="certificatePublic" /> Chứng chỉ</label>
      <label><input type="checkbox" name="contactPublic" /> Kênh liên hệ</label>
    </fieldset>
    <button disabled={status.pending} type="submit">Gửi đơn</button>
    <ClassFeedback error={status.error} notice={status.notice} />
  </form>
}

function ApplicationRow({ api, application, admin, onUpdate }) {
  const status = useClassOperation(onUpdate)
  const actions = {
    PENDING: admin ? [['APPROVE', 'Duyệt'], ['REJECT', 'Từ chối']] : [['WITHDRAW', 'Rút đơn']],
    APPROVED: admin ? [['SUSPEND', 'Tạm ngưng']] : [],
    SUSPENDED: admin ? [['RESTORE', 'Khôi phục']] : [],
  }
  const [reason, setReason] = useState('')
  const available = actions[application.status] ?? []

  return <article className={styles.card}>
    <h3>{admin ? application.full_name : application.specialty}</h3>
    <p><strong>{teacherStatuses[application.status]}</strong> · {displayDate(application.submitted_at)}</p>
    <p>{application.experience}</p>
    {admin && <p>{application.region} · {application.specialty} · {application.contact_channel}</p>}
    {application.certificate && <p>{application.certificate}</p>}
    {application.decision_reason && <p>Lý do {application.decision_reason}</p>}
    {admin && application.previous_rejection_reason && <p>Lý do từ chối lần trước {application.previous_rejection_reason}</p>}
    {admin && available.some(([action]) => action === 'REJECT' || action === 'SUSPEND')
      && <label>Lý do từ chối hoặc tạm ngưng<textarea maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>}
    <div className={styles.actions}>
      {available.map(([action, label]) => <button type="button" key={action} disabled={status.pending
        || (['REJECT', 'SUSPEND'].includes(action) && !reason.trim())}
        onClick={() => status.operate(() => api.decide(application.application_id, { action, reason }), 'Đã lưu quyết định.')}>
        {label}
      </button>)}
    </div>
    <ClassFeedback error={status.error} notice={status.notice} />
  </article>
}

function Applications({ api, admin }) {
  const [state, setState] = useState(admin ? 'PENDING' : '')
  const load = useCallback((signal) => api.applications(state, signal), [api, state])
  const data = useClassData(load)
  const [notice, setNotice] = useState('')
  function refreshed() {
    data.reload()
    setNotice('Đã cập nhật danh sách đơn.')
  }
  const hasOpen = data.value?.some((application) => ['PENDING', 'APPROVED', 'SUSPENDED'].includes(application.status))

  return <article className={styles.panel}>
    <h2>{admin ? 'Duyệt và quản lý giáo viên' : 'Đơn giáo viên của tôi'}</h2>
    {admin && <label>Trạng thái<select value={state} onChange={(event) => setState(event.target.value)}>
      <option value="">Tất cả</option>
      {Object.entries(teacherStatuses).map(([code, label]) => <option value={code} key={code}>{label}</option>)}
    </select></label>}
    <ClassFeedback error={data.error} notice={notice} loading={!data.error && data.value === null} />
    {data.value?.length === 0 && <p>Chưa có đơn trong danh sách này.</p>}
    <div className={styles.grid}>
      {data.value?.map((application) => <ApplicationRow key={application.application_id} api={api} application={application}
        admin={admin} onUpdate={refreshed} />)}
    </div>
    {!admin && data.value && !hasOpen && <ApplicationForm api={api} onUpdate={refreshed} />}
  </article>
}

export function TeachersPage({ api, session }) {
  const admin = session?.role === 'ADMIN'
  return <section className={styles.workspace} aria-labelledby="teachers-heading">
    <header>
      <h1 id="teachers-heading">Giáo viên tiếng Nhật</h1>
      <p>Tìm hồ sơ theo khu vực và chuyên môn hoặc theo dõi đơn đăng ký của bạn.</p>
    </header>
    <Directory api={api} />
    {(session?.role === 'LEARNER' || admin) && <Applications api={api} admin={admin} />}
    {!session && <p><a href="#account">Đăng nhập</a> để nộp và theo dõi đơn giáo viên.</p>}
  </section>
}
