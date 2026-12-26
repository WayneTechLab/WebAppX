# 14 · Changes implemented

The repairs are scoped to the public template and its tests. The [machine-readable audit](audit-results.json) maps each grouped check to its category report. This inventory excludes the report folder itself.

| Area | What changed |
| --- | --- |
| Search and previews | Route-specific static HTML heads, error handling, origin validation, robots and sitemap output, canonical metadata, linked data and sharing cards |
| Interaction | Skip links, semantic drawer, keyboard containment, focus restoration, section jumps, safe areas, high contrast and HR table reflow |
| Privacy | Optional display persistence, rejection, withdrawal, cross-tab protection, storage denial feedback and revised privacy copy |
| Content and load | Accurate contact preview, services, links, copy and FAQ answers. Deferred Help bundle with a three-answer fallback |
| Installation | Brand-matched artwork, manifest, install guidance and a network-first public outage notice with no response cache |
| Maintenance | Dependency lock updates, six Chrome probes, explicit storage consent in reload fixtures, reviewed starter and capability bindings, kit, README and wiki |

## Regression work

Two multi-tab storage races surfaced during implementation. One tab could overwrite settings on opt-in, and a stale customization panel could reauthorize withdrawn storage. Both now have automated tests. An outdated history offset also hid the CMS list heading on Back. Focus restoration now owns scroll position during guarded navigation. These intermediate findings are described separately from baseline counts.

Portal tests now expect an empty first visit or explicitly enable storage before expecting text size to survive a reload. The reviewed payroll test digest was refreshed. HR and Gusto source checks correctly rejected changed file fingerprints. Reviewed changes in `HrWorkspace.tsx` and `HrInsights.tsx` concern layout, contrast and table access. `navigation.ts` handles browser history and `router.tsx` normalizes static index documents and updates page metadata. Role grants, cases and provider boundaries are unchanged.

No managed release, blank project seed, private model, external account or live site was updated by these repairs. The standalone kit retains the supplied master prompt and checksum.

## File inventory

[A = added, M = modified. Full comparison on GitHub](https://github.com/WayneTechLab/WebAppX/compare/76f6bac...414eef9)

```text
M	.SYSTEMX/KIT/README.md
A	.SYSTEMX/KIT/WebApp-OPT/CHECKSUMS.sha256
A	.SYSTEMX/KIT/WebApp-OPT/MASTER-PROMPT.md
A	.SYSTEMX/KIT/WebApp-OPT/SYSTEMX-KIT-INDEX.md
M	.SYSTEMX/Template/starter/public/favicon.svg
M	.SYSTEMX/Template/starter/src/pages/ContactPage.tsx
M	.SYSTEMX/Template/starter/src/pages/ServicesPage.tsx
M	README.md
M	docs/GUSTO-CAPABILITY-GAPS.md
M	docs/HR-ROLE-EXAMPLES.md
M	docs/evidence/gusto-capability-gaps.json
M	firebase.json
M	index.html
M	integrations/gusto/functions/package-lock.json
M	integrations/webappxai/functions/package-lock.json
M	package-lock.json
A	public/apple-touch-icon.png
A	public/favicon-16.png
A	public/favicon-32.png
A	public/favicon-48.png
A	public/favicon.ico
M	public/favicon.svg
A	public/icon-1024.png
A	public/icon-192.png
A	public/icon-512.png
A	public/manifest.webmanifest
A	public/maskable-192.png
A	public/maskable-512.png
A	public/social/about.png
A	public/social/accessibility.png
A	public/social/changelog.png
A	public/social/contact.png
A	public/social/docs.png
A	public/social/faq.png
A	public/social/features.png
A	public/social/home.png
A	public/social/privacy.png
A	public/social/security.png
A	public/social/services.png
A	public/social/social.png
A	public/social/support.png
A	public/social/terms.png
A	public/sw.js
A	scripts/generate-webapp-art.mjs
A	scripts/page-metadata.ts
M	scripts/starter-parity.json
M	src/components/layout/Footer.tsx
M	src/components/layout/Navbar.tsx
A	src/components/layout/StorageChoices.tsx
M	src/components/shell/AccessibilityPageControl.tsx
M	src/components/shell/HelpDeskChat.tsx
A	src/components/shell/InstallApp.tsx
M	src/components/shell/PageSnapMenu.tsx
M	src/hooks/useAccessibilityPreferences.ts
M	src/hr/components/HrInsights.tsx
M	src/hr/components/HrWorkspace.tsx
M	src/index.css
A	src/lib/display-storage.ts
M	src/lib/navigation.ts
A	src/lib/page-metadata.ts
M	src/pages/ContactPage.tsx
M	src/pages/DocsPage.tsx
M	src/pages/HomePage.tsx
M	src/pages/LoginPage.tsx
M	src/pages/ServicesPage.tsx
M	src/pages/SocialPage.tsx
M	src/pages/StandardPage.tsx
M	src/router.tsx
M	src/webappxai/helpdesk-faq.json
M	tests/browser/cms-crm-lifecycles.mjs
M	tests/browser/crm-merge.mjs
M	tests/browser/evaluator-demos.mjs
M	tests/browser/payroll-control-harness.test.mjs
M	tests/browser/payroll-control.mjs
M	tests/browser/payroll-lifecycle.mjs
M	tests/browser/portal-lifecycle.mjs
M	tests/browser/portal-maturity.mjs
M	tests/browser/portal-quality.mjs
M	tests/browser/portals-smoke.mjs
M	tests/browser/recruiting.mjs
M	tests/browser/sdk-quality.mjs
A	tests/browser/webapp-opt-editorial.mjs
A	tests/browser/webapp-opt-metadata.mjs
A	tests/browser/webapp-opt-privacy.mjs
A	tests/browser/webapp-opt-pwa.mjs
A	tests/browser/webapp-opt-shell.mjs
A	tests/browser/webapp-opt.mjs
M	tests/fixtures/hr-capability-examples.json
M	vite.config.ts
M	wiki/Home.md
A	wiki/WebApp-Optimization.md
M	wiki/_Sidebar.md
```

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
