# Day-one Pokédex coverage — 2026-12-03

All 649 Gen I–V national names are available on a new character under Adventure > Find Pokémon. Name and exact National number lookup, generation, region, encounter method and local evidence filters do not consult seen/OT flags. For a unique matching imported species name, full official reference opens using the actual internal export ID; form ambiguity is not silently resolved.

## Actual coverage
Base route library: 348 area records, 8 with encounter sector summaries; explicitly named lure records cover only 5 national species. Aggregate encounter counts are not encounter identities. With zero imported reference data: 649 names, 0 imported details, 5 with local named encounter evidence, 644 missing local location evidence. Every identity has a PokeMMO-specific Wiki search link. Internet links are optional and open only by user action. No claim of full offline detail or current catchability.

## Data work required before full day-one detail
- Inventory public PokeMMO-specific references and distinguish current encounter rules from stale dumps; retain source URL, revision/date, data type, attribution, and license. ShoutWiki national list: https://pokemmo.shoutwiki.com/wiki/Pok%C3%A9dex ; example species source: https://pokemmo.shoutwiki.com/wiki/Pikachu . Verify public source terms, attribution and redistribution permission before bundling. Do not copy images or private game exports.
- Public community projects for source review only: https://github.com/PokeMMOZone/PokeMMO-Data (archived), https://github.com/PokeVengers/PokeMMO-Data (GPL-2.0; evaluate compatibility), https://github.com/PokeMMO-Tools/pokemmo-data (credit requirements and mixed provenance; do not use unsupported data extraction). Do not import blindly or add automated external calls. Prefer sourced factual data with explicit coverage and provenance.
- Build an independently reviewed public reference dataset for species stats, abilities, moves, evolutions and acquisition methods across all five regions; include gifts, starters, fossils, trades, breeding, roaming, temporary events, lures, hordes, weather/time/season, and level/rarity when documented. Keep unknown and unavailable distinct. Do not treat national identity as obtainable.
- Keep personal progress and official exports separate from default reference records. Never publish user exports or raw private game assets. Prefer in-game validation and a pinned data revision.
- Add per-species/region/method missing-data coverage and compare imported snapshots without exposing them. No main merge/deploy.

## Testing
Three focused test callbacks executed with real national-name and route data in JS harness. Syntax checks pass; complete Node and mobile browser suite not executed for this branch. Fresh character: open Find Pokémon, search #025, #649, Farfetch'd, both Nidoran entries; confirm all without importing, inspect source link and explicit unknown status. Filter Hoenn + Surfing + Remoraid; verify lure reference. Import authorized data locally, verify exact imported details and species location search; switch character and confirm profile separation. No new private mobile host created.
