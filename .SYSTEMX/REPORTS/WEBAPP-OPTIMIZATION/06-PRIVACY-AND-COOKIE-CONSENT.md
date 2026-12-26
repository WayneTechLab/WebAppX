# 06 · Privacy and cookie consent

Ten Chrome checks passed on the production preview with Firebase unconfigured. [Storage and request observations](privacy.json) contain 17 snapshots from five launches using disposable profiles. Chrome recorded **110 loopback HTTP requests, zero external page requests and zero uncaught errors**. In those snapshots there were no cookies, session storage keys, cache stores, IndexedDB databases or document overflow. This evidence concerns the display-choice journey.

The original app wrote reading preferences as soon as the hook ran. The new footer offers equal Accept all and Reject all buttons plus customization. There is one optional category. No advertising or analytics trackers are configured. The two relevant local storage keys are `webappx.display-consent.v1` and `sfwa-wtl:accessibility-preferences`. A saved refusal records the choice. The optional display key is removed on withdrawal.

* Before consent, changing text size to extra large increased the root font from 16 to 20 px with zero local storage keys. A refresh returned it to 16 px.
* Accept all persisted the choice and the settings in two local storage keys. The 20 px root size survived navigation to the privacy page, refresh and a real Chrome process restart with the same temporary profile.
* Reject all removed the settings and retained only the refusal. Current appearance stayed active until reload. An already open tab could no longer write settings.
* A second tab originally overwrote the user's saved text size when opt-in changed. An open customization panel could also reauthorize a withdrawn choice with a stale checkbox. Both issues were reproduced, repaired and retested.
* A keyboard sequence moved from Privacy and cookies to equally accessible Accept all and Reject all actions and then to customization. Space toggled the optional checkbox and Enter saved changes and restored focus to the summary. The simulated GPC signal was detected. The template had no marketing or analytics category to enable. A simulated browser storage denial at 320 × 568 returned feedback and kept in-memory text changes usable.

[View the mobile customization panel](screenshots/after-privacy.png). GPC and browser storage denial were simulated. Locale settings do not establish jurisdiction. The instrumentation counts HTTP requests originating in the tested pages. It cannot establish what an adopter's SDK or a production server logs.

Workspace saves, requested downloads and account sessions remain independent. The production worker keeps no response cache. Review the actual processing inventory, retention, access requests, vendor options and privacy notices with the operator before release. See [MDN on Sec-GPC](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Sec-GPC) and [ICO storage guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-we-manage-consent-in-practice/). This is an engineering check only.

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
