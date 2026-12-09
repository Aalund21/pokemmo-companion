# Unova encounter closeout — 2026-12-08

This candidate adds 491 numeric rows (263 routes, 126 Dreamyard/Lostlorn, 102 caves) and five unranked bridge leads. 468 static pool-total assertions were performed during generation; regression tests were added/updated, but full CI has not been verified.

## Status against the 46-location reference directory

- 42 locations: all listed numeric encounter methods reviewed, including the four completed routes and Dreamyard/Lostlorn.
- 2 locations: partial numeric coverage (Twist Mountain and Relic Castle).
- 2 locations: phenomenon-only leads (Driftveil Drawbridge, Marvelous Bridge), no fabricated percentages.

## Evidence and remaining gaps

- Routes 13/14/15/18: https://www.pikammo.fr/Pokemmo/en/locations/unova-route-13 and https://mmobreeder.com/locations/unova-route-13 (same URL patterns for 14, 15, 18).
- Dreamyard: https://www.pikammo.fr/Pokemmo/en/locations/dreamyard and https://mmobreeder.com/locations/unova-dreamyard. Preserve distinct ground/B1F shaking-grass pools.
- Lostlorn Forest: https://www.pikammo.fr/Pokemmo/en/locations/lostlorn-forest and https://mmobreeder.com/locations/unova-lostlorn-forest. Preserve 3x tall grass vs 5x shaking grass hordes. Unquantified Zorua horde not ranked.
- Twist Mountain: https://www.pikammo.fr/Pokemmo/en/locations/twist-mountain and https://mmobreeder.com/locations/unova-twist-mountain. Ordinary tunnel rows repeated in source, deduplicated. Mixed tunnel horde variants still need room-level mapping; do not combine.
- Relic Castle: https://www.pikammo.fr/Pokemmo/en/locations/relic-castle and https://mmobreeder.com/locations/unova-relic-castle. Added B1–B5 confirmed ordinary pools by level band, B2–B5 Rock Smash. Level bands identify data groups, not confirmed room assignments. Deeper mixed ordinary and horde pools need further disambiguation, including B4–B6 high-level groups.
- Driftveil Drawbridge: https://www.pikammo.fr/Pokemmo/en/locations/driftveil-drawbridge and https://mmobreeder.com/locations/unova-driftveil-drawbridge. Phenomenon-only.
- Marvelous Bridge: https://mmobreeder.com/locations/unova-marvelous-bridge. Second source inaccessible during review; preserve exact method labels as single-source unranked leads.

No game-client access, main branch changes, deployment, or invented rates. Coverage count is directory-based, not a guarantee of every physical tile or event encounter.
