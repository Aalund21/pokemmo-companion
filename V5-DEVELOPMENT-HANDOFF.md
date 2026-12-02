# PokeMMO Companion v5 — coordinated development handoff

Updated 2026-12-02. This is a coordination document for the user, ChatGPT, Dot, and other authorized development agents. It is not permission to run a game account or deploy software.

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
