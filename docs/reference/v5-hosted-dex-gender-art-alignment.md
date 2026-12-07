# Pokémon detail: align gender symbols, ratios and Egg Groups

Portable patch for hosted [#400](https://github.com/Aalund21/pokemmo-companion/pull/400) `a75d848acb3a40f51bf8dce01ff8b1a664898f30`; independently clean-applied and regression-tested on successor [#402](https://github.com/Aalund21/pokemmo-companion/pull/402) `decd68da6d5c9cb0e266efb690d4c165124de469`, which is the preferred combined target.

```sh
git apply --check docs/reference/v5-hosted-dex-gender-art-alignment.patch
git apply docs/reference/v5-hosted-dex-gender-art-alignment.patch
```

- Align the header symbols with the Pokémon name. Share blue male and pink female style tokens for the Pokédex, breeder, parent plans and donor displays (including the SVG tree). Native parent dropdowns use text labels rather than unstyleable glyphs. Canonical names and gender logic stay unchanged.
- Pokémon portrait stays centered, ratios sit to the left, and the existing HOME egg icon and written groups sit to the right. The appearance buttons stay underneath. No extra request origin or art, and the current artwork opt-out still applies. Keep Genderless distinct from unknown or missing; imported fields still take priority.
- Remove the crossed-out standalone notices from the main card; type/breeding source provenance, artwork credit and aura/availability caveats remain in the existing closed Sources drawer. No change to catch odds, encounters, data coverage, area routing, or deployment.
- Validated all 1,774 Node tests on #400; Pokédex Chromium 320/390/1280 and WebKit 320/390 with alignment, left/center/right positions, alpha appearance, egg icon, both themes, single-gender/genderless cases and import precedence. Integrated Dex Chromium 390/1280. On #402 plus patch, all 1,776 Node tests and Area browser Chromium 320/390/1280 passed. No hardware iPhone, merge, or deployment. No private screenshot is included.
