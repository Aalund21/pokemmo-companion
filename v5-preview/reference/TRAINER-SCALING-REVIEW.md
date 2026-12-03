# Trainer scaling review — 2026-12-03

Owner: ChatGPT. Isolated branch review/v5-dec03-desert-resort, base 6fe63180f20afa078d087b19f94ee04b82179db6. Offline reference only. No live game access.

## Evidence and limits
- Historical developer blog excerpt (2013): ordinary trainer rematches become harder with badge progression: https://forums.pokemmo.com/index.php?/profile/15398-drapht/reputation/
- Historical community guide (2017–2018): progression-related rematch rewards and EXP; historical, not a current payout formula: https://forums.pokemmo.com/index.php?/topic/69442-money-guide-npc-re-match-guide/
- Current official rematch eligibility and cooldown, not a level formula: https://support.pokemmo.com/knowledgebase/article/trainer-and-gym-leader-rematches
- Staff discussion of League rematch scaling; completed league runs, not individual member wins: https://forums.pokemmo.com/index.php?/topic/141778-what-decides-the-level-of-gym-leaders-or-elite-4/&comment=2245247&do=findComment
- Community wiki gym example: party level and rotating teams, not universal exact formula: https://pokemmo.shoutwiki.com/wiki/Brock

Do not assume first battles scale or that all first battles are fixed; source-listed initial teams remain distinct. No verified universal formula for badge tiers, reward, party levels, or roster composition. Regional badge count is a conservative matching dimension, not a claim that other regions cannot affect levels. Exact game version required for promotion. Doctor Jerry footage shows Audino 29, Solosis 29, reward 1856; existing source lists 23/21 and 1288. Keep observation unassigned until badge count at battle, initial/rematch status, version and reward modifier confirmed. Do not infer these fields from current character progress or publish any private footage.

## Implementation
v5-trainer-variants.js matches reviewed complete rosters by stage, trainer identity, region, game version and applicable progression dimensions, including starter/variant. Conflicting, partial or unknown contexts are not promoted; no extrapolation. Reward and bonus stored independently, no payout forecast. Unit test source: tests/trainer-variants.test.cjs. 14 equivalent assertions executed in JS tool before code commit; actual Node test file/full browser suite not yet run. No UI wiring or edits to existing initial-story roster modules. Next: review with active agent, wire to appropriate trainer reference and validate on Node/browser; confirm battle metadata in game when available. No main changes, merge or deployment.

## Follow-up: recording integration boundary
Initial battles now also require exact regional badge count and league completion state for matching; this is conservative isolation, not evidence that initial battles necessarily scale. Stored observations must preserve explicit confirmation. The new fromRecording adapter accepts only independently confirmed initial battle slots from the same recording session, trainer, area and timestamp window, with confirmed victory and full roster size. Unknown or rematch recording rows cannot be promoted by this adapter; existing recording UI does not establish those slots yet. The user can still retain unassigned manual observations, including Doctor Jerry. 26/26 saved test callbacks executed using the exact fetched module and test source in an isolated JavaScript harness with strict equality/throws assertions. Native Node test runner, full browser tests and UI wiring remain outstanding. No game access or deployment.
