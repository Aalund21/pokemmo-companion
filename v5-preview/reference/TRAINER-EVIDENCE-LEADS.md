# Trainer evidence review leads — 2026-12-04

Historical source: [PokeMMO Unova storyline guide](https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132) (2017). Names below are historical species-composition leads, not current-patch verification, verified order, levels, moves, or confirmed mandatory status. Match exact area and named trainer, compare current game recording before promotion. Do not import mainline trainer data or infer that matching slot counts prove correctness.

| Area / exact canonical trainer suffix | Historical species composition |
| --- | --- |
| unova:route-2 / jimmy | Patrat |
| unova:route-2 / mali | Purrloin |
| unova:route-2 / roland | Lillipup |
| unova:dreamyard / eri | Purrloin ×2 |
| unova:dreamyard / joey | Patrat ×2, Lillipup |
| unova:pinwheel-forest / juliet | Cottonee, Petilil |
| unova:pinwheel-forest / homer | Roggenrola |
| unova:pinwheel-forest / keita | Tympole ×3 |
| unova:pinwheel-forest / zachary | Venipede, Lillipup |
| unova:pinwheel-forest / lee | Timburr |
| unova:pinwheel-forest / sammy | Munna |
| unova:pinwheel-forest / eva | Woobat ×3 |
| unova:pinwheel-forest / forrest | Herdier |
| unova:pinwheel-forest / nicholas | Venipede, Timburr |
| unova:pinwheel-forest / audra | Pansage |
| unova:pinwheel-forest / irene | Panpour |
| unova:pinwheel-forest / miguel | Pansear |

These 17 named leads cover 27 species slots by composition count. Historical guide differs in title/slot count for Shery, and gives a single species for the twins despite four listed slots in bundled data. Keep both out of the matched list. Dreamyard story pair: guide names Patrat and Purrloin collectively, but does not establish which exact NPC is which in current patch. Record both battles separately. Pinwheel Forest grunt numbering also requires independent identity confirmation before assignment.

## Mandatory first-story review queue

Run from v5-preview: `node tools/trainer-evidence-queue.cjs` (source-listed mandatory gaps); add `--all` for all unresolved roster contexts. No game files, no network, no edits.

On base 6fe63180: 1,472 unresolved contexts, 3,121 unnamed species slots; two mandatory mapped gaps (Dreamyard grunts) and one mandatory unmapped trainer objective (Rusturf Tunnel Aqua Grunt). On unified candidate 8606f883, four mandatory mapped contexts and one unmapped objective; Sinnoh Floaroma Meadow has two additional mandatory mapped grunts, each still needing review. The mandatory queue only reflects explicit sourced battle objectives, not the total number of mandatory battles in the game.

Suggested footage: Dreamyard after obtaining Cut, show first and second Plasma battle separately from initial dialogue through team reveal; Floaroma Meadow before acquiring Works Key, show each Galactic battle and its separate roster; Rusturf Tunnel from Route 116 after Devon Goods theft, show the actual story encounter and reward transition. No replay requirement for already-completed story on owner's current character. Avoid uploading raw personal chat or private IDs. If current evidence is unavailable, leave gaps unresolved.
