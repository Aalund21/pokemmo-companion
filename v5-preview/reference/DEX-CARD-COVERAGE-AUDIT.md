# Pokédex card coverage audit

Run from the repository root, against the branch you intend to measure:

```sh
node v5-preview/tools/dex-card-coverage.cjs
node v5-preview/tools/dex-card-coverage.cjs --gaps
node v5-preview/tools/dex-card-coverage.cjs --all > /tmp/dex-card-baseline.json
# On the candidate checkout:
node v5-preview/tools/dex-card-coverage.cjs --compare /tmp/dex-card-baseline.json
```

The summary separately counts bundled level-up rows, selected TM/HM, tutor, egg and previous-evolution moves, ability names and hidden-slot labels, and named or rate-bearing wild encounter references. `--gaps` gives the exact national IDs still missing all selected non-level methods. The comparison surfaces species that lost bundled rows or gained their first selected method. It is a coverage-count diff, not validation of changed values on rows with the same count.

The report calls the same public-data selectors used by the app without opening game files, exports, a signed-in profile, or the network. An empty category means nothing has been bundled, not that a Pokémon cannot use that method. Hidden-slot labels don't certify unlock paths. A named encounter isn't a complete table or a confirmed current rate. Gift, evolution, purchase, trainer and player-import coverage are intentionally not measured here.
