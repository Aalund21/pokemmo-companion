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

## Named interiors versus unresolved area destinations

The current canonical graph retains eleven unresolved route-library destination
names. Six of them are source-listed building references rather than distinct
regional navigation nodes: Celadon Department Store, Cinnabar Pokémon Lab,
Saffron Fighting Dojo, Goldenrod Department Store basement (from the tunnel),
Hotel Grand Lake and Veilstone Department Store. The exact original room IDs
are from the public [Kanto map group list](https://github.com/pret/pokefirered/blob/master/data/maps/map_groups.json),
[Johto map-header list](https://github.com/pret/pokeheartgold/blob/master/include/constants/maps.h)
and [Sinnoh map-header list](https://github.com/pret/pokeplatinum/blob/main/generated/map_headers.txt).
The same registry supplies all thirty original room/floor names for Map search
and the Wiki's direct interior references. It does not add route-library
areas, change progression, create self-edges or grant access. The native Map
must confirm exact section ID, known label and unique group membership before
opening a named reference; missing, stale or ambiguous metadata fails closed.
No floor geometry or actor coordinates are inferred. The original-map
entrance does not certify current PokeMMO availability.

The audit now separately reports `interiorReferenceCandidates` and
`unresolvedAreaDestinations` without altering the legacy
`destinationMissingOrAmbiguous` count. Five area destinations remain
unresolved: Island Cave, Desert Ruins, Ancient Tomb, Seabreak Path, Rock Peak
Ruins. Current production access and any event/legendary behavior are not
confirmed; no new travel link or required objective is inferred for them.

## December 30 source-backed directional review

Seven existing areas have explicit additional approach references, six in Johto and one in Hoenn. All seven keep unknown current access and link to the exact canonical destination; source links and independent paraphrased notes are stored per connection. Sprout Tower and the Radio Tower retain their already supported advisory doorway cues, not automatic arrival or terrain paths. Counts: 390 areas, 823 listed connection/reference rows, 41 reverse-not-listed (48 previously). The five original unresolved landmarks (Island Cave, Desert Ruins, Ancient Tomb, Seabreak Path, Rock Peak Ruins) are explicitly source-only, still unresolved for live access. They retain the original source and exterior clues without presenting a navigable destination, including if a later same-name canonical record appears. The six identified interiors remain separate references. No automatic assumption that a passage is bidirectional, no new native terrain, no new map coordinates.

## December 30 Sevii and Hoenn follow-up

Eight existing missing directed references are now explicitly source-listed, and One Island is added as a canonical town with four independently listed outbound/return directions connecting Kindle Road and Treasure Beach. The twelve new directions retain unknown field and story access, including the Route 9 ledge return and the Desert Underpass story prerequisite. Explicit source links and independently worded notes on each; no new native positions, inferred NPCs, item pickups or access gates. Existing One Island public encounter identities (11 species) migrate to the canonical town without duplicate areas or inferred ownership. The no-import map uses an honest section-only reference. Counts: 391 canonical areas, 835 listed connection/reference rows, 824 exact named destination links, 11 unresolved (six interior references and five current access-unverified source-only landmarks); reverse-not-listed 33, down from 41. Only Sinnoh Battle Frontier has no listed exit and its facility access is explicitly unverified.

### Tanoby Chambers (2026-12-30)

Seven distinct chamber names in the community Unown directory and historical PokeMMO event (May 2022) now have canonical section-only records linked to Tanoby Ruins in both directions. Fourteen listed directions have unknown current field access, no portal coordinates or walking claims. The historical Strength puzzle in Sevault Canyon (Tanoby Key) is an advisory encounter prerequisite, not a verified current entry condition. Viapos is the dated export spelling of Viapois Chamber, resolved only in Kanto to its unique canonical identity; retain original source wording and data rows. Do not infer form-specific or aggregate rates or move them to the parent ruins. No geometry or roster/item claims were added.

### Named Unova encounter submaps and exact chamber items (2026-12-30)

Guidance Chamber and Trial Chamber have independent public encounter reference identities (eight species each). They now have exact parent/submap context links to Mistralton Cave and Victory Road, without creating another travel graph node or claiming entrance access. Guidance Chamber already has five canonical Mistralton Cave item keys and original section 335 reference metadata; the compact view filters those existing items, and Wiki Find on map opens the exact separate chamber and preserves the parent key. Source-only fallback uses the exact canonical item and room context; no unverified marker is synthesized. Trial Chamber's official 2026-10-30 dust-cloud fix corroborates its encounter identity, but not current encounter timing or walking geometry. Honey Tree remains a distributed encounter pool, not a travel destination. Tanoby Key is an unpositioned source-listed Sevault Canyon landmark, with advisory historical Strength puzzle context, not a new item or completion objective. Counts of graph areas and edges unchanged.

### Sinnoh Honey Tree sites (2026-12-30)

The community PokeMMO Honey Tree guide names 21 individual sites across 18 canonical Sinnoh areas, with sector distinctions for Routes 205, 210 and 212. Each is stored once in the parent area data alongside its dated source link and unknown current access. The regional Honey Tree encounter reference links to those areas and area-level map overviews; parent area Pokémon/Exits views link back without creating travel edges, duplicated encounters or collection objectives. Directional sketches render each site as an unpositioned reference, preserving Route 218's legacy tree selection. The one-hour wait is a source-listed mechanic, corroborated by the historical FAQ and June 2026 community guide; it is not a timer started by opening a card. No exact coordinates, current field requirements, per-tree species probabilities or current gameplay state asserted. The nine species/area encounter pairs remain in the regional pool. Graph area, edge and unresolved counts unchanged.

### Exact compact interior map access (2026-12-30)

All six previously recognized original interior connections (30 reviewed section identities in total) now have a separate compact Interior maps section, directly opening the source-listed entry or reviewed room without the legacy Route library. The same validated link builder powers the legacy route reference. Quick search indexes the 30 named rooms as its own map-reference type and revalidates the current exact source edge before navigation; missing, duplicate, changed or source-only records fail closed. The Goldenrod Tunnel reference opens the Department Store basement rather than the first floor. Interior map access remains unverified and links are not route graph edges, Fly targets or completion objectives. The five other source-only unresolved landmarks remain unlinked. Counts unchanged.

### Hoenn Underwater aggregate context (2026-12-30)

The [community Underwater reference](https://pokemmo.shoutwiki.com/wiki/Underwater) describes several Dive sectors and separate route encounter tables. Generic Underwater does not establish a player's actual sector or route between sectors. Nine existing rows are retained as exact contextual area links, not travel departures or permissions. The specific Route 126–Sootopolis and Route 128–Seafloor Cavern Surf/Dive approaches and the Route 108–Abandoned Ship Surf approach remain unchanged. No new geometry, spawn, item or encounter claim. Count: 398 areas, 849 listed rows, 829 canonical directional links, nine exact contextual links, six named original interior references and five unresolved landmarks; reverse-not-listed now 24 (previously included nine aggregate rows).

### Gate approaches and downhill arrival context (2026-12-30)

The Johto Battle Frontier reference to Route 40 describes approach through [Frontier Access](https://www.pikammo.fr/Pokemmo/en/locations/frontier-access), not a separate direct exit. Lavaridge's northeast Jagged Pass row describes the downhill arrival [via the volcano and Route 112](https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/), not a verified reverse path from the town. [Jagged Pass](https://pikammo.fr/Pokemmo/en/locations/jagged-pass) and [Lavaridge](https://www.pikammo.fr/Pokemmo/en/locations/lavaridge-town) independently list Route 112 as their approach. These two references now remain inspectable only by their exact region/name/ID and do not participate in route traversal, guide handoffs or Fly. Keep the existing cable car, story gate, downhill walking and uphill Acro Bike requirements. No new reverse travel or exact geometry inferred.

All five regional Guide handoffs and ordinary map keys explicitly reject reference-only rows, including malformed rows with empty requirements. The Kanto Route 3 advisory text now names the western Route 4 Pokémon Center before Mt. Moon, consistent with the 2022 [SEVII Champions walkthrough](https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-kanto.html) and [PokeMMO 2024 hunting guide](https://forums.pokemmo.com/index.php?/topic/186240-es-en-cazando-shinys-en-kanto-sin-zanamas-shiny-hunting-in-kanto-no-leppa/). The broader Route 3 approach remains advisory, because community catalogs also list Mt. Moon as a Route 3 neighbor and the current Guide uses a dedicated approach handoff; do not certify a direct portal. The National Park–Pokéathlon Dome connection is independently listed and retained. Cerulean Cave's entrance is located at the city edge with a Route 24 river approach; do not assume the area transition must be out of Cerulean City without current gameplay evidence.

Census: 398 canonical areas, 849 listed rows, 827 canonical directional links, 11 exact contextual area links, six named original interiors and five unresolved landmark rows. 22 reverse-not-listed directional rows remain, many deliberately one-way. Context counts are not certified walks.
