# 00 · Executive summary

**WebAppX 3.4.0 · December 26, 2026 · Local template audit**

**Production status — NOT READY.** The repaired React, TypeScript, Vite, Tailwind and Firebase template passed the executed local controls. It has no production domain. No website, provider, real account or private checkpoint was published. The 13 unverified checks require an adopting site, operator review or device access.

[Scorecard](SCORECARD.md) · [Audit JSON](audit-results.json) · [Verification extracts](verification.txt) · [Screenshots](screenshots/) · [Replay guide](../../../wiki/WebApp-Optimization.md)

| Build | Score / 100 | Coverage | Pass rate | Performed | Pass | Fail | Blocked | N/A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | 21.08 | 72.29% | 30.00% | 60 | 18 | 42 | 23 | 2 |
| Final | 84.04 | 84.34% | 100.00% | 70 | 70 | 0 | 13 | 2 |

All **42 grouped baseline failures** passed their local retests. **Zero known failed controls remain and 13 are unverified.** The checklist includes 83 applicable requirements and two exclusions. The low baseline reflects missing features and unmeasured requirements as well as defects. The scores describe this audit scope, not a compliance rating.

## Results that affect users

- Opening the home page now loads **1.67 MB** of decoded JavaScript, down from **5.81 MB**. The FAQ module loads when Help opens. The large deferred download still merits attention.
- All 163 route samples rendered. Horizontal document overflow fell from two cases to zero in 1,386 layout checks. HR reports still support scrolling within their table. The menu, reading controls, section jumps and Back navigation retain visible focus.
- Display settings work before consent. Storage requires an explicit choice. Revocation removes saved settings and stale tabs cannot restore the previous choice. A disposable Firebase account could sign in and out but could not open the staff area.
- A reserved-domain build produced 14 matching sitemap and canonical entries. The default keeps search indexing disabled. Chrome offered installation and showed a safe notice for offline public pages. Native installs and actual message delivery remain unverified.
- Dependency audits fell from 10, 8 and 1 moderate findings to zero across the app, Gusto and WebAppXai trees. CI resumed after the HR source review and a repeat LAN preservation check. Preflight skipped publishing and deployment.

## Complete report

- [01 · WebAppX application inventory](01-APPLICATION-INVENTORY.md)
- [02 · SEO audit](02-SEO-AUDIT.md)
- [03 · Metadata and sitemap](03-METADATA-AND-SITEMAP.md)
- [04 · Social and text previews](04-SOCIAL-AND-TEXT-PREVIEWS.md)
- [05 · Accessibility audit](05-ACCESSIBILITY-AUDIT.md)
- [06 · Privacy and cookie consent](06-PRIVACY-AND-COOKIE-CONSENT.md)
- [07 · Grammar and content](07-GRAMMAR-AND-CONTENT.md)
- [08 · Navigation and UX](08-NAVIGATION-AND-UX.md)
- [09 · Responsive device matrix](09-RESPONSIVE-DEVICE-MATRIX.md)
- [10 · PWA installation](10-PWA-INSTALLATION.md)
- [11 · Logos and icons](11-LOGOS-AND-ICONS.md)
- [12 · Performance audit](12-PERFORMANCE-AUDIT.md)
- [13 · Security and application health](13-SECURITY-AND-APPLICATION-HEALTH.md)
- [14 · Changes implemented](14-CHANGES-IMPLEMENTED.md)
- [15 · Test results](15-TEST-RESULTS.md)
- [16 · Production readiness](16-PRODUCTION-READINESS.md)
- [17 · Remaining issues](17-REMAINING-ISSUES.md)

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
