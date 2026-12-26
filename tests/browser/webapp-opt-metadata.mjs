// Run on a local Vite preview or Hosting emulator. Pass a second argument only
// when the build was configured with WEBAPPX_PUBLIC_ORIGIN. Never contact that host.
import { chromium } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const [base, origin = ''] = process.argv.slice(2)
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/)
const routes = JSON.parse(await readFile('.SYSTEMX/REPORTS/WEBAPP-OPTIMIZATION/route-list.json', 'utf8'))
const browser = await chromium.launch({ channel: 'chrome' })
try {
  // Parse raw responses in an inert document, before the application can alter tags.
  const tab = await browser.newPage()
  await tab.route('**/*', route => route.abort())
  const titles = new Set()
  const descriptions = new Set()
  const canonical = []
  for (const { path, indexable } of routes) {
    assert.match(path, /^\/[^?#]*$/)
    const response = await fetch(base + path, { redirect: 'error' })
    assert.equal(response.status, 200, path)
    assert.match(response.headers.get('content-type'), /^text\/html/)
    const meta = await tab.evaluate(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const card = name => doc.querySelector('meta[property="' + name + '"],meta[name="' + name + '"]')?.content
      return {
        title: doc.title, count: doc.querySelectorAll('title').length, lang: doc.documentElement.lang,
        description: card('description'), robots: card('robots'), canonical: doc.querySelector('link[rel=canonical]')?.getAttribute('href'),
        image: card('og:image'), twitter: card('twitter:image'), url: card('og:url'), alt: card('og:image:alt'),
        schema: JSON.parse(doc.querySelector('script[type="application/ld+json"]')?.textContent ?? 'null'),
      }
    }, await response.text())
    assert.equal(meta.count, 1)
    assert.equal(meta.lang, 'en')
    assert.ok(meta.title && meta.description)
    assert.equal(meta.robots, indexable && origin ? 'index,follow' : 'noindex,nofollow', path)
    if (indexable && origin) {
      const url = origin + path
      assert.equal(meta.canonical, url)
      assert.equal(meta.url, url)
      const [site, page] = meta.schema['@graph']
      assert.equal(page.url, url)
      assert.equal(page.isPartOf['@id'], site['@id'])
      canonical.push(url)
    } else {
      assert.equal(meta.canonical, undefined)
      assert.equal(meta.url, undefined)
      assert.equal(meta.schema, null)
    }
    if (indexable) {
      titles.add(meta.title)
      descriptions.add(meta.description)
      const image = '/social/' + (path.slice(1) || 'home') + '.png'
      assert.equal(meta.image, origin + image)
      assert.equal(meta.twitter, meta.image)
      assert.ok(meta.alt)
      const asset = await fetch(base + image, { redirect: 'error' })
      assert.equal(asset.status, 200)
      assert.match(asset.headers.get('content-type'), /^image\/png/)
      const png = Buffer.from(await asset.arrayBuffer())
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630])
    } else assert.equal(meta.image, undefined)
  }
  const count = routes.filter(item => item.indexable).length
  assert.equal(titles.size, count)
  assert.equal(descriptions.size, count)
  const sitemap = await fetch(base + '/sitemap.xml')
  assert.equal(sitemap.status, 200)
  assert.match(sitemap.headers.get('content-type'), /^(application|text)\/xml/)
  const locations = await tab.evaluate(xml => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml')
    if (doc.querySelector('parsererror') || doc.documentElement.namespaceURI !== 'http://www.sitemaps.org/schemas/sitemap/0.9') throw new Error('Invalid XML')
    return Array.from(doc.querySelectorAll('url > loc'), node => node.textContent)
  }, await sitemap.text())
  assert.deepEqual(locations.sort(), canonical.sort())
  const robots = await fetch(base + '/robots.txt')
  assert.equal(robots.status, 200)
  assert.match(robots.headers.get('content-type'), /^text\/plain/)
  const text = await robots.text()
  if (origin) assert.ok(text.includes('Sitemap: ' + origin + '/sitemap.xml'))
  else assert.doesNotMatch(text, /sitemap:/i)
  for (const missing of ['/missing-webapp-opt', '/missing-file.png', '/hr/demo/admin/unknown-page']) {
    assert.equal((await fetch(base + missing)).status, 404, missing)
  }
  const client = await browser.newPage()
  await client.goto(base + '/docs')
  await client.locator('main h1').waitFor()
  const docsTitle = await client.title()
  await client.locator('footer a[href="/privacy"]').first().click()
  await client.waitForFunction(title => document.title !== title, docsTitle)
  if (origin) assert.equal(await client.locator('link[rel="canonical"]').getAttribute('href'), origin + '/privacy')
  await client.goBack()
  await client.waitForFunction(title => document.title === title, docsTitle)
  if (origin) assert.equal(await client.locator('link[rel="canonical"]').getAttribute('href'), origin + '/docs')
  await client.locator('main a[href="/cms/demo"]').first().click()
  await client.waitForFunction(() => !document.querySelector('meta[property="og:title"]'))
  assert.equal(await client.locator('meta[name="robots"]').getAttribute('content'), 'noindex,nofollow')
  assert.equal(await client.locator('link[rel="canonical"],script[type="application/ld+json"]').count(), 0)
  console.log(JSON.stringify({ chrome: browser.version(), rawDocuments: routes.length, publicCards: count, sitemapEntries: locations.length, missing404: 3 }))
} finally {
  await browser.close()
}
