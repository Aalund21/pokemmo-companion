# Sinnoh numeric encounter pool audit — 2026-12-08

Candidate audited: `28a474e941929819a0f1e4600529e438726833dd` (PR #650). Static scan of 1,817 parsed literal Sinnoh sample records expanded into 3,168 area/subarea/method/season/time cells. Missing numeric rates were not treated as evidence of absence; only sums exceeding 100.02% were flagged. Twelve cells exceed the threshold, all Lake Verity Tall Grass, 195% across all seasons and times. A sum below 100% is not proof of completeness; horde methods and lure entries may be separate. This audit is a consistency check, not source verification of every row.

Both [PikaMMO](https://pikammo.fr/Pokemmo/en/locations/lac-v-erit-e) and [MMOBreeder](https://mmobreeder.com/locations/sinnoh-lake-verity) list low-level (2–4) and high-level (34–36) ordinary grass records together. The level bands separately total 100% and 95%, respectively. Exact geographic or progression conditions distinguishing these pools are unverified; do not combine them into a normalized probability distribution or invent a specific grass patch. Preserve source values and request in-game verification of location/access context before assigning named subareas. The same caution applies to other areas with incomplete encounter pools.

Route 223 is added after this scan, with both source tables matching after grouping equivalent seasons. Its ordinary Surf cells total 95%, not including the separate horde method. Lure-only Lapras remains unranked. This does not assert complete Sinnoh coverage.

No game access or private exports used. No live beta deployment.

## Trophy Garden (fixed versus rotating)

- Both [PikaMMO](https://pikammo.fr/Pokemmo/en/locations/trophy-garden) and [MMOBreeder](https://mmobreeder.com/locations/sinnoh-trophy-garden) agree on 16 numeric ordinary-grass and seven numeric five-member-horde windows after grouping equivalent seasons. Every one of the 12 fixed ordinary season/time sums is 85%. The horde windows are separate; do not normalize or assign the remaining ordinary probability to species.
- The [official Shiny Wars 2026 changelog](https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/) confirms semi-random daily spawns in Trophy Garden and Great Marsh, but does not specify Trophy Garden's exact rotating probabilities or roster. Fixed numeric records are included; rotation allocation and Lopunny's lure-only numeric rate remain unresolved. This is partial coverage, not a completed encounter pool.
