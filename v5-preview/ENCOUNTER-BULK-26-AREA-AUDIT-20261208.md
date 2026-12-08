# Bulk encounter audit — 26 distinct areas (2026-12-08)

Scope: avoid duplicating pending work in PR #682 (base cff52178b60b4c2770f1b01997bebc611ac509e4). Audited against the [public location directory](https://mmobreeder.com/locations), previous Unova audit, and numeric sample presence in v5-starter-dex.js. Directory presence is not a row-level match. No private data, game access or deployment. This is a 26-area triage with one numeric integration, not a claim of 26 completed areas.

| Region | Area | Current status |
|---|---|---|
| Unova | Abundant Shrine | No numeric rows in base; source comparison pending |
| Unova | Celestial Tower | 49 matched numeric rows added; 4 floors |
| Unova | Challenger's Cave | No numeric rows in base; source comparison pending |
| Unova | Dreamyard | No numeric rows in base; source comparison pending |
| Unova | Driftveil Drawbridge | Previous audit: no numeric rates; keep special-only/unresolved |
| Unova | Guidance Chamber | No numeric rows in base; source comparison pending |
| Unova | Lostlorn Forest | No numeric rows in base; source comparison pending |
| Unova | Marvelous Bridge | Previous audit: no numeric rates; keep special-only/unresolved |
| Unova | Moor of Icirrus | No numeric rows in base; source comparison pending |
| Unova | P2 Laboratory | No numeric rows in base; source comparison pending |
| Unova | Relic Castle | No numeric rows in base; source comparison pending |
| Unova | Trial Chamber | No numeric rows in base; source comparison pending |
| Unova | Twist Mountain | No numeric rows in base; source comparison pending |
| Unova | Undella Bay | No numeric rows in base; source comparison pending |
| Unova | Undella Town | No numeric rows in base; source comparison pending |
| Unova | Village Bridge | No numeric rows in base; source comparison pending |
| Unova | Wellspring Cave | No numeric rows in base; source comparison pending |
| Unova | Route 13 | Partial; grass and Surf pending |
| Unova | Route 14 | Partial; grass pending |
| Unova | Route 15 | Partial; grass pending |
| Unova | Route 18 | Partial; grass pending |
| Kanto | Route 2 | No sample() rows in base; source comparison pending |
| Kanto | Route 3 | No sample() rows in base; source comparison pending |
| Kanto | Route 4 | No sample() rows in base; source comparison pending |
| Kanto | Route 5 | No sample() rows in base; source comparison pending |
| Kanto | Route 6 | No sample() rows in base; source comparison pending |

## Celestial Tower

Sources: [PikaMMO](https://www.pikammo.fr/Pokemmo/en/locations/celestial-tower), [MMOBreeder](https://mmobreeder.com/locations/unova-celestial-tower). Compare numerical pools and encounter-floor labels: PikaMMO's first, second and third listed encounter floors have matching rows with MMOBreeder's 2F, 3F and 4F respectively; use latter explicit labels, not an assertion of physical in-game floor verification. Roof matches. This adds 2 + 14 + 15 + 18 = 49 grouped numeric records, four species. Static checks: all 96 floor × horde/single × season × time sums match 95% singles and 5% hordes as listed. Lure and shadow phenomenon probabilities not quantified; do not import rates for them. Node/browser CI pending. Unova numeric presence now 30/46 directory entries, including four known partial routes; not full encounter coverage.

## Next batch procedure

Target 25+ distinct areas per work batch, when evidence allows. Cross-check each pool separately, preserve method, time, season, level, horde size and floor, validate expected sums, and mark source disagreements or missing evidence explicitly. Batch commits/regressions together rather than issuing separate one-area PRs. Keep numeric completion distinct from directory triage and CI status. Two bridges remain special/unresolved, not invented 0% pools. For Kanto, check existing non-sample leads as well as numeric samples before insertion.
