# Gym rematch source reconciliation, 2026-12-05

Comparison: [integrated candidate c6ef012](https://github.com/Aalund21/pokemmo-companion/commit/c6ef012c4bcf9f2707c75f3a92a0721034c26dd1) vs the three pinned community references in this draft. The integrated candidate already lists 41 gyms and 205 rosters. Do not load or merge a competing runtime list for the same leaders. This is a separate reconciliation record, not a statement of current game coverage or roster order.

| Gym | Integrated variants 1–5 → independent variant number | Exact agreement |
| --- | --- | ---: |
| Brock | 2, 5, disputed, 3, 4 | 4/5 |
| Misty | 3, 1, 4, 2, 5 | 5/5 |
| Brycen | 3, 2, form unspecified, 5, 4 | 4/5 |

Compared unordered species memberships, normalizing case, punctuation and explicitly named Frost Rotom aliases only. The displayed roster numbers are source-local, not sequence evidence.

- Brock sheet-3 and [pinned Wiki roster 1](https://pokemmo.shoutwiki.com/w/index.php?title=Brock&oldid=64220#Rematch) share five slots. The former says Machamp, the latter Ninetales, also listed in a [player's historical guide](https://forums.pokemmo.com/index.php?/topic/74768-gym-leader-rematches-guide/). No confirmed patch/version for that difference. Preserve per-source rows or a labeled unresolved slot, not a seven-member union or silent overwrite.
- Brycen sheet-3 says Rotom without specifying form. The [pinned Brycen set](https://pokemmo.shoutwiki.com/w/index.php?title=Brycen&oldid=66543#Rematch) says Frost Rotom and a [player report](https://forums.pokemmo.com/index.php?/topic/75473-list-of-hidden-pokemons-for-pokedex/&do=findComment&comment=1500621) reports that form at this gym. Keep the general label as form unspecified; allow an explicitly observed Frost Rotom as compatible but not a form confirmed by the sheet. Avoid broad aliases across unrelated Rotom forms.
- The integrated catalog flags repeated Mantine at Ecruteak and Flygon at Driftveil as requiring source review. Preserve the flags and don't infer replacements.

[Browser QA and recovery recommendation](https://github.com/Aalund21/pokemmo-companion/pull/164#issuecomment-7440341364): tested the prospective Routes roster form at mobile and desktop sizes; validate candidate observations before saving and recover invalid stored drafts on read. The 205-team catalog and UX are owned by the primary integration; only this separate research record is proposed here.

## December 12 follow-up: all historical groups

Compared historical PR #164 head `fe5e1ef428fef9cbc980787a67a05577b3375cb4` with private beta `3a44c9865f9b7cac09ccd5722df50939e5bd697d`. The 205 historical rows span 41 groups. The current seed contains 181 variants across 37 scoped groups; 179 historical rows match those seed memberships. The 20 conditional historical rows were compared separately with current source-listed Cilan, Chili, Cress and Iris route rematch stages. Fifteen match without form-label normalization; two more match explicit Heat Rotom / Rotom Heat word order. Total: **196 of 205 historical rows matched**, not a claim of present-day coverage, order, moves or verified battle availability. Comparisons use unordered six-member multisets, case/punctuation normalization and the explicit Heat Rotom alias; no base-form substitution.

| Historical group / row | Historical evidence | Current comparison / disposition |
| --- | --- | --- |
| Ecruteak Ghost / sheet-1 | Gengar, Mismagius, Mantine, Cofagrigus, Exeggutor, Mantine | Flagged repeated Mantine; no replacement inferred. |
| Striaton Grass / sheet-1 | Ferrothorn, Crustle, Torterra, Simisage, Rotom, Jumpluff | Cilan team 5 names Mow Rotom; sheet form unspecified. |
| Striaton Water / sheet-4 | Stoutland, Gyarados, Carracosta, Vaporeon, Floatzel, Simipour | Cress team 3 lists Feraligatr rather than Carracosta. |
| Striaton Water / sheet-5 | Simipour, Stoutland, Slowbro, Floatzel, Seismitoad, Swampert | Cress team 1 lists Slowking and Wash Rotom instead of Slowbro and Floatzel. |
| Castelia Bug / sheet-3 | Smeargle, Heracross, Flygon, Crustle, Ariados, Leavanny | Historical row explicitly flagged; retain for review, not a new runtime team. |
| Nimbasa Electric / sheet-5 | Luxray, Arcanine, Rotom, Stunfisk, Emolga, Zebstrika | Historical row explicitly flagged; retain for review, no inferred form. |
| Driftveil Ground / sheet-2 | Hippowdon, Sandslash, Excadrill, Flygon, Gliscor, Flygon | Flagged repeated Flygon; no replacement inferred. |
| Icirrus Ice / sheet-3 | Vanilluxe, Mamoswine, Weavile, Beartic, Rotom, Glalie | Brycen pinned roster specifies Frost Rotom; sheet form unspecified. |
| Pewter Rock / sheet-3 | Aerodactyl, Slowbro, Machamp, Rampardos, Heracross, Steelix | Brock pinned roster specifies Ninetales rather than Machamp. |

The conditional comparison uses the explicitly named current opponent and corresponding historical type label, not proof of opponent identity from the historical sheet alone. All five Dragon rows match the Iris source-listed teams; no Drayden assignment is made. No seven-member union or alternative runtime roster is created. The separate Cynthia transcription has six teams, 36 members, and unresolved location/battle stage; two memberships coincide with existing Undella and Sinnoh records, but that does not establish the other four or prove the source's scope. Preserve the original archive rather than attaching its unreviewed stats or moves to a live trainer.

No private screenshots, additional game access, live verification or runtime changes. These nine historical rows and the separately scoped Cynthia evidence remain review questions, not blockers to using the existing source-labeled roster interface.
