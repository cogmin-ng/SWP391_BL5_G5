import { DictionaryPage, ResourcesPage } from './DictionaryPage.jsx'
import { ContentPage, ModerationPage } from './EditorialPages.jsx'
import { ExamPage, GrammarPage } from './StudyPages.jsx'
import styles from '../Curriculum.module.css'

const pages = {
  dictionary: { Page: DictionaryPage },
  grammar: { Page: GrammarPage, role: 'LEARNER' },
  exams: { Page: ExamPage, role: 'LEARNER' },
  resources: { Page: ResourcesPage, authenticated: true },
  'content-management': { Page: ContentPage, role: 'CONTENT_MANAGER' },
  moderation: { Page: ModerationPage, role: 'ADMIN' },
}

export function CurriculumWorkspace({ api, session, section }) {
  const page = pages[section]
  if (!page) return null
  const { Page, role, authenticated } = page
  const allowed = role ? session?.role === role : !authenticated || Boolean(session)
  return (
    <section className={styles.workspace}>
      {allowed ? <Page key={section} api={api} session={session} /> : (
        <div className={styles.panel}><h2>Cần quyền truy cập</h2><p>Đăng nhập bằng tài khoản có vai trò phù hợp để mở phần này.</p></div>
      )}
    </section>
  )
}
