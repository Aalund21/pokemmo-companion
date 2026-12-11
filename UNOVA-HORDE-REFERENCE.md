# Unova horde reference (source review, 2026-12-04)

Twelve bounded encounter entries for Route 1, Celestial Tower, Dragonspiral Tower and Route 10. These are PokeMMO community reference candidates, **not** a current official encounter table or a list of every possible horde. The [Shiny Wars 2026 changelog](https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/) documents the five-region encounter rework and the expanded Wild Locations view. Use the current in-game Dex display for confirmation; the advanced ten-EV horde search requires beating an Elite Four in any region, but that feature unlock does not gate the encounter itself.

| Area | Candidate | Base EVs if the listed horde is defeated | Keep separate |
| --- | --- | ---: | --- |
| Route 1 | Basculin while surfing | 10 Speed | Requires usable Surf, not a fishing row or an early walking gate. |
| Route 1 | Patrat or Lillipup; winter low-level grass Sweet Scent, groups of three | 3 Attack each | Separate from Surf and higher-level grass; source candidates only. |
| Celestial Tower | Litwick on the first encounter floor above the lobby (commonly 2F) | 5 Sp. Atk | Check floor labels and do not give a Speed/Attack trainee this XP share unless Sp. Atk is wanted. |
| Dragonspiral Tower entrance | Druddigon; tall grass in spring, summer or autumn; separate summer source-labeled shaking grass row | 10 Attack | Entrance vs Outside vs interior 1F; a translated habitat label does not establish a Phenomenon trigger or probability. |
| Dragonspiral Tower 1F | Mienfoo or Golett; winter indoor groups of five | 5 Attack each | First interior room; source candidate, player reports stepping forward once for Sweet Scent. |
| Dragonspiral Tower 2F | Golett; winter indoor groups of five | 5 Attack | Separate floor, no inferred access or complete pool. |
| Route 10 main section | Herdier or Sawk, winter tall grass | 10 Attack each | Separate groups; selected winter rows only, not evidence of a 50/50 pool or a mixed horde. |
| Route 10 Badge Check Gates section | Bouffalant, winter source-labeled shaking grass | 10 Attack | Separate section, later story access; verify exact grass and gate evidence. |

Per-row references live in `v5-preview/v5-unova-horde-reference.js`. The adapter joins exact canonical Unova area IDs. Exact habitat and applicable subarea/season are needed for `source-conditions-match`; that state only summarizes the cited conditions. No route authorization, path/coordinate claim, spawn/drop rate, weighting, complete-pool assertion, or per-party-member EV credit is produced. In particular, raw wild encounter rates are not necessarily conditional Sweet Scent horde rates. The application shell loads the module for display-only Pokédex location leads when imported rows are absent and advisory EV Quick references. These leads show no inferred percentage; exact conditions and source links remain in details. The module makes no network calls and is not used to grant routing or EV credit.

Before promoting any row into a recommended farming itinerary: verify the currently live season and per-habitat horde pool with the current Dex, confirm the spot and access separately, and review the tracked recipient's actual gains, including held-item modifiers, exclusions and caps. If reported sources disagree or don't cover the pool, keep the row a reference only. No game client, private footage or logs, or source exports were used.
