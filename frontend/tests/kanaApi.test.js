import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createKanaApi,
  invalidFilterPath,
  kanaDetailPath,
  kanaListPath,
} from '../src/features/learning/api/kanaApi.js'

test('list URLs trim and safely encode Japanese and reserved characters', () => {
  const url = new URL(kanaListPath('HIRAGANA', 'BASIC', '  あ &+#  '), 'http://test.invalid')

  assert.equal(url.pathname, '/api/v1/kana')
  assert.equal(url.searchParams.get('script'), 'HIRAGANA')
  assert.equal(url.searchParams.get('group'), 'BASIC')
  assert.equal(url.searchParams.get('q'), 'あ &+#')
  assert.equal(url.hash, '')
  assert.deepEqual([...url.searchParams.keys()], ['script', 'group', 'q'])
})

test('list URLs omit blank q and detail URLs encode a single glyph segment', () => {
  assert.equal(kanaListPath('KATAKANA', 'COMBO', '  '), '/api/v1/kana?script=KATAKANA&group=COMBO')
  assert.equal(kanaDetailPath('きゃ'), '/api/v1/kana/%E3%81%8D%E3%82%83')
  assert.equal(kanaDetailPath('あ/?'), '/api/v1/kana/%E3%81%82%2F%3F')
  assert.equal(invalidFilterPath(), '/api/v1/kana?script=INVALID')
})

test('the feature API passes the search path and abort signal to the transport', async () => {
  const { signal } = new AbortController()
  const response = { ok: true, status: 200, body: { items: [], total: 0, source: 'SEED' } }
  const calls = []
  const api = createKanaApi(async (path, requestSignal) => {
    calls.push({ path, requestSignal })
    return response
  })

  assert.strictEqual(await api.list({ script: 'HIRAGANA', group: 'BASIC', query: '  SHI  ' }, signal), response)
  assert.deepEqual(calls, [{ path: '/api/v1/kana?script=HIRAGANA&group=BASIC&q=SHI', requestSignal: signal }])
})

test('the feature API forwards the HTTP errors for detail and explorer requests', async () => {
  const { signal } = new AbortController()
  const badFilter = { ok: false, status: 400, body: { error_code: 'INVALID_FILTER' } }
  const notFound = { ok: false, status: 404, body: { error_code: 'KANA_NOT_FOUND' } }
  const calls = []
  const api = createKanaApi(async (path, requestSignal) => {
    calls.push({ path, requestSignal })
    return path.includes('?') ? badFilter : notFound
  })

  assert.strictEqual(await api.request(invalidFilterPath(), signal), badFilter)
  assert.strictEqual(await api.detail('日', signal), notFound)
  assert.deepEqual(calls, [
    { path: '/api/v1/kana?script=INVALID', requestSignal: signal },
    { path: '/api/v1/kana/%E6%97%A5', requestSignal: signal },
  ])
})

test('the feature API does not swallow a transport rejection', async () => {
  const failure = new Error('Connection unavailable')
  const api = createKanaApi(async () => {
    throw failure
  })

  await assert.rejects(api.detail('あ'), (error) => error === failure)
})
