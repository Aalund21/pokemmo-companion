# Detailed game-map atlas and event overlays

Requirement clarification: retain full-resolution, visually faithful route, town, cave, building and floor maps wherever the user has lawful access to those images. A simplified connection diagram is supplementary only; it must never substitute for a detailed map when guiding a user to an exact spawn, item or NPC.

## Architecture
- Map records: stable region, location and floor identifiers; revision, pixel dimensions, source URL, attribution, artwork rights status, acquisition date. Store private/user-imported images locally (IndexedDB or other local storage), not in the public repository. No remote transfer of images without consent; link to source if no permitted local image is available.
- Render base images at original aspect ratio, with zoom, pan and fullscreen; pixel-aligned overlays use normalized image coordinates plus a map revision and floor. A marker without a verified position remains location-only; never fabricate a position.
- Distinct, togglable layers: navigation paths, exits, HM gates, items/hidden items, NPCs, trainers, berries, encounters, swarms, Alpha spawn points and temporary event objectives. Preserve all original base-map detail and allow original image view without annotations.
- Routes: verified waypoints and required HMs, conditional by progress, with alternate entrances and floor transitions. Do not present an inferred route as verified. Link shared map IDs to walkthrough, training, rematch, farming and event modules.
- Alpha and swarm event records: species ID, event type, region/location/floor, optional marker and path references, required HMs, reported moves and ability, source and source-event ID, publication/observation timestamp (if provided), estimated despawn timestamp, confidence, independent confirmations, disagreement and expiration status.
- Parse Discord timestamp tokens as Unix seconds; preserve timestamps separately from their relative display. Keep predicted next spawn window distinct from an observed spawn. Expired entries are historical, never live. Static location guides may be reused for future events only when the location/marker has been confirmed; do not confuse historical spawn points with guaranteed current positions.
- Merge duplicate reports by event identity and compatible time window, not by species alone. Retain provenance; flag conflicting reports and provide user confirmation/manual correction. Display notifications as reported, corroborated, expired or disputed, without claiming official real-time verification.
- Allow manually imported event text and private reference images; structured provider integration is separate and opt-in. No automated game input, packet inspection or client modification.
- Map access priority: detailed images with confirmed reuse permission; user-imported private references where permitted; source links as fallback. No public redistribution of game artwork or community annotation images without appropriate rights. Existing sprite exports do not establish map image coverage.
- Alphapedia announces a user-configured Discord webhook in its PokeMMO forum post (search-indexed; direct fetch blocked): https://forums.pokemmo.com/index.php?%2Ftopic%2F197731-alphapedia-real-time-alphaswarm-pok%C3%A9mon-notifications-and-history-for-pc-mobile%2F=&comment=2248365&do=findComment . Confirm supported access, reuse terms, payload fields, attribution and accuracy before any integration. Keep webhook credentials private. A webhook is a possible delivery method, not an official or independently verified spawn detector.
- No game images, private reports, or credentials are bundled in this requirement document. No live service or deployment authorized.

## Acceptance criteria
1. Detailed image remains legible when zoomed and unobscured when layers are disabled.
2. Different floors/versions cannot accidentally share incompatible marker coordinates.
3. A historical Alpha report displays its recorded location and approximate expiration but does not trigger a current-spawn alert.
4. Missing coordinates, uncertain reports, and unavailable maps have explicit fallback states.
5. Route instructions surface HM requirements and player progression without claiming automatic game navigation.
6. Map import and annotations work locally on iPhone/iPad and desktop; verify storage quotas and offline behavior before release.
7. Source links and attribution are visible per map/report; public build contains only approved resources.

Status: requirements only; no map viewer, image import or webhook receiver implemented by this commit.
