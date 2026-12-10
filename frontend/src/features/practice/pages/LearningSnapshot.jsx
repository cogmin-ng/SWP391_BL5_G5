import { useCallback, useState } from 'react'
import { usePracticeRequest } from '../model/usePracticeRequest.js'
import styles from './Practice.module.css'

const kindNames = { KANA: 'Kana', KANJI: 'Kanji', WORD: 'Từ vựng', GRAMMAR: 'Ngữ pháp' }
const labels = { HIRAGANA: 'Hiragana', KATAKANA: 'Katakana', STREAK_7: 'Giữ nhịp 7 ngày' }
const clock = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })

function reviewLink(item) {
  if (item.item_type === 'GRAMMAR') return '#grammar?itemId=' + item.item_id
  return '#practice?' + new URLSearchParams({ itemId: item.item_id, kind: item.item_type })
}

export function LearningSnapshot({ api, section }) {
  const load = useCallback((signal) => section === 'review' ? api.queue(signal) : api.dashboard(signal), [api, section])
  const result = usePracticeRequest(load)
  const [days, setDays] = useState(7)
  const title = section === 'review' ? 'Ôn tập hôm nay' : 'Tiến độ học'
  return (
    <section className={styles.page} aria-labelledby="learning-title">
      <h1 id="learning-title">{title}</h1>
      {result.loading && <p role="status">Đang tải dữ liệu học…</p>}
      {result.error && <p className={styles.error} role="alert">{result.error}</p>}
      {result.data && (section === 'review' ? (
        result.data.items.length ? (
          <ul className={styles.tiles}>
            {result.data.items.map((item) => <li key={item.item_id}>
              <a href={reviewLink(item)} lang="ja">{item.item_text}</a>
              <small>{kindNames[item.item_type]} · Mức {item.mastery_level}</small>
            </li>)}
          </ul>
        ) : <p>Chưa có mục đến hạn. Bạn có thể <a href="#practice">luyện mục mới</a>.</p>
      ) : (
        <>
          <Dashboard data={result.data} />
          <section className={styles.panel}>
            <h2>Hoạt động học</h2>
            <label>Khoảng thống kê <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
              {[7, 30, 90].map((value) => <option key={value} value={value}>{value} ngày</option>)}
            </select></label>
            <Activity api={api} days={days} />
          </section>
        </>
      ))}
    </section>
  )
}

function Dashboard({ data }) {
  const stats = data.overview
  return (
    <>
      <dl className={styles.stats}>
        <div><dt>Chuỗi học</dt><dd>{stats.current_streak} ngày</dd><small>Kỷ lục {stats.best_streak} ngày</small></div>
        <div><dt>Mục tiêu hôm nay</dt><dd>{stats.today_completed}/{stats.daily_goal}</dd><small>Mục đã luyện đạt</small></div>
        <div><dt>Đến hạn ôn</dt><dd>{stats.due_total}</dd><a href="#review">Mở hàng đợi</a></div>
        <div><dt>Kinh nghiệm</dt><dd>{stats.total_xp} XP</dd><small>Cấp {stats.learner_level}</small></div>
      </dl>
      <div className={styles.columns}>
        <section className={styles.panel}>
          <h2>Mức thuộc</h2>
          {data.progress.map((entry) => (
            <label key={entry.scope_key} className={styles.progressLine}>
              <span>{labels[entry.label] ?? entry.label} <strong>{entry.percent}%</strong></span>
              <progress value={entry.percent} max="100" />
            </label>
          ))}
          {data.topics[0] && <p>Chủ đề nên học tiếp <a href={'#dictionary?' + new URLSearchParams({ topicId: data.topics[0].topic_id })}>{data.topics[0].topic_name}</a></p>}
        </section>
        <section className={styles.panel}>
          <h2>Bài giao</h2>
          {data.upcoming.length ? <ul>{data.upcoming.map((assignment) => (
            <li key={assignment.assignment_id}><a href="#classes">{assignment.title}</a> · {clock.format(new Date(assignment.due_at))}</li>
          ))}</ul> : <p>Chưa có bài giao đang mở.</p>}
          <h2>Huy hiệu</h2>
          {data.badges.length ? <ul>{data.badges.map((badge) => <li key={badge.badge_code}>{badgeLabel(badge.badge_code)}</li>)}</ul> : <p>Chưa nhận huy hiệu.</p>}
        </section>
      </div>
    </>
  )
}

function badgeLabel(code) {
  if (labels[code]) return labels[code]
  if (code.startsWith('KANA_TABLE:')) return 'Thuộc bảng ' + labels[code.split(':')[1]]
  if (code === 'LEVEL:N5') return 'Hoàn thành N5'
  return 'Hoàn thành chủ đề ' + code.split(':')[1]
}

function Activity({ api, days }) {
  const load = useCallback((signal) => api.activity(days, signal), [api, days])
  const result = usePracticeRequest(load)
  if (result.loading) return <p role="status">Đang tải thống kê…</p>
  if (result.error) return <p role="alert">{result.error}</p>
  const total = result.data.days.reduce((sum, day) => sum + day.attempts, 0)
  const mastered = result.data.days.reduce((sum, day) => sum + day.new_mastered, 0)
  return (
    <>
      <p>{total} lượt luyện và {mastered} mục mới thuộc trong {days} ngày.</p>
      <details>
        <summary>Xem số liệu theo ngày</summary>
        <table className={styles.activity}>
          <thead><tr><th scope="col">Ngày</th><th scope="col">Lượt luyện</th><th scope="col">Mục mới thuộc</th></tr></thead>
          <tbody>{result.data.days.map((day) => <tr key={day.day}>
            <th scope="row">{day.day}</th><td>{day.attempts}</td><td>{day.new_mastered}</td>
          </tr>)}</tbody>
        </table>
      </details>
    </>
  )
}
