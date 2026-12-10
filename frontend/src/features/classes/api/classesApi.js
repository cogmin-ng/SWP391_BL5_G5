const base = '/api/v1'

export function createClassesApi(requestJson) {
  const classroom = (id) => `${base}/classes/${id}`
  const assignment = (classId, assignmentId) => `${classroom(classId)}/assignments/${assignmentId}`
  const get = (path, signal) => requestJson(path, signal)
  const send = (path, method, body) => requestJson(path, undefined, { method, body })

  return {
    teachers: (query, signal) => get(`${base}/teachers?${new URLSearchParams(query)}`, signal),
    applications: (status, signal) => get(`${base}/teacher-applications${status ? '?status=' + encodeURIComponent(status) : ''}`, signal),
    apply: (body) => send(`${base}/teacher-applications`, 'POST', body),
    decide: (id, body) => send(`${base}/teacher-applications/${id}`, 'PATCH', body),
    classes: (signal) => get(`${base}/classes`, signal),
    classroom: (id, signal) => get(classroom(id), signal),
    createClassroom: (body) => send(`${base}/classes`, 'POST', body),
    join: (body) => send(`${base}/classes/join`, 'POST', body),
    changeClassroom: (id, body) => send(classroom(id), 'PATCH', body),
    leave: (id) => send(`${classroom(id)}/membership`, 'DELETE'),
    changeMember: (classId, learnerId, action) => send(`${classroom(classId)}/members/${learnerId}`, 'PATCH', { action }),
    options: (kind, q, signal) => get(`${base}/classes/options?${new URLSearchParams({ kind, q })}`, signal),
    projection: (kind, signal) => get(`${base}/classes/projection?${new URLSearchParams({ kind })}`, signal),
    createAssignment: (classId, body) => send(`${classroom(classId)}/assignments`, 'POST', body),
    changeAssignment: (classId, assignmentId, body) => send(assignment(classId, assignmentId), 'PATCH', body),
    updateSubmission: (classId, assignmentId, action) => send(`${assignment(classId, assignmentId)}/submission`, 'POST', { action }),
    gradebook: (classId, assignmentId, signal) => get(`${assignment(classId, assignmentId)}/submissions`, signal),
    comment: (classId, assignmentId, learnerId, comment) =>
      send(`${assignment(classId, assignmentId)}/submissions/${learnerId}`, 'PATCH', { comment }),
    gradebookCsv: (classId, assignmentId) => `${assignment(classId, assignmentId)}/submissions.csv`,
  }
}
