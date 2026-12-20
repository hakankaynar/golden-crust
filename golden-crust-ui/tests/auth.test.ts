import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { currentMember, login, logout } from '../src/auth.ts'

beforeEach(() => {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: '' },
  })
})

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'document')
})

test('an anonymous session returns no member', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }))
  assert.equal(await currentMember(), null)
})

test('a malformed session cannot identify a member', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ username: 42 }))
  await assert.rejects(currentMember(), /Invalid session/)
})

test('login obtains a CSRF token, encodes credentials and reads the server identity', async (t) => {
  const requests: string[] = []
  t.mock.method(globalThis, 'fetch', async (path: string, options: RequestInit) => {
    requests.push(path)
    if (requests.length === 1) {
      document.cookie = 'theme=light; XSRF-TOKEN=csrf%2Btoken'
      return new Response(null, { status: 401 })
    }
    if (path === '/api/login') {
      assert.equal(options.method, 'POST')
      assert.equal(new Headers(options.headers).get('X-XSRF-TOKEN'), 'csrf+token')
      assert.equal(String(options.body), 'username=alex&password=a%2Bb%26c')
      return new Response(null, { status: 204 })
    }
    assert.equal(options.cache, 'no-store')
    return Response.json({ username: 'Alex' })
  })

  assert.equal(await login('alex', 'a+b&c'), 'Alex')
  assert.deepEqual(requests, ['/api/session', '/api/login', '/api/session'])
})

test('missing CSRF token prevents credentials from being submitted', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }))
  await assert.rejects(login('alex', 'test-only'), /Missing CSRF token/)
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(fetch.mock.calls[0].arguments[0], '/api/session')
})

test('login distinguishes rejected credentials from a service failure', async (t) => {
  document.cookie = 'XSRF-TOKEN=test-token'
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }))
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 401 }))
  assert.equal(await login('alex', 'wrong'), null)
  await assert.rejects(login('alex', 'test-only'), /Login failed/)
})

test('logout accepts an expired session but reports a rejected request', async (t) => {
  document.cookie = 'XSRF-TOKEN=test-token'
  let status = 401
  t.mock.method(globalThis, 'fetch', async (path: string, options: RequestInit) => {
    assert.equal(path, '/api/logout')
    assert.equal(options.method, 'POST')
    assert.equal(new Headers(options.headers).get('X-XSRF-TOKEN'), 'test-token')
    return new Response(null, { status })
  })
  await logout()
  status = 403
  await assert.rejects(logout(), /Logout failed/)
})
