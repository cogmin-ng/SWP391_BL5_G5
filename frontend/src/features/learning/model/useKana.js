import { useCallback, useEffect, useState } from 'react'
import { kanaDetailPath, kanaListPath } from '../api/kanaApi.js'

function useResource(path, load, delay = 0) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  const key = path === null ? null : `${path}:${version}`

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await load(controller.signal)
        if (controller.signal.aborted) return
        const success = response.ok && response.body !== null
        setResult({
          key,
          data: success ? response.body : null,
          error: success ? null : response.body?.message ?? `Không tải được dữ liệu (HTTP ${response.status}).`,
        })
      } catch {
        if (!controller.signal.aborted) {
          setResult({ key, data: null, error: 'Không kết nối được API. Vui lòng thử lại.' })
        }
      }
    }, delay)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [key, load, delay])

  const current = result?.key === key ? result : null
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: key !== null && current === null,
    retry: () => setVersion((value) => value + 1),
  }
}

export function useKana(api) {
  const [script, setScript] = useState('HIRAGANA')
  const [group, setGroup] = useState('BASIC')
  const [query, setQuery] = useState('')
  const [choice, setChoice] = useState(null)
  const listPath = kanaListPath(script, group, query)
  const loadList = useCallback((signal) => api.list({ script, group, query }, signal), [api, script, group, query])
  const list = useResource(listPath, loadList, query ? 180 : 0)
  const items = list.data?.items ?? []
  const glyph = items.find((item) => item.glyph === choice)?.glyph ?? items[0]?.glyph ?? null
  const loadDetail = useCallback((signal) => api.detail(glyph, signal), [api, glyph])
  const detail = useResource(glyph ? kanaDetailPath(glyph) : null, loadDetail)

  function changeScript(next) {
    if (next !== script) {
      setScript(next)
      setChoice(null)
    }
  }

  function changeGroup(next) {
    if (next !== group) {
      setGroup(next)
      setChoice(null)
    }
  }

  return {
    script, group, query, setQuery, setChoice, changeScript, changeGroup, items, glyph,
    list, detail, listPath, retryList: list.retry, retryDetail: detail.retry,
  }
}
