// Run against a local WebAppX instance with a loopback URL as the first argument.
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'

const url = new URL(process.argv[2])
assert(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
assert(['http:', 'https:'].includes(url.protocol))
const origin = url.origin
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 } })
  const page = await context.newPage()
  const main = page.locator('main')
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const press = name => main.getByRole('button', { name, exact: true }).press('Enter')
  const noOverflow = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.goto(origin + '/contact')
  const name = main.getByLabel('Name', { exact: true })
  const email = main.getByLabel('Email', { exact: true })
  const message = main.getByLabel('Message', { exact: true })
  await press('Preview message')
  await expect(name).toBeFocused()
  await name.fill('  ')
  await press('Preview message')
  await expect(name).toBeFocused()
  await name.fill('Preview Test')
  await email.fill('invalid')
  await press('Preview message')
  await expect(email).toBeFocused()
  await email.fill('fictional@example.org')
  await message.fill('   ')
  await press('Preview message')
  await expect(message).toBeFocused()
  const sent = []
  page.on('request', request => {
    if (/fictional|Q{32}/.test(request.url() + (request.postData() || ''))) sent.push(request.method())
  })
  await message.fill('Q'.repeat(1001))
  await press('Preview message')
  await expect(main.getByRole('status')).toHaveText('Preview ready. No message was sent.')
  await expect(main.getByText('fictional@example.org')).toBeVisible()
  await noOverflow()
  await name.fill('Second')
  await expect(main.getByText('fictional@example.org')).not.toBeVisible()
  await press('Clear form')
  for (const field of [name, email, message]) await expect(field).toHaveValue('')
  assert.deepEqual(sent, [])
  console.log('PASS local contact validation, preview, reflow, edit and reset')

  const repository = 'https://github.com/WayneTechLab/WebAppX'
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  await page.goto(origin + '/social?sample=ignored#fragment')
  await press('Copy link')
  await expect(main.getByRole('status')).toHaveText('Repository link copied.')
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), repository)
  await noOverflow()
  console.log('PASS public repository link via Clipboard API')

  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      value: async payload => {
        window.received = payload
        throw new DOMException('Canceled', 'AbortError')
      },
    })
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  await page.reload()
  await press('Share repository')
  await expect(main.getByRole('status')).toHaveText('Sharing canceled.')
  assert.deepEqual(await page.evaluate(() => window.received), { title: 'WebAppX', url: repository })
  await press('Copy link')
  await expect(main.getByRole('status')).toContainText('manually')
  assert.deepEqual(errors, [])
  console.log('PASS simulated Web Share payload and cancellation, manual copy fallback')
} finally {
  await browser.close()
}
