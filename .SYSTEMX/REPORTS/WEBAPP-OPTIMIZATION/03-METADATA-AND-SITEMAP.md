# 03 · Metadata and sitemap

Baseline snapshot 76f6bac serves a single raw title and description, index/follow by default, one generic Open Graph title and description, no canonical URL, no sitemap, no structured data, no social image or Twitter card. The unbounded Hosting rewrite hides missing routes.

The release build generates raw HTML metadata for 14 public paths. Use `WEBAPPX_PUBLIC_ORIGIN` only with a confirmed public HTTPS origin in the build environment. An unset origin keeps all routes noindex, leaves canonical URLs and structured data absent, uses local card paths, and emits an empty unadvertised XML urlset. Leave development, test and staging builds unset. A build with an HTTP localhost value failed as expected. The reserved example origin below tests output shape only. Review public copy, starter legal pages and site branding before enabling indexing. The public list lives in src/lib/page-metadata.ts. Page bodies still use React.

Results on Chrome 159.0.8154.113, with active raw-document parsing isolated from executing app code, plus live SPA navigation:

| Local target | Expected robots and HTTP 200 | Public title/description pairs and 1200×630 cards | XML locations matching canonicals and schema | Missing route, file and HR path |
| --- | ---: | ---: | ---: | ---: |
| Vite preview, unset | 163/163 | 14/14 | 0/0 | 3/3 HTTP 404 |
| Vite preview, `https://webappx.example` | 163/163 | 14/14 | 14/14 | 3/3 HTTP 404 |
| Firebase Hosting emulator, same fixture | 163/163 | 14/14 | 14/14 | 3/3 HTTP 404 |

All three runs passed docs to privacy, back and CMS demo navigation. The client updates titles, restores the prior canonical where configured and removes public sharing tags, canonical and structured data on entering the demo. Protected, demo and error routes stay noindex. The build emits a route shell for each finite route and uses narrowly scoped rewrites for dynamic HR identifiers. Each sample route tests a representative syntactically valid path, not account access or existence of every ID.

Repeat with `node tests/browser/webapp-opt-metadata.mjs http://127.0.0.1:PORT` and append `https://webappx.example` for the matching configured fixture. The actual owner-approved production domain, crawler dashboards, indexing and messaging platform caches remain unverified. Firebase CLI reported expired cloud credentials but started the isolated demo Hosting emulator successfully. No deployment occurred.

Guidance reviewed: [Firebase Hosting route precedence](https://firebase.google.com/docs/hosting/full-config), [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Open Graph metadata](https://ogp.me/).

[Configured reference output](metadata-fixture.json) records the actual local sitemap locations and tags. The project uses route-level WebPage and WebSite data where applicable. Do not submit the empty template sitemap or the reserved fixture.

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
