# 12 · Performance audit

On a cold home visit Chrome decoded **5,807,830 → 1,674,434 bytes** of JavaScript, a **71.2% reduction**. The former 4,074,012-byte FAQ module arrived on the first visit. Opening Help now triggers the download. Blocking that import still leaves three initial answers available. The size change measures decoded JavaScript separately from transferred resources.

## Lighthouse 13.9.1 on local Google Chrome

| Build | Profile | Perf | A11y | SEO | Best practices | FCP ms | LCP ms | TBT ms | CLS | Total bytes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | mobile | 99 | 100 | 100 | 100 | 759 | 759 | 115 | 0.00000 | 1,407,704 |
| Baseline | desktop | 100 | 100 | 100 | 100 | 204 | 204 | 0 | 0.00000 | 1,407,704 |
| Default | mobile | 100 | 100 | 63 | 100 | 753 | 753 | 0 | 0.00110 | 462,259 |
| Default | desktop | 100 | 100 | 63 | 100 | 204 | 204 | 0 | 0.00020 | 462,259 |
| Origin fixture | mobile | 86 | 100 | 100 | 100 | 762 | 762 | 562 | 0.00110 | 462,269 |
| Origin fixture | desktop | 100 | 100 | 100 | 100 | 223 | 223 | 0 | 0.00020 | 462,269 |
| Origin repeat | mobile | 100 | 100 | 100 | 100 | 753 | 753 | 0 | 0.00110 | 462,423 |
| Origin repeat | desktop | 100 | 100 | 100 | 100 | 205 | 205 | 0 | 0.00020 | 462,423 |

[Raw measurement summary](performance.json) · [Script bytes per navigation](browser-checks.json) · [Interaction timings](navigation.json)

The default SEO score reflects the deliberate `noindex` policy. The configured fixture restored eligibility and scored 100 for SEO. Its separate mobile run also recorded 562 ms of blocking while other local work ran. The configured release repeat scored 100 on both profiles with 0 ms TBT. The slower result is included because single-run lab scores vary. Repeat mobile measurements on the adopting build before assigning a production budget.

Chrome Event Timing samples for drawer actions reached 48 ms in the final run, using a 16 ms collection threshold. No field INP was measured. Real-user p75 LCP, INP and CLS require field traffic. See [Core Web Vitals](https://web.dev/articles/vitals). Synthetic profiles and local server response times cannot predict production network behavior.

Vite still warns about the 986 kB main bundle and the 4.07 MB deferred FAQ. Firebase adds about 498 kB. The dictionary and optional runtime remain separate assets. Loading Help can still be costly. Profile FAQ segmentation and route splitting against offline lookup, answer integrity, keyboard navigation and account access before making additional changes.

[Audit overview](00-EXECUTIVE-SUMMARY.md) · [Scorecard](SCORECARD.md) · [Test results](15-TEST-RESULTS.md)
