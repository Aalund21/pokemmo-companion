# Anville Town — offline map survey handoff

PR #166. The built-in exterior schematic has 16 surface outlines, 5 rail traces and 10 feature bounds. These are source-image coordinates, not game tiles. No actual movement records have yet been obtained for Anville.

## Review workflow
Use existing owner-authorized recordings first. If unavailable, capture a manual walk from the train arrival, with the station landmark and single-tile movement visible. Establish a named local origin and elevation plane. Start at a known coordinate; record only successful cardinal moves. Never concatenate over an edit, camera transition, stair or uncertain tile count. Do not infer a reverse edge or assume two adjacent observed vertices connect.

`V5BuiltInAreaMaps.anvilleSurvey(areaId, records)` assembles directed evidence edges, and `anvilleSurveyPath(areaId, records, start, end)` previews only those edges. This is a maintainer API, not a player-facing navigation feature or an import requirement.

Synthetic example only (not a real location or route):

```js
const M = require('./v5-preview/v5-built-in-area-maps.js');
const areaId = 'unova:anville-town';
const records = [{
  id: 'synthetic-01', areaId, floor: 'Exterior',
  origin: 'synthetic-origin', plane: 'synthetic-plane',
  source: 'synthetic-example', confirmed: true,
  start: {col: 0, row: 0}, steps: 'EENW'
}];
console.log(M.anvilleSurveyPath(areaId, records,
  {col:0,row:0},{col:1,row:-1}));
```

Store real movement facts only after independent human review; never commit private footage, logs or personal identifiers. The origin and plane must be identical within a survey. Treat other elevations and indoor rooms separately. A valid record is structurally checked, not independently authenticated by software.

## Release gate
- Confirm all exterior extents and local tile scales; register planes and their transitions.
- Record both directions for the train and each house doorway independently.
- Record obstacles, conditional access, item interaction tiles and NPC locations, distinguishing unavailable/collected states.
- Review unknown gaps, map boundaries and route restrictions; compare against real gameplay.
- Integrate reviewed geometry with the existing atlas and verify actual routes on mobile and desktop; do not label the current preview as complete.

No synthetic records are bundled as gameplay facts. No game integration, live monitoring, source artwork publication or deployment.

## Multi-section transition review
`anvilleSurveyNetwork(areaId, sections, transitions)` and `anvilleNetworkPath(areaId, sections, transitions, start, end)` extend the single-plane review without treating identical coordinates in separate rooms as adjacent.

Each section has an exact ID, areaId, floor, origin, plane and its reviewed movement records. Each transition has a distinct ID, areaId, confirmed flag, source, kind (door, stairs, elevation, other), access status and two independently observed endpoints. Endpoints include section, floor, origin, plane, col and row. Movement records and transition IDs must be unique. Record reverse travel separately. Conditional and unknown transitions stay in evidence but are excluded from preview paths. Conflicting transition observations fail closed. A historical observed-only transition is not a guarantee of current availability.

No external train destination is included in this same-area network. Nimbasa train access will require a separately reviewed cross-area connection. No real room survey or transition records have been supplied. These APIs are offline maintainer previews, not integrated player routing.

## Current map omissions (source review 2026-12-05)
- [Official Xmas 2025 update](https://forums.pokemmo.com/index.php?/topic/194932-changelog-xmas-2025/) establishes a permanent raid in Anville, with Mt. Silver unlock and a four-player group without matchmaking. [Community Pokédex guide](https://forums.pokemmo.com/index.php?/topic/185042-perfect-your-pok%C3%A9dex-everything-you-can-register/) identifies Meloetta. Capture the approach and access dialogue; no need to attempt the raid.
- [September 2026 community raid guide](https://tomato-lettuce-37en.squarespace.com/guides/meloetta-raid-den-strat) reports a Fly destination added with Xmas 2025. Confirm in game; do not assume unlock or arrival tile.
- [2022 community walkthrough](https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html) describes train travel both ways, the southeast house gift and the hidden item to its north. It is historical directional evidence only, not a tile survey.
These are shown in the Anville area map as unplaced references with source links. No positions or navigation edges are added. The existing source panel cannot establish their geometry.

## Map review and historical walkthrough (Dec 5)
The official Xmas 2025 changelog explicitly lists the Anville Fly point. Its existence is official, while unlock conditions and landing tile remain unverified. The area map now shows four historical item reference stops (train arrival, southeast house gift, northern hidden item, return train), based on public PokeMMO community references. These are not live navigation, recorded movements or proof of current access. Eleven distinct gameplay verification targets are visible in the area map, with eight linked to approximate inspection sections and three (Fly, den, traders) intentionally unplaced. All remain unverified. Section selection does not complete a verification target. Previously supplied private visual evidence was searched, but the relevant material found contains only approximate image-space geometry and no confirmed movement calibration. No private file content has been published.

## Owner gameplay recording — Dec 5
Reviewed 233-second recording. Outbound/return train travel (0–15s, 214–230s); station/bridge stairs (20–26s, 198–202s); bridge and turntable (25–69s); northern grass/paths (69–106s); raid den approach and dormant message (89–102s); southern fence and house approaches (109–125s); southwestern house in/out (125–140s); southeastern Depot Agent house in/out (145–173s, Rare Candy acquisition visible at 165s); northern house in/out (176–194s). All three house interiors now have original approximate selectable diagrams. Twelve directional section links retained with distinct timestamps, including both directions of three doors, train, stairs and bridge/town connection. Nine verification targets have observed evidence; none yet have exact tile calibration. Hidden Ultra Ball pickup not established; Fly and weekend trader exchanges not observed. No additional recording required merely to review these already captured sections. Use the existing video to calibrate movement and endpoints before requesting missing evidence. No raw frames, private identifiers or source video committed.

## Southeast house ground-plane registration — Dec 5
Reviewed the existing 233-second video at 15 fps around 146–148s and 169–171s. Four manually measured character foot positions in resized 1000×456 frames; fitted projective mapping from four approximate visible floor corners into the 147.6s reference view. Three doorway mat top-edge points serve as a separate visual check (max discrepancy approximately 1.8 resized pixels for the moving-camera views). This is a local visual check, not an accuracy bound or independent gameplay tile calibration. Automated feature matching was rejected: repetitive plank texture led to large held-out errors (~51–54 pixels median on entry/return views).
Reference-frame centerline samples: approach 146.667s (500,313.4) → 147.600s (500,235); return 169.733s (500,235) → 170.733s (500,334.6). Preserve separate directions and eight approximate furniture outlines. Tile pitch, number of steps, exact portal and interaction tiles remain unknown. This overlay is not a route grid; do not feed source pixels to tile navigation. Raw video and frame pixels not committed. Use the remaining recording for independent tile-spacing evidence before publishing a playable section.

## Conditional tile pitch check
Reopened southeast-house frames at 147.600s and 170.200s and measured two floor trapezoids and three foot positions. Normalized NPC horizontal displacement 0.102426; vertical player-to-NPC separation 0.171463. These are relative to visible floor width/depth, not established tile pitches. Holding the corner fits fixed and varying each foot coordinate by ±3 resized pixels yields horizontal fraction 0.083145–0.121778 and vertical fraction 0.142054–0.200882. Under the unproven assumptions of exactly one tile per separation and integer full floor extent, candidate dimensions are 9–12 columns and 5–7 rows (12 combinations). Mat endpoint check between frames differs by up to 0.002730 normalized units; NPC cross-axis drift 0.038710 is a warning against treating the horizontal displacement as an authenticated cardinal tile step. Sensitivity does not include pose or corner uncertainty. No grid origin, candidate selection, collision or routes generated. Diagnostic visible in southeast interior, with unit tests. Next independent evidence needed: stopped character positions after counted steps along both axes; existing recording may contain usable additional segments. No raw footage committed.

## Northern house fixed-camera exit — Dec 5
Reopened the owner recording and sampled 190.8, 191.0, 191.2 and 191.4s at 1000×460. Template matching three separate static patches (kitchen/wall, beds/floor, and floor alongside mat) within ±6 integer pixels returned zero shift for all four frames, correlation 1.000 rounded. Approximate visually read character foot centers (500,237), (500,258), (500,280), (500,299) show a 62-pixel southbound displacement toward/onto the mat with no camera-scroll correction. These are samples of continuous movement rather than counted or stationary whole-tile stops. Added an original source-coordinate schematic of the visible floor, eight furniture bounds and doorway mat, plus selectable motion overlay. This is a visual reconstruction; no collision, tile pitch, exact doorway trigger or routing is certified. The preceding NPC-relative horizontal estimate remains conditional. No source footage or raw frames committed.

## Lower station paving registration — Dec 5
Reopened owner footage at 18s and 22s (1000×460 resized frames). Measured four corners of a visible 2×2 paving-slab patch in each frame, with five additional held-out seam intersections per frame. An eight-coefficient planar projective fit gives max held-out residual 0.044679 slab units at 18s and 0.020690 at 22s. This is a local fit to manually selected seams, not a bound on world-coordinate accuracy. Stair and sign landmarks support the proposed patch correspondence; no movement tile equivalence or world origin established. Approximate normalized foot positions (1.6007,1.2456) and (0.5467,0.6065) imply a relative delta (-1.0540,-0.6391) in slab units if correspondence is correct. The samples do not imply a direct movement path. Added rectified patch and separate player position markers to the station zone; no game-grid cells, collision or stair/train trigger endpoints generated. Existing recording also shows both bridge stair directions, station sign, benches and attendant; preserve those separate elevation and access contexts. No raw video or artwork committed.

## Short owner calibration supplement
The existing 233-second walkthrough remains the basis for the exterior layout, room observations and transition windows. Do not repeat the entire map as individual steps. Record a short separate stopped-step sample inside the southeastern house and on the lower station platform: stand still, move exactly one tile at a time, pause roughly one second after each movement, and return to the starting tile. A minimum usable sequence in open space is east twice, west twice, south twice, north twice (three steps each if space permits). The order can vary; ensure at least two confirmed moves per direction and a closed loop. Avoid NPCs, stairs, obstacles and other planes during each sequence. Separately record both doorway directions with pauses at the approach and arrival, where possible; doorway transitions are not calibration steps.
The new `anvilleCalibrateStops` helper fits horizontal and vertical scale from independently counted stopped movements after frame registration. It rejects invalid timestamps, unknown planes, insufficient directional observations, unclosed step sequences and excessive residuals (0.15 local tile review threshold). A passing fit is a scale candidate, not certification of world coordinates, full map coverage, collision or navigation. Synthetic tests only until the new video is supplied.

## Recorded section overview
The area map now includes an interactive seven-section diagram, including the external Nimbasa Gear Station reference, six selectable Anville sections, and twelve individually recorded directional connections. Selecting a section opens its existing schematic and shows the historical approach sequence from Gear Station. These are observed section sequences, not live navigation, current access certification or tile paths. Unverified destinations (Fly, raid den, traders) remain outside this graph. No new recording or synthetic route has been substituted for the actual observed connections.

## Shadow as a local tile-scale reference — second owner recording, Dec 5
The owner suggested using the horizontal diameter of the player shadow as a tile-width estimate. Reviewed the original 2622 × 1206 recording: at 4s and 6s indoors, the shadow is approximately 88 px wide. Its center shifts about 74 px left on screen while nearby stationary floor landmarks shift about 17–19 px right, giving approximately 91–93 px of relative horizontal displacement. The preceding 0–4s interval has about 95 px of registered floor displacement near the character's row. These apparent single-step intervals give a shadow-to-step ratio near 93–96%, not exact equality. No vertical scale, global alignment or collision geometry established by this measurement. Use shadow width only as a local scale candidate; independently count steps, register background features at the same elevation and check vertical scale and camera perspective. No raw frames or private recording committed.
