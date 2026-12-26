# 02 · SEO audit

The clean build on `76f6bac` served the same indexable shell for every route, including an invented path. The repaired default limits discovery until an adopter sets a real origin. A reserved HTTPS origin enabled a separate local test of public metadata.

| Check | Original | Repaired build |
| --- | --- | --- |
| HTTP 200 with rendered main content | 163/163 | 163/163 |
| English language and mobile viewport | Present | Retained |
| Unknown page | 200 | 404 with app error screen |
| Eligibility | Shared `index,follow` | No indexing unless configured. Then 14 public paths are eligible and 149 examples excluded |
| Public structure | Generic HTML head | Unique raw titles and descriptions, one rendered H1 per eligible page |
| Client routing | Shared metadata | Navigation updates route tags and removes stale public tags |

[Browser results](browser-checks.json) include actual response codes and rendered headings. [Route inventory](route-list.json) distinguishes public candidates from demos and gated paths. [Metadata verification](03-METADATA-AND-SITEMAP.md) covers response bodies before scripts run.

Static route heads help link readers. The main text still requires JavaScript. Inspect rendered content with the adopting site's crawler tools before enabling indexing. See [Google's JavaScript search guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). No public crawl, live redirects, ranking or search console verification was possible. There is only one language edition. Search directives never grant access to protected data.

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
