# Unova story-gate reference

Scope: first-story, direction-specific checkpoints for five canonical Unova connections. The underlying sources are public player walkthroughs, not an official guarantee or new gameplay verification. The references are attached to exact existing connections by area ID and destination name. They are useful as a “what do I do next?” explanation, not as proof of an open tile route.

- Route 6 → Chargestone Cave: wait for Clay to clear the entrance. Do not infer access from the Mistralton exit.
- Route 7 → Twist Mountain: Skyla's badge and the Route 7 Cheren win. The Surf award is not a requirement to Surf onto the stairs. Winter changes the interior route; the Icirrus-side entrance is a separate approach.
- Route 8 → Tubeline Bridge: receive the Dark Stone in Nacrene, then win the Route 8 Bianca fight. Other Bianca battles do not count. The Moor of Icirrus is not a documented bypass. To continue, cross east to Route 9; Shopping Mall Nine is off the north side of that area.
- Opelucid → Route 10: obtain the final badge and follow Juniper’s post-gym story prompt if needed.
- Route 10 → Victory Road: pass the eight badge gates; this is not clearance of Victory Road or the League.

The module does not overwrite gate fields in the base graph. Call `annotations(canonicalRoutes, {character, run, evidence})` to show the matching advisory alongside a connection. Only exact character, run and region matches with a confirmed fact count. “Documented checkpoints met” does not grant automatic routing, certify map/floor geometry, mark trainer completion, or create the reverse link. This keeps it compatible with the unreviewed-edge treatment in PR #57 and with local ownership of the route data. No profile reads or writes, private footage, or gameplay access.

Open items for a future authorized evidence pass: pre-badge staging access at Dragonspiral Tower versus upper story progression, the two ends of Twist Mountain under different seasons, exact gate and door landmarks, and the optional Mistralton Cave Surf approach versus the main Chargestone route. No tiles or gate coordinates are invented.
