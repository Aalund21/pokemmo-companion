# Indexed historical Alpha area links

Scope: pure helper and benchmark. No release, private history data or game access. Measured against [combined candidate fe5e1ef](https://github.com/Aalund21/pokemmo-companion/commit/fe5e1ef428fef9cbc980787a67a05577b3375cb4), where the historical filter calls the area-lookup pass and then repeats that lookup per displayed row. It compares references, not path safety or live spawns.

- 348 areas and 278 historical rows. Full-result parity: 251 matched rows in the same order, 27 unresolved, with identical links and reasons. Read count in the lookup phase: 187,030 route-ID visits before, 696 after. One route index and one result per record instead of scanning all routes twice per displayed row.
- 25 interleaved warm Node samples: median about 62.4 ms → 0.4 ms. In authenticated localhost Chromium, the same lookup phase was 61.8 → 0.4 ms at 390px and 59.4 → 0.4 ms at 1280px. These are lookup-only measurements on a local machine, not total page load, iPhone hardware, or hosting cost. Actual rendered “Route 8 Jynx” filter and exact map handoff verified before/after at both widths.
- Run `node scripts/benchmark-alpha-index.cjs /path/to/unmodified-integrated-checkout` for result parity and locally measured timing. No timing thresholds in correctness tests.

## Integration

Load `v5-alpha-reference-index.js` before the historical reference module in the owning candidate. Implement its `alphaAreaIndex(routes)` as `V5AlphaReferenceIndex.build(alpha,routes)`, keeping a CommonJS import for native tests if appropriate. In the historical pane, use the already computed `index.byRecord.get(x)` while building result cards. Keep the original single-row resolver when the already-rendered button is clicked so its destination is freshly reviewed against the current canonical records. No persistent cache, no stale match after a catalog replacement, exact region/subzone with no parent fallback, and duplicate names remain ambiguous. A local disposable integration verified this change; shared files are intentionally left to the primary integrator.
