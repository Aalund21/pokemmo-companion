# Pokédex tracker row badges and Egg Group filter

Portable patch on exact hosted #392 `364cc5c84a0670911a2d86805001f3c73e010c47`. It addresses the owner’s progress-tracker screenshot, not the separate search results view. The existing selected card and its gender identity format are preserved.

- Below the number/tier and name, rows show a small inline egg symbol and Egg Groups, applicable gender symbols or the Genderless label, and labeled color-coded type chips. No new art assets or asset requests.
- Smaller Type 1, Type 2, and Shiny tier native controls alongside Egg Group; two-column arrangement on narrower phones. Filter by a single Egg Group alongside either type, tier, search, and progress. The native controls stay mounted and are never refocused by the filter; only result rows update.
- Includes the pinned, already-licensed National fallback table from #393 and adapts the existing hosted identity renderer. Unique matching imports win per field; missing rows use visibly identified National reference. Field, Grass, Water 1–3 and other Egg Group aliases normalize consistently. Genderless does not mean Undiscovered. No catch/encounter data changes or imported player data publication.

Exact apply checked. No merge, deployment or game access. Physical iPhone and WebKit are not tested locally.
