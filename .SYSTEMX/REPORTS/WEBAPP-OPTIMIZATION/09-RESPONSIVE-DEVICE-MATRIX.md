# 09 · Responsive device matrix

The [route and size evidence](browser-checks.json) covers 20 primary pages at 55 sizes plus 143 additional paths at 320 × 568 and 1366 × 768. That is **1,386 checks per build**. There are 54 distinct sizes in the primary set because 360 × 800 occurs in both the required list and the breakpoint sweep.

| Case | Before | After |
| --- | ---: | ---: |
| Primary pages with document overflow | 0/1,100 | 0/1,100 |
| Other paths with document overflow | 2/286 | 0/286 |
| HR reporting document at 320 px | 602 px | 320 px |
| HR organization document at 320 px | 506 px | 320 px |

A separate mobile emulation run recorded a 603 px layout viewport on the original reporting page and 320 px after repair. Its mobile viewport calculation differs by one pixel from the desktop resize matrix. See [the mobile data](mobile.json), [reports before](screenshots/before-hr-reports.png), [reports after](screenshots/after-hr-reports.png), [organization before](screenshots/before-hr-organization.png) and [organization after](screenshots/after-hr-organization.png).

A screenshot review found a split Department heading inside the scrollable region. The final Chrome test checks that the heading fits one line and that ArrowRight scrolls the report with keyboard focus. The grids now shrink with their parents. Narrow two-column tables can fit their container. Wide reports scroll inside a named, keyboard-focusable region. The screen width assertion compares document scroll width with viewport width. It cannot detect every clipped child, overlay or touch target.

## Required CSS viewports

320 × 568, 360 × 640, 360 × 800, 375 × 667, 390 × 844, 393 × 852, 412 × 915, 430 × 932, 440 × 956, 344 × 882, 768 × 900, 600 × 960, 768 × 1024, 820 × 1180, 1024 × 1366, 1280 × 720, 1366 × 768, 1440 × 900, 1600 × 900, 1920 × 1080, 2048 × 1080, 2560 × 1440, 2560 × 1080, 3440 × 1440, 3840 × 1600, 5120 × 1440, 3840 × 2160, 4096 × 2160, 5120 × 2880, 6016 × 3384, 7680 × 4320.

The 800 px high sweep checks one pixel below, at and above widths 360, 380, 640, 768, 1024, 1280 and 1536. Extra layouts include 844 × 390, 932 × 430 and 320 × 256. [Panel measurements](navigation.json) cover simulated pixel densities, text enlargement and menu behavior. These are browser viewports. Physical posture changes, phone keyboards, TV remotes, overscan and a full browser zoom matrix still need device testing.

| Page | Before | After |
| --- | --- | --- |
| Home | [Mobile](screenshots/before-home-mobile.png) · [Desktop](screenshots/before-home-desktop.png) | [Mobile](screenshots/after-home-mobile.png) · [Desktop](screenshots/after-home-desktop.png) |
| Portal directory | [Mobile](screenshots/before-portals-mobile.png) · [Desktop](screenshots/before-portals-desktop.png) | [Mobile](screenshots/after-portals-mobile.png) · [Desktop](screenshots/after-portals-desktop.png) |
| Contact | [Mobile](screenshots/before-contact-mobile.png) · [Desktop](screenshots/before-contact-desktop.png) | [Mobile](screenshots/after-contact-mobile.png) · [Desktop](screenshots/after-contact-desktop.png) |

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
