# 15 · Test results

Google Chrome 159.0.8154.113 ran through Playwright on macOS with disposable profiles. The main comparison used `76f6bac` and `414eef9`. The latter is the repaired application source. The reports have a separate commit. The configured-origin repeat preceded the final CSS-only change to the HR table. Node 24.18.0 and npm 11.16.0 ran in an isolated checkout. The owner's other edits and credentials were outside the comparison.

| Procedure | Outcome and evidence |
| --- | --- |
| Route and reflow sweep | 163 responses with main content, 1,386 layout probes, zero document overflows after repair. Expected 404 on missing route. [Data](browser-checks.json) |
| Keyboard and reading controls | Shell checks passed. 20 desktop and 40 phone-width axe scans, plus seven overlay states. [Review details](05-ACCESSIBILITY-AUDIT.md) |
| Storage | Ten checks, 110 loopback HTTP requests, no external page requests, 17 observations. [Privacy log](privacy.json) |
| Editorial and navigation | Input validation, long message, local preview, copy, cancellation and fallback passed. 18 touch navigation targets, 260 local link destinations. [Navigation](navigation.json) |
| Metadata | 163 examples, 14 eligible cards and three missing paths in both modes. Local Hosting emulator checked the configured policy. [Reference HTML fields](metadata-fixture.json) |
| PWA | Installability, offer, simulated dismissal, 14 outage fallbacks, four bypasses, reconnect and isolated worker replacement verified. [Details](10-PWA-INSTALLATION.md) |
| Firebase Auth emulator | Create, refresh, staff denial, sign out, sign in and sign out in Chrome passed. All accounts and destinations were local. |
| Lab performance | Default and configured builds, mobile and desktop profiles. [Measurements](12-PERFORMANCE-AUDIT.md) |
| Dependencies | All three final npm audit reports clean. [Counts](dependency-audits.json) |
| Template and Hosting | No host drift. Starter and immutable release checks passed. Hosting preflight ran 141 tests, zero failures. No deploy, push or version change in preflight. |
| CI sequence | 81/81 ordered checks completed across the initial run and continuation. See [verification extracts](verification.txt). |

## Retests and limits

The original audit failed on the soft 404, layout and contrast findings. Earlier CI attempts hit local session probe timeouts and a payroll fixture digest mismatch. Browser dry runs exposed a CMS scroll race and test fixtures that expected display storage without consent. The corrected runs retained the same reload, role, focus and data assertions. The sign-out check now waits for the signed-out UI.

`npm run ci:all` stopped at the reviewed HR source guard. After reviewing and refreshing both HR and Gusto bindings, the remaining commands ran from that guard in `scripts/check-template.sh` order, with each return code checked. The LAN layout run detected a concurrent edit to the report table stylesheet. It was repeated with stable source before continuing. The final table CSS also received the complete Chrome matrix, mobile scans and another Hosting preflight. This is split-run evidence. The independent local browser and audit checks are grouped separately from repository CI. Unavailable production checks receive no score credit.

[Replay the Chrome procedures](../../../wiki/WebApp-Optimization.md). The six test scripts use an installed Chrome and the route inventory. The capture also used axe-core 4.14.1 and local Lighthouse. No browser profile, token, customer record or raw machine log is part of these reports.

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
