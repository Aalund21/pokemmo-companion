# December 3 gameplay reference audit (review candidate)

Agent: ChatGPT. Scope: offline manual review of user-authorized gameplay recordings; no changes to runtime modules, no raw footage, screenshots, account information, chat transcripts or market prices published. Base: 6fe63180f20afa078d087b19f94ee04b82179db6. Branch: review/v5-dec03-desert-resort. Keep main and v5-development unchanged until reviewed.

## Verified observations and remaining gaps

Source: local user recordings, December 3 2026, sampled visually at intervals; timestamps are clip-relative. This is a candidate reference, not an approved exhaustive area map.

### Desert Resort (Unova)
Long clip A (9:30): Nimbasa City 0:00–0:20; Route 4 around 0:40–1:40; Desert Resort (Outer) around 2:20; Desert Resort (Inner) around 9:00. Long clip B (7:41): inner entrance around 0:00, doctor battle around 1:40–3:20, inner terrain 4:00 and 6:00–7:20. Preserve distinct inner/outer area IDs; route transition and exact collision tiles need frame-by-frame verification. Do not use screenshot pixels as canonical map coordinates.

Fixed NPC: Doctor Jerry, near the Inner entrance. First observed roster member Audino Lv29 (B 2:00); second Solosis (B 3:10, battle history); victory explicitly names Doctor Jerry. Solosis Lv29 (B 2:55), observed reward 1856 (B 3:15), explicit post-victory healing dialogue (B 3:15–3:25). Actual HP restoration and first-battle/rematch/progression variant remain unverified. Current route JSON has two unknown species at Lv23/Lv21 and listed reward 1288; preserve the older source-listed configuration rather than assume the observed variant is universal. Story progression should use explicit trainer victory, not wild encounter outcomes.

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

*Merged time cells interpreted as all-day. Seven ordinary rows total 95% per time. At B 4:21–4:25 the scroll reaches the bottom, showing the additional rows below. The two horde rates sum to 5%; retain as separately labeled encounter-group rates, not per-Pokémon probabilities. Other seasons remain unverified. Distinguish in-game encounter method label Grass from the rendered desert sand terrain.

Additional winter rows (B 4:23), directly observed:

| Species | Levels | Method | Rate/condition |
| --- | --- | --- | --- |
| Larvitar | 26 | Grass / lure | Lure; rate not shown |
| Dwebble | 18–19 | Grass / horde icon | 2.5% merged time cells |
| Sigilyph | 18–19 | Grass / horde icon | 2.5% merged time cells |
| Rufflet | 22–24 | Shadow | Special |
| Vullaby | 22–24 | Shadow | Special |
| Sigilyph | 22–24 | Shadow | Special |

Thirteen observed rows total; no assumption about horde size or lure/special probability. Do not collapse multiple methods for the same species.

### Item, navigation and catch verification
- B 0:00–0:50: inner entrance gate to south; doctor on eastern cliff edge north of gate; nearby second NPC. B 1:40: doctor dialogue triggered. B 3:25: post-battle healing dialogue, doctor still at cliff corner.
- B 6:21–7:25: narrow sandy passage bounded by cliff/rock terrain, one accessible item niche on the south edge of a reddish raised rock area; explicit Fire Stone ×1 confirmation at 7:25. Existing route file lists Fire Stone NW of Gaven; identity and absolute grid still not verified.
- B 5:33–5:49: successful Sandshrew capture, Pokédex addition and experience; B 5:57 captured Pokémon summary; B 6:05–6:13 a separate Sandshrew encounter ends with escape. Do not classify experience, throw, or encounter as capture on their own. Repeated instances of same species must be distinct events.
- Exact path tiles, blocked cells and unseen exits remain unknown. Avoid treating isolated footage positions as proof of adjacency.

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
Compare observations against area/roster/berry reference; review remaining seasons and battle configuration, then promote only verified fields via separate tested changes. Keep raw evidence local and private. No live chat ingestion or automated game access.

Tests: initial and denser visual sampling completed; no application code modified; no automated app tests run. No deployment.
