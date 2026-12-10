import styles from '../KanaWorkspace.module.css'
export function KanaGrid({ items, group, selected, onSelect }) {
  const rows = new Map()
  for (const item of items) {
    const row = rows.get(item.row)
    if (row) row.push(item)
    else rows.set(item.row, [item])
  }
  const columns = group === 'COMBO' ? ['a', 'u', 'o'] : ['a', 'i', 'u', 'e', 'o']

  return (
    <table className={styles['kana-grid']} aria-label="Bảng Kana theo hàng và cột">
      <thead>
        <tr>
          <th scope="col" className={styles['row-index']}>Hàng</th>
          {columns.map((column) => <th scope="col" key={column}>{column}</th>)}
        </tr>
      </thead>
      <tbody>
        {[...rows.entries()].sort(([a], [b]) => a - b).map(([row, entries]) => {
          const cells = new Map(entries.map((item) => [item.column, item]))
          return (
            <tr key={row}>
              <th scope="row" className={styles['row-index']}>{row.toString().padStart(2, '0')}</th>
              {columns.map((column, index) => {
                const item = cells.get(index + 1)
                return (
                  <td key={column}>
                    {item ? (
                      <button
                        type="button"
                        className={styles['kana-cell']}
                        aria-pressed={selected === item.glyph}
                        onClick={() => onSelect(item.glyph)}
                      >
                        <span lang="ja">{item.glyph}</span>
                        <span>{item.romaji}</span>
                      </button>
                    ) : (
                      <span className={styles['kana-gap']} aria-hidden="true" />
                    )}
                  </td>
                )
              })}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
