# Hunt Journal controls · Dec 7, 2026
Owner reports on #124 and #41. Hosted-only code is not on v5-development. Apply the adjacent patch to hosted #353 (`8f4b385`) or port the two hunks from the exact files; don't replace shared navigation or storage.

- Suggest built-in Pokémon names as the player types, without importing anything. Free-form manual names remain accepted; suggestions do not imply encounter availability.
- Choose one of five regions when recording a hunt, plus Not specified for a manual/unknown location. A locator handoff prefills the exact region and area separately but doesn't start the hunt or choose the method. The separate locator should default to All regions (tracked on #41).
- Keep the normal quick battle/egg count up front. Move optional target composition under Detailed encounter log and explain mixed hordes and fair spot comparisons. No changes to saved journal data or totals.

Applied and tested full Hunt Journal workflow at 390 px and 1280 px on #353 with Playwright Chromium, including fresh search, region choices, verified location handoff fixture, counts, Hunter Profile projection and isolation. Focused journal model 10/10. UI hunk also applies cleanly to the live `c2dba18` snapshot. No deployment.

Separate handoffs: #124 owns the Character Profile location, centralized Profile Setup imports and menu grouping. #41 owns the missing fresh-browser locator data. Existing redacted offline log review has no Hunt Journal handoff; defer live monitoring and use only a confirmed, deduplicated private opt-in review design.
