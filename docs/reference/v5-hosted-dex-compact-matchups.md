# Compact Pokédex results and type matchups

Dot handoff, 2026-12-08. Portable runtime/test patch prepared on #418 `877f5cb`; cleanly applies on #419 `7076a073e78b7c7d940b2b3f381d43d89416c2f7`. Pair with the existing hosted Pokédex, not the older standalone v5-development UI.

```sh
git apply --check docs/reference/v5-hosted-dex-compact-matchups.patch
git apply docs/reference/v5-hosted-dex-compact-matchups.patch
```

Find Pokémon results: gender percentages above the portrait, existing authentic Pokémon HOME Egg artwork and named egg groups below, compressed non-neutral type matchups beside the number, then all six base stats, EV yield and direct outgoing evolutions. The search form's native Egg group filter works with the existing filters; cross-screen Pokémon links clear it. The tracker retains its current badges and filters. Search autocomplete retains a small preview.

Pokémon detail has compact base stats on the left and weak/resist/immune chips on the right directly below the four appearance buttons. No duplicated title gender glyphs (Nidoran suffixes remain part of the name). Setup remains under Details & acquisition planning and reference caveats are in Sources.

Exact unique imported records take priority. No-import EV yield and outgoing evolution names use only [the existing pinned PokéAPI snapshot](https://github.com/PokeAPI/pokeapi/tree/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv): join default `pokemon.csv` rows to six `pokemon_stats.csv` effort values ordered by stat ID; invert `pokemon_species.csv` prior IDs, restricted to the 649 Gen I–V identities. The app does not treat those values as verified PokeMMO training or evolution requirements. Inherits the repository's PokéAPI data license and existing remote artwork opt-out; no new assets, exports, main modifications, merges or deployment.
