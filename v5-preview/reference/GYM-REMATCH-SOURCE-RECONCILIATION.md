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
