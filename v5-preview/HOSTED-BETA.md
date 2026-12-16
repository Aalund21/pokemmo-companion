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
After independently staging and verifying an immutable map tree, configure `BETA_INCREMENTAL_MAP_ROOT` with its root descriptor JSON (`sha256`, `bytes`, `kind: index`). The private map bucket remains read-only from the beta. The exact endpoints are `/api/incremental-map/v1/release`, `/api/incremental-map/v1/regions/{IPKE|CPUE|BPEE|BPRE}?release=<release digest>` and `/api/incremental-map/v1/regions/{region}/sections/{sectionId}?release=<release digest>`. Only authenticated GET/HEAD are allowed. No arbitrary key endpoint, public assets, write API or credentials in responses. Each immutable object is length/digest checked, with bounded verified cache and four concurrent area/directory requests. A changed release returns 409; reload release metadata rather than mix versions. A configured but missing root returns 503 for data reads. Unconfigured API returns 503, leaving legacy Unova and four-region pack loaders unchanged. For this first integration, activation/rollback requires changing the trusted root configuration; no automatic release-pointer activation exists yet. The viewer is not yet connected to these endpoints. Do not activate until private provisioning and real browser tests pass.
