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

## Follow-up: source freshness, attribution and metadata validation

- Hub monster.json last path commit: [0f10df1, 2026-07-31](https://github.com/PokeMMO-Tools/pokemmo-hub/commit/0f10df1358c91130c8e6d1dd7c1d3158d5501c1a), described as an encounter-location update. This does not establish the learnsets' gameplay revision.
- Hub moves.json last path commit: [d7c4931, 2024-03-19](https://github.com/PokeMMO-Tools/pokemmo-hub/commit/d7c4931de4bfddf23388f9a784939b53dc74e312). The metadata is a dated reference, not verified current mechanics.
- The [related data repository README](https://github.com/PokeMMO-Tools/pokemmo-data/blob/main/README.md) explicitly invites use by other projects with credit and requests upstream contributions for updates. Its data files have different blob identities from the Hub copy; do not conflate them. No LICENSE or LICENSE.md was found at either repository root through the checked paths. Permission to redistribute the exact Hub copy and third-party rights remain unverified; no data bundled.
- Re-read all 559 Hub move records at the pinned blob: power integer 0–250, accuracy integer 30–101, PP integer 1–40. The audit now checks integer power (nonnegative), accuracy (0–101), and positive integer PP; it preserves raw 0/1 power and 101 accuracy without inventing a display interpretation. Do not display 101 as an ordinary probability. Verify special-case semantics separately.
- The earlier 62,582-row count audit predates these stronger metadata checks. Synthetic regression cases cover sentinel values, invalid and missing metadata. Re-run the full audit with the pinned source before any claim of refreshed complete coverage. Imported data remains authoritative.

## Full pinned-source metadata recheck (December 8 Central)

Re-read the same Hub monster and move blobs and the 649-name list from candidate 56f0604. A separate JavaScript check applying the strengthened row and metadata predicates returned 649/649 base identities matched and complete, 62,582 valid rows (14,282 level, 989 egg, 2,891 tutor, 43,502 machine-reference, 339 prior evolution, 282 evolution, 294 special, 3 egg/item), zero name mismatches, duplicate rows, invalid rows, unresolved moves or missing metadata. The check was executed against the source data, not a Node invocation of the repository CLI. The CLI now also accepts a JSON array of the independently reviewed 649 national names and constructs the mapping only when both name and ID agree; extra forms are excluded. Regression tests added; CI not yet verified. No change to source freshness or redistribution status.

## Compact builder implementation

The offline `build-compact-learnsets.cjs` accepts four explicitly authorized local JSON files: species, moves, independent national names, and provenance (sourceURL, speciesBlob, movesBlob, retrievedOn). It emits JSON to stdout only. It requires complete national audit coverage, exact move-name agreement, known PokeMMO types, and no unexpected level on nonlevel methods. The versioned schema stores each used move once as [id,name,type,category,rawPower,rawAccuracy,rawPP], with national-ID-indexed (id minus one) learnset arrays of [moveId,methodIndex,level?]. It preserves original ordering, repeated moves at different levels, and unknown machine-reference semantics. It does not access game data or the network.

Executed the actual committed audit and builder functions in an isolated JavaScript runtime against the pinned source blobs and the candidate's independent 649 names. Result: 649 species, 556 used move identities, 62,582 rows, 550,530 serialized JS characters (no generated output saved or published). Synthetic Node regression tests added; repository Node CI not verified. The source data and generated output remain unbundled pending permission review. Next: a reviewed compact reader with imported-data precedence, then authorized bundling.

## 2026-12-09 Central follow-up
The reviewed fallback now covers five species (Bulbasaur 20, Ivysaur 23, Venusaur 24, Shroomish 13, Breloom 24) and 104 level-up rows. Ivysaur, Venusaur and Shroomish were cross-checked against their individual PikaMMO and MMOBreeder pages; these community presentations may share upstream data. Level-up only, no TM/tutor/egg/evolution claims. Venusaur's evolution-only Power Whip is deliberately not included. Shroomish Spore at level 40 is also listed on https://pokemmo.shoutwiki.com/wiki/Shroomish. Existing explicit imported arrays, even empty, remain authoritative. 644 species still lack bundled reviewed level-up rows. No automated retrieval or private data.

## 2026-12-10 Central follow-up: Oshawott family
Added 61 community-corroborated level-up rows: Oshawott 18, Dewott 21, Samurott 22 (eight species and 165 bundled rows total). Each row matches the species pages on PikaMMO and MMOBreeder on level, identity, type, category, power, accuracy and PP; the sources may share upstream data. Preserve same-move later levels and multiple different moves at one level. Samurott's level 36 Slash is listed once here; no separate evolution entry is bundled. No purported game-client verification, encounter changes, or TM, tutor, egg or evolution coverage. Imported lists, including explicitly empty ones, still take precedence.
