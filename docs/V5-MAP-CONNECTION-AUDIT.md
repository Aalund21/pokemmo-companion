# Area map connections: December 20 private-beta audit

Baseline: `da67569f724e9f7181f092003ef94358a846d9c8`. Checked canonical area records, the bundled diagram/section inventory, and the exit-selection rules. This is not a census of clickable exits in the deployed private terrain packs.

| Region | Area records | Listed connections | No unique destination in area records | Reverse not listed | Access unspecified | Areas without a listed outbound connection |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Kanto | 70 | 146 | 14 | 4 | 58 | 6 |
| Johto | 67 | 142 | 5 | 11 | 84 | 0 |
| Hoenn | 78 | 171 | 8 | 22 | 47 | 1 |
| Sinnoh | 83 | 185 | 11 | 4 | 119 | 2 |
| Unova | 60 | 120 | 0 | 0 | 86 | 0 |
| **Total** | **358** | **764** | **38** | **41** | **394** | **9** |

Categories overlap. An absent reverse entry can be intentional (ledges and other one-way transitions); an unspecified requirement is not a confirmed obstruction or a confirmed open exit. A listed connection does not show where its clickable footprint is. In particular, Unova's 120 resolved names are not 120 verified walking paths.

## What did and did not roll out beyond Nuvema

- Unova's hosted catalog resolves exact native doors and stairs to uniquely addressable sections when the destination exists. Nearby map chunks alone are explicitly not walkable exits. The player-reviewed north exit, building footprints, and one three-tile doorway rule are **Nuvema-specific**.
- The four-region viewer uses linked native warp records when the entire recorded footprint is on terrain and doesn't conflict with a different destination. It does not infer walkability from a neighboring section or treat a floor picker as an in-game connection.
- The canonical reference audit is separate from the private terrain packs. An area without a canonical outbound reference can still have native doors in a pack, and a fully linked canonical area can still lack an exact map exit.

## Repair order

1. Review early required-story handoffs first, then the destination and return side for each. Verify the source floor, actual reachable exit, destination floor and arrival point. Only add a reverse when the game provides one.
2. Check Verdanturf Town's Route 117 and Rusturf Tunnel mouths. The [2025 PokeMMO walkthrough](https://www.youtube.com/watch?v=Z7Yy1oA_iqw&t=2430s) is a first-person review lead. The current record has incoming references but no outbound connection. The far-side tunnel crossing has a separate Rock Smash requirement; do not copy it to the entrance or assume access to the isolated Route 116 ledge.
3. Resolve missing required destinations before optional buildings and postgame side areas. Inspect Johto's Pokémon League Reception Gate (three references to the same missing destination); don't route these to a similarly named League area. Identify floor scope before connecting city-to-building references.
4. For each fixed leg, test map opening, return or one-way behavior, arrival floor, and locked or seasonal variants. Keep written directions when exact tiles are unconfirmed.

Run `node scripts/audit-v5-map-connections.cjs` to regenerate counts and exact review queues. An authorized local metadata-only Unova v122 catalog can be supplied with `--unova-catalog LOCAL_JSON` to inventory addressable native warps, reviewed adjacent exits and unresolved targets. Keep private catalog input and output local; this pass didn't fetch private terrain, assume missing live map data, or add any exits.

## Combined connection repair

The follow-up batch adds the Johto League Reception Gate and the two Veilstone Galactic interiors, plus two advisory Verdanturf exits. Its source graph has 361 areas, 771 listed connections, and 33 links without a unique catalog destination. It does not add measured map exits or change loaded terrain. The original baseline table above is retained for comparison.

## Larger follow-up batch

On the newer Guide-layout beta base, this candidate combines the first repair batch with Hoenn’s four story buildings and five Kanto Gym destinations. Across 370 areas, 757 of 780 source-listed links resolve to a unique catalog destination; 23 still need review (38 at the original baseline). Fifteen previously dangling links now resolve and two advisory Verdanturf exits are new. These are references, not measured doors, collision paths, or new permission to enter.
