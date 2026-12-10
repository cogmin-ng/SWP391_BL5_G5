import { useEffect, useRef, useState } from 'react'

export function useApiExplorer(api) {
  const [result, setResult] = useState(null)
  const active = useRef(null)

  useEffect(() => () => active.current?.abort(), [])

  async function run(path) {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setResult({ kind: 'pending', path })

    try {
      const response = await api.request(path, controller.signal)
      if (!controller.signal.aborted) {
        setResult({ kind: 'response', path, status: response.status, body: response.body })
      }
    } catch {
      if (!controller.signal.aborted) setResult({ kind: 'error', path })
    }
  }

  return { result, run }
}
