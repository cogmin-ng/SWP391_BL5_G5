import { useState } from 'react'
import styles from './Practice.module.css'

const pronunciation = [
  { name: 'Trường âm', description: 'Giữ nguyên âm thêm một nhịp.', examples: [['おばさん', 'aunt'], ['おばあさん', 'grandmother']] },
  { name: 'Âm ngắt っ', description: 'Dừng một nhịp ngắn trước phụ âm kế tiếp.', examples: [['きて', 'kite'], ['きって', 'kitte']] },
  { name: 'Âm mũi ん', description: 'Đếm ん là một nhịp riêng dù cách phát âm đổi theo âm sau.', examples: [['ほん', 'hon'], ['ほんや', 'honya']] },
]

function filePath(name) {
  return '/learning-audio/lesson-' + name + '.mp3'
}

export function PronunciationPage() {
  const [clip, setClip] = useState(() => Math.random() < 0.5 ? 0 : 1)
  const [picked, setPicked] = useState(null)
  const pair = pronunciation[0].examples
  return (
    <section className={styles.page} aria-labelledby="pronunciation-title">
      <h1 id="pronunciation-title">Phát âm tiếng Nhật</h1>
      <div className={styles.pronunciationGrid}>
        {pronunciation.map((topic) => <article key={topic.name} className={styles.panel}>
          <h2>{topic.name}</h2>
          <p>{topic.description}</p>
          {topic.examples.map(([word, name]) => <div key={word} className={styles.audioExample}>
            <strong lang="ja">{word}</strong>
            <audio controls preload="none" aria-label={'Nghe ' + word} src={filePath(name)} />
          </div>)}
        </article>)}
      </div>
      <section className={styles.panel}>
        <h2>Nghe và phân biệt trường âm</h2>
        <audio key={clip} controls preload="none" aria-label="Âm thanh câu luyện" src={filePath(pair[clip][1])} />
        <div className={styles.controls}>
          {pair.map(([word], index) => <button key={word} type="button" disabled={picked !== null} lang="ja" onClick={() => setPicked(index)}>{word}</button>)}
          {picked !== null && <button type="button" onClick={() => { setClip((value) => 1 - value); setPicked(null) }}>Nghe câu tiếp theo</button>}
        </div>
        {picked !== null && <p role="status">{picked === clip ? 'Đúng rồi.' : 'Đáp án đúng là ' + pair[clip][0] + '.'}</p>}
      </section>
    </section>
  )
}
