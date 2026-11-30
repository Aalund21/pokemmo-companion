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
