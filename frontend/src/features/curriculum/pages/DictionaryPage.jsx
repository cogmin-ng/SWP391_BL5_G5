import { useCallback, useDeferredValue, useState } from 'react'
import { AudioClip, Examples, Feedback, Field, Japanese, LevelField, Loading } from '../components/Layout.jsx'
import { ReportForm } from '../components/ReportForm.jsx'
import { StrokeDiagram } from '../components/StrokeDiagram.jsx'
import { hashQuery, mediaPath, useCommand, useRead } from '../model/useCurriculum.js'
import styles from '../Curriculum.module.css'

export function DictionaryPage({ api, session }) {
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState('')
  const [type, setType] = useState('')
  const [topic, setTopic] = useState(() => hashQuery().get('topicId') ?? '')
  const [selected, setSelected] = useState(() => hashQuery().get('itemId') ?? '')
  const term = useDeferredValue(query)
  const topics = useRead(useCallback((signal) => api.topics({ levelCode: level }, signal), [api, level]))
  const items = useRead(useCallback((signal) => api.items(
    { q: term, levelCode: level, type, topicId: topic }, signal,
  ), [api, term, level, type, topic]))
  const readDetails = useCallback((signal) => api.item(selected, signal), [api, selected])
  const details = useRead(selected ? readDetails : null)
  const recommendation = topics.data?.find((row) => row.item_count > 0 && row.percent < 100)
  const showProgress = session?.role === 'LEARNER'

  return (
    <>
      <header className={styles.heading}><h2>Tra cứu Nhật ngữ</h2><p>Tìm kanji và từ theo chữ Nhật, kana, romaji hoặc nghĩa tiếng Việt.</p></header>
      <div className={styles.columns}>
        <section className={styles.panel}>
          <Field label="Từ khóa"><input value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} placeholder="Ví dụ 学, gakkou, học" /></Field>
          <div className={styles.inline}>
            <LevelField value={level} all onChange={({ target }) => { setLevel(target.value); setTopic('') }} />
            <Field label="Loại mục">
              <select value={type} onChange={({ target }) => setType(target.value)}>
                <option value="">Tất cả</option><option value="KANJI">Kanji</option><option value="WORD">Từ vựng</option>
              </select>
            </Field>
            <Field label="Chủ đề">
              <select value={topic} onChange={({ target }) => setTopic(target.value)}>
                <option value="">Tất cả</option>
                {topics.data?.map((row) => <option key={row.topic_id} value={row.topic_id}>{row.level_code} · {row.topic_name}{showProgress ? ` (${row.percent}%)` : ''}</option>)}
              </select>
            </Field>
          </div>
          <Loading state={topics} />
          {showProgress && recommendation && <p className={styles.muted}>Chủ đề nên học tiếp: {recommendation.topic_name}</p>}
          <Loading state={items} empty="Không tìm thấy mục phù hợp." />
          <ul className={styles.results}>
            {items.data?.map((item) => (
              <li key={item.item_id}>
                <button className={styles.entry} type="button" aria-pressed={String(item.item_id) === String(selected)}
                  onClick={() => setSelected(item.item_id)}>
                  <Japanese text={item.item_text} />
                  <span>{item.meanings?.join(', ') || item.reading || item.han_viet}</span>
                  <small>{item.level_code}{showProgress ? ` · ${item.mastery_level}/5` : ''}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel}>
          <Loading state={details} />
          {!selected && <p className={styles.empty}>Chọn một mục để xem nghĩa và phát âm.</p>}
          {details.data && <DictionaryDetail key={details.data.item_id} item={details.data} api={api} session={session} onSelect={setSelected} />}
        </section>
      </div>
    </>
  )
}

function DictionaryDetail({ item, api, session, onSelect }) {
  const stroke = mediaPath(item.stroke_svg_key)
  return (
    <>
      <h3 className={styles.glyph}><Japanese text={session?.showFurigana === false ? item.item_text : item.furigana || item.item_text} /></h3>
      {item.reading && <p className={styles.reading}><Japanese text={item.reading} /></p>}
      <p>{item.meanings?.join(', ') || 'Chưa có nghĩa tiếng Việt.'}</p>
      {!item.meaning_vi_verified && <small className={styles.muted}>Nghĩa tiếng Việt chưa kiểm</small>}
      <dl className={styles.facts}>
        <dt>Cấp</dt><dd>{item.level_code} · {item.topic_name}</dd>
        {item.onyomi && <><dt>Âm on</dt><dd><Japanese text={item.onyomi} /></dd></>}
        {item.kunyomi && <><dt>Âm kun</dt><dd><Japanese text={item.kunyomi} /></dd></>}
        {item.han_viet && session?.showHanViet !== false && <><dt>Âm Hán-Việt</dt><dd>{item.han_viet}</dd></>}
        {item.radical && <><dt>Bộ thủ</dt><dd><Japanese text={item.radical} /></dd></>}
        {item.stroke_count && <><dt>Số nét</dt><dd>{item.stroke_count}</dd></>}
        {item.part_of_speech && <><dt>Từ loại</dt><dd>{item.part_of_speech}</dd></>}
        {session?.role === 'LEARNER' && <><dt>Mức thuộc</dt><dd>{item.mastery_level}/5</dd></>}
      </dl>
      {stroke && <StrokeDiagram url={stroke} glyph={item.item_text} />}
      {session?.soundEnabled !== false && <AudioClip mediaKey={item.audio_key} />}
      {item.mnemonic && <p>Mẹo nhớ: {item.mnemonic}</p>}
      <Examples entries={item.examples} />
      {item.related_words?.length > 0 && <div className={styles.form}>
        <h3>Từ thường gặp</h3>
        <div className={styles.inline}>{item.related_words.map((word) => (
          <button type="button" key={word.item_id} onClick={() => onSelect(word.item_id)}><Japanese text={word.item_text} /></button>
        ))}</div>
      </div>}
      {session?.role === 'LEARNER' && (
        <>
          <a className={styles.button} href={`#writing?itemId=${item.item_id}&kind=${item.item_type}`}>Luyện viết mục này</a>
          <ReportForm api={api} target="ITEM" targetId={item.item_id} />
        </>
      )}
    </>
  )
}

export function ResourcesPage({ api, session }) {
  const [level, setLevel] = useState('')
  const resources = useRead(useCallback((signal) => api.resources({ levelCode: level }, signal), [api, level]))
  const command = useCommand()
  const editor = session?.role === 'CONTENT_MANAGER'

  return (
    <>
      <header className={styles.heading}><h2>Tài nguyên tham khảo</h2></header>
      <section className={styles.panel}>
        <LevelField value={level} all onChange={({ target }) => setLevel(target.value)} />
        <Loading state={resources} empty="Chưa có tài nguyên ở cấp này." />
        <Feedback command={command} />
        <ul className={styles.rows}>{resources.data?.map((row) => (
          <li className={styles.article} key={row.resource_id}>
            <strong><a href={row.url} target="_blank" rel="noreferrer">{row.title}</a></strong>
            <span>{row.level_code} · Nguồn {row.source}</span>
            {editor && <button type="button" disabled={command.busy} onClick={async () => {
              if (!window.confirm('Gỡ tài nguyên này?')) return
              if (await command.run(() => api.deleteResource(row.resource_id), 'Đã gỡ tài nguyên.')) resources.reload()
            }}>Gỡ tài nguyên</button>}
          </li>
        ))}</ul>
      </section>
      {editor && <form className={styles.panel} onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        const body = Object.fromEntries(new FormData(form))
        if (await command.run(() => api.createResource(body), 'Đã thêm tài nguyên.')) { form.reset(); resources.reload() }
      }}>
        <h3>Thêm tài nguyên</h3>
        <LevelField name="levelCode" />
        <Field label="Tên tài nguyên"><input name="title" maxLength={150} required /></Field>
        <Field label="Liên kết HTTPS"><input name="url" type="url" maxLength={500} required /></Field>
        <Field label="Nguồn"><input name="source" maxLength={300} required /></Field>
        <button type="submit" disabled={command.busy}>Lưu tài nguyên</button>
      </form>}
    </>
  )
}
