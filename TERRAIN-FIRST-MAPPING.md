# Terrain-first mapping: replace per-tile footage reconstruction

## Scope
New authoring/compilation layer above existing V5TilePath and V5TownMapping. Preserve existing atlas, HM/story access, trainer risk, objectives, multi-stop and route alternatives. Never use the game client, memory, inputs, traffic, or private exports. Do not publish raw recordings or unapproved images.

## Workflow
1. Acquire permitted reference maps or owner-provided offline footage; establish map/floor extent and a shared ground coordinate frame, using a small number of landmarks and scale checks. Keep elevations separate.
2. Rectify/stitch representative views, then outline contiguous walkable ground, tall grass, water, structures, fences, trees, ledges, stairs and other terrain. Reuse proven tile patterns and terrain rules; do not map artwork silhouette as collision.
3. Compile entire shapes to candidate cells at once. Overlaps/uncertain edges remain unknown; static objects, passable decorations and special traversal are distinct. Keep the candidate layer outside production-reviewed atlas data.
4. Overlay observed standing/movement evidence, then review only conflicting cells, critical portals, collision borders, HM/story gates, special movement and unresolved coverage. Area-level review can confirm a whole terrain polygon; no need to record each ordinary movement individually.
5. Use existing V5TilePath to preview candidate routes; integrate existing NPC/collectible targets, required/optional trainers, healing, encounters, berry/rock loops, and story modes after the relevant geometry and access are reviewed. Store independent entity IDs with interaction tiles and conditions, not duplicate per-mode maps.
6. Future authoring UI: rectangle/polygon brush, flood fill, reusable patterns, overlay comparison, conflict queue, transition editor, terrain review/export, and zone-level quality gates. Keep unreviewed candidate export from being mistaken for approved production collision.

## Pilot
Anville existing 621-cell exterior extent, 9 appearance polygons and 43 observed standing candidates: 132 candidate cells (67 walk, 5 grass, 60 possible blocked), 485 unknown, 4 conflicts, zero reviewed cells. This is a proof of the compiler, not a finished map; old polygons cover only a small fraction of the area. Current compiler uses inset footprint samples and conservative overlap handling; thin obstacles and complex footprints need further review. Existing local movement data remains intact. No new footage analysis. Candidate path calls reuse the existing tile engine (HM/access, encounter avoidance); other integrations and UI are not yet implemented.

## Verification
6 focused test callbacks / 26 assertions passed in a lightweight JS harness, using actual existing tile path module and Anville coverage data. Native Node suite and browser integration not yet run. Branch chatgpt/v5-terrain-first-mapping based on PR #175, no merge/deployment.