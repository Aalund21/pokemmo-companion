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
