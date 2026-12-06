# Dec 6 reference integration candidate

Base: `6fe63180f20afa078d087b19f94ee04b82179db6`. No merge or deployment. Source confidence, identities and conditions preserved verbatim.

- #197 (`6d872246d78726d2e965d7c46c0e88a6e746fad4`): johto:whirl-islands. route7-whirl-islands.test.cjs
- #198 (`8f45bc233448b95629ff256aab0e64398dda1166`): unova:route-8, unova:moor-of-icirrus. route8-moor-rosters.test.cjs
- #201 (`5040319acafbb87c99003880aa1f5ed6a0674587`): test only. evidence-audit-0287.test.cjs

Checks: 348 stable ordered area IDs, exact canonical/browser equality for each changed record, disjoint edits, round-trip JSON equality. Native Node/browser suites pending. Historical leads remain unverified in the current game. Other batches excluded to bound integration; #193 and #200 overlap Route 6 and need reconciliation.

## Second integration pass

- #195 (`b64a9ad3c92fa6906f273fe602b7298f30eb8e32`): unova:celestial-tower, johto:national-park, johto:goldenrod-city. tower-park-gift-coverage.test.cjs
- #196 (`04afb008281587dc7a3c4e125a463ed01db31ac0`): hoenn:rusturf-tunnel, sinnoh:floaroma-town, sinnoh:ravaged-path. cave-route-reference-expansion.test.cjs

Six additional disjoint records; existing three edits preserved; same parity and round-trip checks passed. Native tests pending.

## Third integration pass

- #199 (`b24431103a62f0453a7222b1252ed3f61f8b8394`): unova:chargestone-cave, unova:route-4, unova:route-5. route4-route5-chargestone-rosters.test.cjs
- #200 (`f194243eb29d04785bbe15c485ba67ff8f77eee7`): unova:route-6, unova:twist-mountain, unova:cold-storage, unova:desert-resort. unova-four-area-rosters.test.cjs

Seven additional disjoint records; existing nine edits preserved; parity and round-trip checks passed. Native tests pending.

## Fourth integration pass

- #192 (`e875d17c8347563153b736042b35da179fe5a371`): unova:route-13, unova:route-15, unova:lacunosa-town, unova:undella-town. eastern-unova-npcs.test.cjs

Four additional disjoint records; 20 total changed areas. Existing 16 edits preserved; all 348 IDs and order unchanged, exact standalone/browser equality for incoming records and JSON round-trip passed. Native tests pending.

## Fifth integration pass

- #189 (`939842ee2b7fae7e1cc520ae4fad12860827f6fa`): unova:route-9. route9-reference-coverage.test.cjs

Older PR base differs, but its original standalone Route 9 record exactly equals the candidate record before replacement. Verified incoming canonical/browser equality, exactly one changed record, all 348 IDs preserved, JSON round-trip. 21 total changed areas. Native tests pending.

## Sixth integration pass (partial #193)

- #193 (`135f4ca38539f98a419c02aebb448c9fec4ccd11`): unova:nacrene-city, unova:route-7, unova:route-6, johto:route-34, johto:mahogany-town, unova:opelucid-city. Route 6 merged by field, preserving trainer teams, trainer coverage and sources from #200 and NPC/coverage.npcs from #193; no guessed facts. All six incoming source records matched incoming browser mirror. 348 IDs stable, round-trip passed; 26 total changed areas. Remaining six #193 records and regression to follow; native tests pending.

## Seventh integration pass (complete #193)

- #193 (`135f4ca38539f98a419c02aebb448c9fec4ccd11`): unova:route-18, johto:ruins-of-alph, johto:goldenrod-tunnel, johto:moomoo-farm, johto:indigo-plateau, unova:n-s-castle. structured-area-services.test.cjs

Six remaining disjoint records, exact canonical/browser parity, all 348 IDs unchanged, round-trip verified. 32 total changed areas. Native tests pending.

## Eighth integration pass (partial #194)

- #194 (`f0c4c295ff63aba48c24a8302f632f9ae7f93abb`): sinnoh:oreburgh-city, kanto:cerulean-city, hoenn:route-117, kanto:vermilion-city, hoenn:route-124, sinnoh:route-213.

Six disjoint records, exact canonical/browser parity, all 348 IDs unchanged, round-trip verified. 38 total changed areas. Remaining #194 records and regression pending; native tests pending.

## Ninth integration pass (partial #194)

- #194 (`f0c4c295ff63aba48c24a8302f632f9ae7f93abb`): kanto:route-18, sinnoh:valor-lakefront, sinnoh:route-216, kanto:cinnabar-island, sinnoh:snowpoint-city, kanto:fuchsia-city.

Six disjoint records, exact canonical/browser parity, all 348 IDs unchanged, round-trip verified. 44 total changed areas. Remaining #194 records and regression pending; native tests pending.

## Tenth integration pass (complete #194)

- #194 (`f0c4c295ff63aba48c24a8302f632f9ae7f93abb`): sinnoh:route-227, sinnoh:route-226, hoenn:weather-institute, hoenn:trainer-hill, kanto:silph-co, kanto:pokemon-tower. three-region-services.test.cjs

Six remaining disjoint records, exact canonical/browser parity, all 348 IDs unchanged, round-trip verified. 50 total changed areas. Native tests pending.
