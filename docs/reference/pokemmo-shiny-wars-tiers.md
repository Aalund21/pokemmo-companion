# Shiny Wars 2026 species tiers

The [official 2026 forum chart](https://forums.pokemmo.com/index.php?/topic/198507-pokemmo-shiny-wars-2026/) is the scoring and species-tier source. It has 282 named chart anchors across eight tiers and states the ordinary tier is shared across an evolution line. In the app, this is a year-stamped species reference, not an active competition, encounter rate, eligibility check, alert priority, or evidence of a shiny specimen. Shiny Alpha and Legendary/Mythical scores follow separate event rules; an Alpha alert badge refers only to the ordinary species line. Existing copied callouts, alert timestamps, and source metadata are not changed.

The normalized table covers 601 of the 649 National Dex species through Unova. It joins chart anchors to the English names and canonical family IDs in [PokéAPI species and names CSVs, pinned to 5787c89](https://github.com/PokeAPI/pokeapi/tree/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv), used only as identity and family evidence. Exact chart entries take precedence. The chart explicitly splits Shedinja (0) from Nincada (2), so Ninjask uses its direct Nincada branch (2), not Shedinja. The two Nidoran species are separate. No rank is inferred for unnamed alternate forms, unknown labels, or unlisted or ambiguous lines. The remaining 48 unlisted species are not presumed unavailable or shiny-locked. No artwork or private data was included.

Local browser regression: `node v5-preview/tests/shiny-tier-browser.cjs` with Playwright and Chromium installed.

## PokéAPI attribution for name and family identity data

Copyright (c) © 2013–2023 Paul Hallett and PokéAPI contributors (https://github.com/PokeAPI/pokeapi#contributing). Pokémon and Pokémon character names are trademarks of Nintendo.

All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

* Neither the name of PokéAPI nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
