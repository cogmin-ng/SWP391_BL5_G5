export function createPracticeApi(request) {
  const base = '/api/v1/practice'
  const post = (path, body, signal) => request(base + path, signal, { method: 'POST', body })
  return {
    dashboard: (signal) => request(base + '/dashboard', signal),
    queue: (signal) => request(base + '/queue', signal),
    activity: (days, signal) => request(base + '/activity?days=' + days, signal),
    items: (kind, level, query, signal, itemId) => request(base + '/items?' + new URLSearchParams({
      kind, ...(level ? { level } : {}), q: query, ...(itemId ? { itemId } : {}),
    }), signal),
    newQuiz: (body, signal) => post('/quizzes', body, signal),
    answer: (quizId, body, signal) => post('/quizzes/' + quizId + '/answers', body, signal),
    beginWriting: (body, signal) => post('/writing', body, signal),
    stroke: (sessionId, body, signal) => post('/writing/' + sessionId + '/strokes', body, signal),
    hint: (sessionId, signal) => post('/writing/' + sessionId + '/hint', undefined, signal),
    expire: (sessionId, signal) => post('/writing/' + sessionId + '/expire', undefined, signal),
  }
}
