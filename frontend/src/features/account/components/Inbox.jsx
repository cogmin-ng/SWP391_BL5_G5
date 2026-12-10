import { dateLabel, formValues, useAccountData, useAccountMutation } from '../model/accountState.js'
import { AccountFeedback } from './AccountFeedback.jsx'
import styles from '../account.module.css'

export function NotificationInbox({ api }) {
  const notifications = useAccountData(api.notifications)
  const action = useAccountMutation()
  return (
    <section className={styles.panel}>
      <h2>Thông báo</h2>
      <AccountFeedback resource={notifications} />
      <AccountFeedback resource={action} />
      {notifications.data?.length === 0 && <p className={styles.hint}>Bạn chưa có thông báo.</p>}
      <ul className={styles.entries}>
        {notifications.data?.map((entry) => (
          <li key={entry.id}>
            <p>{entry.message}</p>
            <p className={styles.hint}>{dateLabel(entry.createdAt)} · {entry.readAt ? 'Đã đọc' : 'Chưa đọc'}</p>
            <div className={styles.controls}>
              {entry.linkPath?.startsWith('/#/') && <a href={entry.linkPath}>Xem chi tiết</a>}
              {!entry.readAt && (
                <button className={styles.secondary} type="button" disabled={action.pending}
                  onClick={() => action.send(() => api.readNotification(entry.id), notifications.refresh)}>Đánh dấu đã đọc</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function HandleFeedback({ entry, api, refresh }) {
  const action = useAccountMutation()
  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      const values = formValues(event)
      action.send(() => api.handleFeedback(entry.id, values), refresh, 'Đã xử lý góp ý.')
    }}>
      <label>Ghi chú xử lý<textarea name="note" required maxLength={1000} rows={2} /></label>
      <label>Kết quả<select name="status"><option value="RESOLVED">Đã xử lý</option><option value="DISMISSED">Bỏ qua</option></select></label>
      <button disabled={action.pending}>Gửi kết quả</button>
      <AccountFeedback resource={action} />
    </form>
  )
}

const feedbackLabels = { OPEN: 'Đang chờ', RESOLVED: 'Đã xử lý', DISMISSED: 'Đã bỏ qua' }
export function FeedbackInbox({ api, manager }) {
  const reports = useAccountData(api.feedback)
  const result = useAccountMutation()
  return (
    <section className={styles.panel}>
      <h2>{manager ? 'Hàng chờ góp ý' : 'Góp ý chung'}</h2>
      <form onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const values = formValues(event)
        result.send(() => api.sendFeedback(values), () => { form.reset(); reports.refresh() }, 'Đã gửi góp ý.')
      }}>
        <label>Nội dung góp ý<textarea name="description" required maxLength={1000} rows={3} /></label>
        <button disabled={result.pending}>Gửi góp ý</button>
      </form>
      <AccountFeedback resource={result} />
      <AccountFeedback resource={reports} />
      <ul className={styles.entries}>
        {reports.data?.map((entry) => (
          <li key={entry.id}>
            <p>{entry.description}</p>
            <p className={styles.hint}>{feedbackLabels[entry.status]} · {dateLabel(entry.createdAt)}</p>
            {entry.handlerNote && <p>{entry.handlerNote}</p>}
            {manager && entry.status === 'OPEN' && <HandleFeedback entry={entry} api={api} refresh={reports.refresh} />}
          </li>
        ))}
      </ul>
      {reports.data?.length === 0 && <p className={styles.hint}>Chưa có góp ý.</p>}
    </section>
  )
}
