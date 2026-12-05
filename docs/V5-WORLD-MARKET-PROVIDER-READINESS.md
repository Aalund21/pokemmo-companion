# World sightings and market references: provider readiness

Audited 2026-12-05 UTC for [#130](https://github.com/Aalund21/pokemmo-companion/issues/130).
This is a documentation review, not an operational feed, permission decision, or
change to the app. No provider endpoint was polled or subscribed to. No derived
account data, screenshots, sprites, or third-party software are included.

## What is documented

| Source | Verified from the source author | Not established | Decision |
| --- | --- | --- | --- |
| Alphapedia Alpha | Its authors document a receive-only public ntfy topic for community Alpha pings and an optional publisher-account workflow. A later update says edits to notifications are reflected in ntfy as well as webhooks. | A stable machine-readable Alphapedia event ID, event schema, confirmation policy or retention agreement for our server. | Best source to evaluate first. Keep “Community reported,” separate observer time from notification arrival, and never use the generic ntfy envelope ID as a cross-provider spawn ID. |
| Alphapedia Swarms | The authors document Alpha-only, Swarm-only and combined webhook subscriptions and separately list Swarm history and regional cards. | A separately documented public ntfy Swarm topic, guaranteed structured correction behavior or a reusable data contract. | Treat webhook support as a delivery option, not evidence that the public Alpha topic carries every Swarm. |
| Alphapedia Phenomena | The authors announce a Pheno List in the same release notes that enumerate webhook scope as Alpha/Swarm/both. | Supported live Phenomena delivery or a published payload contract. Another community project describes its own live Pheno detection as experimental. | Keep reference/manual reports available separately. “Live source unverified” is not “nothing spawned.” Do not substitute inferred clocks. |
| PokeMMO Hub items | The Hub’s own Discord-bot source reads a series named `min` separately from a quantity series. Its author describes observed GTL listing minima, not completed sales. | Permission and agreed limits for this project’s shared automated cache, which products are covered, and the current cadence. The PokeMMO.info item page says its display was suspended at Hub's request. | Link to the provider’s public site if useful; leave automated access off until reuse and limits are confirmed. Do not replace the player's private sales ledger. No collection through the game. |

Sources:
- [Alphapedia author announcement and release notes](https://forums.pokemmo.com/index.php?/topic/197731-alphapedia-real-time-alphaswarm-pok%C3%A9mon-notifications-and-history-for-pc-mobile/)
- [ntfy subscription protocol and envelope](https://docs.ntfy.sh/subscribe/api/)
- [PokéTrack author’s experimental Pheno note](https://forums.pokemmo.com/index.php?/topic/202066-tool-kinchs-pok%C3%A9track-a-pokemmo-companion-v020/)
- [Hub maintainer’s pinned bot adapter](https://github.com/PokeMMO-Tools/Discord-Bot/blob/afe8be72f85405a7656f670f625fc867739ea6c3/src/api.js)
- [Hub author’s historical listing versus sale distinction](https://forums.pokemmo.com/index.php?/profile/444493-colesnightfill/content/page/2/&type=forums_topic_post)
- [PokeMMO.info’s stated reuse restriction for its own integration](https://pokemmo.info/item/261)

## Release checks using fictional fixtures

1. **Delivery is not occurrence.** Receive a delayed community sighting with unknown
   start and expiry. Preserve reported/received times separately, label the expiry
   unknown, and show no reset countdown. A transport keepalive is not a sighting.
2. **Update is not a new spawn.** Replay the same event, then correct its location
   or expiry. If a documented provider event key exists, update that record
   without duplicating it. A same-species event with a different key is separate.
   If identity cannot be established, keep the observations unresolved; don't
   infer a duplicate or mark another event done.
3. **Expired is not active.** Advance past an explicit expiry in an open To-do
   view. Remove the active badge and countdown without stealing focus or
   resetting drafts. An overdue cache or unavailable source is not confirmation
   that an event ended. Reports must never be presented as verified in-game.
4. **Completion is private.** Mark one exact event completed on one fictional
   character. A different event instance or another character is not completed.
   The provider receives no character data or other private progress.
5. **Availability is per provider and per kind.** An Alpha delivery does not make
   Phenomena live. Unconfigured, delayed and unavailable sources have distinct
   labels. Preserve local viewing/editing when every provider is disabled.
6. **Quotes are not sales.** If Hub reuse is permitted later, send a fixture with
   out-of-order snapshots and a separate quantity series. Use the time of the
   selected valid price point for its displayed age, not fetch time or quantity
   time. No quote may create a sale record, verified purchase cost or profit.
7. **Bound the integration.** In synthetic hosted tests a configured same-origin
   route serves only reviewed provider data. Unconfigured/offline use keeps
   external traffic disabled. Never accept user-selected upstream URLs or
   publisher credentials; exercise timeout, cooldown, and unavailable states
   with mocks, not the live upstream.

The app remains local-first until an enabled provider has a documented schema
and agreed reuse policy. This audit does not approve copying sources, hitting
undocumented endpoints, contacting providers, or using the game client.
