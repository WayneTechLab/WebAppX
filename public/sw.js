// The browser versions this script and its embedded fallback together. No
// application data, requests or server responses are copied into Cache Storage.
const publicPages = new Set([
  '/', '/about', '/services', '/docs', '/contact', '/social', '/features',
  '/faq', '/support', '/security', '/accessibility', '/privacy', '/terms', '/changelog',
])

const fallback = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Connection unavailable · WebAppX</title>
  <style>
    body { margin: 10vh auto; padding: 0 1rem; max-width: 32rem; font: 1rem/1.6 system-ui; color: #0a0a0a; background: #fff; }
    h1 { line-height: 1.2; overflow-wrap: anywhere; }
    a { display: inline-block; padding: .75rem 1rem; color: white; background: #0a0a0a; border-radius: .5rem; }
    a:focus-visible { outline: 3px solid #0a0a0a; outline-offset: 4px; }
  </style>
</head>
<body>
  <main>
    <strong>WebAppX</strong>
    <h1>Connection unavailable</h1>
    <p>We couldn’t reach this page. Check your connection, then try again.</p>
    <a href="">Try again</a>
  </main>
</body>
</html>`

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || request.mode !== 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.search || !publicPages.has(url.pathname)) return

  // Forward HTTP errors as received. Only a dropped network gets the fallback.
  event.respondWith(fetch(request).catch(() => new Response(fallback, {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  })))
})
