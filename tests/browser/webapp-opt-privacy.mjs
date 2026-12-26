// Run with a local server and an optional external evidence directory.
// node tests/browser/webapp-opt-privacy.mjs http://127.0.0.1:4173 [evidence-directory]
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, expect } from '@playwright/test'

const target = new URL(process.argv[2])
assert.equal(target.hostname, '127.0.0.1')
assert.equal(target.origin + '/', target.href)
const evidence = process.argv[3]
const consent = 'webappx.display-consent.v1'
const settings = 'sfwa-wtl:accessibility-preferences'
const report = {
  profiles: [],
  checks: [],
  observations: [],
  boundaries: 'Loopback Chrome, disposable profiles, unconfigured Firebase. Locales are browser settings. GPC and denied storage are simulated. No screen reader or geographic jurisdiction test.',
}
const panel = page => page.getByRole('region', { name: 'Cookie and storage choices' })
const summary = page => panel(page).locator('summary')
const button = (page, name) => page.getByRole('button', { name, exact: true })
const check = text => report.checks.push(text)

async function visit({ profile, locale, width, height, gpc, deny }) {
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chrome', baseURL: target.origin, locale, viewport: { width, height },
    extraHTTPHeaders: gpc ? { 'Sec-GPC': '1' } : {},
  })
  report.chrome = context.browser().version()
  const stats = { locale, width, height, gpc: !!gpc, blockStorage: !!deny, localRequests: 0, externalRequests: 0, pageErrors: 0 }
  report.profiles.push(stats)
  context.on('page', tab => tab.on('pageerror', () => stats.pageErrors++))
  context.on('request', request => {
    const url = new URL(request.url())
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return
    if (url.origin === target.origin) stats.localRequests++
    else stats.externalRequests++
  })
  await context.addInitScript(({ gpc, deny }) => {
    if (gpc) Object.defineProperty(navigator, 'globalPrivacyControl', { value: true })
    if (deny) Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage unavailable', 'SecurityError') },
    })
  }, { gpc, deny })
  return context
}

async function open(context) {
  const page = await context.newPage()
  await page.goto('/')
  await expect(panel(page)).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-wtl-text-scale', /default|large/)
  return page
}

async function audit(page, stage, choice, savedScale, currentScale) {
  const state = await page.evaluate(async ({ consent, settings }) => {
    const value = localStorage.getItem(settings)
    return {
      choice: localStorage.getItem(consent),
      savedScale: value && JSON.parse(value).textScale,
      appliedScale: document.documentElement.dataset.wtlTextScale,
      fontSize: getComputedStyle(document.documentElement).fontSize,
      localKeys: Object.keys(localStorage).length, sessionKeys: Object.keys(sessionStorage).length,
      databases: (await indexedDB.databases()).length,
      cacheStores: (await caches.keys()).length,
      overflow: document.documentElement.scrollWidth > window.innerWidth,
    }
  }, { consent, settings })
  const cookies = (await page.context().cookies()).length
  report.observations.push({ stage, ...state, cookies })
  assert.equal(state.choice, choice, stage)
  assert.equal(state.savedScale, savedScale, stage)
  assert.equal(state.appliedScale, currentScale, stage)
  assert.equal(state.overflow, false, stage)
  assert.equal(cookies, 0, stage)
}

async function extraLarge(page) {
  const trigger = button(page, 'Open accessibility controls')
  await trigger.press('Enter')
  await expect(page.locator('#wtl-accessibility-panel button').first()).toBeFocused()
  await button(page, 'Extra large').press('Space')
  await expect(page.locator('html')).toHaveAttribute('data-wtl-text-scale', 'x-large')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
}

const root = await mkdtemp(join(tmpdir(), 'webappx-privacy-'))
async function scenario(options, run) {
  const context = await visit({ ...options, profile: join(root, options.profile) })
  try {
    await run(context, await open(context))
    const stats = report.profiles.at(-1)
    assert.equal(stats.pageErrors, 0, 'Uncaught page error')
    assert.equal(stats.externalRequests, 0, 'External network request')
  } finally {
    await context.close()
  }
}

const desktop = { profile: 'us', locale: 'en-US', width: 1280, height: 900 }
try {
  await scenario(desktop, async (context, page) => {
    await audit(page, 'US initial', null, null, 'default')
    await extraLarge(page)
    await audit(page, 'US before consent', null, null, 'x-large')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-wtl-text-scale', 'default')
    check('US display settings are temporary before consent')
    await button(panel(page), 'Accept all').press('Enter')
    await extraLarge(page)
    await audit(page, 'US accepted', 'allow', 'x-large', 'x-large')
    await panel(page).getByRole('link', { name: 'Privacy and cookies' }).press('Enter')
    await expect(page).toHaveURL(target.origin + '/privacy')
    await expect(page.locator('main h1')).toHaveText('Privacy and browser storage')
    await audit(page, 'US after navigation', 'allow', 'x-large', 'x-large')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-wtl-text-scale', 'x-large')
    await audit(page, 'US after refresh', 'allow', 'x-large', 'x-large')
    check('Accept all saves extra-large text across navigation and refresh')
  })
  await scenario(desktop, async (context, page) => {
    await audit(page, 'US browser relaunch', 'allow', 'x-large', 'x-large')
    check('Same disposable profile retains opt-in and text after Chrome exits and restarts')
    const second = await open(context)
    await audit(second, 'US second tab', 'allow', 'x-large', 'x-large')
    await button(panel(page), 'Reject all').press('Enter')
    await expect(panel(second)).toContainText('Optional display storage is off')
    await audit(page, 'US withdrawal', 'deny', null, 'x-large')
    await audit(second, 'US second tab after withdrawal', 'deny', null, 'x-large')
    await button(second, 'Open accessibility controls').press('Enter')
    await button(second, 'Large').press('Space')
    await second.keyboard.press('Escape')
    await audit(second, 'US stale tab changed scale', 'deny', null, 'large')
    await second.reload()
    await expect(second.locator('html')).toHaveAttribute('data-wtl-text-scale', 'default')
    await audit(second, 'US withdrawn after refresh', 'deny', null, 'default')
    check('Withdraw removes saved preferences and prevents further writes from another tab')
  })
  await scenario({ profile: 'eu', locale: 'de-DE', width: 360, height: 800, gpc: true }, async (context, page) => {
    await audit(page, 'EU locale with simulated GPC', null, null, 'default')
    await expect(panel(page)).toContainText('Global Privacy Control detected')
    await panel(page).getByRole('link').focus()
    await page.keyboard.press('Tab')
    await expect(button(panel(page), 'Accept all')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button(panel(page), 'Reject all')).toBeFocused()
    await page.keyboard.press('Enter')
    await audit(page, 'EU rejected', 'deny', null, 'default')
    check('EU locale and GPC default off, equivalent keyboard access to reject')
    await page.keyboard.press('Tab')
    await expect(summary(page)).toBeFocused()
    await page.keyboard.press('Enter')
    const checkbox = panel(page).getByRole('checkbox', { name: /Remember my display settings/ })
    await expect(checkbox).not.toBeChecked()
    await page.keyboard.press('Tab')
    await expect(checkbox).toBeFocused()
    if (evidence) {
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
      await page.screenshot({ path: join(evidence, 'privacy.png') })
    }
    await page.keyboard.press('Space')
    await page.keyboard.press('Tab')
    await expect(button(panel(page), 'Save choices')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(summary(page)).toBeFocused()
    await extraLarge(page)
    await audit(page, 'EU custom opt-in', 'allow', 'x-large', 'x-large')
    await summary(page).press('Enter')
    await expect(checkbox).toBeChecked()
    await checkbox.press('Space')
    await button(panel(page), 'Save choices').press('Enter')
    await audit(page, 'EU custom withdrawal', 'deny', null, 'x-large')
    check('Customize via Tab, Space and Enter, opt-in and withdrawal, focus restoration')
  })
  await scenario({ profile: 'blocked', locale: 'en-US', width: 320, height: 568, deny: true }, async (context, page) => {
    await button(panel(page), 'Accept all').press('Enter')
    await expect(panel(page).getByRole('status')).toContainText('Your browser blocked')
    await extraLarge(page)
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-wtl-text-scale', 'default')
    await expect(panel(page)).toContainText('Optional display storage is off')
    check('Simulated localStorage denial gives feedback and leaves reading controls usable')
  })
  await scenario({ ...desktop, profile: 'parallel' }, async (context, page) => {
    const second = await open(context)
    await extraLarge(page)
    await button(panel(page), 'Accept all').press('Enter')
    await expect(panel(second)).toContainText('Optional display storage is on')
    await summary(second).press('Enter')
    const checkbox = panel(second).getByRole('checkbox')
    await expect(checkbox).toBeChecked()
    await audit(page, 'US opted in with an existing second tab', 'allow', 'x-large', 'x-large')
    check('An existing tab cannot overwrite the chosen scale on opt-in')
    await button(panel(page), 'Reject all').press('Enter')
    await expect(panel(second)).toContainText('Optional display storage is off')
    if (!await checkbox.isVisible()) await summary(second).press('Enter')
    await expect(checkbox).not.toBeChecked()
    await button(panel(second), 'Save choices').press('Enter')
    await audit(page, 'US stale form after withdrawal', 'deny', null, 'x-large')
    check('An open customization panel cannot restore a withdrawn choice')
  })
  check('No external page HTTP requests or uncaught errors in any session')
  if (evidence) await writeFile(join(evidence, 'privacy.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
} finally {
  await rm(root, { recursive: true, force: true })
}
