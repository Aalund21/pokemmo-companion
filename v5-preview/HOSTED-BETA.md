# Hosted beta preparation — not deployed

This static service hosts the existing local-first v5 app only. Imported exports, logs, sprites, maps and profiles stay in the user's browser. No account database, cross-device sync, push notification service or game monitoring is enabled. Shared beta HTTP Basic credentials are an access gate, NOT individual user authentication. Public GitHub source is not made private by this gate.

## Local equivalent
Run `node beta-server.cjs` from v5-preview (Node 22 recommended); open http://127.0.0.1:8765. Existing Python launcher remains supported. CI browser smoke tests use this exact server.

## Railway setup (only after owner approval)
- New isolated service from development branch v5-development, root directory /v5-preview, Dockerfile builder.
- Set a unique randomly generated BETA_PASSWORD (at least 20 characters) in Railway variables; optionally BETA_USERNAME (default beta). Never commit credentials. HOST=0.0.0.0 is set by Dockerfile; PORT comes from Railway or defaults to 8080.
- Healthcheck path /healthz. Enable Wait for CI in Railway if available for the connected repository. Verify configuration in dashboard; no project or deployment has been created by this commit.
- Use Railway HTTPS domain only. Do not share or publish credentials. Rotate the shared password if exposed. Shared access gate is not appropriate for public community accounts.
- Verify /healthz, 401 without credentials, access with authorized credentials, desktop/mobile navigation, and persistence with synthetic data. No actual player data in hosted test fixtures.

## Migration
Localhost and Railway are different browser origins. Export the encrypted trainer backup and separately retain original game exports and private atlas backup. Reimport original private assets locally in the hosted browser. Do not erase localhost data until migrated counts and progress are independently checked. No automatic upload or cross-device synchronization.

## Limits
No server-side game data, no uploads, no server-side user storage. The health endpoint is public and exposes only "ok". The app remains network-disabled by CSP. The server serves only index.html, v5 JavaScript and two icon files; docs and tests are excluded. Railway billing and live TLS/security behavior still require verification on an actual deployment.

## Private four-region map delivery (candidate)
The authenticated map viewer can load a pinned four-region preview from `/api/private-region-pack/v69` if the owner-authorized private object `four_region_v69.html` is provisioned in the existing map bucket. Required length: 19,622,499 bytes; SHA-256: `6bf0cf7dad4d2379f6f9ebd661c55a587b6f6c8d1221d41bbea29c58a8447d40`. Do not add the object to Git or a public bucket. A local authenticated test can instead use an absolute `BETA_REGION_PACK` path with bucket config disabled. The browser verifies the bytes again before using the existing sandbox; saved local previews and manual fallback remain supported. This is one lazy-loaded package for Kanto, Johto, Hoenn and Sinnoh, not four separately fetched archives. Missing or invalid storage must produce an explicit fallback, not a populated-map claim. Verify clean-browser entry into all four regions, auth denial, failure behavior and current egress limits before release. No permission to publish artwork is implied.

If v69 cannot be recovered, the independently verified v30 fallback object `four_region_v30.html` may be provisioned privately (15,097,383 bytes; SHA-256 `aaa52909e2f51cb82157bc958b38f3de2d7bac5603b19d3215f8b93b175dda48`). This is explicitly labeled as an older revision in the viewer; v69 remains preferred for hosted requests. Local test equivalent: `BETA_REGION_FALLBACK_PACK` with an absolute path. Do not substitute v30 under the v69 object key.

## Incremental map API (opt-in candidate)
After independently staging and verifying an immutable map tree, configure `BETA_INCREMENTAL_MAP_ROOT` with its root descriptor JSON (`sha256`, `bytes`, `kind: index`). The private map bucket remains read-only from the beta. The exact endpoints are `/api/incremental-map/v1/release`, `/api/incremental-map/v1/regions/{IPKE|CPUE|BPEE|BPRE}?release=<release digest>` and `/api/incremental-map/v1/regions/{region}/sections/{sectionId}?release=<release digest>`. Only authenticated GET/HEAD are allowed. No arbitrary key endpoint, public assets, write API or credentials in responses. Each immutable object is length/digest checked, with bounded verified cache and four concurrent area/directory requests. A changed release returns 409; the selective viewer requests fresh release metadata rather than mixing versions. A configured but missing root returns 503 for data reads. Unconfigured API returns 503, leaving legacy Unova and four-region pack loaders unchanged. The selective viewer is connected to these endpoints. While a region is open it checks for verified release changes every 30 seconds (only in a visible tab), on return to the tab, and on a 409. A successful directory refresh reopens the selected area if it still exists, otherwise shows the new regional overview or directory. Existing terrain stays visible if a pointer or directory request fails. The trusted root configuration remains a fallback; see optional automatic activation below. Do not activate until private provisioning and real browser tests pass.

### Optional automatic activation (candidate)
After private upload execution and provider conditional-write behavior have been verified, set `BETA_INCREMENTAL_MAP_AUTO_ACTIVATE=1` to enable server-side discovery of `maps/v1/active.json`. This small pointer is the canonical root descriptor (keys in order sha256, bytes, kind); it must be changed only by the trusted writer after staging and verifying every reachable immutable object and its release descriptor. Use conditional compare-and-swap (If-None-Match for first activation, If-Match with previous ETag for updates); do not overwrite unconditionally. A conflicting writer must stop and re-read the active release. The server checks on demand no more often than every 30 seconds, verifies the four directory paths before switching, and keeps the last known good in-memory release on a pointer/read failure. A configured static root remains the restart fallback. Rollback selects an existing verified release; it does not delete objects. The beta must use bucket read-only credentials; writer credentials stay outside the beta and outside Git. No scheduled service is necessary. This does not establish a transfer channel from ChatGPT artifacts, and no live configuration has been changed. Complete actual Railway staging and browser verification before enabling.

### Rollback and transfer preflight
The external publisher bundle now includes a release-ID-only rollback tool: `python incremental_map_rollback.py --target OLD_RELEASE_SHA256 --expected-release CURRENT_RELEASE_SHA256` verifies the complete prior immutable tree without writing. `--apply` changes only the active pointer with If-Match; no source preview or new map objects are required. Requires trusted S3 writer execution with conditional-write compatibility verified first. Remote Railway OAuth cannot upload bucket objects; local CLI is not available in the current execution environment. Do not grant the public-facing beta write credentials or store private assets in Git to work around this. Next real-world milestone is establishing an authorized execution environment with the private source file and writer credentials. Until then automatic publishing remains unprovisioned.

### Direct marker patch (external publisher)
The source-only publisher bundle includes `incremental_map_patch.py`. It accepts the exact active release digest, region code, section ID, marker-list digest, zero-based ordinal and reviewed X/Z coordinates; defaults to a read-only plan. With explicit `--apply`, it verifies the active descriptor and touched immutable index path, stages only changed objects, and conditionally updates the active pointer. Unchanged branches are trusted from the previously fully verified release, not re-audited on every patch. It does not certify gameplay coordinates. On the recovered v30+overview fixture a one-marker simulation read seven path objects and staged seven changed objects (24,565 bytes), producing exactly the same release digest as a full reconstruction. All 24 combined publisher/activation/rollback/patch tests passed locally. Provider compatibility, authenticated remote execution and actual beta integration remain prerequisites; do not enable writes from the beta itself.

### Unova release reader (separate candidate)

Unova uses the reviewed ZIP catalog/numbered-image format, not the four-region
immutable section tree. The opt-in `BETA_UNOVA_MAP_AUTO_ACTIVATE=1` reader checks
`maps/v1/unova/active.json` (canonical JSON:
`{"sha256":"<archive digest>","bytes":<archive length>,"kind":"unova-zip"}`).
The digest identifies the immutable private object
`maps/v1/unova/archives/<digest>.zip`. Before activating, the reader verifies
the exact SHA-256 and bounded length, ZIP index, and parsed bounded player
catalog. Archive HTML is never executed by this reader. It rechecks on demand
every 30 seconds, one candidate at a time, and retains the last verified
release or the existing v122 fallback on failure.

Authenticated endpoints `/api/unova-map/current/release`,
`/api/unova-map/current/catalog` and
`/api/unova-map/current/image/<id>?release=<digest>` bind numeric image IDs to
one release and reject stale requests with 409. The pinned v122 endpoints remain
unchanged; the hosted player viewer now prefers the opt-in catalog; it falls back to v122 on 404/503. Open visible maps poll the release every 30 seconds and on image errors, preserve the exact area/floor where available, or return to the regional map if a floor disappears. Terrain and NPC portrait IDs always use the catalog release. A separate authorized Unova writer is still required. No automatic Unova pointer has been provisioned, no storage settings
have changed, and this is not a live automatic publisher.
