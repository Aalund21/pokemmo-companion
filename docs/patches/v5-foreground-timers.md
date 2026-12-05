# Foreground event, cooldown and alert optimization

Exact integration target: combined beta #164 at `fe5e1ef428fef9cbc980787a67a05577b3375cb4`. This branch supplies a standalone shared ticker, unit and authenticated browser tests, and a single candidate patch. The older v5-development branch does not have every helper being consolidated. Do not copy its older shared files over the candidate.

## Behavior

- Replaces nine separately registered periodic jobs with one pending foreground wake. It combines the four one-second display jobs, the three fifteen-second alert/status checks, and the one remaining two-minute conditional feed poll. The ninth legacy timer was invoking a disabled Alpha function. Calendar marks, egg estimates, playthrough display, and general cooldowns still use wall-clock timestamps.
- Suspends those callbacks while the tab is hidden or page-cached. On visibility return, refreshes each job once from current time, without replaying missed ticks. It does not pause in-game time, turn on background push, change endpoint eligibility or increase the existing 120-second automatic fetch cap. A request already in flight may complete while hidden, but does not repaint the hidden page.
- A cooldown that actually crosses its deadline can refresh the surrounding status once. Existing expired text no longer causes a full redraw every 15 seconds. Numeric countdowns still update while a field is focused, but the redraw waits until focus leaves the interactive control; stale closed/expired static entries do not repeatedly rebuild the page.
- Calendar alert projection skips unrelated local sightings and remote calendar panels. Explicit alert settings, lead times, hatch verification, completed/expired report handling and character-local records are retained. No read of the game, no new external service, background notification permission or deployment.

## Integration and verification

Copy `v5-preview/v5-visible-ticker.js` and `v5-preview/tests/visible-ticker.test.cjs` into the target checkout and run `git apply --check <path>/v5-foreground-timer-integration.patch` before applying. If the primary files changed, reconcile those hunks rather than forcing the patch. Rebuild localhost hosted bundles as usual, then run `node scripts/v5-visible-ticker-browser.cjs HOSTED_BUNDLE_DIR` with Playwright installed.

The unit fake clock tests use overlapping cadences, staggered module registration, failure isolation and a paused visibility window. Chromium at 320/390/1280px, with synthetic authenticated localhost data and simulated visibility, verifies a one-time expiry redraw, retained focused text, a current hatch reminder, no ticker callbacks or new feed request across a 130-second hidden window, current local reminders on return, and one eligible feed request on resume. No progress is set by elapsed estimates. Existing Dex and Playthrough browser suites also passed at 390/1280. Full native test count is stated in the PR. This measures application callbacks, not browser-wide background work, battery life, user hardware, hosting costs, or a live feed.
