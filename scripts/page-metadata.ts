import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { hosting } from '../firebase.json'
import { hrRoutes } from '../src/hr/catalog'
import { demoPath } from '../src/hr/model'
import { otherPages, pageMetadata, publicPaths, type HomeMetadata } from '../src/lib/page-metadata'

function publicOrigin(raw = '') {
  if (!raw) return ''
  const url = new URL(raw)
  if (!/^https:\/\/[\w.-]+\/?$/i.test(raw) || !url.hostname.includes('.') ||
    /(?:^|\.)(?:localhost|local|internal|\d+)$/i.test(url.hostname)) {
    throw new Error('WEBAPPX_PUBLIC_ORIGIN must be a public HTTPS origin without a path, credentials, port or query.')
  }
  return url.origin
}

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const json = (s: unknown) => JSON.stringify(s).replaceAll('<', '\\u003c')

function readHome(html: string): HomeMetadata {
  const field = (pattern: RegExp) => {
    const raw = html.match(pattern)?.[1]
    if (!raw) throw new Error('Missing home metadata in index.html')
    return raw.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&#x27;', "'")
      .replaceAll('&quot;', '"').replaceAll('&amp;', '&')
  }
  return {
    origin: publicOrigin(process.env.WEBAPPX_PUBLIC_ORIGIN),
    title: field(/<title data-route>([^<]+)<\/title>/),
    description: field(/name="description" content="([^"]+)"/),
    shareTitle: field(/property="og:title" content="([^"]+)"/),
    shareDescription: field(/property="og:description" content="([^"]+)"/),
  }
}

function render(html: string, path: string, home: HomeMetadata) {
  const { title, tags, url, schema } = pageMetadata(path, home)
  const head = [
    '<script type="application/json" id="route-source">' + json(home) + '</script>',
    '<title data-route>' + escape(title) + '</title>',
    ...Object.entries(tags).map(([key, content]) =>
      '<meta data-route ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="' + escape(content) + '" />'),
  ]
  if (url) head.push('<link data-route rel="canonical" href="' + escape(url) + '" />')
  if (schema) head.push('<script data-route type="application/ld+json">' + json(schema) + '</script>')
  return html.replace(/\s*<(?:title|meta) data-route[^>]*>(?:[^<]*<\/title>)?/g, '')
    .replace('</head>', () => head.join('\n    ') + '\n  </head>')
}

const entries = [...publicPaths, ...Object.keys(otherPages),
  ...hrRoutes.filter(route => !route.path.includes(':')).flatMap(route => [route.path, demoPath(route.path, route.portal)])]
const fileFor = (path: string) => path === '/' ? 'index.html' : path.slice(1) + '/index.html'

// Static HTML for finite client routes. Firebase only rewrites dynamic HR IDs.
// Do not rewrite every unknown path to an indexable home document.
export function pageMetadataPlugin(): Plugin {
  return {
    name: 'webappx-page-metadata',
    enforce: 'post',
    writeBundle({ dir }) {
      if (!dir || !existsSync(join(dir, 'index.html'))) return
      const template = readFileSync(join(dir, 'index.html'), 'utf8')
      const home = readHome(template)
      for (const path of entries) {
        if (!/^\/[a-z0-9/-]*$/.test(path)) throw new Error('Unsafe output path')
        const file = join(dir, fileFor(path))
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, render(template, path, home))
      }
      writeFileSync(join(dir, '404.html'), render(template, '/404', home))
      const locations = home.origin ? publicPaths.map(path => '  <url><loc>' + escape(home.origin + path) + '</loc></url>') : []
      writeFileSync(join(dir, 'sitemap.xml'), ['<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...locations, '</urlset>', ''].join('\n'))
      if (home.origin) {
        const robots = join(dir, 'robots.txt')
        writeFileSync(robots, readFileSync(robots, 'utf8').trimEnd() + '\nSitemap: ' + home.origin + '/sitemap.xml\n')
      }
    },
    configurePreviewServer(server) {
      const dir = resolve(server.config.root, server.config.build.outDir)
      if (!existsSync(join(dir, '404.html'))) return
      const dynamic = hosting.rewrites.flatMap(rule => rule.regex && rule.destination
        ? [{ match: new RegExp(rule.regex), file: rule.destination.slice(1) }] : [])
      // Let Vite serve static assets and apply its normal host checks first.
      // Inspect the original request before the SPA fallback masks missing files.
      return () => {
        server.middlewares.use((request, response, next) => {
          if (request.method !== 'GET' && request.method !== 'HEAD') return next()
          const path = (request.originalUrl ?? request.url ?? '/').split('?')[0].replace(/\/+$/, '') || '/'
          const file = entries.includes(path) ? fileFor(path) : dynamic.find(rule => rule.match.test(path))?.file ?? '404.html'
          response.statusCode = file === '404.html' ? 404 : 200
          response.setHeader('Content-Type', 'text/html; charset=utf-8')
          response.end(readFileSync(join(dir, file)))
        })
      }
    },
  }
}
