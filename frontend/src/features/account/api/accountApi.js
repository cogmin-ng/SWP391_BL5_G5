export function createAccountApi(requestJson) {
  const base = '/api/v1'
  const get = (path, signal) => requestJson(base + path, signal)
  const send = (path, method, body) => requestJson(base + path, undefined, { method, body })
  const filtered = (path, values, signal) => {
    const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value))
    return get(query.size ? `${path}?${query}` : path, signal)
  }

  return {
    session: (signal) => get('/auth/session', signal),
    config: (signal) => get('/auth/config', signal),
    register: (body) => send('/auth/register', 'POST', body),
    login: (body) => send('/auth/login', 'POST', body),
    google: (body) => send('/auth/google', 'POST', body),
    logout: () => send('/auth/logout', 'POST'),
    forgot: (body) => send('/auth/forgot-password', 'POST', body),
    reset: (body) => send('/auth/reset-password', 'POST', body),
    saveProfile: (body) => send('/account/profile', 'PATCH', body),
    changePassword: (body) => send('/account/password', 'PATCH', body),
    setAvatar: (body) => send('/account/avatar', 'PUT', body),
    removeAvatar: () => send('/account/avatar', 'DELETE'),
    exportUrl: base + '/account/export',
    requestDeletion: () => send('/account/deletion', 'POST'),
    cancelDeletion: () => send('/account/deletion', 'DELETE'),
    notifications: (signal) => get('/notifications', signal),
    readNotification: (id) => send(`/notifications/${id}/read`, 'PATCH'),
    feedback: (signal) => get('/feedback', signal),
    sendFeedback: (body) => send('/feedback', 'POST', body),
    handleFeedback: (id, body) => send(`/feedback/${id}`, 'PATCH', body),
    accounts: (values, signal) => filtered('/admin/accounts', values, signal),
    audits: (values, signal) => filtered('/admin/audit', values, signal),
    adminDashboard: (signal) => get('/admin/dashboard', signal),
    addStaff: (body) => send('/admin/accounts', 'POST', body),
    actOnAccount: (id, body) => send(`/admin/accounts/${id}`, 'PATCH', body),
  }
}
