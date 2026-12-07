# Catch-first Pokémon card layout

Portable patch for hosted #386 `7b0d5d1058228ee92a6e90152fa6fcda985c1bac`, scoped to Adventure → Pokédex → Reference. Originally requested from an iPhone screenshot; no owner screenshot or data included.

- Name and National number first, then colored type badges, generation, and historical Shiny Wars tier.
- Always-visible image preview with a single row of compact Normal, Shiny, Alpha, and Shiny Alpha appearance controls on phone widths. The external artwork preference still applies.
- Standard species catch rating and contextual ball recommendation, plus one optional existing calculator. No catch formula or inputs changed; omit the duplicate base-rating row in the calculator when the card already shows it.
- Shiny catch chance and odds of encountering a shiny are distinct. There is no verified separate after-encounter Shiny catch rate in the app; the ordinary calculator is not asserted valid for special encounter rules. [PokeMMO Support](https://support.pokemmo.com/knowledgebase/article/shiny-rate) documents the 1 in 30,000 encounter baseline for eligible Pokémon.
- Areas next, using exact named encounter rows: method, floor/levels when present, season, method requirements, supplied weather/time conditions, and listed rarity without turning raw codes into percentages. Existing source-only lure/gift/trade/fossil leads and links retained. No new claims about route or species availability.
- Stats and combat information remain accessible below the locations. Source citations and artwork attribution are tucked into Sources, closed by default; the brief PokeMMO-vs-reference labels remain so data is not misrepresented.

Exact clean apply verified. Browser regressions cover fresh data, synthetic import, weather and Surf requirements, card order, artwork variant, compact mobile buttons, and source disclosure toggling. WebKit and native iPhone not tested locally. No merge, deployment, new asset, or game access.
