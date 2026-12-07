# Approved compact Routes & areas

Exact integration target: hosted [#400](https://github.com/Aalund21/pokemmo-companion/pull/400) `a75d848acb3a40f51bf8dce01ff8b1a664898f30`. This PR carries a verified portable patch so the hosted stack does not enter v5-development through a large merge.

```sh
git apply --check docs/reference/v5-hosted-compact-area-trainers.patch
git apply docs/reference/v5-hosted-compact-area-trainers.patch
```

- Adventure → Guide → Routes & areas now opens the compact browser. Find area names or route numbers while typing, filter by region, prioritize exact matches, and page the remainder. Recently opened areas are local to the current character. No search/category filters beyond region.
- Area page: Change beside Map Overview; Trainers, Pokémon, Items & gifts, and Exits & access show one section at a time. Gym leaders appear first. Existing full tools stay accessible through Full area reference; Atlas returns to the same compact area.
- Trainer page: one adaptive roster grid (smaller teams have roomier cards), move names visible under each slot with colors and Physical/Special/Status markers. Trainer name and six source-listed slots fit in both tested phone viewports. Open any slot for held item, ability and the Pokémon reference. Alternate lineups, starter branches, conditions, phases and partner rosters keep their distinct contexts; unknown records aren’t inferred. Full battle reference preserves the selected stage.
- No new roster facts, maps, artwork, external access, live game actions or deployment. For larger accessibility fonts, the page may scroll rather than shrink text.

Verified on the exact hosted base: clean apply, JavaScript syntax and workflow YAML; all 1,776 Node tests; local browser guide→area search→Pewter City→Atlas→return→Brock story/rematch→full reference/back at Chromium 320×720, 390×844 and 1280×1000 and WebKit 320×720 and 390×844. Also previous task-navigation regression at 320/390/1280. The new Chromium browser regression is wired into CI after apply. Native iPhone hardware not verified. Leave integration and deployment to primary conversation.
