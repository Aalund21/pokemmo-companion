# Ranked Pokémon encounter areas

Owner follow-up to #388. Apply its `pokemon-card-catch-first.patch` to hosted #386 `7b0d5d1` first (or use an equivalent hosted port), then run `git apply --check docs/reference/pokedex-ranked-encounters.patch` and apply.

- Learnable moves appears above Where to find it. Both sections start collapsed for each species and can be opened independently; absent imported moves are labeled honestly.
- Group encounter rows by exact named area within its region. Sort each area's rows and the area list by the highest explicit percentage among any listed morning/day/night windows. Each best value is marked as listed, with its method, time, and season when known. Keep individual method/floor/weather/requirement rows and their own navigation. Unknown and nonpercentage rates stay visible but below ranked areas; no conversion of raw rarity codes, no rate sums, and no claim to be the fastest shiny hunt.
- Region options are All regions plus the five PokeMMO regions. Switching regions redraws results only, keeps the native control mounted and the section open, and filters sourced lure leads with the wild rows. Gift, trade and fossil references remain separate.
- Synthetic tests cover grouping, mixed-time and same-name areas, actual regional filtering and surviving select identity; no new location evidence or game access. No merge or deployment by Dot. Native iPhone hardware and WebKit were not run locally.
