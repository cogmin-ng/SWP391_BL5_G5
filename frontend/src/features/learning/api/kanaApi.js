const basePath = '/api/v1/kana'

export function kanaListPath(script, group, query) {
  const params = new URLSearchParams({ script, group })
  const search = query.trim()
  if (search) params.set('q', search)
  return `${basePath}?${params}`
}

export function kanaDetailPath(glyph) {
  return `${basePath}/${encodeURIComponent(glyph)}`
}

export function invalidFilterPath() {
  return `${basePath}?script=INVALID`
}

export function createKanaApi(requestJson) {
  return {
    list({ script, group, query }, signal) {
      return requestJson(kanaListPath(script, group, query), signal)
    },
    detail(glyph, signal) {
      return requestJson(kanaDetailPath(glyph), signal)
    },
    request: requestJson,
  }
}
