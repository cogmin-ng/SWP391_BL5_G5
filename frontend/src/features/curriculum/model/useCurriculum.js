import { useEffect, useState } from 'react'

const fallback = 'Không kết nối được với API nội dung.'

export function useRead(load) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!load) return undefined
    const abort = new AbortController()
    load(abort.signal).then(
      (response) => {
        if (!abort.signal.aborted) {
          setResult({ load, version, data: response.body, error: response.ok ? '' : response.body?.message || fallback })
        }
      },
      () => {
        if (!abort.signal.aborted) setResult({ load, version, data: null, error: fallback })
      },
    )
    return () => abort.abort()
  }, [load, version])

  const settled = result?.load === load && result.version === version
  return {
    data: settled && !result.error ? result.data : null,
    error: settled ? result.error : '',
    busy: Boolean(load && !settled),
    reload: () => setVersion((n) => n + 1),
  }
}

export function useCommand() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function run(action, success) {
    if (busy) return null
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await action()
      if (!response.ok) {
        setError(response.body?.message || 'Thao tác thất bại.')
        return null
      }
      if (success) setMessage(success)
      return response.body ?? {}
    } catch {
      setError(fallback)
      return null
    } finally {
      setBusy(false)
    }
  }

  return { run, busy, error, message }
}

export function hashQuery() {
  return new URLSearchParams(window.location.hash.split('?').at(1) ?? '')
}

export function mediaPath(key) {
  if (!key) return null
  if (/^\/learning-audio\/[\w-]+\.mp3$/i.test(key)) return key
  if (/^\/api\/v1\/curriculum\/media\/[0-9a-f-]{36}$/.test(key)) return key
  if (!/^[\w./-]+$/.test(key) || key.includes('..') || key.startsWith('/')) return null
  const path = key.split('/').map(encodeURIComponent).join('/')
  return path.startsWith('kanjivg/') ? `/kana-strokes/${path.split('/').at(-1)}` : `/media/${path}`
}

export const sections = {
  VOCABULARY: 'Từ vựng và chữ',
  GRAMMAR_READING: 'Ngữ pháp và đọc hiểu',
  LISTENING: 'Nghe',
}
