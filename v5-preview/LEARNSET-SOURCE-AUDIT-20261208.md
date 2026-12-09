# Public learnset expansion — source audit (2026-12-08 Central)

Current bundled coverage: 1/649 national species (Bulbasaur, 20 level-up entries from prior PR #664). This is not a complete learnset. All other species need an import or reviewed public data.

## Candidate sources
- https://github.com/PokeMMO-Tools/pokemmo-data — README describes monsters.json, moves.json and pokedex.json from the client's supported moddable-resource export, and asks for credit. The repository also describes unsupported memory dumps for unrelated item/locale data: exclude those completely. Public JSON retrieval failed in this review; snapshot date, completeness, exact species keys and redistribution clearance not established.
- https://github.com/PokeMMOZone/PokeMMO-Data — archived GPL-2.0 repository, PokéAPI-derived base with PokeMMO adaptations. Review generator overrides, data license obligations and freshness before reuse; never treat generic PokéAPI as current PokeMMO.
- https://github.com/AntProj/PokeKit — describes a Hub-derived dataset, not an independent verification source. Generated JSON is not committed to main. Review upstream rights and provenance rather than copying the merged bundle.
- https://pokemmo.shoutwiki.com/wiki/PokeMMO_Wiki:Move_Search_Tool — community reference lead for level, TM, tutor and breeding methods. Confirm species-specific data and freshness before inclusion.
- Existing reviewed prototype: https://pikammo.fr/Pokemmo/en/pokedex/bulbasaur and https://mmobreeder.com/pokemon/bulbasaur (prior PR #664; not independently reverified in this batch).

## Acceptance
Pin source revision and record its date, attribution and scope. Explicitly map national species and forms; do not merge forms by name or internal ID alone. Validate level/method, move identity, metadata, duplicates and unresolved records. Keep level-up, machine, tutor, egg and other methods separate. Preserve repeats at different levels. Do not infer compatibility from mainline games. Imported empty lists remain authoritative. Do not publish private exports, unsupported memory data or assets. Count reviewed species with actual rows, not source URLs. No automated scraping or runtime fetches.

The offline audit script is for locally supplied, already authorized JSON only; it returns counts and diagnostics, not a distributable export. No source files have been copied into the repository.

## Follow-up: actual Hub source files retrieved and audited

Retrieved from the public PokeMMO-Tools/pokemmo-hub repository, main branch, via GitHub contents API on 2026-12-08 Central. Exact Git blob identities:
- src/data/pokemmo/monster.json: 9143246557aacc36bd1c8e3c0ea87015be09dfd3 (18,555,611 characters; 720 records).
- src/data/pokemmo/moves.json: 041fdd9df11318f19185be999b97c4d2db4ac232 (559 moves).
- src/data/pokemmo/dex.json: 61db7c0f8b4d264d8f51b6c45d2d4984f58ed0f3 (720 records).
- Source repository: https://github.com/PokeMMO-Tools/pokemmo-hub ; related data documentation and attribution request: https://github.com/PokeMMO-Tools/pokemmo-data .

Audit against candidate 04cb5fd's national-name list, using IDs 1–649 only and normalized exact name comparisons (case, punctuation and gender-symbol normalization):
- 649/649 mapped, 649/649 have rows and satisfy the current audit's completeness checks.
- 0 name mismatches, duplicate learnset rows, invalid rows, unresolved move IDs, missing metadata under the current check.
- 62,582 rows: 14,282 level, 989 egg, 2,891 tutor, 43,502 machine-reference, 339 prior evolution, 282 evolution, 294 special, 3 egg/item.
- 71 additional source records are excluded from this national-base pass, not silently mapped as base species. This is structural source coverage, not proof that every move or method is currently available in the game.
- Source metadata and learnsets must remain paired from the same snapshot; no generic mainline substitution. The source's last actual gameplay update date and specific permission for redistribution of the Hub-hosted copy still need review. Do not bundle original export files, assets, unrelated item/locale dumps or private data.

No source data was committed in this audit. Next: establish snapshot date and attribution/redistribution terms; derive a compact move-only reference from the authorized source, retain import precedence and test all 649 species with exact count checks.
