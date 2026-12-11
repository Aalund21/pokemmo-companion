# Source-listed area route performance

The route planner now reuses the connection snapshot already built for its form instead of building a second copy. The breadth-first search queues one link to its parent instead of copying full partial paths. It reconstructs the winning steps and traversed gate warnings in their original order. Same directed edges, tie order, field moves, and unknown/no-chain results. No persistent cache or new routing data.

Tested on v5-development `6fe63180f20afa078d087b19f94ee04b82179db6` (833 native tests) and in a disposable combined beta checkout of #164 `fe5e1ef428fef9cbc980787a67a05577b3375cb4` (1,791 native tests). Local browser comparison at 320/390/1280px retained identical complete results for 132 queries across five regions, and identical results from the actual form for a successful chain, a split-area warning, and a disconnected pair. No checklist mutation, overflow, or uncaught errors in that flow.

Eight route computations with the form's graph work took a median of 10.0/10.4/11.1 ms in the old build and 5.5/5.7/5.5 ms in the patched build. These are local Chromium computations, not page load, hardware, or hosting costs. Rebuild local hosted bundles for the unmodified and patched combined candidate and run `node scripts/v5-reference-path-performance-browser.cjs BASELINE_HOST OPTIMIZED_HOST` with Playwright installed. No external network requests, private assets, game-client access, merge, or deployment.


## December 11 reconciliation
Current candidate `0ef2846fd3751f482b48323f4c812e2546c51b2c` retains the prebuilt graph API in both route form rendering and submission, parent-chain reconstruction, and the original native test blob `f33169abc755b42df40f11166c768417baef03cf`. Newer reviewed multi-leg crossings and blocked-direction rules must not be reverted. The restored benchmark is a historical two-build comparison; use the original baseline and optimized builds referenced above when reproducing the historical numbers. A comparison of today's expanded catalog against that historical catalog is not a valid output-parity test. No new timing or browser execution claim is made.
