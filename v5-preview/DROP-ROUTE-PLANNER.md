# Multi-area farming planner (experimental engine)
 
Uses the existing directed V5PathGraph shape, reviewed edges only, exact unlocked requirements, and separately supplied per-edge travel seconds/cost. No assumed reverse connections or default speed. Reviewed edges still require actual timing evidence. Unknown paths, initial readiness, or repeated resource cooldown block a complete plan; unknown yield or probability blocks profit estimation, not route timing. No real map timing or game data added.
 
Choose 1–6 distinct sites, fixed visit sizes and 1–20 repetitions. Each site has its own initial readiness and cooldown, conservatively counted from visit completion. Choose no healing, manually costed item refills, or reviewed Pokémon Center detours (zero healing fee; travel time/cost retained). Healing units are a user-supplied abstract capacity, not battle damage simulation. A visit requiring more than full capacity must be split. No travel damage assumed. All sites target the same item, with manual price/fee. Optional return to start.
 
Exhaustively compares permutations of selected sites with a fixed repeated order, fastest reviewed timed paths (cost breaks equal-duration ties), and locally fastest center detours. Not a global optimum over variable visit sizes, alternative timed paths, center choices, dynamic respawns, or mixed items. Unknown rate/quantity falls back to shortest time, with no profit invented. Exact route evidence must be verified independently.
 
Integration pending: select canonical area/site IDs and actual reviewed timing records; resource cooldowns, availability, gate evidence, center access, account progress and UI. No game interaction, automatic tracking, or deployment. Synthetic fixture routes only.
