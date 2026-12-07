# Breeding flowchart pop-out

Apply to exact hosted inline-breeding candidate `e5793bfa983e21827db2f98cae7d73bb33210aa9` (includes #413 and #412). This is an incremental patch; do not apply #413 again to that candidate.

```sh
git apply --check docs/reference/v5-hosted-breeding-flowchart.patch
git apply docs/reference/v5-hosted-breeding-flowchart.patch
cd v5-preview
node tests/breeding-flow-browser.cjs
```

Workshop → Breeding → **Entire flowchart** opens a dialog without replacing the step card or changing the selected pairing. The diagram shows all pairings and their dependencies; each magnified card reveals both starting/prior parents, color-coded IVs and items, and the planned result. Desktop hover and keyboard focus show the card. On touch, long press previews before release; tap and the native step picker also work. Closing returns focus and leaves the planner on the same step. The same chart is available for optimizer results and saved plans. No access to game data or client, and no changes to plan results, costs, saves, merges or deployments.

Automated browser coverage: simulated touch at 320 and 390 px, hover/keyboard at 1280 px, underlying step preservation, and a synthetic inventory optimizer plan. No physical iPhone validation.
