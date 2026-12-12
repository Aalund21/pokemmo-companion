# Encounter floor checks for playthrough routing

A reviewed grass, cave, or interior encounter can have a location scoped to a specific floor. Before this patch, a locally attached zone with the same region and encounter key could send a player to a different floor, or to a map whose source named a different canonical area.

When choosing an advisory hunt waypoint, an explicit numeric floor suffix, such as `Tower (2F)` or `Cave B1F`, now needs that exact floor on the map. Missing floor evidence cannot satisfy an explicitly floored row, and basement and above-ground floors do not alias. When the local map already names a canonical area through reviewed visual/candidate provenance, disagreement with the requested area rules it out. Unfloored rows retain existing zone behavior without inferring one. Zone revision and imported species/method checks remain in force.

This change neither certifies terrain nor infers French/alternate floor labels, current season, weather, lure state, or encounter availability. It does not modify or delete map data and does not treat arriving as a catch. A kept-out waypoint remains unmapped for the playthrough; review exact floor labels and geometry rather than copying a zone to an adjacent floor.
