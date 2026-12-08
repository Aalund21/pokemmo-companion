# Trainer roster evidence — priority verification handoff

Snapshot: December 8, 2026, hosted candidate `a69acb7c5b04835e2cb54d9777f6a0e21c9c0fb1` (PR #501). ChatGPT; independent read-only audit using existing `v5-preview/tools/trainer-stage-audit.cjs`, canonical route tools, bundled routes and challenge-reference JSON. This is not a roster import or an exhaustive list of mandatory game battles.

## Audit results

| Region | Trainer records | Unnamed species slots | Unresolved roster sections |
|---|---:|---:|---:|
| Kanto | 310 | 768 | 0 |
| Johto | 261 | 591 | 34 |
| Hoenn | 377 | 1169 | 1 |
| Sinnoh | 352 | 649 | 5 |
| Unova | 331 | 633 | 14 |
| Total | 1631 | 3810 | 54 |

348 areas; 2186 battle stages; 2267 canonical sections. No stage errors or duplicate identity issues in the scan. The counts include distinct starter alternatives and phases where applicable, not unique species. 520 rematch-listed trainer records have no detailed rematch stages. 124 historical composition leads contain 226 entries; five leads have unassigned battle stage. All remain historical.

## First verification targets

These are the **four initial roster records with unnamed species explicitly linked to mandatory objectives in the existing challenge reference**, not a claim that all other trainer rosters are complete or optional.

| Area | Exact record | Listed slots | Source |
|---|---|---|---|
| Unova, Dreamyard, Ruins | `npc:unova:dreamyard:grunt-1` | 1 × Lv 10 | [Pinned Dreamyard wiki](https://pokemmo.shoutwiki.com/w/index.php?title=Dreamyard&oldid=61105) |
| Unova, Dreamyard, Ruins | `npc:unova:dreamyard:grunt-2` | 1 × Lv 10 | Same |
| Sinnoh, Floaroma Meadow | `npc:sinnoh:floaroma-meadow:galactic-grunt-a` | 1 × Lv 13 | [Floaroma Meadow wiki](https://pokemmo.shoutwiki.com/wiki/Floaroma_Meadow) |
| Sinnoh, Floaroma Meadow | `npc:sinnoh:floaroma-meadow:galactic-grunt-b` | 2 × Lv 11 | Same |

Dreamyard: a [2017 PokeMMO community storyline guide](https://forums.pokemmo.com/index.php?%2Ftopic%2F73906-unova-storyline-guide%2F=&comment=1480302&do=findComment) lists Patrat and Purrloin for the Team Plasma encounter. Search-index excerpt reviewed December 8; full page inaccessible. Treat as a group-level historical lead only. Both current records have the same listed level and reward (400), so neither order nor identity is determined. Do not add the two species to one trainer or assign them to individual IDs. The [other indexed copy](https://forums.pokemmo.com/index.php?%2Ftopic%2F73906-unova-storyline-guide%2F=&comment=1631132&do=findComment) is the same guide, not independent corroboration.

Floaroma Meadow: the [multi-region PokeMMO storyline guide](https://forums.pokemmo.com/index.php?%2Ftopic%2F76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items%2F=&comment=2245648&do=findComment) confirms the progression context, not species identities. Main-series walkthroughs and different fan games are not evidence of PokeMMO team composition. Wiki full-page access blocked during review.

## Existing recording evidence: no safe additional assignments

Dragonspiral Tower 4F and 6F: seven existing sampled battles, nine observed Pokémon slots. The three 4F observations each match three possible source identities. On 6F, each of four observations matches two possible identities. Even with complete group coverage, no unique individual assignment follows. Keep the existing group cards and do not duplicate completion entries. Brycen's observed and listed teams are already cross-linked in #491, and the Twist Mountain Cheren canonical starter alternatives already contain named slots: the null names in the shared base template are intentional and must not be filled with one starter's species.

## Evidence acceptance

First seek already-authorized recordings or current PokeMMO source cards, before requesting a replay. For each unresolved encounter, verify the floor/location, trainer identity (or explicitly identify only a group), battle stage, observed species and displayed level. If available, distinguish actual payout, moves shown, held item or ability from absent evidence. Match the exact canonical identity before changing a roster. For indistinguishable grunts preserve observation order separately and require additional identity evidence. Do not publish raw media or account records. No game interaction, automated client access or scraped private data.

After verified evidence, update the exact record rather than create duplicates, retain source and stage scope, run the existing roster and audit tests, and rerun the counts. This batch does not reduce missing slots or invent any current team facts.
