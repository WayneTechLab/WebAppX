// Run with node scripts/generate-webapp-art.mjs after installing the project's Chromium.
// The master is the template's black-and-white W from the site header.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const assets = new URL('../public/', import.meta.url)
const master = await readFile(new URL('favicon.svg', assets), 'utf8')
const cards = {
  home: ['Web app starter', 'React, Vite and Firebase'],
  about: ['About WebAppX', 'Meet the template'],
  services: ['Services', 'Explore the setup process'],
  docs: ['Setup guide', 'Run WebAppX locally'],
  features: ['Features', 'Explore the app and its tools'],
  faq: ['Common questions', 'Get started with WebAppX'],
  support: ['Support', 'Troubleshoot a local setup'],
  contact: ['Contact', 'Preview a message locally'],
  accessibility: ['Accessibility', 'Reading and navigation controls'],
  privacy: ['Privacy', 'Data and browser storage'],
  terms: ['Terms of use', 'What to review before launch'],
  changelog: ['Changelog', 'Track template updates'],
  security: ['Security', 'Access and deployment checks'],
  social: ['Project links', 'Source code and documentation'],
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ colorScheme: 'light' })
  const ico = []
  for (const [name, size] of [
    ['favicon-16', 16], ['favicon-32', 32], ['favicon-48', 48], ['apple-touch-icon', 180],
    ['icon-192', 192], ['icon-512', 512], ['icon-1024', 1024],
    ['maskable-192', 192], ['maskable-512', 512],
  ]) {
    const maskable = name.startsWith('maskable')
    // Keep the letter inside the central 80% diameter and let the platform cut its own shape.
    const svg = maskable || name === 'apple-touch-icon'
      ? master.replace('rx="4"', 'rx="0"').replace('<path ', '<path transform="translate(3.2 3.2) scale(.8)" ')
      : master
    await page.setViewportSize({ width: size, height: size })
    await page.setContent('<style>body{margin:0}svg{width:100%;height:100%;display:block}</style>' + svg)
    const png = await page.screenshot({ omitBackground: true })
    await writeFile(new URL(name + '.png', assets), png)
    if (size <= 48) ico.push({ size, png })
  }

  // ICO directory followed by each PNG at its natural resolution.
  const directory = Buffer.alloc(6 + 16 * ico.length)
  directory.writeUInt16LE(1, 2)
  directory.writeUInt16LE(ico.length, 4)
  let offset = directory.length
  ico.forEach(({ size, png }, index) => {
    const entry = 6 + 16 * index
    directory[entry] = directory[entry + 1] = size
    directory.writeUInt16LE(1, entry + 4)
    directory.writeUInt16LE(32, entry + 6)
    directory.writeUInt32LE(png.length, entry + 8)
    directory.writeUInt32LE(offset, entry + 12)
    offset += png.length
  })
  await writeFile(new URL('favicon.ico', assets), Buffer.concat([directory, ...ico.map(({ png }) => png)]))

  await mkdir(new URL('social/', assets), { recursive: true })
  await page.setViewportSize({ width: 1200, height: 630 })
  await page.setContent(`<!doctype html>
    <style>
      body{margin:0;font-family:Arial,sans-serif;color:#0a0a0a;overflow:hidden}
      main{margin:76px 84px}
      header{display:flex;align-items:center;gap:16px;font-size:38px;letter-spacing:-1.6px;font-weight:700}
      header svg{width:64px;height:64px}
      h1{font-size:90px;letter-spacing:-.055em;line-height:1.1;margin:102px 0 16px;width:max-content}
      p{margin:0;font-size:36px;width:max-content;letter-spacing:-.02em;color:#444}
      footer{position:absolute;bottom:72px;left:84px;font-size:26px;color:#555}
      aside{position:absolute;top:57px;right:92px;width:265px;height:405px}
      i{position:absolute;display:block;inset:0;border:2px solid #0a0a0a;border-radius:28px;background:white;
        transform:skewY(-19deg) scaleY(.7) translateX(calc(13px * var(--i))) translateY(calc(-11px * var(--i)))}
      i:last-child{background:#0a0a0a;display:grid;place-items:center}
      i svg{width:82%;height:auto}
    </style>
    <main><header>${master}WebAppX</header><h1></h1><p></p><footer>Wayne Tech Lab LLC</footer></main>
    <aside>${Array.from({ length: 11 }, (_, n) => `<i style="--i:${n - 10}">${n === 10 ? master : ''}</i>`).join('')}</aside>`)
  for (const [slug, copy] of Object.entries(cards)) {
    await page.evaluate(([title, caption]) => {
      const heading = document.querySelector('h1')
      heading.textContent = title
      const description = document.querySelector('p')
      description.textContent = caption
      let size = 90
      do { heading.style.fontSize = size-- + 'px' } while (heading.offsetWidth > 580 && size > 44)
      if (heading.offsetWidth > 580 || description.offsetWidth > 598) throw new Error('Oversized preview text on ' + title)
    }, copy)
    await writeFile(new URL('social/' + slug + '.png', assets), await page.screenshot())
  }
} finally {
  await browser.close()
}
