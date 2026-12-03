# Mobile beta handoff — ChatGPT / Dot — 2026-12-03

## Candidate and scope
- Feature branch: `chatgpt/v5-tile-callouts`, draft PR #36 targeting `v5-development`. Pin the actual HEAD reviewed by Dot before serving a preview.
- This branch contains the temporary hunt, puzzle, route reference, objective and prerequisite work. It is not a production release, and it does not include other unmerged PRs automatically.
- Source-only puzzle guides are not verified tile-by-tile directions. No live game client access, background log ingestion, GTL scraping, cloud sync or Railway deployment.
- Existing unit tests and browser smoke tests must be run against the **same pinned candidate**; focused JS callbacks alone do not certify the browser build.

## Dot: preflight before asking the owner to test
1. Review PR #36 and check for overlapping changes or open review blockers. Use the exact candidate commit; do not merge main or deploy Railway.
2. In `v5-preview`, run `node --test tests/*.test.cjs` and syntax checks for all JS/CJS files. Install Playwright 1.56.1 in an isolated directory; install Chromium and WebKit; set NODE_PATH to that directory's node_modules. Run `node tests/browser-smoke.cjs`, `node tests/playthrough-browser.cjs` and `node tests/puzzle-mobile-browser.cjs`. Record exact pass/fail and commit SHA.
3. The static beta server is `node beta-server.cjs` (default loopback port 8765). It serves an allowlist of static assets only, no upload API; passwords are optional for loopback. **127.0.0.1 on an iPhone refers to the iPhone itself**, not the PC or the test runner. An actual phone URL needs an explicitly approved private HTTPS preview host with restricted access. Do not expose a plain HTTP server to the internet or publish private exports. No approved public mobile preview URL is established by this handoff.
4. Provide the owner the tested private HTTPS link (only if an authorized host is available), commit SHA, known blockers, and the checklist below. Do not call a failed or unrun browser suite a pass.
5. Use a disposable character and no real exports for initial tests. Back up existing progress before any import or restore testing; avoid screenshots containing private trainer data.

## First mobile testing round (Safari on iPhone)
- [ ] Open the preview link in Safari; check navigation, legible text, tap targets, and whether the page scrolls horizontally.
- [ ] Create a disposable character. Select Adventure > Route library; search Abandoned Ship. Open Area exits, open Choose puzzle objective, select Scanner, and show it.
- [ ] In Map atlas, enable regional field-access evaluation with no Dive access recorded. Return to Scanner: it should show missing Dive, a Mossdeep City acquisition reference, and no verified movement route. Tap Open acquisition area. The return button should be near the top; tap it and verify Scanner and Area exits are restored. No item or badge should be marked completed.
- [ ] Check two alternate workspace views (Play along and Collect & catch). The selected objective should remain visible. Refresh Safari; verify the same character's selection remains. Switch to another disposable character and confirm the selection does not transfer.
- [ ] Open Solaceon Ruins and read the staircase reference. The room diagrams are relative landmarks, not diagonal movement commands. Reading marks must not change item/trainer completion.
- [ ] Open Mirage Tower and compare the fossil choices. Check that a previously recorded choice warns against the other; do not use real progress.
- [ ] Open Icirrus City and verify the existing puzzle observation status. No new recording is required just to test the interface.
- [ ] Optional after basic test succeeds: verify Playthrough mode, party/catch selection, map atlas import with a synthetic image, and beta feedback export. Test only one feature at a time if any errors occur.

For a failure, report the candidate SHA, iPhone model, iOS version, view and selected objective, exact steps, expected vs actual result, and a redacted screenshot if helpful. Do not include raw chat logs, credentials or private game exports.

## Current automated status
The new mobile test exercises the actual app against an isolated loopback server at 390 × 844 in Chromium and WebKit; physical iOS is still separate. The test has been authored and syntax checked, not executed in the connector environment. Existing puzzle objective focused callbacks passed 18/18 before the mobile UI adjustments. Full browser/Node CI for this candidate is pending; check GitHub Actions. No production hosting or deploy performed.
