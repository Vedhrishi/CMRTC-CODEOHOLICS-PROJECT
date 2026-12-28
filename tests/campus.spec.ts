import { expect, test, Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const home = process.env.CAMPUS_TEST_URL || pathToFileURL(resolve('Demo.html')).href
const btn = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: typeof name === 'string' })
async function load(page: Page) {
  await page.goto(home)
  await expect(btn(page, /Project Doomsday/)).toBeVisible()
  await expect(page.locator('.world canvas').first()).toBeVisible()
}
async function switchTo(page: Page, name: string) {
  await page.locator('.account').click()
  await btn(page, name).click()
  await expect(page.locator('.account')).not.toContainText('Guest')
}
test('campus route, overlays, registration, keyboard and admin', async ({ page }, info) => {
  const shot = async (n: string) => {
    await page.screenshot({ path: 'docs/browser/' + info.project.name + '-' + n + '.png' })
  }
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await load(page)
  await shot('gate')
  await btn(page, /Project Doomsday/).click()
  await expect(page.getByRole('heading', { name: 'Project Doomsday' })).toBeVisible()
  const url = page.url()
  await shot('drone-event')
  await page.keyboard.press('Escape')
  await btn(page, 'Notices').click()
  await page
    .locator('aside')
    .getByText(/Project Doomsday/)
    .first()
    .click()
  expect(page.url()).toBe(url)
  await btn(page, 'Walk to auditorium').click()
  await expect(page.locator('.brand')).toContainText('Auditorium foyer', { timeout: 12000 })
  await btn(page, 'Enter auditorium').click()
  await expect(page.locator('.brand')).toContainText('Auditorium')
  await expect(page.locator('aside')).toHaveCount(0)
  await shot('auditorium')
  await btn(page, 'Exit').click()
  await expect(page.locator('.brand')).toContainText('Main gate')
  await btn(page, 'Places').click()
  await page.getByPlaceholder(/room number/).fill('A102')
  await btn(page, /A102/).click()
  await expect(page.locator('.brand')).toContainText('A102', { timeout: 12000 })
  await shot('classroom')
  await btn(page, 'Meet my batch').click()
  await page.getByLabel('Graduation year').selectOption('2027')
  await btn(page, /Ananya Rao/).click()
  await expect(page.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute(
    'href',
    /^https:\/\/www.linkedin.com/,
  )
  await shot('profile')
  await page.keyboard.press('Escape')
  await btn(page, 'Exit').click()
  await btn(page, 'Settings').click()
  await page.getByLabel('Low detail').check()
  await page.keyboard.press('Escape')
  await btn(page, 'Zoom out').click()
  await shot('busy')
  await switchTo(page, 'Member')
  await page.keyboard.press('Escape')
  await btn(page, /Project Doomsday/).click()
  await btn(page, 'Register now').click()
  await expect(page.getByText('Registered · Your pass')).toBeVisible()
  await page.keyboard.press('Escape')
  await switchTo(page, 'Admin')
  await btn(page, /Admin dashboard/).click()
  await expect(page.getByText('Campus administration')).toBeVisible()
  await shot('admin')
  expect(errors).toEqual([])
})
test('two sessions receive the same scheduled banner', async ({ browser }) => {
  test.skip(!process.env.CAMPUS_TEST_URL, 'Requires the shared local development server')
  const first = await browser.newPage(),
    other = await browser.newPage()
  await Promise.all([load(first), load(other)])
  await switchTo(first, 'Admin')
  await btn(first, /Admin dashboard/).click()
  await first.locator('aside').getByRole('button', { name: 'Notices', exact: true }).click()
  await btn(first, 'Create notice').click()
  await first.getByLabel('Notice text').fill('Welcome to campus')
  await first.getByLabel('Priority').fill('99')
  await btn(first, 'Save').click()
  await expect(btn(other, 'Welcome to campus')).toBeVisible({ timeout: 12000 })
  await first.close()
  await other.close()
})
