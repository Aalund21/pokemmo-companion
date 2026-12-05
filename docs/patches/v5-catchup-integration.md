# v5 catch-up integration handoff — 2026-12-05

Tested on the exact combined candidate `fe5e1ef428fef9cbc980787a67a05577b3375cb4` (#164). This branch is based on `6fe63180f20afa078d087b19f94ee04b82179db6`; it publishes only the integration diffs and a synthetic browser regression, not a combined runtime branch. Leave #166 mapping as its own review and #167 historical imports blocked on permission. Nothing was merged or deployed.

## Apply in a disposable checkout first

1. **Prevent Routes crashes first (#169).** Take the roster helper and tests from `1060feb5a9b045b5c9849c48b9d2cbabbe00daea`. Follow its recovery instructions, including a clean apply check of its patch and a script include after the gym roster reference.
2. **Bring in the horde data without hiding its setup guidance (#59).** The seven original rows are already present on #164. Bring over the final three reference files from `0c32b8b521f898728aafad25546dcb2f1fbad045` (doc, module, unit test). After a clean apply check, apply `v5-ev-community-leads.patch` from this directory. The old quick reference repeatedly truncates the list (first six, then first two) and drops source notes; a data-only update would show Patrat and Lillipup but hide Dragonspiral and Route 10. Keep the first two as a preview, put the remaining community rows under a native disclosure, and show their notes. This does not reinterpret the imported-reference layout, EV credit, unlocks, or encounter odds.
3. **Optional speedup (#168).** Take `v5-preview/v5-alpha-reference-index.js` and its tests from `f9f9ae826da98dc9ce5be7bc6d2a5caa101c5bc0`. Add `<script src="v5-alpha-reference-index.js"></script>` before `v5-community-historical-reference.js` in the shell. After a clean apply check, apply `v5-alpha-index-integration.patch`. This leaves the single-record click handler's fresh verification intact. Skip this independently if rebasing or release risk warrants it.

Rebuild local authenticated hosted bundles with the same process as #164. With Playwright available, run `node scripts/v5-catchup-browser.cjs /path/to/hosted-bundle` and #169's `node v5-preview/tests/gym-roster-recovery-browser.cjs /path/to/hosted-bundle`. The checkout and hosted bundle must include the above integrations; the tests do not target a live service.

## Evidence and boundaries

- Unmodified #164 ran all four CI jobs successfully in [run 47536149220](https://github.com/Aalund21/pokemmo-companion/actions/runs/47536149220). That run is not evidence for the proposed integration.
- Local integrated build: **1,798/1,798 native** and authenticated Chromium at **320, 390, 1280px**. Routes restored synthetic bad notes and isolated gym/champion state. EV quick reference exposed ten Attack rows, both 1F entry hints, the separate second-floor entry, and the Route 10 Bouffalant lead while retaining the Speed lead. Historical Alpha filter still linked Jynx to the exact Route 8 library record and never changed checklist state; no overflow or page errors.
- All 278 Alpha rows matched the previous resolver output (251 links / 27 unresolved; 187,030 to 696 route ID reads). No live spawns, map tiles, broader encounter pools, or current game access were verified.
- Avoid forcing patch application if the primary files change; this is not a recommendation to merge or deploy without candidate CI.
