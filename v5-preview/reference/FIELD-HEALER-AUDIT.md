# Field recovery reference

The module `v5-field-healers.js` supplies map-ready **area references**, not tile coordinates or a complete inventory. It links 21 places in five regions to the existing area IDs, and exact trainer IDs where the canonical data supports them. The evidence attached to each entry states what the cited source actually confirms. A trainer’s class or presence alone does not establish the healing service. No public source here overrides a player’s current story access or map review.

Suggested labels: **Fight first**, **Talk to heal**, **Rest here**, **Story only**, and **Needs verification**. Preserve the selected encounter or map, and distinguish entrance, floor and actual interaction tile. In particular, Desert Resort is not Route 4, the Route 3 school aide is not automatically the outdoor trainer, and nearby Poké Centers and travel fast paths remain separate.

For farming, preserve **Pokémon Centers only** unchanged; offer field healers under a separate opt-in. Add a stop only after a matching character’s access, current patch, reviewed map revision, repeat use without another battle, and the resource required by the route are confirmed. Check HP, PP, status and revival separately. A one-time heal or temporary escort never becomes a reusable farming detour. A healer with a rematch available needs interaction review rather than an assumed free heal. Keep reviewed travel in both directions and do not infer checkpoints, shortcut eligibility or timing from prose.

## Remaining verification

First priorities: Nurse Sachiko’s floor and exact PokeMMO interaction; Doctor Jerry, Shery, Wayne, Hank and Logan before victory, after victory and when rematch is offered; Route 227 PP and revival; each building doorway/return path; Johto Route 26 approach on the correct regional map. Do not infer opening hours, full party restoration, price, season-wide access or usable heals from an NPC name. Other candidates not promoted based on the current source pass: starter-town mothers, the Hoenn Route 116 Rest House (access evidence is not healing evidence), Wayward Cave and Iron Island escorts, and encounter-specific healing after scripted story battles. Additional non-NPC beds and temporary ship/instance stops are candidates for a separate pass.

No shared planner or map UI is changed in this draft. Render the area records first; enable routing only after supplying independently reviewed map binding and actual recovery checks to `assess()`.
