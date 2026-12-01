# PokeMMO Companion — v5 development preview

This is an **unpublished development package**, not a replacement for the installed app. Do not upload to `main`, replace the live website, or deploy Railway. The isolated v5-development branch now exists. The source is staged under v5-preview/; GitHub Pages remains on main. The GitHub `main` snapshot was identified as commit `401e8ae825ad20c07366a06bf376bdc3773a6e47`; its `index.html` matched the saved v3 package by Git blob SHA. This preview builds on the separately saved v4.1 package, not an assumption that v4.1 is already published. 

## Run separately on Windows

1. In the live companion, open Backup and export the existing profile/progress JSON. Keep your private walkthrough and original game export ZIPs separately. Do not place personal data in a GitHub repository.
2. Extract this development ZIP to a new folder. Keep `index.html` and `v5-core.js` together.
3. With Python installed, open a terminal in that folder and run `python -m http.server 8765 --bind 127.0.0.1`. If using the Windows Python launcher, run `py -m http.server 8765 --bind 127.0.0.1`. Open `http://127.0.0.1:8765/index.html` in a current browser. Do not use the live app URL for this preview. If direct ZIP decompression is not supported, extract the relevant JSON from the original game ZIP first and import it.
4. In the preview, choose Settings → Backup and import the previous companion progress backup. Select the intended trainer. Import any separate private walkthrough JSON through the existing Guide screen if desired.
5. Settings → Game exports: import your original `dump.zip` (or `dump(2).zip`) for official reference data, `dump(1).zip` for owned Pokémon, and `dump(3).zip` for encounters. The filenames themselves are not required; the importer uses the internal format. Confirm each replacement of the matching official snapshot. The remaining sprite and XML archives are retained for later development; this version does not import them.
6. Workshop → Owned Pokémon / EV locations; Adventure → Official Dex / Encounters. Test and report problems. Keep backups; browser storage can be cleared or evicted.

## Safety and data handling

- The original `mmo-companion-v1` key is read-only to the preview. The preview saves under `mmo-companion-v5-preview`. On a different origin the old state is inaccessible; use a backup. Private walkthrough, reference DB and service configuration have isolated preview keys. No production service worker is registered or changed.
- Imports use IndexedDB; reference datasets are shared locally and personal snapshots are per trainer. Imports do not change manual inventory, completion checks or saved goals. Re-import replaces the matching snapshot only after confirmation. Duplicate Pokémon are keyed by official string object IDs and party/PC location takes precedence over duplicated account PC entries.
- The old progress export does **not** include the new IndexedDB snapshots. Retain the game ZIPs. There is no sync or remote backup in this phase. No server calls are enabled; `connect-src 'none'` is set. External reference links inherited from v4.1 may open websites when clicked, but live feeds and API fetching are unavailable in this preview.
- This package contains source code, previous app icons and documentation only. It contains no raw game XML/JSON, personal inventory, sprite dumps, recordings, ROMs, tokens, or keys. The official export capability does not establish redistribution permission. Do not commit original game resources even on a branch of the public repository. A public branch is public.

## Implemented in this phase

- Local ZIP/JSON adapters with bounded extraction, CRC checks, shape validation, per-trainer snapshots and deduplication.
- Searchable owned Pokémon snapshot, reference species/move/item viewer, encounter categories, and EV spot lookup with regional, horde and pure-EV filters. EV results are potential per encounter based on exported species/locations, not guaranteed rates or route recommendations. Does not include training modifiers, access gates, or horde composition beyond the flags.
- Existing v4.1 navigation, walkthrough import, manual trackers and calculators are retained as inherited code, not newly validated. The preview is not a full v5 release.

## Validation

JavaScript syntax checks passed. Node 22 successfully parsed the user's four structured data archives: `dump.zip` and `dump(2).zip` (720 species records, 559 moves, 3007 items each), `dump(1).zip` (59 unique Pokémon, 53 duplicate entries, 6 party), and `dump(3).zip` (11 categories, zero history in this sample). EV lookup exercised on real reference data. Synthetic tests: `node --test tests/core.test.cjs`. Browser execution was blocked by the test environment, so UI, IndexedDB, actual backup migration and iOS/iPad behavior remain unverified. The preview should be treated as experimental.

## Next milestones / acceptance criteria

1. Review staged source on `v5-development` before any merge. No public deployment until approved. Private server repository access is verified; deployment is not authorized.
2. Browser/device testing; additive production migration with explicit backup/restore and rollback; verify profile isolation and navigation restoration, not just syntax.
3. Integrate official snapshots with the existing breeding planner, inventory protections, gender/egg group/ability/move validation, team builder, role-based IV/EV and movesets; compute costs with manual market inputs. Expand EV and experience route filtering and training plans.
4. Implement user-local sprite and XML loaders, original all-five-region step-by-step walkthroughs, hidden items and optional objectives; use source IDs to preserve existing progress. No unapproved asset distribution. Recognition must handle duplicate frames, unknown screens, review/confidence and corrections.
5. Validate berry recipes, sustainable/target/profit calculators, harvest and seed recovery, timers; validate official trainer and gym rules including 6h/18h, five other qualifying victories, region Elite Four gate and individual tracking. Add raids, events, calendar, task reminders and route planning. Existing v4.1 implementations need game-specific verification.
6. Add video recognition locally (user recordings only, opt-in server processing later), manual data fallback, competitive usage and leaderboard snapshots with source/month/tier; recommendations distinguish observed individual statistics from inferred joint builds. Do not rely on Showdown.
7. Secure cross-device sync, encrypted backup and push notification service only after server permission, design review and user-approved deployment. GTL prices/history and Alpha notifications remain manual until reliable, permitted sources are identified. No live API assumptions or fabricated values.
8. Accessibility and responsive design, accuracy tests, credits/license review, production migration and a consolidated release after approval. 

## Current beta
See [BETA-TESTING.md](BETA-TESTING.md) for the checkpoint 0.308 local launch and feedback checklist. The initial implementation history above is retained for reference; later checkpoints supersede its feature and testing descriptions.

For offline device transfer, keep the encrypted trainer and atlas files from the same backup session. Restore trainer as a new profile first, then restore atlas into its empty map collection. Versioned matching map evidence remaps; unresolved links require review. Shared reference exports and original media remain separate.
