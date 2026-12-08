# Sinnoh numeric encounter pool audit — 2026-12-08

Candidate audited: `28a474e941929819a0f1e4600529e438726833dd` (PR #650). Static scan of 1,817 parsed literal Sinnoh sample records expanded into 3,168 area/subarea/method/season/time cells. Missing numeric rates were not treated as evidence of absence; only sums exceeding 100.02% were flagged. Twelve cells exceed the threshold, all Lake Verity Tall Grass, 195% across all seasons and times. A sum below 100% is not proof of completeness; horde methods and lure entries may be separate. This audit is a consistency check, not source verification of every row.

Both [PikaMMO](https://pikammo.fr/Pokemmo/en/locations/lac-v-erit-e) and [MMOBreeder](https://mmobreeder.com/locations/sinnoh-lake-verity) list low-level (2–4) and high-level (34–36) ordinary grass records together. The level bands separately total 100% and 95%, respectively. Exact geographic or progression conditions distinguishing these pools are unverified; do not combine them into a normalized probability distribution or invent a specific grass patch. Preserve source values and request in-game verification of location/access context before assigning named subareas. The same caution applies to other areas with incomplete encounter pools.

Route 223 is added after this scan, with both source tables matching after grouping equivalent seasons. Its ordinary Surf cells total 95%, not including the separate horde method. Lure-only Lapras remains unranked. This does not assert complete Sinnoh coverage.

No game access or private exports used. No live beta deployment.

## Trophy Garden (fixed versus rotating)

- Both [PikaMMO](https://pikammo.fr/Pokemmo/en/locations/trophy-garden) and [MMOBreeder](https://mmobreeder.com/locations/sinnoh-trophy-garden) agree on 16 numeric ordinary-grass and seven numeric five-member-horde windows after grouping equivalent seasons. Every one of the 12 fixed ordinary season/time sums is 85%. The horde windows are separate; do not normalize or assign the remaining ordinary probability to species.
- The [official Shiny Wars 2026 changelog](https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/) confirms semi-random daily spawns in Trophy Garden and Great Marsh, but does not specify Trophy Garden's exact rotating probabilities or roster. Fixed numeric records are included; rotation allocation and Lopunny's lure-only numeric rate remain unresolved. This is partial coverage, not a completed encounter pool.

## Great Marsh, Zones 1 and 2

Both [PikaMMO](https://pikammo.fr/Pokemmo/en/locations/great-marsh) and [MMOBreeder](https://mmobreeder.com/locations/sinnoh-great-marsh) agree on the 42 fixed numeric windows in each of Zones 1 and 2 (24 Inside, eight Surf and ten rod windows). The fixed Inside pool sums to 80% for every season/time; the Surf and each rod pool sum to 100%. Preserve rates, separate zone identity, and unknown daily and lure allocations. PikaMMO's unquantified Carnivine, Croagunk and Skorupi rows with placeholder level 127 are not numeric encounter windows. Yanmega and Sharpedo lure rates are also unresolved. Zones 3–6 require their own comparisons; this is partial Great Marsh coverage, not a complete Safari or daily-rotation model.

## Great Marsh, Zones 3–6

Both location references agree on 143 additional fixed numeric windows: 42 each in Zones 3 and 4, 22 in Zone 5, and 37 in Zone 6. All six zones now have fixed numeric records (227 total). Zones 3–6 retain separate identifiers, 80% fixed ground encounter pools, and 100% Surf and rod pools where listed. Zone 5 has only ground records in both sources. Zone 6 Super Rod rates are all-year rather than seasonal. Rotating allocations and lure rates remain unquantified; no unsupported numeric rates are added. These are fixed-pool records, not a complete Safari catch/flee or rotation model.

## Regional honey-tree pool and directory reconciliation

[Arbre à Miel (PikaMMO)](https://pikammo.fr/Pokemmo/en/locations/arbre-a-miel) and [MMOBreeder](https://mmobreeder.com/locations/sinnoh-arbre-a-miel) match nine fixed Honey Tree rows at levels 15–20. Display label Honey Tree is the regional pool (not a specific route or tree); all published time/season sums are 90%. The missing 10% is unverified, not a catch probability or a known no-encounter outcome. No individual tree locations or missing rate allocation inferred. Celestic Town's matching numeric reference is [Célestia](https://pikammo.fr/Pokemmo/en/locations/c-elestia) rather than its English location page. Remaining directory entries after alias reconciliation: Pastoria City (secondary source inaccessible), Solaceon Ruins (form-specific), Turnback Cave (ambiguous room identities), and the unfinished Ruin Maniac Cave (directory lists two same-named records, one corresponding to the completed Maniac Tunnel). Do not equate directory coverage with complete pools.
