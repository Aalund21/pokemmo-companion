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
