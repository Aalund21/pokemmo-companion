# Private beta — checkpoint 0.316

This is a testing candidate, not a production release. Check the latest push workflow on GitHub Actions before treating this checkpoint as fully tested. Isolated regression tests are not full CI. Actual game accuracy and physical iOS/iPad testing are not certified by Chromium tests.

## Integrated beta checkpoint — December 4, 2026

The exact tested application snapshot is commit `d0277474bb6373c40827f06e02462d94d2e041b3` on the isolated [combined beta candidate (PR #116)](https://github.com/Aalund21/pokemmo-companion/pull/116). [GitHub Actions run 47423061169](https://github.com/Aalund21/pokemmo-companion/actions/runs/47423061169) completed successfully: 1,623/1,623 native Node tests, syntax checks, 81 screens at each of 390px and 1280px, Playthrough at both widths, and the integrated synthetic Pokédex import/itinerary/roster/supply/reload regression at both widths.

For reproducible local testing, [download the exact passing snapshot ZIP](https://github.com/Aalund21/pokemmo-companion/archive/d0277474bb6373c40827f06e02462d94d2e041b3.zip), not the older development branch. Keep the previous beta folder and backups. This checkpoint contains the cumulative integrated candidate; independent PR reconciliation is not complete. It is not a release, and neither physical-device behavior nor the correctness of every sourced game reference has been verified. Do not use this result to certify live game integrations or enable deployment.

Additional existing specialist regressions are now included in the isolated candidate's CI, including WebKit farming tests. Those newer workflow results must be checked separately. WebKit simulation is not physical iOS testing.

## Artwork and hosted-image checkpoint

The exact passing snapshot at `ba39a52482f04437331d1675eae68b6f863e6106` ([run 47445374715](https://github.com/Aalund21/pokemmo-companion/actions/runs/47445374715)) passed all four jobs: native and browser tests, specialist regressions, Pokédex integration, and authenticated local container tests including all 11 standalone tools. Later compression changes require a fresh passing run. This is not deployment approval.

## Frozen private Railway beta snapshot — December 4, 2026

Owner-controlled deployment branch: `chatgpt/v5-railway-private-beta-20261204`, pinned to exact commit `9a69e9d3f8355b609abd845611d1c8eefc615885`. [Passing run 47448397930](https://github.com/Aalund21/pokemmo-companion/actions/runs/47448397930) passed all four jobs including bundled authenticated browser smoke. Do not advance this branch, connect main, or deploy without owner authorization. Development remains on isolated PR #119 and later feature branches. Use an empty Railway project with the separate beta branch, /v5-preview root, Dockerfile, /healthz, strong BETA_PASSWORD, one replica, and generated HTTPS domain. Disable auto-deploy. Do not add database, volumes or paid agent services. The owner reports 24 trial days and $5 credit remaining; use Railway usage metrics before upgrading. Preserve backups and reimport local assets on the new origin. Physical phone and actual Railway performance remain unverified.

## Private hosted beta — deployment checklist (not authorization to deploy)

For the artwork candidate in PR #119, use a separate private test service only after reviewing the exact passing commit and explicitly approving deployment. Do not connect the live/main branch or enable automatic deployment of ongoing feature work. No Railway changes have been made by this document.

- Start on Hobby (\$5 minimum monthly commitment with included usage). In workspace Usage, set the compute soft alert to \$10 and a hard limit of \$20 or lower (\$18 leaves headroom). Compute limits shut workloads down; Agent spending is separately limited, and taxes may apply. Set the separate Agent hard limit to $0; this blocks additional Railway AI consumption and does not disable the app. Avoid cloud-agent VMs and other add-ons for this beta. See https://docs.railway.com/pricing/cost-control and https://docs.railway.com/pricing/understanding-your-bill.
- One service and one replica. No volume, database, bucket, worker, cron, live feed, or telemetry service. Enable Serverless sleeping when idle; first requests may require retrying after a cold start.
- Set service root directory to /v5-preview, build with the reviewed Dockerfile, and leave the Docker CMD unchanged. Use HOST=0.0.0.0 and the platform-provided PORT. Set BETA_PASSWORD to a unique random 20–256 character secret in Railway variables; optionally set BETA_USERNAME (default beta). Never commit or paste credentials in an issue.
- Set healthcheck path /healthz. Confirm HTTPS is available before entering beta credentials. Keep the beta domain distinct from the production origin. Do not publish the test URL or credentials.
- Verify the root page and standalone tool links from the hosted image, unauthorized requests return 401, healthz returns 200, and private exports/tests are not served. The static host rejects POST and uses connect-src 'none'. No real imported assets are included in the deployment image. Static HTML and JavaScript are precompressed in the hosted image at build time; local development remains uncompressed by default. Verify the new compression smoke test before using a later snapshot.
- Browser storage is origin-specific: a new beta URL does not carry over PC localhost imports or progress automatically. Restore a reviewed copy of progress and reimport original resource archives locally on each device. Keep originals and encrypted backups; do not upload them to Railway.
- Review workspace compute usage after a small number of real beta sessions. Do not treat the budget as a capacity benchmark. If the cap is approached, pause testing and inspect measured CPU, RAM and egress before increasing it. Do not raise limits without owner approval.

## Launch on Windows
1. In your existing live app, export a progress backup. Keep official game exports and private map images outside GitHub.
2. Download the pinned passing snapshot above for this integrated candidate, or the specific commit requested for another test. Extract it into a new folder and open v5-preview. Do not overwrite your previous beta folder.
3. Double-click start-beta-windows.cmd (Python 3 required), or run `py -3 -m http.server 8765 --bind 127.0.0.1` in that folder. Keep the window open.
4. Open http://127.0.0.1:8765/index.html on the same PC. This is a separate origin from production. Do not double-click index.html.
5. Settings > Backup: restore a copy of your progress if desired. Settings > Game exports: import your original local exports. Keep originals; do not commit them.
6. Settings > Beta testing: filter by PC startup and data, Companion tools, or Mobile and gameplay evidence, save results for the current build, export beta feedback JSON to share after reviewing notes. Use a disposable trainer for restore/profile tests.
7. If the Official Dex is empty, distinguish loading, a failed local database read and a missing snapshot using the displayed status; retry a failed read or check the Game exports record counts. Existing imported resources are not automatically removed.
8. Keep the same URL/port for subsequent sessions; browser storage is origin-specific. Stop the local server by closing its window or Ctrl+C.

No external connection is required for the application. On another desktop OS run `python3 -m http.server 8765 --bind 127.0.0.1` from v5-preview. The launcher is intentionally loopback-only. It does not expose an unencrypted server on the LAN. Actual iPhone/iPad testing will require a separate approved secure local/HTTPS preview approach; the live site remains untouched.

## Known limitations
- Exact map geometry, trainer triggers, field obstacles, some berry times and video recognition accuracy need gameplay evidence.
- No live GTL, Alpha feeds, cloud sync or push notifications. No Railway deployment.
- Browser storage is not durable backup. Keep progress, encrypted trainer backup, separate atlas backup and original game exports.
- No private assets, credentials, gameplay footage or game dumps should be committed. The feedback export contains only explicit checklist answers, build and export time, not trainer details or automatic snapshots.

### Still screenshot review (0.297)
- Open Settings → Screenshot review. Choose a small batch of PNG/JPEG/WebP images; verify crop overlay, next/previous, and clearing selection. Confirm an identity, then attempt the same file/crop/category again to check duplicate handling. Test optional template creation with exact device/layout/dimensions, matching and mismatched contexts. Export the structured review and inspect it for no raw image or filename. Switch profiles while loading an image and verify no cross-profile save. Actual browser and iOS behavior pending.

### Alpha preparation (0.298)
- Workshop → Hunting resources: add distinct owned team members, review roles, enter supplies and timing; select a reviewed Alpha report with unknown expiry, then one with explicit spawn and duration. Confirm unknown remains unknown, expired/ended reports stay distinct, and a changed imported move/ability/level/item invalidates prior role review. Verify shared supply list quantities. No automated gameplay or live availability implied.

### Screenshot-to-map evidence (0.299)
- Review a screenshot item, landmark or obstacle in Settings → Screenshot review; choose its exact map/floor in Map atlas and manually confirm the grid cell under Still screenshot map evidence. Verify blue diamond appears, terrain and markers do not change, and duplicate linking is rejected. Remove the source observation or replace the grid and verify the unresolved association disappears from the overlay. Unlink from the unresolved queue. Export private evidence JSON if needed. Actual browser/device testing pending.

### Paired encrypted profile and atlas restore (0.300)
- Export both files from one trainer while no edits are in progress. Restore the profile as a new trainer first; review screenshot counts and atlas dependency warnings. Restore matching atlas into that trainer's empty atlas. Confirm evidence remap preview, then verify item/landmark/obstacle associations and versioned movement evidence. Stale grids, absent sources, unversioned evidence and missing maps must remain unresolved. Confirm existing profiles remain untouched. Browser encryption, IndexedDB transactions and physical device transfer require testing.

### Mobile atlas focus (0.301)
- Open a map with mixed terrain and arrows. Verify grid overlay, portals, trainer paths, obstacle indicators and annotations, including after a timed obstacle expires. Toggle focused map view, verify image and normal annotation controls remain, then return to full tools. From Linked reference, jump to a species or item map search and verify advanced tools reopen. Compare response time on iPhone/iPad and PC; no measured device speedup claimed yet.

### Mobile annotation navigation (0.302)
- Open a map with >30 markers. Search by name, type and recorded status, browse later pages, locate a marker and update its original completion flag. Verify all regional search results remain accessible after 100 matches. Filter walkthrough links and confirm the correct original marker is updated. In focused mode check destination search, route directions, and image/layers. Switch profiles rapidly and confirm old maps never replace the current loaded profile. Compare full-mode performance and verify route/terrain expiry behavior. Actual browser and mobile validation pending.

### Larger atlas objective and encounter searches (0.303)
- Test a map with many linked objectives, including incompatible marker types and duplicates. Review coverage and compare completion/choice states. Browse mapped hunting zones and unlinked encounter groups on later pages; change filters and verify pagination resets. Browse the complete regional map inventory. Measure browser performance separately; targeted module checks do not establish device speed.

### Multi-stop route planning (0.304)
- Compare a 12-objective route and a multi-bed farm sweep with overlapping access tiles. Check required stops, direction, special transitions, omitted stops, final destination, encounter/trainer avoidance and regional field access. Re-run after a timed obstacle expires or terrain changes. Search diagnostics are available in plan results; reuse is limited to one synchronous plan. Measure device performance separately; no actual phone benchmark yet.

### Cross-page walkthrough selection (0.305)
- In Map atlas → Playthrough objective planner, choose stops across multiple pages and regions, then change name filters. Confirm selection stays visible, maximum 12 across all pages. Change a marker identity or mark an objective complete; verify stale selections block route calculation and old route overlay is removed. Remove/reselect changed entries. Older index-only selections require explicit reselection; no completion records are changed. Browser and device verification pending.

### Same-origin reachability and service search (0.306)
- From a reviewed start tile, search nearby services and check multiple walkthrough objectives. Confirm distances, special transitions, nearest tie order and invalid candidate warnings. Recheck after a timed obstacle expires, regional access changes or a trainer is defeated. Service search still limits a single query to 100 candidates; walkthrough reachability to 12. Browser and mobile performance remain unmeasured.

### Compiled corridor reuse (0.307)
- Compare multi-stop walkthrough and farm routes with and without field access, trainer avoidance and timed cleared obstacles. Verify directed crossings, required priorities, omitted objectives and final destination. Exercise more than eight origins and different corridors. Search diagnostics report graph builds, frontier reuse/evictions and expanded tiles; real browser and physical device latency still needs measurement.

### Visual terrain review (0.308)
- Scan a reviewed map rectangle, compare yellow candidate outlines to actual terrain, filter by class, locate a candidate and select individual tiles across pages. Confirm blue selected outlines and orange located outline. Verify routing is unchanged until explicit save. Try changing the target map or removing/correcting a regional source example before saving; stale candidates must disappear. Confirm unknown/unselected tiles remain unchanged and a reviewed batch matches individual edits. Actual screenshot recognition accuracy and browser/device interactions remain pending.

### Terrain example conflict review (0.309)
- Scan an area with repeated textures using local and saved regional examples. Verify comparison counts, unchanged candidate scores, and ambiguity for different labels on visually close examples. Review conflict pairs in the regional library. In strict independent mode verify agreeing source maps are vetoed when pooled evidence conflicts, even from a single-class source. No terrain is applied without manual confirmation. Browser/device testing and real-game recognition accuracy pending.

### Player position review (0.310)
- Compare up to eight samples from one recording against a reviewed map rectangle. Check batch diagnostics and purple unconfirmed outlines; locate a candidate and verify the orange outline. Confirm only against original footage. Delete a sample or edit a map before confirming and verify stale candidates are rejected. Repeated texture remains ambiguous, incomplete imagery remains insufficient. Browser and physical device tests pending.

### Reconstruction coverage review (0.311)
- Open a calibrated private reconstructed map containing fully observed, partial and missing imagery. Verify independent terrain counts, coverage layer toggle, 20×20 maximum review windows, locate/prepare scan and TXT export. Review a window and confirm no terrain changes until explicitly saved. Replace the grid and ensure stale image coverage coordinates are no longer available. Test layer preferences after navigating away. Browser/device interactions pending.

### Regional reconstruction review (0.312)
- Import multiple private calibrated reconstructions across regions. Filter the regional reconstruction review queue by area, region and review state, open a map, inspect its coverage layer and export private review coordinates. Replace one grid and confirm stale coverage is excluded from aggregate counts. Browser/device verification remains pending.

### Fill-only reconstruction patches (0.313)
- Back up the atlas. Import two current calibrated sections of the same exact area/floor and scale, manually verify shared tile coordinates, and calculate a patch. Review matching overlap and added pixel counts before saving. Verify existing pixels, terrain, markers, paths and links remain unchanged, coverage refreshes, and the source map remains intact. Try a wrong floor, insufficient overlap or conflicting colors: nothing should save. Strict RGB matching can reject legitimate sections with lighting/animation differences; use separate maps in that case. Browser decoding, PNG saving, IndexedDB and actual game evidence remain unverified.

### Exact reconstruction alignment suggestions (0.314)
- Choose two calibrated sections of the same floor, use Find exact overlap candidates, review the suggested shared coordinates and prepare a manual patch. Check positive and negative offsets, repeated texture ambiguity, conflicting colors, no-new-imagery status, and fallback on large repetitive maps. Verify neither search nor candidate selection changes map imagery or terrain; confirm and save separately. Real gameplay, browser storage, and mobile performance pending.

### Separate expanded reconstruction draft (0.315)
- Back up private atlas. Align two current same-floor calibrated sections whose union extends beyond the original bounds. Choose expansion and review the new size, original map offsets, and copied base terrain count. Save separately; verify both source maps, their annotations, links and original coordinates remain unchanged. Confirm unknown new terrain, absent active links/markers/trainers, and transparent gaps in the draft. Test negative and positive offsets, exact-overlap rejection, duplicate identity, and storage limits. Review new terrain and entities before navigation. Real browser/device, PNG, IndexedDB and backup round-trip verification pending.

### Expanded draft annotation review (0.316)
- Open an expanded draft and review source annotations. Select static NPC/service/landmark markers and local transitions on the current page; check translated tile centers and explicit confirmation. Verify conflicting source annotations, incomplete imagery and unmatched portal terrain block copying, and existing markers/portals are not duplicated. Item, trainer, story, completion and live event records remain on original maps, with no active crossing copied. Restore a matching atlas into an empty profile and verify source IDs remap only for matching revisions and geometry. Browser, physical device and encrypted round-trip verification pending.

### Source terrain recovery for expanded drafts (next development batch)
- Open Expanded draft annotation review, choose Source terrain and filter the rows. Review translated coordinates, select up to 30 unknown tiles and explicitly confirm. Verify incomplete images, conflicting source labels, existing draft classifications and stale originals block transfer; matching duplicates require one choice. Base terrain may be copied, but cleared obstacle records, active trainer state and crossings are not transferred. Existing annotations and original maps remain unchanged. Real browser and device testing pending.

### Expanded trainer recovery and coordinate correction
- Open Expanded draft annotation review, select Trainer positions and facing. Inspect every translated pose and facing range. Only complete matching reviewed terrain along each source sightline is eligible; conflicting identities or missing original sections stay unresolved. Save one confirmed set per trainer; existing records and defeated status are not overwritten, new records begin undefeated. Check trainer avoidance and original maps. Zero offsets are normalized to positive zero. Physical device and real-game verification remain pending.

### Expanded map directed connection review
- Copy reviewed ordinary and floor passage links only after matching translated portal markers and traversable terrain. Confirm each direction separately. Verify original links remain, field requirements are preserved, stale and duplicate connections are rejected, and no route reference confirmation or special movement is copied. Browser and actual gameplay verification pending.

### Expanded straight special movement recovery
- In Expanded map connection review, review the full translated tile list of straight, state-independent ice slides and ledge jumps. Both portals, all classified intermediate tiles and complete source and draft imagery must match. Confirm the recorded direction; no reverse link or other puzzle behavior is assumed. Original links remain. Verify route behavior and original artwork with gameplay on the actual device.

### Expanded automatic sand-trap drops
- In Expanded map connection review, recover an already reviewed one-way drop to the immediately lower floor. Verify translated departure and trigger when expanding the upper floor, or translated landing when expanding the lower floor. A trigger is not normal walkable terrain; encounter avoidance still excludes the drop. Incomplete trigger imagery, changed endpoints, wrong floor and unknown terrain block recovery. Existing connections remain; physical gameplay and browser verification pending.

### Expanded walking guide recovery
- Use Expanded walking path review to recover one source path or two forward paths joined at a shared tile. Every tile must have complete matching imagery, ordinary walking terrain and adjacent movement consistent with directional cells. Existing draft paths are never overwritten. Copying changes only the visual Path overlay; navigation still uses the tile graph and reviewed directed crossings. Test with real map imagery and actual gameplay before relying on directions.

### Expanded encounter zone recovery
- In Expanded encounter zone review, verify the original area/method, translated rectangular boundaries and access tile. Every tile needs complete matching imagery and reviewed terrain; missing official references, stale zones, invalid access and overlapping conflicting zones remain blocked. Search the copied zone in Pokémon hunting destinations, including horde filters. Original maps remain unchanged. Actual encounter availability and real-game navigation are not certified. Berry plot links remain unique and are not copied.

### Expanded berry plot relocation
- In Expanded berry plot relocation, review every soil and interaction tile. Relocate individual plots or a complete registered 2 × 6 bed. One IndexedDB transaction reads the current profile's maps, revalidates selections and writes all changed links together. Source images and all other annotations remain; old active plot links move, rather than duplicate. Plot IDs, planting cycles and observation history are not changed. Verify the transaction in actual browsers, including reload, abort and route recalculation; device and gameplay testing remain pending.

### Regional visual source and private import queue
- Open Regional visual map source and import queue. Exact embedded panel identities include route, PDF filename, page, image object, label and dimensions; repeated floors remain separate. Import the original extracted PNG/JPEG/WebP privately, at exact source dimensions, with explicit confirmation. Dimensions alone do not establish image identity. No image is bundled or uploaded. Confirm an imported image has no invented grid, distinguish title-only matches and reviewed terrain, check duplicate and stale associations, and export the queue. Browser import, real image identity and floor calibration still require testing. This is not a claim of all-region artwork coverage.

### Private visual map ZIP batch import
- Under Map atlas → Regional visual map source and import queue, inspect a private ZIP containing manifest.json and original PNG images. Validate bounded ZIP data, CRC, SHA-256 and decoded image dimensions; match exact source PDF, object and dimensions. Review missing or ambiguous panels and canonical labels. Select only intended matches; existing imports remain unchanged. All selected maps are inserted in one transaction, with no grid or route invented. Existing atlas capacity remains 100 maps. Test on actual browser with the private batch, duplicate import, quota/abort, and reload. Original assets are not committed.

### Original source image tile calibration
- Use Original image tile calibration on an imported private source panel without a grid. Whole-pixel divisors (including 16 px where applicable) are candidates only; manually enter known counts for resized near-square images. Inspect cyan preview at multiple edges and landmarks, confirm full-image alignment with evidence, then create an entirely unknown tile grid. Existing grids are protected. Calibration is tied to reference identity and grid revision and validated during backup. Cropped/padded/perspective maps remain outside this full-image workflow. Browser and gameplay checks remain pending.

### Native pixel terrain review and sharp map display
- On a private original panel with current confirmed integer-pixel calibration, choose a reviewed ordinary terrain tile and scan a rectangle of up to 400 tiles for exact native RGBA equality. Transparent tiles, nonidentical pixels, and any contradictory identical reviewed tile anywhere on the map block suggestions. Directional and special movement seeds are excluded. Existing individual selection and explicit confirmation remain mandatory; route graph is unchanged until save. The source pixels remain unchanged. Sharp pixel-art display is enabled by default for original source panels and can be disabled. Verify canvas reading, zoom, and actual game mechanics on devices.

### Source artwork landmark recovery
- On a private exact source panel, purple numbered rings identify recorded source-image pixels. They are not ordinary markers or navigation targets. Once the full image grid is calibrated, explicitly confirm a category and reviewed traversable interaction tile at or cardinally adjacent to the source object, with an evidence note. Saved markers retain source and revision identity, but do not automatically link checkpoints, portals or mark progress. Source changes and stale calibration require review; the source image is unchanged. Browser overlays and gameplay interaction verification remain pending.

### Source landmark routing eligibility
- Source-derived markers retain their original reference and calibration. Changed/missing source, stale grid, changed interaction terrain or incorrect position blocks destination routing, service lookup, objective selection and checkpoint links. Old markers remain visible for correction; unlinking is allowed. Checkpoints must belong to the source route area, and no completion is inferred. Manual markers retain existing behavior. Test browser route selection and stale marker display; actual interactions remain unverified.

### Larger private atlas storage and map selection
- Storage supports up to 500 maps, 1,000,000 total tiles and 128 MiB original image bytes per trainer, subject to device quota. Check additions and replacement net growth against fresh IndexedDB records before writing. Existing over-budget records are not deleted; edits that do not increase the exceeded resource remain possible. Filter map selection by region/name/floor. Graph search limits (100 relevant grids, 200,000 relevant tiles) and ZIP batch limits remain unchanged. Encrypted bundle metadata accepts higher map/tile counts, but its 10 MiB raw image / 16 MiB plaintext size limit remains; large atlas transfer is not solved. Test device quota, multiple tabs and mobile performance.

### Large encrypted atlas file (version 2)
- Export one .pmatlas file for large collections. Standard PBKDF2-SHA256 (310,000 iterations) derives an AES-256-GCM key with a random salt. Every frame has a distinct nonce and authenticates the file header and sequence; metadata and 4 MiB image chunks are encrypted, checked in order, and must be complete. 192 MiB file cap, 128 MiB raw image cap, 8 MiB per metadata frame. Original images stay binary. Restore validates metadata and decodes actual image dimensions before inserting all maps; profile-first restore and evidence remapping remain unchanged. Legacy encrypted JSON still supported. Keep original backups until actual desktop/iOS large-file and interruption tests pass; memory and download limitations may be lower than configured capacity.

### Private beta traffic protection

The hosted server applies process-wide fixed-window quotas: 120 failed-auth requests/minute, 6,000 authenticated requests/minute, and 128 MiB of successful static response bodies/hour. HTTP 429 includes Retry-After. Health checks are exempt. HEAD responses consume a request, not a body allowance. Client forwarding headers are not trusted for identity. Limits are global, so an abusive authorized client can temporarily block legitimate testers. Limits reset on process restart and are not a billing guarantee; headers, failed requests, proxy/health traffic, CPU and RAM still consume resources. The localhost development server is unaffected. The synthetic CI benchmark explicitly uses higher isolated limits; never copy those into Railway. Keep the Railway workspace hard cap and private beta password, and add edge-level bot filtering before public registration. For a public service, use verified edge identity, origin access restrictions and distributed/account-specific quotas after explicit approval. Do not rely on robots.txt or a shared password alone.

### Hosted performance optimization

The previous corrected full-static benchmark (run 47446646980) transferred 5,181,910 original bytes or 1,376,918 gzip bytes per complete startup, with 100 concurrent starts and no failed requests under isolated elevated benchmark quotas. The hosted image now additionally precompresses Brotli at build time and caches up to 12 MiB / 512 immutable static file representations in server memory; simultaneous reads of the same asset coalesce. No player records or credentials enter this cache. Local development retains fresh disk reads, and HTTP responses keep no-store and authentication. The new benchmark compares identity, gzip and Brotli and tests warmed hosted loads. Measure the new results before claiming further savings or comparing memory/latency; CI is not a Railway billing or device benchmark.

### Repeat-visit optimization

Hosted immutable JS and icons now use private browser-cache revalidation, not a public CDN cache: each request still passes beta authentication and quotas. Strong representation-specific ETags permit 304 responses with no body when the browser has the unchanged asset; HTML, error responses and local development stay no-store. Updated files and changed encodings receive new bodies. This stores only publicly shipped application code/icons in the browser's private HTTP cache, not imported player resources. For a shared-device beta requiring no browser persistence of application assets, set BETA_BROWSER_REVALIDATION=0. The repeat-session benchmark counts actual conditional responses and transferred body bytes (excluding headers/TLS). The prior Brotli smoke failed because its gzip opt-out still allowed Brotli via wildcard; the revised test explicitly excludes both encodings. New CI results must be checked before reporting savings.

### Hosted startup request consolidation

Verified pre-bundle run 47447861082: 5,181,910 identity bytes, 1,376,918 gzip bytes, 1,242,211 Brotli bytes per full startup; repeat visit 55,910 body bytes with 173 conditional 304 responses (95.499% body savings vs cold Brotli visit). 100 concurrent synthetic cold starts completed with zero errors, 41.038 MB peak container working set and 968 ms p95 localhost transfer. Headers, TLS and device execution are excluded.

The subsequent hosted-only build groups adjacent classic external scripts into bounded content-addressed chunks, preserving order and original inline initialization barriers. Strict-mode directives and script-sensitive APIs stay independent; invalid concatenations fall back to individual scripts. Local development and standalone pages remain unchanged. Existing full mobile/desktop browser smoke now runs separately against the authenticated built image; the benchmark checks reduced request count. Do not approve this newer candidate until the actual bundled browser workflow passes; native source syntax is not sufficient.
