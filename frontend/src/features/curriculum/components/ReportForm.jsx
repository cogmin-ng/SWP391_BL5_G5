import { useState } from 'react'
import { Feedback, Field, Loading } from './Layout.jsx'
import { useCommand } from '../model/useCurriculum.js'
import styles from '../Curriculum.module.css'

export function ReportForm({ api, target, targetId }) {
  const [open, setOpen] = useState(false)
  const command = useCommand()
  return (
    <div className={styles.form}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>Báo lỗi nội dung</button>
      {open && (
        <form className={styles.form} onSubmit={async (event) => {
          event.preventDefault()
          const description = new FormData(event.currentTarget).get('description')
          if (await command.run(() => api.report({ target, targetId, description }), 'Đã gửi báo lỗi.')) setOpen(false)
        }}>
          <Field label="Mô tả lỗi"><textarea name="description" maxLength={1000} required /></Field>
          <button type="submit" disabled={command.busy}>Gửi báo lỗi</button>
        </form>
      )}
      <Feedback command={command} />
    </div>
  )
}

export function ReportQueue({ api, state }) {
  const command = useCommand()

  async function resolve(event, id) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (await command.run(() => api.resolveReport(id, data), 'Đã xử lý và gửi thông báo.')) state.reload()
  }

  return (
    <section className={styles.panel}>
      <h3>Báo lỗi nội dung</h3>
      <Loading state={state} empty="Chưa có báo lỗi thuộc quyền xử lý." />
      <Feedback command={command} />
      <ul className={styles.rows}>
        {state.data?.map((report) => (
          <li key={report.report_id} className={styles.article}>
            <strong>{report.target_label} · {report.status}</strong>
            <p>{report.description}</p>
            {report.status === 'OPEN' ? (
              <form className={styles.form} onSubmit={(event) => resolve(event, report.report_id)}>
                <Field label="Kết quả"><select name="status"><option value="RESOLVED">Đã xử lý</option><option value="DISMISSED">Bác bỏ</option></select></Field>
                <Field label="Ghi chú cho người gửi"><input name="note" maxLength={1000} required /></Field>
                <button type="submit" disabled={command.busy}>Lưu kết quả</button>
              </form>
            ) : <p>{report.handler_note}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}
