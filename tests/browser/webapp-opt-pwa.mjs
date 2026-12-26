// Run against a local production preview, e.g. node tests/browser/webapp-opt-pwa.mjs http://127.0.0.1:4173
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { publicPaths } from '../../src/lib/page-metadata.ts'

const target = new URL(process.argv[2])
assert.equal(target.hostname, '127.0.0.1')
assert.equal(target.origin + '/', target.href)
// A temporary profile lets Chrome check installability outside incognito mode.
const context = await chromium.launchPersistentContext('', {
  channel: 'chrome', baseURL: target.origin, viewport: { width: 360, height: 800 },
})
try {
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  await page.goto('/')
  await page.locator('main h1').first().waitFor()
  const install = page.locator('footer summary').filter({ hasText: 'Install app' })
  await install.focus()
  await page.keyboard.press('Enter')
  await page.getByText(/On iPhone or iPad/).waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const button = page.getByRole('button', { name: 'Install WebAppX' })
  await button.waitFor()
  if (process.env.PWA_SCREENSHOTS) {
    await install.evaluate(el => el.scrollIntoView({ block: 'center' }))
    await page.screenshot({ path: process.env.PWA_SCREENSHOTS + '/pwa-install.png' })
  }

  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated')
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  assert.equal(scope, target.href)
  const link = await page.locator('link[rel=manifest]').getAttribute('href')
  assert.equal(link, '/manifest.webmanifest')
  const response = await context.request.get(link)
  assert.equal(response.status(), 200)
  assert.match(response.headers()['content-type'], /^application\/(manifest\+json|json)/)
  const manifest = await response.json()
  assert.equal(manifest.display, 'standalone')
  for (const key of ['id', 'scope', 'start_url']) assert.equal(manifest[key], '/')
  for (const icon of manifest.icons) {
    assert.equal(new URL(icon.src, target).origin, target.origin)
    const { width, height } = await page.evaluate(async src => {
      const image = new Image()
      image.src = src
      await image.decode()
      return { width: image.naturalWidth, height: image.naturalHeight }
    }, icon.src)
    assert.equal(icon.sizes, width + 'x' + height)
  }
  const session = await context.newCDPSession(page)
  const { errors } = await session.send('Page.getAppManifest')
  assert.deepEqual(errors.filter(error => error.critical), [])
  const { installabilityErrors } = await session.send('Page.getInstallabilityErrors')
  assert.deepEqual(installabilityErrors, [])
  console.log('Chrome', context.browser()?.version(), 'manifest and installability checks passed, scope /,', manifest.icons.length, 'icons decoded')
  // Exercise the dismissal path without installing software on the host.
  await page.evaluate(() => {
    window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => ({ outcome: 'dismissed' }),
    }))
  })
  await button.focus()
  await page.keyboard.press('Enter')
  await page.getByText('Installation canceled.').waitFor()
  assert.equal(await button.count(), 0)
  assert.equal(await install.evaluate(el => el === document.activeElement), true)
  console.log('Browser offered installation. Simulated dismissal restored keyboard focus.')
  await context.setOffline(true)
  for (const path of [...publicPaths.filter(path => path !== '/docs'), '/docs']) {
    const offline = await page.goto(path)
    assert.equal(offline.status(), 503, path)
    assert.equal(offline.fromServiceWorker(), true)
    assert.equal(offline.headers()['cache-control'], 'no-store')
    await page.getByRole('heading', { name: 'Connection unavailable' }).waitFor()
  }
  if (process.env.PWA_SCREENSHOTS) await page.screenshot({ path: process.env.PWA_SCREENSHOTS + '/pwa-offline.png' })
  for (const path of ['/login', '/admin', '/api/webappxai/probe', '/docs?query=test']) {
    const probe = await context.newPage()
    await assert.rejects(probe.goto(path), /net::ERR_INTERNET_DISCONNECTED/)
    await probe.close()
  }
  assert.deepEqual(await page.evaluate(() => caches.keys()), [])
  await context.setOffline(false)
  await page.getByRole('link', { name: 'Try again' }).click()
  await page.locator('main h1').first().waitFor()
  assert.equal(page.url(), target.origin + '/docs')
  assert.equal(await page.getByRole('heading', { name: 'Connection unavailable' }).count(), 0)
  assert.deepEqual(await page.evaluate(() => caches.keys()), [])
  console.log(publicPaths.length, 'offline public fallbacks, four bypasses, no Cache Storage entries and retry to /docs passed')
} finally {
  await context.close()
}
