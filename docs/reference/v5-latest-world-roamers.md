# Keep last reports visible and show estimated roamer countdowns

Dot follow-up, Dec 8 UTC. Apply after the unified calendar (#430), on hosted #431 `40d33a32b6a58c755f68b092a66f6926e5fc35d9` or a descendant.

```sh
git apply --check docs/reference/v5-latest-world-roamers.patch
git apply docs/reference/v5-latest-world-roamers.patch
```

Each Dashboard category has one latest report: Alpha, Swarm, Phenomenon, and Rotation. A newer validated report replaces only its own category. Expiry, an empty refresh, older reports, or transient feed failure do not remove the summary, and aged reports are labeled last known rather than current. The tab/session retains only bounded normalized fields, per character; raw messages, media, links and account data are not copied into the cache or exported. Other current and past sightings remain available on the detailed panels. Mark done/Undo still belong only to the exact Alpha or Swarm message. Calendar's active encounter windows are not extended by the display cache.

Phenomena use normalized location-bearing reports when accepted, or the latest character-local observation explicitly labeled local. The current backend still treats the production Phenomena format as unsupported; no real locations, parser signature, or spawn timers are guessed from that feed.

The Dashboard shows days, hours, minutes and seconds for both roamers, sharing the existing timer tick. The community [Roaming FAQ](https://forums.pokemmo.com/index.php?/topic/160729-roaming-legendaries-faq/&do=findComment&comment=2030667) gives a real-world monthly cadence but not an exact hour. [Player discussion](https://www.reddit.com/r/pokemmo/comments/1fts5mk/) suggests midnight UTC on the first. The UI uses that as an explicitly estimated reference, not a verified game boundary or alert. The current Dashboard roster and countdown use the same UTC month. Calendar still treats historical and predicted monthly windows as reference only.

1790 Node tests; Chromium report retention, real feed UI integration and Dashboard roamer tests at 320/390/1280; WebKit report retention at 320/390; calendar regression remains compatible. Synthetic reports and fixture tests only, no Discord-account/game access, merge or deployment.
