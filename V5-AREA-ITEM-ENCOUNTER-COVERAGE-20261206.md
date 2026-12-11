# Area item and encounter reference coverage — Dec 6, 2026

Snapshot from combined beta #240 `317f50940`. Counts refer to existing authored records, not complete in-game totals. Items include alternative choices, gifts and repeatable entries; they are not unique obtainable items or verified pickups. Unknown access includes null requirements or explicitly flagged uncertainty. Built-in sector references are supplemental to user-imported official Pokédex encounter data; no private exports were read. An empty item list does not prove no items exist.

| Region | Areas | Item records | Hidden | Gifts | Repeat listed | Unknown identity | Unknown access | Empty item areas | Sector areas | Lure rows |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Unova | 60 | 476 | 112 | 125 | 17 | 1 | 294 | 3 | 0 | 0 |
| Kanto | 60 | 331 | 128 | 48 | 0 | 1 | 269 | 8 | 2 | 4 |
| Johto | 67 | 399 | 109 | 94 | 21 | 2 | 230 | 13 | 0 | 0 |
| Hoenn | 78 | 373 | 102 | 109 | 3 | 1 | 191 | 16 | 6 | 6 |
| Sinnoh | 83 | 605 | 230 | 78 | 3 | 2 | 339 | 15 | 0 | 0 |

## Exact area IDs for review

### Unova

- Empty item list: `unova:black-city`, `unova:pokemon-league`, `unova:poke-transfer-lab`.
- Sector reference areas: None.
- Other reference record counts: environmental 1; random reward pool 7; story encounter 1; special encounter 0.

### Kanto

- Empty item list: `kanto:diglett-s-cave`, `kanto:route-22`, `kanto:route-5`, `kanto:route-18`, `kanto:route-19`, `kanto:altering-cave`, `kanto:seven-island`, `kanto:indigo-plateau`.
- Sector reference areas: `kanto:route-21`, `kanto:celadon-city`.
- Other reference record counts: environmental 0; random reward pool 0; story encounter 0; special encounter 0.

### Johto

- Empty item list: `johto:cliff-cave`, `johto:cliff-edge-gate`, `johto:pokeathlon-dome`, `johto:glitter-lighthouse`, `johto:bellchime-trail`, `johto:global-terminal`, `johto:moomoo-farm`, `johto:safari-zone`, `johto:battle-frontier`, `johto:mt-silver`, `johto:goldenrod-radio-tower`, `johto:mt-silver-cave`, `johto:embedded-tower`.
- Sector reference areas: None.
- Other reference record counts: environmental 0; random reward pool 2; story encounter 0; special encounter 1.

### Hoenn

- Empty item list: `hoenn:route-101`, `hoenn:route-129`, `hoenn:route-130`, `hoenn:route-131`, `hoenn:route-122`, `hoenn:route-107`, `hoenn:trainer-hill`, `hoenn:cave-of-origin`, `hoenn:desert-underpass`, `hoenn:sealed-chamber`, `hoenn:battle-frontier`, `hoenn:altering-cave-hoenn`, `hoenn:ever-grande-city`, `hoenn:sky-pillar`, `hoenn:safari-zone`, `hoenn:underwater`.
- Sector reference areas: `hoenn:route-106`, `hoenn:route-105`, `hoenn:route-107`, `hoenn:route-108`, `hoenn:dewford-town`, `hoenn:route-109`.
- Other reference record counts: environmental 0; random reward pool 0; story encounter 0; special encounter 0.

### Sinnoh

- Empty item list: `sinnoh:route-201`, `sinnoh:acuity-lakefront`, `sinnoh:snowpoint-city`, `sinnoh:maniac-tunnel`, `sinnoh:hallowed-tower`, `sinnoh:spring-path`, `sinnoh:great-marsh`, `sinnoh:pokemon-mansion`, `sinnoh:trophy-garden`, `sinnoh:sendoff-spring`, `sinnoh:distortion-world`, `sinnoh:spear-pillar`, `sinnoh:pal-park`, `sinnoh:turnback-cave`, `sinnoh:battle-frontier`.
- Sector reference areas: None.
- Other reference record counts: environmental 0; random reward pool 1; story encounter 0; special encounter 0.

## Priorities

1. Check empty item areas against attributed PokeMMO sources; do not assume every empty building has items.
2. Audit lure and sector references against imported official data on a local authorized test profile; missing import is not a missing encounter species.
3. Keep farming methods separate: wild held items, Pickup, direct reward, repeatable NPC gift, fixed one-time pickup and random reward pools; never infer drop probability or cooldown.
