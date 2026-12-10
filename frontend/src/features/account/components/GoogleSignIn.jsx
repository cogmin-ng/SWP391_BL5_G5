import { useEffect, useRef, useState } from 'react'
import { AccountFeedback } from './AccountFeedback.jsx'
import { useAccountData, useAccountMutation } from '../model/accountState.js'
import styles from '../account.module.css'

let scriptTask
function loadGoogleClient() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  scriptTask ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => resolve(window.google.accounts.id)
    script.onerror = () => {
      script.remove()
      reject(new Error('Không tải được dịch vụ đăng nhập Google.'))
    }
    document.head.append(script)
  }).catch((error) => {
    scriptTask = undefined
    throw error
  })
  return scriptTask
}

export function GoogleSignIn({ api, onSessionChange }) {
  const config = useAccountData(api.config)
  const result = useAccountMutation()
  const button = useRef(null)
  const [scriptError, setScriptError] = useState('')
  const handler = useRef(null)
  useEffect(() => {
    handler.current = (credential) => result.send(() => api.google({ credential }), onSessionChange)
  }, [api, onSessionChange, result])

  const clientId = config.data?.googleClientId
  const nonce = config.data?.nonce
  useEffect(() => {
    if (!clientId || !nonce) return
    let active = true
    loadGoogleClient().then((client) => {
      if (!active || !button.current) return
      client.initialize({ client_id: clientId, nonce, callback: ({ credential }) => handler.current?.(credential) })
      client.renderButton(button.current, { type: 'standard', theme: 'outline', text: 'continue_with', locale: 'vi' })
    }).catch((error) => {
      if (active) setScriptError(error.message)
    })
    return () => { active = false }
  }, [clientId, nonce])

  if (!clientId) return null
  return (
    <div className={styles.google}>
      <div ref={button} />
      <AccountFeedback resource={result} />
      {scriptError && <p className={styles.error} role="alert">{scriptError}</p>}
    </div>
  )
}
