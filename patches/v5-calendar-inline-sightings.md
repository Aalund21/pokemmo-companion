# Calendar priority and inline sightings

- Hosted source: `71f427a16909d396f70595b7a661a5ccab0c8ef9` (seven-day layout + outside dismissal integration).
- Apply from the root of the hosted candidate: `git apply --check patches/v5-calendar-inline-sightings.patch` then `git apply patches/v5-calendar-inline-sightings.patch`. This is a portable patch because canonical v5-development does not contain the hosted stack. Do not merge or deploy from this draft.
- Lane order: Reported encounters, Cooldown resets, Personal events, then raid, farming, breeding, and dated seasonal items. User-created events stay personal regardless of the optional category. Legendary roamers stay on Dashboard, including the countdown, and are removed from the interactive Calendar.
- Community Alpha/Swarm popups reuse the current sighting card with reported area, access/HMs, report details and optional available local map preview. Phenomena show their location directly; local observations show recorded details. No forced page change. Dialog preserves close, Escape and outside tap. No changes to feed scope or expiry rules.
- World > Sightings removes only the legacy Recent sightings card. Entry, saved data, current community feed, and last reported Dashboard cards are preserved.
- Checked Dec 8 UTC on hosted source: 1,796 Node tests; Calendar Chromium 320/390/1280 and WebKit 320/390, Dashboard & World sightings Chromium 320/390/1280, Latest world reports Chromium 320/390/1280. Public normalized fixtures only. No game access, deployment, asset publication, or player data.
