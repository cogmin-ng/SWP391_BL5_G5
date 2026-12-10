import { useState } from 'react'
import { formValues, roleLabels, useAccountMutation } from '../model/accountState.js'
import { AccountFeedback } from './AccountFeedback.jsx'
import { PasswordForm } from './SignIn.jsx'
import styles from '../account.module.css'

function readAvatar(file) {
  if (!file || !['image/png', 'image/jpeg'].includes(file.type) || file.size > 2 * 1024 * 1024) {
    return Promise.reject(new Error('Chọn ảnh JPG hoặc PNG, dung lượng tối đa 2 MB.'))
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => resolve(String(reader.result).split(',')[1]), { once: true })
    reader.addEventListener('error', () => reject(new Error('Không đọc được ảnh đã chọn.')), { once: true })
    reader.readAsDataURL(file)
  })
}

function AvatarForm({ api, session, onSessionChange }) {
  const result = useAccountMutation()
  const [revision, setRevision] = useState(0)
  const updated = (data) => { onSessionChange(data); setRevision((value) => value + 1) }

  return (
    <section className={styles.panel}>
      <h2>Ảnh đại diện</h2>
      {session.avatarUrl && <img className={styles.avatar} src={`${session.avatarUrl}?v=${revision}`} alt="Ảnh đại diện hiện tại" />}
      <form onSubmit={(event) => {
        event.preventDefault()
        const file = new FormData(event.currentTarget).get('avatar')
        result.send(async () => api.setAvatar({ content: await readAvatar(file) }), updated, 'Đã cập nhật ảnh.')
      }}>
        <label>Chọn ảnh JPG hoặc PNG<input type="file" name="avatar" accept="image/jpeg,image/png" required /></label>
        <div className={styles.controls}>
          <button disabled={result.pending}>Lưu ảnh</button>
          {session.avatarUrl && (
            <button className={styles.secondary} type="button" disabled={result.pending}
              onClick={() => result.send(api.removeAvatar, updated, 'Đã xóa ảnh.')}>Xóa ảnh</button>
          )}
        </div>
      </form>
      <AccountFeedback resource={result} />
    </section>
  )
}

function LearningSettings({ api, session, onSessionChange }) {
  const result = useAccountMutation()
  return (
    <section className={styles.panel}>
      <h2>{session.currentLevel ? 'Hồ sơ và cài đặt học' : 'Thiết lập cấp học'}</h2>
      <p className={styles.hint}>{session.email} · {session.emailVerified ? 'Email đã xác minh' : 'Email chưa xác minh'}</p>
      <form onSubmit={(event) => {
        event.preventDefault()
        const values = formValues(event)
        result.send(() => api.saveProfile({
          fullName: values.fullName,
          currentLevel: values.currentLevel,
          dailyGoal: Number(values.dailyGoal),
          writingGrid: values.writingGrid,
          showFurigana: values.showFurigana === 'on',
          showHanViet: values.showHanViet === 'on',
          showStrokeHint: values.showStrokeHint === 'on',
          soundEnabled: values.soundEnabled === 'on',
        }), onSessionChange, 'Đã lưu cài đặt.')
      }}>
        <label>Họ và tên<input name="fullName" autoComplete="name" required maxLength={100} defaultValue={session.fullName} /></label>
        <div className={styles.fields}>
          <label>Cấp đang học
            <select name="currentLevel" defaultValue={session.currentLevel ?? 'INTRO'}>
              <option value="INTRO">Nhập môn</option>
              <option value="N5">JLPT N5</option>
              <option value="N4">JLPT N4</option>
            </select>
          </label>
          <label>Mục tiêu mỗi ngày
            <input name="dailyGoal" type="number" min={1} max={20} defaultValue={session.dailyGoal} required />
          </label>
          <label>Lưới viết
            <select name="writingGrid" defaultValue={session.writingGrid}>
              <option value="CROSS">Kẻ chữ thập</option>
              <option value="PLAIN">Không kẻ chữ thập</option>
            </select>
          </label>
        </div>
        <fieldset className={styles.checks}>
          <legend>Hỗ trợ học</legend>
          <label><input type="checkbox" name="showFurigana" defaultChecked={session.showFurigana} />Hiện furigana</label>
          <label><input type="checkbox" name="showHanViet" defaultChecked={session.showHanViet} />Hiện âm Hán–Việt</label>
          <label><input type="checkbox" name="showStrokeHint" defaultChecked={session.showStrokeHint} />Hiện gợi ý nét</label>
          <label><input type="checkbox" name="soundEnabled" defaultChecked={session.soundEnabled} />Bật âm thanh</label>
        </fieldset>
        <button disabled={result.pending}>Lưu cài đặt</button>
      </form>
      <AccountFeedback resource={result} />
    </section>
  )
}

function AccountPrivacy({ api, onSessionChange }) {
  const result = useAccountMutation()
  const [confirmed, setConfirmed] = useState(false)
  return (
    <section className={styles.panel}>
      <h2>Dữ liệu cá nhân</h2>
      <div className={styles.controls}>
        <a className={styles.actionLink} href={api.exportUrl}>Tải dữ liệu JSON</a>
        <button type="button" className={styles.secondary} disabled={result.pending}
          onClick={() => setConfirmed(!confirmed)}>{confirmed ? 'Quay lại' : 'Yêu cầu xóa tài khoản'}</button>
      </div>
      {confirmed && (
        <div>
          <p>Tài khoản sẽ được xóa sau 30 ngày. Bạn có thể đăng nhập lại để hủy trước thời hạn.</p>
          <button className={styles.danger} type="button" disabled={result.pending}
            onClick={() => result.send(api.requestDeletion, () => onSessionChange(null))}>Gửi yêu cầu xóa</button>
        </div>
      )}
      <AccountFeedback resource={result} />
    </section>
  )
}

export function PendingDeletion({ api, onSessionChange }) {
  const result = useAccountMutation()
  return (
    <section className={styles.panel}>
      <h2>Tài khoản đang chờ xóa</h2>
      <p>Bạn có thể hủy yêu cầu trong 30 ngày kể từ ngày gửi yêu cầu.</p>
      <div className={styles.controls}>
        <button type="button" disabled={result.pending}
          onClick={() => result.send(api.cancelDeletion, onSessionChange, 'Đã hủy yêu cầu xóa.')}>Hủy yêu cầu xóa</button>
        <button className={styles.secondary} type="button" disabled={result.pending}
          onClick={() => result.send(api.logout, () => onSessionChange(null))}>Giữ yêu cầu và đăng xuất</button>
      </div>
      <AccountFeedback resource={result} />
    </section>
  )
}

export function Profile({ api, session, onSessionChange }) {
  const result = useAccountMutation()
  return (
    <>
      <div className={styles.panel}>
        <p>{session.fullName} · {session.teacher ? 'Giáo viên' : roleLabels[session.role]}</p>
        <button className={styles.secondary} type="button" disabled={result.pending}
          onClick={() => result.send(api.logout, () => onSessionChange(null))}>Đăng xuất</button>
        <AccountFeedback resource={result} />
      </div>
      <div className={styles.grid}>
        <LearningSettings api={api} session={session} onSessionChange={onSessionChange} />
        <AvatarForm api={api} session={session} onSessionChange={onSessionChange} />
        <PasswordForm api={api} onSessionChange={onSessionChange} />
        <AccountPrivacy api={api} onSessionChange={onSessionChange} />
      </div>
    </>
  )
}
