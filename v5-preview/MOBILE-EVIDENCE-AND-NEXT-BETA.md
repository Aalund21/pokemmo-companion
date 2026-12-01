# Mobile verification and next PC beta — checkpoint 0.316
Updated 2026-12-01. This is an owner checklist, not a claim of verified mechanics or a request to replay story content. No live deployment is authorized.

## Next local beta
The current development branch can be run on PC now; complete gameplay coverage is not a prerequisite. At the time of this review the connector returned no combined status or PR-triggered workflow runs for 0.288, so check the actual push workflow in GitHub Actions before claiming CI passed. The guide and embedded beta build label have been updated to 0.316. Earlier results are retained separately. Check the latest branch commit and its push workflow before starting the next beta. Owner expects PC access Thursday December 3 or possibly Monday December 7; no PC task or additional evidence is required before then.
1. Backup live and preview character progress, private atlas, and original game export/resource files separately; use a disposable trainer for restoration tests.
2. Extract branch ZIP into a new folder and start the existing loopback-only Windows launcher. Use the same browser and http://127.0.0.1:8765/index.html origin. Do not clear site storage.
3. Check startup, persisted data, character separation, official Pokédex (previously empty), owned Pokémon/encounter records, all three sprite categories and story strings.
4. Check breeding, builds, EV, farming, timers, calendar, raids, manually tracked events; compare outputs with real game screenshots.
5. Check Route Library, evidence dashboard, objective filters, recorded section navigation and local map candidates; distinguish candidate surfaces from verified paths.
6. Test short offline mobile/PC recording imports, false matches, corrections and private backup/restore. Check physical mobile usability separately; secure HTTPS or local preview deployment needs approval. No merge to main, Railway deployment, game automation or live data integration without authorization.

## Mobile evidence — independent of mapping, item pickup and trainer footage
Use screenshots of ordinary gameplay and menus, preferably one screen per observation. Avoid unnecessary long recordings, paid actions, consuming valuable items, starting extra characters, repeating one-time events or waiting just to collect data. Record timestamp and region if relevant; redact player identifiers, private chat and account details. Skip features not unlocked.

- [ ] Pokédex: one ordinary species and one evolved species showing every available detail tab (stats, abilities, learnset, locations, forms/ownership if visible). Compare a species with no recorded encounters.
- [ ] Pokémon summary: one owned Pokémon showing nature, IVs, EVs, ability, moves, held item and level; party and PC/box layout, if convenient.
- [ ] Encounter tracker: all available categories and counts, plus before/after one ordinary wild encounter if convenient; no need to hunt a shiny.
- [ ] Breeding: preview compatible parents, egg group/gender selection if displayed, projected IVs and nature, brace/everstone and fees; cancel before consuming parents.
- [ ] EV/experience: one single encounter or horde you naturally battle; capture EV totals before/after, held training item if used, and experience result; don't alter your team for testing.
- [ ] Berry descriptions: screenshots of growth/wilt/seed information for accessible berries not already verified. Belue 42h and Rowap 44h, both 8h wilt, were previously captured; do not repeat those.
- [ ] Farming: if already planting, one berry type, seed recipe, actual planting/watering timestamps, displayed moisture/stage, and eventual yield/seed recovery during normal play. Show warnings if naturally visible; do not let a crop die intentionally.
- [ ] GTL: example search results and actual listing/sale fee preview if accessible; no purchase or listing required.
- [ ] Activity timers: visible cooldown/reset labels, eligibility and actual result for any activity you naturally complete; separate raid reward and recapture rules. No trainer footage required.
- [ ] Alpha and regular swarms: in-game announcement and event UI, species, location, observed time and any displayed remaining timer; don't infer spawn time from chat receipt or travel just for evidence.
- [ ] Raid/Safari/rotating events: visible prerequisites, reward/reset or rotation text if unlocked; do not pay for or enter solely to test.
- [ ] Lures, repel and other encounter modifiers: current in-game description and effect text for accessible examples; no consumption needed.
- [ ] Travel/utility screens: badge/HM eligibility, region switching prompts or restrictions, settings for chat, display and encounter tracker; cancel travel if not desired.
- [ ] Recognition UI samples: short screenshots of distinct menus (overworld HUD, dialogue, battle start/end, bag, summary, Pokédex, farming, GTL), with resolution/orientation and labels; no long area videos required.
- [ ] Optional redacted chat/system notices: event announcements or normal game results, manually captured; no live scraping, client access or automated interaction.

## Evidence handling
The owner does not retain large phone recordings. Structured observations can be preserved in development, but original uploads are not a guaranteed archive. Keep only small useful screenshots as practical, retain original private exports separately, and do not publish raw images, logs or assets in the public repository. Existing owner footage and source records should be reviewed before requesting repeat evidence.

Still screenshots can now be reviewed in Settings → Screenshot review in the private preview. Select up to 20 supported images (20 MB each, 80 MB total). Manually confirm cropped identities; export structured JSON privately if needed. This does not archive original screenshots or prove a timed encounter. Local fingerprinting requires HTTPS or localhost. Physical mobile testing is still pending.
