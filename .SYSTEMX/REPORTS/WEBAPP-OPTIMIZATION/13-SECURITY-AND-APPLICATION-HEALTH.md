# 13 · Security and application health

The original npm reports listed 10 moderate findings at root, eight for Gusto Functions and one for WebAppXai Functions. These are package-tree counts and may overlap. Each tree now reports **zero known advisories** in the audit snapshot. Lockfile updates stay within existing dependency declarations. No force upgrade was used. [Counts by severity](dependency-audits.json)

| Check | Evidence and limit |
| --- | --- |
| Navigation and errors | Both 163-route sweeps had zero uncaught page errors and zero off-origin HTTP requests. The unknown route now returns 404. Local development with no Firebase configuration logs an expected warning. |
| Account boundary | A disposable Auth emulator user was denied staff access. A sign-out restored the gate. Anonymous HR examples show entry shells and mock roles operate on fictional data. Real provider authorization needs a separate review. |
| Delivery | Local Hosting configuration declares nosniff, DENY framing, HSTS, permissions, referrer and opener policies. The main CSP still permits inline code and broad HTTPS origins. The model worker has a separate restricted policy. Review each actual SDK, narrow CSP and verify response headers on the approved host before launch. |
| Caches | The public offline intercept excludes API, account and query-bearing paths and keeps Cache Storage empty. Private model weights are absent. Offline access to authenticated data was outside scope. |
| Build isolation | Template validation, production isolation and Hosting preflight protect the managed release, starter and research data. Preflight skipped commit, push and deploy. [Verification log](verification.txt) |
| Remaining exposure | No live TLS, deployed headers, real accounts, Gusto transactions or provider credentials were tested. An audit snapshot cannot rule out undisclosed vulnerabilities. |

The controls apply to the reviewed template revision. Repeat audits when adopting a different dependency graph or enabling live integrations.

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
