# Pokédex type-matchup audit — 2026-12-10 UTC
Scope: base/default entries #001–649, compact cards, and detailed-card matchup rendering. This is not an availability audit or a check of alternate forms, type-changing abilities, moves, or battle effects.

## Source comparison
- [PokeMMO Pokémon roster](https://pokemmo.shoutwiki.com/wiki/Pok%C3%A9mon): 649 distinct IDs, no missing IDs. Compare number, normalized first species name (strip trailing source-note markers), and the sorted one- or two-type set. All resolved typings after #833 match.
- [PokeMMO type chart](https://pokemmo.shoutwiki.com/wiki/Type): all 289 single-typing attacker/defender cells agree with the app. Dual-type math multiplies the two constituent cells; immunity takes precedence by multiplication by zero.
- Public community references, not live-client verification. Source annotations about availability were not imported. No copied page, artwork, or player data is included. Browser tests compare digests of the normalized source results.

To reproduce the digests: use the source tables above; convert species rows to `[number, name, sorted lower-case types]` in ascending Pokédex order. Use Unicode NFKC, lowercase, straight apostrophes, and trim spaces in names; omit bracketed source-note suffixes. Convert the chart to `[uppercase column types, [[uppercase attacker, numeric row multipliers], …]]` in the published row/column order. Serialize compactly with JavaScript `JSON.stringify` and hash with SHA-256. See the test for the pinned checksums.

## Regression
Check all 649 rendered compact cards per viewport and every one of the 106 distinct base-type sets in a detailed popup at 390px. Compare the drawn chips with the calculated types, including empty rows and double multipliers. At 320px, integer width rounding sometimes accepted a partially clipped final chip (e.g. Ground on Charizard's Immune row); use the chip's actual bounding edge instead. This preserves card size and selects the next shorter visual representation when needed.

From the repository root with Playwright installed:
```sh
node v5-preview/tests/dex-full-matchup-audit-browser.cjs
V5_TRACKER_TEST_ENGINE=webkit node v5-preview/tests/dex-full-matchup-audit-browser.cjs
```
