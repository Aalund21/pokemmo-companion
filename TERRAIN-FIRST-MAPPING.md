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

## Bulk authoring and browser integration
The terrain compiler now checks segment intersections with the inset tile footprint to catch thin/diagonal obstacle polygons and concave notches. Explicit obstacle masks can overlay broad floor regions without treating every normal overlap as a conflict. Standing observations conflicting with a blocked candidate still become unresolved conflicts. Unclassified and conflicting cells are grouped by cardinal connectivity for region-level review. Existing Anville pilot now yields 132 candidates (66 walk, 5 grass, 61 possible blocked), 484 unknown, 5 conflicts; six connected unresolved regions, including two conflict regions. None is production-reviewed. The large unknown region includes blank and unclassified space, not 478 individually required walk checks.

Anville town/north-grass view now loads the compiler and includes a candidate terrain grid, start/destination selection, swap/clear, encounter avoidance, and manual candidate route preview. The rectangle brush permits drafting a whole region by selecting two opposite corners and choosing the terrain; up to 40 reversible local draft rectangles. Drafts never overwrite reviewed tiles or certify collision, and standing conflicts remain visible. Preview preferences/stamps are stored separately from the reviewed atlas and the previous recorded-path preview. Browser event wiring and rendering were exercised by focused mocked checks/syntax checks, not actual browser testing. No new map geometry claimed; authoring tool is available in the branch preview only. Remaining: polygon brush/flood fill, full representative-frame stitching/terrain coverage, zone-level reviewed exports, portal/elevation editor, object/goal integration and native/browser tests.

Verification: 12 terrain compiler callbacks (65 assertions) and 94 existing Anville callbacks, total 106 callbacks / 1,413 assertions passed in lightweight JavaScript harness. No merge or deployment.

## Connected flood-fill authoring (2026-12-05)
ChatGPT continuation of the isolated terrain branch, base f6609f208f655028e539ed8f9ad55575ee8c7969. Flood fill selects cardinal-connected cells of identical candidate/unknown status and terrain, excluding reviewed and conflicting cells. Preview highlights exact row spans and displays selected count before applying. Persisted region strokes validate bounds, ordering and overlaps; legacy rectangle strokes remain supported. One undo removes an entire region. Drafts do not certify collision or enter strict reviewed routing. Existing Anville data unchanged; no new footage or published assets.

Implementation da52a9c5b0cc67eb0394ba93b92d7177d72eb2c2; regression tests 39b100b2cde20458301690e3a7a888597be3878d. All 14 terrain compiler test callbacks / 85 assertions passed using actual compiler, tile path and built-in map modules in a lightweight JS harness. Native Node and real browser integration remain unrun. Next: freeform polygon selection, representative-view alignment, scoped review/export, portals and entity goals. No merge/deployment.


## Reference-first acquisition (user direction, 2026-12-05)
Supersedes footage-first acquisition priority. For every exact area/floor inventory existing atlas reference links and seek full-area baseline maps before requesting footage. Prefer PokeMMO-specific references, then matching mainline version (Kanto FRLG, Johto HGSS, Hoenn Emerald, Sinnoh Platinum, Unova BW). Mainline geometry is candidate only. Record exact version, floor, source URL and rights. Do not copy, host, hotlink or redistribute unapproved assets; use references for research and original authored collision facts where permitted.

Source leads verified via public pages:
- Bulbagarden Archives https://archives.bulbagarden.net/wiki/Category:Game_maps ; Gen V collection https://archives.bulbagarden.net/wiki/Category:Black,_White,_Black_2,_and_White_2_maps (820 files listed, including versions/seasons/floors, not 820 distinct areas).
- Exact Anville baseline https://archives.bulbagarden.net/wiki/File:Anville_Town_Spring_BW.png (848x754, original BW, labeled fair-use game screenshot, reference only). Compare existing recordings to anchor paths, structures and portals; record MMO additions separately. Do not substitute B2W2. No alignment or collision review claimed yet.
- MewMaps https://www.mewmaps.org/ lists all five relevant mainline versions; check suitability and rights per asset.
- Serebii https://www.serebii.net/pokearth/ ; Unova may have partial screenshots instead of full maps.
- Dittobase https://www.dittobase.com/pokemon-maps lists FRLG, Emerald, Platinum and HGSS; BW not listed in inspected index.
- PokeMMO Wiki https://pokemmo.shoutwiki.com/wiki/PokeMMO_Wiki:Main_page and PokeMMO Index https://pokemmo.info/ for MMO-specific facts, not certified collision.
- Crimson Core https://tomato-lettuce-37en.squarespace.com/interactive-map and SynergyMMO https://forums.pokemmo.com/index.php?/topic/196135-websiteresource-synergymmocom-filter-pokemon-by-rarity-location-encounter-types-and-more/ remain leads; tile coverage and rights unverified.

Workflow: locate source by area and plane, align several distributed landmarks, author broad terrain shapes with compiler, compare existing footage/topology, queue only genuine discrepancies and MMO-specific changes, review scoped geometry before enabling navigation. Track missing reference, partial reference, aligned candidate, conflict review and reviewed geometry independently. Fall back to footage reconstruction only if no useful baseline. Next implementation: source-linked area intake and alignment starting with Anville. No assets copied, no geometry changed, no deployment.
