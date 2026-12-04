# Objective navigation benchmark

Run `node scripts/benchmark-v5-navigation.cjs` from this checkout, or pass an alternate checkout's absolute path to benchmark it without modifying it. The JSON reports exact correctness independently of timing; a legacy incorrect result is reported, not treated as a harness error. Two warm-up calls, seven measurements per case, no wall-clock assertion in CI. Fixtures use the actual Challenge, Route Tools, and Tile Path implementations, synthetic reviewed grids and linked items only. No UI, network, private maps, or game data.

## Dec 4 measurement

Linux x64, Node v24.22.3. Base `6fe63180f20afa078d087b19f94ee04b82179db6`; [PR #21](https://github.com/Aalund21/pokemmo-companion/pull/21) `97505c8e0fb834757b9a53c7066f5e40231860bf`. Medians and maxima in milliseconds:

| Grid / objectives | Base median / max | #21 median / max | Correctness |
| --- | ---: | ---: | --- |
| 600 tiles / 40 separated | 1.36 / 2.72 | 0.97 / 1.68 | Both chose sole reachable target and found 39 unreachable |
| 10,000 / 205 separated | 4.33 / 6.17 | 5.16 / 9.78 | Base missed sole reachable target; #21 picked it and found 204 unreachable |
| 20,000 / 500 separated | 7.83 / 8.72 | 16.25 / 27.36 | Base missed sole reachable target; #21 picked it and found 499 unreachable |
| 20,000 / 500 reachable | 22.36 / 33.10 | 69.51 / 85.79 | Base chose candidate 99; #21 chose nearest candidate 499 |

The base above 100 candidates is faster partly because it does less and returns incorrect results. Do not reintroduce truncation. The synchronous dense case exceeded 50 ms on this host. Five batches prepared the grid five times and expanded 89,581 tiles on a 20,000-tile grid; those counters, unlike timings, were identical in all seven samples. The separated 500-target case expanded 50,000 tiles over five batches for a 10,000-tile reachable component.

Treat the 500-target case as an engine stress test, not typical saved-map workload. This does not measure browser event-to-paint, real device latency, or multi-map/trainer/field-gate cases. Before shipping dense target sets, measure actual target distributions and event-to-paint on a low-end phone. A separate optimization could reuse the prepared graph/frontier across compatible chunks during one query and reconstruct a full path only for the winner. Preserve mandatory priority, stable ties, per-target unreachable diagnostics, transition freshness, exact access, and timed obstacles; do not cache across character/access/revision/time changes.
