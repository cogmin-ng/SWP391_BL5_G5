export async function requestJson(path, signal, { method = 'GET', body, responseType = 'json', headers } = {}) {
  const deadline = AbortSignal.timeout(10_000)
  const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', responseType === 'blob' ? '*/*' : 'application/json')
  const isJson = body !== undefined && !(body instanceof FormData)
  if (isJson) requestHeaders.set('Content-Type', 'application/json')
  const response = await fetch(path, {
    method,
    signal: requestSignal,
    headers: requestHeaders,
    credentials: 'same-origin',
    body: isJson ? JSON.stringify(body) : body,
  })
  const responseBody = await (response.ok && responseType === 'blob' ? response.blob() : response.json()).catch(() => {
    requestSignal.throwIfAborted()
    return null
  })
  return { ok: response.ok, status: response.status, body: responseBody }
}
