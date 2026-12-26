# 04 · Social and text previews

The baseline contained only a common Open Graph title, type and description. The configured test build served 14 distinct public pages with share images, absolute page addresses and large-image cards. Chrome decoded the images at 1200 × 630. The app suppresses public tags on excluded routes. See [card metadata](metadata-fixture.json) and the [Open Graph protocol](https://ogp.me/).

## Simulated link previews

These visual checks use the title, caption, image and host from the local configured HTML. The reserved hostname has no public deployment.

| Home | Docs | Contact |
| --- | --- | --- |
| ![Simulated home card](screenshots/simulated-home.png) | ![Simulated docs card](screenshots/simulated-docs.png) | ![Simulated contact card](screenshots/simulated-contact.png) |

## Social page

Chrome's Clipboard API returned the exact public repository URL after the copy action. Web Share was exposed. A simulated Web Share handler received only the project title and public repository URL regardless of local query and fragment. Cancellation and manual-copy fallback passed. No messages were sent, native recipients and app rendering remain untested. All six external links in Docs and Social returned HTTP 200 after redirects, including the public company site, repository, wiki, setup and dependency references. No additional social account links were assumed.

[Original page](screenshots/before-social-desktop.png) · [Repaired page](screenshots/after-social-desktop.png)

Before a public release, replace template links with approved destinations and verify real recipient previews in the target channels. SMS, iMessage, WhatsApp, Slack, LinkedIn and other third-party preview caches were not contacted.

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
