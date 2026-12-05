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


## Optional contextual problem report delivery

The private beta can submit individually reviewed reports to the fixed companion repository issue queue. No historical reports are submitted automatically. A report may be publicly visible; the preview includes exactly the submitted fields, and the user must explicitly approve it. No screenshots or private game/profile data are collected automatically.

Enable only after testing and owner approval. Configure server-side environment variables:

- `BETA_GITHUB_ISSUE_TOKEN`: fine-grained GitHub token restricted to the companion repository, Issues: read and write; do not grant Contents, Administration, or unrelated repository access.
- `BETA_REPORT_ORIGIN`: exact HTTPS origin of the private beta, without a trailing slash or path.

Keep the token in server variables, never in source, chat, browser storage, or a public issue. Rotate any exposed token. The authenticated POST endpoint checks origin, JSON shape and size, and process-wide submission limits (5 per hour, 15 per day). Exact successful replays within the same server process return the existing receipt. Ambiguous failures are blocked within that process; after a restart, check GitHub for the report reference before retrying. Receipts are bounded to 500 in memory per process; durable shared idempotency is not implemented. No background delivery or multi-instance guarantee. Without configuration, local save/export continues to work.

