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
