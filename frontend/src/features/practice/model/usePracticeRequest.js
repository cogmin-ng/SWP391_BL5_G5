import { useEffect, useState } from 'react'

export function usePracticeRequest(load) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    const operation = new AbortController()
    load(operation.signal).then((response) => {
      if (!operation.signal.aborted) setResult({ load, ...response })
    }).catch(() => {
      if (!operation.signal.aborted) setResult({ load, ok: false, body: null })
    })
    return () => operation.abort()
  }, [load])

  if (result?.load !== load) return { loading: true }
  if (!result.ok) return { error: result.body?.message ?? 'Không tải được dữ liệu. Vui lòng thử lại.' }
  return { data: result.body }
}
