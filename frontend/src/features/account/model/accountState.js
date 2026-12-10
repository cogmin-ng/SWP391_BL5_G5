import { useEffect, useState } from 'react'

export function accountResponse(response) {
  if (!response.ok) {
    throw new Error(response.body?.message ?? 'Không thể hoàn tất. Vui lòng thử lại.')
  }
  return response.body
}

export function formValues(event) {
  return Object.fromEntries(new FormData(event.currentTarget))
}

export function useAccountMutation() {
  const [feedback, setFeedback] = useState({ pending: false, error: '', success: '' })

  async function send(request, after, success = '') {
    setFeedback({ pending: true, error: '', success: '' })
    try {
      const data = accountResponse(await request())
      after?.(data)
      setFeedback({ pending: false, error: '', success })
    } catch (error) {
      setFeedback({ pending: false, error: error.message, success: '' })
    }
  }

  return { ...feedback, send }
}

export function useAccountData(load) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
      .then(accountResponse)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ load, version, data, error: '' })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ load, version, data: null, error: error.message })
      })
    return () => controller.abort()
  }, [load, version])

  const current = result?.load === load && result.version === version ? result : null
  return {
    pending: !current,
    data: current?.data ?? null,
    error: current?.error ?? '',
    refresh: () => setVersion((currentVersion) => currentVersion + 1),
  }
}

const vietnamTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
})

export function dateLabel(value) {
  return value ? vietnamTime.format(new Date(value)) : '—'
}

export const roleLabels = { LEARNER: 'Học viên', CONTENT_MANAGER: 'Biên tập viên', ADMIN: 'Quản trị viên' }
export const statusLabels = { ACTIVE: 'Hoạt động', INACTIVE: 'Vô hiệu hóa', PENDING_DELETION: 'Chờ xóa', DELETED: 'Đã xóa' }
