# 08 · Navigation and UX

Chrome opened all **18 drawer links** with touch input and checked **260 distinct internal link targets** collected from rendered pages. No target returned a non-200 response. This HTTP check does not prove the existence of every fragment or authorize protected requests. Back and Forward navigation succeeded. [Navigation measurements](navigation.json) include the actual routes, timings and panel widths.

- The new native dialog opens from the top bar. Forward and reverse Tab stay inside it. Escape and backdrop dismissal restore the opener. The first keyboard action now reaches a skip link. Section jumps move focus with the hash.
- The CMS removed-article Back case exposed a scroll race during regression testing. Chrome's native history restoration applied an obsolete offset after app focus. The active navigation guard now manages scroll restoration and restores the original browser setting during cleanup. In five repeat trials the list heading changed from y = −132 to y = 972 in a 1080 px viewport. The foundation suite passed 23 checks and the navigation unit suite passed 27.
- Contact rejects whitespace-only fields and invalid email. Preview, edit and clear keep input in the current tab. There is no mail transport. [Content evidence](07-GRAMMAR-AND-CONTENT.md) describes the long-input test.
- Chrome created a disposable Level 1 Firebase Auth emulator user, retained the session on refresh, refused staff access, signed out, verified the gate and signed in and out again. It observed no nonlocal page requests. The optional LAN status service was absent on this isolated development port. Production Firebase and external identity providers were not enabled.

[Original drawer](screenshots/before-access-nav.png) · [Repaired drawer](screenshots/after-access-nav.png) · [Repaired Help desk](screenshots/after-access-help.png)

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
