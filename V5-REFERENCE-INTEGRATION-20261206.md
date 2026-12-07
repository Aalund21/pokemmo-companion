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

- #193 (`62c84a3ab7e809478e14408df2768c24e0d21e02`): twelve structured service areas; eleven additional area records and Route 6 reconciled field-by-field with #200. Trainer candidates and service source/verification retained. structured-area-services.test.cjs.

348 unique ordered IDs; exactly 12 changed records; Route 6 standalone/browser parity verified on both input branches; other source records checked for field overlap against candidate browser records and regenerated into standalone JSON. Native Node/browser suites pending.

## Fifth integration pass

- #194 (`f0c4c295ff63aba48c24a8302f632f9ae7f93abb`): sinnoh:oreburgh-city, kanto:cerulean-city, hoenn:route-117, kanto:vermilion-city, hoenn:route-124, sinnoh:route-213, kanto:route-18, sinnoh:valor-lakefront, sinnoh:route-216, kanto:cinnabar-island, sinnoh:snowpoint-city, kanto:fuchsia-city, sinnoh:route-227, sinnoh:route-226, hoenn:weather-institute, hoenn:trainer-hill, kanto:silph-co, kanto:pokemon-tower. 22 existing service references.
- #192 (`e875d17c8347563153b736042b35da179fe5a371`): unova:route-13, unova:route-15, unova:lacunosa-town, unova:undella-town. Six NPC interaction and two item leads.

Both source bundles compared against original base: exactly 18 and 4 changed records, no overlap with each other or existing candidate. All 348 IDs/order preserved, exactly 22 new records changed (49 cumulative), generated standalone JSON round-trips, unique item IDs and linked NPC item IDs checked. Source regression files copied; native Node/browser QA pending. Historical/current service uncertainties retained.

## Sixth integration pass

- #189 (`939842ee2b7fae7e1cc520ae4fad12860827f6fa`): unova:route-9, using its latest uncertainty-corrected version rather than the older inherited record in #190. Four item and five historical battle leads; no confirmed roster or rematch claim.
- #190 (`4422729b02caf4be2cca78ef4689ea044436ef35`): hoenn:route-114, kanto:route-5, hoenn:verdanturf-town, hoenn:route-118, sinnoh:route-211, hoenn:fortree-city, johto:cianwood-city, kanto:route-9, sinnoh:route-209, sinnoh:lost-tower, hoenn:route-127, sinnoh:iron-island. Twelve disjoint area records.
- #191 (`f9ff43213c3d331096463297e721eaaf0c8c7cd4`): read-only route coverage inventory and synthetic tests.

Exactly 13 new changed records, 62 cumulative, 348 stable IDs/order, no candidate overlap, JSON round trip and NPC item links checked. Three regression files added, native Node/browser QA pending. Source confidence retained.

## Provenance-safe Pinwheel integration

- #207 corrected head `7debdb3706ff5e5bcf2d11e60589eb35867b0958`: 13 historical unordered composition notes (20 species references), canonical teams and all other trainer fields preserved. One disjoint area record added to #208 `228fed8629d5a22a85f58062dd25602a8b929cd6`, 63 cumulative areas. Full 348-record validation passed; native CI pending.
