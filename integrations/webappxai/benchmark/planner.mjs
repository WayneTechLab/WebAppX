// Run against loopback Vite or a local preview. No account or model is needed.
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { checkPlanner } from './planner-flow.mjs'

const url = new URL(process.argv[2] ?? 'http://127.0.0.1:55763')
assert.equal(url.protocol, 'http:')
assert.equal(url.hostname, '127.0.0.1')
assert.ok(!url.username && !url.password)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 650 } })
  const page = await context.newPage()
  const errors = []
  const requests = []
  let offline = false
  page.on('pageerror', error => errors.push(error.message))
  context.on('request', request => {
    const path = new URL(request.url()).pathname
    if (offline || path.startsWith('/api/webappxai/') || path.startsWith('/webappxai/')) requests.push(path)
  })
  await context.route('**/*', route => {
    const target = new URL(route.request().url())
    return !offline && target.origin === url.origin ? route.continue() : route.abort()
  })
  await page.goto(url.origin + '/contact')
  const open = page.getByRole('button', { name: 'Open help desk' })
  const panel = page.getByRole('region', { name: 'Self-service help desk' })
  await open.click()
  await expect(panel.getByText(/^Dictionary ready/)).toBeVisible({ timeout: 20000 })
  const storage = () => page.evaluate(async () => [JSON.stringify(localStorage), JSON.stringify(sessionStorage),
    (await indexedDB.databases()).map(db => db.name).sort()])
  const before = await storage()
  await context.setOffline(true)
  offline = true
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false)
  await checkPlanner(panel)

  // Close during an unfinished question so reopening tests actual state loss.
  const input = panel.getByLabel('Message', { exact: true })
  const turns = panel.getByRole('log').locator('article')
  await input.fill('Write a client report')
  await input.press('Enter')
  await expect(turns).toHaveCount(2)
  await turns.last().getByRole('button', { name: 'Reply to answer' }).click()
  await input.fill('Draft in progress')
  await panel.getByRole('button', { name: 'Close help desk' }).click()
  await open.click()
  await expect(panel).toBeVisible()
  await expect(turns).toHaveCount(0)
  await expect(input).toHaveValue('')
  await expect(panel.getByRole('button', { name: 'Cancel reply' })).toHaveCount(0)
  assert.deepEqual(await storage(), before)
  assert.deepEqual(requests, [])
  assert.deepEqual(errors, [])
  console.log('PASS Chrome ' + browser.version() + ' offline guest: missing facts, independent recommendations, reports, checked calculations, clear and reopen. No model assets or offline requests.')
} finally {
  await browser.close()
}
