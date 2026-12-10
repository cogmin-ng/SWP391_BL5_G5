import { useCallback, useState } from 'react'
import { dateLabel, formValues, roleLabels, statusLabels, useAccountData, useAccountMutation } from '../model/accountState.js'
import { AccountFeedback } from './AccountFeedback.jsx'
import styles from '../account.module.css'

const metrics = {
  learners: 'Học viên', teachers: 'Giáo viên', contentManagers: 'Biên tập viên', admins: 'Quản trị viên',
  pendingApplications: 'Đơn giáo viên đang chờ', pendingReview: 'Nội dung chưa hậu kiểm',
  openReports: 'Báo lỗi đang mở', activeLearnersToday: 'Học viên hoạt động hôm nay',
}

const actionLabels = {
  CREATE_ACCOUNT: 'Tạo tài khoản', DEACTIVATE: 'Vô hiệu hóa', REACTIVATE: 'Kích hoạt lại', UNLOCK: 'Mở khóa',
  APPROVE: 'Duyệt', REJECT: 'Từ chối', SUSPEND: 'Tạm ngưng', RESTORE: 'Khôi phục',
  PUBLISH: 'Đăng', MARK_REVIEWED: 'Đánh dấu đã kiểm', TAKE_DOWN: 'Gỡ nội dung', ARCHIVE: 'Lưu trữ',
}

function AdminDashboard({ api }) {
  const read = useAccountData(api.adminDashboard)
  return (
    <section className={styles.panel}>
      <h2>Tổng quan quản trị</h2>
      <AccountFeedback resource={read} />
      {read.data && (
        <dl className={styles.metrics}>
          {Object.entries(metrics).map(([key, label]) => (
            <div key={key}><dt>{label}</dt><dd>{read.data[key] ?? 0}</dd></div>
          ))}
        </dl>
      )}
      <div className={styles.controls}><a href="#/teachers">Xét đơn giáo viên</a><a href="#/moderation">Hậu kiểm nội dung</a></div>
    </section>
  )
}

function CreateStaff({ api, afterCreate }) {
  const action = useAccountMutation()
  return (
    <section className={styles.panel}>
      <h2>Tạo tài khoản nhân sự</h2>
      <form onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const values = formValues(event)
        action.send(() => api.addStaff(values), () => { form.reset(); afterCreate() }, 'Đã tạo tài khoản. Người dùng cần đổi mật khẩu lần đầu.')
      }}>
        <label>Họ và tên<input name="fullName" required maxLength={100} /></label>
        <label>Email<input name="email" type="email" required maxLength={254} /></label>
        <label>Mật khẩu tạm<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></label>
        <label>Vai trò<select name="role">
          <option value="CONTENT_MANAGER">Biên tập viên</option><option value="ADMIN">Quản trị viên</option>
        </select></label>
        <button disabled={action.pending}>Tạo tài khoản</button>
      </form>
      <AccountFeedback resource={action} />
    </section>
  )
}

function AccountAction({ account, api, onChange, viewer }) {
  const action = useAccountMutation()
  const options = []
  if (account.status === 'ACTIVE' && account.userId !== viewer.userId) options.push('DEACTIVATE')
  if (account.status === 'INACTIVE') options.push('REACTIVATE')
  if (account.locked) options.push('UNLOCK')
  if (options.length === 0) return null
  return (
    <details className={styles.rowAction}>
      <summary>Thao tác</summary>
      <form onSubmit={(event) => {
        event.preventDefault()
        const data = formValues(event)
        action.send(() => api.actOnAccount(account.userId, data), onChange, 'Đã cập nhật tài khoản.')
      }}>
        <label>Chọn thao tác<select name="action">
          {options.map((option) => <option key={option} value={option}>{actionLabels[option]}</option>)}
        </select></label>
        <label>Lý do<input name="reason" required maxLength={1000} /></label>
        <button disabled={action.pending}>Lưu</button>
        <AccountFeedback resource={action} />
      </form>
    </details>
  )
}

function AdminAccounts({ api, session, refreshDashboard }) {
  const [filters, setFilters] = useState({})
  const list = useCallback((signal) => api.accounts(filters, signal), [api, filters])
  const accounts = useAccountData(list)
  const refresh = () => { accounts.refresh(); refreshDashboard() }
  return (
    <div className={styles.grid}>
      <section className={styles.panel}>
        <h2>Tài khoản</h2>
        <form onSubmit={(event) => { event.preventDefault(); setFilters(formValues(event)) }}>
          <div className={styles.fields}>
            <label>Tên hoặc email<input name="q" type="search" maxLength={100} /></label>
            <label>Vai trò<select name="role"><option value="">Tất cả</option>
              {Object.entries(roleLabels).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
            </select></label>
            <label>Trạng thái<select name="status"><option value="">Tất cả</option>
              {Object.entries(statusLabels).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
            </select></label>
          </div>
          <button>Lọc tài khoản</button>
        </form>
        <AccountFeedback resource={accounts} />
        {accounts.data?.length === 0 && <p className={styles.hint}>Không có tài khoản phù hợp.</p>}
        <ul className={styles.entries}>
          {accounts.data?.map((account) => (
            <li key={account.userId}>
              <p><strong>{account.fullName ?? 'Tài khoản đã xóa'}</strong> · {roleLabels[account.role]} · {statusLabels[account.status]}</p>
              <p className={styles.hint}>{account.email ?? '—'}</p>
              {account.lockedUntil && <p className={styles.hint}>Hạn khóa đã ghi nhận {dateLabel(account.lockedUntil)}</p>}
              <AccountAction account={account} api={api} onChange={refresh} viewer={session} />
            </li>
          ))}
        </ul>
      </section>
      <CreateStaff api={api} afterCreate={refresh} />
    </div>
  )
}

function AuditPanel({ api }) {
  const [filters, setFilters] = useState({})
  const list = useCallback((signal) => api.audits(filters, signal), [api, filters])
  const audit = useAccountData(list)
  return (
    <section className={styles.panel}>
      <h2>Nhật ký thao tác</h2>
      <form onSubmit={(event) => { event.preventDefault(); setFilters(formValues(event)) }}>
        <div className={styles.fields}>
          <label>Mã người thao tác<input type="number" name="actorId" min={1} /></label>
          <label>Thao tác<select name="action"><option value="">Tất cả</option>
            {Object.entries(actionLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select></label>
          <label>Từ ngày<input type="date" name="from" /></label>
          <label>Đến ngày<input type="date" name="to" /></label>
        </div>
        <button>Lọc nhật ký</button>
      </form>
      <AccountFeedback resource={audit} />
      {audit.data?.length === 0 && <p className={styles.hint}>Chưa có thao tác phù hợp.</p>}
      <ul className={styles.entries}>
        {audit.data?.map((entry) => {
          const target = entry.targetUserId ?? entry.targetApplicationId ?? entry.targetExamId ??
            entry.targetGrammarVersionId ?? entry.targetQuestionId ?? entry.targetQuestionGroupId
          return (
            <li key={entry.id}>
              <p>{actionLabels[entry.action] ?? entry.action} · {entry.actorName ?? 'Tài khoản đã xóa'} · Đối tượng {target}</p>
              <p className={styles.hint}>{dateLabel(entry.createdAt)} · Mã người thao tác {entry.actorId}</p>
              {entry.reason && <p>{entry.reason}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function AdminWorkspace({ api, session }) {
  const [revision, setRevision] = useState(0)
  return (
    <>
      <AdminDashboard key={revision} api={api} />
      <AdminAccounts api={api} session={session} refreshDashboard={() => setRevision((value) => value + 1)} />
      <AuditPanel api={api} />
    </>
  )
}
