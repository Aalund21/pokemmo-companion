# Inline breeding flow

Portable on exact hosted [#411](https://github.com/Aalund21/pokemmo-companion/pull/411) `1eea9dda544721b86ecb41c3f6ef95a9f63ded39`.

```sh
git apply --check docs/reference/v5-hosted-inline-breeding-flow.patch
git apply docs/reference/v5-hosted-inline-breeding-flow.patch
```

The clutter in the owner's screenshot was the no-import same-family template, not the existing inventory optimizer. Replace its long list of View buttons with a single two-parents-to-offspring flow card, with a compact step picker, Previous/Next, and inline dependencies. IVs and Power items share colors, Everstone has its own color, and unknown values remain "?". No duplicate picker search or external route in the core steps. Keep exact parents, gender, nature, required items, estimated step costs and next use visible. Collapse optional setup, parent shopping list and assumptions. Saved/imported optimizer plans use the same compact parent and offspring layout first, while keeping the full graph, raw IDs, actual hatch checks, and source-only tools on the same page. No formula, inventory, reservation or save semantics changed.

Clean apply. Chromium 320/390/1280 exercises the real 31-step default, one visible pairing, no duplicate lookup, exact item/stat colors, inline step jumps, and the special-case warning; integrated Dex 390/1280 and breeding UI smoke passed. All 1,777 Node tests on the implementation before final presentation-only picker polish; focused browser checks passed again after it. No hardware iPhone check, private screenshot, merge or deployment.
