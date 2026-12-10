import { useState } from 'react'
import { Feedback, Field } from './Layout.jsx'
import { sections, useCommand } from '../model/useCurriculum.js'
import styles from '../Curriculum.module.css'

const originOptions = [['SELF', 'Tự soạn'], ['AI_ASSISTED', 'AI hỗ trợ'], ['REFERENCE', 'Tham khảo']]
const levelOptions = [['N5', 'N5'], ['N4', 'N4']]
const typeOptions = [['SINGLE_CHOICE', 'Chọn một đáp án'], ['STAR_ORDER', 'Chọn phần đứng ở vị trí ★']]

export function EditorField({ name, label, values, options, type = 'text', required = false, maxLength, min, max, readOnly, value }) {
  const props = { name, required, defaultValue: value ?? values?.[name] ?? '', maxLength, readOnly }
  if (type === 'checkbox') return <Field label={label}><input name={name} type="checkbox" defaultChecked={Boolean(values?.[name])} /></Field>
  if (options) return <Field label={label}><select {...props}>
    {!required && <option value="">Không chọn</option>}
    {options.map(([key, entry]) => <option key={key} value={key}>{entry}</option>)}
  </select></Field>
  if (type === 'textarea') return <Field label={label}><textarea {...props} /></Field>
  return <Field label={label}><input {...props} type={type} min={min} max={max} /></Field>
}

const layouts = {
  'grammar-versions': [
    ['level_code', 'Cấp', 'select', levelOptions], ['item_text', 'Tên điểm ngữ pháp'], ['point_code', 'Mã điểm cố định'],
    ['lesson_no', 'Số thứ tự bài', 'number'], ['structure', 'Cấu trúc'], ['explanation', 'Giải thích', 'textarea'],
  ],
  groups: [
    ['level_code', 'Cấp JLPT', 'select', levelOptions], ['section_code', 'Phần thi', 'select', Object.entries(sections)],
    ['passage', 'Đoạn văn dùng chung', 'textarea'], ['audio_key', 'Khóa tệp MP3'], ['image_key', 'Khóa tệp ảnh'],
  ],
  questions: [
    ['level_code', 'Cấp JLPT', 'select', levelOptions], ['section_code', 'Phần thi', 'select', Object.entries(sections)],
    ['sort_order', 'Số thứ tự trong nhóm hoặc phiên bản', 'number'], ['question_type', 'Dạng câu hỏi', 'select', typeOptions],
    ['prompt', 'Nội dung câu hỏi', 'textarea'], ['audio_key', 'Khóa tệp MP3'], ['image_key', 'Khóa tệp ảnh'],
    ['explanation', 'Giải thích đáp án', 'textarea'],
  ],
  exams: [
    ['level_code', 'Cấp JLPT', 'select', levelOptions], ['exam_type', 'Loại đề', 'select', [['SHORT', 'Rút gọn'], ['FULL', 'Đầy đủ']]],
    ['title', 'Tên đề'], ['vocabulary_minutes', 'Phút · Từ vựng và chữ', 'number'],
    ['grammar_reading_minutes', 'Phút · Ngữ pháp và đọc hiểu', 'number'], ['listening_minutes', 'Phút · Nghe', 'number'],
  ],
}

const optional = new Set(['passage', 'audio_key', 'image_key', 'sort_order', 'explanation'])
const camel = (name) => name.replace(/_(.)/g, (_, letter) => letter.toUpperCase())

function MediaField({ api, name, label, defaultValue, changed }) {
  const [key, setKey] = useState(defaultValue ?? '')
  const command = useCommand()
  const audio = name === 'audio_key'
  async function upload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    changed(true)
    try {
      const result = await command.run(() => api.uploadMedia(file), 'Đã tải tệp.')
      if (result?.key) setKey(result.key)
    } finally {
      changed(false)
    }
  }
  return <div>
    <Field label={label}><input name={name} value={key} maxLength={300} onChange={(event) => setKey(event.target.value)} /></Field>
    <Field label={audio ? 'Tải tệp MP3' : 'Tải ảnh PNG hoặc JPG'}>
      <input type="file" accept={audio ? '.mp3,audio/mpeg' : '.png,.jpg,.jpeg,image/png,image/jpeg'} onChange={upload} disabled={command.busy} />
    </Field>
    <Feedback command={command} />
  </div>
}

export function ContentEditor({ api, kind, draft, parentVersion, data, saved, close }) {
  const command = useCommand()
  const [uploading, setUploading] = useState(0)
  const grammar = kind === 'grammar-versions'
  const question = kind === 'questions'
  const grammarExercise = question && Boolean(parentVersion || draft?.grammar_version_id)
  const exam = kind === 'exams'
  const optionalExplanation = !grammar
  const draftId = draft?.[{ 'grammar-versions': 'grammar_version_id', groups: 'question_group_id', questions: 'question_id', exams: 'exam_id' }[kind]]
  const values = draft ?? {}
  const priorExample = values.examples?.[0]
  const answer = values.correct_option ?? values.options?.find((option) => option.is_correct)?.option_no ?? 1

  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const body = Object.fromEntries([...fields].filter(([field, value]) => value !== '' && !field.startsWith('extra_'))
      .map(([field, value]) => [camel(field), value]))
    if (grammar) {
      if (values.item_id) body.itemId = values.item_id
      const sentenceJa = fields.get('extra_sentence')
      body.examples = sentenceJa ? [{ sentenceJa, meaningVi: fields.get('extra_meaning'),
        source: priorExample?.source ?? 'SELF', sourceRef: priorExample?.source_ref },
      ...(values.examples ?? []).slice(1).map((row) => ({ sentenceJa: row.sentence_ja, meaningVi: row.meaning_vi, source: row.source, sourceRef: row.source_ref }))] : []
    }
    if (question) {
      body.options = [1, 2, 3, 4].map((n) => fields.get(`extra_option_${n}`))
      body.correctOption = fields.get('extra_correct')
      if (grammarExercise) body.grammarVersionId = parentVersion || draft.grammar_version_id
    }
    if (exam) body.questionIds = fields.getAll('extra_question')
    if (await command.run(() => api.saveContent(kind, draftId, body), 'Đã lưu bản soạn.')) saved()
  }

  const hidden = new Set(grammarExercise ? ['level_code', 'section_code'] : [])
  if (grammar && draftId) ['level_code', 'item_text', 'point_code', 'lesson_no'].forEach((field) => hidden.add(field))

  return (
    <form className={styles.panel} onSubmit={save}>
      <div className={styles.subheading}><h3>{draftId ? 'Chỉnh sửa nội dung' : 'Soạn nội dung mới'}</h3><button type="button" onClick={close}>Đóng biểu mẫu</button></div>
      {grammarExercise && <p>Bài tập thuộc phiên bản ngữ pháp #{parentVersion || draft.grammar_version_id}.</p>}
      {layouts[kind].filter(([name]) => !hidden.has(name)).map(([name, label, type, choices]) => (
        ['audio_key', 'image_key'].includes(name) ?
        <MediaField key={name} api={api} name={name} label={label} defaultValue={values[name]}
          changed={(active) => setUploading((count) => count + (active ? 1 : -1))} /> :
        <EditorField key={name} name={name} label={label} values={values} type={type} options={choices} min={1} max={32767}
          required={name === 'explanation' ? !optionalExplanation : !optional.has(name) || (name === 'sort_order' && grammarExercise)} />
      ))}
      {!grammarExercise && !exam && (
        <>
          <EditorField name="source" label="Nguồn" values={values} options={originOptions} required />
          <EditorField name="source_note" label="Ghi rõ nguồn khi chọn Tham khảo" values={values} maxLength={300} />
        </>
      )}
      {grammar && (
        <>
          <EditorField name="extra_sentence" label="Ví dụ có furigana, dạng {漢字|かんじ}" value={priorExample?.sentence_ja} maxLength={500} />
          <EditorField name="extra_meaning" label="Nghĩa tiếng Việt của ví dụ" value={priorExample?.meaning_vi} maxLength={500} />
        </>
      )}
      {question && (
        <>
          {!grammarExercise && <EditorField name="question_group_id" label="Nhóm câu hỏi" values={values}
            options={data.groups.map((group) => [group.question_group_id,
              `#${group.question_group_id} · ${group.level_code} · ${sections[group.section_code]}`])} />}
          {[1, 2, 3, 4].map((n) => <EditorField key={n} name={`extra_option_${n}`} label={`Lựa chọn ${n}`}
            value={values.options?.find((option) => option.option_no === n)?.content} maxLength={500} required />)}
          <EditorField name="extra_correct" label="Lựa chọn đúng" type="number" min={1} max={4} value={answer} required />
        </>
      )}
      {exam && (
        <fieldset className={styles.question}>
          <legend>Chọn câu hỏi theo thứ tự danh sách</legend>
          <p>Chọn bất kỳ câu nào trong nhóm để hệ thống thêm cả nhóm vào đề. Các câu phải cùng cấp với đề.</p>
          {data.questions.filter((entry) => !entry.taken_down_at).map((entry) => (
            <label key={entry.question_id} className={styles.option}>
              <input name="extra_question" type="checkbox" value={entry.question_id} defaultChecked={values.question_ids?.includes(entry.question_id)} />
              {entry.level_code} · {sections[entry.section_code]} · {entry.prompt}
            </label>
          ))}
        </fieldset>
      )}
      <Feedback command={command} />
      <button className={styles.primary} type="submit" disabled={command.busy || uploading > 0}>Lưu nội dung</button>
    </form>
  )
}

const itemFields = [
  ['meaning_en', 'Nghĩa tiếng Anh'], ['han_viet', 'Âm Hán-Việt'], ['onyomi', 'Âm on'], ['kunyomi', 'Âm kun'],
  ['radical', 'Bộ thủ'], ['stroke_count', 'Số nét', 'number'], ['stroke_svg_key', 'Khóa SVG nét'], ['reading', 'Cách đọc'],
  ['furigana', 'Furigana'], ['part_of_speech', 'Từ loại'], ['audio_key', 'Khóa tệp phát âm'], ['mnemonic', 'Mẹo nhớ'],
]
const kanjiFields = new Set(['han_viet', 'onyomi', 'kunyomi', 'radical', 'stroke_count', 'stroke_svg_key', 'mnemonic'])
const wordFields = new Set(['reading', 'furigana', 'part_of_speech'])

export function DictionaryEditor({ api, item, topics, saved }) {
  const command = useCommand()
  const [uploading, setUploading] = useState(false)
  const kanji = item.item_type === 'KANJI'
  const first = item.examples?.[0]

  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const body = Object.fromEntries([...fields].filter(([name]) => !name.startsWith('extra_'))
      .map(([name, value]) => [camel(name), value]))
    body.itemText = item.item_text
    body.itemType = item.item_type
    body.levelCode = item.level_code
    body.verified = fields.has('verified')
    body.meanings = fields.get('extra_meanings').split('\n').map((meaning) => meaning.trim()).filter(Boolean)
    const example = fields.get('extra_sentence')
    body.examples = example ? [{ sentenceJa: example, meaningVi: fields.get('extra_meaning'),
      source: first?.source ?? 'SELF', sourceRef: first?.source_ref },
    ...(item.examples ?? []).slice(1).map((row) => ({ sentenceJa: row.sentence_ja, meaningVi: row.meaning_vi, source: row.source, sourceRef: row.source_ref }))] : []
    if (await command.run(() => api.editItem(item.item_id, body), 'Đã cập nhật và ghi lịch sử.')) saved()
  }

  return (
    <form className={styles.panel} onSubmit={save}>
      <h3>Cập nhật {item.item_text}</h3>
      <EditorField name="topic_id" label="Chủ đề" values={item} options={topics.filter((topic) => topic.level_code === item.level_code)
        .map((topic) => [topic.topic_id, topic.topic_name])} required />
      <EditorField name="extra_meanings" label="Nghĩa tiếng Việt, mỗi dòng một nghĩa" value={item.meanings?.join('\n')} type="textarea" required />
      <EditorField name="verified" label="Đã xác nhận nghĩa tiếng Việt" values={{ verified: item.meaning_vi_verified }} type="checkbox" />
      {itemFields.filter(([name]) => kanji ? !wordFields.has(name) : !kanjiFields.has(name)).map(([name, label, type]) => (
        name === 'audio_key' ? <MediaField key={name} api={api} name={name} label={label} defaultValue={item[name]} changed={setUploading} /> :
        <EditorField key={name} name={name} label={label} type={type} values={item} min={1} max={30}
          required={name === 'stroke_count' || name === 'stroke_svg_key' || name === 'reading'} />
      ))}
      {!kanji && (
        <>
          <EditorField name="extra_sentence" label="Câu ví dụ có furigana" value={first?.sentence_ja} maxLength={500} />
          <EditorField name="extra_meaning" label="Nghĩa tiếng Việt của ví dụ" value={first?.meaning_vi} maxLength={500} />
        </>
      )}
      <Feedback command={command} />
      <button className={styles.primary} type="submit" disabled={command.busy || uploading}>Lưu chỉnh sửa</button>
    </form>
  )
}
