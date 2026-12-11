# Area wiki routing audit — Dec 9, 2026

Scope: all 348 area records in hosted Git tree `97f2750a2d14703f5fbbb1ca89c6474b7430bce6`. This is the app's area inventory, not a claim that it contains all PokeMMO floors or interiors. See #5 and #124. This review changes no runtime routing or player data.

| Region | Area records | Wiki page text | Indexed wiki text | Access denied | URL unresolved |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kanto | 60 | 48 | 8 | 2 | 2 |
| Johto | 67 | 37 | 23 | 3 | 4 |
| Hoenn | 78 | 36 | 5 | 35 | 2 |
| Sinnoh | 83 | 54 | 0 | 29 | 0 |
| Unova | 60 | 39 | 11 | 7 | 3 |

Page text was retrieved for 214 records, indexed wiki text for another 47, and 87 remain unresolved for wiki coverage. “Wiki page text” means a matched rendered result, not independently verified current gameplay or a promise that all article sections were present. “Indexed wiki text” is a review lead, not equivalent to the whole page. Some opened pages lack usable navigation prose. Automated tags come only from narrative-looking text, are search hints, and are not a classification of passability. Blank tags do not imply a lack of restrictions. No copied wiki wording, assets, or recorded player media are included.

## Rules before using this evidence in a route

- Use the location prose and entrance/exit detail, not the standard sidebar HM icon strip (Route 4's matching page displays a long generic list).
- Treat travel from a named entrance, crossing the entire area, and reaching an optional stop as separate requirements. A ledge or current can be a directed edge; a route with a gated part can still have reachable attractions.
- Distinguish source-listed sectors/landmarks from reviewed collision tiles. Do not place precise item or NPC pins or claim a shortest walking path from prose alone.
- Community descriptions can contain mainline leftovers. Corroborate contradictory or consequential story gates and validate them in both directions before changing the planner. Keep user/repo evidence separate from source claims.
- Continue unresolved rows with exact canonical source titles, PokeMMO forum walkthroughs/official notes, and already-preserved footage where relevant. Do not ask for grid footage.

## Review queue — examples read against the hosted route records

| Area and source | What the prose adds | Acceptance case / integration gap |
| --- | --- | --- |
| [Kanto Route 4](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_4) | The eastern ridge is a drop toward Cerulean. The described return options are Route 24 water via the Cerulean Cave vicinity, Fly to a western landing, or Diglett's Cave with the relevant Route 2 Cut connection. | Deny direct reverse walking. Only offer each actually available detour; assign no exact landing tiles. Route 4 has one coarse Mt. Moon connection for both mouths, and the Surf approach currently exists on the Route 24 side plus a Route 4 note. |
| [Kanto Route 2](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_2) | The forest-side path and the Diglett's Cave side are separated; Cut opens connecting gaps, while the cave reaches the east independently. | Current Route 2 record places Cut on its coarse Diglett's Cave edge. Split west-to-east Cut transitions from arrival on the eastern cave apron so no false blanket gate. |
| [Kanto Route 5](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_5) / [Route 6](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_6) | Route 5 has a southbound middle and two-way flanks. Route 6 distinguishes Saffron-side drops from the underground door. | Both subway doors must be separate from guarded Saffron access; apply directional restrictions to ledges, not all movement in the area. The broad Route 6 links are unresolved in the route record. |
| [Kanto Route 7](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_7) / [Route 8](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_8) | Gaps permit both directions across Route 7 terraces; the roadside Route 8 path is separate from the Cut-gated grass. | Before Tea, retain north–south and east–west underground bypasses as different routes; no blanket Cut for Route 8 traversal and no blanket one-way terrain for Route 7. Preserve existing source notes. |
| [Kanto Route 10](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_10) | Power Plant has a water approach and an exit-only back door. The Pokémon Center to north tunnel segment has a Cut option or a walk-around by a trainer. | Keep the Surf entry and back-door exit distinct, separate Rock Tunnel mouths, and verify the walking fallback and trainer trigger before marking either compulsory. Current Power Plant graph connection is Surf only. |
| [Kanto Route 12](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_12) / [Route 16](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_16) | The Route 11 junction Snorlax and the Cycling Road Snorlax are different encounters. North Route 16 Cut leads to the Fly gift independently of the bicycle-only road. | Verify two separate blockade clears; do not use one cleared flag for both. Don't gate the Fly-gift spur on the Bike. |
| [Hoenn Jagged Pass](https://pokemmo.shoutwiki.com/wiki/Jagged_Pass) | Descending ledges and Acro Bike ascent are different. Source associates the first access with the Mt. Chimney story sequence. | Reuse existing uphill Acro Bike/downhill links; test pre/post story separately. Do not apply the story gate to every approach without confirmation. |
| [Hoenn Fiery Path](https://pokemmo.shoutwiki.com/wiki/Fiery_Path) / [Route 118](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_118) | Fiery Path through travel is separate from Strength-gated loot. Route 118 east beach can be entered from the north without crossing from the Mauville side. | Preserve the normal tunnel bypass before desert access; scope Surf to the west–east water crossing, not arrival at the east beach. |
| [Johto Dark Cave](https://pokemmo.shoutwiki.com/wiki/Dark_Cave) | Separate Route 45/31/46 mouth sectors; internal leads involve ledges, Surf and in one direction Rock Smash. | Preserve the existing north-to-south advisory note. Confirm each internal link; never let a south entrance imply immediate access to Blackthorn or force a blanket Flash gate. |
| [Johto Ice Path](https://pokemmo.shoutwiki.com/wiki/Ice_Path) | The cave has several floor puzzles; the Strength puzzle uses boulders and floor holes. | Track puzzle-state transitions, not a straight link from Route 44 to Blackthorn; source does not provide machine-verified slide endpoints. |
| [Sinnoh Route 204](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_204) | The north and south outdoor sections meet via the Rock Smash crossing of Ravaged Path. Surf is a separate branch. | The current Route 204 record has both outdoor links individually ungated. Ensure the movement engine cannot combine them into a false pre-Rock-Smash through route. |
| [Sinnoh Mt. Coronet](https://pokemmo.shoutwiki.com/wiki/Mt._Coronet) / [Route 210](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_210) | Coronet's southern Route 207–208 through path, northern routes and summit have different conditions. Route 210 prose distinguishes optional Defog from a Rock Climb side stop. | Keep sector-level gates; verify the story checkpoint to summit separately. Do not replace Route 210’s Psyduck story gate with a fog requirement. |
| [Unova Route 4](https://pokemmo.shoutwiki.com/wiki/Unova_Route_4) / [Route 8](https://pokemmo.shoutwiki.com/wiki/Unova_Route_8) | Route 4 prose describes an interior checkpoint tied to Burgh; Route 8 separates the Dark Stone blockade and Bianca from the Icirrus entry. | Represent partial area access before badge/story completion; do not promote the whole Route 4 area to blocked. For Route 8, verify Bianca as a separate stage, not a substitute for the prior story flag. |
| [Unova Twist Mountain](https://pokemmo.shoutwiki.com/wiki/Twist_Mountain) | A worker is reported to block pre-Jet Badge entry; winter banks create some shortcuts while snow closes other tunnels. | Test seasonal entrances and internal edges separately; do not treat winter as globally open or closed. |

## Per-area coverage

Links point to reviewed text when retrieved, otherwise to the repository's existing candidate reference. This checklist is a continuation record, not a certified map.

### Kanto

| Area | Access this pass | Automatic prose hints |
| --- | --- | --- |
| [Altering Cave](https://pokemmo.shoutwiki.com/wiki/Altering_Cave) | Wiki text | — |
| [Berry Forest](https://pokemmo.shoutwiki.com/wiki/Berry_Forest) | Wiki text | terrain-or-stop |
| [Celadon City](https://pokemmo.shoutwiki.com/wiki/Celadon_City) | Wiki text | story-access, terrain-or-stop |
| [Cerulean Cave](https://pokemmo.shoutwiki.com/wiki/Cerulean_Cave) | Wiki text | field-move, terrain-or-stop |
| [Cerulean City](https://pokemmo.shoutwiki.com/wiki/Cerulean_City) | Wiki text | story-access |
| [Cinnabar Island](https://pokemmo.shoutwiki.com/wiki/Cinnabar_Island) | Wiki text | story-access |
| [Diglett's Cave](https://pokemmo.fandom.com/wiki/Diglett%27s_Cave) | Indexed wiki text | — |
| [Four Island](https://pokemmo.shoutwiki.com/wiki/Four_Island) | Wiki text | — |
| [Fuchsia City](https://pokemmo.fandom.com/wiki/Fuchsia_City) | Indexed wiki text | — |
| [Icefall Cave](https://pokemmo.shoutwiki.com/wiki/Icefall_Cave) | Wiki text | — |
| [Indigo Plateau](https://pokemmo.shoutwiki.com/wiki/Indigo_Plateau) | Wiki text | — |
| [Lavender Town](https://pokemmo.shoutwiki.com/wiki/Lavender_Town) | Wiki text | story-access, terrain-or-stop |
| [Mt. Ember](https://pokemmo.shoutwiki.com/wiki/Mt._Ember) | Wiki text | field-move |
| [Mt. Moon](https://pokemmo.shoutwiki.com/wiki/Mt._Moon) | Wiki text | — |
| [Pallet Town](https://pokemmo.shoutwiki.com/wiki/Pallet_Town) | Wiki text | story-access, terrain-or-stop |
| [Pewter City](https://pokemmo.shoutwiki.com/wiki/Pewter_City) | Wiki text | story-access, terrain-or-stop |
| [Pokémon Mansion](https://pokemmo.shoutwiki.com/wiki/Pok%C3%A9mon_Mansion) | Wiki text | story-access |
| [Pokémon Tower](https://pokemmo.shoutwiki.com/wiki/Pok%C3%A9mon_Tower) | Wiki text | story-access, terrain-or-stop |
| [Power Plant](https://pokemmo.shoutwiki.com/wiki/Power_Plant) | Wiki text | field-move |
| [Rock Tunnel](https://pokemmo.shoutwiki.com/wiki/Rock_Tunnel) | Wiki text | alternate-approach |
| [Rocket Game Corner](https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner) | Wiki text | — |
| [Rocket Warehouse](https://pokemmo.shoutwiki.com/wiki/Rocket_Warehouse) | Wiki text | — |
| [Route 1](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_1) | Wiki text | directional, terrain-or-stop |
| [Route 10](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_10) | Wiki text | directional, field-move, alternate-approach, terrain-or-stop |
| [Route 11](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_11) | Wiki text | field-move, terrain-or-stop |
| [Route 12](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_12) | Wiki text | story-access, terrain-or-stop |
| [Route 13](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_13) | Wiki text | terrain-or-stop |
| [Route 14](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_14) | Indexed wiki text | — |
| [Route 15](https://pokemmo.fandom.com/wiki/Kanto_Route_15) | Indexed wiki text | — |
| [Route 16](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_16) | Wiki text | field-move, story-access, terrain-or-stop |
| [Route 17](https://pokemmo.fandom.com/wiki/Kanto_Route_17) | Indexed wiki text | — |
| [Route 18](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_18) | Wiki text | directional, terrain-or-stop |
| [Route 19](https://pokemmo.fandom.com/wiki/Kanto_Route_19) | Indexed wiki text | — |
| [Route 2](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_2) | Wiki text | directional, field-move, story-access, terrain-or-stop |
| [Route 20](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_20) | Wiki text | directional, field-move, terrain-or-stop |
| [Route 21](https://pokemmo.fandom.com/wiki/Kanto_Route_21) | Indexed wiki text | — |
| [Route 22](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_22) | Wiki text | directional, story-access, terrain-or-stop |
| [Route 23](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_23) | Wiki text | field-move, story-access, terrain-or-stop |
| [Route 24](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_24) | Wiki text | terrain-or-stop |
| [Route 25](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_25) | Wiki text | directional, alternate-approach, terrain-or-stop |
| [Route 3](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_3) | Wiki text | directional, story-access, terrain-or-stop |
| [Route 4](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_4) | Wiki text | directional, field-move, story-access, alternate-approach, terrain-or-stop |
| [Route 5](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_5) | Wiki text | directional, field-move, story-access, alternate-approach, terrain-or-stop |
| [Route 6](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_6) | Wiki text | directional, story-access, alternate-approach, terrain-or-stop |
| [Route 7](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_7) | Wiki text | directional, terrain-or-stop |
| [Route 8](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_8) | Wiki text | field-move, story-access, terrain-or-stop |
| [Route 9](https://pokemmo.shoutwiki.com/wiki/Kanto_Route_9) | Wiki text | directional, terrain-or-stop |
| [S.S. Anne](https://pokemmo.shoutwiki.com/wiki/S.S._Anne) | Wiki text | — |
| [Safari Zone](https://pokemmo.shoutwiki.com/wiki/Safari_Zone_(Kanto)) | Unresolved URL | — |
| [Saffron City](https://pokemmo.shoutwiki.com/wiki/Saffron_City) | Wiki text | story-access, alternate-approach |
| [Seafoam Islands](https://pokemmo.shoutwiki.com/wiki/Seafoam_Islands) | Wiki text | — |
| [Seven Island](https://pokemmo.shoutwiki.com/wiki/Seven_Island_%28Town%29) | Access denied | — |
| [Silph Co.](https://pokemmo.shoutwiki.com/wiki/Silph_Co.) | Wiki text | — |
| [Six Island](https://pokemmo.shoutwiki.com/wiki/Six_Island_%28Town%29) | Access denied | — |
| [Underground Route 5-6](https://pokemmo.shoutwiki.com/wiki/Underground_Route_5-6) | Wiki text | terrain-or-stop |
| [Underground Route 7-8](https://pokemmo.fandom.com/wiki/Underground_Route_7-8) | Indexed wiki text | — |
| [Vermilion City](https://pokemmo.shoutwiki.com/wiki/Vermilion_City) | Wiki text | story-access, terrain-or-stop |
| [Victory Road](https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Kanto)) | Unresolved URL | — |
| [Viridian City](https://pokemmo.shoutwiki.com/wiki/Viridian_City) | Wiki text | field-move, story-access |
| [Viridian Forest](https://pokemmo.shoutwiki.com/wiki/Viridian_Forest) | Wiki text | — |

### Johto

| Area | Access this pass | Automatic prose hints |
| --- | --- | --- |
| [Azalea Town](https://pokemmo.shoutwiki.com/wiki/Azalea_Town) | Wiki text | field-move, story-access, alternate-approach |
| [Battle Frontier](https://pokemmo.shoutwiki.com/wiki/Battle_Frontier) | Wiki text | — |
| [Bell Tower](https://pokemmo.shoutwiki.com/wiki/Bell_Tower) | Wiki text | — |
| [Bellchime Trail](https://pokemmo.fandom.com/wiki/Bellchime_Trail) | Indexed wiki text | — |
| [Blackthorn City](https://pokemmo.shoutwiki.com/wiki/Blackthorn_City) | Wiki text | story-access, terrain-or-stop |
| [Burned Tower](https://pokemmo.fandom.com/wiki/Burned_Tower) | Indexed wiki text | — |
| [Cherrygrove City](https://pokemmo.fandom.com/wiki/Cherrygrove_City) | Indexed wiki text | — |
| [Cianwood City](https://pokemmo.shoutwiki.com/wiki/Cianwood_City) | Wiki text | directional, field-move, story-access, terrain-or-stop |
| [Cliff Cave](https://pokemmo.shoutwiki.com/wiki/Cliff_Cave) | Wiki text | — |
| [Cliff Edge Gate](https://pokemmo.fandom.com/wiki/Cliff_Edge_Gate) | Indexed wiki text | — |
| [Dark Cave](https://pokemmo.shoutwiki.com/wiki/Dark_Cave) | Wiki text | directional, field-move, terrain-or-stop |
| [Dragon's Den](https://pokemmo.shoutwiki.com/wiki/Dragon%27s_Den) | Unresolved URL | — |
| [Ecruteak City](https://pokemmo.shoutwiki.com/wiki/Ecruteak_City) | Wiki text | field-move, story-access, terrain-or-stop |
| [Embedded Tower](https://pokemmo.shoutwiki.com/wiki/Embedded_Tower) | Wiki text | — |
| [Frontier Access](https://pokemmo.shoutwiki.com/wiki/Frontier_Access) | Wiki text | — |
| [Glitter Lighthouse](https://pokemmo.shoutwiki.com/wiki/Glitter_Lighthouse) | Access denied | — |
| [Global Terminal](https://pokemmo.shoutwiki.com/wiki/Global_Terminal) | Wiki text | — |
| [Goldenrod City](https://pokemmo.shoutwiki.com/wiki/Goldenrod_City) | Wiki text | field-move, story-access, alternate-approach, terrain-or-stop |
| [Goldenrod Radio Tower](https://pokemmo.fandom.com/wiki/Goldenrod_Radio_Tower) | Indexed wiki text | — |
| [Goldenrod Tunnel](https://pokemmo.fandom.com/wiki/Goldenrod_Tunnel) | Indexed wiki text | — |
| [Ice Path](https://pokemmo.shoutwiki.com/wiki/Ice_Path) | Wiki text | — |
| [Ilex Forest](https://pokemmo.shoutwiki.com/wiki/Ilex_Forest) | Wiki text | — |
| [Indigo Plateau](https://pokemmo.shoutwiki.com/wiki/Indigo_Plateau) | Wiki text | — |
| [Lake of Rage](https://pokemmo.fandom.com/wiki/Lake_of_Rage) | Indexed wiki text | — |
| [Mahogany Town](https://pokemmo.shoutwiki.com/wiki/Mahogany_Town) | Wiki text | story-access |
| [Moomoo Farm](https://pokemmo.shoutwiki.com/wiki/Moomoo_Farm) | Wiki text | — |
| [Mt. Mortar](https://pokemmo.shoutwiki.com/wiki/Mt._Mortar) | Access denied | — |
| [Mt. Silver Cave](https://pokemmo.shoutwiki.com/wiki/Mt._Silver_Cave) | Unresolved URL | — |
| [Mt. Silver](https://pokemmo.shoutwiki.com/wiki/Mt._Silver) | Access denied | — |
| [National Park](https://pokemmo.shoutwiki.com/wiki/National_Park) | Wiki text | — |
| [New Bark Town](https://pokemmo.shoutwiki.com/wiki/New_Bark_Town) | Wiki text | — |
| [Olivine City](https://pokemmo.fandom.com/wiki/Olivine_City) | Indexed wiki text | — |
| [Pokéathlon Dome](https://pokemmo.fandom.com/wiki/Pok%C3%A9athlon_Dome) | Indexed wiki text | — |
| [Route 26](https://pokemmo.fandom.com/wiki/Johto_Route_26) | Indexed wiki text | — |
| [Route 27](https://pokemmo.fandom.com/wiki/Johto_Route_27) | Indexed wiki text | — |
| [Route 28](https://pokemmo.shoutwiki.com/wiki/Johto_Route_28) | Wiki text | story-access |
| [Route 29](https://pokemmo.fandom.com/wiki/Johto_Route_29) | Indexed wiki text | — |
| [Route 30](https://pokemmo.shoutwiki.com/wiki/Johto_Route_30) | Wiki text | directional, story-access, terrain-or-stop |
| [Route 31](https://pokemmo.shoutwiki.com/wiki/Johto_Route_31) | Wiki text | directional, story-access, terrain-or-stop |
| [Route 32](https://pokemmo.fandom.com/wiki/Johto_Route_32) | Indexed wiki text | — |
| [Route 33](https://pokemmo.fandom.com/wiki/Johto_Route_33) | Indexed wiki text | — |
| [Route 34](https://pokemmo.shoutwiki.com/wiki/Johto_Route_34) | Wiki text | field-move, terrain-or-stop |
| [Route 35](https://pokemmo.shoutwiki.com/wiki/Johto_Route_35) | Wiki text | story-access |
| [Route 36](https://pokemmo.shoutwiki.com/wiki/Johto_Route_36) | Wiki text | field-move, story-access, terrain-or-stop |
| [Route 37](https://pokemmo.fandom.com/wiki/Johto_Route_37) | Indexed wiki text | — |
| [Route 38](https://pokemmo.shoutwiki.com/wiki/Johto_Route_38) | Wiki text | directional, alternate-approach, terrain-or-stop |
| [Route 39](https://pokemmo.fandom.com/wiki/Johto_Route_39) | Indexed wiki text | — |
| [Route 40](https://pokemmo.fandom.com/wiki/Johto_Route_40) | Indexed wiki text | — |
| [Route 41](https://pokemmo.fandom.com/wiki/Johto_Route_41) | Indexed wiki text | — |
| [Route 42](https://pokemmo.shoutwiki.com/wiki/Johto_Route_42) | Wiki text | field-move, terrain-or-stop |
| [Route 43](https://pokemmo.shoutwiki.com/wiki/Johto_Route_43) | Wiki text | field-move, terrain-or-stop |
| [Route 44](https://pokemmo.shoutwiki.com/wiki/Johto_Route_44) | Wiki text | story-access, terrain-or-stop |
| [Route 45](https://pokemmo.fandom.com/wiki/Johto_Route_45) | Indexed wiki text | — |
| [Route 46](https://pokemmo.shoutwiki.com/wiki/Johto_Route_46) | Wiki text | directional, field-move |
| [Route 47](https://pokemmo.shoutwiki.com/wiki/Johto_Route_47) | Wiki text | field-move, terrain-or-stop |
| [Route 48](https://pokemmo.shoutwiki.com/wiki/Johto_Route_48) | Wiki text | field-move, terrain-or-stop |
| [Ruins of Alph](https://pokemmo.fandom.com/wiki/Ruins_of_Alph) | Indexed wiki text | — |
| [Safari Zone Gate](https://pokemmo.shoutwiki.com/wiki/Safari_Zone_Gate) | Wiki text | — |
| [Safari Zone](https://pokemmo.shoutwiki.com/wiki/Safari_Zone_(Johto)) | Unresolved URL | — |
| [Slowpoke Well](https://pokemmo.shoutwiki.com/wiki/Slowpoke_Well) | Wiki text | directional, field-move, story-access, terrain-or-stop |
| [Sprout Tower](https://pokemmo.shoutwiki.com/wiki/Sprout_Tower) | Wiki text | story-access, alternate-approach |
| [Team Rocket HQ](https://pokemmo.fandom.com/wiki/Team_Rocket_HQ) | Indexed wiki text | — |
| [Tohjo Falls](https://pokemmo.fandom.com/wiki/Tohjo_Falls) | Indexed wiki text | — |
| [Union Cave](https://pokemmo.fandom.com/wiki/Union_Cave) | Indexed wiki text | — |
| [Victory Road](https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Johto)) | Unresolved URL | — |
| [Violet City](https://pokemmo.shoutwiki.com/wiki/Violet_City) | Wiki text | field-move, story-access, alternate-approach, terrain-or-stop |
| [Whirl Islands](https://pokemmo.shoutwiki.com/wiki/Whirl_Islands) | Wiki text | — |

### Hoenn

| Area | Access this pass | Automatic prose hints |
| --- | --- | --- |
| [Abandoned Ship](https://pokemmo.shoutwiki.com/wiki/Abandoned_Ship) | Access denied | — |
| [Altering Cave (Hoenn)](https://pokemmo.shoutwiki.com/wiki/Altering_Cave) | Wiki text | — |
| [Aqua Hideout](https://pokemmo.shoutwiki.com/wiki/Aqua_Hideout) | Wiki text | — |
| [Artisan Cave](https://pokemmo.shoutwiki.com/wiki/Artisan_Cave) | Wiki text | field-move |
| [Battle Frontier](https://pokemmo.shoutwiki.com/wiki/Battle_Frontier) | Wiki text | — |
| [Cave of Origin](https://pokemmo.shoutwiki.com/wiki/Cave_of_Origin) | Wiki text | — |
| [Desert Underpass](https://pokemmo.shoutwiki.com/wiki/Desert_Underpass) | Wiki text | — |
| [Dewford Town](https://pokemmo.fandom.com/wiki/Dewford_Town) | Indexed wiki text | — |
| [Ever Grande City](https://pokemmo.shoutwiki.com/wiki/Ever_Grande_City) | Wiki text | field-move, story-access, terrain-or-stop |
| [Fallarbor Town](https://pokemmo.shoutwiki.com/wiki/Fallarbor_Town) | Wiki text | — |
| [Fiery Path](https://pokemmo.shoutwiki.com/wiki/Fiery_Path) | Wiki text | field-move |
| [Fortree City](https://pokemmo.shoutwiki.com/wiki/Fortree_City) | Access denied | — |
| [Granite Cave](https://pokemmo.shoutwiki.com/wiki/Granite_Cave) | Wiki text | — |
| [Jagged Pass](https://pokemmo.shoutwiki.com/wiki/Jagged_Pass) | Wiki text | directional, story-access |
| [Lavaridge Town](https://pokemmo.shoutwiki.com/wiki/Lavaridge_Town) | Access denied | — |
| [Lilycove City](https://pokemmo.shoutwiki.com/wiki/Lilycove_City) | Access denied | — |
| [Littleroot Town](https://pokemmo.fandom.com/wiki/Littleroot_Town) | Indexed wiki text | — |
| [Magma Hideout](https://pokemmo.shoutwiki.com/wiki/Magma_Hideout) | Wiki text | — |
| [Mauville City](https://pokemmo.shoutwiki.com/wiki/Mauville_City) | Wiki text | field-move, story-access |
| [Meteor Falls](https://pokemmo.shoutwiki.com/wiki/Meteor_Falls) | Wiki text | field-move |
| [Mirage Tower](https://pokemmo.shoutwiki.com/wiki/Mirage_Tower) | Wiki text | — |
| [Mossdeep City](https://pokemmo.shoutwiki.com/wiki/Mossdeep_City) | Wiki text | field-move, story-access |
| [Mt. Chimney](https://pokemmo.shoutwiki.com/wiki/Mt._Chimney) | Access denied | — |
| [Mt. Pyre](https://pokemmo.shoutwiki.com/wiki/Mt._Pyre) | Wiki text | — |
| [New Mauville](https://pokemmo.shoutwiki.com/wiki/New_Mauville) | Access denied | — |
| [Oldale Town](https://pokemmo.fandom.com/wiki/Oldale_Town) | Indexed wiki text | — |
| [Pacifidlog Town](https://pokemmo.shoutwiki.com/wiki/Pacifidlog_Town) | Wiki text | directional |
| [Petalburg City](https://pokemmo.shoutwiki.com/wiki/Petalburg_City) | Wiki text | field-move, story-access, terrain-or-stop |
| [Petalburg Woods](https://pokemmo.shoutwiki.com/wiki/Petalburg_Woods) | Wiki text | — |
| [Route 101](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_101) | Wiki text | directional, story-access, terrain-or-stop |
| [Route 102](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_102) | Wiki text | — |
| [Route 103](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_103) | Access denied | — |
| [Route 104](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_104) | Wiki text | field-move, alternate-approach |
| [Route 105](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_105) | Access denied | — |
| [Route 106](https://pokemmo.fandom.com/wiki/Hoenn_Route_106) | Indexed wiki text | — |
| [Route 107](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_107) | Access denied | — |
| [Route 108](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_108) | Wiki text | — |
| [Route 109](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_109) | Access denied | — |
| [Route 110](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_110) | Access denied | — |
| [Route 111](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_111) | Access denied | — |
| [Route 112](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_112) | Access denied | — |
| [Route 113](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_113) | Wiki text | terrain-or-stop |
| [Route 114](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_114) | Access denied | — |
| [Route 115](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_115) | Access denied | — |
| [Route 116](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_116) | Access denied | — |
| [Route 117](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_117) | Wiki text | — |
| [Route 118](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_118) | Wiki text | field-move, story-access |
| [Route 119](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_119) | Access denied | — |
| [Route 120](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_120) | Access denied | — |
| [Route 121](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_121) | Wiki text | — |
| [Route 122](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_122) | Access denied | — |
| [Route 123](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_123) | Access denied | — |
| [Route 124](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_124) | Wiki text | story-access |
| [Route 125](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_125) | Access denied | — |
| [Route 126](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_126) | Access denied | — |
| [Route 127](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_127) | Access denied | — |
| [Route 128](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_128) | Wiki text | — |
| [Route 129](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_129) | Access denied | — |
| [Route 130](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_130) | Access denied | — |
| [Route 131](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_131) | Access denied | — |
| [Route 132](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_132) | Access denied | — |
| [Route 133](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_133) | Access denied | — |
| [Route 134](https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_134) | Access denied | — |
| [Rustboro City](https://pokemmo.fandom.com/wiki/Rustboro_City) | Indexed wiki text | — |
| [Rusturf Tunnel](https://pokemmo.shoutwiki.com/wiki/Rusturf_Tunnel) | Access denied | — |
| [Safari Zone](https://pokemmo.shoutwiki.com/wiki/Safari_Zone_(Hoenn)) | Unresolved URL | — |
| [Scorched Slab](https://pokemmo.shoutwiki.com/wiki/Scorched_Slab) | Wiki text | — |
| [Seafloor Cavern](https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern) | Wiki text | — |
| [Sealed Chamber](https://pokemmo.shoutwiki.com/wiki/Sealed_Chamber) | Access denied | — |
| [Shoal Cave](https://pokemmo.shoutwiki.com/wiki/Shoal_Cave) | Wiki text | — |
| [Sky Pillar](https://pokemmo.shoutwiki.com/wiki/Sky_Pillar) | Wiki text | — |
| [Slateport City](https://pokemmo.shoutwiki.com/wiki/Slateport_City) | Wiki text | terrain-or-stop |
| [Sootopolis City](https://pokemmo.shoutwiki.com/wiki/Sootopolis_City) | Wiki text | — |
| [Trainer Hill](https://pokemmo.shoutwiki.com/wiki/Trainer_Hill) | Access denied | — |
| [Underwater](https://pokemmo.shoutwiki.com/wiki/Underwater) | Access denied | — |
| [Verdanturf Town](https://pokemmo.shoutwiki.com/wiki/Charm) | Access denied | — |
| [Victory Road](https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Hoenn)) | Unresolved URL | — |
| [Weather Institute](https://pokemmo.shoutwiki.com/wiki/Weather_Institute) | Access denied | — |

### Sinnoh

| Area | Access this pass | Automatic prose hints |
| --- | --- | --- |
| [Acuity Lakefront](https://pokemmo.shoutwiki.com/wiki/Acuity_Lakefront) | Wiki text | — |
| [Amity Square](https://pokemmo.shoutwiki.com/wiki/Amity_Square) | Access denied | — |
| [Battle Frontier](https://pokemmo.shoutwiki.com/wiki/Battle_Frontier) | Wiki text | — |
| [Canalave City](https://pokemmo.shoutwiki.com/wiki/Canalave_City) | Wiki text | field-move, story-access |
| [Celestic Town](https://pokemmo.shoutwiki.com/wiki/Celestic_Town) | Access denied | — |
| [Distortion World](https://pokemmo.shoutwiki.com/wiki/Distortion_World) | Wiki text | alternate-approach |
| [Eterna City](https://pokemmo.shoutwiki.com/wiki/Eterna_City) | Access denied | — |
| [Eterna Forest](https://pokemmo.shoutwiki.com/wiki/Eterna_Forest) | Access denied | — |
| [Fight Area](https://pokemmo.shoutwiki.com/wiki/Fight_Area) | Access denied | — |
| [Floaroma Meadow](https://pokemmo.shoutwiki.com/wiki/Floaroma_Meadow) | Wiki text | field-move, story-access |
| [Floaroma Town](https://pokemmo.shoutwiki.com/wiki/Floaroma_Town) | Access denied | — |
| [Fuego Ironworks](https://pokemmo.shoutwiki.com/wiki/Fuego_Ironworks) | Wiki text | field-move |
| [Great Marsh](https://pokemmo.shoutwiki.com/wiki/Great_Marsh) | Wiki text | terrain-or-stop |
| [Hallowed Tower](https://pokemmo.shoutwiki.com/wiki/Hallowed_Tower) | Access denied | — |
| [Hearthome City](https://pokemmo.shoutwiki.com/wiki/Hearthome_City) | Access denied | — |
| [Iron Island](https://pokemmo.shoutwiki.com/wiki/Iron_Island) | Wiki text | alternate-approach |
| [Jubilife City](https://pokemmo.shoutwiki.com/wiki/Jubilife_City) | Wiki text | terrain-or-stop |
| [Lake Acuity](https://pokemmo.shoutwiki.com/wiki/Lake_Acuity) | Wiki text | field-move, story-access |
| [Lake Valor](https://pokemmo.shoutwiki.com/wiki/Lake_Valor) | Wiki text | story-access |
| [Lake Verity](https://pokemmo.shoutwiki.com/wiki/Lake_Verity) | Access denied | — |
| [Lost Tower](https://pokemmo.shoutwiki.com/wiki/Lost_Tower) | Access denied | — |
| [Maniac Tunnel](https://pokemmo.shoutwiki.com/wiki/Maniac_Tunnel) | Wiki text | — |
| [Mt. Coronet](https://pokemmo.shoutwiki.com/wiki/Mt._Coronet) | Wiki text | field-move, story-access |
| [Old Chateau](https://pokemmo.shoutwiki.com/wiki/Old_Chateau) | Wiki text | terrain-or-stop |
| [Oreburgh City](https://pokemmo.shoutwiki.com/wiki/Oreburgh_City) | Wiki text | field-move, story-access, alternate-approach |
| [Oreburgh Gate](https://pokemmo.shoutwiki.com/wiki/Oreburgh_Gate) | Wiki text | directional, field-move, story-access, terrain-or-stop |
| [Oreburgh Mine](https://pokemmo.shoutwiki.com/wiki/Oreburgh_Mine) | Wiki text | directional, alternate-approach |
| [Pal Park](https://pokemmo.shoutwiki.com/wiki/Pal_Park) | Access denied | — |
| [Pastoria City](https://pokemmo.shoutwiki.com/wiki/Pastoria_City) | Wiki text | field-move, story-access |
| [Pokémon League](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Pok%C3%A9mon_League) | Wiki text | — |
| [Pokémon Mansion](https://pokemmo.shoutwiki.com/wiki/Pok%C3%A9mon_Mansion) | Wiki text | story-access |
| [Ravaged Path](https://pokemmo.shoutwiki.com/wiki/Ravaged_Path) | Access denied | — |
| [Resort Area](https://pokemmo.shoutwiki.com/wiki/Resort_Area) | Wiki text | directional, story-access |
| [Route 201](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_201) | Access denied | — |
| [Route 202](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_202) | Wiki text | directional, story-access, terrain-or-stop |
| [Route 203](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_203) | Wiki text | directional, terrain-or-stop |
| [Route 204](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_204) | Wiki text | field-move, terrain-or-stop |
| [Route 205](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_205) | Wiki text | directional, field-move, terrain-or-stop |
| [Route 206](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_206) | Wiki text | field-move |
| [Route 207](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_207) | Wiki text | directional, field-move, terrain-or-stop |
| [Route 208](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_208) | Wiki text | field-move, terrain-or-stop |
| [Route 209](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_209) | Access denied | — |
| [Route 210](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_210) | Wiki text | field-move, story-access, terrain-or-stop |
| [Route 211](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_211) | Access denied | — |
| [Route 212](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_212) | Wiki text | — |
| [Route 213](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_213) | Wiki text | directional, field-move, terrain-or-stop |
| [Route 214](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_214) | Wiki text | — |
| [Route 215](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_215) | Wiki text | — |
| [Route 216](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_216) | Wiki text | — |
| [Route 217](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_217) | Wiki text | — |
| [Route 218](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_218) | Wiki text | directional, field-move, terrain-or-stop |
| [Route 219](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_219) | Access denied | — |
| [Route 220](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_220) | Access denied | — |
| [Route 221](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_221) | Access denied | — |
| [Route 222](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_222) | Access denied | — |
| [Route 223](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_223) | Wiki text | field-move, story-access |
| [Route 224](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_224) | Wiki text | — |
| [Route 225](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_225) | Access denied | — |
| [Route 226](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_226) | Access denied | — |
| [Route 227](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_227) | Wiki text | directional, field-move, terrain-or-stop |
| [Route 228](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_228) | Wiki text | — |
| [Route 229](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_229) | Wiki text | terrain-or-stop |
| [Route 230](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_230) | Access denied | — |
| [Sandgem Town](https://pokemmo.shoutwiki.com/wiki/Sandgem_Town) | Wiki text | — |
| [Sendoff Spring](https://pokemmo.shoutwiki.com/wiki/Sendoff_Spring) | Access denied | — |
| [Snowpoint City](https://pokemmo.shoutwiki.com/wiki/Snowpoint_City) | Access denied | — |
| [Snowpoint Temple](https://pokemmo.shoutwiki.com/wiki/Snowpoint_Temple) | Wiki text | — |
| [Solaceon Ruins](https://pokemmo.shoutwiki.com/wiki/Solaceon_Ruins) | Wiki text | field-move, terrain-or-stop |
| [Solaceon Town](https://pokemmo.shoutwiki.com/wiki/Solaceon_Town) | Access denied | — |
| [Spear Pillar](https://pokemmo.shoutwiki.com/wiki/Spear_Pillar) | Access denied | — |
| [Spring Path](https://pokemmo.shoutwiki.com/wiki/Spring_Path) | Wiki text | — |
| [Stark Mountain](https://pokemmo.shoutwiki.com/wiki/Stark_Mountain) | Wiki text | — |
| [Sunyshore City](https://pokemmo.shoutwiki.com/wiki/Sunyshore_City) | Wiki text | story-access |
| [Survival Area](https://pokemmo.shoutwiki.com/wiki/Survival_Area) | Wiki text | — |
| [Trophy Garden](https://pokemmo.shoutwiki.com/wiki/Trophy_Garden) | Wiki text | — |
| [Turnback Cave](https://pokemmo.shoutwiki.com/wiki/Turnback_Cave) | Access denied | — |
| [Twinleaf Town](https://pokemmo.shoutwiki.com/wiki/Twinleaf_Town) | Access denied | — |
| [Valley Windworks](https://pokemmo.shoutwiki.com/wiki/Valley_Windworks) | Wiki text | field-move, terrain-or-stop |
| [Valor Lakefront](https://pokemmo.shoutwiki.com/wiki/Valor_Lakefront) | Wiki text | story-access, terrain-or-stop |
| [Veilstone City](https://pokemmo.shoutwiki.com/wiki/Veilstone_City) | Wiki text | story-access |
| [Verity Lakefront](https://pokemmo.shoutwiki.com/wiki/Verity_Lakefront) | Access denied | — |
| [Victory Road](https://pokemmo.shoutwiki.com/wiki/Sinnoh_Victory_Road) | Wiki text | — |
| [Wayward Cave](https://pokemmo.shoutwiki.com/wiki/Wayward_Cave) | Wiki text | field-move |

### Unova

| Area | Access this pass | Automatic prose hints |
| --- | --- | --- |
| [Abundant Shrine](https://pokemmo.shoutwiki.com/wiki/Abundant_Shrine) | Wiki text | field-move |
| [Accumula Town](https://pokemmo.shoutwiki.com/wiki/Accumula_Town) | Wiki text | terrain-or-stop |
| [Anville Town](https://pokemmo.fandom.com/wiki/Anville_Town) | Indexed wiki text | — |
| [Black City](https://pokemmo.shoutwiki.com/wiki/Black_City) | Wiki text | — |
| [Castelia City](https://pokemmo.fandom.com/wiki/Castelia_City) | Indexed wiki text | — |
| [Celestial Tower](https://pokemmo.shoutwiki.com/wiki/Celestial_Tower) | Access denied | — |
| [Challenger's Cave](https://pokemmo.shoutwiki.com/wiki/Challenger's_Cave) | Unresolved URL | — |
| [Chargestone Cave](https://pokemmo.shoutwiki.com/wiki/Chargestone_Cave) | Wiki text | story-access |
| [Cold Storage](https://pokemmo.shoutwiki.com/wiki/Cold_Storage) | Access denied | — |
| [Desert Resort](https://pokemmo.shoutwiki.com/wiki/Desert_Resort) | Wiki text | terrain-or-stop |
| [Dragonspiral Tower](https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower) | Wiki text | story-access |
| [Dreamyard](https://pokemmo.shoutwiki.com/wiki/Dreamyard) | Access denied | — |
| [Driftveil City](https://pokemmo.shoutwiki.com/wiki/Driftveil_City) | Wiki text | story-access, terrain-or-stop |
| [Driftveil Drawbridge](https://pokemmo.shoutwiki.com/wiki/Driftveil_Drawbridge) | Wiki text | terrain-or-stop |
| [Giant Chasm](https://pokemmo.shoutwiki.com/wiki/Giant_Chasm) | Wiki text | — |
| [Icirrus City](https://pokemmo.shoutwiki.com/wiki/Icirrus_City) | Wiki text | story-access |
| [Lacunosa Town](https://pokemmo.fandom.com/wiki/Lacunosa_Town) | Indexed wiki text | — |
| [Lostlorn Forest](https://pokemmo.shoutwiki.com/wiki/Lostlorn_Forest) | Access denied | — |
| [Marvelous Bridge](https://pokemmo.shoutwiki.com/wiki/Marvelous_Bridge) | Wiki text | story-access, terrain-or-stop |
| [Mistralton Cave](https://pokemmo.shoutwiki.com/wiki/Mistralton_Cave) | Wiki text | field-move |
| [Mistralton City](https://pokemmo.shoutwiki.com/wiki/Mistralton_City) | Wiki text | story-access, terrain-or-stop |
| [Moor of Icirrus](https://pokemmo.shoutwiki.com/wiki/Moor_of_Icirrus) | Wiki text | — |
| [N's Castle](https://pokemmo.shoutwiki.com/wiki/N%27s_Castle) | Unresolved URL | — |
| [Nacrene City](https://pokemmo.fandom.com/wiki/Nacrene_City) | Indexed wiki text | — |
| [Nimbasa City](https://pokemmo.shoutwiki.com/wiki/Nimbasa_City) | Wiki text | story-access |
| [Nuvema Town](https://pokemmo.shoutwiki.com/wiki/Nuvema_Town) | Wiki text | — |
| [Opelucid City](https://pokemmo.shoutwiki.com/wiki/Opelucid_City) | Wiki text | story-access, terrain-or-stop |
| [P2 Laboratory](https://pokemmo.fandom.com/wiki/P2_Laboratory) | Indexed wiki text | — |
| [Pinwheel Forest](https://pokemmo.shoutwiki.com/wiki/Pinwheel_Forest) | Wiki text | story-access, terrain-or-stop |
| [Poké Transfer Lab](https://pokemmo.shoutwiki.com/wiki/Pok%C3%A9_Transfer_Lab) | Unresolved URL | — |
| [Pokémon League](https://pokemmo.fandom.com/wiki/Unova_Pok%C3%A9mon_League) | Indexed wiki text | — |
| [Relic Castle](https://pokemmo.shoutwiki.com/wiki/Relic_Castle) | Access denied | — |
| [Route 1](https://pokemmo.fandom.com/wiki/Unova_Route_1) | Indexed wiki text | — |
| [Route 10](https://pokemmo.shoutwiki.com/wiki/Unova_Route_10) | Wiki text | directional, field-move, story-access, terrain-or-stop |
| [Route 11](https://pokemmo.shoutwiki.com/wiki/Unova_Route_11) | Wiki text | field-move, terrain-or-stop |
| [Route 12](https://pokemmo.fandom.com/wiki/Unova_Route_12) | Indexed wiki text | — |
| [Route 13](https://pokemmo.shoutwiki.com/wiki/Unova_Route_13) | Wiki text | directional, field-move, terrain-or-stop |
| [Route 14](https://pokemmo.shoutwiki.com/wiki/Unova_Route_14) | Wiki text | — |
| [Route 15](https://pokemmo.shoutwiki.com/wiki/Unova_Route_15) | Wiki text | terrain-or-stop |
| [Route 16](https://pokemmo.fandom.com/wiki/Unova_Route_16) | Indexed wiki text | — |
| [Route 17](https://pokemmo.shoutwiki.com/wiki/Unova_Route_17) | Wiki text | directional, terrain-or-stop |
| [Route 18](https://pokemmo.shoutwiki.com/wiki/Unova_Route_18) | Wiki text | directional, story-access, terrain-or-stop |
| [Route 2](https://pokemmo.shoutwiki.com/wiki/Unova_Route_2) | Wiki text | directional, field-move, story-access, terrain-or-stop |
| [Route 3](https://pokemmo.shoutwiki.com/wiki/Unova_Route_3) | Wiki text | field-move, story-access, terrain-or-stop |
| [Route 4](https://pokemmo.shoutwiki.com/wiki/Unova_Route_4) | Wiki text | story-access, terrain-or-stop |
| [Route 5](https://pokemmo.shoutwiki.com/wiki/Unova_Route_5) | Wiki text | field-move, story-access, terrain-or-stop |
| [Route 6](https://pokemmo.shoutwiki.com/wiki/Unova_Route_6) | Wiki text | directional, story-access, terrain-or-stop |
| [Route 7](https://pokemmo.shoutwiki.com/wiki/Unova_Route_7) | Wiki text | story-access, alternate-approach, terrain-or-stop |
| [Route 8](https://pokemmo.shoutwiki.com/wiki/Unova_Route_8) | Wiki text | story-access, terrain-or-stop |
| [Route 9](https://pokemmo.fandom.com/wiki/Unova_Route_9) | Indexed wiki text | — |
| [Shopping Mall Nine](https://pokemmo.shoutwiki.com/wiki/Shopping_Mall_Nine) | Wiki text | — |
| [Skyarrow Bridge](https://pokemmo.shoutwiki.com/wiki/Skyarrow_Bridge) | Wiki text | terrain-or-stop |
| [Striaton City](https://pokemmo.shoutwiki.com/wiki/Striaton_City) | Wiki text | story-access, terrain-or-stop |
| [Tubeline Bridge](https://pokemmo.shoutwiki.com/wiki/Tubeline_Bridge) | Wiki text | — |
| [Twist Mountain](https://pokemmo.shoutwiki.com/wiki/Twist_Mountain) | Wiki text | story-access |
| [Undella Bay](https://pokemmo.shoutwiki.com/wiki/Undella_Bay) | Wiki text | — |
| [Undella Town](https://pokemmo.fandom.com/wiki/Undella_Town) | Indexed wiki text | — |
| [Victory Road](https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Unova)) | Access denied | — |
| [Village Bridge](https://pokemmo.shoutwiki.com/wiki/Village_Bridge) | Access denied | — |
| [Wellspring Cave](https://pokemmo.shoutwiki.com/wiki/Wellspring_Cave) | Wiki text | field-move |
