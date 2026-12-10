const base = '/api/v1/curriculum'

function query(path, filters) {
  const parameters = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== '' && value != null),
  )
  return parameters.size ? `${path}?${parameters}` : path
}

export function createCurriculumApi(requestJson) {
  function read(path, signal) {
    return requestJson(base + path, signal)
  }

  function send(path, method, body) {
    return requestJson(base + path, undefined, { method, body })
  }

  return {
    items: (filters, signal) => read(query('/items', filters), signal),
    item: (id, signal) => read(`/items/${id}`, signal),
    topics: (filters, signal) => read(query('/topics', filters), signal),
    saveTopic: (id, value) => send(id ? `/topics/${id}` : '/topics', id ? 'PUT' : 'POST', value),
    importItems: (value) => send('/imports', 'POST', value),
    editItem: (id, value) => send(`/items/${id}`, 'PUT', value),
    itemHistory: (id, signal) => read(`/items/${id}/history`, signal),
    grammar: (filters, signal) => read(query('/grammar', filters), signal),
    lesson: (id, signal) => read(`/grammar/${id}`, signal),
    submitGrammar: (id, value) => send(`/grammar/${id}/submissions`, 'POST', value),
    exams: (filters, signal) => read(query('/exams', filters), signal),
    attempts: (signal) => read('/attempts', signal),
    attempt: (id, signal) => read(`/attempts/${id}`, signal),
    startExam: (id, value) => send(`/exams/${id}/attempts`, 'POST', value),
    answer: (id, value) => send(`/attempts/${id}/answers`, 'PUT', value),
    attemptAction: (id, value) => send(`/attempts/${id}/actions`, 'POST', value),
    authoring: (signal) => read('/authoring', signal),
    saveContent: (kind, id, value) => send(`/authoring/${kind}${id ? `/${id}` : ''}`, id ? 'PUT' : 'POST', value),
    cloneContent: (kind, id) => send(`/authoring/${kind}/${id}/clone`, 'POST'),
    deleteContent: (kind, id) => send(`/authoring/${kind}/${id}`, 'DELETE'),
    contentAction: (kind, id, value) => send(`/content/${kind}/${id}/actions`, 'POST', value),
    moderation: (filter, signal) => read(query('/moderation', { filter }), signal),
    reports: (signal) => read('/reports', signal),
    report: (value) => send('/reports', 'POST', value),
    resolveReport: (id, value) => send(`/reports/${id}`, 'PATCH', value),
    resources: (filters, signal) => read(query('/resources', filters), signal),
    createResource: (value) => send('/resources', 'POST', value),
    deleteResource: (id) => send(`/resources/${id}`, 'DELETE'),
    uploadMedia: (file) => {
      const body = new FormData()
      body.append('file', file)
      return send('/media', 'POST', body)
    },
  }
}
