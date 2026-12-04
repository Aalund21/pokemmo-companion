# Zero-spend development and release gate

Owner direction recorded December 2, 2026: do not incur new hosting, paid API or service costs until the requested feature set and PokeMMO permissions are understood and the owner explicitly authorizes spending. Preserve the requested scope; a permission hold is not cancellation or a workaround. No Railway deployment, paid subscriptions, live game access or publication of private material. Existing local beta and isolated loopback tests remain the development environment.

## Requested scope to retain

| Area | Local/synthetic work | External dependency or outstanding validation |
|---|---|---|
| Five-region story, challenge routing, NPCs, collectibles, maps, encounters | Complete source review, routes, required/optional gates, device workflows | In-game accuracy, tile and encounter evidence; no assumed game access |
| Personal Pokédex, owned inventory, story/encounter progress | Scoped exports, holding queue, local snapshots, manual evidence and reviewed progress | Verified export schemas/identity, permitted automatic reading and actual event coverage |
| Breeding, team builds, EV, farming, reminders, rematches | Local calculators, planners, routes, timers and review workflows | Game-specific rules, current data and device notification testing |
| Marketplace/wealth/GTL price history, bulk trades | Private valuations, listings, search and reviewed receipts with synthetic offers | Staff guidance on external directory, approved market sources, actual trade evidence and identity continuity |
| Community competitions and rankings | Local challenge eligibility and reviewed candidate results | Public participation/score sharing policy, authenticated evidence, moderation |
| Buyer/seller feedback and private preferences | Private favorites/hiding, receipt review | Public reputation explicitly on hold; no public scam accusations or automatic sanctions |
| Shared Alpha/swarm alerts and notifications | Local report/reminder planner and synthetic dispatch | Permitted data sources, publication, provider and notification consent |
| Multi-device sync | Local encrypted snapshots, metadata check, loopback transport, conflict review | Security review, account/character isolation, storage and load tests, owner-approved hosting |

## No-spend acceptance gates

- Local features: integrate reviewed PRs against v5-development, run full Node and desktop/mobile browser suites; verify physical iOS/iPad and real player workflows with consented evidence.
- External features: retain separate status for technically feasible, not yet verified, staff decision pending, explicitly permitted with conditions, or explicitly prohibited. Never infer permission from a working prototype, silence, or another community tool.
- Before any expenditure: owner reviews written staff guidance, unresolved features, integration and test results, security/privacy and operating cost estimates. Owner decides whether the complete permitted product is worth releasing. An explicit launch decision is separate from staff permission.
- Until then: no paid service activation, automatic purchase, deployment, or production connection. Keep existing restrictions in place. No automatic transfer of raw logs, game exports, footage, credentials or private assets.

## Cost reduction under local development

The snapshot-status endpoint returns version, update time and snapshot presence, not ciphertext. The explicit client preflight can skip a full download only when a matching review exists in the same device session and the current local snapshot fingerprint and remote version still match. This is a point-in-time check, not a write authorization, a persistent baseline, or an automatic sync scheduler. Any changed version, tombstone, local edit or absent review requires the normal full review. Server CAS remains mandatory. Do not poll continuously. Actual CPU, memory, requests and storage measurements require local load testing before estimating production capacity.
