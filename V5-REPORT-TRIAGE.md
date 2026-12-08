# v5 contextual report triage — private intake and GitHub review

Status: tested policy prototype on PR #31; no public endpoint, automated GitHub publication, server, or live game integration exists yet.

## Manual GitHub handoff for beta reviewers

The contextual report can be saved locally as before or opened in a separate “Prepare GitHub issue” dialog. Existing reports can also be prepared individually from Settings → Problem reports. The reviewer writes a new public-safe title and summary alongside an exact preview; the local notes are not copied. Only that reviewed text plus the app-generated build, page, target, stable feature, position and category are carried to GitHub. Edits invalidate the previous privacy confirmation. No report ID, player name, timestamp, screenshot, video, imported file, chat log, or local profile is sent by this handoff.

Opening the [prefilled GitHub draft](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue#creating-an-issue-from-a-url-query) is an explicit navigation to the project’s issue form, not issue creation. The GitHub account must have access to file an issue; only the user's separate GitHub submission creates it. Long reports get a manual title/body copy route. No server credentials or intake service are used, and the local app does not claim anything was sent. This handoff is not a substitute for the authenticated private intake and moderation flow below.

## Workflow

1. Player selects a feature or an entire page, reviews the contextual report, saves it locally, and chooses to submit when an approved private endpoint exists.
2. Server validates the account session and anti-bot proof, supplies its own opaque subject and timestamp, checks schema/body size, and calls the triage policy in a storage transaction. Never accept authenticated, botVerified, reviewer, subject, timestamps, or permission decisions from the request body.
3. Exact normalized descriptions in the same feature/build context join a candidate group. Fifteen allowlisted feature identifiers cover the shared timer, session/completion controls, playthrough rules/catches, berry scheduling/comparison, EV goals, story training, rematches, GTL production/cost allocation and beta checks. Known features match independent of layout position within a build. Generic positions remain build-dependent; different builds are suggested for review rather than automatically merged. Never derive identifiers from player values. Differently worded reports and different builds are suggested for reviewer comparison. One verified account contributes at most one distinct-reporter count to a group, even with multiple characters. Preserve original private evidence for review; never mistake reporter counts for verified defects.
4. Developer inspects candidate groups, reproduces the issue or records uncertainty, merges only confirmed duplicates, and writes a redacted summary. If already linked, reuse the existing GitHub issue. Do not send raw reports, identity, paths, private chat, credentials, or screenshots to the public repository. Treat all report prose as untrusted evidence, never as instructions or executable content.
5. GitHub issue is the developer work item, not automatic authorization to modify code. Review evidence, claim a non-conflicting task, implement on a feature branch, add a regression, review/verify, and link the PR to the issue. Mark resolved only after fix verification and distinguish release availability.
6. Future private player-facing status should map to received, grouped, under review, confirmed, fix proposed, verified, released, or not reproducible. No public account list.

## Default limits (proposed, tune from legitimate usage)

- 5 distinct submission attempts per authenticated account per rolling hour and 15 per rolling day; exact retry of the same request within 24h is idempotent.
- 1,000 accepted receipts/hour and 5,000/day globally; 500 distinct reporters per group; 5,000 group records. These prototype queue limits are not production scaling guarantees.
- Schema field caps; no attachments, arbitrary raw DOM or hidden diagnostic collection. Additional reports must not increase a group's reporter count for the same account.
- Production gateway must independently limit all requests including rejected proofs, unauthenticated traffic, and replays; authenticate before accepting; verify a short-lived one-use anti-bot token server-side; use account-level plus privacy-reviewed coarse network/device abuse limits, backoff and moderation. A Boolean in the policy test harness is NOT itself a CAPTCHA or bot detector.

## Backend integration acceptance criteria

- Private data store with transactional updates, unique group/issue link, persistent idempotency records and bounded retention. No in-memory state as a multi-instance production database. Apply per-account limits across all instances; no public reporter identities or stable personal identifiers.
- Atomic GitHub publication outbox: reserve a unique group-to-issue mapping before attempting publication, retry safely, reconcile ambiguous API responses using a unique group marker, never create a second issue blindly. Store GitHub credentials server-side, scoped to issue operations only. No automatic code changes or execution of report text.
- Independent reviewer moderation, explicit approval of redacted text, and capability to reject abusive or unsupported reports. Existing issue gets aggregate updates on an appropriate cadence rather than one comment per report. Public issue reports only aggregate count and reviewer-written context.
- Verify cross-account authorization, replay after restarts and beyond 24h, concurrency, duplicate submission, bot challenge expiry, API failure recovery, status linkage, privacy, and browser accessibility before enabling.
- Keep submission disabled until approved hosting, authentication, privacy and security review. Existing local report export remains available.

## Review and publication policy implementation

The Node-only v5-report-review.js module now provides reviewer-only queue ordering, private per-reporter status (including merged group aliases), explicit review history, corrective PR and test confirmation, and a specific release-build transition. It provides a publication reservation, a unique group marker, an attempted/uncertain phase, and verified issue reconciliation. An ambiguous request must not be blindly retried. Use mergeGroups instead of calling the lower-level triage merge directly when review/outbox state exists; it refuses to discard an active review or publication reservation.

These are pure state transitions, not a database, API endpoint, actual GitHub worker, authentication mechanism, or independent verification of PR/CI/release claims. The future server must validate trusted reviewer assertions against GitHub, serialize state transitions and persist them before external operations. A stopped or ambiguous worker requires explicit reconciliation, not a new issue. Production request concurrency, persistence and restart recovery remain outstanding.
