import { useEffect, useState, useSyncExternalStore } from 'react'
import { AccountWorkspace, createAccountApi } from '../features/account/index.js'
import { ClassesWorkspace, createClassesApi } from '../features/classes/index.js'
import { CurriculumWorkspace, createCurriculumApi } from '../features/curriculum/index.js'
import { createKanaApi, KanaWorkspace } from '../features/learning/index.js'
import { createPracticeApi, LearningSnapshot, PracticeWorkspace, PronunciationPage } from '../features/practice/index.js'
import { requestJson } from '../shared/api/http.js'
import styles from './App.module.css'

const kanaApi = createKanaApi(requestJson)
const accountApi = createAccountApi(requestJson)
const classesApi = createClassesApi(requestJson)
const curriculumApi = createCurriculumApi(requestJson)
const practiceApi = createPracticeApi(requestJson)
const routes = {
  kana: 'Bảng chữ Kana', dictionary: 'Từ điển', pronunciation: 'Phát âm', teachers: 'Giáo viên',
  dashboard: 'Tiến độ', practice: 'Luyện tập', writing: 'Luyện viết', 'kana-game': 'Trò chơi Kana', review: 'Ôn hôm nay',
  grammar: 'Ngữ pháp', exams: 'Thi JLPT', classes: 'Lớp học', account: 'Tài khoản',
  administration: 'Quản trị', 'content-management': 'Soạn nội dung', moderation: 'Hậu kiểm',
  notifications: 'Thông báo', resources: 'Tài nguyên', sources: 'Nguồn dữ liệu',
}
const openRoutes = ['kana', 'dictionary', 'pronunciation', 'teachers', 'account', 'sources']
const platformRoutes = ['kana', 'pronunciation', 'sources']
const learnerRoutes = ['dashboard', 'review', 'practice', 'writing', 'kana-game', 'grammar', 'exams', 'classes', 'notifications', 'resources']
const writerRoutes = ['content-management', 'resources', 'notifications']
const adminRoutes = ['administration', 'moderation', 'notifications']

function watchHash(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function routeHash() {
  return window.location.hash.slice(1).replace(/^\//, '')
}

function Sources() {
  return <section className={styles.info}>
    <h1>Nguồn dữ liệu và giấy phép</h1>
    <p>Mẫu nét của KanjiVG do Ulrich Apel và các cộng tác viên phát hành theo CC BY-SA 3.0.</p>
    <p><a href="https://kanjivg.tagaini.net/" target="_blank" rel="noreferrer">KanjiVG</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">Giấy phép CC BY-SA 3.0</a></p>
    <p>Âm thanh mẫu tổng hợp bằng Open JTalk với giọng HTS Mei của nhóm MMDAgent, Nagoya Institute of Technology, theo CC BY 3.0.</p>
    <p><a href="https://open-jtalk.sourceforge.net/" target="_blank" rel="noreferrer">Open JTalk</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">Giấy phép CC BY 3.0</a></p>
    <p>Komorebi là dự án luyện tập của SWP391-G6, không liên kết với Japan Foundation, JEES hoặc đơn vị tổ chức kỳ thi JLPT.</p>
  </section>
}

export function App() {
  const hash = useSyncExternalStore(watchHash, routeHash, () => '')
  const [page, search = ''] = hash.split('?')
  const section = Object.hasOwn(routes, page) ? page : 'kana'
  const [session, setSession] = useState(null)
  const [platform, setPlatform] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()
    accountApi.session(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setSession(result.ok && result.body?.userId ? result.body : null)
        setPlatform(result.status === 404 ? 'unavailable' : result.ok || result.status === 401 ? 'ready' : 'unavailable')
      }
    }).catch(() => {
      if (!controller.signal.aborted) setPlatform('unavailable')
    })
    return () => controller.abort()
  }, [])

  const accountBlocked = session && (session.mustChangePassword || session.status === 'PENDING_DELETION')
  const roleRoutes = accountBlocked ? [] : session?.role === 'ADMIN' ? adminRoutes
    : session?.role === 'CONTENT_MANAGER' ? writerRoutes : session?.role === 'LEARNER' ? learnerRoutes : []
  const available = [...openRoutes, ...roleRoutes]
  const navigation = available.filter((key) => !['writing', 'kana-game', 'sources'].includes(key))

  function updateSession(next) {
    setSession(next)
    if (!next) {
      window.location.hash = '#account'
    } else if (next.mustChangePassword || next.status === 'PENDING_DELETION'
      || (next.role === 'LEARNER' && !next.currentLevel)) {
      window.location.hash = '#account'
    }
  }

  function screen() {
    if (section === 'kana') return <KanaWorkspace key={session?.userId ?? 'guest'} api={kanaApi} />
    if (section === 'sources') return <Sources />
    if (section === 'pronunciation') return <PronunciationPage />
    if (platform === 'loading') return <p className={styles.info} role="status">Đang kiểm tra phiên…</p>
    if (platform === 'unavailable' && !platformRoutes.includes(section)) {
      return <section className={styles.info}><h1>{routes[section]}</h1><p>Phần này cần backend chạy với PostgreSQL và profile platform.</p><a href="#kana">Về bảng Kana</a></section>
    }
    if (!available.includes(section)) {
      return <section className={styles.info}><h1>{routes[section]}</h1><p>{session ? 'Tài khoản hiện tại chưa thể mở phần này.' : 'Đăng nhập để lưu và xem tiến độ học.'}</p><a href="#account">Mở tài khoản</a></section>
    }
    const props = { session, section, routeParams: new URLSearchParams(search) }
    if (['account', 'administration', 'notifications'].includes(section)) {
      return <AccountWorkspace api={accountApi} onSessionChange={updateSession} {...props} />
    }
    if (['classes', 'teachers'].includes(section)) return <ClassesWorkspace api={classesApi} {...props} />
    if (['dashboard', 'review'].includes(section)) return <LearningSnapshot api={practiceApi} {...props} />
    if (['practice', 'writing', 'kana-game'].includes(section)) return <PracticeWorkspace api={practiceApi} {...props} />
    return <CurriculumWorkspace api={curriculumApi} {...props} />
  }

  return <>
    <nav className={styles.navigation} aria-label="Các phần trong Komorebi">
      {navigation.map((key) => <a key={key} href={'#' + key} aria-current={key === section ? 'page' : undefined}>
        {key === 'account' && session?.fullName ? session.fullName : routes[key]}
      </a>)}
      <a href="/swagger-ui/index.html" target="_blank" rel="noreferrer">Swagger UI</a>
    </nav>
    <div key={section + '?' + search}>{screen()}</div>
  </>
}
