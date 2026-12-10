import { AdminWorkspace } from '../components/AdminWorkspace.jsx'
import { FeedbackInbox, NotificationInbox } from '../components/Inbox.jsx'
import { PendingDeletion, Profile } from '../components/Profile.jsx'
import { PasswordForm, SignIn } from '../components/SignIn.jsx'
import styles from '../account.module.css'

export function AccountWorkspace({ api, onSessionChange, session, section = 'account' }) {
  return (
    <div className={styles.page}>
      {!session ? <SignIn api={api} onSessionChange={onSessionChange} /> :
        session.status === 'PENDING_DELETION' ? <PendingDeletion api={api} onSessionChange={onSessionChange} /> :
          session.mustChangePassword ? <PasswordForm api={api} onSessionChange={onSessionChange} mandatory /> :
            section === 'administration' && session.role === 'ADMIN' ? <AdminWorkspace api={api} session={session} /> :
              section === 'notifications' ? <NotificationInbox api={api} /> : (
                <>
                  <Profile api={api} session={session} onSessionChange={onSessionChange} />
                  <div className={styles.grid}>
                    <NotificationInbox api={api} />
                    <FeedbackInbox api={api} manager={session.role === 'CONTENT_MANAGER'} />
                  </div>
                </>
              )}
    </div>
  )
}
