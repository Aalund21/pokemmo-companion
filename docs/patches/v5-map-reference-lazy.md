# Area map reference layer performance

On the exact combined candidate [fe5e1ef](https://github.com/Aalund21/pokemmo-companion/commit/fe5e1ef428fef9cbc980787a67a05577b3375cb4), every area-map render resolved every historical Alpha area even on Map only, Trainers, Collectibles and Both. It also loaded item evidence when invisible and sometimes rendered passage markup twice. The patch only evaluates the selected layer, and evaluates passage markup once. No cached profile state, changed routes, guessed pins, or navigation rules.

Apply to a disposable copy of the primary candidate first: `git apply --check <path>/v5-map-reference-lazy.patch` then apply it if clean. Keep the original hosted bundle and rebuild a patched bundle. With Playwright available, run `node scripts/v5-map-reference-perf-browser.cjs ORIGINAL_HOST PATCHED_HOST`. The test uses synthetic authenticated localhost sessions, not a live host. It exercises the same Route 8 and Dragonspiral Tower selections before/after. No branch was edited by this handoff. Patch also applied cleanly in a disposable #166 checkout at `e0923ff2a50d29861ecbb9f97779c7dec08ae513`; all 48 Anville tests passed there.

| Local Chromium width | Map-only original | Map-only patched |
| --- | ---: | ---: |
| 320px | 44.7 ms | 12.5 ms |
| 390px | 41.1 ms | 10.0 ms |
| 1280px | 41.0 ms | 10.5 ms |

These figures are the mean of four warmed medians for synchronous rerender work, not page-load or paint latency, actual phone hardware, or hosting cost. Original and patched map outputs were identical in 13 cases per viewport, including a floor filter. Full scenario Alpha index builds: 144 before, 24 after, **zero** when the Alpha layer is hidden. Route 8 still shows Jynx when the layer is explicitly selected; the trainer and item views and progress checks are unchanged. 1,789/1,789 native tests and the existing full Dex integration browser suite (390/1280) passed on the patched combined candidate. The skipped work remains beneficial with #168, but the timing is from the baseline without that change and should not be added to its benchmark.