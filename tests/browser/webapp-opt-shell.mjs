// Run against a local production preview with Chrome installed.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { expect } from '@playwright/test'

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:4173')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname))
const browser = await chromium.launch({ channel: 'chrome' })

try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' })
  const key = (name) => page.keyboard.press(name)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const scripts = []
  page.on('request', request => {
    if (request.resourceType() === 'script') scripts.push(request.url())
  })
  const open = async (name, id) => {
    const trigger = button('Open ' + name)
    await trigger.focus()
    await key('Enter')
    const panel = page.locator('#' + id)
    await expect(panel).toBeVisible()
    await expect(panel).toBeInViewport({ ratio: 1 })
    return panel
  }
  const escape = async name => {
    await key('Escape')
    await expect(button('Open ' + name)).toBeFocused()
  }

  await page.goto(origin.href)
  await expect(page.locator('main')).toBeVisible()
  await key('Tab')
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
  await key('Enter')
  await expect(page.locator('main')).toBeFocused()

  const menu = await open('site navigation', 'wtl-site-navigation')
  await expect(menu.getByRole('link').first()).toBeFocused()
  await key('Shift+Tab')
  await expect(button('Close site navigation')).toBeFocused()
  await key('Shift+Tab')
  await expect(menu.getByRole('link').last()).toBeFocused()
  await key('Tab')
  await expect(button('Close site navigation')).toBeFocused()
  await escape('site navigation')

  await open('page sections menu', 'wtl-page-snap-panel')
  await key('Tab')
  await escape('page sections menu')
  await open('page sections menu', 'wtl-page-snap-panel')
  await key('Tab')
  await key('Enter')
  await expect(page.locator('main section').first()).toBeFocused()

  await expect(button('Scroll to top of page')).toHaveCount(0)
  const panel = await open('accessibility controls', 'wtl-accessibility-panel')
  await expect(panel.getByRole('button', { name: 'Close accessibility controls' })).toBeFocused()
  for (const name of ['Extra large', 'High contrast', 'Reduce motion']) {
    await button(name).focus()
    await key('Space')
    await expect(button(name)).toHaveAttribute('aria-pressed', 'true')
  }
  await button('Scroll to bottom of page').click()
  await expect(panel).toBeInViewport({ ratio: 1 })
  await escape('accessibility controls')
  await button('Accept all').click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-wtl-contrast', 'high')
  await open('accessibility controls', 'wtl-accessibility-panel')
  await button('Reset preferences').click()
  await expect(page.locator('html')).toHaveAttribute('data-wtl-contrast', 'default')
  await escape('accessibility controls')

  assert.ok(!scripts.some(url => /helpdesk-faq-|WebAppXaiPanel-/.test(url)))
  await open('help desk', 'wtl-help-desk-panel')
  await expect(button('What is this template?')).toBeVisible()
  await escape('help desk')
  console.log('PASS Chrome shell • skip link, modal, sections, accessibility, persistence and deferred Help')
} finally {
  await browser.close()
}
