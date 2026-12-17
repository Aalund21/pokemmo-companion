# PokeMMO Companion: efficient development

## Start here
- Work on a feature branch from the requested, current integration target. The private beta target is `chatgpt/v5-railway-private-beta-20261204`; `v5-development` is the separate preview line. Verify the target and existing open PRs before editing.
- Never merge into `main`, close PR #1, force-push shared branches, or deploy without authorization. Do not overwrite concurrent work. Keep private exports, ROMs, sprites, credentials, logs and private map archives out of GitHub; use authorized sources only. Do not interact with the game client, read game memory, or scrape GTL.
- Find the smallest relevant code surface before reading large files. From the repository root:
  - `node tools/run-local-tests.cjs --features` lists the feature index.
  - `node tools/run-local-tests.cjs --locate dex-matchups` shows the relevant source files, focused tests and browser checks.
  - `node tools/run-local-tests.cjs --feature dex-matchups --list` previews the exact automated selection.
  - `node tools/run-local-tests.cjs --feature dex-matchups --quiet` runs it with a short result; failures retain a local full log.
- Use `git status --short`, `git diff --stat`, narrow `git diff -- <path>`, and targeted symbol searches (`rg -n`, bounded line ranges). Do not dump an entire long file, generated catalog, full Git history, or successful test log into the conversation.
- Record exact head SHA, commands, results, limitations and next steps in PRs. Use full verified CI before integration; focused tests alone do not certify a PR.

## Data and implementation boundaries
- `v5-preview/routes/<region>-<area>.json` is the canonical route/trainer/item record. Edit only the affected area records and run `node v5-preview/rebuild-route-data.cjs` to regenerate `v5-preview/v5-route-data.js`. Do not hand-maintain both. Check diff scope and source/browser parity.
- `v5-starter-encounter-samples.js` owns the reviewed curated encounter samples. `v5-starter-dex.js` consumes them; edit the data module for a curated sample and the logic module for display/filter behavior. The regional snapshots remain separate. Load samples before the consumer in browser scripts.
- `v5-dex-levelup-gen1.js` through `v5-dex-levelup-gen5.js` own the reviewed level-up tuples by National Dex generation; `v5-dex-levelup-data.js` provides shared source URLs and strict ID lookup. `v5-dex-selected-moves-data.js` owns selected TM/HM, tutor, egg, restrictions and review-note records. `v5-dex-detail.js` owns card logic and import precedence; do not hand-maintain duplicate move data. Browser loads generation data, lookup and selected moves before detail logic.
- `v5-route-npc-leads.js` owns reviewed item-derived NPC identities and historical context; `v5-route-npc-services.js` owns service/trade leads; `v5-route-reward-evidence.js` owns source-scoped prerequisites, milestone, battle and gift evidence. `v5-route-tools.js` consumes these data factories and owns validation, routing, eligibility and display logic. The browser must load the three data scripts before route tools. Do not duplicate these tables in the consumer.
- The remaining reference helpers in `v5-starter-dex.js` still mix data and logic. Until migration is complete, locate only the affected symbol or species record; do not rewrite the file or invent an independent source of truth. Preserve import precedence, uncertainty and provenance. `build-compact-learnsets.cjs` accepts explicitly authorized, audited offline sources; it is not a live game import or a guarantee of full selected-method coverage.
- `v5-directional-sketch-data.js` owns the original directional reference diagrams; `v5-directional-sketch.js` renders and controls their viewport. They are not measured tile, collision or warp data. `v5-built-in-area-maps.js` keeps the public compatibility API and the specialized area renderers. Load data, sketch renderer, then built-in maps in browser scripts.
- Private hosted map release data is separate from application logic; never commit or publish private assets. Check the relevant reader, renderer or delivery layer first. A visual marker or neighboring area name does not establish traversability.
- Preserve browser load order, offline/local imports, saved profile schemas, stable record IDs and private beta compatibility. No speculative refactors that change unrelated behavior.

## Verification and architecture
- Feature index: `tools/companion-features.json`. It is an entry-point map, not an exhaustive dependency graph. Update it when moving files or adding key regressions. Run other affected feature tests when a shared dependency changes.
- The existing test runner with no arguments retains the full local unit/synthetic scope; `--preview` / `--root` retain their original behavior. Browser scripts are not silently treated as unit tests; run the relevant browser command from the existing workflow or documented environment, then check the applicable GitHub Actions workflows. Never claim physical iPhone testing from browser simulation.
- Prefer one canonical record/source, small focused modules, existing reusable UI components, and deterministic build steps. Extract data before splitting rendering logic; maintain compatibility adapters during migration. Avoid duplicate helpers, unrelated formatting churn, or speculative rewrites.
- Delete obsolete code only after verifying no references, tests, or supported flows rely on it. Keep all gates, coverage and source uncertainty intact; do not reduce checks to make CI pass.
- Treat this as incremental maintenance. No user-facing feature change is required to improve the developer workflow.
