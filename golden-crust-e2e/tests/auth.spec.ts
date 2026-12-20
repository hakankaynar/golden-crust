import { expect, test, type Page } from '@playwright/test'

// Only the test server loads fixtures/members.properties.
const member = { username: 'tester', password: 'local-e2e-only' }

async function signIn(page: Page, credentials = member) {
  await page.getByLabel('Username').fill(credentials.username)
  await page.getByLabel('Password').fill(credentials.password)
  await page.getByRole('button', { name: 'Enter the society' }).click()
}

async function expectSignedOut(page: Page) {
  await expect(page.getByRole('button', { name: 'Enter the society' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Log out' })).toBeHidden()
  await expect(page.getByRole('heading', { name: 'My ranking' })).toBeHidden()
  expect((await page.request.get('/api/session')).status()).toBe(401)
}

async function expectSignedIn(page: Page) {
  await expect(page.getByText('Logged in as Tester')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'My ranking' })).toBeVisible()
  await expect(page.getByLabel('Password')).toBeHidden()
  const session = await page.request.get('/api/session')
  expect(session.status()).toBe(200)
  expect(await session.json()).toMatchObject({ username: member.username })
}

test.beforeEach(async ({ page }) => {
  // Keep the suite independent of external font availability.
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort())
  await page.goto('/')
})

test('visitors see the login form and cannot access a member session', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Golden Crust Society' })).toBeVisible()
  await expectSignedOut(page)
})

test('wrong password is rejected and the member can retry', async ({ page }) => {
  await signIn(page, { ...member, password: 'wrong-password' })
  await expect(page.getByRole('alert')).toContainText('Wrong username or password')
  await expect(page.getByLabel('Password')).toHaveValue('')
  await expectSignedOut(page)

  await signIn(page)
  await expectSignedIn(page)
})

test('a valid login survives a page reload', async ({ page }) => {
  await signIn(page)
  await expectSignedIn(page)
  await page.reload()
  await expectSignedIn(page)
})

test('logout ends the server session and keeps the page locked on reload', async ({ page }) => {
  await signIn(page)
  await expectSignedIn(page)
  await page.getByRole('button', { name: 'Log out' }).click()
  await expectSignedOut(page)
  await page.reload()
  await expectSignedOut(page)
})
