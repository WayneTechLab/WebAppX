# 16 · Production readiness

**Production readiness — NOT READY.** The code is suitable for local template evaluation. No production domain or delivery target was provided. No operator approved a public launch. A local build and Hosting preflight cannot establish readiness of an adopted site.

| Acceptance area | Local evidence | Required before a public launch |
| --- | --- | --- |
| Build, types, health | Production bundle, type check, regression and dependency evidence in [test results](15-TEST-RESULTS.md) | Verify the adopted lockfiles, live headers, permissions, integrations and real data boundaries |
| Public pages and search | Public HTML, sitemap and card parity on a reserved fixture. Unknown paths return 404 | Select the domain, authorize public copy, verify crawler rendering, redirects and end-user previews |
| Privacy | Display storage off by default, opt-in, withdrawal, multi-tab and blocked-storage tests | Review actual vendors, legal notices, user controls and retention |
| Accessibility and navigation | Automated contrast and keyboard samples, Chrome route sweep, menu and history tests | Verify real screen readers, zoom, native inputs and all critical workflows |
| Presentation | 1,386 layout observations plus screenshots, installability events and offline tests | Complete physical device and installed-app checks, review art and share targets |
| Performance | Local measurements for both default and configured builds | Profile cold Help use, repeat mobile runs and monitor actual traffic |

## Adoption and rollback

1. Keep the build origin unset on development and staging. Review the contact destination, branding, canonical origin, terms, cookie and vendor scopes before enabling indexing. Do not publish the reserved fixture.
2. Test the actual approved build on an authorized staging target. Repeat [the local procedure](../../../wiki/WebApp-Optimization.md) and complete the [open checks](17-REMAINING-ISSUES.md).
3. If a release needs rollback, use an explicitly reviewed prior build and the matching route configuration. Test installed clients with an updated worker script at the same URL. A previously registered worker can outlive a page change. Preserve existing user data. Do not erase browser storage as a rollback shortcut.

No critical issue was observed in the checks completed here. Open production gates prevent any claim of certification or production acceptance.

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
