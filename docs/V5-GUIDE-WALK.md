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

### Tohjo Falls eastern exit (release-dependent reference)

The existing story action requires crossing the two waterfalls and reaching the
eastern Route 27 side. The Guide can request that exit without hard-coding
unmeasured tiles. The pinned Johto release must show exactly two distinct
linked cave mouths on the same cave and Route 27 sections, and both reciprocal
landing coordinates must confirm the same east/west order. A missing or
ambiguous section, reversed landing, stale response, conditional door or
incomplete terrain suppresses the destination pin; ordinary map browsing still
works. The selected east mouth is a map reference only. No water traversal,
current field access, current player location or completed objective is inferred.

The offline audit's `guideActions` section now measures the actual Guide
map-only action bindings, including cross-area scene references. It separates
exact descriptors, room references, release-dependent exit lookups and actions
without a descriptor. These counts are not native geometry or verified walks.
The Nuvema starter uses the existing bedroom hint; the gift-box interaction
tile and player start still lack a reviewed walk.

### Johto first-story League and final rival

The five consecutive Johto League opponents and the Victory Road rival now
request the corresponding original reference rooms. The public
[HeartGold/SoulSilver map-header identifiers](https://github.com/pret/pokeheartgold/blob/master/include/constants/maps.h)
identify rooms 301–305 for Will through Lance, and Victory Road third floor
179. The [Johto Victory Road reference](https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Johto))
and [Johto walkthrough](https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-johto.html)
document the final rival battle near the League exit; the existing
[Indigo Plateau reference](https://pokemmo.shoutwiki.com/wiki/Indigo_Plateau_(Johto))
supplies the five opponent identities. No artwork, original game code or
coordinate records are included in this change.

The current native Johto directory must independently identify all five
opponent rooms or all three cave floors in one appropriate group, with exact
IDs and either named or generic section labels. The League lobby and Hall of
Fame may be grouped separately. A mismatched, duplicated or missing room identity
suppresses the special reference. The same check permits clearer floor labels
in the Map viewer. These are room cues only: no NPC coordinate, complete
cave route, current access or victory is inferred. The existing consecutive
League attempt and reset behavior are unchanged.

The audit's `mandatoryTargets` rows separately list each source-required or
proposed-mandatory item/battle target, excluding Guide-specific actions. They
use the same map selection as the Guide, including the individual opponent
event for the League. Grouped battles and fossil choices remain grouped
completion rules; each candidate map binding does not mean a completed step
or verified walk.

### Original joint trainer preview cards

In the 35 reviewed joint encounter rooms, the two original appearances may each open the same existing canonical combined trainer card. The exact room descriptor, complete original terrain reference, directory scope, both native identities and existing source-linked Map interaction records must agree. A missing or conflicting partner suppresses the card action. Missing artwork permits a single text button. The original staging coordinates are not walking targets, and neither appearance creates a new battle or marks progress. The card retains its source-listed roster, existing gifts and unverified-current-placement disclosure.

### Separate visits and consecutive battle context

The late Route 22 rival reference offers the existing early/late battle card
with the late visit identified as required after eight badges. The optional
early battle retains its own objective and starter variants. The three later
Winstrate Guide objectives offer Victor's existing four-battle sequence card,
not three invented map positions. The indoor reward is separate. Both context
actions require the exact original actor, directory and canonical link,
and are independent of art availability. No approach, current activation,
new roster, completion, or healing break is inferred.

### Room-only battle cards

The Icefall Cave and Mt. Ember story scenes, Stark Mountain commanders, and
later Riches villa encounters can open the exact source-listed battle card
from their reviewed Guide room. Individual trainer steps show only their
own canonical record; an explicit room reference lists the distinct
records without implying battle order or a combined fight. The original
map room must match, and the current catalogue is validated again on card
opening. No actor link or route is created. Unknown species remain unknown;
Stark starts with the existing historical post-story stage when the
initial roster is empty. The Riches villa must match its existing exact
door, Draco and relic-buyer room evidence, but neither unrelated actor is
associated with the later battles. Current availability is unverified.

The same card helper also covers the 25 reviewed MMO trainer rooms (45
canonical trainers). It retains all existing source, floor, roster and
reward details, including the listed rematch flags, while rejecting stale
or competing actor links. Eterna Jupiter uses the explicitly reviewed
T.G. Eterna Building entrance reference; the canonical trainer remains
in Eterna City, and the upstairs battle position is still unknown.
Unova retains grouped original actor appearances independently of the
selected trainer card. Neither the card button nor the group appearance
creates an interaction tile, walking route, or completion event.

The same room-only battle control now covers all 27 reviewed native
floor groups (74 canonical trainer records across Kanto, Johto, Hoenn
and Sinnoh). The existing floor group validator checks source trainers,
generic actor roles and independently reviewed item anchors where original
and source floor names differ. A selected trainer opens only that
record; the explicit room selection shows each source-listed reference
separately. Canonical rematch values and unknowns are preserved. The
button comes before the independent original appearance examples so
it remains accessible on a narrow screen. No individual actor mapping,
new roster, verified movement path, battle trigger or progress is added.

The remaining nine reviewed Unova Plasma rooms and the Mt. Moon and
Slowpoke Well anonymous Rocket rooms now expose 32 distinct canonical
trainer references using the same room-only card control. The existing
canonical objective and appearance-role validators check floor, role,
source and additional sources before the control is available. Only a
reviewed original group in the current displayed room enables the button;
generic actor appearance examples remain independent of each trainer.
Selecting an individual Guide objective shows its own record; explicitly
selecting the room lists the independent battle references. This does not
assert a current encounter, new roster, position, walking path or progress.

Bell Tower rooftop uses a separate compact Ho-Oh battle reference, available
only when the exact canonical rooftop boss and independent original Kimono
Girl appearance resolve in the current Guide room. The shared map trainer
card renders both source-listed boss phases, preserving their distinct
rosters, abilities and moves. Neither appearance is certified as an
activation tile, walking destination, or automatic progress.

The compact item step uses one shared display-only formatter for canonical
floor, location, note, quantities above one, and source-listed field access
(including mutually alternative field routes). Explicitly uncertain
requirements stay uncertain. An unresolved access step retains its existing
read-only context in Run tools, not a Mark done action. The guide does not
grant item credit, unlock access, fabricate tiles or count quantities as
multiple objectives from this display text.

### Reviewed Unova gate handoffs

The exact Accumula Town / Route 2 and Route 3 / Nacrene City gate chains share one original-map reciprocal-door validator. Either direction can carry a tab-scoped arrival reference. The catalog can derive a corridor between the two gate door approaches, and an arrival-to-item approach only for the reviewed field-free pickup records on the matching outdoor section, if the existing mesh and unambiguous approach tiles support it. The Running Shoes room can show the exact gate landmark after the explicit Guide handoff, not Mom’s location. Missing mesh, changed geometry or reciprocal identity, or competing progress leaves the existing reference cue or text. No inferred spawn, access, PokeMMO collision verification, or completion.

### Unova pickup-to-gate departure reference

A normal reviewed two-way gate handoff can now show a reference segment from the current run’s uniquely last manually confirmed field-free native pickup. The canonical area reference API lists only the exact checked reciprocal gate pairs; the Guide sends the exact prior pickup key only when that pickup remains a completed step in the current visit. The map checks the canonical pickup descriptor, same original source view and complete gate chain, one supported mesh segment and clear covered cells. A missing mesh, changed gate, conditional or relocated pickup, later observation, another floor, or ambiguous evidence leaves the normal exit landmark rather than a guessed walking line. This is a reference from an observed objective, not a player position, automatic progression, or verified PokeMMO collision path.

### Wellspring Cave direct handoff reference

Route 3 ↔ Wellspring Cave is an explicitly canonical ordinary reciprocal handoff. The original catalog must independently prove one reciprocal unit-size native warp in the correct unique Route 3 outdoor and Wellspring entrance-floor views, with exact reciprocal keys and arrival coordinates and covered tiles; a diagnostic neighbor or missing native size flag never becomes a walk. The Guide and reference API must agree on both unconditional canonical edges. When the source mesh supports a clear segment from the current visit's latest exact manual field-free pickup, show that reference to the door; at the destination a same-floor item approach can be shown only where the approved mesh supports it. On the rescue step, mark the proved cave entrance only, never Cheren's position, trigger or actual spawn. Missing proof, stale/cross-floor/blocked/conditional geometry or prior evidence leaves text and ordinary reference navigation without a guessed line. All test terrain and doorway keys/coordinates are synthetic; actual PokeMMO movement remains unverified.

The private publisher source module list includes the shared registry used by the native catalog builder. The isolated publisher regression builds a synthetic catalog with the same copied module set. This is a staged source fix, not a publisher redeployment.

### Nacrene City / outer Pinwheel Forest

The canonical reciprocal field-free handoff may use only an exact original
unit warp or one explicit same-elevation, orthogonally adjacent original
mesh seam between the unique outdoor matrix 0 sections (16 and 154).
Both seam endpoints must have exact source cell ownership, model support
and rendered coverage, with no competing raw warp, duplicate seam or
occupied endpoint. The separate Guide-only boundary descriptor is never a
normal Map marker or a verified walking exit. A unique supported source
pickup-to-boundary or boundary-to-pickup mesh segment may supplement the
handoff after an explicit run-scoped Guide action. Missing proof leaves
the ordinary written instructions; a boundary never locates the interior
forest (155) Plasma encounters, establishes access or marks progress.
Synthetic tests exercise the plumbing; actual PokeMMO geometry is not
certified and no private map assets are required to run the tests.

### Nacrene Museum / Basic Badge first visit

The existing Lenora objective now includes the historically reported library
bookshelf order and trainer/puzzle prerequisites, not separate completion keys.
Source: [community five-region walkthrough](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/)
and [Unova walkthrough](https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/).
The original Museum doorway (16:11 ↔ 17:0, exterior unit / interior three-tile
footprint) is already reviewed independently. If the preceding exact manual
Guide target was N and the current canonical target is Lenora, show this
doorway instead of starting the map automatically inside the basement.
Museum north-to-library is a reference only if the current catalog supplies
a unique reciprocal unit door pair and the reviewed fossil restorer and
Gym guide identities match the rooms. The exact original library-to-basement
stair keys are 18:1 ↔ 19:0; mark only a matching current reciprocal pair,
with the instruction that the stairs must first be uncovered by the puzzle.
No inferred access, walking route through the library, or battle completion.
A basement-only reference line can be shown from that staircase to the
existing Lenora marker only if the approved original graph supports a clear
contiguous segment. Current PokeMMO walking tiles, puzzle activation, and
exact actual middle door geometry are not independently verified.

## Source-listed first-visit Unova Gym puzzles

The active Guide and Wiki Puzzle checkpoints share the historical instructions
in `reference/challenge-reference.json` (browser mirror checked for equality).
Striaton uses the existing badge-confirmation visit; Castelia, Nimbasa,
Driftveil, Mistralton, Icirrus and Opelucid use their existing story objectives.
The historical published floor-switch, coaster, lift, cannon, ice-slide and
dragon-head directions are manual reading references. Diagonal compass
directions describe landmark areas, not diagonal movement. They do not add
progress keys or infer current layout, switch state, NPC position, access or a
walkable path. First-visit instructions are separate from later rematches or
badge bypasses. Preserve the previously reviewed Nacrene hallway and book order.

Historical sources: [complete community walkthrough](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/),
[Unova storyline guide](https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/),
[2022 credited mirror](https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html).
The mirror credits the original author, so is not independent corroboration.
No current in-game replay or actual puzzle tiles were verified.

## Source-listed Unova dungeon traversal and seasonal alternatives

Seven existing challenge-reference story records now share
`storyRouteDirections` with the manual Wiki. The tower's 3F jump route and 5F
ring passage are separated from the optional 3F Shiny Stone detour (collection
reference). Relic Castle's B1F to B5F historical quicksand sequence is scoped to
the story return after Dragonspiral, not the fossil choice or postgame maze.
Twist Mountain's historical winter shortcut and longer non-winter corridor
directions are alternatives: the same text remains available in the actual
Guide handoff to Icirrus after Surf is marked. The player must choose their
in-game season; the app does not assume it or mark access. No new observation,
objective, geometry, walking path, or independently verified tile solution.

Source: [PokeMMO single-team historical walkthrough](https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945).
The older [Unova community guide](https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480302)
corroborates floor ordering and identifies collection branches; optional Shiny
Stone jump order from the [complete historical walkthrough](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/).
The credited SEVII mirror is not independent evidence. Original route facts
and exact map references are retained; all new direction text is advisory.

### Johto Ice Path and Kanto story dungeons

Ten existing canonical story reference rows now carry shared historical
manual directions: the two Ice Path slide patterns, Waterfall-to-ladder,
westernmost boulder shortcut, lower ice and final Kimono Girl exit;
Rocket Game Corner approach to Lift Key, return spinner/lift route to
Giovanni and exit; and the Pokémon Mansion B1F statue order and return.
The historical [single-team route](https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945)
reports the story shortcut, whereas the [full-collection guide](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/)
uses the four-boulder configuration and multiple pickup detours.
The latter remains distinct; the shortcut is not evidence all pickups
are accessible. The Lift Key floor disagreement remains unresolved.
Mansion switch resets and the Rocket elevator exit remain visible in
the existing Guide handoff after the player explicitly marks the relevant
item. Goldenrod switches already have blue, green, red, purple recorded.
No new completion keys, requirements, native map locations, collision
paths, or game-state certainty is introduced.

### Johto first-visit Gym reference

All eight existing Johto gym victory records now carry source-listed first-visit
directions. Source: [historical PokeMMO full walkthrough](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/page/8/),
cross-checked for the story ordering against the [historical single-team route](https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/).
Bugsy's platform switches, Whitney's raised walkway, Morty's dark walkway,
Chuck's waterfall valve, Pryce's three ice rooms and Clair's three rotating
platforms are advisory; Violet and Olivine have simple historical approaches
rather than invented puzzles. Earlier source facts remain separate: Mystery
Egg after Falkner; Whitney's badge dialogue; Fly after Chuck; Jasmine's
medicine delivery; Dragon's Den trial after Clair. Do not infer a badge or gift
from the battle's route instructions.

Goldenrod City now names Whitney's raised-walkway gym; the distinct
Goldenrod Tunnel reference reads four existing canonical story notes
(Basement Key, rival, colored switch doors and Card Key). No duplicate
switch data, rematch solution or cross-phase gate is created. No inferred
current tile or collision path; source counts and slide sequences describe
the historical starting position and depend on the actual visible layout.

### Hoenn first-visit Gym reference

The eight canonical gym battles share historical navigation directions with
the Wiki. Source: [PokeMMO historical walkthrough](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/),
cross-checked for the storyline order using the existing single-team route.
The Petalburg room mechanism is corroborated by the
[PokeMMO location reference](https://www.pikammo.fr/Pokemmo/en/locations/petalburg-gym);
the exact doors and Fortree barrier rotations remain unverified. Dewford
has a dark direct route, Mauville an electrical switch, Lavaridge holes,
Mossdeep colored switches and portals, and Sootopolis three ice walks.
The optional Sootopolis lower trainer-floor detour requires replaying the
first two floors and is not a mandatory badge step. Roxanne's direct
approach has no invented puzzle. The five Hoenn badge bypasses are separate
official return-visit rules, never evidence of first-visit access.
All original story goals, visits, rewards and source IDs remain intact; no
new tile geometry, automatic progress, badge or gate inference.

### Sinnoh first-visit Gym reference

All eight existing gym victory records share source-listed historical
directions with the Wiki. [Historical PokeMMO walkthrough](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/)
and its [credited mirror](https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html)
describe Roark's mine prerequisite, Gardenia's three-trainer order,
Fantina's matching clue doors, Maylene's punching bags, Wake's water
switches, Byron's lifts, Candice's ice slides, and Volkner's three
gear rooms. The Gardenia clock alignment and current tiles are unverified.
The separate city reference section retains previous Eterna, Veilstone,
Canalave and Sunyshore facts and source links outside the gym checklist.
Keep the Cut reward, Galactic rescue/keys, Iron Island Strength, Library
and lighthouse/Waterfall objectives independent. No inferred current
puzzle state, exact collision route or automatic completion; no badge
bypass rule added for Sinnoh.

### Kanto first-visit Gym reference

All eight canonical Kanto gym battles now share source-listed directions
with the Wiki. [Historical PokeMMO walkthrough](https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/)
and its [credited Kanto mirror](https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-kanto.html)
document Brock's and Misty's direct approaches, Surge's adjacent-bin rule,
Erika's trees, Koga's invisible-wall sequence, Sabrina's portal choices,
Blaine's quiz or trainer rooms, and Giovanni's spinner sequence.
Exact current quiz prompts/reset states and geometry are not verified.
Three official Kanto badge bypasses remain separate from first visits.
No new Giovanni rematch link. Preserve alternative story order and separate
reward/visit keys. The reference census now includes eight gym destinations
per region: 39 shared first-visit records plus the separately sourced
Nacrene bookshelf checklist. This is historical reference coverage, not
40 independently verified walking paths.
