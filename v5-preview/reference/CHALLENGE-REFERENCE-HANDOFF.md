# Issue #5: playthrough reference handoff

2026-12-02 · Dot · `dot/v5-challenge-reference` · base `0506db72527f6b7f67de663fa22144d61d386b67`

[Issue #5](https://github.com/Aalund21/pokemmo-companion/issues/5) is the coordination thread. Before each batch, check open issues, PRs and comments, the development handoff, and the recent v5-development commits. The primary development conversation owns the runtime model, planner integration and all merges. This sidecar is reviewed reference data and test input, not an automatic seed of per-character classifications or permission to run a game account.

## Updating the browser reference mirror

Edit `reference/challenge-reference.json` as the single reviewed source. From the repository root, run `node v5-preview/tools/sync-challenge-reference.cjs` to regenerate the browser mirror, then `node v5-preview/tools/sync-challenge-reference.cjs --check` and the challenge-reference tests. Each record now occupies a stable line; do not manually edit the generated mirror.

## Apply conservatively

- `objectives`: A classification describes the documented regional story, not whether a tile is safe or a gate is presently unlocked. Targets use canonical `[kind, checkpointId]` within `areaId`. No targets means no reviewed canonical association in this batch; don't bind a trainer by name or complete it merely upon arrival. `choose-one` describes one required decision, not two required items. `battle-all` means distinct victories. A temporary story catch is not permanent ownership or a separate catch by that character in another area.
- `transitions`: Entry is an endpoint, not a crossing. `[]` means no field move on the documented traversal, not that story clearance is guaranteed; `null` means not asserted. Preserve arrival side/direction, access at the time, and unknown exact portal markers. Use the confirmed exit only after the required objective is separately completed.
- `encounters`: The official July overhaul and subsequent patches establish structure, not this season's exact tables. Do not populate species from these coverage notes. For dated Dex evidence from a user-authorized source, keep canonical area/subarea/floor, species ID (preserve form as metadata), method, horde size if known, lure, time, weather, season, story unlock, and version/source. De-duplicate goals by species ID, not by collapsing its distinct encounter opportunities. No wild location is not the same as no way to acquire. An unknown, deferred, or unobtainable row needs review unless the player explicitly scopes an exception; an empty stale table cannot pass.
- `shiny`: Distinguish a character-level restriction, eligibility of a specific origin, confirmed shiny and actual qualifying catch. Starter exception, shiny party, trade/evolution credit, and area catch are different choices. No account diagnosis is inferred from a dry streak. Event dates, participation rules and scoring are not permanent mechanics.

## Verified behavior and integration follow-ups

The separate Route Library reference function blocks the Rusturf and Route 204 crossings without Rock Smash, allows first entry, and does not promise the blocked Dark Cave reverse. In the current area graph and options engine, both canonical three-area crossings incorrectly appear available with no field access because arrival side and through requirements are dropped. Do not use that result as evidence of a reviewed exit. Fix in the primary-owned runtime, then rerun these two positive/negative cases end to end with reviewed portal topology.

The new challenge module separately preserves area/run identity and scoped exceptions. Its current fossil classification still requires an explicit group-choice flow: marking both fossils required produces two choice-review rows and no selected target. Keep one unselected alternative as legitimately excluded only after the real decision. Test whether the player can route to the chosen fossil before it is marked picked up.

Other follow-ups once challenge UI is wired: at phone and desktop widths, change profiles and modes, confirm an objective away from its marker, reroute only from newly confirmed position, and verify challenge exceptions and evidence don't cross characters. Exercise delayed or duplicate evidence; an observed shiny or an event reward should not silently count as a qualifying local catch.

Blockers: Exact cave-mouth tiles, ordinary trainer avoidability/sight lines, the current Dreamyard Musharna and Valley Windworks Drifloon conditions, and current species pools/rates remain unverified. Need suitable public evidence or explicitly authorized redacted official reference material. No raw player files, media, game interaction, or live monitoring are needed for this batch.

For the read-only first-story League reference, edit the authoritative
`reference/hoenn-first-story-league.json` or
`reference/unova-first-story-league.json`, then run
`node v5-preview/tools/sync-league-reference.cjs` from the repository root.
The generator updates only the delimited data block; `--check` verifies it.
The Guide and gym roster generators use the same non-mutating check contract.
