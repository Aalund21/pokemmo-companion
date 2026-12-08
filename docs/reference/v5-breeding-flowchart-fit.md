# Fit the full breeding flowchart to one screen

Dot follow-up to #415 / #416, Dec 8 UTC. Incremental patch on the current hosted line: prepared on #426 `ed1599f`, clean application and browser checks on #427 `f4636abbe57be1bb462fb1605cd663e9bed847a8`.

```sh
git apply --check docs/reference/v5-breeding-flowchart-fit.patch
git apply docs/reference/v5-breeding-flowchart-fit.patch
```

The magnify dropdown is gone. Choose a node by hover, touch tap or hold, or keyboard; arrows beside the preview and on the focused diagram group provide a larger-target alternative for dense trees. Colors distinguish pairing layers, while numbers and a selection outline remain. The compact preview shows both parents, their IVs and held items, the expected offspring, dependency jumps, and the relevant cost/status. Three neutral image placeholders intentionally load no sprite or network asset. Detailed optimizer safety, recorded hatch differences, and full guided instructions remain reachable on the underlying page. The existing planner step and saved data are not changed by inspecting the chart.

Tests check no overflow and all nodes, tiles and footer within the dialog at 320×568 and 390×650, a 63-pair plan, landscape 740×360 and desktop 1280; browser tests also exercise hover, tap/hold, arrow controls, dependency presentation and same-step return. WebKit is an engine check, not a physical device. No game access, new published assets, merge or deployment.
