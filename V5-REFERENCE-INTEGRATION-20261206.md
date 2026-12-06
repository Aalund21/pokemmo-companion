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
