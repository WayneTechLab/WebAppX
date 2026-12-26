# 05 · Accessibility audit

Chrome 159.0.8154.113 on macOS, isolated local production preview, 320 × 568 CSS pixels, account-free homepage. Original build at 76f6bac. Re-run the repaired behavior with `node tests/browser/webapp-opt-shell.mjs http://127.0.0.1:4173` against a production preview on that port. Scoped ESLint and production build succeeded.

| Finding | Baseline | Repaired |
| --- | --- | --- |
| First keyboard stop | Brand link | Skip to main content, Enter focuses main |
| Site navigation semantics | axe-core 4.14.1 flagged five invalid roles | Native modal dialog and four primary links, zero such nodes |
| Drawer keyboard containment | Reverse Tab escaped | Both Tab directions wrap and Escape returns focus |
| Settings viewport | Panel starts 74 px above viewport | Panel starts 16 px from top, scrollable |
| Enlarged high contrast after scrolling down 200 px | Panel starts 579 px above viewport | Starts 35 px from top, unchanged by scroll |
| Preference focus | Escape from High contrast lost focus | Escape restores trigger, hidden travel buttons removed from tab order |
| Page section jump | Scroll and hash only | Focus follows hash, Escape returns to trigger |
| FAQ loading | 4,074,012-byte FAQ module requested on home load | Deferred until Help opens, with fallback for import failure |

Seven sampled axe-core scans covering first focus, site menu, section menu, Help, settings, extra-large high contrast and that state scrolled had no violations after repair for tags wcag2a, wcag2aa, wcag21aa, wcag22aa, best-practice. This is partial automated coverage. Additional Chrome checks verified that Text size, High contrast and Reduce motion toggles responded to keyboard activation. High contrast persisted after opt-in and reload and reverted on reset. At 200% root font size all four panels had client width equal to scroll width in the 320 px viewport. CSS text enlargement differs from browser zoom. No screen reader or physical device claims. No dark theme was added. The standard theme now renders native controls in the same light scheme as the template.

## Contrast and review

The small HR role hint measured **4.35∶1** before and **5.27∶1** after changing the text from RGB 115 to RGB 102 on RGB 245 gray. The check used browser-resolved, 8-bit color values. Compare with [WCAG 2.2, contrast minimum](https://www.w3.org/TR/WCAG22/#contrast-minimum).

The separate 20-page scan went from one serious HR contrast violation to zero violations. A reference to a closed drawer was limited to its mounted state. Four pages still had automated contrast review items where other elements overlapped the sample. Scrolling each text sample into view and checking its computed colors gave 7.81∶1 for Docs, Features and Privacy and 10.17∶1 for the portal status. The calculation composites ancestor background colors on white using the browser canvas. Fixed Help and reading controls can overlay the viewport edge during scrolling. Inspect real zoom, focus and mobile keyboard behavior before release.

Another [40 mobile scans](mobile.json) at 320 and 390 px had no violations. The browser could not automatically resolve contrast for 15 mobile samples. The same compositing check measured 7.81∶1 to 13.03∶1 for those text samples. Recheck any new images or gradients visually.

[Measured colors](contrast.json) · [Per-route rule results and unresolved scanner items](browser-checks.json)

Chrome at 1280 × 720 with an intentionally interrupted WebAppXaiPanel script request displayed the fallback status and all three local FAQ entries in the Help panel. Dismissing site navigation by clicking the backdrop returned focus to the trigger.

| Reading settings | Original | Repaired |
| --- | --- | --- |
| Normal text | ![Controls cropped above top](screenshots/before-access-settings.png) | ![Scrollable panel](screenshots/after-access-settings.png) |
| High contrast after scroll | ![Panel shifted off screen](screenshots/before-access-scrolled.png) | ![Panel stays visible](screenshots/after-access-scrolled.png) |

A screen reader user should verify announcement order, dialog boundaries, validation and recovery in all adopted workflows. Automated tests alone cannot establish WCAG or ADA conformance.

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
