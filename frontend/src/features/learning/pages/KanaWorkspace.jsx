import styles from '../KanaWorkspace.module.css'
import { ApiExplorer } from '../components/ApiExplorer.jsx'
import { KanaDetail } from '../components/KanaDetail.jsx'
import { KanaGrid } from '../components/KanaGrid.jsx'
import { groupLabels, scriptLabels } from '../model/kanaLabels.js'
import { useKana } from '../model/useKana.js'

const scripts = ['HIRAGANA', 'KATAKANA']
const groups = ['BASIC', 'VOICED', 'COMBO']

export function KanaWorkspace({ api }) {
  const kana = useKana(api)

  function chooseGlyph(glyph) {
    kana.setChoice(glyph)
    if (window.matchMedia('(max-width: 48rem)').matches) {
      const detail = document.getElementById('chi-tiet')
      detail?.focus({ preventScroll: true })
      detail?.scrollIntoView({ block: 'start' })
    }
  }

  return (
    <>
      <section className="hero" aria-labelledby="page-title">
        <div className="hero-copy">
          <p className="hero-section">Nhập môn tiếng Nhật</p>
          <h1 id="page-title">Bảng chữ Kana</h1>
          <p>Tra cứu Hiragana, Katakana và thử viết từng chữ.</p>
        </div>
        <div className="hero-letters" aria-hidden="true" lang="ja">
          <span>あ</span><span>ア</span>
        </div>
      </section>
      <div className={styles['workspace']} id="bang-chu">
        <section className={styles['panel']} aria-labelledby="chart-title">
          <div className={styles['chart-top']}>
            <div role="group" aria-label="Bảng chữ" className={styles['script-switch']}>
              {scripts.map((script) => (
                <button
                  key={script}
                  type="button"
                  aria-pressed={kana.script === script}
                  onClick={() => kana.changeScript(script)}
                >
                  <span lang="ja" aria-hidden="true">{script === 'HIRAGANA' ? 'あ' : 'ア'}</span>
                  {scriptLabels[script]}
                </button>
              ))}
            </div>
            <div className={styles['filter-row']}>
              <div role="group" aria-label="Nhóm âm" className={styles['group-switch']}>
                {groups.map((group) => (
                  <button
                    key={group}
                    type="button"
                    aria-pressed={kana.group === group}
                    onClick={() => kana.changeGroup(group)}
                  >
                    {groupLabels[group]}
                  </button>
                ))}
              </div>
              <label className={styles['search']}>
                <span className="sr-only">Tìm theo chữ hoặc romaji</span>
                <span className={styles['search-icon']} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Tìm chữ hoặc romaji"
                  maxLength={64}
                  value={kana.query}
                  onChange={(event) => kana.setQuery(event.target.value)}
                />
              </label>
            </div>
          </div>
          <div className={styles['chart-main']}>
            <div className={styles['chart-caption']}>
              <h2 id="chart-title">{scriptLabels[kana.script]} <span>{groupLabels[kana.group].toLowerCase()}</span></h2>
              <p aria-live="polite">{kana.list.data ? `${kana.list.data.total} chữ` : ''}</p>
            </div>
            {kana.list.loading && <p className={styles['empty-state']} role="status">Đang tải bảng chữ…</p>}
            {kana.list.error && (
              <div className={styles['empty-state']}>
                <p role="alert">{kana.list.error}</p>
                <button type="button" className={styles['plain-button']} onClick={kana.retryList}>Thử lại</button>
              </div>
            )}
            {kana.list.data?.total === 0 && (
              <div className={styles['empty-state']}>
                <p>Không tìm thấy chữ phù hợp trong nhóm này.</p>
                <button type="button" className={styles['plain-button']} onClick={() => kana.setQuery('')}>Xóa tìm kiếm</button>
              </div>
            )}
            {kana.items.length > 0 && (
              <KanaGrid items={kana.items} group={kana.group} selected={kana.glyph} onSelect={chooseGlyph} />
            )}
          </div>
        </section>
        <KanaDetail
          glyph={kana.glyph}
          item={kana.detail.data}
          loading={kana.detail.loading}
          error={kana.detail.error}
          onRetry={kana.retryDetail}
        />
      </div>
      <ApiExplorer api={api} listPath={kana.listPath} glyph={kana.glyph} />
    </>
  )
}
