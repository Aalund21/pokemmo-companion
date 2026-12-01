# PokeMMO Companion v5 development

This branch is an isolated development workspace. Do not merge into main or change GitHub Pages until the owner approves a tested release.

## Safeguards
- Preserve existing trainer progress and support migration and backups.
- Import official exports locally; never commit personal Pokémon data or unapproved game resources.
- Keep Railway undeployed until explicitly approved.
- Treat live GTL, Alpha and server synchronization as optional integrations pending access and permissions.

## Initial priorities
- Validate ZIP/JSON imports and deduplicate owned Pokémon by object ID.
- Test isolated storage, migration and navigation persistence on iPhone, iPad and desktop.
- Integrate Pokédex, breeding, EV training, farming, activities, walkthroughs and video recognition incrementally.

## Owner gameplay verification — berries (2026-11-29)
- Owner screenshots of in-game descriptions resolve Belue 42h and Rowap 44h growth, both 8h wilt. Historical conflicting references are superseded for these displayed times; watering intervals, yields and seed recovery remain unverified.

## Gameplay verification queue (not blocking coding)
- Collect stable player-centered 3 × 3 tile crops at known positions, plus the corresponding private calibrated atlas imagery. Test stationary, scrolling, repeated terrain, weather/animation and camera changes; record uncertainty rather than filling gaps.
- Record trainer patrol poses, observed facing and actual trigger distances; distinguish battle results from appearances.
- Record before/after Cut, Rock Smash, Strength and other field-move obstacles; separately verify reset behavior and actual traversability.
- Verify entrance/exit pairs, floors, one-way paths, HM requirements and coordinates of items/NPCs. Exact name matches are suggestions only.

## Independent completion pass — 2026-11-29
- Added sourced Hoenn Route 110 and Sinnoh Route 204 checkpoints. Kanto Route 3, Johto Route 34 and Unova Route 4 wiki pages returned access-denied; do not invent details. Route 110 rematch-stage tables remain untranscribed, and permanent links identified (69696 and 64044), but direct revision requests were denied.
- Regional inventory aggregates named encounter locations/floors, milestone names, directed references, HM acquisition and private maps. Export the capture queue; it is not an exhaustive inventory of non-encounter interiors.
- Ambiguous TM/tutor records are excluded from acquisition matching; mixed Route 32 battle stages cannot register rematches from the reference alone.
- Field access readiness audit, cross-catalog integrity report, startup restoration after all tabs register, map ID reconciliation for profile evidence on atlas restore.
- Remaining independent work: expand every missing community reference, verify data and story prerequisites, implement broader browser coverage, improve large-atlas backup and performance. Actual gameplay capture, private reference exports, iOS/iPad testing and integration permission are separate blockers. Do not declare release-ready on synthetic tests alone.

## Checkpoint 0.150 — private beta preparation
- Added local Windows launcher, beta testing guide, per-trainer verification checklist, explicit privacy-minimal feedback export and unit tests.
- Existing 0.149 GitHub Actions workflow passed (run 46330568639); 0.150 requires a new run. No merge/deploy, no new gameplay verification claimed.

## Checkpoint 0.151
- Private resource preview moved above results and focused after opening. Added Close preview; storage schema unchanged.
- Corrected stale importer instructions and expanded beta checklist from 12 to 37 tests, preserving existing IDs.
- Owner confirmed reference import, all six XML previews, three sprite categories and persistence after refresh/browser restart. No personal snapshots or game assets committed.
- Berry growth/wilt audit now records owner verification; no automatic moisture claim.

## Checkpoint 0.152
- Added explicit owned-species positive evidence merge into manual Pokédex flags by exact base name, preserving historical and original-trainer flags. Unmatched forms remain unknown. No automatic OT claims.
- Added manually selected offline text log keyword review, transient candidate lines and deduplicated reviewed event ledger. No actual game log grammar validated; no automatic tracker updates, network transmission or monitoring. Obtain redacted samples and authorization before expanding.

## Checkpoint 0.153
- Registered offline log review before restored navigation; expanded browser smoke coverage for synthetic log privacy filtering, reviewed event persistence, and raw-preview reset on reload.
- Added research implementation queue with source leads and explicit uncertainty. Pending actual redacted log samples, further mechanics verification, and approval for live monitoring.

## Checkpoint 0.154
- Added Dashboard → Reviewed events: explicitly confirmed historical victories update individual rematch records only if newer; local reports distinguish observation from spawn and unknown expiry; independent manually verified raid reward/recapture intervals feed calendar reminders. No live game access, automatic callout publishing, or presumed raid cooldowns.
- 0.153 Actions run 46355514099 passed. Added synthetic unit and browser checks for event integration.

## Checkpoint 0.155
- 0.154 CI passed (46355993734). Added reviewed personal catches/evolutions/sightings to historical Pokédex flags with explicit OT/shiny/Alpha confirmation. Added reviewed planting, watering, inspection, harvest and loss to existing crop care batches, with historical action timestamps, deduplication, maturity reminders and conservative validation. No inventory changes or moisture inference; separate plot history and legacy crops are not automatically reconciled. Synthetic coverage added; actual log grammar still unknown.

## Checkpoint 0.156
- Added rotating encounter observations for Great Marsh (separate two-slot identity), Johto Safari, Trophy Garden and Altering Cave, preserving historical observations and optional entered reset reminders. Unknown rotations remain unverified; no prediction of current encounters. Added conditional Legendary Lure probability calculator with explicit base rate and editable relative bonus (community example 30%, not verified). Added unit/browser tests.

## Checkpoint 0.157
- 0.156 CI passed (46356907168). Added Settings → Import center: classify archives by central-directory paths, route to existing validators/confirmation/storage, recognize redacted log files, reject mixed structured/private archives without writing. Existing separate importers remain available. Added strict private ZIP local-header consistency validation and corrected stale core error. Browser and unit tests added. No raw data uploaded.

## Checkpoint 0.158
- Added World → Community callouts: filter reviewed local reports, copy single-line standardized callouts, export only allowlisted event fields, distinguish unknown channel and expiry, and prevent formatting ended/expired reports as active. No remote sharing or automatic in-game chat. Added synthetic unit and browser checks.

## Checkpoint 0.159
- 0.157 and 0.158 CI passed. Added local artwork coverage audit and indexed bare/numeric-suffix filename candidates without inferring form/shiny identity. Added six permanent raid reference leads, explicit Mt. Silver/access/location/reward/recapture review, and links to source material. No presumed timers or automatic eligibility. Added synthetic tests.

## Checkpoint 0.160
- Added regional travel prerequisite evaluator based on official support article (checked 2026-11-30), port directory for all five regions, first-change four-badge gate, starter/Mom return to previous region before port access, and Captain route when port access confirmed. Separate from tile-level pathfinding; no unverified arrival tiles or routes. Unit/browser tests added.

## Checkpoint 0.161
- 0.159 and 0.160 CI passed (46425380782, 46425555727). Added explicit PC/iPhone/iPad/Android/other recording context with viewport dimensions, layout/zoom, observed weather and season. Frame and bed-template matching now require identical context and preserve legacy templates separately; no automatic weather recognition or cross-device inference. Context preferences persist per trainer. Added synthetic tests. Existing 30-template total cap retained; actual recognition performance needs footage.

## Checkpoint 0.162
- 0.161 CI passed (46426448730). Expanded screen/plot recognition templates from 30 to 240 globally, scoped by existing context/crop gates; terrain example cap unchanged. Added up-to-eight-frame local map alignment preview, stationary skip, conservative stop conditions, explicit review before committing candidate offsets, existing 24-frame mosaic cap retained. No automatic tile classification or gameplay operation. Synthetic tests; actual footage still required for accuracy and throughput.

## Checkpoint 0.163
- 0.162 CI passed (46427017493). Raised accepted frame cap from 24 to 48, retaining 512x512 coarse and 2.5M detailed pixel limits. Added accepted-mosaic coverage audit and private metadata export (no frame pixels), with single/repeated/conflicting/unknown observations. Guarded map reconstruction against changed recording context and stale batch preview after seek. Synthetic tests added. No claim of automatic tile classification, joined atlas sections, or verified game-map completeness.

## Checkpoint 0.164
- Added Map atlas batch comparison of up to eight unreviewed player-neighborhood samples from one recording against the same bounded map rectangle. Shared tile image reads, sorted recording order, independent candidate results, existing exact-position confirmation and stale map/profile checks. No movement interpolation, automatic location or route inference. Added synthetic regression tests.

## Checkpoint 0.165
- 0.164 CI passed (46427608445). Added a dependency-free static beta server, Dockerfile, health endpoint, optional shared beta gate required for non-loopback binding, explicit static allowlist, CSP and no-store headers. Existing browser smoke tests now use the intended hosting server. Added HTTP security and access-gate tests and deployment/migration instructions. No Railway deployment, account database or synchronization; no game assets uploaded.

## Checkpoint 0.166
- Added bounded candidate search across reviewed marked portal pairs in two named map sections on the same floor. Ranks matching terrain diversity/coverage, preserves multiple-offset ambiguity, rejects conflicts, and requires the existing explicit shared-tile review before creating a coordinate bridge. Does not merge images, invent coordinates, or automatically create links. Synthetic unit tests added.

## Checkpoint 0.167
- 0.165 and 0.166 CI passed. Owner video reviewed (2026-11-30; 90.5s, mobile, Mistralton City): six 2x6 beds in three west/east pairs, 72 plot identities. Added opt-in preset and pairwise eastbound north rows / westbound south rows ordering, with fixed-order atlas care-route option. Reported accidental extra west step at middle-left excluded from recommended order. Exact tile distances and turn locations remain unverified; graph requires reviewed soil/access coordinates, no automatic movement or interaction. No video, pixels, private trainer data or source filename committed. Synthetic regression added.

## Checkpoint 0.168
- 0.167 CI failed at the Mistralton route unit test because city normalization preserves spaces. Corrected comparison to normalize the canonical city string consistently.
- Added per-map movement evidence audit, separating reviewed position observations from classified-but-unvisited and unknown tiles, surfacing observed blocked/unknown conflicts and nearby unknown review leads. Stale grid revisions excluded. No path interpolation, automatic terrain classification or changes to route permissions. Adjacent observations are not claimed to prove uninterrupted movement. Added regression test. Owner recording visually establishes berry-area layout and preferred order, not exact grid coordinates or every collision tile; no private footage committed.

## Checkpoint 0.169
- 0.168 CI passed (46432573820), confirming Mistralton normalization fix. Added atlas movement evidence overlay (reviewed classified/unknown/blocked positions), and explicit batch classification of up to 100 reviewed currently unknown occupied tiles. Requires actual terrain confirmation, never infers ordinary walking from occupation, never interpolates or overrides existing labels, and rejects stale/duplicate evidence. Tests added. No footage, coordinates or live game data uploaded.

## Checkpoint 0.170
- Added real browser smoke coverage of movement review → explicit selected unknown tile classification → persisted grid (neighboring tiles unchanged), and movement evidence layer toggle. Fixed layer preference whitelist so the toggle is honored. Existing Cut route regression remains in the same workflow. Synthetic evidence only.

## Checkpoint 0.171
- 0.169 and 0.170 CI passed. Added isolated, non-deployed account/device and encrypted snapshot protocol prototype with scoped credentials, expiry/revocation/rotation, CAS version conflict and deletion tombstones. Tests use existing encrypted portable format. No HTTP endpoints or durable database, no changes to private server, no actual credentials or data. Static Docker allowlist excludes prototype.

## Checkpoint 0.172
- Added durable SQLite synchronization protocol prototype, transactional compare-and-swap, credential digest storage, persistent revocation/rotation and deletion versions. Synthetic tests cover separate database connections, reopening, cross-account rejection and rollback. Private filesystem requirements documented. Not exposed to browser or HTTP; no Railway deployment or private server changes.

## Checkpoint 0.173
- 0.171 and 0.172 CI passed. Added transactional, short-lived one-use device enrollment tickets and recovery credentials to SQLite, issuer revocation/rotation cancellation, account-wide cancellation, recovery invalidating old devices and tickets while preserving encrypted snapshot/version. Synthetic expiry, replay, restart and recovery tests. No HTTP endpoints, real credentials or deployment.

## Checkpoint 0.174
- 0.173 CI passed. Added isolated loopback synchronization HTTP transport and bounded rate/request limits. Real HTTP regression tests cover isolation, stale writes, enrollment, revocation, request validation and throttling. No browser network permissions, deployed endpoints or private server changes.

## Checkpoint 0.175
- Added pre-body authentication, loopback Host validation, Expect rejection and real HTTP recovery regressions. Existing database operations still reauthorize inside transactions. No external listener or live integration. Tests pending.

## Checkpoint 0.176
- 0.174 CI passed; 0.175 Host-header regression failed because fetch normalized the test header. Replaced with raw HTTP test, retaining server protection. Added deterministic local profile fingerprints, section comparison and conflict/deletion review planning. No network or profile changes. Synthetic tests pending.

## Checkpoint 0.177
- Added local-only encrypted backup comparison UI with no restore/upload, section status display and explicit clearing. Strengthened baseline integrity and absent-section comparison. Unit tests added. Production synchronization still disabled; no actual data accessed.

## Checkpoint 0.178
- 0.176 and 0.177 CI passed, including corrected Host test. Added isolated local HTTP sync client and integration tests for independent devices, encrypted profile review, stale-write conflicts, explicit upload consent, recovery, rotation and revocation. No actual user data or public network access.

## Checkpoint 0.179
- Bound local test client upload consent to the latest actual review and device credential epoch; invalidated stale, fabricated, cross-client and replayed consent. Snapshot copying and async guards prevent mutation/session changes during review and encryption. Synthetic regression tests added. No deployment.

## Checkpoint 0.180
- 0.178 CI passed. Added strict portable community callout validation and transactional authenticated report storage, deduplication across same-account devices, anonymous feed, own-report withdrawal, bounded retention/freshness, separate channel grouping and conflicting expiry handling. Tests synthetic; no published real reports or deployed endpoints.

## Checkpoint 0.181
- 0.180 CI passed. Connected community report storage to loopback HTTP and test client, requiring explicit sharing/withdrawal consent and adding community mutation throttling. Synthetic end-to-end tests cover deduplication, account isolation, private field rejection and withdrawal. No deployed or real reports.

## Checkpoint 0.182
- Added community event identifiers, structured account-deduplicated concerns, aggregate recent flag counts, persisted per-account mutation quotas, and retention pruning on reads/publication. Exposed concern endpoint to isolated test client. Flags never automatically end sightings. Synthetic regression tests added; no game or public network connection.

## Checkpoint 0.183
- 0.181 and 0.182 CI passed. Added trusted operator-only moderation methods for reversible timed account posting restrictions and hidden events, private decision audit, filtering suspended reports/flags, and preserved personal sync and own withdrawal. Synthetic tests added; no public moderator endpoint or live moderation.

## Checkpoint 0.184
- Added conservative, opt-in notification candidate planning with subscription, freshness, corroboration, concern and expiry checks plus event-key deduplication. Added synthetic tests; no background worker, delivery ledger or real notifications. Corrected HTTP status for community posting restrictions.

## Checkpoint 0.185
- 0.183 passed. Added privacy-minimized calendar reminder metadata, explicit versioned account schedule replacement, due/expiry filtering and durable per-device delivery receipt prototype. Synthetic tests include isolated accounts, stale schedule rejection and restart persistence. No actual delivery or uploaded user information.

## Checkpoint 0.186
- Connected reminder schedule storage to isolated HTTP/test client with authenticated metadata retrieval, explicit CAS replacement/cancellation, due list and per-device acknowledgment. Added local network integration test including full schedule capacity and account isolation. No live notifications, Railway or production changes.

## Checkpoint 0.187
- 0.185 and 0.186 CI passed. Added persistent per-device opt-in and transactional notification dispatch claims, expiry, bounded retries, provider acceptance deduplication and recheck for revoked devices/cancelled schedules. Synthetic tests, no actual push subscriptions or delivery.

## Checkpoint 0.188
- Added single-pass reminder worker with injected mock provider, generic notification text, pre-send checks, bounded timeouts and failure handling; loopback device preference endpoints and tests. No live delivery, scheduler, actual subscriptions or production network changes.

## Checkpoint 0.189
- 0.187 CI passed. Added strict device-scoped push subscription registration/status/removal, provider-host/key validation and generation-safe invalidation; loopback endpoints and tests. No subscription submitted to real provider or production service. Browser support and security review pending.

## Checkpoint 0.190
- Added isolated push delivery adapter with minimal generic payload, bounded TTL, simulated status handling and generation-guarded expired subscription cleanup. Integration tests exercise notification worker using fake provider. No actual push transport, credentials, deployment or background worker.

## Checkpoint 0.191
- 0.189 CI passed. Added browser notification capability inspection and explicit local calendar-reminder metadata preview using existing calendar, without permission prompts or network. Added desktop/mobile Chromium workflow for selecting an actual synthetic farming reminder and checking redacted preview. No production or Railway changes.

## Checkpoint 0.192
- 0.190 CI passed. Added explicitly simulated browser account/device management rehearsal, with one-use expiring practice invitations, revoke and recovery flows, clear practice action, and links to actual local transfer and notification preview. Unit and browser tests added. No real credentials, network access or deployment.

## Checkpoint 0.193
- 0.191 and 0.192 CI passed. Added separate opt-in same-origin loopback browser test harness and shared test client; ordinary offline companion remains network-disabled. Added transport regression tests. No real user data, public hosting or private server changes.

## Checkpoint 0.194
- Added real connected browser controls to isolated synthetic harness and two-context Chromium regression (enroll, encrypted upload, stale write rejection, read, revoke, credential storage/network checks). Existing companion offline host unchanged. Tests pending.

## Checkpoint 0.195
- 0.193 CI passed. Added connected synthetic browser credential rotation, recovery and secret clearing, with actual two-context regression verifying old credentials/invitations are rejected and encrypted progress survives recovery. 0.194 CI still pending at start. No real accounts or production deployment.

## Checkpoint 0.196
- 0.194 CI passed, including connected two-context Chromium workflow. Extended connected test harness with synthetic reminder schedule review/replacement/cancellation, due list and per-device dispatch preference. Added stale-write and cross-device regression. No real calendar data or notification delivery. Production offline host unchanged.

## Checkpoint 0.197
- 0.195 and 0.196 CI passed. Added connected synthetic community report preview, publication, feed, flags and own-report withdrawal, with independent-account browser regression. No production community connection or real reports.

## Checkpoint 0.198
- Added encrypted portable-file transfer bridge in isolated browser harness: local decrypt/review, exact-envelope consent binding, versioned encrypted upload, passphrase-verified retrieval. Chromium workflow tests a synthetic backup round trip and wrong-passphrase rejection; no actual user data or deployed service. Tests pending.

## Checkpoint 0.199
- 0.198 CI passed. Added conservative section-level merge plan and explicit choice builder, optional baseline suggestions, deletion/presence handling, exact choice coverage, immutable inputs and validation. Synthetic tests cover independent crop/task changes and conflicting same-section changes. No automatic writes or live synchronization.

## Checkpoint 0.200
- Added offline encrypted backup merge screen with explicit whole-section choices, confirmation, fresh encryption and new-file export. Browser regression checks independent crop/task changes survive export. No current profile replacement, production sync, or network access.

## Checkpoint 0.201
- 0.199–0.200 CI passed. Added optional stable-ID individual task/crop/farm-care merge, explicit record decisions including deletion, local ordering, conservative whole-section fallback and tests. Offline merge screen supports opt-in record review. No auto sync or deployment.

## Checkpoint 0.202
- Added optional common baseline file for explicit merge recommendations and targeted pre-export consistency audit for stable task/crop IDs, plot/cycle references and harvest links/closure conflicts. Browser regression covers record-level merge with baseline and new encrypted file. No live profile replacement, production or Railway changes.

## Checkpoint 0.203
- 0.199–0.201 CI passed; preserved existing 0.202 baseline and plot audit work. Added local restore preflight and explicit review/commit separation, targeted invalid crop/dex checks, storage-change guard and actual browser restore/reload regression. No automatic restore, account connection or deployment.

## Checkpoint 0.204
- 0.203 CI passed. Added private reusable interior layout evidence registry and individual building associations requiring explicit geometry comparison. Separate timestamped NPC, service, trainer, entrance and cannon/puzzle observations by storyline state. No automatic collision copying, route verification or geometry inference. Synthetic tests. No uploaded recordings, raw images, dialogue or private data committed. User's Mistralton footage sampled locally, including berry plots, exterior paths, interiors, services and post-completion gym; pre-completion cannon/trainer evidence still needed.

## Checkpoint 0.205
- 0.204 CI passed. Added ground-quadrilateral projective rectification, private screenshot export and reviewed terrain/area-transition evidence import in Adventure → Town terrain evidence. The real iPhone town footage demonstrates perspective distortion and HUD area boundaries; private offline experiment reconstructed part of the berry field from 33 registered frames. No real footage, player data, images or evidence packet committed. Projection is experimental and does not classify collision or certify navigation. Synthetic tests added.

## Checkpoint 0.206
- 0.205 CI passed. Connected optional user-reviewed ground-plane rectification directly to single and batch video alignment captures, with fixed calibration per reconstruction. Added manually reviewed upper-left HUD area/environment/instance labels and blocking guard for known boundary changes. Unknown intervals remain unknown; no OCR or automatic route certification. Synthetic tests. Private real-video experiments recovered four provisional outdoor sections; raw footage and map images not committed.

## Checkpoint 0.207
- Ground-plane screenshot and video correction now require reviewed whole-tile columns and rows, preserving their proportions rather than forcing a screen-shaped rectangle. Added ratio/bounds tests, blank-coordinate rejection and stale screenshot export protection. Existing mosaics remain provisional; no real recording reprocessed in this checkpoint and no verified collision or OCR claimed. CI and physical-device testing pending. No deployment or private asset publication.

## Checkpoint 0.208
- Frame alignment now ignores non-opaque pixels in texture and match scoring, requires minimum visible overlap and sample counts, and rejects inadequate earlier-frame support in drift checks. Added rectangular-frame and transparency regression cases. Existing manual and batch search already bound shifts by both dimensions. Synthetic tests added; CI and actual gameplay accuracy pending. No gameplay data or deployment changes.

## Checkpoint 0.209
- Added optional browser-local HUD text scanning over up to 40 sampled frames, exact user-provided area allowlist and standalone environment labels, ambiguous/unknown abstention, grouped adjacent samples and frame inspection. Raw recognized text is not retained; only candidates are shown. Manual confirmation remains required for area boundaries and building instances. Requires browser TextDetector support and suitable HUD crop; no external OCR, real-video verification or production changes. Synthetic tests added; CI pending.

## Checkpoint 0.210
- Added regional HUD candidate catalogs from imported official species encounter area and full floor names, existing route references and listed destinations, plus manual labels. Case/whitespace deduplication retains source provenance; region selection prevents mixing identically named routes across regions. Catalog preview and bounded 2000-label matching added, with manual-only fallback. Catalog names are not verified HUD aliases; local browser TextDetector and explicit boundary review still required. Synthetic tests added; CI and real recording verification pending. No deployment or private asset publication.

## Checkpoint 0.211
- Added optional strict multi-view reconstruction cleanup: one vote per distinct accepted camera origin, internally inconsistent origins abstain, at least three agreeing origins and 75% of observed origins required, insufficient or disputed pixels remain transparent. Added independent preview and private PNG export, preserving original reconstruction. Synthetic tests cover repeated-origin bias, changing viewpoints, and unknown pixels. Stationary or repeated sprites can remain; no object identity, collision, or actual footage verification claimed. CI pending. No deployment or private asset publication.

## Checkpoint 0.212
- Added experimental private cropped-interior image descriptors, up to six examples per reviewed layout and 120 total, comparable aspect ratio gate, 16-block similarity with limited outlier tolerance, and distinct-layout ambiguity rejection. Added local screenshot learning/matching UI; reduced descriptors stored in the trainer draft, no raw images committed. Existing building and storyline association remains explicit; no automatic collision, NPC, or entrance copying. Synthetic regression tests added; CI and actual gameplay validation pending. No deployment or private asset publication.

## Checkpoint 0.213
- Added explicitly confirmed two-section terrain and image composites with signed tile offsets, unknown-gap coverage, identical integer pixels-per-tile requirement, transparent image conflicts and bounded private PNG/JSON export. Source maps unchanged; no NPC, trainer, portal, path or route transfer and no automatic registration. Fixed stale atlas reconstruction validation cap from 24 to the existing 48 frames. Synthetic regressions added; CI and real footage accuracy pending. No deployment or private asset publication.

## Checkpoint 0.214
- Added connected section composites for 2–12 maps using existing reviewed shared-tile bridges as undirected spatial constraints, not travel permissions. Reject inconsistent coordinate cycles, stale incident links, terrain conflicts, mismatched integer image scale and oversized local memory usage. Exports private PNG and structured terrain/source-offset coverage metadata without transferring navigation entities or modifying originals. Synthetic regressions added; CI and actual footage verification pending. No deployment or private asset publication.

## Checkpoint 0.215
- Added bounded local image overlap search for independently reconstructed same-area/floor maps without portal markers. Equal whole-pixel tile scales, fully opaque tile samples, distinctive image patterns, minimum overlap and nonconflicting reviewed terrain required. Ranked offsets remain candidates; explicit coordinate review and existing terrain/link requirements still apply. Synthetic tests added; CI and actual gameplay footage verification pending. No deployment or private asset publication.

## Checkpoint 0.216
- Added visual per-tile capture coverage and grouped priority review checklist, separating missing calibrated image coverage from terrain labels, observed positions, conflicts and portal review. Added reviewed directional building/cave entrances, stairs, ladders and floor passages with timestamped provenance, explicit state-independent confirmation, and route instructions; storyline-dependent puzzles remain evidence-only. Added strict terrain recognition requiring agreement across two other source maps, and batch graph reachability checks for up to 12 mapped walkthrough objectives without marking progress. Source imagery and existing atlas preserved; no deployment or publication. Executed 96 synchronous regression cases from seven mapping-related test files in an isolated JS harness with assertion/test adapters (all passed); 12 Node filesystem-dependent route data tests skipped. Ten core/UI files parsed successfully. Full Node CI, browser/device and real gameplay verification remain pending.

## Checkpoint 0.217
- Populated five community-source reference records (Mistralton City, Unova Route 7, Chargestone Cave, Skyarrow Bridge and Kanto Route 3). Library now has 52 areas, 357 item records and 222 trainer records; added nine distinct eight-badge rematch stages. Source revision URLs and paraphrased facts retained; no source images, private game footage or coordinates published. Unresolved species, access conditions and uncertain source inconsistencies are not invented. Cherrygrove source access denied. Route schema and battle stages checked in isolated JS; filesystem regression added but full CI/browser verification pending. No deployment.

## Checkpoint 0.218
- Added seven sourced area references across all five regions: Route 6 (Unova), Cherrygrove City, Slateport City, Mt. Moon, Celestial Tower, Floaroma Town and Ravaged Path. Library totals: 59 areas, 400 item records, 243 trainer records. Included fossil and Scanner choice groups, floor-specific records, candidate story gates and unresolved field requirements. Celestial Tower, Floaroma Town and Ravaged Path sources were only partly accessible; item/trainer lists are explicitly partial. Castelia access denied. No raw assets, gameplay coordinates or private footage committed. Route schema and battle stages validated in isolated JavaScript; new filesystem regression written; full CI and in-game verification pending. No deployment.

## Checkpoint 0.219
- Added five community reference records across all five regions: Kanto Route 4, Mistralton Cave, Hoenn Route 115, Johto Route 36 and Sinnoh Route 201. Totals: 64 areas, 435 item records, 261 trainer records. Eight additional rematch stages, Guidance Chamber floor separation, directional cave/ledge constraints, daily Apricorn and starter-dependent Barry battle retained. Potential original-game phone/Berry Pots mechanics explicitly flagged. Route schema and battle-stage validation passed in isolated JavaScript; added filesystem regression, full CI and gameplay verification pending. Direct wiki pages for Route 34, Verdanturf, Nuvema and Route 205 denied access. No private assets or coordinates committed; no deployment.

## Checkpoint 0.220
- Added six community reference records: Diglett's Cave, Kanto Route 22, Twinleaf Town, Nuvema Town, Johto Route 34 and Mauville City. Totals: 70 area records, 464 item records, 277 trainer records; eight additional postgame rematch stages. Added regional community index candidate names to the atlas inventory without creating false route records or changing milestone progress. The expanded union, excluding unavailable private official exports and local maps, contains 325 region/name candidates and 255 missing walkthrough references. Aliases, cross-region border areas, incomplete Sinnoh landmark index, Sevii Islands and individual interiors/floors still require reconciliation. Sources are attributed in records/index. Schema and battle-stage validation and changed atlas UI/core syntax checked; added index regression, full CI pending. No deployment or private assets committed.

## Checkpoint 0.221
- Added six sourced regional area references: Cerulean City, Hoenn Route 117, Sinnoh Route 205, Twist Mountain, National Park and Johto Route 35. Totals: 76 area records, 505 item records, 312 trainer records, 15 additional rematch stages. Seasonal Twist Mountain conditions and source-marked inaccessible items are flagged as unverified; the northern and southern Route 205 sectors are separate. National Park and Route 35 have partial coverage; item/trainer tables not verified. Expanded inventory currently 326 candidate names, 250 missing references, excluding private imports. Validated route schema, battle stages and six individual JSON copies against bundled library using isolated JS. Filesystem regression added, full CI and actual gameplay verification pending. No deployment or private assets committed.

## Checkpoint 0.222
- Added 12 area references and expanded Johto Route 35 with reviewed item and trainer tables. Totals: 88 area records, 613 item records, 394 trainer records; 108 additional item records, 82 trainer records and seven rematch stages. Includes Castelia, Driftveil, Meteor Falls, Eterna Forest, Cold Storage, Driftveil Drawbridge, routes 5 and 24 (Kanto), routes 35 and 37 (Johto), route 114 (Hoenn), route 206 (Sinnoh), route 4 (Unova). Distinct story/floor notes, rival starter variants, random shadow drop pool and source conflicts retained. National Park, Route 25, Verdanturf, Valley Windworks, Unova Route 5 and Route 114 tables inaccessible or incomplete. Some trainer tables only partly reviewed; no claim of exhaustive coverage. Expanded inventory 326 candidate names, 238 without references (private imports excluded). Validated route schema and battle stages in isolated JavaScript; filesystem regression added, full Node CI and game verification pending. No deployment or private assets committed.

## Checkpoint 0.223
- Added eight area references: Unova Route 5, Valley Windworks, Eterna City, Goldenrod City, Kanto Route 13, Johto Route 39, Verdanturf Town and Hoenn Route 118. Added 42 item records and 29 trainer records. Totals: 96 area records, 655 item records, 423 trainer records. Working index 326 candidates, 230 without a reference, excluding private imports. Used cached item/trainer tables where area pages denied access; Verdanturf and Route 118 are explicitly partial. Exp. Share already tracked under Route 206 not duplicated. Schema and battle-stage validation passed in isolated JS; regression added but full Node CI and gameplay verification pending. No deployment or private assets committed.

## Checkpoint 0.224
- Added nine city and route references across all five regions: Nimbasa, Johto Route 38, Hoenn Route 119, Vermilion, Sinnoh Route 211, Icirrus, Fortree, Ecruteak and Olivine. Added 59 item records and 35 trainer records, four rematch stages, and reviewed existing Route 39 connections. Totals: 105 area records, 714 item records, 458 trainer records. Working index 326 candidates, 221 without reference, excluding private imports. Route 25 and Weather Institute pages blocked, Vermilion and Route 211 explicitly partial. Seasonal items and gym/story gates unverified. Schema and battle-stage validation passed in isolated JS; regression added but full Node CI and gameplay verification pending. No deployment or private assets committed.

## Checkpoint 0.225
- Added eight PokeMMO wiki area references: Kanto Route 6, Hoenn Routes 120 and 121, Johto Route 40 and Cianwood City, Sinnoh Route 208 and Hearthome City, Unova Dragonspiral Tower. Added 46 item records, 57 trainer records and 14 rematch stages. Totals: 113 area records, 760 item records, 515 trainer records. Working index 328 candidates, 215 without references, excluding private imports. Cianwood partial; Route 25, Unova Route 8 and Johto Route 41 access denied. No inferred species, map coordinates or invented badge thresholds. Schema and battle-stage validation passed in isolated JS; regression added but full Node CI and gameplay verification pending. No deployment or private assets committed.

## Checkpoint 0.226
- Added eight PokeMMO wiki references: Johto Route 42, Kanto Routes 9 and 10, Unova Route 16, Hoenn Lilycove City and Route 124, Sinnoh Route 209 and Lost Tower. Added 67 item records and 18 trainer records. Totals: 121 area records, 827 item records, 533 trainer records. Working index 331 candidates, 210 without references, excluding private imports. Partial records for Route 9, Route 124, Route 209 and Lost Tower; Hoenn Route 111 denied access. Retained separate underwater locations, source-uncertain contest rewards, cave alternatives, and missing species/payout data. Schema and battle-stage validation passed in isolated JS; regression added but full Node CI and gameplay verification pending. No deployment or private assets committed.

## Checkpoint 0.227
- Added nine PokeMMO wiki references: Kanto Route 11 and Rock Tunnel, Johto Mahogany Town and Route 43, Hoenn Mossdeep City, Sinnoh Solaceon Town and Route 210, Unova Route 8 and Opelucid City. Added 59 item records and 59 trainer records. Totals: 130 area records, 886 item records, 592 trainer records. Working index 332 candidates, 202 without references, excluding private imports. Retained separate cave floors, story and seasonal gates, uncertain duplicate Joel identity, rival variants, and conflicting Battle House rematch information without scheduling it. Schema and battle-stage validation passed in isolated JS; regression added, full Node CI and gameplay verification pending. No deployment or private assets committed.

## Checkpoint 0.228
- Added six sourced PokeMMO area references: Johto Route 41, Kanto Routes 12 and 14, Unova Tubeline Bridge and Route 9, Hoenn Route 127. Totals: 136 area references, 900 item records, 625 trainer records. Working index 333 area candidates, 197 without a reference; private imports excluded. Route 9 and Route 127 explicitly partial. Kanto Route 25, Lake of Rage, Weather Institute and Sinnoh Route 215 area pages denied access. Investigated structured external datasets; no unapproved bulk data imported, since available datasets do not establish exact walkthrough content or reuse rights. Corrected a stale count assertion for the expanded Route 35 record. Executed route-tools tests in isolated JS using actual bundled route data: 31 passed, 20 skipped because separate JSON files or dependencies were not fetched, zero failures in executed tests. Full Node CI, exact coordinates and game verification pending. No deployment or private assets committed.

## Checkpoint 0.229
- Added four community reference records: Johto Route 44, Blackthorn City, Ice Path and Sinnoh Route 212. Added 47 item and 27 trainer records; totals 140 areas, 947 items, 652 trainers. Preserved cave floors, distinct north/south sections, alternate field access, disputed rematch gift identities and weekday/story restrictions. Hoenn Route 128, Kanto Route 15 and Unova Route 10 area pages blocked; not added. No private footage, source artwork or fabricated coordinates committed. Checked duplicate IDs, quantities, reward fields and full bundle JSON in isolated JavaScript; added filesystem regression, full Node CI and game verification pending. No deployment.

## Checkpoint 0.230
- Added Johto Route 45, Kanto Route 16, Sinnoh Route 213, Pastoria City and a partial Unova Route 11 reference. Added 42 item records and 29 trainer records, seven postgame rematch stages; totals 145 areas, 989 items, 681 trainers. Preserved one-way ledges, hidden items, HM access, hotel interiors, starter gifts and starter-dependent rival teams. Hoenn Route 125 blocked; Unova Route 11 item/trainer tables blocked after prose loaded. No invented species, coordinates or verified payout claims. Checked all route IDs, item quantities, trainer rewards in isolated JS; regression added, full Node CI and gameplay verification pending. No private footage, unapproved artwork or deployment.

## Checkpoint 0.231
- Added five area references: Johto Route 46, Kanto Route 17, Hoenn Route 126, Unova Route 18 and partial Village Bridge. Added 29 items and 26 trainers; totals 150 areas, 1018 items, 707 trainers. Preserved one-way ledges, bicycle gates, underwater sectors, duplicate distinct pickups, and current-dependent travel. Valor Lakefront inaccessible; Village Bridge tables inaccessible; Route 126 rematch stages not reviewed. Compacted generated bundle to one JSON record per line (860654 to 559180 characters including new records); canonical standalone JSON unchanged. Updated rebuild format and corrected integrity assertions to accept explicitly unknown item access (null) and optional revision URLs, still validating present URLs. Checked IDs, quantities, payouts and serialized bundle parity in isolated JS; filesystem regression added, full CI and gameplay verification pending. No deployment or private asset publication.

## Checkpoint 0.232
- Added Unova Route 10 and expanded existing Route 11 from user-supplied wiki PDF captures. Added net 10 items and 12 trainers; totals 151 areas, 1028 items, 719 trainers. Route 10 real table counted once; duplicate Fake table not treated as extra pickups. Added Cheren starter variants, separate waterfall access and Thalia source-listed rematch payout (team and timing unknown). Stable existing Protector ID retained. Encounter exports remain primary; gate table collapsed, ordinary trainer species not resolved from text. Six other screenshots were too narrow for reliable transcription. No raw images or PDFs committed. Updated previous Route 11 count regression and added dedicated reference regression. Full Node CI and gameplay verification pending; no deployment.

## Checkpoint 0.233
- Added Kanto Route 18, Hoenn Sootopolis City and Sinnoh Route 214: 13 new item records and 12 trainers. Totals 154 areas, 1041 items, 731 trainers. Preserved bike sector, Dive entrance, alternative trails, source gym leader conflict, missing payout and unknown Max Repel location. Unova Route 12 and Lake of Rage item section denied access; no placeholder areas added for them. Isolated JS validated unique route and trainer IDs, checkpoint IDs, quantities, rewards and serialized bundle parity. Added filesystem regression; full Node CI and game verification pending. No private assets or deployment.

## Checkpoint 0.234
- Integrated user-supplied desktop-view PDF for Hoenn Route 128, plus accessible Hoenn Route 129, Sinnoh Route 215, Unova Route 13 and Dark Cave wiki pages. Added 37 fixed item records, 32 trainers and six rematch stages. Totals 159 areas, 1078 fixed item records (library includes earlier repeatable rows), 763 trainers. Stored 35 random reward candidates in separate source metadata (not fixed objectives; UI display not implemented). Preserved cave sectors, directional ledges, underwater access, seasonal/morning caveats and source conflicts. Kanto Route 19 blocked by access-denied page. No sprite identities inferred, no source artwork or user PDF committed. Checked route and trainer IDs, checkpoint IDs, new quantities/payouts/levels and bundle parity; regression added; full Node CI and gameplay verification pending. No deployment.

## Checkpoint 0.235
- Transcribed eight supplied desktop-view wiki PDFs: six new area references (Kanto Routes 15 and 19, Unova Route 12, Hoenn Route 125, Valor Lakefront, Lake of Rage) and expanded Village Bridge and Hoenn Route 126 in place. Net 25 items, 39 ordinary trainers, three additional rematch stages and one distinct special encounter. Totals 165 areas, 1103 item records, 802 ordinary trainers. Preserved existing IDs. Lake of Rage Shiny Alpha Gyarados triple battle stored as source metadata, not an ordinary rematch; dedicated special encounter display pending. PDF sprite identities, seasonal icon interpretation, exact coordinates and encounter-table import remain pending; locally imported official encounter data remains primary. No PDFs or artwork committed. Validated unique IDs, levels, quantities, rewards and bundle JSON; updated earlier count regression and added new filesystem regression. Full Node CI/game verification pending. No deployment.

## Checkpoint 0.236
- Implemented Route Library displays for special storyline encounters and random reward pools, with source-listed rates, field access, stages, moves, abilities and unverified status. Added source coverage notices, trainer note fallback, unknown team and optional revision handling. Fixed route/item rendering for null access requirements; 104+ records may use unknown access (actual count reviewed in this batch: 112). Read-only metadata stays separate from completion and rematch timers. No new area records added in this checkpoint; existing 165 references preserved. Browser and full Node CI pending. No deployment.

## Checkpoint 0.237
- Added Kanto Route 20, Hoenn Route 130, Unova Route 14 and Sprout Tower from reviewed community wiki pages. Added 10 items and 26 trainers; totals 169 areas, 1113 item records, 828 trainers. Kept Seafoam crossing unresolved, waterfall access explicit and Sprout Tower floor-specific pickups; Elder Li named team and source-listed moves retained. Veilstone City access denied. Validated unique IDs, levels and bundle parity; filesystem regression added. Full CI and gameplay verification pending. No deployment or unapproved images.

## Checkpoint 0.238
- Added Hoenn Route 131, Burned Tower, Sinnoh Routes 216 and 217, and partial Unova Route 15. Added 29 item records and 28 trainers; totals 174 areas, 1142 items, 856 trainers. Preserved three Silver starter variants, separate tower floors, snow movement restrictions, healing lodge, Rock Climb item requirements, conditional Icicle Plate gift, multiple same-name pickups and trade reference. Kanto Routes 21, 23, 25, Hoenn Route 132 and Pacifidlog Town inaccessible; Route 15 item/trainer sections blocked. No invented coordinates or ordinary trainer species. Verified unique route and trainer IDs, reward and level ranges, serialized bundle parity; added regression. Full Node/browser/game testing pending. Main untouched; no deployment.

## Checkpoint 0.239
- Incorporated all seven supplied desktop wiki PDFs: six new area references (Kanto Routes 21, 23, 25; Hoenn Route 132 and Pacifidlog Town; Sinnoh Veilstone City) and expanded Unova Route 15 in place. Net 33 items and 33 ordinary trainer records; totals 180 areas, 1175 items, 889 trainers. Retained distinct story grunt IDs, one-way ocean currents, badge gates, optional Cut bypass, weekly friendship gifts and conflicting Rotom/Klang trade evidence. Route 21 encounter sections remain collapsed; imported official encounter export remains primary. Source sprites and exact tile positions not transcribed. No raw PDFs or artwork committed. Validated unique IDs, team levels, reward ranges and serialized bundle parity; updated earlier partial-coverage regression and added new regression. Full Node/browser/game testing pending. Main unchanged, no deployment.

## Checkpoint 0.240
- Added Hoenn Routes 133 and 134, Cinnabar Island, Acuity Lakefront and Snowpoint City; 7 items and 16 trainers. Totals 185 areas, 1182 items, 905 trainers. Expanded Route 21 sector reference from replacement PDF: 106 source encounter rows including 13 horde rows, north/south level ranges and lure species summarized, no changes to existing item/trainer IDs. Seasonal rates and full individual rows not imported; official local export remains primary. Completed the source-listed westbound current chain; actual current tile paths unresolved. Lacunosa Town access denied on repeat attempts. Validated IDs, payouts, quantities and JSON parity; regression added, full CI and gameplay pending. No raw PDF, artwork or deployment.

## Checkpoint 0.241
- Added seven references: Lacunosa Town (supplied PDF), Undella Bay, Dragon's Den, Lavender Town, Hoenn Route 122, partial Hoenn Route 123 and partial Undella Town. Added 11 item/gift records, 9 trainers and four random Sunday berry candidates outside the fixed objective count. Totals 192 areas, 1193 item/gift records, 914 trainers. Preserved Dragon Shrine quiz and conditional Dratini, Poké Flute, 12 Berry Master spots (no implemented daily gifts per source), seasonal Cynthia and Riches villa notes. Route 123 and Undella Town tables repeatedly access-denied; no invented rows. Undella Bay and Lavender Town recovered on retry. Checked IDs, rewards, quantities and serialized bundle parity; regression added. Full Node/browser/game testing pending. No PDFs, artwork or deployment.

## Checkpoint 0.242
- Expanded Undella Town and Hoenn Route 123 from supplied PDFs; added Kanto Routes 7 and 8, Sinnoh Route 218, Unova Route 17 and partial Hoenn Route 106. Net 28 items, 43 trainers; totals 197 areas, 1221 item records, 957 trainer records. Cynthia's six named opponents, moves, abilities and held items retained; stage unresolved, generic timer registration blocked by existing UI. Riches sequence finite per source, six later Route 123 rematch stages, Cut/Surf gates and separate duplicate pickups retained. Route 105 denied on retry, Route 106 trainer table blocked. No new coordinates, private PDFs, artwork or deployment. Validated IDs, quantities, levels, payouts and serialized parity; updated earlier count regression and added new regression. Full CI/browser/game verification pending.

## Checkpoint 0.243
- Expanded Route 106 and added Route 105 from supplied desktop PDFs. Added five further references: Granite Cave, Canalave City, partial Routes 107 and 108, partial Dewford Town. Net 14 item records, 14 trainers; totals 203 areas, 1235 items, 971 trainers. Six rematch stages for Andres and Elliot, separate cave floors, Mach Bike slopes, conditional letter delivery, boat and gym access, source encounter sector summaries. Source-only route 107 three initial trainer cards and Route 108 two visible pickups; remaining tables and Dewford item coverage blocked after retry. Canalave revision has no item or trainer tables; original-game event availability not assumed. No raw PDFs, artwork or deployment. Validated unique IDs, quantities, levels, rewards and bundle parity; updated prior regression and added new regression. Full Node/browser/game verification pending.

## Checkpoint 0.244
- Added seven references: Fuchsia City, partial Celadon City, both Saffron underground bypasses, partial Hoenn Route 109, Marvelous Bridge, Snowpoint Temple. Added 39 item/gift records and 5 trainers; totals 210 areas, 1274 item records, 976 trainers. Retained Tea and Gold Teeth story gates, 14 relative hidden-item descriptions, Seashore House reward, bridge phenomenon pool and contradictory Glinda rematch evidence (no timer), six temple floors and source warning that Regigigas is unavailable. Hoenn Routes 107/108 and Dewford remain blocked on retry; Saffron City blocked, Celadon item table and Route 109 remaining trainers inaccessible. No invented coordinates or raw artwork. Validated IDs, quantities, reward ranges and bundle JSON parity; added regression. Full Node/browser/game verification pending. No deployment.

## Checkpoint 0.245
- Integrated all six supplied PDFs: expanded Routes 107–109, Dewford Town and Celadon City; added Saffron City. Added Hoenn Route 112, partial Sinnoh Route 219 and Black City, correcting two existing White Forest connections to Black City with separate source references. Net 4 areas, 16 fixed/conditional item records, 27 trainers; totals 214 areas, 1290 items, 1003 trainers. Fourteen later rematch stages including 12 from supplied PDFs. Seashore House and offshore trainer sectors, conditional rooftop drink exchanges, Old Rod, Sludge Bomb after Norman, and Tea gates retained. Prismatic Pearl voluntary Shiny exchange kept outside completion objectives; exchange display not yet implemented (navigation note visible). No source artwork or raw PDFs committed. Route 111 repeatedly blocked; Route 219 item/trainer tables blocked on follow-up; Black City source stub. Validated unique IDs, retained old checkpoint IDs, quantities, payouts, levels and bundle JSON; updated two old aggregate regressions and added new regression. Full CI/browser/game verification pending. No deployment.

## Checkpoint 0.246
- Updated ten areas: Hoenn Route 111, Sinnoh Route 219, Hoenn Route 113, Hoenn Fallarbor Town, Hoenn Lavaridge Town, Sinnoh Route 220, Sinnoh Route 221, Johto Route 47, Sinnoh Resort Area, Unova Lostlorn Forest. Two supplied PDFs used; 9 new references, 39 net items and 42 net trainers, 15 later battle stages. Totals 223 area references, 1329 item records, 1045 trainer records. Preserved desert access, Winstrate sequence, ash workshop, cliff sectors and weekday restrictions. Route 220/221 item/trainer tables blocked; Route 48, Cliff Cave and Weather Institute denied. Route 16 already sourced, not overwritten. Species from sprite cards and exact coordinates unresolved; official local encounter export primary. Isolated JS ID, quantity, reward, level and serialized bundle validation passed; regression added and old partial-coverage assertion updated. Full Node/browser/game testing pending. No PDFs, artwork or deployment.

## Checkpoint 0.247
- Added ten Sinnoh area references: Routes 222–225, 227–228, 230, Sunyshore City, Celestic Town and Floaroma Meadow. 67 item records and 38 trainers; totals 233 areas, 1396 items, 1083 trainers. Routes 222/225/230 partial after tables blocked; 226/229, Fight Area, Survival Area and Johto Route 27 denied. Preserved Waterfall League access, Cyrus named team and moves, Lee weekday/rematch conflict, Honey gift quantity and distinct hidden Honey rows, unknown Big Pear identity, and rocky/bike sectors. Source prose National Pokédex gates not asserted as verified PokeMMO unlocks. No raw artwork or PDFs. Isolated JS uniqueness, quantities, rewards, level and serialized parity validated; added filesystem regression. Full Node/browser/game verification pending. No deployment.

## Checkpoint 0.248
- Integrated all ten supplied PDFs: expanded Sinnoh Routes 220, 221, 222, 225 and 230; added Routes 226 and 229, Fight Area, Johto Route 48 and Weather Institute. 5 new references, 62 net item/gift records and 58 trainers; totals 238 areas, 1458 items/gifts, 1141 trainers. All 30 numbered Sinnoh routes now represented. Retained existing IDs, Route 222 conflicting northwest pickup identity as one unresolved checkpoint, alternate Rock Smash or Surf, three rotating daily Level Item House reward identities (one per day), two-Nugget gift, distinct Aqua grunts by floor, named Flint/Volkner story multi-battle and Shelly teams. No exact coordinates, raw PDFs or artwork. Official local encounter export primary; no reconstructed seasonal rates. Isolated JS validation and serialization parity passed; updated earlier regression aggregates and added regression. Full Node/browser/game testing pending. No deployment.

## Checkpoint 0.249
- Added twelve area references including all three supplied PDFs (Johto Route 27, Cliff Cave, Survival Area) and nine public community pages: Johto Routes 26 and 28, Tohjo Falls, Safari Zone Gate, Cliff Edge Gate, Fiery Path, Jagged Pass, Fuego Ironworks and Stark Mountain. 23 item records, 28 trainer records and 14 later battle stages; totals 250 areas, 1481 items/gifts, 1169 trainers. All 23 numbered Johto routes now represented, in addition to all 30 Sinnoh routes. Preserved Barry's three named starter variants with move/ability/item metadata (species labels in existing variant format; detailed variant rendering not verified), one-time Sunday rule, cave floors, directional Acro Bike access, unknown Johto rematch status and Manford cross-page location conflict without duplicate objective. Trainer Hill denied; Tohjo Falls, Fuego Ironworks and Stark Mountain table follow-ups denied; Cliff Cave and Cliff Edge Gate source stubs. No raw assets or invented coordinates. Isolated JS validation and serialized parity passed; regression added. Full Node/browser/game tests pending. Main unchanged; no deployment.

## Checkpoint 0.250
- Added eleven landmarks: Ruins of Alph, Mt. Chimney, Old Chateau, Solaceon Ruins, Power Plant, Scorched Slab, Anville Town, Pokéathlon Dome, Moor of Icirrus, Shopping Mall Nine and Challenger's Cave. 56 item/gift records and 6 trainer records, plus eight separate random reward candidates; totals 261 areas, 1537 items/gifts and 1175 trainers. Preserved four chamber access conditions, Solaceon staircase sequence, distinct floors, seasonal ice and pickup restrictions, and source-listed unimplemented Pokéathlon. Mt. Chimney, Anville Town, Shopping Mall Nine and Challenger's Cave follow-up tables blocked; Pokéathlon source stub. Ancient Tomb, Amity Square, Frontier Access and Desert Resort denied, no records invented. Old Chateau Rotom event and Anville repeat rewards kept as reference notes, no unverified completion objectives added for those events. All 130 primary numbered routes retained; no raw art, invented coordinates, main update or deployment. Isolated JS validation and serialized parity passed; regression added. Full Node/browser/game tests pending.

## Checkpoint 0.251
- Integrated four supplied PDFs: Trainer Hill (new reference), Tohjo Falls, Fuego Ironworks, and Stark Mountain (expanded). Added Amity Square, Frontier Access, Desert Resort, Seafoam Islands, Lake Valor, Lake Acuity, Glitter Lighthouse and Shoal Cave using public community pages. 12 area updates: 9 new references, 73 net item/gift records, 39 trainers. Totals 270 references, 1610 item/gift records, 1214 trainers. Trainer Hill challenge unimplemented; shop inventory not fixed pickups. Fuego four-shard exchange and Shoal Shell Bell voluntary exchange separate from fixed objectives; exchange display not verified. Stark Mountain PDF clipped at Skylar heading; 22 pickups and 13 complete trainer cards retained, commanders/later battles missing; follow-up page denied. Glitter Lighthouse last section denied; nine visible cards retained. Ancient Tomb and Maniac Tunnel denied. Cumulative Strength/Rock Smash requirements, distinct cave floors, tide-dependent pickups, story gates, Saturn named team retained. No invented coordinates or assets. Isolated JS validation and serialized parity passed; updated previous aggregate regression and added filesystem regression. Full Node/browser/game tests pending. Main unchanged, no deployment.

## Checkpoint 0.252
- Reviewed ten supplied PDFs; updated nine existing records (four materially expanded, two shop catalogs, two confirmations and one clipped-source status). Ancient Tomb PDF empty; no content invented. Added Maniac Tunnel, Hallowed Tower and Mirage Tower from public wiki. 12 references updated, 3 new, 18 net pickups and 18 trainers; four later stages. Totals 273 areas, 1628 items/gifts, 1232 trainers. Mt. Chimney named teams and visits, Challenger's Cave 36 phenomenon candidates, Anville ten reward candidates and three conditional trades, Shopping Mall Nine floor stock and TM catalog, badge-gated Frontier stock. Shop/exchange display unverified; no shop stock counted as fixed loot. Both Stark Mountain PDFs stop at Skylar. Mirage Tower table blocked. Isolated ID/level and parity validation passed; regression added and previous aggregate updated. Full Node/browser/game testing pending. No art, main change or deployment.

## Checkpoint 0.253
- Added eleven references: Mt. Coronet, Mt. Mortar, Mt. Pyre, Abandoned Ship, Giant Chasm, Cerulean Cave, Bell Tower, Whirl Islands, Wayward Cave, Bellchime Trail, Spring Path. 145 net item/gift records, 36 trainer records, 10 later battle stages; totals 284 areas, 1773 items/gifts, 1268 trainers. Mt. Coronet overlapping summary not duplicated; unmatched summary entries and floor-wide gates pending reconciliation. Abandoned Ship key chain inferred from listed rooms; verify door mechanics and sector Dive gates. Mt. Mortar malformed Iron location retained. Bell Tower, Whirl Islands, Wayward Cave and Bellchime Trail detailed tables blocked; Iron Island page denied. Giant Chasm dust-cloud pool separate. Generic HM template not treated as actual requirements. No artwork, invented coordinates or deployment. Isolated ID, level, quantity and serialization validation passed; filesystem regression added; full Node/browser/game tests pending.

## Checkpoint 0.254
- Reviewed ten supplied PDFs. Added Silph Co. and Team Rocket HQ; expanded Bell Tower and Mirage Tower, updated Whirl Islands stub, compared Abandoned Ship, Mt. Mortar and Mt. Pyre, and expanded navigation notes for clipped Mt. Coronet and Giant Chasm. 10 updates, 2 new areas, 57 item rows, 53 battle objectives. Totals 286 areas, 1830 items/gifts, 1321 trainers. Mirage Tower uses existing choiceGroup logic. Bell Tower phases one objective, phase display unverified; Silph prose count 31 vs 32 visible records; Ariana partner grouped pending gameplay verification. Card Key gate and boss UI need tests. Mt. Coronet/Giant Chasm clipped before items; Mt. Mortar/Mt. Pyre clipped in trainers. Whirl Islands stub lacks item/battle sections. Preserved existing IDs. Isolated ID/quantity/reward/level/parity checks passed; added regression and adjusted old aggregate. Full Node/browser/game tests pending. No art, main change or deployment.

## Checkpoint 0.255
- Two supplied PDFs processed. Glitter Lighthouse: all nine existing trainer cards confirmed, corrected Lass Connie from three to two level-26 slots, no rematches listed; complete wiki page lacks item table. Iron Island: added ship access from Canalave, seven encounter-sector references, lure/horde notes, no fabricated pickups or battle cards. Source infobox self-connection ignored in favor of explicit prose. Existing checklist IDs retained. Totals 287 areas, 1830 item/gift records, 1321 battle records. Recovered oversized browser bundle through GitHub blob interface and independently verified parity of all ten checkpoint 0.254 files. Isolated structural and serialization checks passed, added regression; full Node/browser/in-game testing not run. No raw art, main changes or deployment.

## Checkpoint 0.256
- Added three Victory Road references (Johto, Hoenn, Unova), 34 fixed/hidden pickups and 26 battle records. Totals 290 areas, 1864 item/gift records, 1347 battle records. Retained Silver starter-dependent rosters, Wally named team, cave floors, Hoenn field gates and Unova one-way slope behavior. Cheren postgame daily rematch remains source note until complete roster and recurrence verification; no timer inferred. Kanto detailed table and Sinnoh page inaccessible. Added running OWNER-EVIDENCE-QUEUE.md. Isolated ID and serialization checks passed; regression added, full Node/browser/game tests not run. No art, main changes or deployment.

## Checkpoint 0.257
- Added eight landmark references: Pokémon Mansion, S.S. Anne, Relic Castle, Abundant Shrine, Pokémon Tower, New Mauville, Cave of Origin, Seafloor Cavern. Net 48 item/gift rows and 44 battle records; totals 298 areas, 1912 items/gifts, 1391 battles. Preserved fossil alternatives, distinct cabin pickups, Gary variants, statue and sand-drop navigation, generator story gate and Seafloor HM restrictions. Existing city rewards not duplicated. Pokémon Tower and New Mauville partial; P2 Laboratory and Ever Grande denied; Seafloor later notable trainers blocked; Cave of Origin lacks item heading. Evidence queue updated. Isolated ID, level, quantity and serialization checks passed; regression added. Full Node/browser/game testing pending. No raw assets, main change or deployment.

## Checkpoint 0.258
- Added twelve landmark references: Rocket Game Corner, Goldenrod Tunnel, Magma Hideout, Aqua Hideout, Desert Underpass, Sealed Chamber, Artisan Cave, Great Marsh, Lake Verity, Verity Lakefront, Global Terminal, Moomoo Farm. Net 38 item/gift rows and 55 battle records; totals 310 areas, 1950 items/gifts, 1446 battles. Preserved source-listed boss teams, Silver variants, hideout warps, key gates, tunnel switches and shop schedules as unverified notes. Avoided duplicate Goldenrod Fashion Case and Route 39 farm pickups; conditional second fossil retained as note pending cross-area choice logic. Source conflict at Verity Lakefront and potential Magma entrance guard overlap flagged. Goldenrod Radio Tower and Sky Pillar denied; four detail follow-ups blocked; Global Terminal/Moomoo Farm stubs. Added evidence queue entries. Isolated ID, level, reward, quantity, variant and serialization validation passed; regression added; full Node/browser/game testing pending. No raw art, main change or deployment.

## Checkpoint 0.259
- Added 16 source-backed references: Kanto Safari Zone, Johto Indigo Plateau, Johto Safari Zone, Johto Battle Frontier, Johto Mt. Silver, Hoenn Battle Frontier, Unova Pokémon League, Sinnoh Pokémon League, Sinnoh Pokémon Mansion, Sinnoh Trophy Garden, Sinnoh Sendoff Spring, Kanto Four Island, Kanto Icefall Cave, Kanto Rocket Warehouse, Kanto Altering Cave, Hoenn Altering Cave (Hoenn). 30 new item rows and 14 new battle records; totals 326 areas, 1980 item/gift records, 1460 battle records. Partial League rosters intentionally marked incomplete; Johto initial five named rosters captured, Unova three complete rosters, Sinnoh Barry variants pending. No invented fixed loot or coordinates. Added consolidated 44-link evidence collection list and corrected 333 planning target: Sevii index includes 39 pages and other physical area links; no claim of 100% coverage. Site access denied for several detailed sections. Isolated ID, level, reward and serialized parity checks passed; regression added, full Node/browser/game tests not run. Main unchanged; no raw assets or deployment.

## Checkpoint 0.260
- Reviewed ten replacement owner PDFs; all matched existing areas. Added source layout labels for 9 locations, 68 labeled panels; these are references, not reconstructed geometry. Updated source evidence status for all ten. Complete Whirl Islands page is a stub with no item/trainer tables; moved to in-game queue. Mt. Coronet and Giant Chasm still end before items; Mt. Mortar cuts during first two trainer cards; Mt. Pyre now confirms all initial and three later cards, Valerie postgame still clipped. Prior objectives preserved byte-for-byte in JSON; 326 areas, 1980 item/gift and 1460 battle records unchanged. Isolated serialization and objective-preservation checks passed; regression added, full Node/browser/game testing pending. No raw PDFs, artwork, main changes or deployment.

## Checkpoint 0.261
- Processed all four supplied Sevii PDFs. Added Berry Forest, Six Island and Seven Island; expanded Rocket Warehouse. Net 3 areas, 18 item rows and 1 battle record. Totals 329 areas, 1998 item/gift records, 1461 battle records. Berry Forest 17 rows including 14 berries; no guessed reset interval, source-labeled hidden Iapapa gift and Silver Powder Surf/Cut gates retained. Rocket Warehouse three grunts and three named boss cards, corrected third grunt from three to two level-49 slots, both admin details and Gideon five-slot roster including distinct Electrode entries; no new rematch timer inferred. Six/Seven town pages source stubs, in-game gaps remain. All four queue links marked received; 39 open. Isolated ID, level, reward and bundle consistency checks passed; regression added and prior aggregate updated. Full Node/browser/game testing pending. No raw PDF or artwork committed; main unchanged; no deployment.

## Checkpoint 0.262
- Corrected owner collection workflow: receipt counts independently of source completeness. Five PDFs reviewed; Wayward Cave 15 new pickups, Bellchime Trail hidden-item and Morty notes, Stark Mountain layout and missing-card status. Ancient Tomb empty and Whirl Islands complete stub; no duplicate requests. Four earlier clipped uploads likewise marked received. 31 of original 44 links remain unmarked received, not a complete area target. Totals 329 areas, 2013 items/gifts, 1461 battle records. Structural serialization check passed; regression added; full tests not run. Main unchanged, no deployment.

## Checkpoint 0.263
- Ten complete owner PDFs covering six locations; three new references (Sinnoh Victory Road, P2 Laboratory, Ever Grande City), expanded Pokémon Tower/New Mauville/Seafloor Cavern. Totals 332 areas, 2058 items, 1508 battle records. Sinnoh Victory Road 28 items and 28 cards, six encounter sectors from four floor subpages; no duplicate areas. Pokémon Tower ten items and 17 battles including Gary variants; New Mauville five pickups; P2 two items and Nathan; Archie five named slots. Source listed gates and missing details flagged; no invented coordinates or recurrence. All six cleared from owner queue, 25 of original 44 unmarked received. Structural consistency checks passed; regression added and prior regression totals adjusted. Full Node/browser/game tests not run; main unchanged, no deployment.

## Checkpoint 0.264
- All ten owner PDFs marked received. Added five area references; updated five. Added 19 item rows and 38 battle records. Totals 337 areas, 2077 items/gifts, 1546 battles. Kanto Victory Road 11 items/12 trainers; Radio Tower 16 trainers including four named executives; Indigo Plateau five named first-battle rosters and three Gary variants; Artisan Cave six items; Lake Verity two items and five cards. Mt. Silver pair and Great Marsh clipped; source gaps separate from receipt. Sky Pillar/Sealed Chamber complete stubs. No raw PDFs, art, main change or deployment. Structural duplicate/level/reward and serialization checks passed; regression added, full Node/browser/game tests pending. 15 of original 44 links remain unmarked received.

## Checkpoint 0.265
- Ten owner PDFs processed; all ten marked received, five original requests left. Seven new area references; existing Sinnoh/Unova Leagues, Sunyshore City and Route 127 updated. 6 new pickups and 13 trainer roster records. Totals 344 area references, 2083 items/gifts, 1559 battle roster records. Sinnoh League six named rosters including Barry variants; Unova Caitlin completes initial Elite Four species/levels; Alder linked only. N's Castle five pickups and two full trainer rosters; Zekrom story encounter separate. Spear Pillar two grunts and commander pair (one multi battle). Underwater nine source rows referenced without duplicating existing objectives; one new Route 127 pickup. Vista Lighthouse redirect handled in city. No inferred functionality for transfer lab or stub locations. Structural ID/level/variant and serialized consistency checks passed; regression added, full Node/browser/game tests pending. No main change, raw assets or deployment.

## Checkpoint 0.266
- Final five PDFs received, all 44 original requests cleared. Four new references, six pickups and five trainer records; totals 348 areas, 2089 items/gifts, 1564 trainer records. Pal Park unavailable per source; Frontier empty stub. Four PDFs visually reviewed, 14 panels/overviews (11 Mt. Ember) with independent visual evidence and UI display. No reconstructed tile grid or raw artwork published. Added detailed trainer roster cards with local confirmed sprite, imported types, moves, abilities and held items where known. Variants/stages expandable. JS parse and structural serialization checks passed; full Node/browser/game tests pending. Main unchanged, no deployment.

## Checkpoint 0.267
- Reviewed 94 embedded visual panels across 13 existing locations; per-panel source image bounds and independent observations, plus ten image-space candidate landmarks for Mirage Tower 4F and Silph Co. 1F. No source pixels committed or game coordinates inferred. Route Library per-panel expansion and candidate diagram; trainer move cards with local imported type details. Data bundle consistency and JS syntax checks passed; browser/game tests pending. All area, item and trainer counts unchanged. Main untouched, no deployment.

### Checkpoint 0.267a
- Corrected an initial move-card insertion that did not take effect. Replaced the renderer directly; syntax and isolated rendering assertions passed for imported move types, missing types, missing species, held items and abilities. Full browser testing remains pending.

## Checkpoint 0.268
- Visually reviewed 10 additional supplied PDF overviews (Undella, Lacunosa, Celadon, Saffron, Dewford and Hoenn Routes 105–109). Added terrain and directional observations without inventing scale, collision or portal coordinates; 118 total reviewed panels/overviews. All 348 area records and their existing item/trainer objectives retained. Bundle structure and replacement parity checked; regression added. Full Node/browser/game testing pending. No raw PDFs, map artwork, main change or deployment.

## Checkpoint 0.269
- Targeted owner footage queue: exact 1-based row/column spans for each connected atlas review group (rather than rectangles containing unrelated tiles), map identity and grid revision, readable TXT and JSON export, evidence-first instructions by gap type. Route Library adds source landmark requests and TXT export for the ten previously recorded candidate landmarks on Silph Co. 1F and Mirage Tower 4F; pixel positions never treated as game tiles. Added regression for irregular tile groups and invalid landmark bounds. No area/objective counts changed, no raw footage or artwork, main unchanged, no deployment. Full Node/browser/game testing pending.

## Checkpoint 0.270
- Owner capture plan scoped to Unova, six badges, Icirrus City. Seven landmark-level candidate requests across Icirrus Gym/city, Twist Mountain, Route 7 and Celestial Tower; later areas deferred for owner footage only. No invented tile coordinates; optional access and seasonal conditions remain unverified. Documentation only; no runtime data or code changes. Checkpoint 0.269 CI: syntax and new capture tests passed; 343 passed, 3 preexisting route assertions failed, browser run skipped. Main unchanged, no deployment.

## Checkpoint 0.271
- Corrected three stale route test assertions after auditing actual data: alternate Petalburg-to-Rustboro source chain exists while a restricted direct-only graph remains blocked; Wayward Cave later added 15 pickups (172 aggregate); five trainer cards are Lake Verity, not Mt. Silver base. No underlying route records edited. Added seven source-relative owner footage requests in Route Library with manual per-profile evidence status, area shortcuts and readable export. Receipt does not imply verification; no coordinates or game progress altered. Added two focused regression tests. CI/browser results pending. Main unchanged, no deployment.

## Checkpoint 0.272
- Reviewed five owner recordings using sampled frames and denser targeted frames; 4 existing Unova areas updated with source-relative gameplay observations and transition evidence. Icirrus Gym three ice puzzle sections and leader platform sequence; Brycen five-slot story roster with partial observed moves; Frost Breath reward and seventh badge confirmed. New totals 348 areas, 2090 items, 1565 trainers; 118 PDF panels unchanged. Added Route Library gameplay evidence display and regression, no tile geometry inferred. No raw footage or personal details committed. Previous checkpoint 0.271 full CI passed; new workflow pending. Main unchanged; no deployment.

## Checkpoint 0.273
- Added directed recorded-section navigator to Route Library for areas with reviewed gameplay transitions, with clip/time references, explicit no-reverse inference, and opt-in post-battle transition filter. Four new tests cover gym sequence, tower sequence, receipt notes and malformed edges. Added seven source receipt notes to existing Unova capture requests without automatically changing local statuses. No new raw video review or tile geometry inferred. Previous checkpoint 0.272 full CI passed. Current CI pending. Main unchanged, no deployment.

## Checkpoint 0.274
- Reviewed 443-second sixth Unova recording at 10-second intervals and denser 2–3-second targeted samples. Dragonspiral Tower Outside/Entry/bridge/eastern shore observed; Old Gateau quantity and source floor discrepancy resolved with HUD evidence; existing Jesse initial two-slot roster enriched with five observed moves (Vanillish Water Pulse; Galvantula Thunder, Volt Switch, Signal Beam, Giga Drain). Defeat observed; no victory, payout or completion inferred. Section navigator carries observed Surf access label; no tile coordinates or reverse links invented. Two targeted recording requests added, one received exterior and one pending interior. Totals unchanged. Prior 0.273 CI passed. New tests pending. No raw footage, private data, main changes or deployment.

## Checkpoint 0.275
- Reviewed two more recordings (524s and 458.65s; sampled 10s frames plus targeted detail). Dragonspiral Entry and 1F–4F, raised pillars, ledge puzzle and upper platform. TM Embargo and Shiny Stone quantities confirmed. Jamie initial 3-slot roster and five 4F Plasma battles documented. Three identical single-slot source IDs retained as a separate observed roster group, two uniquely matched by floor/slot levels, no duplicate objectives. Added observed return Surf and floor transitions, partial receipt note and grouped roster display. No 5F/6F evidence, exact tile geometry or player progress inferred. Counts unchanged. 0.274 full CI passed; current tests pending. No raw videos or personal data, main unchanged, no deployment.

## Checkpoint 0.276
- Recorded section navigator now supports optional field-move filtering, explicit blocked-access diagnostics and post-battle alternative hints; searches alternate recorded sequences before reporting a missing HM. Added per-area timestamped transition-calibration checklist and TXT export, existing footage first. Four regressions cover actual Dragonspiral Surf and land routes, post-battle gating, timestamp targets and alternate path selection. No new footage or tile geometry analyzed this turn; all source records unchanged. Prior 0.275 full automated workflow passed; current tests pending. Main unchanged; no deployment.

## Checkpoint 0.277
- Added reviewed straight same-grid ice slide and single-ledge trajectories to Atlas cross-map navigation. Requires confirmed marked endpoints, exact intermediate tile sequence, matching terrain and grid revision, evidence reference/timestamps, state-independent confirmation. Integrates with existing directed special links, rejects stale terrain and retains conservative encounter/trainer avoidance. Crossing output includes reviewed tile list; unsupported turning/state-dependent puzzles remain unresolved. Four regression tests; no actual gameplay tiles calibrated this turn. Prior 0.276 CI passed; new tests pending. Main unchanged; no deployment.

## Checkpoint 0.278
- Sampled and targeted review of recordings 9–10 (192.6s and 579.2s). Dragonspiral 5F–7F, four 6F story battles, summit and exterior story return observed. Two Stardust, Revive, Elixir quantities recorded; duplicate source IDs preserved as grouped rosters. Three directed transitions added, 4F→5F left unresolved because clip starts on 5F. Owner does not retain phone footage; preservation limitations explicit in UI/data and recording plan. No raw video, screenshots, private identifiers, tile guesses or automatic progression committed. Existing counts unchanged. Prior 0.277 full CI passed; new tests pending. Main unchanged, no deployment.

## Checkpoint 0.279
- Added compact data-only gameplay evidence archive export from Route Library, all reviewed areas or selected area. Preserves sanitized clip references, reviewed observations and directional transitions, grouped trainer rosters, source item/trainer references, review targets and provenance. Explicit numbered-floor gap audit identifies Dragonspiral 4F→5F without inventing a link. Export excludes raw media, local player completion and profile data; item/trainer source records retain their uncertainty. Three regressions. Previous checkpoint 0.278 full workflow passed; current tests pending. No new calibrated game tiles or source records added; main unchanged, no deployment.

## Checkpoint 0.280
- Larger combined batch: re-reviewed retained frames for Dragonspiral 3F/5F and Icirrus Gym. Added one 6×2 local surface candidate, two approximate marked positions, and three timestamped landmark sequences (40 sampled observations). Candidate surface has no global floor origin or collision status. Added private reviewed puzzle-state graph to Interior layouts with position/configuration/story-phase isolation and explicit directional actions; no auto-inferred Icirrus puzzle solution. Added local grid and landmark sequence display and archive support; tightened trajectory backup validation. Four regression tests. 0.279 full CI passed; current tests pending. Counts unchanged, no raw images or personal details, no main change or deployment.

## Checkpoint 0.281
- Reopened original retained U-video-8 frames 24s and 36s; perspective-corrected five separate 3F surface candidates with visually inspected tile divisions (three 3×1 strips, 4×2 west platform, 6×2 Shiny Stone platform; 29 candidate tiles). Four additional surfaces, one approximate player position; no inferred inter-platform jumps or global floor origin. Added private exact-frame import in Map atlas: verified source frame dimensions, selected quadrilateral rectification at 48 px/tile, unknown-only draft grid, separate provenance and candidate notes, duplicate guard and backup validation. No raw media committed. Three new regression tests; updated archive count. 0.280 full CI passed; current workflow pending. Main unchanged, no deployment.

## Checkpoint 0.282
- Candidate surface draft item promotion: select reviewed item object and same-area/floor source ID; require manually confirmed traversable interaction tile within one cell of candidate, reject duplicates, retain evidence revision and terrain, do not mark collected. Stale terrain or grid invalidates mapped objective. Added directed inter-surface jumps with distinct same-floor candidate identities, reviewed endpoints, direction and clip interval; state-dependent moves excluded; no automatic reverse links. Backup metadata validation and three regression tests. No new footage review, confirmed game tiles or actual jump links established in this batch. Previous 0.281 CI passed; current tests pending. Main unchanged, no deployment.

## Checkpoint 0.283
- Reopened original clip 8 ending, sampled 428.6–458.1s. Direct Dragon Fang pickup at 448.6s and 5F HUD at 456.6s resolve two previously missed facts. Added forward 4F upper platform→5F edge; full section-level 1F–7F sequence now recorded; no portal tiles or reverse path inferred. Corrected stale coverage/receipt notes. Added local surface readiness audit and TXT export with exact local unknown tile spans, invalid/duplicate/revised draft warnings, classified tile counts and stale crossing/item checks. Three new regressions plus updated earlier assertions. Prior 0.282 full CI passed; current tests pending. No raw media published, main unchanged, no deployment.

## Checkpoint 0.284
- Added distinct unresolved sand-trap center/rim terrain and exact recorded one-way sand drop between reviewed consecutive basement floors. Drops require adjacent trigger, confirmed safe endpoints, timestamps, direction and matching revisions; conservative encounter/trainer avoidance, no inferred reverse or ordinary sand path. Atlas form, route directions and backup validation integrated. Added six next-story candidate review targets (Route 4, Desert Resort, Relic Castle), keeping postgame deferred and first nine received capture requests separate. Reopened supplied Desert Resort PDF page 1 (text confirms entry and inner sectors, deep sand, northern castle entrance and western exit tower; overview too small for tile calibration). No Relic Castle gameplay reviewed or actual drop claimed. Four regression tests. 0.283 full CI passed; new tests pending. Main unchanged, no deployment.

## Checkpoint 0.285
- No new recording received; re-opened original 121.8s U-video-4 and reviewed 55 half-second samples across 12–20s, 40–48s and 90–100s. Established two local guide rotation events while on red switch (sections A/C), and one approach with no distinct settled orientation change established (B). Added 17 timestamped detail observations in three puzzle episodes plus three general observation rows. Screen-relative guide arms and phase recorded; no cardinal movement, full switch configuration, collision or puzzle solution inferred. Route Library renders local before/after diagrams and includes validated episodes in existing evidence archive. No additional route edges or completion records. Two regression tests. Prior 0.284 CI passed; current workflow pending. Main unchanged, no deployment, no raw media published.

## Checkpoint 0.286
- Reopened original gym video. Reviewed 76 additional samples at quarter-second (16.5–20s) and half-second (46–60s, 95.5–111s) intervals. Later B rotation observed 51.5–54s; earlier B approach remains unresolved. Added six rotation detail observations and five sampled movement episodes with 38 landmarks. Route Library displays and archives validated movement episodes, no inferred input, global tiles or routing. Three new regressions and updated 0.285 assertions. Previous CI passed; new tests pending. Main unchanged; no deployment or raw media publication.

## Checkpoint 0.287
- Added five-region Route Library evidence review dashboard across the 348 existing area records. Separately counts reviewed gameplay, reviewed visual references, layout labels and no visual record; groups unknown item quantity/identity/access, trainer rosters/levels/rewards/rematch status, directional connections and missing source revisions. Empty item/trainer source lists are informational, not proof of missing content. Region/category/search filters, 15-area pagination, exact area links, sanitized data-only JSON and readable source-first TXT checklist export. No change to route counts, source objectives, map tiles, personal progress, or capture queue. Isolated JavaScript checks and actual execution against four fetched route records passed; six Node regression tests added, full automated workflow and physical browser/device validation pending. Main unchanged; no raw media or deployment.

## Checkpoint 0.288
- Expanded private Map atlas walkthrough objective review to all existing checkpoints with regional, name/location/floor, item/trainer, map status and independent completion filters; 20-record pagination, source links and private TXT export. Exact area names and explicit candidate-surface route IDs provide local map hints, with separately labeled exact, different or unknown floor matches; no automatic association or tile promotion. Route Library Find on map now displays local candidate maps when no valid linked marker exists. Reachability uses stable objective keys instead of list indices and supports paginated reviewed objectives; reports timed obstacle expiry and invalidates displayed snapshots after changed map identity or graph inputs. Five new regression cases executed successfully using isolated JavaScript module evaluation and assertion harness; UI syntax parsed. Full Node and browser workflows not verified in this turn. No new areas, raw media, completion updates, deployment or main changes.

## Checkpoint 0.289
- Improved official export loading and recovery. Distinguishes loading, empty snapshots and database read failures on official Dex, inventory, encounters and linked reference; failed reads can be retried explicitly. Prevents out-of-order profile reads and stale failures from replacing a newer snapshot, refreshes dependent screens, removes duplicate linked-reference refresh rendering, and resets Dex pagination on search. Existing imports and progress storage unchanged. This addresses plausible causes of an empty display, not a confirmed device-specific diagnosis.
- Updated beta build label from 0.228 to 0.289; current results are isolated by build, legacy results retained separately. Grouped 37 existing checks into PC startup/data, companion tools, and mobile/gameplay evidence; added status and keyword filters and current-build-only feedback export. Updated local launch and mobile verification documentation. No PC availability is required for independent development.
- Seven targeted cases (five beta tests and two official-read tests) passed using an isolated JavaScript assertion harness; inline script and affected UI syntax parsed. Full Node/Chromium workflow and physical device testing not verified. No new gameplay observations, raw game assets, main changes or Railway deployment.

## Checkpoint 0.290
- Added separate low-investment storyline build preview from official species/move exports and optional owned individual. User supplies level target or badge cap. Prioritizes retained moves and listed future level-up opportunities; earlier relearning and other acquisition methods remain conditional and opt-in. Above-level-only moves excluded. Shows current, level-only and EV-target stat projections while preserving current nature and IVs; draft EV targets transferable without modifying game data. Heuristic recommendations, no battle outcome or move-access certification.
- Added shared EV encounter filters for region, exact horde size (single, 3x, 5x or both), season policy, method, and maximum listed level. Exact-yield combinations, time estimates and combined itinerary now share eligibility filtering; all-season reference mode explicitly uncertain. Existing pure-yield and horde-composition assumptions retained.
- Five new regression cases and 13 existing planner cases passed isolated JS assertion harness after correcting known-move priority; UI syntax parsed. Full Node/Chromium CI and real device/game verification pending. Beta build label and launch docs synchronized to 0.290. No raw media, new gameplay evidence, main change or deployment.

## Checkpoint 0.291
- Added farming cash funding forecast with starting bankroll, reserve, delayed sale receipts, minimum balance, required starting cash, first shortfall, pending proceeds and chronological transaction review. Expenses precede same-hour sales conservatively; all entered other costs paid at start. Funding is a warning, not automatic cancellation of planned cycles.
- Four user-configured yield/seed-recovery/market downside scenarios rerun chronological seed and cash simulation, cap extraction to available modeled berries, and optionally reserve the larger baseline/combined external seed requirement via the existing farming supply request. Shared stock copy now uses current linked build/EV supply requests and warns about unresolved requests. No live prices or loss probabilities inferred.
- Rotation calendar excludes completed appointments via shared reservation logic. Actual crop-care inspection, harvest and profitability estimates use action-specific visit durations, and crop-care calendar entries reserve those durations. No new crop mechanics or observations claimed.
- Six new regression cases and ten existing rotation/care cases passed isolated JavaScript execution; affected UI syntax parsed. Full Node/browser/device tests not verified. Updated beta labels/docs to 0.291. Main unchanged, no deployment or raw media.

## Checkpoint 0.292
- Saved breeding projects now support explicit local reservations for outstanding owned parents and manually reviewed market listings. Alternatives remain unreserved by default. Reservations exclude candidates from fresh searches, follow confirmed intermediate offspring and retain a matching base offspring until planned evolution is recorded. Completed consumption stays distinct from reservations; releasing a plan does not undo actual breeding history. Duplicate listing use across completed projects is rejected even if different actual parent IDs are entered.
- Linked breeding supply requests recalculate from current project progress, prefer explicitly reserved projects, then started projects, and exclude overlapping or consumed-parent alternatives with warnings. Actual project records are saved before supply refresh; an unavailable item catalog no longer blocks recording an actual step. No actual stock or Pokémon is changed by these planning operations.
- Six new and 17 existing optimizer/supply regression cases passed isolated JavaScript module execution; affected UI syntax parsed. Browser workflow, device behavior and actual mechanics not verified. Updated beta labels and documentation. No main change, deployment, gameplay observations or raw assets.
