# Pickup, reward and encounter audit

Dec 3, 2026. Scope: distinguish fixed completion, repeatable item sources, temporary encounter pools, and unverified marker locations. No game client, account data, live logs, or assets used.

| Source or mechanic | Companion handling |
| --- | --- |
| Driftveil Drawbridge shadow rewards | The repository lists seven possible random item drops, not seven fixed items on the bridge. Retain acquisition references and “collected before” separately. Do not use mainline game probabilities, fixed tiles, or spawn timers. [PokeMMO community area reference](https://pokemmo.shoutwiki.com/wiki/Driftveil_Drawbridge). |
| Pacifidlog gifts | The current checked-in reference has two weekly rows. Count those as repeatable, not as prerequisites for finishing the area's fixed checklist. Don't infer an exact reset timestamp just from “weekly.” |
| Mirage Tower fossils | The choice stays a single one-time objective: an alternative isn't a missing pickup after making the choice. Keep the separate desert fallback out of this change. |
| Kanto and Hoenn Altering Cave | Daily elemental rotations affect **both** encounters and the Pickup loot pool. These are separate area records (Outcast Island and Route 103). A dated staff follow-up removed some species while reviewing the system; do not turn an old pool into a current promise or a strict “catch all” gate. [Official Shiny Wars 2026 patch](https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/) and [staff follow-up](https://forums.pokemmo.com/index.php?/profile/2-desu/&status=24087&type=status). |
| Sinnoh Trophy Garden and Great Marsh | The same patch confirms some daily semi-random spawns; this does not establish today's species, an exact reset time, or the current odds. Keep daily and permanent conditions separate, and retain Great Marsh sector numbers. |
| Johto Headbutt trees | Lunar New Year 2026 fixed a regression that restricted Headbutt-tree Pickup to Oran Berries. Do not mark Oran as the only reward, add a guaranteed berry to each tree, or claim exact tree tiles absent evidence. [Official patch](https://forums.pokemmo.com/index.php?/topic/196308-changelog-lunar-new-year-2026/). |
| Hidden fixed targets | Current PokeMMO has a Dowsing radar via Itemfinder/Dowsing MCHN. A radar lead is not evidence of the exact floor, item identity, or pickup completion. [Official Oct 30 patch](https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/&do=findComment&comment=2248710). |
| Trial Chamber, Unova | The same patch restored the missing dust-cloud encounter. Treat it as an encounter lead, not a guaranteed fossil or fixed item. The patch does not provide a current species/loot pool. |

Future map-review check: keep an item's original icon and an accessible state label. Distinguish “collected” for one-time pickups from “collected before” for repeatable rewards. An unidentified marker or an ambiguous item name is evidence for review, not permission to complete a different checkpoint. No map pins or item evidence behavior changed in this batch.
