# WebApp-OPT scorecard · WebAppX 3.4.0

| Build | Score / 100 | Coverage | Pass rate | Performed | Pass | Fail | Blocked | N/A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | 21.08 | 72.29% | 30.00% | 60 | 18 | 42 | 23 | 2 |
| Final | 84.04 | 84.34% | 100.00% | 70 | 70 | 0 | 13 | 2 |

The score uses the 12 weights in [WebApp-OPT v1.0.0](../../KIT/WebApp-OPT/MASTER-PROMPT.md). A check groups one engineering requirement, even when verified on many routes. Viewports, package findings, browser suites and unit assertions are evidence, never additional score points.

- Each category score is 100 × passes ÷ applicable checks. Applicable checks include failures and blocked or unverified requirements. Inapplicable checks are excluded.
- The total is the sum of each unrounded category percentage times its weight. Coverage is (passed + failed) ÷ applicable. Pass rate is passed ÷ performed. A missing baseline measurement receives no credit even when a later test passed.
- A baseline failure counts once as an issue. A failed-to-passed transition counts as a correction. Unverified items are reported separately. This score uses the controls defined below for this audit. It cannot certify legal compliance or release readiness.

## Weighted results

Counts in each pair read **baseline → final**. Select a category for its evidence, corrections and limits.

| Category | Weight | Score / 100 | Performed | Passed | Failed | Blocked | N/A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Technical SEO](02-SEO-AUDIT.md) | 10% | 33.33 → 83.33 | 5 → 5 | 2 → 5 | 3 → 0 | 1 → 1 | 1 → 1 |
| [Metadata and sitemap](03-METADATA-AND-SITEMAP.md) | 8% | 14.29 → 85.71 | 6 → 6 | 1 → 6 | 5 → 0 | 1 → 1 | 0 → 0 |
| [Social and messaging previews](04-SOCIAL-AND-TEXT-PREVIEWS.md) | 8% | 16.67 → 83.33 | 5 → 5 | 1 → 5 | 4 → 0 | 1 → 1 | 0 → 0 |
| [Accessibility](05-ACCESSIBILITY-AUDIT.md) | 15% | 11.11 → 77.78 | 6 → 7 | 1 → 7 | 5 → 0 | 3 → 2 | 0 → 0 |
| [Privacy and cookie consent](06-PRIVACY-AND-COOKIE-CONSENT.md) | 12% | 22.22 → 88.89 | 6 → 8 | 2 → 8 | 4 → 0 | 3 → 1 | 1 → 1 |
| [Grammar and content](07-GRAMMAR-AND-CONTENT.md) | 5% | 16.67 → 83.33 | 5 → 5 | 1 → 5 | 4 → 0 | 1 → 1 | 0 → 0 |
| [Navigation and usability](08-NAVIGATION-AND-UX.md) | 8% | 16.67 → 83.33 | 2 → 5 | 1 → 5 | 1 → 0 | 4 → 1 | 0 → 0 |
| [Responsive design](09-RESPONSIVE-DEVICE-MATRIX.md) | 10% | 28.57 → 85.71 | 5 → 6 | 2 → 6 | 3 → 0 | 2 → 1 | 0 → 0 |
| [PWA and installation](10-PWA-INSTALLATION.md) | 8% | 0.0 → 85.71 | 5 → 6 | 0 → 6 | 5 → 0 | 2 → 1 | 0 → 0 |
| [Branding and icons](11-LOGOS-AND-ICONS.md) | 4% | 16.67 → 83.33 | 5 → 5 | 1 → 5 | 4 → 0 | 1 → 1 | 0 → 0 |
| [Performance](12-PERFORMANCE-AUDIT.md) | 6% | 50.0 → 83.33 | 4 → 5 | 3 → 5 | 1 → 0 | 2 → 1 | 0 → 0 |
| [Security and application health](13-SECURITY-AND-APPLICATION-HEALTH.md) | 6% | 37.5 → 87.5 | 6 → 7 | 3 → 7 | 3 → 0 | 2 → 1 | 0 → 0 |

## Check register

Each group links to its tests and findings. [Open requirements and decisions](17-REMAINING-ISSUES.md) · [Machine-readable results](audit-results.json)

### Technical SEO

[Technical SEO findings and risks](02-SEO-AUDIT.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| seo-01 | 163 sample paths load with HTTP 200 and substantive main content | pass | pass |
| seo-02 | English document and mobile viewport are present | pass | pass |
| seo-03 | Unlisted path returns HTTP 404 instead of the app's 200 fallback | fail | pass |
| seo-04 | Demos, sign-in and protected paths are excluded from search | fail | pass |
| seo-05 | Unconfigured builds opt out of indexing | fail | pass |
| seo-06 | Live crawling, rendering, indexing and search console inspection | blocked | blocked |
| seo-07 | Additional locale alternates for a single English edition | N/A | N/A |

### Metadata and sitemap

[Metadata and sitemap findings and risks](03-METADATA-AND-SITEMAP.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| meta-01 | Raw homepage includes title and description | pass | pass |
| meta-02 | 14 public pages have unique raw titles and descriptions | fail | pass |
| meta-03 | Configured build aligns canonicals and sitemap for eligible paths | fail | pass |
| meta-04 | Configured structured data agrees with route identity | fail | pass |
| meta-05 | SPA navigation removes stale public tags on a demo | fail | pass |
| meta-06 | Invalid origin is rejected and the unset build advertises no sitemap | fail | pass |
| meta-07 | Canonical redirects and sitemap submission on the owner's host | blocked | blocked |

### Social and messaging previews

[Social and messaging previews findings and risks](04-SOCIAL-AND-TEXT-PREVIEWS.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| share-01 | Basic Open Graph title, type and description present | pass | pass |
| share-02 | 14 public pages have reachable, dimensioned share images on the fixture | fail | pass |
| share-03 | Twitter large cards use route-specific metadata | fail | pass |
| share-04 | Clipboard and manual fallback share the public repository | fail | pass |
| share-05 | Web Share sends only reviewed public fields and tolerates cancellation | fail | pass |
| share-06 | Actual recipient previews, platform caches and native share delivery | blocked | blocked |

### Accessibility

[Accessibility findings and risks](05-ACCESSIBILITY-AUDIT.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| access-01 | Help and section controls return focus on Escape | pass | pass |
| access-02 | Skip link precedes the brand and focuses main content | fail | pass |
| access-03 | Site drawer uses valid semantics and contains keyboard focus | fail | pass |
| access-04 | Reading controls return focus on Escape from a preference | fail | pass |
| access-05 | Section jump moves keyboard focus | fail | pass |
| access-06 | HR helper text clears 4.5 to 1 and the 20-page automated sample has no violations | fail | pass |
| access-07 | Reading toggles work by keyboard, persist with consent and reset | blocked | pass |
| access-08 | Manual VoiceOver and NVDA journeys with assistive technology | blocked | blocked |
| access-09 | Full native zoom and accessibility review of all interactive states | blocked | blocked |

### Privacy and cookie consent

[Privacy and cookie consent findings and risks](06-PRIVACY-AND-COOKIE-CONSENT.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| privacy-01 | Default route sweep initiates no external page HTTP requests | pass | pass |
| privacy-02 | Base app has no configured advertising or analytics tracking | pass | pass |
| privacy-03 | No optional reading preference is written before consent | fail | pass |
| privacy-04 | Explicit opt-in persists a chosen setting through process restart | fail | pass |
| privacy-05 | Equivalent rejection and granular keyboard choice work | fail | pass |
| privacy-06 | Revocation removes persisted settings and protects concurrent tabs | fail | pass |
| privacy-07 | Denied storage keeps the controls usable and provides feedback | blocked | pass |
| privacy-08 | Simulated GPC is acknowledged and defaults stay off | blocked | pass |
| privacy-09 | Operator-specific providers, retention, jurisdictions and legal review | blocked | blocked |
| privacy-10 | Third-party ad vendor preferences in an app without ad tags | N/A | N/A |

### Grammar and content

[Grammar and content findings and risks](07-GRAMMAR-AND-CONTENT.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| copy-01 | Public English pages have nonempty main text | pass | pass |
| copy-02 | Home features have distinct descriptions | fail | pass |
| copy-03 | Services describe usable template features | fail | pass |
| copy-04 | Contact copy omits fictitious contact details and states delivery boundary | fail | pass |
| copy-05 | Privacy and changelog text describe the actual template | fail | pass |
| copy-06 | Complete manual review of every FAQ, provider screen and legal document | blocked | blocked |

### Navigation and usability

[Navigation and usability findings and risks](08-NAVIGATION-AND-UX.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| nav-01 | Local route sweep produces no uncaught page errors | pass | pass |
| nav-02 | All 18 drawer links and observed local link destinations resolve | blocked | pass |
| nav-03 | Back and Forward preserve visible navigation targets including removed article fallback | blocked | pass |
| nav-04 | Contact preview validates input, supports edit and reset and sends nothing | fail | pass |
| nav-05 | Local Auth emulator sign-in, refresh, staff denial and sign-out | blocked | pass |
| nav-06 | Live account flows and third-party identity providers | blocked | blocked |

### Responsive design

[Responsive design findings and risks](09-RESPONSIVE-DEVICE-MATRIX.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| layout-01 | Key page matrix has no horizontal document overflow | pass | pass |
| layout-02 | Remaining pages fit the 1366 by 768 desktop viewport | pass | pass |
| layout-03 | HR reports page fits a 320 px viewport | fail | pass |
| layout-04 | HR organization page fits a 320 px viewport | fail | pass |
| layout-05 | Reading panel stays in view at 320 px with high contrast after scroll | fail | pass |
| layout-06 | Four floating panels fit the additional density and text enlargement probes | blocked | pass |
| layout-07 | Physical phones, foldables, TV controls and device-specific input | blocked | blocked |

### PWA and installation

[PWA and installation findings and risks](10-PWA-INSTALLATION.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| pwa-01 | Standalone manifest and required icons pass Chrome installability checks | fail | pass |
| pwa-02 | Install prompt available and simulated dismissal restores focus | fail | pass |
| pwa-03 | All 14 offline public navigations show a retry option and recover online | fail | pass |
| pwa-04 | Offline fallback bypasses protected, API and query routes with empty Cache Storage | fail | pass |
| pwa-05 | Production worker waits during update and is absent in fresh development | fail | pass |
| pwa-06 | Edge Dev, Firefox and WebKit installation guidance and outage recovery | blocked | pass |
| pwa-07 | Real OS install, launch, signed-in use, update, removal and reinstall | blocked | blocked |

### Branding and icons

[Branding and icons findings and risks](11-LOGOS-AND-ICONS.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| art-01 | Header uses the existing monochrome W identity | pass | pass |
| art-02 | Favicon and browser color schemes match the header | fail | pass |
| art-03 | Apple, ICO and standard raster assets decode at expected sizes | fail | pass |
| art-04 | Maskable artwork fits inside the safe circle | fail | pass |
| art-05 | Same-host art regeneration is byte reproducible | fail | pass |
| art-06 | Installed OS icon and splash screen on target devices | blocked | blocked |

### Performance

[Performance findings and risks](12-PERFORMANCE-AUDIT.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| perf-01 | Local default mobile and desktop LCP below 2500 ms | pass | pass |
| perf-02 | Local default mobile and desktop CLS below 0.1 | pass | pass |
| perf-03 | Default mobile and desktop Lighthouse performance at least 90 | pass | pass |
| perf-04 | Home skips the large FAQ payload until Help is opened | fail | pass |
| perf-05 | Local interaction timing samples below 200 ms in navigation probes | blocked | pass |
| perf-06 | Field p75 LCP, INP and CLS on a deployed site | blocked | blocked |

### Security and application health

[Security and application health findings and risks](13-SECURITY-AND-APPLICATION-HEALTH.md)

| Check | Requirement | Before | After |
| --- | --- | --- | --- |
| health-01 | Baseline and repaired production builds succeed | pass | pass |
| health-02 | No critical or high npm advisories across three dependency trees | pass | pass |
| health-03 | Root dependency tree has no known moderate advisories | fail | pass |
| health-04 | Gusto Functions tree has no known moderate advisories | fail | pass |
| health-05 | WebAppXai Functions tree has no known moderate advisories | fail | pass |
| health-06 | Hosting configuration declares framing and MIME protections | pass | pass |
| health-07 | Full template checks, drift check and Hosting preflight on the repaired source | blocked | pass |
| health-08 | Live TLS, deployed policy enforcement and provider access controls | blocked | blocked |
