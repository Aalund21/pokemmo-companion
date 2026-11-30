# PokeMMO Companion v5 development

This branch is an isolated development workspace. Do not merge into main or change GitHub Pages until the owner approves a tested release.

## Safeguards
- Preserve existing trainer progress and support migration and backups.
- Import official exports locally; never commit personal Pokémon data or unapproved game resources.
- Keep Railway undeployed until explicitly approved.
- Treat live GTL, Alpha and server synchronization as optional integrations pending access and permissions.

## Initial priorities
- Validate ZIP/JSON imports and deduplicate owned Pokémon by object ID.
- Test isolated storage, migration and navigation persistence on iPhone, iPad and desktop.
- Integrate Pokédex, breeding, EV training, farming, activities, walkthroughs and video recognition incrementally.

## Pending owner gameplay verification — berries (2026-11-29)
- Belue Berry: catalog retains 42 hours; another community guide reports 20 hours. Check actual in-game growing time.
- Rowap Berry: catalog retains 44 hours; an older community guide reports 42 hours. Check actual in-game growing time.
- Do not block atlas development on these checks. Retain current references until confirmed; watering windows, growth-stage appearance and moisture recognition still require actual gameplay evidence.

## Gameplay verification queue (not blocking coding)
- Collect stable player-centered 3 × 3 tile crops at known positions, plus the corresponding private calibrated atlas imagery. Test stationary, scrolling, repeated terrain, weather/animation and camera changes; record uncertainty rather than filling gaps.
- Record trainer patrol poses, observed facing and actual trigger distances; distinguish battle results from appearances.
- Record before/after Cut, Rock Smash, Strength and other field-move obstacles; separately verify reset behavior and actual traversability.
- Verify entrance/exit pairs, floors, one-way paths, HM requirements and coordinates of items/NPCs. Exact name matches are suggestions only.

## Independent completion pass — 2026-11-29
- Added sourced Hoenn Route 110 and Sinnoh Route 204 checkpoints. Kanto Route 3, Johto Route 34 and Unova Route 4 wiki pages returned access-denied; do not invent details. Route 110 rematch-stage tables remain untranscribed, and permanent links identified (69696 and 64044), but direct revision requests were denied.
- Regional inventory aggregates named encounter locations/floors, milestone names, directed references, HM acquisition and private maps. Export the capture queue; it is not an exhaustive inventory of non-encounter interiors.
- Ambiguous TM/tutor records are excluded from acquisition matching; mixed Route 32 battle stages cannot register rematches from the reference alone.
- Field access readiness audit, cross-catalog integrity report, startup restoration after all tabs register, map ID reconciliation for profile evidence on atlas restore.
- Remaining independent work: expand every missing community reference, verify data and story prerequisites, implement broader browser coverage, improve large-atlas backup and performance. Actual gameplay capture, private reference exports, iOS/iPad testing and integration permission are separate blockers. Do not declare release-ready on synthetic tests alone.

## Checkpoint 0.150 — private beta preparation
- Added local Windows launcher, beta testing guide, per-trainer verification checklist, explicit privacy-minimal feedback export and unit tests.
- Existing 0.149 GitHub Actions workflow passed (run 46330568639); 0.150 requires a new run. No merge/deploy, no new gameplay verification claimed.
