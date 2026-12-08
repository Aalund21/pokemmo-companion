# Select breeding steps by tap and show IV/item colors

Dot follow-up, Dec 8 UTC. Portable on hosted #436 `82a6cd14d1d383c5562aa8f0af32f95ddc62d763`; clean application verified on #437 `6c54f65020558030bab53e42be73fb9c0bedbed7`.

```sh
git apply --check docs/reference/v5-breeding-ivstep-colors.patch
git apply docs/reference/v5-breeding-ivstep-colors.patch
```

The modal opens to the current pairing. Tap or click a numbered node to select it; hover, focus and holding do not preview it. Keyboard arrows move focus; Enter/Space selects. Previous/Next and dependencies still work. Tap anywhere outside the modal to close it without changing the underlying planner step. Escape and Close remain available.

Each node displays six ordered IV marks using the same stat colors as the pairing cards. Only guaranteed 31 values receive color. The labeled chip underneath shows the held item that offspring needs for its next pairing (full names in accessible descriptions and the selected card); final offspring has no next-item chip. Input parent held items are still shown on the selected pairing. Unknowns stay neutral. Neither template nor optimizer calculations change.

The shared blue/pink icon now has consistent inline SVG geometry and baseline alignment across the rendered gender indicators, including breeding and Pokédex, with the original accessible text retained; the legacy optimizer SVG title glyphs have an alignment rule as well.

Verified: 1793 Node tests and breeding UI smoke; breeding chart and Pokédex browser regressions on Chromium at 320/390/1280 and WebKit at 320/390. Chart checks included 63 pairings, short landscape, click/tap-only behavior, keyboard and backdrop dismissal, and agreement between node and pairing-card colors. No merge, deployment, game access or asset publication.
