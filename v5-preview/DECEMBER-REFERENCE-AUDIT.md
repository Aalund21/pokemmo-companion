# December five-region reference audit

Baseline: `b7ba3b6dc636d83720eb031fdbb36c19afc0db0f`, 348 canonical area records. This sweep counts existing records and flags gaps; it does not certify that the areas, trainers or items are exhaustive. An area without a dedicated NPC entry may still have NPC-related objectives or notes.

| Region | Areas | Trainers | Initial trainer rows with missing species or empty teams | Starter-dependent trainer rows | Dedicated non-battle NPC references | Listed hidden checkpoints | Listed gift checkpoints | Directed connections with unknown requirements |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Kanto | 60 | 302 | 293 | 8 | 0 | 125 | 48 | 97 |
| Johto | 67 | 252 | 233 | 4 | 3 | 101 | 91 | 89 |
| Hoenn | 78 | 363 | 353 | 4 | 7 | 98 | 105 | 67 |
| Sinnoh | 83 | 338 | 324 | 6 | 5 | 217 | 73 | 130 |
| Unova | 60 | 312 | 296 | 12 | 28 | 112 | 122 | 86 |

Variant teams are not counted in the initial-roster column. A row with unresolved common slots can still have useful starter-specific data. Counts describe the baseline, not remaining gameplay tasks.

## Implemented in this batch

- **Kanto:** Celadon Tea and Coin Case NPCs; Saffron Mr. Psychic, five Dojo trainers, and one optional Hitmon gift choice. Koichi's team is source-listed, while the four other roster species remain explicitly unknown. [Dojo roster](https://pokemmo.fandom.com/wiki/Fighting_Dojo#Trainers) · [gameplay reward reference](https://www.youtube.com/watch?v=7Q2IsEWH8zQ)
- **Johto:** Violet's optional Bellsprout exchange, Ice Path's Kimono Girl progression, and Elder Li's Flash acquisition (not a field-use badge rule). [Violet trade](https://forums.pokemmo.com/index.php?/topic/194228-how-to-get-onix-in-johto-early-guide/) · [cross-region walkthrough](https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/)
- **Hoenn:** Fortree's Volbeat exchange, Weather Institute scientist, post-badge gym revisits, Sky Pillar floor encounters, and a warning against relying on old Altering Cave tables.
- **Sinnoh:** Riley's gift, the hidden Iron Plate, the pre-gym Rock Smash giver, and revised encounter conditions for Great Marsh, Trophy Garden and low-water Lake Verity. [Iron Island items](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/) · [Plate guide](https://forums.pokemmo.com/index.php?/topic/188874-all-pokemmo-plates-and-where-to-find-them/)
- **Unova:** One early starter-dependent Dreamyard gift, Route 18's Larvesta Egg giver, Mistralton's rooftop-bell prerequisite, and the Twist Mountain winter route note and open-center Dusk Ball exception. [Unova walkthrough](https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/)

Patch sources: [July gym bypasses and encounter changes](https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/), [October cave adjustments](https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/#comment-2248710), [November Lake Verity fix](https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706).

## Next batches

1. **Roster verification:** Close the Kanto Dojo species gaps, reconcile Gary around Cerulean versus Route 24, validate late Johto Silver and Hoenn May/Brendan branches against PokeMMO observations, and identify unresolved Hoenn/Sinnoh ordinary trainer cards. Keep initial, rematch, and alternate story battle stages distinct. Do not use cartridge-era tables to fill gaps.
2. **Map access:** Route 204, Rusturf Tunnel, and Johto Dark Cave need entrance-side and direction-aware graph behavior. Do not turn a through-crossing gate into an entrance gate. Treat exact tiles, weather-dependent paths, and reverse ledges as unresolved until demonstrated.
3. **Encounter evidence:** Current Pokédex data supersedes pre-July species/percentage tables. Preserve region, exact floor or sector, time, season, method, form, horde size, lure flags and special requirements when actually supplied. Do not infer rates from dated encounter lists, or substitute generic nighttime behavior for the Twist Mountain cave exception. Check dynamic Safari, Trophy Garden and Altering Cave selections separately.
4. **Walkthrough and usability:** Mark optional gifts and challenges as distinct from story gates. Keep single-choice rewards mutually exclusive and stable by checkpoint ID. Check that area focus modes expose the needed notes and current trainer without forcing players through the full index. Require evidence for mandatory gates and alternate paths, not just adjacent area names.

No private exports, map artwork, game client interaction, or live scraping was used for this batch.
