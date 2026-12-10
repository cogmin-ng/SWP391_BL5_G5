import { useEffect, useState } from 'react'

export const teacherStatuses = {
  PENDING: 'Đang chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Bị từ chối',
  WITHDRAWN: 'Đã rút',
  SUSPENDED: 'Tạm ngưng',
}

export const submissionStatuses = {
  NOT_STARTED: 'Chưa làm',
  IN_PROGRESS: 'Đang làm',
  SUBMITTED: 'Đã nộp',
  MISSED: 'Bỏ lỡ',
}

export const assignmentKinds = {
  KANA_SET: 'Bộ kana',
  KANJI_SET: 'Bộ kanji',
  GRAMMAR_SET: 'Bộ ngữ pháp',
  EXAM: 'Đề JLPT trong kho',
  GENERATED_EXAM: 'Đề JLPT sinh tự động',
}

const formatDate = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
})

export function displayDate(date) {
  return date ? formatDate.format(new Date(date)) : ''
}

export function readVietnamDate(input) {
  return input ? `${input}:00+07:00` : ''
}

export function responseError(result) {
  return result.body?.message || `Máy chủ trả về HTTP ${result.status}.`
}

export function useClassData(load, active = true) {
  const [state, setState] = useState(null)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    load(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setState(result.ok ? { load, value: result.body, error: '' } : { load, value: null, error: responseError(result) })
      }
    }).catch(() => {
      if (!controller.signal.aborted) setState({ load, value: null, error: 'Không kết nối được với máy chủ.' })
    })
    return () => controller.abort()
  }, [active, load, version])
  const current = active && state?.load === load ? state : { value: null, error: '' }
  return { ...current, reload: () => setVersion((current) => current + 1) }
}

export function useClassOperation(onUpdate) {
  const [status, setStatus] = useState({ pending: false, error: '', notice: '' })
  async function operate(request, notice) {
    setStatus({ pending: true, error: '', notice: '' })
    try {
      const result = await request()
      if (!result.ok) {
        setStatus({ pending: false, error: responseError(result), notice: '' })
        return null
      }
      onUpdate?.(result.body)
      setStatus({ pending: false, error: '', notice })
      return result.body ?? true
    } catch {
      setStatus({ pending: false, error: 'Không kết nối được với máy chủ.', notice: '' })
      return null
    }
  }
  return { ...status, operate }
}
