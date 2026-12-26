# WebApp-OPT local audit and replay

WebAppX is a template with no production domain. The [December 26 audit](https://github.com/WayneTechLab/WebAppX/blob/main/.SYSTEMX/REPORTS/WEBAPP-OPTIMIZATION/00-EXECUTIVE-SUMMARY.md) compares the original main branch with the repaired app. Read the [scorecard](https://github.com/WayneTechLab/WebAppX/blob/main/.SYSTEMX/REPORTS/WEBAPP-OPTIMIZATION/SCORECARD.md) for test scope and the [evidence directory](https://github.com/WayneTechLab/WebAppX/tree/main/.SYSTEMX/REPORTS/WEBAPP-OPTIMIZATION) for screenshots, privacy observations, audit data and release blockers.

## Try it locally

Use Node 24, npm 11 and installed Google Chrome. Start from a fresh clone without production credentials. In the repository root run

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open the loopback address printed by Vite in a separate Chrome profile. Use a different port if occupied. Keep the preview running.

1. Press Tab to skip to the main content. Open the menu, check the first and last links with the keyboard and press Escape. Focus should return to the menu button.
2. Open the reading controls and choose extra-large text. The change lasts for this tab. In the footer choose **Accept all**, reload and check the size again. **Reject all** removes saved display settings. A reload then uses defaults. Demo workspaces and account storage remain separate.
3. On Contact, submit an invalid email and then preview a fictional message. Editing or clearing the form resets the preview. No message is sent.
4. Open Help to load the FAQ. It works without model weights or a sign-in. Try the HR reporting table at 320 CSS pixels. Scroll the table horizontally within its container.
5. In a production preview open the footer installation guidance. Browser support and prior installs affect whether an install button appears. After worker activation, set Chrome DevTools to offline and navigate to `/docs`. Expect a local 503 notice. Reconnect and retry. Login, API, private and query-bearing navigations do not receive this fallback.

## Replay the checks

Run in another shell from the same root. Use an external temporary folder to keep test output separate from the checked-in audit. The optional accessibility scanner runs from that folder.

```sh
url=http://127.0.0.1:4173
out="$(mktemp -d)"
npm install --prefix "$out" --no-save --ignore-scripts axe-core@4.14.1
node tests/browser/webapp-opt.mjs "$url" "$out" "$out/node_modules/axe-core/axe.min.js"
node tests/browser/webapp-opt-shell.mjs "$url"
node tests/browser/webapp-opt-editorial.mjs "$url"
node tests/browser/webapp-opt-privacy.mjs "$url" "$out"
PWA_SCREENSHOTS="$out" node tests/browser/webapp-opt-pwa.mjs "$url"
node tests/browser/webapp-opt-metadata.mjs "$url"
```

The runner checks 163 representative paths, with 55 sizes on each of 20 key pages and two sizes on each of the remaining 143. Inspect automated review items and screenshots manually. Real assistive technologies, native installs, OS sharing, production TLS, crawler indexing and field performance require separate checks.

## Review a candidate public build

Leave `WEBAPPX_PUBLIC_ORIGIN` **unset** for local use, staging and shared template builds. The default emits no canonical, an unadvertised empty sitemap and `noindex` on every page. To verify the configured branch without deploying, stop the first preview and build with this reserved example origin.

```sh
WEBAPPX_PUBLIC_ORIGIN=https://webappx.example npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Run `node tests/browser/webapp-opt-metadata.mjs http://127.0.0.1:4173 https://webappx.example`. The test reads local HTML and assets, compares 14 public sitemap entries with their canonicals and verifies exclusion of demos, auth and system pages. Never publish the example build. Stop the preview and run `npm run build` with the variable unset to restore the default.

For an adopted app, review `src/lib/page-metadata.ts`, routes, worker allowlist, actual accounts, privacy terms and canonical host together. Change the mark and run `node scripts/generate-webapp-art.mjs` with project Chromium installed if brand assets change. Review the [release decisions](https://github.com/WayneTechLab/WebAppX/blob/main/.SYSTEMX/REPORTS/WEBAPP-OPTIMIZATION/16-PRODUCTION-READINESS.md) before publishing a website. A Git push and Hosting preflight do not deploy this site.
