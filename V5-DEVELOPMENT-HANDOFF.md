# PokeMMO Companion v5 — coordinated development handoff

Updated 2026-12-05. This is a coordination document for the user, ChatGPT, Dot, and other authorized development agents. It is not permission to run a game account or deploy software.

## Working rules
- Repository: Aalund21/pokemmo-companion. Read the current v5-development HEAD and recent commits before making changes. Work in an isolated feature branch (e.g. dot/v5-reference-audit) and submit changes for review against v5-development. Do not push to main, merge into main, deploy Railway, or publish assets without user authorization. Never overwrite concurrent work.
- Record task ownership and scope before editing. Use small focused commits and report the exact branch, commit, files, tests, blockers and sources. Do not claim background work that has not actually run.
- Never access the PokeMMO process, memory, game inputs, network traffic, unofficial endpoints, scraper accounts, overlays, or live game automation. Live log ingestion remains disabled pending explicit staff guidance. Work with synthetic or user-authorized redacted samples and official documented exports only.
- Keep account and character records private and separate, even on the same device. No shared scraping, pooled GTL data, private raw logs, private game exports, credentials, personal footage, or unapproved asset publication.
- Reference facts must be traceable to appropriate PokeMMO-specific sources, with uncertainty explicit. Do not import mainline Pokémon assumptions as PokeMMO facts. Respect source licensing and permissions.

## Current checkpoint
Base at creation: 3aa90111c34e50eb92e86bc98e31e2c0f748c2cc (v5-development). Full Node tests: 801/801 passed for this commit; Chromium smoke failed at a mirrored collection-checkbox locator in atlasWorkflow (line 93). Check the latest workflow rather than assuming this remains current.
Offline evidence parsing is provisional. User-confirmed catch and individual rematch-victory handoffs exist. GTL observations and reviewed cost allocations are local only. File discovery prototype observes metadata, not live chat content.

## Recommended independent Dot assignment
1. Audit missing or conflicting fixed NPC rosters, item checkpoints, maps, transport/HM gates and source coverage across all five regions. Produce a source-linked, non-private gap report; don't publish copied maps or sprites.
2. Review the existing test workflow and find actual browser/runtime failures; propose isolated fixes or a feature-branch pull request. Coordinate edits to shared files with the active coding agent.
3. Review official rules and documented export schemas. Record what is known versus unverified. Do not contact staff, use game accounts, collect private logs, or enable live monitoring on the user's behalf.
4. Maintain a prioritized backlog distinguishing ready-to-implement work, in-game verification, and permission-blocked work.

## Active coding scope
ChatGPT: log-first event review and tracker integration in v5-preview/v5-evidence*.js; related evidence tests; current mirrored-checkbox smoke regression. Avoid concurrent changes to these files without coordination.

## Handoff format for each batch
Date; agent; task; branch; base SHA; changed files; commit SHA; tests actually run/results; uncertainty and blockers; next actionable task. Read the latest repository state before resuming. No automated merge or deployment.


## Mandatory reuse-first preflight (owner direction, Dec 5)
Applies to ChatGPT and Dot for every new task, including scheduled runs. Before creating code, a data record, audit, map or test:
1. Inspect current integration candidate, active PRs/issue comments, feature branches and latest handoffs; v5-development alone may be stale. Record exact current candidate and feature owner. Check for parallel work and overlapping file scope before writing.
2. Search existing modules, canonical IDs, source metadata, tests, prior evidence and asset/provenance records. Reuse or extend the owning module. Never create a parallel catalog, parallel navigation engine or re-review a completed reference without a specific unresolved defect.
3. In the existing tracking issue, claim only the missing work and state what is reused. If another agent has completed it, verify/adopt its result instead. Keep independent review separate from duplicate implementation. Avoid asking the owner to recapture footage until previously supplied evidence has been checked.
4. Report each batch as reused / changed / newly added / blocked, with exact files and commit or PR. Do not treat a stale branch or a duplicate test count as new product completion. Coordinate integration by reviewed PR only; no merge/deployment without authorization.

### Existing mapping work to reuse
- Issue #126 is the shared map delivery tracker; #127 / dot/v5-hosted-map-asset-audit at 43ff59572f477bc89174c58aac2d30d04b052556 already inventories 348 area references, 52 source-panel area records and packaging. Do not repeat that audit; refresh counts only when catalog or packaging changes.
- Current terrain branch reuses route catalog and visualMapEvidence directly: 52 areas with 154 recorded source panels (Kanto 31, Johto 47, Hoenn 35, Sinnoh 31, Unova 10). No collision certification implied. The queue now prioritizes these existing panels, commits 2261e34d1d78ead883a57535d4c6a7353f2b58ca and 024b4bc0f08172c7275608b6246a3e6a13ae83e7; four focused callbacks / 22 assertions passed in lightweight harness. No new map assets or records.
- Reuse v5-atlas.js / v5-tile-path.js for route computation, v5-built-in-area-maps.js for existing diagrams/evidence, v5-route-data.js and canonical routes for area IDs/objectives. Existing source panel metadata is already available in route records and floor evidence UI.
- Dot's map-layer performance patch at 820bfe98073db862cd9b77f26cc8b36f9598e121 is independently benchmarked against earlier candidates. Check whether adopted in the current candidate before implementing comparable optimizations. Keep source/permission, geometry, routing and browser QA as independent readiness gates.
- Next missing work: use actual existing panel evidence or precise source maps to populate source-aligned geometry and validate one area, not another coverage audit. Reuse existing survey and review only discrepancies. No unapproved asset publication, main edits or deploy.
