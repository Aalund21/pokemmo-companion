# Search suggestions: targeted performance handoff

The combined candidate [fe5e1ef](https://github.com/Aalund21/pokemmo-companion/commit/fe5e1ef428fef9cbc980787a67a05577b3375cb4) rebuilds numeric locale comparison options during sorting and normalizes the same candidate string repeatedly. This patch reuses the browser's default-locale numeric comparator and each row's normalized searchable text. Dynamic selects still read the current enabled options, and a suggestion never commits until explicitly chosen. No background cache, profile state, ranking policy, new permissions, network call or hosting change.

The runtime file does not exist at the base branch yet. This PR therefore packages a patch for the primary integrator rather than adding a competing copy. From the candidate checkout run `git apply --check <path>/v5-search-suggestions.patch`, then apply if clean. If the candidate changed, review conflicts rather than forcing it. To reproduce, keep a copy of the original `v5-preview/v5-searchable-controls-ui.js`, rebuild localhost hosted bundles, then run `node scripts/v5-search-suggestions-browser.cjs BASELINE_SOURCE OPTIMIZED_SOURCE HOST_DIR` with Playwright installed. The benchmark uses synthetic state, the shipped public catalog, and no live endpoints.

| Chromium viewport | Original median | Patched median |
| --- | ---: | ---: |
| 320px | 13.0 ms | 1.8 ms |
| 390px | 13.3 ms | 1.9 ms |
| 1280px | 13.6 ms | 1.8 ms |

Each sample is the combined computation for six searches with broad and narrow terms, interleaved for 21 measured runs after warmup. This measures ranking only, not full keypress-to-paint, page load, a real phone, or hosting cost. For each width, all 96 query cases returned the same ordered top 12 from the 649-name and 348-area catalogs or small tie/diacritic fixtures. On the patched hosted copy, explicit tap/keyboard selection opened Pikachu and Unova Route 10 without changing Dex or route checklist progress. The existing full Dex integration browser suite also passed at 390/1280 and all 1,789 native tests passed. No deployment.

## December 11 integration note
The runtime already reuses the collator and normalized candidate text; the current matcher intentionally returns all matches before the UI limits visible suggestions to twelve, with optional typo matching. Do not apply the historical patch. The benchmark now compares top-12 results and uses current Dex detail and area selection controls. Its historical timing values above are not a measurement of the current candidate. The deployed #946 parity test and current mobile lookup regressions separately protect ranking, typo matching, result counts and explicit touch selection. Re-run this optional local browser benchmark before claiming updated performance numbers.
