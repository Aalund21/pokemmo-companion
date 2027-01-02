/* Exact original-map room identities, never travel geometry. */
(function(root){
 'use strict';
 // These source-listed connections lead to rooms already inside native
 // map groups, not independent regional route-library nodes. Original
 // public header identities only; no inferred entrances or legal access.
 // https://github.com/pret/pokefirered/blob/master/data/maps/map_groups.json
 // https://github.com/pret/pokeheartgold/blob/master/include/constants/maps.h
 // https://github.com/pret/pokeplatinum/blob/main/generated/map_headers.txt
 const connectionInteriors=Object.freeze([
  {region:'Kanto',from:'kanto:celadon-city',name:'Celadon Department Store',direction:'interior',group:'Celadon City',rooms:[['10_0','1F'],['10_1','2F'],['10_2','3F'],['10_3','4F'],['10_4','5F'],['10_5','Roof'],['10_6','Elevator']],short:'Department Store'},
  {region:'Kanto',from:'kanto:cinnabar-island',name:'Pokémon Lab',direction:'interior',group:'Cinnabar Island',rooms:[['12_1','Entrance'],['12_2','Lounge'],['12_3','Research room'],['12_4','Experiment room']],short:'Pokémon Lab'},
  {region:'Kanto',from:'kanto:saffron-city',name:'Fighting Dojo',direction:'interior',group:'Saffron City',rooms:[['14_2','']],short:'Fighting Dojo'},
  {region:'Johto',from:'johto:goldenrod-tunnel',name:'Goldenrod Department Store',direction:'warehouse branch',group:'Goldenrod City',connectionSection:'200',rooms:[['191','1F'],['192','2F'],['193','3F'],['194','4F'],['195','5F'],['196','6F'],['200','Basement']],short:'Department Store'},
  {region:'Sinnoh',from:'sinnoh:route-213',name:'Hotel Grand Lake',direction:'interior',group:'Grand Lake',rooms:[['376','Lobby'],['377','East house'],['378','Northwest house'],['379','Northeast house']],short:''},
  {region:'Sinnoh',from:'sinnoh:veilstone-city',name:'Veilstone Department Store',direction:'interior',group:'Veilstone City',rooms:[['137','1F'],['138','2F'],['139','3F'],['140','4F'],['141','5F'],['142','Elevator'],['566','Basement']],short:'Department Store'}
 ].map(r=>Object.freeze({...r,rooms:Object.freeze(r.rooms.map(Object.freeze))})));
 const edgeMatches=(r,e)=>r.from===e?.from&&r.region===e.region&&r.name===e.name&&r.direction===e.direction;
 function connectionInteriorReference(edge){
  if(edge?.to!==null||edge.status!=='Destination not in library'||edge.requires!==null||edge.referenceOnly===true)return null;
  const r=connectionInteriors.find(r=>edgeMatches(r,edge));
  if(!r)return null;
  const entrySection=r.connectionSection||r.rooms[0][0],floor=r.rooms.find(([id])=>id===entrySection)[1];
  return {name:r.name,mapName:r.connectionSection?r.name+' '+floor:r.name,region:r.region,group:r.group,entrySection,sections:r.rooms.map(([id])=>id),access:'unverified'};
 }
 function roomView(r,id,floor,i){
  const display=r.name+(floor?' · '+floor:''),room=[r.short,floor].filter(Boolean).join(' ');
  const named=room?r.group+' · '+room:r.group;
  return [r.region,i===0?r.name:r.name+' '+floor,id,r.group,r.group+' · section '+id,display,named,true];
 }
 const interiorViews=Object.freeze(connectionInteriors.flatMap(r=>r.rooms.map(([id,floor],i)=>Object.freeze(roomView(r,id,floor,i)))));
 const href=(region,mapName,protocol)=>/^https?:$/.test(protocol||'')?'./unova-local-review.html?'+new URLSearchParams({region,area:mapName}):null;
 function connectionMapLink(edge,protocol){
  const ref=connectionInteriorReference(edge),url=ref&&href(ref.region,ref.mapName,protocol);
  return url?{...ref,href:url}:null;
 }
 // Only the six known source edges may reveal their original named rooms.
 // A duplicate or conflicting source edge cannot select an arbitrary entry.
 function roomReferences(edges){
  const list=Array.isArray(edges)?edges:[],out=[];
  for(const spec of connectionInteriors){
   const hits=list.filter(e=>edgeMatches(spec,e));
   if(hits.length!==1)continue;
   const ref=connectionInteriorReference(hits[0]);if(!ref)continue;
   for(const [i,[section,floor]] of spec.rooms.entries()){
    const [region,mapName,,group,,name]=roomView(spec,section,floor,i);
    out.push({id:JSON.stringify([spec.from,'interior',section]),from:spec.from,region,group,section,mapName,name,building:spec.name,entry:section===ref.entrySection,access:'unverified'});
   }
  }
  return out;
 }
 function roomMapLink(edges,key,protocol){
  if(typeof key!=='string'||key.length>240)return null;
  const hits=roomReferences(edges).filter(r=>r.id===key),r=hits[0],url=hits.length===1&&href(r.region,r.mapName,protocol);
  return url?{...r,href:url}:null;
 }
 // Exact public original header identities for existing complete native rooms.
 // The generic house numbers are original map names, not verified residents,
 // service availability, PokeMMO access, or measured walking routes.
 // Kanto: https://github.com/pret/pokefirered/blob/master/data/maps/map_groups.json
 // Hoenn: https://github.com/pret/pokeemerald/blob/master/data/maps/map_groups.json
 // Johto: https://github.com/pret/pokeheartgold/blob/master/include/constants/maps.h
 // Sinnoh: https://github.com/pret/pokeplatinum/blob/main/generated/map_headers.txt
 const originalNamedRoomReferences=Object.freeze([
  ["Kanto","5_0","Viridian City","ViridianCity_House","Viridian City · Original house"],
  ["Kanto","6_4","Pewter City","PewterCity_House1","Pewter City · Original house 1"],
  ["Kanto","6_7","Pewter City","PewterCity_House2","Pewter City · Original house 2"],
  ["Kanto","7_0","Cerulean City","CeruleanCity_House1","Cerulean City · Original house 1"],
  ["Kanto","7_1","Cerulean City","CeruleanCity_House2","Cerulean City · Original house 2"],
  ["Kanto","7_2","Cerulean City","CeruleanCity_House3","Cerulean City · Original house 3"],
  ["Kanto","7_8","Cerulean City","CeruleanCity_House4","Cerulean City · Original house 4"],
  ["Kanto","7_9","Cerulean City","CeruleanCity_House5","Cerulean City · Original house 5"],
  ["Kanto","8_3","Lavender Town","LavenderTown_House1","Lavender Town · Original house 1"],
  ["Kanto","8_4","Lavender Town","LavenderTown_House2","Lavender Town · Original house 2"],
  ["Kanto","9_0","Vermilion City","VermilionCity_House1","Vermilion City · Original house 1"],
  ["Kanto","9_4","Vermilion City","VermilionCity_House2","Vermilion City · Original house 2"],
  ["Kanto","9_7","Vermilion City","VermilionCity_House3","Vermilion City · Original house 3"],
  ["Kanto","10_18","Celadon City","CeladonCity_House1","Celadon City · Original house 1"],
  ["Kanto","11_4","Fuchsia City","FuchsiaCity_House1","Fuchsia City · Original house 1"],
  ["Kanto","11_8","Fuchsia City","FuchsiaCity_House2","Fuchsia City · Original house 2"],
  ["Kanto","11_9","Fuchsia City","FuchsiaCity_House3","Fuchsia City · Original house 3"],
  ["Kanto","14_4","Saffron City","SaffronCity_House","Saffron City · Original house"],
  ["Kanto","15_1","Route 2","Route2_House","Route 2 · Original house"],
  ["Kanto","15_2","Route 2","Route2_EastBuilding","Route 2 · Original east building"],
  ["Kanto","25_0","Route 16","Route16_House","Route 16 · Original house"],
  ["Kanto","1_96","Mt. Ember","MtEmber_RubyPath_B4F","Mt. Ember · Ruby Path B4F"],
  ["Kanto","1_98","Mt. Ember","MtEmber_SummitPath_1F","Mt. Ember · Summit Path 1F"],
  ["Kanto","1_99","Mt. Ember","MtEmber_SummitPath_2F","Mt. Ember · Summit Path 2F"],
  ["Kanto","1_100","Mt. Ember","MtEmber_SummitPath_3F","Mt. Ember · Summit Path 3F"],
  ["Kanto","1_101","Mt. Ember","MtEmber_Summit","Mt. Ember · Summit"],
  ["Kanto","1_102","Mt. Ember","MtEmber_RubyPath_B5F","Mt. Ember · Ruby Path B5F"],
  ["Kanto","1_103","Mt. Ember","MtEmber_RubyPath_1F","Mt. Ember · Ruby Path 1F"],
  ["Kanto","1_104","Mt. Ember","MtEmber_RubyPath_B1F","Mt. Ember · Ruby Path B1F"],
  ["Kanto","1_105","Mt. Ember","MtEmber_RubyPath_B2F","Mt. Ember · Ruby Path B2F"],
  ["Kanto","1_106","Mt. Ember","MtEmber_RubyPath_B3F","Mt. Ember · Ruby Path B3F"],
  ["Kanto","1_107","Mt. Ember","MtEmber_RubyPath_B1F_Stairs","Mt. Ember · Ruby Path B1F stairs"],
  ["Kanto","1_108","Mt. Ember","MtEmber_RubyPath_B2F_Stairs","Mt. Ember · Ruby Path B2F stairs"],
  ["Hoenn","2_0","Oldale Town","OldaleTown_House1","Oldale Town · Original house 1"],
  ["Hoenn","2_1","Oldale Town","OldaleTown_House2","Oldale Town · Original house 2"],
  ["Hoenn","3_0","Dewford Town","DewfordTown_House1","Dewford Town · Original house 1"],
  ["Hoenn","3_5","Dewford Town","DewfordTown_House2","Dewford Town · Original house 2"],
  ["Hoenn","4_3","Lavaridge Town","LavaridgeTown_House","Lavaridge Town · Original house"],
  ["Hoenn","6_8","Verdanturf Town","VerdanturfTown_House","Verdanturf Town · Original house"],
  ["Hoenn","7_2","Pacifidlog Town","PacifidlogTown_House1","Pacifidlog Town · Original house 1"],
  ["Hoenn","7_3","Pacifidlog Town","PacifidlogTown_House2","Pacifidlog Town · Original house 2"],
  ["Hoenn","7_4","Pacifidlog Town","PacifidlogTown_House3","Pacifidlog Town · Original house 3"],
  ["Hoenn","7_5","Pacifidlog Town","PacifidlogTown_House4","Pacifidlog Town · Original house 4"],
  ["Hoenn","7_6","Pacifidlog Town","PacifidlogTown_House5","Pacifidlog Town · Original house 5"],
  ["Hoenn","8_2","Petalburg City","PetalburgCity_House1","Petalburg City · Original house 1"],
  ["Hoenn","8_3","Petalburg City","PetalburgCity_House2","Petalburg City · Original house 2"],
  ["Hoenn","9_10","Slateport City","SlateportCity_House","Slateport City · Original house"],
  ["Hoenn","10_2","Mauville City","MauvilleCity_House1","Mauville City · Original house 1"],
  ["Hoenn","10_4","Mauville City","MauvilleCity_House2","Mauville City · Original house 2"],
  ["Hoenn","11_10","Rustboro City","RustboroCity_House1","Rustboro City · Original house 1"],
  ["Hoenn","11_12","Rustboro City","RustboroCity_House2","Rustboro City · Original house 2"],
  ["Hoenn","11_16","Rustboro City","RustboroCity_House3","Rustboro City · Original house 3"],
  ["Hoenn","12_0","Fortree City","FortreeCity_House1","Fortree City · Original house 1"],
  ["Hoenn","12_5","Fortree City","FortreeCity_House2","Fortree City · Original house 2"],
  ["Hoenn","12_6","Fortree City","FortreeCity_House3","Fortree City · Original house 3"],
  ["Hoenn","12_7","Fortree City","FortreeCity_House4","Fortree City · Original house 4"],
  ["Hoenn","12_8","Fortree City","FortreeCity_House5","Fortree City · Original house 5"],
  ["Hoenn","13_12","Lilycove City","LilycoveCity_House1","Lilycove City · Original house 1"],
  ["Hoenn","13_13","Lilycove City","LilycoveCity_House2","Lilycove City · Original house 2"],
  ["Hoenn","13_14","Lilycove City","LilycoveCity_House3","Lilycove City · Original house 3"],
  ["Hoenn","13_15","Lilycove City","LilycoveCity_House4","Lilycove City · Original house 4"],
  ["Hoenn","14_1","Mossdeep City","MossdeepCity_House1","Mossdeep City · Original house 1"],
  ["Hoenn","14_2","Mossdeep City","MossdeepCity_House2","Mossdeep City · Original house 2"],
  ["Hoenn","14_6","Mossdeep City","MossdeepCity_House3","Mossdeep City · Original house 3"],
  ["Hoenn","14_8","Mossdeep City","MossdeepCity_House4","Mossdeep City · Original house 4"],
  ["Hoenn","15_5","Sootopolis City","SootopolisCity_House1","Sootopolis City · Original house 1"],
  ["Hoenn","15_6","Sootopolis City","SootopolisCity_House2","Sootopolis City · Original house 2"],
  ["Hoenn","15_7","Sootopolis City","SootopolisCity_House3","Sootopolis City · Original house 3"],
  ["Hoenn","15_8","Sootopolis City","SootopolisCity_House4","Sootopolis City · Original house 4"],
  ["Hoenn","15_9","Sootopolis City","SootopolisCity_House5","Sootopolis City · Original house 5"],
  ["Hoenn","15_10","Sootopolis City","SootopolisCity_House6","Sootopolis City · Original house 6"],
  ["Hoenn","15_11","Sootopolis City","SootopolisCity_House7","Sootopolis City · Original house 7"],
  ["Hoenn","24_5","Underwater Sootopolis","Underwater_SootopolisCity","Sootopolis City · Underwater approach"],
  ["Hoenn","24_26","Underwater 128","Underwater_SeafloorCavern","Seafloor Cavern · Underwater entrance"],
  ["Hoenn","24_69","Underwater Sealed Chamber","Underwater_Route134","Route 134 · Underwater approach"],
  ["Hoenn","24_70","Underwater Sealed Chamber","Underwater_SealedChamber","Sealed Chamber · Underwater entrance"],
  ["Hoenn","24_52","New Mauville","NewMauville_Entrance","New Mauville · Entrance"],
  ["Johto","6","Bellchime Trail","MAP_BELLCHIME_TOWER","Bellchime Trail · Original Bellchime Tower view"],
  ["Johto","183","Goldenrod City","MAP_GOLDENROD_GAME_CORNER_JP","Goldenrod City · Original Japanese Game Corner"],
  ["Johto","343","Safari Zone","MAP_SAFARI_ZONE_01","Safari Zone · Original zone 1"],
  ["Johto","344","Safari Zone","MAP_SAFARI_ZONE_02","Safari Zone · Original zone 2"],
  ["Johto","345","Safari Zone","MAP_SAFARI_ZONE_03","Safari Zone · Original zone 3"],
  ["Johto","346","Safari Zone","MAP_SAFARI_ZONE_04","Safari Zone · Original zone 4"],
  ["Johto","347","Safari Zone","MAP_SAFARI_ZONE_05","Safari Zone · Original zone 5"],
  ["Johto","348","Safari Zone","MAP_SAFARI_ZONE_06","Safari Zone · Original zone 6"],
  ["Johto","349","Safari Zone","MAP_SAFARI_ZONE_07","Safari Zone · Original zone 7"],
  ["Johto","350","Safari Zone","MAP_SAFARI_ZONE_08","Safari Zone · Original zone 8"],
  ["Johto","351","Safari Zone","MAP_SAFARI_ZONE_09","Safari Zone · Original zone 9"],
  ["Johto","352","Safari Zone","MAP_SAFARI_ZONE_10","Safari Zone · Original zone 10"],
  ["Johto","353","Safari Zone","MAP_SAFARI_ZONE_11","Safari Zone · Original zone 11"],
  ["Johto","354","Safari Zone","MAP_SAFARI_ZONE_12","Safari Zone · Original zone 12"],
  ["Johto","355","Safari Zone","MAP_SAFARI_ZONE_13","Safari Zone · Original zone 13"],
  ["Johto","356","Safari Zone","MAP_SAFARI_ZONE_14","Safari Zone · Original zone 14"],
  ["Sinnoh","25","Jubilife City","MAP_HEADER_JUBILIFE_CITY_CONDOMINIUMS_2F","Jubilife City · Original condominiums 2F"],
  ["Sinnoh","43","Canalave City","MAP_HEADER_CANALAVE_CITY_HARBOR_INN","Canalave City · Original Harbor Inn"],
  ["Sinnoh","58","Oreburgh City","MAP_HEADER_OREBURGH_CITY_MIDDLE_HOUSE","Oreburgh City · Original middle house"],
  ["Sinnoh","60","Oreburgh City","MAP_HEADER_OREBURGH_CITY_WEST_HOUSE","Oreburgh City · Original west house"],
  ["Sinnoh","64","Oreburgh City","MAP_HEADER_OREBURGH_CITY_SOUTH_HOUSE","Oreburgh City · Original south house"],
  ["Sinnoh","76","Eterna City","MAP_HEADER_ETERNA_CITY_CONDOMINIUMS_1F","Eterna City · Original condominiums 1F"],
  ["Sinnoh","77","Eterna City","MAP_HEADER_ETERNA_CITY_CONDOMINIUMS_2F","Eterna City · Original condominiums 2F"],
  ["Sinnoh","78","Eterna City","MAP_HEADER_ETERNA_CITY_CONDOMINIUMS_3F","Eterna City · Original condominiums 3F"],
  ["Sinnoh","81","Eterna City","MAP_HEADER_ETERNA_CITY_HERB_SHOP","Eterna City · Original Herb Shop"],
  ["Sinnoh","82","Eterna City","MAP_HEADER_ETERNA_CITY_SOUTH_HOUSE","Eterna City · Original south house"],
  ["Sinnoh","83","Eterna City","MAP_HEADER_ETERNA_CITY_EAST_HOUSE","Eterna City · Original east house"],
  ["Sinnoh","106","Hearthome City","MAP_HEADER_HEARTHOME_CITY_POKEMON_FAN_CLUB","Hearthome City · Original Pokémon Fan Club"],
  ["Sinnoh","117","Contest Hall","MAP_HEADER_CONTEST_HALL_LOBBY","Contest Hall · Original lobby"],
  ["Sinnoh","118","Contest Hall","MAP_HEADER_CONTEST_HALL_STAGE_ONGOING_CONTEST","Contest Hall · Original contest stage (ongoing contest)"],
  ["Sinnoh","119","Foreign Building","MAP_HEADER_FOREIGN_BUILDING","Foreign Building · Original interior"],
  ["Sinnoh","127","Pastoria City","MAP_HEADER_PASTORIA_CITY_SOUTHWEST_HOUSE","Pastoria City · Original southwest house"],
  ["Sinnoh","128","Pastoria City","MAP_HEADER_PASTORIA_CITY_MIDDLE_HOUSE","Pastoria City · Original middle house"],
  ["Sinnoh","129","Pastoria City","MAP_HEADER_PASTORIA_CITY_EAST_HOUSE","Pastoria City · Original east house"],
  ["Sinnoh","130","Pastoria City","MAP_HEADER_PASTORIA_CITY_NORTH_HOUSE","Pastoria City · Original north house"],
  ["Sinnoh","131","Pastoria City","MAP_HEADER_PASTORIA_CITY_NORTHEAST_HOUSE","Pastoria City · Original northeast house"],
  ["Sinnoh","144","Veilstone City","MAP_HEADER_VEILSTONE_CITY_PRIZE_EXCHANGE","Veilstone City · Original prize exchange"],
  ["Sinnoh","145","Veilstone City","MAP_HEADER_VEILSTONE_CITY_SOUTHEAST_HOUSE","Veilstone City · Original southeast house"],
  ["Sinnoh","146","Veilstone City","MAP_HEADER_VEILSTONE_CITY_NORTHWEST_HOUSE","Veilstone City · Original northwest house"],
  ["Sinnoh","147","Veilstone City","MAP_HEADER_VEILSTONE_CITY_NORTHEAST_HOUSE","Veilstone City · Original northeast house"],
  ["Sinnoh","148","Veilstone City","MAP_HEADER_VEILSTONE_CITY_SOUTHWEST_HOUSE","Veilstone City · Original southwest house"],
  ["Sinnoh","149","Route 215","MAP_HEADER_ROUTE_215_GATE_TO_VEILSTONE_CITY","Route 215 · Original gate to Veilstone City"],
  ["Sinnoh","158","Sunyshore City","MAP_HEADER_SUNYSHORE_CITY_NORTHEAST_HOUSE","Sunyshore City · Original northeast house"],
  ["Sinnoh","159","Sunyshore City","MAP_HEADER_SUNYSHORE_CITY_WEST_HOUSE","Sunyshore City · Original west house"],
  ["Sinnoh","160","Sunyshore City","MAP_HEADER_SUNYSHORE_CITY_NORTHWEST_HOUSE","Sunyshore City · Original northwest house"],
  ["Sinnoh","163","Sunyshore City","MAP_HEADER_SUNYSHORE_CITY_EAST_HOUSE","Sunyshore City · Original east house"],
  ["Sinnoh","170","Snowpoint City","MAP_HEADER_SNOWPOINT_CITY_WEST_HOUSE","Snowpoint City · Original west house"],
  ["Sinnoh","171","Snowpoint City","MAP_HEADER_SNOWPOINT_CITY_EAST_HOUSE","Snowpoint City · Original east house"],
  ["Sinnoh","193","Route 225","MAP_HEADER_ROUTE_225_GATE_TO_FIGHT_AREA","Route 225 · Original gate to Fight Area"],
  ["Sinnoh","194","Fight Area","MAP_HEADER_FIGHT_AREA_MIDDLE_HOUSE","Fight Area · Original middle house"],
  ["Sinnoh","195","Fight Area","MAP_HEADER_FIGHT_AREA_SOUTH_HOUSE","Fight Area · Original south house"],
  ["Sinnoh","225","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_MANIAC_TUNNEL_ROOM","Solaceon Ruins · Original Maniac Tunnel room"],
  ["Sinnoh","227","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_2_NORTHEAST_DEAD_END","Solaceon Ruins · Original room 2 northeast dead end"],
  ["Sinnoh","228","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_1_NORTHWEST_DEAD_END","Solaceon Ruins · Original room 1 northwest dead end"],
  ["Sinnoh","230","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_1_SOUTHEAST_DEAD_END","Solaceon Ruins · Original room 1 southeast dead end"],
  ["Sinnoh","232","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_2_SOUTHEAST_DEAD_END","Solaceon Ruins · Original room 2 southeast dead end"],
  ["Sinnoh","233","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_6_SOUTHEAST_DEAD_END","Solaceon Ruins · Original room 6 southeast dead end"],
  ["Sinnoh","234","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_5_SOUTHWEST_DEAD_END","Solaceon Ruins · Original room 5 southwest dead end"],
  ["Sinnoh","235","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_3_NORTHWEST_DEAD_END","Solaceon Ruins · Original room 3 northwest dead end"],
  ["Sinnoh","236","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_3_SOUTHWEST_DEAD_END","Solaceon Ruins · Original room 3 southwest dead end"],
  ["Sinnoh","241","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_4_SOUTHEAST_DEAD_END","Solaceon Ruins · Original room 4 southeast dead end"],
  ["Sinnoh","242","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_6_NORTHWEST_DEAD_END","Solaceon Ruins · Original room 6 northwest dead end"],
  ["Sinnoh","257","Floaroma Meadow","MAP_HEADER_FLOAROMA_MEADOW_HOUSE","Floaroma Meadow · Original meadow house"],
  ["Sinnoh","261","Fullmoon Island","MAP_HEADER_FULLMOON_ISLAND_FOREST","Fullmoon Island · Original forest"],
  ["Sinnoh","267","Sendoff Spring","MAP_HEADER_SENDOFF_SPRING","Sendoff Spring · Original spring map"],
  ["Sinnoh","271","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_1_ROOM_1","Turnback Cave · Original pillar 1 room 1"],
  ["Sinnoh","272","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_1_ROOM_2","Turnback Cave · Original pillar 1 room 2"],
  ["Sinnoh","273","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_1_ROOM_3","Turnback Cave · Original pillar 1 room 3"],
  ["Sinnoh","279","Snowpoint Temple","MAP_HEADER_SNOWPOINT_TEMPLE_B1F","Snowpoint Temple · Original B1F"],
  ["Sinnoh","280","Snowpoint Temple","MAP_HEADER_SNOWPOINT_TEMPLE_B2F","Snowpoint Temple · Original B2F"],
  ["Sinnoh","281","Snowpoint Temple","MAP_HEADER_SNOWPOINT_TEMPLE_B3F","Snowpoint Temple · Original B3F"],
  ["Sinnoh","282","Snowpoint Temple","MAP_HEADER_SNOWPOINT_TEMPLE_B4F","Snowpoint Temple · Original B4F"],
  ["Sinnoh","283","Snowpoint Temple","MAP_HEADER_SNOWPOINT_TEMPLE_B5F","Snowpoint Temple · Original B5F"],
  ["Sinnoh","337","Restaurant","MAP_HEADER_RESTAURANT","Restaurant · Original restaurant interior"],
  ["Sinnoh","338","Grand Lake","MAP_HEADER_GRAND_LAKE_VALOR_LAKEFRONT_EAST_HOUSE","Grand Lake · Original east lakefront house"],
  ["Sinnoh","339","Grand Lake","MAP_HEADER_GRAND_LAKE_VALOR_LAKEFRONT_WEST_HOUSE","Grand Lake · Original west lakefront house"],
  ["Sinnoh","348","Route 205","MAP_HEADER_ROUTE_205_HOUSE","Route 205 · Original house"],
  ["Sinnoh","355","Route 208","MAP_HEADER_ROUTE_208_HOUSE","Route 208 · Original house"],
  ["Sinnoh","372","Route 212","MAP_HEADER_ROUTE_212_HOUSE","Route 212 · Original house"],
  ["Sinnoh","374","Route 213","MAP_HEADER_ROUTE_213_GATE_TO_PASTORIA_CITY","Route 213 · Original gate to Pastoria City"],
  ["Sinnoh","381","Route 214","MAP_HEADER_ROUTE_214_GATE_TO_VEILSTONE_CITY","Route 214 · Original gate to Veilstone City"],
  ["Sinnoh","384","Route 216","MAP_HEADER_ROUTE_216_HOUSE","Route 216 · Original house"],
  ["Sinnoh","386","Route 217","MAP_HEADER_ROUTE_217_WEST_HOUSE","Route 217 · Original west house"],
  ["Sinnoh","387","Route 217","MAP_HEADER_ROUTE_217_NORTHEAST_HOUSE","Route 217 · Original northeast house"],
  ["Sinnoh","390","Route 218","MAP_HEADER_ROUTE_218_GATE_TO_CANALAVE_CITY","Route 218 · Original gate to Canalave City"],
  ["Sinnoh","394","Route 221","MAP_HEADER_ROUTE_221_HOUSE","Route 221 · Original house"],
  ["Sinnoh","396","Route 222","MAP_HEADER_ROUTE_222_WEST_HOUSE","Route 222 · Original west house"],
  ["Sinnoh","397","Route 222","MAP_HEADER_ROUTE_222_EAST_HOUSE","Route 222 · Original east house"],
  ["Sinnoh","398","Route 222","MAP_HEADER_ROUTE_222_GATE_TO_SUNYSHORE_CITY","Route 222 · Original gate to Sunyshore City"],
  ["Sinnoh","425","Sandgem Town","MAP_HEADER_SANDGEM_TOWN_HOUSE","Sandgem Town · Original house"],
  ["Sinnoh","430","Flower Shop","MAP_HEADER_FLOWER_SHOP","Flower Shop · Original flower shop"],
  ["Sinnoh","431","Floaroma Town","MAP_HEADER_FLOAROMA_TOWN_SOUTHEAST_HOUSE","Floaroma Town · Original southeast house"],
  ["Sinnoh","432","Floaroma Town","MAP_HEADER_FLOAROMA_TOWN_MIDDLE_HOUSE","Floaroma Town · Original middle house"],
  ["Sinnoh","437","Pokémon Day Care","MAP_HEADER_POKEMON_DAY_CARE","Pokémon Day Care · Original Day Care interior"],
  ["Sinnoh","438","Solaceon Town","MAP_HEADER_SOLACEON_TOWN_NORTHEAST_HOUSE","Solaceon Town · Original northeast house"],
  ["Sinnoh","439","Solaceon Town","MAP_HEADER_SOLACEON_TOWN_POKEMON_NEWS_PRESS","Solaceon Town · Original Pokémon News Press"],
  ["Sinnoh","440","Solaceon Town","MAP_HEADER_SOLACEON_TOWN_NORTH_HOUSE","Solaceon Town · Original north house"],
  ["Sinnoh","441","Solaceon Town","MAP_HEADER_SOLACEON_TOWN_EAST_HOUSE","Solaceon Town · Original east house"],
  ["Sinnoh","445","Celestic Town","MAP_HEADER_CELESTIC_TOWN_NORTH_HOUSE","Celestic Town · Original north house"],
  ["Sinnoh","446","Celestic Town","MAP_HEADER_CELESTIC_TOWN_NORTHWEST_HOUSE","Celestic Town · Original northwest house"],
  ["Sinnoh","447","Celestic Town","MAP_HEADER_CELESTIC_TOWN_NORTHEAST_HOUSE","Celestic Town · Original northeast house"],
  ["Sinnoh","448","Celestic Town","MAP_HEADER_CELESTIC_TOWN_SOUTHWEST_HOUSE","Celestic Town · Original southwest house"],
  ["Sinnoh","449","Celestic Town","MAP_HEADER_CELESTIC_TOWN_CAVE","Celestic Town · Original cave"],
  ["Sinnoh","454","Battleground","MAP_HEADER_BATTLEGROUND","Battleground · Original Battleground interior"],
  ["Sinnoh","455","Survival Area","MAP_HEADER_SURVIVAL_AREA_SOUTH_HOUSE","Survival Area · Original south house"],
  ["Sinnoh","456","Survival Area","MAP_HEADER_SURVIVAL_AREA_NORTH_HOUSE","Survival Area · Original north house"],
  ["Sinnoh","461","Resort Area","MAP_HEADER_RESORT_AREA_RIBBON_SYNDICATE_1F","Resort Area · Original Ribbon Syndicate 1F"],
  ["Sinnoh","462","Resort Area","MAP_HEADER_RESORT_AREA_RIBBON_SYNDICATE_2F","Resort Area · Original Ribbon Syndicate 2F"],
  ["Sinnoh","463","Resort Area","MAP_HEADER_RESORT_AREA_RIBBON_SYNDICATE_ELEVATOR","Resort Area · Original Ribbon Syndicate elevator"],
  ["Sinnoh","464","Villa","MAP_HEADER_VILLA","Villa · Original villa interior"],
  ["Sinnoh","465","Resort Area","MAP_HEADER_RESORT_AREA_HOUSE","Resort Area · Original house"],
  ["Sinnoh","491","Canalave City","MAP_HEADER_CANALAVE_CITY_WEST_HOUSE","Canalave City · Original west house"],
  ["Sinnoh","492","Café","MAP_HEADER_CAFE","Café · Original café interior"],
  ["Sinnoh","498","Route 225","MAP_HEADER_ROUTE_225_HOUSE","Route 225 · Original house"],
  ["Sinnoh","499","Route 226","MAP_HEADER_ROUTE_226_HOUSE","Route 226 · Original house"],
  ["Sinnoh","500","Route 227","MAP_HEADER_ROUTE_227_HOUSE","Route 227 · Original house"],
  ["Sinnoh","501","Route 228","MAP_HEADER_ROUTE_228_GATE_TO_ROUTE_226","Route 228 · Original gate to Route 226"],
  ["Sinnoh","502","Route 228","MAP_HEADER_ROUTE_228_NORTH_HOUSE","Route 228 · Original north house"],
  ["Sinnoh","503","Route 228","MAP_HEADER_ROUTE_228_SOUTH_HOUSE","Route 228 · Original south house"],
  ["Sinnoh","513","Maniac Tunnel","MAP_HEADER_MANIAC_TUNNEL","Maniac Tunnel · Original tunnel"],
  ["Sinnoh","515","Solaceon Ruins","MAP_HEADER_SOLACEON_RUINS_ROOM_5_SOUTHEAST_DEADEND","Solaceon Ruins · Original room 5 southeast dead end"],
  ["Sinnoh","518","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_1_ROOM_4","Turnback Cave · Original pillar 1 room 4"],
  ["Sinnoh","519","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_1_ROOM_5","Turnback Cave · Original pillar 1 room 5"],
  ["Sinnoh","520","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_1_ROOM_6","Turnback Cave · Original pillar 1 room 6"],
  ["Sinnoh","521","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_2_ROOM_1","Turnback Cave · Original pillar 2 room 1"],
  ["Sinnoh","522","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_2_ROOM_2","Turnback Cave · Original pillar 2 room 2"],
  ["Sinnoh","523","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_2_ROOM_3","Turnback Cave · Original pillar 2 room 3"],
  ["Sinnoh","524","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_2_ROOM_4","Turnback Cave · Original pillar 2 room 4"],
  ["Sinnoh","525","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_2_ROOM_5","Turnback Cave · Original pillar 2 room 5"],
  ["Sinnoh","526","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_2_ROOM_6","Turnback Cave · Original pillar 2 room 6"],
  ["Sinnoh","527","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_3_ROOM_1","Turnback Cave · Original pillar 3 room 1"],
  ["Sinnoh","528","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_3_ROOM_2","Turnback Cave · Original pillar 3 room 2"],
  ["Sinnoh","529","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_3_ROOM_3","Turnback Cave · Original pillar 3 room 3"],
  ["Sinnoh","530","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_3_ROOM_4","Turnback Cave · Original pillar 3 room 4"],
  ["Sinnoh","531","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_3_ROOM_5","Turnback Cave · Original pillar 3 room 5"],
  ["Sinnoh","532","Turnback Cave","MAP_HEADER_TURNBACK_CAVE_PILLAR_3_ROOM_6","Turnback Cave · Original pillar 3 room 6"],
  ["Sinnoh","558","Contest Hall","MAP_HEADER_CONTEST_HALL_STAGE_NO_CONTEST","Contest Hall · Original contest stage (no contest)"],
  ["Sinnoh","560","Battle Frontier","MAP_HEADER_BATTLE_FRONTIER_GATE_TO_FIGHT_AREA","Battle Frontier · Original gate to Fight Area"],
  ["Sinnoh","567","Global Terminal","MAP_HEADER_GLOBAL_TERMINAL_2F","Global Terminal · Original 2F"],
  ["Sinnoh","568","Global Terminal","MAP_HEADER_GLOBAL_TERMINAL_3F","Global Terminal · Original 3F"],
  ["Sinnoh","591","Route 228","MAP_HEADER_ROUTE_228_ROCK_PEAK_RUINS","Route 228 · Original Rock Peak Ruins entrance"],
 ].map(Object.freeze));
 const originalNamedRoomViews=Object.freeze(originalNamedRoomReferences.map(([region,id,group,header,name])=>Object.freeze([region,name,id,group,group+' · section '+id,name,name,true])));
 const api=Object.freeze({connectionInteriorReference,connectionMapLink,roomReferences,roomMapLink,interiorViews,originalNamedRoomReferences,originalNamedRoomViews});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MapInteriorReferences=api;
})(globalThis);
