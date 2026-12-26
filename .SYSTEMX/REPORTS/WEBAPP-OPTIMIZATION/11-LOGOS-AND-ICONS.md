# 11 · Logos and icons

The base app had a purple lightning SVG. The header uses a white W on a black rounded square. The About page describes a black, white and gray template. The replacement follows that existing WebAppX identity, independent of the Wayne Tech Lab client brand kits.

The new vector favicon is also the raster master. The SVG changes fills between #0a0a0a and white when the browser prefers a dark background. The 1024, 512 and 192 px standard icons and 48, 32 and 16 px favicons have transparent corners. The ICO embeds all three favicon PNG sizes. The Apple 180 px and maskable 192 and 512 px icons use a solid background so the OS can apply a mask.

Chrome 159.0.8154.113 decoded 23/23 PNGs with their expected dimensions. Browser pixel checks put the furthest visible letter pixel at 33.60% of width from center for 192 and 33.85% for 512, inside the 40% mask radius. All four manifest entries point to the matching image sizes. Both vector color schemes returned the expected foreground and background fills. The ICO directory entries matched all three source PNGs byte for byte.

All 14 1200 × 630 route cards in public/social use the WebAppX name, letter mark and a route-specific heading and caption. The homepage fallback is /social/home.png. These are delivered assets. Actual platform previews, OS icon placement, and native installation require separate testing.

Regenerate with `node scripts/generate-webapp-art.mjs` after installing project Chromium. Two consecutive runs on the same host produced identical SHA-256 hashes on all 24 outputs. Font rendering can vary by platform. Keep the source SVG and reviewed derivative files together.

[Raster, vector and mask measurements](icons.json) · [Simulated share previews](04-SOCIAL-AND-TEXT-PREVIEWS.md)

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
