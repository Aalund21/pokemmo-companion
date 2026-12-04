# V5 integration review, December 3–4, 2026

For the primary developer. This is a pinned review plan, not an instruction to merge or deploy. See [overnight queue #55](https://github.com/Aalund21/pokemmo-companion/issues/55). Keep PR #1 open; no changes to main, Railway, or game-facing permissions.

## Pinned inventory

Base: `6fe63180f20afa078d087b19f94ee04b82179db6`. The 43 open PRs at the snapshot are pinned in `scripts/overnight-review-pins.json`. There are 50 pairs with at least one differing same-path result, **not** 50 Git conflicts. Six branches fork before this base: #1, #2, #3, #4, #6, and #7. Retest/apply only still-needed changes on the current base; this is not a request to rewrite those branches. The other 37 have this base as their merge base.

The shared shell `v5-preview/index.html` is edited by eight PRs: #9, #30, #31, #33, #36, #42, #48, #51. A separate area of concentration is the generated route mirror shared by #1, #3, #20 and #47. Integrate canonical reviewed JSON first, regenerate the mirror once, and run the drift guard. Never resolve the generated file line by line.

I tested selected overlapping text paths with local three-way file comparison, without changing any branches. Confirmed text conflicts: #21/#33 challenge test; #4/#36 route-library UI; #36/#42 shell; #36/#48 shell and route-library UI; #42/#48 shell; and #43/#48 reference UI. #4/#25 CI, #19/#52 route tools, and #23/#45 farm care have divergent paths but no conflict in this file-level probe. Retest semantics even when Git reconciles the text. Newly added/deleted paths, build/runtime dependencies, and a combined integration can still require manual review.

## Suggested handoff order and acceptance

| Review lane | Suggested order | Acceptance before expanding |
| --- | --- | --- |
| Test foundation | Read #25 and #17 separately; compare existing integrated workflow, older #2/#7 and #10 before selectively retaining coverage. #4 and #25 share the workflow; #7 and #10 share one browser script. | On the exact candidate, run native checks plus existing Chromium smoke and Playthrough regressions at desktop and mobile widths. Validate offline reload against the served preview, not against a previous candidate. Leave #1 open. |
| Region and route evidence | Review #3/#6/#20/#47 source records, then review #19 + #52 route-tools semantics together. Treat #48 as a separate gameplay-evidence/UI review; compare its Desert Resort behavior with #47 rather than counting the two as additive proof. | Null gate never implies open. Paired Route 204/Rusturf checks: allowed approach, unavailable crossing before unlock, known area-level crossing after unlock with unresolved tiles withheld. Repeatable rewards neither increase fixed totals nor disappear from farming history. |
| Challenges and atlas | Use #19 as the gate correction candidate, coordinate #21 then #33 in a single isolated review checkout with the shared test conflict resolved test-by-test. Audit #36 and #48 separately before choosing which map/shell surfaces survive. | Strict/return-later switching, one-time fossil choice, unavailable vs. unreviewed encounters, no promotion from a guessed map pin, reacquire correct run scope after reload; one usable area selector at 390px and desktop. |
| Dex / guides / support | #42 Dex foundation then verify #43 links with it; these two pins do not share changed paths. Inspect #43/#48 conflict separately before composing the reference UI. Review #49, #50 and #51 as separate source/guide features; #38 and #50 both discuss raids, so use one established gate/source per raid. Defer #40 experimental PiP. | Empty and locally imported Dex states, ability link targets with back/return state, guide cross-links, 44px tap targets, keyboard focus and no private upload. |
| Farming | #54 healer engine and reference contract first, then #53 staged adapter, then any #48 bridge as an independent review. #53/#54 have no same-path overlap, **but** #53 field integration tests use #54 modules and may otherwise skip. | Field-off baseline unchanged; Center-only excludes field stops. Prove character/patch isolation, independently current map revision, required victory and demonstrated PP/HP/revive coverage. Review open #53 notes on Spore, stale confirmations, and item/sample rules; no exposure of unverified field stops. |
| Shared-shell features | Stage #9/#30/#31/#33/#36/#42/#48/#51 separately. Approve one canonical shell surface at each step rather than taking the last writer. | Start at landing, select a region and area, open help or details, collapse/return and reload on mobile and desktop. Confirm retention of page/region/step and import scoping. Browser emulation is not physical iPhone validation. |

## Reproduce

With full history for the base and pinned heads in a local disposable checkout (not a shallow history with no merge bases), run:

```sh
node scripts/review-v5-integration.cjs scripts/overnight-review-pins.json
node --test v5-preview/tests/integration-audit.test.cjs
```

The auditor reads commit trees and labels same-path outputs as identical or different, including modes. It does not merge, rebase, modify refs, or classify a differing file as a conflict. Refresh the pins before reviewing moving PR heads. For field-contract tests, use exact #53 `1545b74b25757ff4c7a7d75a3952a3cedd25bdf8`, with only the pinned `v5-field-healers.js` and its test file from #54 `6cb2ae0229795a02ebc0a0df9b3ec86e2452f7e8` in a disposable checkout. This combination passed **1,066/1,066 native Node tests, zero skips**, not a full cross-PR integration.

No private exports, runtime game data, or shared-profile data were used. Do not promote readiness from this review alone.
