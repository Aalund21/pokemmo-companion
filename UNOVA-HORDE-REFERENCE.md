# Unova horde reference (source review, 2026-12-05)

Twelve bounded encounter entries for Route 1, Celestial Tower, Dragonspiral Tower and Route 10. These are PokeMMO community reference candidates, **not** a current official encounter table or a list of every possible horde. The [Shiny Wars 2026 changelog](https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/) documents the five-region encounter rework and the expanded Wild Locations view. Use the current in-game Dex display for confirmation; the advanced ten-EV horde search requires beating an Elite Four in any region, but that feature unlock does not gate the encounter itself.

| Area | Candidate | Base EVs if the horde is defeated | Keep separate |
| --- | --- | ---: | --- |
| Route 1 | Basculin while surfing | 10 Speed | Requires usable Surf, not a fishing row or an early walking gate. |
| Route 1 | Winter low-level grass Sweet Scent: Patrat ×3 or Lillipup ×3 | 3 Attack | Separate from Surf and higher-level grass. The source labels these level 2. |
| Celestial Tower | Litwick on the first encounter floor above the lobby (commonly 2F) | 5 Sp. Atk | Check floor labels and do not give a Speed/Attack trainee this XP share unless Sp. Atk is wanted. |
| Dragonspiral Tower entrance | Druddigon; tall grass in spring, summer or autumn; separate summer source-labeled shaking grass row | 10 Attack | Entrance vs Outside vs interior 1F; a translated habitat label does not establish a Phenomenon trigger or probability. |
| Dragonspiral Tower interior | Winter first inside room: Mienfoo ×5 or Golett ×5; separate second-floor Golett ×5 row | 5 Attack | First inside room is the ground floor (RDC); some sources label the next floor by number of stairs ascended. No exact map tile or access prerequisite inferred. |
| Route 10 main section | Herdier or Sawk, winter tall grass | 10 Attack each | Separate groups; selected winter rows only, not evidence of a 50/50 pool or a mixed horde. |
| Route 10 Badge Check Gates section | Bouffalant, winter source-labeled shaking grass | 10 Attack | Separate section, later story access; verify exact grass and gate evidence. |

**1F entry tip (player observation, Dec 5):** After entering the first indoor room of Dragonspiral Tower, take one step forward before using Sweet Scent. This is an observed setup tip, not a mapped tile or evidence for any other doorway.

Per-row references live in `v5-preview/v5-unova-horde-reference.js`. The adapter joins exact canonical Unova area IDs. Exact habitat and applicable subarea/season are needed for `source-conditions-match`; that state only summarizes the cited conditions. No route authorization, path/coordinate claim, spawn/drop rate, weighting, complete-pool assertion, or per-party-member EV credit is produced. In particular, raw wild encounter rates are not necessarily conditional Sweet Scent horde rates. The module is not loaded by the application shell and makes no network calls.

Before promoting any row into a recommended farming itinerary: verify the currently live season and per-habitat horde pool with the current Dex, confirm the spot and access separately, and review the tracked recipient's actual gains, including held-item modifiers, exclusions and caps. If reported sources disagree or don't cover the pool, keep the row a reference only. No game client, private footage or logs, or source exports were used.
