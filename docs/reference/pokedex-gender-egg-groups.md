# Pokémon gender symbols, ratios and Egg Groups

Portable owner follow-up for the catch-first Pokédex card. Apply after #388 and #389 (tested together on hosted #386 `7b0d5d1`). Run `git apply --check` first. The Pokémon name is followed by the applicable ♂/♀ symbols, with accessible labels, before the National number. Genderless species show neither symbol and explicitly say Genderless below the image. The gender percentages and Egg Groups appear directly below the appearance controls and above catch rates; duplicate species-profile lines were removed.

Imported PokeMMO data is preferred for each field separately. If absent, the clearly labeled National fallback comes from the existing licensed [pinned PokéAPI CSV revision](https://github.com/PokeAPI/pokeapi/tree/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv): join `pokemon_species.csv` and `pokemon_egg_groups.csv` by national species ID, decode female eighths (`-1` = genderless), and map `egg_groups.csv` IDs to their display names. A genderless label is not the same as an Undiscovered Egg Group. The source is inside the collapsed Sources section; no new asset, encounter, or PokeMMO breeding rule is inferred.

Clean apply checked. No game access, merge, or deployment. Physical iPhone and WebKit not tested locally.
