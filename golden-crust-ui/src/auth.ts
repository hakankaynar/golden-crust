// The session cookie is HttpOnly. Spring also issues a readable CSRF cookie,
// including on the initial 401, so login itself can be CSRF protected.
export async function currentMember(): Promise<string | null> {
  const response = await fetch('/api/session', { cache: 'no-store' })
  if (response.status === 401) return null
  if (!response.ok) throw new Error('Session check failed')
  const { username } = await response.json()
  if (typeof username !== 'string' || !username) throw new Error('Invalid session')
  return username
}

function csrfToken() {
  return document.cookie.split('; ').find(cookie => cookie.startsWith('XSRF-TOKEN='))?.split('=')[1]
}

async function post(path: string, body?: URLSearchParams) {
  if (!csrfToken()) await currentMember()
  const token = csrfToken()
  if (!token) throw new Error('Missing CSRF token')
  return fetch(path, {
    method: 'POST',
    headers: { 'X-XSRF-TOKEN': decodeURIComponent(token) },
    body,
  })
}

export async function login(username: string, password: string) {
  const response = await post('/api/login', new URLSearchParams({ username, password }))
  if (response.status === 401) return null
  if (response.status !== 204) throw new Error('Login failed')
  // Refresh the CSRF token after authentication and read the server's identity.
  const member = await currentMember()
  if (!member) throw new Error('Session unavailable')
  return member
}

export async function logout() {
  const response = await post('/api/logout')
  if (response.status !== 204 && response.status !== 401) throw new Error('Logout failed')
}
