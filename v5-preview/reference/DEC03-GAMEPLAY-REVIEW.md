# December 3 gameplay reference audit (review candidate)

Agent: ChatGPT. Scope: offline manual review of user-authorized gameplay recordings; no changes to runtime modules, no raw footage, screenshots, account information, chat transcripts or market prices published. Base: 6fe63180f20afa078d087b19f94ee04b82179db6. Branch: review/v5-dec03-desert-resort. Keep main and v5-development unchanged until reviewed.

## Verified observations and remaining gaps

Source: local user recordings, December 3 2026, sampled visually at intervals; timestamps are clip-relative. This is a candidate reference, not an approved exhaustive area map.

### Desert Resort (Unova)
Long clip A (9:30): Nimbasa City 0:00–0:20; Route 4 around 0:40–1:40; Desert Resort (Outer) around 2:20; Desert Resort (Inner) around 9:00. Long clip B (7:41): inner entrance around 0:00, doctor battle around 1:40–3:20, inner terrain 4:00 and 6:00–7:20. Preserve distinct inner/outer area IDs; route transition and exact collision tiles need frame-by-frame verification. Do not use screenshot pixels as canonical map coordinates.

Fixed NPC: Doctor Jerry, near the Inner entrance. First observed roster member Audino Lv29 (B 2:00); second Solosis (B 3:10, battle history); victory explicitly names Doctor Jerry. Solosis level and precise reward still unverified. Doctor's post-victory healing should be verified independently before making it an automatic checkpoint. Story progression should use explicit trainer victory, not wild encounter outcomes.

Winter encounter panel, Desert Resort (Inner), B 4:20. All visible rows use Grass encounter type. Morning/day/night percentages and level ranges:
| Species | Levels | Morning | Day | Night |
| --- | --- | --- | --- | --- |
| Trapinch | 22–23 | 5* | 5* | 5* |
| Sandile | 20–22 | 25 | 25 | 10 |
| Sandshrew | 21–22 | 15 | 15 | 10 |
| Dwebble | 21–22 | 10 | 10 | 15 |
| Sigilyph | 21–22 | 10* | 10* | 10* |
| Maractus | 22–23 | 10 | 10 | 15 |
| Darumaka | 20–22 | 20 | 20 | 30 |

*Merged time cells interpreted as all-day. Visible rows total 95% per time; do not normalize, fill the missing 5%, or mark complete. Other seasons and remaining rows unverified. Distinguish in-game encounter method label Grass from the rendered desert sand terrain.

### Evidence recognition
Long clip A shows chat tab settings and mixed Global/Trade/Battle messages (3:40–4:40, 6:20, 8:00–8:40), battle turn start, move, accuracy drop, weather damage, Leftovers recovery, and faint events. Capture/battle UI and Pokémon summary show nature, species, level, EVs, happiness, held item and stats normalized to level 50 (6:40–7:20). Recognizers must distinguish actual level and normalized stat display, IV/EV panels, captured versus merely encountered, current weather versus seasonal probabilities, and trainer battle versus wild battle. Use synthetic/redacted fixtures and manual review only. Ignore unrelated chat and avoid collecting user handles. Treat third-party alpha notifications as unverified separate sources, never authoritative game events.

### Berry metadata (short clip)
The market is sorted Newest in the observed footage; listed quantities and prices do not establish sales velocity, cheapest price or profitability. Keep all actual GTL observations local-only. Tooltips expose stable NPC sell price, flavor descriptors, growth hours, thirst category and wilt hours as distinct fields.
- Chesto: 16 h growth, thirsty, 8 h wilt, NPC sell 400 (0:20).
- Ganlon: 67 h growth, not very thirsty, 8 h wilt, NPC sell 550 (0:50).
- Apicot: 67 h growth, not very thirsty, 8 h wilt (1:00; verify high-resolution before promoting).
- Coba: 42 h growth, not very thirsty, 8 h wilt (1:30).
- Aguav: 20 h growth, thirsty, 8 h wilt (1:40).
- Enigma: 42 h growth, not very thirsty, 8 h wilt (2:00).
- Rabuta: 20 h growth, thirsty, 8 h wilt (2:10).
- Durin: 42 h growth, not very thirsty, 8 h wilt (2:20).
- Figy: 20 h growth, thirsty, 8 h wilt (2:30).
Do not translate qualitative thirst to precise watering intervals without verification. Compare with current berry reference before promotion. Separate NPC sell value from GTL listing price, and compute net profit per plot-hour after actual seed/tool/fees and observed yield; no claim about demand based solely on amount listed.

## Next actions
Compare observations against area/roster/berry reference; review remaining encounter rows and Solosis level at denser intervals, then promote only verified fields via separate tested changes. Keep raw evidence local and private. No live chat ingestion or automated game access.

Tests: visual sampling completed; no application code modified; no automated app tests run. No deployment.
