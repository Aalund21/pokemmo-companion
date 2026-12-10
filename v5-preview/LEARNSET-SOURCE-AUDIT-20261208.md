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

## 2026-12-09 Central follow-up
The reviewed fallback now covers five species (Bulbasaur 20, Ivysaur 23, Venusaur 24, Shroomish 13, Breloom 24) and 104 level-up rows. Ivysaur, Venusaur and Shroomish were cross-checked against their individual PikaMMO and MMOBreeder pages; these community presentations may share upstream data. Level-up only, no TM/tutor/egg/evolution claims. Venusaur's evolution-only Power Whip is deliberately not included. Shroomish Spore at level 40 is also listed on https://pokemmo.shoutwiki.com/wiki/Shroomish. Existing explicit imported arrays, even empty, remain authoritative. 644 species still lack bundled reviewed level-up rows. No automated retrieval or private data.

## 2026-12-10 Central follow-up: Oshawott family
Added 61 community-corroborated level-up rows: Oshawott 18, Dewott 21, Samurott 22 (eight species and 165 bundled rows total). Each row matches the species pages on PikaMMO and MMOBreeder on level, identity, type, category, power, accuracy and PP; the sources may share upstream data. Preserve same-move later levels and multiple different moves at one level. Samurott's level 36 Slash is listed once here; no separate evolution entry is bundled. No purported game-client verification, encounter changes, or TM, tutor, egg or evolution coverage. Imported lists, including explicitly empty ones, still take precedence.
