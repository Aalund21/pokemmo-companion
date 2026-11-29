# Route atlas pilot — source and implementation notes

This is a structured reference pilot, not a finished route-map interface. Start with Unova Route 1; extend to all five regions after checking each page individually. The wiki's text is CC BY 4.0 unless otherwise noted; see the attribution, permanent revision and license in the JSON. Map and sprite artwork is not included or licensed by this statement. Link to the wiki page until individual image rights are verified.

Design:
- Stable region/location, item and opponent IDs. Store completion per trainer profile separately from reference data. Never reset existing progress when refreshing a route record.
- Draw original schematic connectivity from verified connections; do not pretend a schematic is tile-accurate. Exact map geometry and item/trainer marker coordinates remain null until verified.
- Show item and trainer checklists, HM access requirements, encounter filters, and source/revision information. Official locally imported encounter data remains primary; flag conflicts rather than silently replacing it.
- Separate original battle team, rematch team, listed reward, actual observed reward and modifier/charm. Unknown fields stay null; never treat a wiki payout as a guaranteed rematch amount.
- Join confirmed trainer IDs to the rematch engine; do not count new reference rows as wins. Link trainers to team-builder type matchups after species and moves are confirmed.
- Do not bulk scrape or download artwork until site access terms, image permissions and rate limits are reviewed.

Pilot validation: three connections, five listed item entries, two listed trainers, combined listed reward 3048; no coordinates, trainer species, or personal data asserted. No app UI changes or deployment in this checkpoint.
