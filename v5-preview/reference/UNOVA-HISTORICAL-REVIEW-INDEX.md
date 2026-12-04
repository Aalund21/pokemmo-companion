# Unova consolidated historical review index

Pinned evidence snapshot: d3ed24316ed143cc15e9ba19c3b9731beee2fd93. Four structured sidecars only; earlier prose leads are not counted. Generic initial source slots, not starter-specific totals. No facts promoted to runtime. Recompute against the actual candidate rather than assuming counts on the base branch are identical.

| Metric | Count |
| --- | ---: |
| indexedIdentities | 81 |
| conflictedIdentities | 8 |
| limitedSnapshotIdentities | 9 |
| unnamedGenericSlots | 608 |
| matchingHistoricalSlots | 111 |
| limitedSnapshotSlots | 20 |
| conflictedSlots | 16 |
| noIndexedLeadSlots | 461 |

Generic initial source slots only; variant rosters not counted separately. Historical leads never constitute verified roster data. Four structured sidecars only; earlier prose-only leads not included.

Separate unmapped leads: 11 Celestial Tower named identities, 26 historical Plasma team compositions. Not counted in matched slots.

Run `node tools/unova-historical-review-index.cjs` from v5-preview to generate JSON on the checked-out data. Six targeted test bodies passed in JS harness, native Node not run. This index does not consume recordings or modify source files. Conflicts and limited original snapshots remain visible.
