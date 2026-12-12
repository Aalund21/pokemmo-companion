# Sweet Scent recovery contract

Reviewed 2026-12-04 for #55. The [official field-move changelog](https://forums.pokemmo.com/index.php?/topic/62654-changelog-01042016/&do=findComment&comment=1245925) documents five PP per out-of-battle use. The [community Sweet Scent guide](https://forums.pokemmo.com/index.php?/topic/72850-sweet-scent-pokemmo-map-ev-and-shiny/) lists 20 base PP, and the [shiny-hunting guide](https://forums.pokemmo.com/index.php?/topic/120706-pokemmo-shiny-hunting-guide-2026-encnespt-released-in-2020/) reports that additional Sweet Scent party users do not multiply uses and that a Leppa yields two extra five-PP casts when the full ten PP fit. Treat reported base/refill values separately from official mechanics and the player's actual PP. The [Shiny Wars 2025 changelog](https://forums.pokemmo.com/index.php?/topic/189893-changelog-shiny-wars-2025/) documents in-game replenishment from Leppas/Ethers and the [Halloween 2025 changelog](https://forums.pokemmo.com/index.php?/topic/192933-changelog-halloween-2025/) confirms PC refill for the Ocarina. A PC refill for the Ocarina is not proof that a field healer refills it or that it adds a second independent allowance on top of the move.

`V5HuntResources.scent` stays a manual, single-pool budget. Only planned, accessible full refills entered by the player count. Choose one policy:

- `full-heals-only`: no restoration items, even with stock on hand. Any remaining casts are uncovered.
- `owned-items-only`: current recovery stock is the ceiling; no purchases. Hold onto an item if there is not enough stock to make one further cast.
- `plan-purchases`: preserves the existing calculator's optional purchase estimate. Does not buy anything.

Integrators can display `plannedCastsCovered` and `uncoveredCasts` instead of implying that the desired number of hordes is funded in all policies. Test example: start with five PP, one full 20-PP recovery, and one Leppa. For ten requested casts, the first policy covers five, the second seven, and the third budgets three Leppas including two not owned.

No verified Ocarina capacity is set in the adapter; do not sum Ocarina and party move budgets or assume that auto-refill applies to every item or user setting. No automatic access, inventory updates, client actions or shared UI changes. The existing Hunting Resources page continues to pass the default inputs; wire an explicit recovery selector after coordinating #48 and #53.
