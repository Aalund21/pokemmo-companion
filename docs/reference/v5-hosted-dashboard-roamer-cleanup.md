# Dashboard: monthly roamers and less setup clutter

Exact apply target: hosted [#404](https://github.com/Aalund21/pokemmo-companion/pull/404) `a3328802f47b4b1e91275fd6e5a597d33c7576f1`.

```sh
git apply --check docs/reference/v5-hosted-dashboard-roamer-cleanup.patch
git apply docs/reference/v5-hosted-dashboard-roamer-cleanup.patch
```

Dashboard Overview places two expected monthly roamers above community reports, with their names, regions, existing Pokémon icon policy, and expected date through the last calendar day. For December that is Articuno (Kanto) and Raikou (Johto) through Dec 31, from the already sourced [published rotation](https://forums.pokemmo.com/index.php?/topic/187603-the-ultimate-legendary-guide/). Use the browser's real-world month; exact server rollover times remain unknown. No countdown to a guessed hour, new schedules, timers, notifications or APIs. Keep raw reports on World/Sightings; avoid a duplicate raw roamer string on the front page and distinguish a feed rotation timestamp from the monthly roamer window.

Removed four Dashboard panels: local library setup (still accessible from Settings → Profile setup → Choose a file), gameplay reference (Settings → Offline log review), development-preview promo, and Continue adventure (Adventure → Guide). No feature/file/log removal. The standalone development eyebrow is hidden on Overview only. Existing artwork opt-out and locally imported icons remain supported.

Clean apply, 1,777 unit tests, dashboard synthetic authenticated browser 320/390/1280, integrated Dex 390/1280, authenticated world feed 390/1280. Tests cover December/January month change, leap-year dates, exact art IDs with synthetic responses, no fabricated event timer or duplicate raw roamer report, no real network/game/client calls, and no deployment.
