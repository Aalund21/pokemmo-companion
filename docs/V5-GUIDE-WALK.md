# Walking routes in the Adventure Guide

The Guide uses calibrated maps from the current profile’s Map atlas. The private viewer supplies reference artwork, room hints and exit pins. Its native collision data is evaluated separately by the offline audit. Opening an area or choosing a route segment never records a story action.

## How a route is chosen

1. The Guide selects the first unfinished step. There must be exactly one target key, or an explicit non-advisory Guide handoff. A multi-target step needs a resolved individual target. The existing ordered Dreamyard steps are already separate.
2. The planner restricts the search to the current character, region and area. It checks route identity, source eligibility and grid revision. An authorized handoff can also use the destination area. A trusted local map can consist of several floors.
3. The starting tile comes from a current manual Atlas position recorded during this run and visit, at least as recently as the last observation. Otherwise, the Guide can start at the last unambiguous completed standing checkpoint in this area. An actor’s position or a map’s default start cannot substitute for player position. This is a plan from recorded evidence. It never reads the game.
4. Atlas checkpoints retain their identity, choice, access and movement checks. An NPC or trainer is occupied. The planner compares reachable cardinal neighbors and reports a facing direction. It excludes known poses even when optional trainer sight avoidance is off. A recorded moving target receives a hint only. Unknown terrain, unresolved field requirements and blocked objectives cannot produce a walk.
5. The existing tile pathfinder handles terrain, one-way movement, regional abilities, trainer risk and timed obstacles. The Guide supplies an extra edge check so entering a portal cannot be used as an ordinary shortcut. Crossings require current portal labels, kinds and revisions on both sides. No reverse edge is generated. A conditional review reserves the departure even when locked. A source with conflicting active destinations is ignored.
6. The view draws one segment at a time and identifies each change of floor. The map picker follows visit order, including repeated visits. It never draws a straight line across rooms. It reuses the Atlas image lifecycle and recalculates on a timed clearance’s expiry.

## Using reviewed evidence

Ordinary linked Atlas item and trainer checkpoints and recorded state-independent passages work without a supplemental file. Mark the player’s tile in Map atlas for an opening step. In the active Guide, open **Run tools → Reviewed walking routes** to load an optional local JSON review for story actions, explicitly reviewed interactions and conditional passage pairs. It applies to the selected profile, run and area, lasts until reload or replacement, and can be cleared. The review references existing calibrated grids. It cannot import artwork, grant HM access or create a save.

This example shows the format using fictional map IDs and coordinates. It supplies no game evidence.

```json
{
  "version": 1,
  "areaId": "unova:nuvema-town",
  "stops": [
    {
      "key": "[\"unova:nuvema-town\",\"guide-action\",\"nuvema-starter\"]",
      "point": {"mapId":"fixture-up","revision":"r2","col":3,"row":1},
      "mode":"stand",
      "reviewed":true,
      "source":"Synthetic example",
      "requires":[],
      "after":[]
    }
  ],
  "passages": [
    {
      "type":"Stairs down",
      "from":{"mapId":"fixture-up","revision":"r2","col":4,"row":1,"kind":"Stairs","label":"Test upper"},
      "to":{"mapId":"fixture-down","revision":"r1","col":0,"row":1,"kind":"Stairs","label":"Test lower"},
      "requires":[],
      "after":["nuvema-starter","nuvema-bianca","nuvema-cheren"],
      "visit":"initial",
      "reviewed":true,
      "source":"Synthetic example"
    }
  ]
}
```

- Coordinates are zero-based Atlas tiles. Use the exact grid revision and corresponding portal references. Each footprint tile needs its own reviewed departure and arrival. A large clickable roof or a three-tile interaction box does not establish three landings.
- Use `stand` for a reviewed player tile and `interact` for an occupied object. Existing item or trainer keys must still meet canonical requirements. A duplicate binding is ambiguous. The Atlas marker and a supplemental stop must not compete for the same key.
- `requires` names field abilities. The Guide uses the character’s confirmed regional access. `after` lists exact story reference IDs in required chronological order. `until` optionally closes a passage on observing another story event. `visit` optionally limits the record to a single Guide visit ID. Empty arrays are explicit review assertions. Unknown event IDs, stale scopes, duplicate observations or an out-of-order sequence cannot unlock the path.
- Passage types are `Door`, `Stairs up`, `Stairs down`, `Ladder up`, `Ladder down` and `Exit`. Stairs and ladders require distinct physical floors. An Exit needs `destination` equal to the exact destination route ID and a nonempty `after`. Existing player-confirmed area links are checked against the current route reference. Cross-area suggestions require an active direct Guide handoff. In the inspected build, only Unova provides these handoffs. The other four regions can use the same within-area engine and conditional passages.
- The only legacy handoff with a player-confirmed exit and an unspecified field list is Nuvema north to Route 1. It additionally requires `nativeExit` equal to `verified:nuvema-north`, a reviewed departure and landing, and the ordered starter, Bianca, Cheren and Pokédex observations. The native pin alone supplies no arrival tile.

## Audit and tests

Run from the repository root with Node.js. The optional private four-region HTML input also uses Python 3 and the repository’s offline map splitter. Keep private inputs outside the repository.

```sh
node --test --test-name-pattern=Nuvema v5-preview/tests/beta-map-archive.test.cjs v5-preview/tests/guide-walk.test.cjs
node scripts/audit-v5-guide-walk.cjs --nuvema --unova /private/unova_v122.zip
node scripts/audit-v5-guide-walk.cjs
node scripts/audit-v5-guide-walk.cjs --unova /private/unova_v122.zip --four /private/four_region_v30.html
node tools/run-local-tests.cjs --feature guide-walk --quiet
node v5-preview/tests/guide-walk-browser.cjs /private/unova_v122.zip
node v5-preview/tests/playthrough-browser.cjs
```

The browser test also works without the optional archive. In that mode it uses synthetic fixtures only. The audit uses canonical route JSON and the Guide’s own story reference plan. Without a private pack, private coverage is null. Each regional row separately counts mandatory, proposed, undecided, optional and badge references. A row may contain more than one target. A direct map match means the current viewer can open the area. It says nothing about the objective’s precise floor or standing tile.

For an optional local regression, pass `--replays /private/samples.json`. This takes an array of metadata-only planner inputs with `target` (exact objective key), `owner`, `run`, `history`, `now`, `position`, `maps`, `links`, `access` and any `review` or `patrol`. The audit derives the story context again and requires a recorded start. See the Johto test for a complete synthetic example. Replays are evidence for the supplied state only. Keep real and synthetic runs separate. Without a reviewed replay, the objective is unverified. For a group the report requires a successful replay for every target, or exactly one for a choice.

The optional geometry probe picks the first two distinct available perimeter tiles of different addressable warp records in source order. It masks all positioned objects and warp footprints. Four-region probes require equal nonzero collision values. Unova probes use explicit measured model edges on single, uniquely registered native chunks. The search respects Atlas size limits. A failed probe can have a different valid approach. A passing probe does not verify activation, story permission, spawn state or the player’s arrival tile. The report exports counts and canonical IDs only.

## Built-in map reference corridors

The hosted map viewer is separate from the player's calibrated Atlas. Its map
pins do not feed the verified walking planner, and synthetic browser fixtures
do not count as actual gameplay coverage. The optional local review is not a
prerequisite for viewing a built-in reference corridor.

On v122, the Nuvema Town outdoor view shows a dashed corridor from the road
outside Juniper's laboratory to the reviewed north Route 1 exit after the
existing Guide handoff is active. This visual reference was checked against
the player's December 21 outdoor screenshot and the Nuvema opening directions
in the [community walkthrough](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/).
It is not a verified tile-by-tile path, a known starting position, or a
navigation observation. The line is deliberately distinct from calibrated
walking routes, only appears for the exact reviewed map revision and exit,
and never creates story evidence, permissions, or a completed objective.
The bedroom, stairs, lab interior and all other unmeasured paths remain
unverified. Browser drawing tests exercise the overlay, not game collision.

### Nuvema building reference approaches
The Guide now selects the outdoor map at the Bianca-house and Cheren-at-lab
steps and highlights the existing southwestern house or laboratory doorway.
The street reference lines follow the roads visible in Samuel's December 21
Nuvema screenshot and the journey order documented in the [PokeMMO community
walkthrough](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/).
The overlay uses the previously reviewed building footprints, requires one
addressable nonconditional doorway, and additionally requires zone 396 for
the lab. It does not infer the player's exact position, NPC approach,
stairs, or collision tiles. The separate Pokédex step still opens the lab
interior. A changed map revision, absent or ambiguous doorway, or different
floor suppresses the reference line. Reference lines are not verified walks.

### Home staircase and Mom reference
The Xtransceiver step starts upstairs following the Cheren battle. The
hosted v122 map catalog already identifies the reciprocal single-tile stair
pair 391:0 and 390:1 and the unique fixed, nonconditional downstairs NPC
390:actor:0. The Guide draws a room-to-stair reference approach, then a
separate line from the downstairs stair to an adjacent tile by the fixed
NPC, consistent with the player's screenshot and the walkthrough's Mom
interaction. The exact initial player tile, NPC identity in current gameplay,
and collision/landing state remain unverified. Ambiguous or changed stair
records suppress the line; missing actor evidence suppresses the downstairs
line. No floating destination name boxes in embedded Guide maps; regular
Map navigation retains its subtle zone labels. No marks or progress changed.
