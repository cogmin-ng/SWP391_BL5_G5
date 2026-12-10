import styles from '../account.module.css'

export function AccountFeedback({ resource }) {
  return (
    <>
      {resource.pending && <p className={styles.message} role="status">Đang xử lý…</p>}
      {resource.error && <p className={styles.error} role="alert">{resource.error}</p>}
      {resource.success && <p className={styles.message} role="status">{resource.success}</p>}
    </>
  )
}
