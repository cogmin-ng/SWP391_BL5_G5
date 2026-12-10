import { useState } from 'react'
import { formValues, useAccountMutation } from '../model/accountState.js'
import { AccountFeedback } from './AccountFeedback.jsx'
import { GoogleSignIn } from './GoogleSignIn.jsx'
import styles from '../account.module.css'

function PasswordInput({ label = 'Mật khẩu', name = 'password', current = false }) {
  return (
    <label>
      {label}
      <input name={name} type="password" required autoComplete={current ? 'current-password' : 'new-password'}
        minLength={current ? undefined : 8} maxLength={72} />
    </label>
  )
}

export function PasswordForm({ api, onSessionChange, mandatory = false }) {
  const response = useAccountMutation()
  return (
    <section className={styles.panel}>
      <h2>{mandatory ? 'Đổi mật khẩu lần đầu' : 'Đổi mật khẩu'}</h2>
      {mandatory && <p>Dùng mật khẩu tạm để đặt mật khẩu mới trước khi vào hệ thống.</p>}
      <form onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const values = formValues(event)
        response.send(() => api.changePassword(values), (session) => {
          form.reset()
          onSessionChange(session)
        }, 'Đã đổi mật khẩu.')
      }}>
        <PasswordInput label="Mật khẩu hiện tại" name="currentPassword" current />
        <PasswordInput label="Mật khẩu mới" />
        <button disabled={response.pending}>Đổi mật khẩu</button>
      </form>
      <AccountFeedback resource={response} />
    </section>
  )
}

function CredentialsForm({ api, mode, onSessionChange }) {
  const result = useAccountMutation()
  const signup = mode === 'register'
  return (
    <>
      <form onSubmit={(event) => {
        event.preventDefault()
        const values = formValues(event)
        result.send(() => api[mode](values), onSessionChange)
      }}>
        {signup && <label>Họ và tên<input name="fullName" autoComplete="name" required maxLength={100} /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <PasswordInput current={!signup} />
        {signup && <p className={styles.hint}>Mật khẩu có ít nhất 8 ký tự, gồm chữ và số.</p>}
        <button disabled={result.pending}>{signup ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
      </form>
      <AccountFeedback resource={result} />
    </>
  )
}

function ResetPassword({ api, onExit }) {
  const [email, setEmail] = useState('')
  const sent = useAccountMutation()
  const reset = useAccountMutation()
  return (
    <>
      <form onSubmit={(event) => {
        event.preventDefault()
        const data = formValues(event)
        sent.send(() => api.forgot(data), () => setEmail(data.email), 'Nếu địa chỉ hợp lệ, hệ thống sẽ gửi mã OTP.')
      }}>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <button disabled={sent.pending}>{email ? 'Gửi lại mã OTP' : 'Gửi mã OTP'}</button>
      </form>
      <AccountFeedback resource={sent} />
      {email && (
        <form onSubmit={(event) => {
          event.preventDefault()
          const data = formValues(event)
          reset.send(() => api.reset({ ...data, email }), onExit)
        }}>
          <p className={styles.hint}>Mã có 6 chữ số và hiệu lực 10 phút.</p>
          <label>Mã OTP<input name="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} /></label>
          <PasswordInput label="Mật khẩu mới" />
          <button disabled={reset.pending}>Đặt lại mật khẩu</button>
        </form>
      )}
      <AccountFeedback resource={reset} />
    </>
  )
}

const modes = { login: 'Đăng nhập', register: 'Đăng ký', reset: 'Quên mật khẩu' }
export function SignIn({ api, onSessionChange }) {
  const [mode, setMode] = useState('login')
  const [reset, setReset] = useState(false)
  return (
    <section className={styles.panel} aria-labelledby="account-sign-in">
      <h2 id="account-sign-in">{modes[mode]}</h2>
      <nav className={styles.controls} aria-label="Tài khoản">
        {Object.entries(modes).map(([key, title]) => (
          <button key={key} type="button" className={styles.secondary} aria-pressed={mode === key}
            onClick={() => { setMode(key); setReset(false) }}>{title}</button>
        ))}
      </nav>
      {reset && <p role="status" className={styles.message}>Đã đặt lại mật khẩu. Đăng nhập bằng mật khẩu mới.</p>}
      {mode === 'reset' ? <ResetPassword api={api} onExit={() => { setMode('login'); setReset(true) }} /> : (
        <CredentialsForm key={mode} api={api} mode={mode} onSessionChange={onSessionChange} />
      )}
      {mode === 'login' && <GoogleSignIn api={api} onSessionChange={onSessionChange} />}
    </section>
  )
}
