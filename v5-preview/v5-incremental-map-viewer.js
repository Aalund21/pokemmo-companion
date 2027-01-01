/* Selective map preview. Data stays in the authenticated beta; no upload or game access. */
(function(root){
 'use strict';
 const {withDeadline,throwIfAborted}=typeof module==='object'&&module.exports?require('./v5-map-request.js'):root.V5MapRequest;
 const prefix='/api/incremental-map/v1',codes=Object.freeze({Kanto:'BPRE',Hoenn:'BPEE',Johto:'IPKE',Sinnoh:'CPUE'});
 const dict=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),own=(x,k)=>dict(x)&&Object.hasOwn(x,k);
 const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
 const validRelease=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
 const imageUrl=v=>typeof v==='string'&&/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
 class MapError extends Error{constructor(status,message){super(message);this.status=status}}
 async function readJson(response,max=8*1048576){
  if(!response.ok){await response.body?.cancel().catch(()=>{});throw new MapError(response.status,'Map request unavailable ('+response.status+')')}
  if(!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||'')||!response.body){await response.body?.cancel().catch(()=>{});throw Error('Unexpected map response')}
  const reader=response.body.getReader(),parts=[];let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max)throw Error('Map response too large');parts.push(value)}
   const bytes=new Uint8Array(size);let i=0;for(const part of parts){bytes.set(part,i);i+=part.length}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 }
 // Normalize spelling for search only. Never treat a partial name as an exact destination.
 const normalize=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
 // Companion names and native map labels differ. Only unique, same-region
 // targets can open directly. The tower site is a broader map, not a floor.
 const destinations=[
  ['Kanto','Underground Route 5-6','Underground Path · North–south tunnel'],
  ['Kanto','Underground Route 7-8','Underground Path · East–west tunnel'],
  ['Kanto','Rocket Game Corner','Celadon City · Game Corner'],
  ['Johto','Glitter Lighthouse','Lighthouse · 1F'],
  ['Johto','Goldenrod Radio Tower','Radio Tower · 1F'],
  ['Sinnoh','Hallowed Tower','Route 209',true]
 ].map(([region,name,section,site])=>({region,name,key:normalize(name),section,site}));
 // When an area has no exact objective, show a reviewed, named reference
 // view rather than a region-wide search. These are display defaults only:
 // not player spawn points, accessibility, or inferred walking connections.
 // Every row is tied to the original directory's exact region, ID, group and
 // section label; stale or ambiguous membership is rejected.
 const interiorReferences=typeof module==='object'&&module.exports?require('./v5-map-interior-references.js'):root.V5MapInteriorReferences;
 const interiorViews=interiorReferences?.interiorViews||[];
 const reviewedMapViews=Object.freeze([
  ...interiorViews,
  ["Kanto","Mt. Moon","1_1","Mt. Moon","Mt. Moon · 1F"],
  ["Kanto","Diglett's Cave","1_37","Diglett’s Cave","Diglett’s Cave · B1F"],
  ["Kanto","Rock Tunnel","1_81","Rock Tunnel","Rock Tunnel · 1F"],
  ["Kanto","Seafoam Islands","1_83","Seafoam Islands","Seafoam Islands · 1F"],
  ["Kanto","Cerulean Cave","1_72","Cerulean Cave","Cerulean Cave · 1F"],
  ["Kanto","Silph Co.","1_47","Silph Co.","Silph Co. · 1F"],
  ["Kanto","Pokémon Mansion","1_59","Pokémon Mansion","Pokémon Mansion · 1F"],
  ["Kanto","S.S. Anne","1_4","S.S. Anne","S.S. Anne · Exterior"],
  ["Kanto","Pokémon Tower","1_88","Pokémon Tower","Pokémon Tower · 1F"],
  ["Kanto","Safari Zone","1_63","Safari Zone","Safari Zone · Center"],
  ["Kanto","Icefall Cave","1_110","Icefall Cave","Icefall Cave · Entrance"],
  ["Kanto","Victory Road","1_39","Victory Road","Victory Road · 1F"],
  ["Kanto","Lost Cave","2_12","Lost Cave","Lost Cave · Entrance"],
  ["Kanto","Celadon Gym","10_16","Celadon City","Celadon City · Gym"],
  ["Kanto","Cinnabar Gym","12_0","Cinnabar Island","Cinnabar Island · Gym"],
  ["Kanto","Fuchsia Gym","11_3","Fuchsia City","Fuchsia City · Gym"],
  ["Kanto","Saffron Gym","14_3","Saffron City","Saffron City · Gym"],
  ["Kanto","Viridian Gym","5_1","Viridian City","Viridian City · Gym"],
  ["Johto","Union Cave","99","Union Cave","Union Cave · 1F"],
  ["Johto","Slowpoke Well","114","Slowpoke Well","Slowpoke Well · Entrance"],
  ["Johto","Ice Path","120","Ice Path","Ice Path · 1F"],
  ["Johto","Sprout Tower","110","Sprout Tower","Sprout Tower · 1F"],
  ["Johto","Burned Tower","7","Burned Tower","Burned Tower · 1F"],
  ["Johto","Dragon's Den","125","Dragon’s Den","Dragon’s Den · Entrance"],
  ["Johto","Bell Tower","111","Bell Tower","Bell Tower · 1F"],
  ["Johto","Mt. Silver Cave","122","Mt. Silver Cave","Mt. Silver Cave · 1F"],
  ["Johto","Blackthorn Gym","141","Blackthorn City","Blackthorn City · Gym"],
  ["Johto","Moomoo Farm","214","Route 39","Route 39 · Moomoo Farm house"],
  ["Hoenn","Meteor Falls","24_0","Meteor Falls","Meteor Falls · 1F room 1"],
  ["Hoenn","Granite Cave","24_7","Granite Cave","Granite Cave · 1F"],
  ["Hoenn","Mirage Tower","24_94","Mirage Tower","Mirage Tower · 1F"],
  ["Hoenn","Mt. Pyre","24_15","Mt. Pyre","Mt. Pyre · 1F"],
  ["Hoenn","Abandoned Ship","24_54","Abandoned Ship","Abandoned Ship · Deck"],
  ["Hoenn","Victory Road","24_43","Victory Road","Victory Road · 1F"],
  ["Hoenn","Cave of Origin","24_37","Cave of Origin","Cave of Origin · Entrance"],
  ["Hoenn","Seafloor Cavern","24_27","Seafloor Cavern","Seafloor Cavern · Entrance"],
  ["Hoenn","Magma Hideout","24_86","Magma Hideout","Magma Hideout · 1F"],
  ["Hoenn","Aqua Hideout","24_23","Aqua Hideout","Aqua Hideout · 1F"],
  ["Hoenn","Sky Pillar","24_77","Sky Pillar","Sky Pillar · Entrance"],
  ["Hoenn","Weather Institute","32_0","Route 119","Route 119 · Weather Institute 1F"],
  ["Hoenn","Dewford Gym","3_3","Dewford Town","Dewford Town · Gym"],
  ["Hoenn","Mossdeep Space Center","14_9","Mossdeep City","Mossdeep City · Space Center 1F"],
  ["Hoenn","Sootopolis Gym","15_0","Sootopolis City","Sootopolis City · Gym 1F"],
  ["Hoenn","Pokémon League","16_10","Ever Grande City","Ever Grande City · Pokémon League 1F"],
  ["Hoenn","Altering Cave (Hoenn)","24_106","Altering Cave","Altering Cave · section 24_106"],
  ["Sinnoh","Oreburgh Gate","258","Oreburgh Gate","Oreburgh Gate · 1F"],
  ["Sinnoh","Old Chateau","295","Old Chateau","Old Chateau · section 295"],
  ["Sinnoh","Wayward Cave","284","Wayward Cave","Wayward Cave · 1F"],
  ["Sinnoh","Lost Tower","357","Route 209","Route 209 · Lost Tower 1F"],
  ["Sinnoh","Victory Road","244","Victory Road","Victory Road · 1F"],
  ["Sinnoh","Turnback Cave","268","Turnback Cave","Turnback Cave · Entrance"],
  ["Sinnoh","Canalave Gym","35","Canalave City","Canalave City · Gym"],
  ["Sinnoh","Pastoria Gym","122","Pastoria City","Pastoria City · Gym"],
  ["Sinnoh","Snowpoint Gym","167","Snowpoint City","Snowpoint City · Gym"],
  ["Sinnoh","Veilstone Gym","133","Veilstone City","Veilstone City · Gym"],
  ["Sinnoh","Canalave Library","38","Canalave Library","Canalave Library · 1F"],
  ["Sinnoh","Galactic Warehouse","143","Veilstone City","Veilstone City · Galactic warehouse"],
  ["Sinnoh","Team Galactic HQ","305","Galactic HQ","Galactic HQ · 1F"]
,
  ["Kanto","Sea Cottage","30_0","Route 25","Route 25 · section 30_0"],
  ["Hoenn","Mt. Chimney","24_12","Mt. Chimney","Mt. Chimney · section 24_12"],
  ["Hoenn","New Mauville","24_53","New Mauville","New Mauville · section 24_53"],
  ["Sinnoh","Snowpoint Temple","278","Snowpoint Temple","Snowpoint Temple · section 278"],
  ["Sinnoh","Floaroma Meadow","256","Floaroma Meadow","Floaroma Meadow · section 256"],
  ["Sinnoh","Oreburgh Mine","198","Oreburgh Mine","Oreburgh Mine · B1F"],
  // The following entry views have original external links to their source-listed
  // approach areas. The readable names do not imply access or a spawn tile.
  ["Kanto","Mt. Ember","1_97","Mt. Ember","Mt. Ember · section 1_97","Mt. Ember · Exterior"],
  ["Johto","Frontier Access","411","Frontier Access","Frontier Access · section 411","Frontier Access · Main area"],
  ["Johto","Global Terminal","207","Global Terminal","Global Terminal 1F","Global Terminal · 1F"],
  ["Johto","Goldenrod Tunnel","118","Goldenrod Tunnel","Goldenrod Tunnel 1F","Goldenrod Tunnel · 1F"],
  ["Johto","Team Rocket HQ","247","Team Rocket HQ","Team Rocket HQ · section 247","Team Rocket HQ · Entrance floor"],
  ["Johto","Whirl Islands","121","Whirl Islands","Whirl Islands · 1F","Whirl Islands · 1F"],
  ["Hoenn","Trainer Hill","26_60","Trainer Hill","Trainer Hill · section 26_60","Trainer Hill · Lobby"],
  ["Sinnoh","Distortion World","573","Distortion World","Distortion World · 1F","Distortion World · 1F"],
  ["Sinnoh","Pokémon Mansion","368","Pokémon Mansion","Pokémon Mansion · section 368","Pokémon Mansion · Main floor"],
  // Known original entry floors and outdoor plazas. These are display defaults only.
  // https://forums.pokemmo.com/index.php?/topic/125446-the-frontier-compendium/
  // https://pikammo.fr/Pokemmo/en/locations/mt-mortar
  // https://www.pikammo.fr/Pokemmo/en/locations/frontier-access
  // https://bulbapedia.bulbagarden.net/wiki/Battle_Frontier_(Generation_IV)
  // https://bulbapedia.bulbagarden.net/wiki/Solaceon_Ruins
  // https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html
  // Original portal metadata confirms section identity, not present-day access.
  ["Hoenn","Artisan Cave","24_99","Artisan Cave","Artisan Cave · B1F","Artisan Cave · B1F entrance"],
  ["Johto","Mt. Mortar","119","Mt. Mortar","Mt. Mortar · section 119","Mt. Mortar · Entrance floor"],
  ["Johto","Ecruteak Dance Theater","86","Ecruteak City","Ecruteak City · section 86","Ecruteak City · Dance Theater"],
  ["Johto","Battle Frontier","272","Battle Frontier","Battle Frontier · section 272","Battle Frontier · Outdoor plaza"],
  ["Sinnoh","Battle Frontier","559","Battle Frontier","Battle Frontier · section 559","Battle Frontier · Outdoor plaza"],
  ["Sinnoh","Solaceon Ruins","226","Solaceon Ruins","Solaceon Ruins · section 226","Solaceon Ruins · Main entrance"],
  ["Sinnoh","Solaceon Ruins · Main chamber 1","229","Solaceon Ruins","Solaceon Ruins · section 229","Solaceon Ruins · Main chamber 1"],
  ["Sinnoh","Solaceon Ruins · Main chamber 2","231","Solaceon Ruins","Solaceon Ruins · section 231","Solaceon Ruins · Main chamber 2"],
  ["Sinnoh","Solaceon Ruins · Main chamber 3","237","Solaceon Ruins","Solaceon Ruins · section 237","Solaceon Ruins · Main chamber 3"],
  ["Sinnoh","Solaceon Ruins · Main chamber 4","239","Solaceon Ruins","Solaceon Ruins · section 239","Solaceon Ruins · Main chamber 4"],
  ["Sinnoh","Solaceon Ruins · Main chamber 5","238","Solaceon Ruins","Solaceon Ruins · section 238","Solaceon Ruins · Main chamber 5"],
  ["Sinnoh","Solaceon Ruins · Deep chamber","240","Solaceon Ruins","Solaceon Ruins · section 240","Solaceon Ruins · Deep chamber"],
  // Named original variants are display-only; the active story phase and access
  // are not inferred. Specific Guide objectives still take priority.
  // https://github.com/pret/pokeemerald/blob/master/data/maps/map_groups.json
  // https://github.com/pret/pokeheartgold/blob/master/include/constants/maps.h
  // https://github.com/pret/pokeplatinum/blob/main/generated/map_headers.txt
  ["Hoenn","Battle Frontier","26_4","Battle Frontier","Battle Frontier · section 26_4","Battle Frontier · West plaza (entrance)"],
  ["Hoenn","Battle Frontier East","26_14","Battle Frontier","Battle Frontier · section 26_14","Battle Frontier · East plaza"],
  ["Hoenn","Safari Zone","26_3","Safari Zone","Safari Zone · South","Safari Zone · South entrance"],
  ["Hoenn","Sealed Chamber","24_71","Sealed Chamber","Sealed Chamber · section 24_71","Sealed Chamber · Outer room"],
  ["Hoenn","Sealed Chamber Inner","24_72","Sealed Chamber","Sealed Chamber · section 24_72","Sealed Chamber · Inner room"],
  ["Johto","National Park","96","National Park","National Park · section 96","National Park · Regular park reference"],
  ["Johto","National Park Contest","487","National Park","National Park · section 487","National Park · Contest reference"],
  ["Johto","National Park Unused","488","National Park","National Park · section 488","National Park · Unused original variant"],
  ["Johto","Pokéathlon Dome","280","Pokéathlon Dome","Pokéathlon Dome · section 280","Pokéathlon Dome · Exterior"],
  ["Johto","Pokéathlon Dome 1F","281","Pokéathlon Dome","Pokéathlon Dome · section 281","Pokéathlon Dome · 1F"],
  ["Johto","Pokéathlon Dome 2F","282","Pokéathlon Dome","Pokéathlon Dome · section 282","Pokéathlon Dome · 2F"],
  ["Sinnoh","Lake Verity","312","Lake Verity","Lake Verity · section 312","Lake Verity · Regular reference"],
  ["Sinnoh","Lake Verity Low Water","311","Lake Verity","Lake Verity · section 311","Lake Verity · Low-water reference"],
  ["Sinnoh","Lake Valor","315","Lake Valor","Lake Valor · section 315","Lake Valor · Regular reference"],
  ["Sinnoh","Lake Valor Drained","314","Lake Valor","Lake Valor · section 314","Lake Valor · Drained reference"],
  ["Sinnoh","Lake Acuity","318","Lake Acuity","Lake Acuity · section 318","Lake Acuity · Regular reference"],
  ["Sinnoh","Lake Acuity Low Water","317","Lake Acuity","Lake Acuity · section 317","Lake Acuity · Low-water reference"],
  ["Sinnoh","Spear Pillar","220","Spear Pillar","Spear Pillar · section 220","Spear Pillar · Story reference"],
  ["Sinnoh","Spear Pillar Distorted","221","Spear Pillar","Spear Pillar · section 221","Spear Pillar · Distorted reference"],
  ["Sinnoh","Pal Park","393","Pal Park","Pal Park · section 393","Pal Park · Reception lobby"],
  ["Sinnoh","Pal Park Field","251","Pal Park","Pal Park · section 251","Pal Park · Outdoor field"],
  // Source-defined building rooms; exact native group and section only, no access or NPC position claim.
  // https://github.com/pret/pokeemerald/blob/master/data/maps/map_groups.json
  // https://github.com/pret/pokefirered/blob/master/data/maps/map_groups.json
  ["Hoenn","Cove Lily Motel","13_0","Lilycove City","Lilycove City · section 13_0","Lilycove City · Cove Lily Motel 1F"],
  ["Hoenn","Cove Lily Motel 2F","13_1","Lilycove City","Lilycove City · section 13_1","Lilycove City · Cove Lily Motel 2F"],
  ["Hoenn","Lilycove Contest Lobby","13_4","Lilycove City","Lilycove City · section 13_4","Lilycove City · Contest Lobby"],
  ["Hoenn","Lilycove Pokémon Trainer Fan Club","13_9","Lilycove City","Lilycove City · section 13_9","Lilycove City · Pokémon Trainer Fan Club"],
  ["Hoenn","Lilycove Harbor","13_10","Lilycove City","Lilycove City · section 13_10","Lilycove City · Harbor"],
  ["Hoenn","Slateport Battle Tent","9_2","Slateport City","Slateport City · section 9_2","Slateport City · Battle Tent lobby"],
  ["Hoenn","Slateport Pokémon Fan Club","9_6","Slateport City","Slateport City · section 9_6","Slateport City · Pokémon Fan Club"],
  ["Hoenn","Slateport Harbor","9_9","Slateport City","Slateport City · section 9_9","Slateport City · Harbor"],
  ["Hoenn","Fallarbor Battle Tent","5_1","Fallarbor Town","Fallarbor Town · section 5_1","Fallarbor Town · Battle Tent lobby"],
  ["Kanto","Celadon Condominiums","10_7","Celadon City","Celadon City · section 10_7","Celadon City · Condominiums 1F"],
  ["Kanto","Celadon Condominiums 2F","10_8","Celadon City","Celadon City · section 10_8","Celadon City · Condominiums 2F"],
  ["Kanto","Celadon Condominiums 3F","10_9","Celadon City","Celadon City · section 10_9","Celadon City · Condominiums 3F"],
  ["Kanto","Celadon Condominiums Roof","10_10","Celadon City","Celadon City · section 10_10","Celadon City · Condominiums roof"],
  ["Kanto","Celadon Condominiums Roof Room","10_11","Celadon City","Celadon City · section 10_11","Celadon City · Condominiums roof room"],
  ["Kanto","Celadon Restaurant","10_17","Celadon City","Celadon City · section 10_17","Celadon City · Restaurant"],
  ["Kanto","Celadon Hotel","10_19","Celadon City","Celadon City · section 10_19","Celadon City · Hotel"],
  // Original source-defined landmarks and gate interiors: names only, not guarantees of current access.
  ["Hoenn","Dewford Hall","3_4","Dewford Town","Dewford Town · section 3_4","Dewford Town · Hall"],
  ["Hoenn","Lavaridge Herb Shop","4_0","Lavaridge Town","Lavaridge Town · section 4_0","Lavaridge Town · Herb Shop"],
  ["Hoenn","Verdanturf Battle Tent","6_0","Verdanturf Town","Verdanturf Town · section 6_0","Verdanturf Town · Battle Tent lobby"],
  ["Hoenn","Mauville Bike Shop","10_1","Mauville City","Mauville City · section 10_1","Mauville City · Bike Shop"],
  ["Hoenn","Rustboro Pokémon School","11_4","Rustboro City","Rustboro City · section 11_4","Rustboro City · Pokémon School"],
  ["Hoenn","Rustboro Flat 1 1F","11_8","Rustboro City","Rustboro City · section 11_8","Rustboro City · Flat 1 · 1F"],
  ["Hoenn","Rustboro Flat 1 2F","11_9","Rustboro City","Rustboro City · section 11_9","Rustboro City · Flat 1 · 2F"],
  ["Hoenn","Rustboro Flat 2 1F","11_13","Rustboro City","Rustboro City · section 11_13","Rustboro City · Flat 2 · 1F"],
  ["Hoenn","Rustboro Flat 2 2F","11_14","Rustboro City","Rustboro City · section 11_14","Rustboro City · Flat 2 · 2F"],
  ["Hoenn","Rustboro Flat 2 3F","11_15","Rustboro City","Rustboro City · section 11_15","Rustboro City · Flat 2 · 3F"],
  ["Hoenn","Fortree Decoration Shop","12_9","Fortree City","Fortree City · section 12_9","Fortree City · Decoration Shop"],
  ["Hoenn","Hoenn League Sidney","16_0","Ever Grande City","Ever Grande City · section 16_0","Ever Grande City · League · Sidney’s room"],
  ["Hoenn","Hoenn League Phoebe","16_1","Ever Grande City","Ever Grande City · section 16_1","Ever Grande City · League · Phoebe’s room"],
  ["Hoenn","Hoenn League Glacia","16_2","Ever Grande City","Ever Grande City · section 16_2","Ever Grande City · League · Glacia’s room"],
  ["Hoenn","Hoenn League Drake","16_3","Ever Grande City","Ever Grande City · section 16_3","Ever Grande City · League · Drake’s room"],
  ["Hoenn","Hoenn League Champion","16_4","Ever Grande City","Ever Grande City · section 16_4","Ever Grande City · League · Champion’s room"],
  ["Hoenn","Hoenn League Hall 1","16_5","Ever Grande City","Ever Grande City · section 16_5","Ever Grande City · League hall 1"],
  ["Hoenn","Hoenn League Hall 2","16_6","Ever Grande City","Ever Grande City · section 16_6","Ever Grande City · League hall 2"],
  ["Hoenn","Hoenn League Hall 3","16_7","Ever Grande City","Ever Grande City · section 16_7","Ever Grande City · League hall 3"],
  ["Hoenn","Hoenn League Hall 4","16_8","Ever Grande City","Ever Grande City · section 16_8","Ever Grande City · League hall 4"],
  ["Hoenn","Hoenn League Hall 5","16_9","Ever Grande City","Ever Grande City · section 16_9","Ever Grande City · League hall 5"],
  ["Hoenn","Hoenn Hall of Fame","16_11","Ever Grande City","Ever Grande City · section 16_11","Ever Grande City · Hall of Fame"],
  ["Hoenn","Pretty Petal Flower Shop","17_1","Route 104","Route 104 · section 17_1","Route 104 · Pretty Petal Flower Shop"],
  ["Hoenn","Route 111 Rest Stop","18_1","Route 111","Route 111 · section 18_1","Route 111 · Old lady’s rest stop"],
  ["Hoenn","Route 112 Cable Car Station","19_0","Route 112","Route 112 · section 19_0","Route 112 · Cable Car Station"],
  ["Hoenn","Mt. Chimney Cable Car Station","19_1","Mt. Chimney","Mt. Chimney · section 19_1","Mt. Chimney · Cable Car Station"],
  ["Hoenn","Route 117 Day Care","22_0","Route 117","Route 117 · section 22_0","Route 117 · Pokémon Day Care"],
  ["Hoenn","Route 121 Safari Zone Entrance","23_0","Route 121","Route 121 · section 23_0","Route 121 · Safari Zone entrance"],
  ["Hoenn","Route 109 Seashore House","28_0","Route 109","Route 109 · section 28_0","Route 109 · Seashore House"],
  ["Hoenn","Route 110 Cycling Road South Gate","29_11","Route 110","Route 110 · section 29_11","Route 110 · Seaside Cycling Road south entrance"],
  ["Hoenn","Route 110 Cycling Road North Gate","29_12","Route 110","Route 110 · section 29_12","Route 110 · Seaside Cycling Road north entrance"],
  ["Hoenn","Route 113 Glass Workshop","30_0","Route 113","Route 113 · section 30_0","Route 113 · Glass Workshop"],
  ["Kanto","Viridian School","5_2","Viridian City","Viridian City · section 5_2","Viridian City · School"],
  ["Kanto","Cerulean Bike Shop","7_6","Cerulean City","Cerulean City · section 7_6","Cerulean City · Bike Shop"],
  ["Kanto","Vermilion Pokémon Fan Club","9_3","Vermilion City","Vermilion City · section 9_3","Vermilion City · Pokémon Fan Club"],
  ["Kanto","Saffron Pokémon Trainer Fan Club","14_9","Saffron City","Saffron City · section 14_9","Saffron City · Pokémon Trainer Fan Club"],
  ["Kanto","Viridian Forest South Gate","15_0","Route 2","Route 2 · section 15_0","Route 2 · Viridian Forest south entrance"],
  ["Kanto","Viridian Forest North Gate","15_3","Route 2","Route 2 · section 15_3","Route 2 · Viridian Forest north entrance"],
  ["Kanto","Route 5 Day Care","17_0","Route 5","Route 5 · section 17_0","Route 5 · Pokémon Day Care"],
  ["Kanto","Route 5 South Gate","17_1","Route 5","Route 5 · section 17_1","Route 5 · South entrance"],
  ["Kanto","Route 6 North Gate","18_0","Route 6","Route 6 · section 18_0","Route 6 · North entrance"],
  ["Kanto","Route 7 East Gate","19_0","Route 7","Route 7 · section 19_0","Route 7 · East entrance"],
  ["Kanto","Route 8 West Gate","20_0","Route 8","Route 8 · section 20_0","Route 8 · West entrance"],
  ["Kanto","Route 11 East Gate 1F","22_0","Route 11","Route 11 · section 22_0","Route 11 · East entrance 1F"],
  ["Kanto","Route 11 East Gate 2F","22_1","Route 11","Route 11 · section 22_1","Route 11 · East entrance 2F"],
  ["Kanto","Route 12 North Gate 1F","23_0","Route 12","Route 12 · section 23_0","Route 12 · North entrance 1F"],
  ["Kanto","Route 12 North Gate 2F","23_1","Route 12","Route 12 · section 23_1","Route 12 · North entrance 2F"],
  ["Kanto","Route 15 West Gate 1F","24_0","Route 15","Route 15 · section 24_0","Route 15 · West entrance 1F"],
  ["Kanto","Route 15 West Gate 2F","24_1","Route 15","Route 15 · section 24_1","Route 15 · West entrance 2F"],
  ["Kanto","Route 16 North Gate 1F","25_1","Route 16","Route 16 · section 25_1","Route 16 · North entrance 1F"],
  ["Kanto","Route 16 North Gate 2F","25_2","Route 16","Route 16 · section 25_2","Route 16 · North entrance 2F"],
  ["Kanto","Route 18 East Gate 1F","26_0","Route 18","Route 18 · section 26_0","Route 18 · East entrance 1F"],
  ["Kanto","Route 18 East Gate 2F","26_1","Route 18","Route 18 · section 26_1","Route 18 · East entrance 2F"],
  ["Kanto","Route 22 North Gate","28_0","Route 22","Route 22 · section 28_0","Route 22 · North entrance"],
  ["Kanto","Seven Island Harbor","31_6","Seven Island","Seven Island · section 31_6","Seven Island · Harbor"],
  ["Kanto","One Island Harbor","32_4","One Island","One Island · section 32_4","One Island · Harbor"],
  ["Kanto","Two Island Harbor","33_4","Two Island","Two Island · section 33_4","Two Island · Harbor"],
  ["Kanto","Four Island Harbor","35_5","Four Island","Four Island · section 35_5","Four Island · Harbor"],
  ["Kanto","Five Island Harbor","36_2","Five Island","Five Island · section 36_2","Five Island · Harbor"],
  ["Kanto","Six Island Harbor","37_2","Six Island","Six Island · section 37_2","Six Island · Harbor"],
  ["Johto","Mt. Mortar 1F back cave","250","Mt. Mortar","Mt. Mortar · section 250","Mt. Mortar · 1F back cave"],
  ["Johto","Mt. Mortar 2F","251","Mt. Mortar","Mt. Mortar · section 251","Mt. Mortar · 2F"],
  ["Johto","Mt. Mortar B1F","252","Mt. Mortar","Mt. Mortar · section 252","Mt. Mortar · B1F"],
  // Johto original room names: public map directory IDs; no access or service claims.
  ["Johto","Route 29 Route 46 gatehouse","134","Route 29","Route 29 · section 134","Route 29 · Route 46 gatehouse"],
  ["Johto","Route 34 Ilex Forest gatehouse","171","Route 34","Route 34 · section 171","Route 34 · Ilex Forest gatehouse"],
  ["Johto","Route 34 Pokémon Day Care","331","Route 34","Route 34 · section 331","Route 34 · Pokémon Day Care"],
  ["Johto","Route 36 Violet City gatehouse","149","Route 36","Route 36 · section 149","Route 36 · Violet City gatehouse"],
  ["Johto","Route 38 Ecruteak City gatehouse","172","Route 38","Route 38 · section 172","Route 38 · Ecruteak City gatehouse"],
  ["Johto","Route 39 Moomoo Farm stable","215","Route 39","Route 39 · section 215","Route 39 · Moomoo Farm stable"],
  ["Johto","Route 42 Ecruteak City gatehouse","132","Route 42","Route 42 · section 132","Route 42 · Ecruteak City gatehouse"],
  ["Johto","Route 43 Mahogany Town gatehouse","142","Route 43","Route 43 · section 142","Route 43 · Mahogany Town gatehouse"],
  ["Johto","Route 43 Gatehouse","245","Route 43","Route 43 · section 245","Route 43 · Gatehouse"],
  ["Johto","Violet City Pokémon School","159","Violet City","Violet City · section 159","Violet City · Pokémon School"],
  ["Johto","Violet City Northwest house","160","Violet City","Violet City · section 160","Violet City · Northwest house"],
  ["Johto","Azalea Town Charcoal kiln","163","Azalea Town","Azalea Town · section 163","Azalea Town · Charcoal kiln"],
  ["Johto","Cianwood City Pharmacy","233","Cianwood City","Cianwood City · section 233","Cianwood City · Pharmacy"],
  ["Johto","Goldenrod City Magnet Train station 2F","198","Goldenrod City","Goldenrod City · section 198","Goldenrod City · Magnet Train station 2F"],
  ["Johto","Goldenrod City Tunnel B2F","201","Goldenrod City","Goldenrod City · section 201","Goldenrod City · Tunnel B2F"],
  ["Johto","Goldenrod City Magnet Train station 2F (empty variant)","519","Goldenrod City","Goldenrod City · section 519","Goldenrod City · Magnet Train station 2F (empty variant)"],
  ["Johto","Olivine City Café","231","Olivine City","Olivine City · section 231","Olivine City · Café"],
  ["Johto","Olivine City S.S. Aqua port interior","240","Olivine City","Olivine City · section 240","Olivine City · S.S. Aqua port interior"],
  ["Johto","Olivine City S.S. Aqua port exterior","330","Olivine City","Olivine City · section 330","Olivine City · S.S. Aqua port exterior"],
  ["Johto","Ecruteak City Bell Tower barrier station corridor","216","Ecruteak City","Ecruteak City · section 216","Ecruteak City · Bell Tower barrier station corridor"],
  ["Johto","Mahogany Town Souvenir shop","116","Mahogany Town","Mahogany Town · section 116","Mahogany Town · Souvenir shop"],
  ["Johto","Mahogany Town East house","133","Mahogany Town","Mahogany Town · section 133","Mahogany Town · East house"],
  ["Johto","Route 40 Battle Frontier gatehouse","366","Route 40","Route 40 · section 366","Route 40 · Battle Frontier gatehouse"],
  ["Johto","Safari Zone Gate Entrance interior","173","Safari Zone Gate","Safari Zone Gate · section 173","Safari Zone Gate · Entrance interior"],
  ["Johto","Ilex Forest Forest interior","117","Ilex Forest","Ilex Forest · section 117","Ilex Forest · Forest interior"],
  ["Johto","Goldenrod Tunnel B1F","199","Goldenrod Tunnel","Goldenrod Tunnel · section 199","Goldenrod Tunnel · B1F"],
  ["Johto","Dragon’s Den Main cave","253","Dragon’s Den","Dragon’s Den · section 253","Dragon’s Den · Main cave"],
  ["Johto","Pokéathlon Dome 2F entrance","283","Pokéathlon Dome","Pokéathlon Dome · section 283","Pokéathlon Dome · 2F entrance"],
  ["Johto","Pokéathlon Dome B1F Solidarity room","284","Pokéathlon Dome","Pokéathlon Dome · section 284","Pokéathlon Dome · B1F Solidarity room"],
  ["Johto","Pokéathlon Dome B1F Trust room","285","Pokéathlon Dome","Pokéathlon Dome · section 285","Pokéathlon Dome · B1F Trust room"],
  ["Johto","Pokéathlon Dome B1F Potential room","286","Pokéathlon Dome","Pokéathlon Dome · section 286","Pokéathlon Dome · B1F Potential room"],
  ["Johto","Pokéathlon Dome B1F Friendship room","287","Pokéathlon Dome","Pokéathlon Dome · section 287","Pokéathlon Dome · B1F Friendship room"],
  ["Johto","Global Terminal 2F","412","Global Terminal","Global Terminal · section 412","Global Terminal · 2F"],
  ["Johto","Global Terminal 3F","413","Global Terminal","Global Terminal · section 413","Global Terminal · 3F"],
  ["Johto","Team Rocket HQ B2F","248","Team Rocket HQ","Team Rocket HQ · section 248","Team Rocket HQ · B2F"],
  ["Johto","Team Rocket HQ B3F","249","Team Rocket HQ","Team Rocket HQ · section 249","Team Rocket HQ · B3F"],
  ["Johto","Battle Tower Main room","265","Battle Tower","Battle Tower · section 265","Battle Tower · Main room"],
  ["Johto","Battle Tower Partner room","271","Battle Tower","Battle Tower · section 271","Battle Tower · Partner room"],
  ["Johto","Battle Frontier Frontier Access gatehouse","273","Battle Frontier","Battle Frontier · section 273","Battle Frontier · Frontier Access gatehouse"],
  ["Johto","Battle Factory Original interior","275","Battle Factory","Battle Factory · section 275","Battle Factory · Original interior"],
  ["Johto","Battle Hall Original interior","276","Battle Hall","Battle Hall · section 276","Battle Hall · Original interior"],
  ["Johto","Battle Castle Original interior","277","Battle Castle","Battle Castle · section 277","Battle Castle · Original interior"],
  ["Johto","Battle Arcade Original interior","278","Battle Arcade","Battle Arcade · section 278","Battle Arcade · Original interior"],
  ["Johto","Cliff Edge Gate Gatehouse","279","Cliff Edge Gate","Cliff Edge Gate · section 279","Cliff Edge Gate · Gatehouse"],
  ["Johto","S.S. Aqua 1F main deck","307","S.S. Aqua","S.S. Aqua · section 307","S.S. Aqua · 1F main deck"],
  ["Johto","S.S. Aqua Captain’s room","308","S.S. Aqua","S.S. Aqua · section 308","S.S. Aqua · Captain’s room"],
  ["Johto","S.S. Aqua 1F southeast cabins","309","S.S. Aqua","S.S. Aqua · section 309","S.S. Aqua · 1F southeast cabins"],
  ["Johto","S.S. Aqua 1F southwest cabins","310","S.S. Aqua","S.S. Aqua · section 310","S.S. Aqua · 1F southwest cabins"],
  ["Johto","S.S. Aqua 1F northeast cabins","311","S.S. Aqua","S.S. Aqua · section 311","S.S. Aqua · 1F northeast cabins"],
  ["Johto","S.S. Aqua 1F northwest cabins","328","S.S. Aqua","S.S. Aqua · section 328","S.S. Aqua · 1F northwest cabins"],
  ["Johto","S.S. Aqua B1F","329","S.S. Aqua","S.S. Aqua · section 329","S.S. Aqua · B1F"],
  ["Johto","Cliff Cave Cave interior","342","Cliff Cave","Cliff Cave · section 342","Cliff Cave · Cave interior"],
  ["Johto","Safari Zone Entrance exterior","357","Safari Zone","Safari Zone · section 357","Safari Zone · Entrance exterior"],
  ["Johto","Sinjoh Ruins Original exterior","521","Sinjoh Ruins","Sinjoh Ruins · section 521","Sinjoh Ruins · Original exterior"],
  ["Johto","Sinjoh Ruins Original stage","522","Sinjoh Ruins","Sinjoh Ruins · section 522","Sinjoh Ruins · Original stage"],
  ["Johto","Sinjoh Ruins Original cabin","523","Sinjoh Ruins","Sinjoh Ruins · section 523","Sinjoh Ruins · Original cabin"],
  ["Johto","Embedded Tower Original Groudon room","524","Embedded Tower","Embedded Tower · section 524","Embedded Tower · Original Groudon room"],
  ["Johto","Embedded Tower Original Kyogre room","525","Embedded Tower","Embedded Tower · section 525","Embedded Tower · Original Kyogre room"],
  ["Johto","Embedded Tower Original Rayquaza room","526","Embedded Tower","Embedded Tower · section 526","Embedded Tower · Original Rayquaza room"],
  ["Johto","Pokémon League Original wireless room","539","Pokémon League","Pokémon League · section 539","Pokémon League · Original wireless room"],
  ["Kanto","Three Isle Port Harbor","38_0","Three Isle Port","Three Isle Port · section 38_0","Three Isle Port · Harbor"]
 ].map(([region,name,id,group,section,display,named,interior])=>Object.freeze({region,name,key:normalize(name),id,group,section,display,...(interior?{named,interior}: {})})));
 const reviewedViewByName=new Map(reviewedMapViews.map(r=>[r.region+'|'+r.key,r]));
 const reviewedViewBySection=new Map(reviewedMapViews.map(r=>[r.region+'|'+r.id,r]));
 const reviewedViewByDisplay=new Map(reviewedMapViews.filter(r=>r.display).map(r=>[r.region+'|'+normalize(r.display),r]));
 function reviewedLabel(names,r){
  const label=names[r.id];return (label===r.section||r.interior===true&&label===r.named)&&Object.values(names).filter(n=>n===label).length===1;
 }
 function reviewedGroup(names,groups,r){
  const g=referenceGroup({names,groups},r.id);return g?.name===r.group&&g.ids.includes(r.id)&&groups[r.group].filter(id=>String(id)===r.id).length===1;
 }
 function reviewedMapView(names,groups,region,key){
  const r=reviewedViewByName.get(region+'|'+key)||reviewedViewByDisplay.get(region+'|'+key);
  if(!r)return undefined;
  if(!reviewedLabel(names,r))return null;
  // Group names sometimes contain numerous valid rooms. The registry selects
  // only this exact reviewed member; it never chooses the first group entry.
  return reviewedGroup(names,groups,r)?r.id:null;
 }
 // Split native surface sections may have duplicate display names. These
 // labels describe their reviewed relative position or neighboring area, not
 // a new exit, collision claim or player position.
 const splitReferenceViews=Object.freeze([
  ['Kanto','Route 21',[['3_39','Pallet side'],['3_40','Cinnabar side']]],
  ['Kanto','Saffron City',[['3_10','Detailed city map'],['3_11','Regional outline']],'3_10'],
  ['Sinnoh','Route 204',[['345','South of Ravaged Path'],['346','North of Ravaged Path']]],
  ['Sinnoh','Route 205',[['347','Floaroma side'],['349','Eterna side']]],
  ['Sinnoh','Route 211',[['365','West of Mt. Coronet'],['366','East of Mt. Coronet']]],
  ['Sinnoh','Route 210',[['362','South section'],['363','North section']]],
  ['Sinnoh','Route 212',[['367','Hearthome side'],['371','Pastoria side']]]
 ]);
 function splitView(region,names,id){
  const row=splitReferenceViews.find(r=>r[0]===region&&r[2].some(v=>v[0]===id));
  if(!row||Object.values(names).filter(n=>n===row[1]).length!==row[2].length||row[2].some(v=>names[v[0]]!==row[1]))return null;
  const [,suffix]=row[2].find(v=>v[0]===id);
  return {name:row[1]+' · '+suffix,key:normalize(row[1]+' · '+suffix),row};
 }
 function splitReferenceTarget(names,groups,region,key){
  for(const row of splitReferenceViews){
   if(row[0]!==region)continue;
   const id=key===normalize(row[1])?row[3]:row[2].find(v=>key===normalize(row[1]+' · '+v[1]))?.[0];
   if(!id)continue;
   if(!splitView(region,names,id)||row[2].some(v=>referenceGroup({names,groups},v[0])?.name!==row[1]))return null;
   return id;
  }
  return null;
 }
 function displayReferenceSection(region,names,id,groups=null){
  const split=splitView(region,names,id);
  if(split)return split.name;
  const reviewed=reviewedViewBySection.get(region+'|'+id);
  return reviewed?.display&&reviewedLabel(names,reviewed)&&(!reviewed.interior||!groups||reviewedGroup(names,groups,reviewed))?reviewed.display:names[id];
 }
 // Original HGSS directory explicitly identifies these disconnected rooms as
 // unused. Keep raw reference data intact but don't offer them as destinations.
 // Exact labels keep a later named release visible; the same IDs in other regions
 // are independent. Existing direct links/selected references remain readable.
 const unusedJohtoRooms=Object.freeze({"82":"Jubilife City · section 82","105":"Jubilife City · section 105","161":"Jubilife City · section 161","175":"Jubilife City · section 175","128":"Ecruteak City · section 128","129":"Ecruteak City · section 129","130":"Ecruteak City · section 130","208":"Goldenrod City · section 208","209":"Goldenrod City · section 209","210":"Goldenrod City · section 210","211":"Goldenrod City · section 211","212":"Goldenrod City · section 212","213":"Goldenrod City · section 213","274":"Battle Tower · section 274"});
 function discoverableSection(region,names,id){
  return region!=='Johto'||!Object.hasOwn(unusedJohtoRooms,String(id))||names[id]!==unusedJohtoRooms[String(id)];
 }
 function visibleAreaSections(region,names,ids,selected,alternatives=[]){
  return [...new Set([...ids,...alternatives])].filter(id=>id===selected||alternatives.includes(id)||discoverableSection(region,names,id));
 }
 function placeRows(region,names,groups=null){
  return Object.entries(names).filter(([id,name])=>validId(id)&&typeof name==='string'&&name.trim()&&name.length<=200&&discoverableSection(region,names,id))
    .map(([id,name])=>{
    const reviewed=reviewedViewBySection.get(region+'|'+id),split=splitView(region,names,id);
    const display=displayReferenceSection(region,names,id,groups);
    const synonym=split||(display!==name?{...reviewed,name:display,key:normalize(display)}:null)||destinations.find(entry=>entry.region===region&&entry.section===name)||(reviewed&&reviewedLabel(names,reviewed)&&(!reviewed.interior||!groups||reviewedGroup(names,groups,reviewed))?reviewed:null);
    return {region,id,name,key:normalize(name),...(synonym?{synonym}:{}),...(display!==name?{display}:{})};
   });
 }
 function searchPlaces(rows,query,limit=30){
  const q=normalize(query),tokens=q.split(' ').filter(Boolean);
  if(!q)return [];
  const found=[];
  for(const row of rows){
   const region=normalize(row.region);
   const matches=key=>{
    const words=key.split(' ');
    return tokens.every(t=>/^\d+$/.test(t)?words.includes(t):key.includes(t)||region.startsWith(t));
   };
   const native=row.key||normalize(row.name),useAlias=!matches(native);
   if(useAlias&&(!row.synonym||!matches(row.synonym.key)))continue;
   const key=useAlias?row.synonym.key:native;
   const rank=key===q||region+' '+key===q||key+' '+region===q?0:key.startsWith(q)?1:2;
   const display=useAlias?(row.display||row.synonym.name+(row.synonym.site?' · area map: ':' · ')+row.name):row.name;
   found.push({row:useAlias?{...row,display}:row,rank});
  }
  return found.sort((a,b)=>a.rank-b.rank||collator.compare(a.row.name,b.row.name)||collator.compare(a.row.region,b.row.region)||collator.compare(a.row.id||'',b.row.id||'')).slice(0,limit).map(x=>x.row);
 }
 function resolvePlace(names,target,release,region,groups=null){
  if(!target||typeof target.name!=='string')return null;
  if(target.id!==undefined){
   // A search hit is tied to one section in one particular release.
   if(target.release!==release||!validId(target.id)||!own(names,target.id)||names[target.id]!==target.name)return null;
   const r=reviewedViewBySection.get(region+'|'+target.id);
   return r?.interior&&(names[target.id]===r.section||names[target.id]===r.named)&&(!reviewedLabel(names,r)||!reviewedGroup(names,groups,r))?null:target.id;
  }
  const key=normalize(target.name);if(!key)return null;
  const interior=reviewedViewByName.get(region+'|'+key)||reviewedViewByDisplay.get(region+'|'+key);
  if(interior?.interior)return reviewedMapView(names,groups,region,key);
  const matches=Object.keys(names).filter(id=>validId(id)&&discoverableSection(region,names,id)&&typeof names[id]==='string'&&normalize(names[id])===key);
  if(matches.length)return matches.length===1?matches[0]:splitReferenceTarget(names,groups,region,key);
  const split=splitReferenceTarget(names,groups,region,key);if(split)return split;
  const fallback=destinations.find(d=>d.region===region&&d.key===key&&!d.site);
  if(fallback){
   const alternatives=Object.keys(names).filter(id=>validId(id)&&names[id]===fallback.section);
   return alternatives.length===1?alternatives[0]:null;
  }
  const reviewed=reviewedMapView(names,groups,region,key);
  if(reviewed!==undefined)return reviewed;
  // A region-area deep link can name a reviewed directory group rather than
  // a physical section (e.g. Viridian Forest · section 1_0). Accept only
  // a single exact, unambiguous group member; do not choose an unknown floor.
  if(!dict(groups))return null;
  const matchesGroup=Object.entries(groups).filter(([name])=>normalize(name)===key);
  if(matchesGroup.length!==1)return null;
  const [groupName,ids]=matchesGroup[0];
  if(!Array.isArray(ids)||ids.length!==1)return null;
  const id=String(ids[0]),group=validId(id)&&referenceGroup({names,groups},id);
  return group&&group.name===groupName&&group.ids.length===1&&discoverableSection(region,names,id)?id:null;
 }
 // Use the verified directory's group membership, never an inferred floor suffix.
 function referenceGroup(directory,id){
  if(!own(directory.names,id)||!dict(directory.groups))return null;
  let match=null;
  for(const [name,ids] of Object.entries(directory.groups)){
   if(!Array.isArray(ids)||!ids.some(i=>String(i)===id))continue;
   if(match||!name.trim()||name.length>100)return null;
   match={name,ids:[...new Set(ids.map(String).filter(k=>validId(k)&&own(directory.names,k)))]};
  }
  const label=directory.names[id];
  // A few exact original Johto labels omit the directory separator.
  // Accept only the exact known label and group, never arbitrary prefixes.
  const unseparated=match&&((id==='207'&&label==='Global Terminal 1F'&&match.name==='Global Terminal')||(id==='118'&&label==='Goldenrod Tunnel 1F'&&match.name==='Goldenrod Tunnel')||(id==='184'&&label==='Flower Shop'&&match.name==='Goldenrod City')||(id==='101'&&label==='Route 35 gatehouse'&&match.name==='Route 35'));
  return match&&(label===match.name||label.startsWith(match.name+' · ')||unseparated)?match:null;
 }
 // Some physical rooms are grouped under a neighboring city/route in the
 // original directory, but their reviewed cards belong to another canonical
 // area. Select only the exact reviewed marker identity in that exact room;
 // never redirect an entire city or use a fuzzy room or actor name.
 const scopedMarkerReferences=Object.freeze([["Sinnoh","379","Grand Lake","Grand Lake · section 379","Route 213",[["b0",8174,9,6]]],["Sinnoh","433","Solaceon Town","Solaceon Town","Solaceon Ruins",[["o20",7276,594,653]]],["Sinnoh","358","Route 209","Route 209 · Lost Tower 2F","Lost Tower",[["b0",8187,10,13],["o0",7091,8,7],["o1",3531,8,10]]],["Sinnoh","359","Route 209","Route 209 · Lost Tower 3F","Lost Tower",[["o0",7093,1,13],["o1",3529,7,6],["o2",3528,5,14]]],["Sinnoh","360","Route 209","Route 209 · Lost Tower 4F","Lost Tower",[["o0",7094,6,12],["b0",8188,2,11],["o1",3530,9,11],["o2",3533,4,9],["o3",5533,5,9],["o4",3532,13,13],["o5",5532,13,14]]],["Kanto","1_31","Underground Path","Underground Path · North–south tunnel","Underground Route 5-6",[["background1","unresolved",5,6],["background5","unresolved",3,15],["background3","unresolved",1,24],["background0","unresolved",5,30],["background6","unresolved",3,39],["background4","unresolved",6,53],["background2","unresolved",2,57]]],["Kanto","1_34","Underground Path","Underground Path · East–west tunnel","Underground Route 7-8",[["background4","unresolved",70,3],["background6","unresolved",62,5],["background5","unresolved",55,2],["background3","unresolved",45,3],["background2","unresolved",31,4],["background1","unresolved",17,5],["background0","unresolved",7,3]]],["Hoenn","0_50","Underwater 124","Underwater 124","Route 124",[["background0","unresolved",42,51],["background1","unresolved",14,40],["background2","unresolved",66,34],["background3","unresolved",64,54],["background4","unresolved",70,64],["background6","unresolved",45,36]]],["Hoenn","0_51","Underwater 125","Underwater 125","Route 126",[["background0","unresolved",30,17],["background2","unresolved",63,19],["background3","unresolved",10,36],["background4","unresolved",11,39],["background5","unresolved",12,35],["background6","unresolved",65,60],["background7","unresolved",9,77]]],["Hoenn","0_52","Underwater 126","Underwater 126","Route 127",[["background0","unresolved",12,42],["background1","unresolved",50,36],["background2","unresolved",34,72],["background3","unresolved",72,20]]],["Hoenn","0_53","Underwater 127","Underwater 127","Route 128",[["background0","unresolved",38,19],["background1","unresolved",69,18]]],["Sinnoh","143","Veilstone City","Veilstone City · Galactic warehouse","Galactic Warehouse",[["o1",7236,13,8],["o0",7111,7,4]]],["Sinnoh","310","Galactic HQ","Galactic HQ · B2F","Galactic Warehouse",[["o8",7244,62,3],["o2",7164,29,11],["o5",7237,20,5],["o3",3506,40,15],["o4",3507,71,10]]],["Johto","201","Goldenrod City","Goldenrod City · section 201","Goldenrod Tunnel",[["o35",7056,7,4],["o36",7057,1,15],["o4",3282,5,9],["o5",3013,7,15],["o28",0,29,29],["o0",3192,17,4],["o1",3227,3,4],["o2",3194,19,9],["o3",3198,24,15]]],["Johto","202","Goldenrod City","Goldenrod City · Tunnel warehouse","Goldenrod Tunnel",[["o6",7051,6,7],["o5",7050,28,23],["b0",8068,12,11],["b1",8069,27,13],["o3",2,20,13],["o0",3195,16,20],["o1",3196,24,11],["o2",3226,17,5],["o4",7049,21,15]]],["Johto","182","Goldenrod City","Bike Shop","Goldenrod City",[["o0",1,8,6]]],["Sinnoh","361","Route 209","Route 209 · Lost Tower 5F","Lost Tower",[["o0",1,7,9],["o1",2,8,9]]],["Sinnoh","492","Café","Café · section 492","Route 210",[["o2",3274,1,4],["o4",3365,5,3]]],["Sinnoh","24","Jubilife City","Condominiums 1F","Jubilife City",[["o3",4,8,6]]],["Sinnoh","389","Route 218","Route 218 gate","Jubilife City",[["o1",2,4,8]]],["Sinnoh","40","Canalave Library","Canalave Library · 3F","Canalave City",[["o2",0,8,10],["o3",0,7,10],["o4",0,2,3]]],["Johto","112","Radio Tower","Radio Tower · 1F","Goldenrod City",[["o2",3,13,12]]],["Johto","184","Goldenrod City","Flower Shop","Goldenrod City",[["o0",1,3,5],["o1",2,7,8]]],["Johto","101","Route 35","Route 35 gatehouse","Route 35",[["o0",1,1,8]]],["Sinnoh","71","Cycle Shop","Cycle Shop · section 71","Eterna City",[["o0",1,3,5]]],["Sinnoh","430","Flower Shop","Flower Shop · section 430","Floaroma Town",[["o1",2,4,7]]],["Sinnoh","375","Footstep House","Footstep House · Footstep House","Route 213",[["o0",2,5,6]]],["Sinnoh","378","Grand Lake","Grand Lake · section 378","Route 213",[["o0",1,2,3]]],["Hoenn","32_1","Route 119","Route 119 · Weather Institute 2F","Weather Institute",[["object4","unresolved",18,6],["object2","unresolved",4,6],["object0","unresolved",15,6],["object1","unresolved",10,8],["object7","unresolved",19,6]]],["Johto","118","Goldenrod Tunnel","Goldenrod Tunnel 1F","Goldenrod City",[["o2",0,9,4]]],["Kanto","1_75","Pokémon League","Pokémon League · Lorelei’s room","Indigo Plateau",[["object0","unresolved",6,5]]],["Kanto","1_76","Pokémon League","Pokémon League · Bruno’s room","Indigo Plateau",[["object0","unresolved",6,5]]],["Kanto","1_77","Pokémon League","Pokémon League · Agatha’s room","Indigo Plateau",[["object0","unresolved",6,5]]],["Kanto","1_78","Pokémon League","Pokémon League · Lance’s room","Indigo Plateau",[["object0","unresolved",6,8]]],["Kanto","1_79","Pokémon League","Pokémon League · Champion’s room","Indigo Plateau",[["object0","unresolved",6,8]]],["Sinnoh","316","Valor Cavern","Valor Cavern · section 316","Lake Valor",[["o1",4,14,19]]],["Kanto","10_14","Celadon City","Celadon City · Game Corner","Rocket Game Corner",[["object10","unresolved",11,2]]],["Sinnoh","72","T.G. Eterna Building","T.G. Eterna Building · 1F","Eterna City",[["o2",3409,16,8],["o3",3420,12,8]]],["Hoenn","14_9","Mossdeep City","Mossdeep City · Space Center 1F","Mossdeep Space Center",[["object5","unresolved",12,9],["object6","unresolved",11,6],["object7","unresolved",10,2]]],["Hoenn","32_0","Route 119","Route 119 · Weather Institute 1F","Weather Institute",[["object0","unresolved",15,3],["object1","unresolved",10,5]]]]);
 const scopedMarkerByRoom=new Map(scopedMarkerReferences.map(r=>[JSON.stringify(r.slice(0,4)),r]));
 function johtoFinaleReferenceScope(region,section,group,label,m,directory,match=root.V5MapNpcCard?.johtoFinaleMapReference){
  const r=match?.(region,section,m);
  if(!r||directory?.names?.[section]!==label||!group||!Array.isArray(group.ids)||group.ids.filter(id=>String(id)===String(section)).length!==1)return null;
  const original=referenceGroup(directory,section),labels=johtoFinaleDirectory(directory,r.area);
  return original?.name===group.name&&labels&&own(labels,String(section))?r.area:null;
 }
 function markerReferenceArea(region,section,group,label,m,directory=null,match=root.V5MapNpcCard?.johtoFinaleMapReference){
  const fallback=group?.name||label;
  if(m?.referenceJohtoFinale===true)return johtoFinaleReferenceScope(region,section,group,label,m,directory,match)||fallback;
  if(m?.referenceCandidate!==true||typeof m.referenceArea!=='string')return fallback;
  // A few rooms have a standalone display name despite exact directory
  // membership. Card scope may use that reviewed original membership, but
  // route navigation still uses the stricter referenceGroup validation.
  if(!group&&directory?.names?.[section]===label&&dict(directory.groups)){
   const candidates=Object.entries(directory.groups).filter(([name,ids])=>Array.isArray(ids)&&ids.some(i=>String(i)===String(section)));
   if(candidates.length===1)group={name:candidates[0][0],ids:candidates[0][1].map(String)};
  }
  if(!group)return fallback;
  const row=scopedMarkerByRoom.get(JSON.stringify([region,String(section),group.name,label]));
  if(!row||row[4]!==m.referenceArea||!Array.isArray(group.ids)||!group.ids.includes(String(section)))return fallback;
  return row[5].filter(([key,script,x,z])=>key===m.key&&script===m.script&&x===m.x&&z===m.z).length===1?row[4]:fallback;
 }
 // Do not guess the active map state. The Guide may show one reviewed
 // reference view and let the player switch between exact known alternatives.
 function guideVariantSections(directory,goal,areaResolver=root.V5MapNpcCard?.regionalAreaName||((region,name)=>name)){
  if(!goal?.variantRef||goal.section!==null||!Array.isArray(goal.variantMembers)||goal.variantMembers.length<2||goal.variantMembers.length>3)return null;
  const ids=goal.variantMembers.map(m=>m.section);
  if(new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!validId(id)||!own(directory.names,id)))return null;
  for(const id of ids){const g=referenceGroup(directory,id);if(!g||areaResolver(goal.region,g.name)!==goal.area)return null;}
  return ids;
 }
 // Public original Johto finale header identities. Labels are display-only.
 // Verify every expected section in the same native group, because older
 // releases can use a generic name for several distinct rooms.
 function johtoFinaleDirectory(directory,area){
  if(directory?.unit!==32||!['Indigo Plateau','Victory Road'].includes(area))return null;
  const league=area==='Indigo Plateau',required=league?[['301','Will'],['302','Koga'],['303','Bruno'],['304','Karen'],['305','Lance']]:[['124','1F'],['178','2F'],['179','3F']];
  const group=referenceGroup(directory,required[0][0]);
  if(!group||!(league?['Indigo Plateau','Pokémon League'].includes(group.name):group.name==='Victory Road'))return null;
  const labels={};
  function add(id,suffix){
   const g=referenceGroup(directory,id);
   if(g?.name!==group.name||directory.groups[group.name].filter(x=>String(x)===id).length!==1||
      ![group.name,group.name+' · section '+id,...suffix.map(n=>group.name+' · '+n)].includes(directory.names[id]))return false;
   labels[id]=area+' · '+suffix[0];return true;
  }
  for(const [id,room] of required)if(!add(id,league?[room+'’s room',room+"'s room",room+' room']:[room]))return null;
  // The lobby and Hall of Fame may be cataloged separately. They are not
  // prerequisites to resolving the five opponent rooms.
  if(league){add('300',['Entrance','Lobby']);add('306',['Hall of Fame']);}
  return labels;
 }
 // A moving scene may open only its exact original directory room.
 // Do not treat it as an NPC position or invoke any walking planner.
 function guideRoomSection(directory,goal,matcher=root.V5MapNpcCard?.guideRoomMatch){
  const r=matcher?.(goal);
  if(r?.johtoFinaleRoom===true){
   const labels=johtoFinaleDirectory(directory,r.area);
   return labels&&own(labels,r.section)&&labels[r.section]===r.label?r.section:null;
  }
  if(!r||directory?.names?.[r.section]!==r.label)return null;
  const labelSections=Object.keys(directory.names).filter(id=>directory.names[id]===r.label).sort();
  // A few exact paired references are on one of two original map sections
  // with identical display names. Require the complete reviewed section set;
  // keep the unique-label rule for every other scene.
  if(r.pairLabelSections!==undefined?labelSections.join('|')!==r.pairLabelSections:labelSections.length!==1)return null;
  const g=referenceGroup(directory,r.section);
  return g?.name===r.group&&g.ids.includes(r.section)&&directory.groups[r.group].filter(id=>String(id)===r.section).length===1?r.section:null;
 }
 // Source-listed original FireRed drop landmarks, not live puzzle
 // solutions. The west Mansion aperture is three original 1F warps; the
 // eastern 2F drops must not be mistaken for it. Victory Road's hole is
 // the documented boulder event's downward warp, not a current boulder.
 // https://github.com/pret/pokefirered/blob/master/data/maps/PokemonMansion_3F/map.json
 // https://github.com/pret/pokefirered/blob/master/data/maps/PokemonMansion_1F/map.json
 // https://github.com/pret/pokefirered/blob/master/data/maps/VictoryRoad_3F/map.json
 // https://github.com/pret/pokefirered/blob/master/data/maps/VictoryRoad_2F/map.json
 const kantoDropScenes=Object.freeze({
  'kanto:pokemon-mansion|mansion-west-drop':{
   section:'1_61',target:'1_59',targetLabel:'Pokémon Mansion · 1F',group:'Pokémon Mansion',
   warps:[['w3',18,18,7,19,22],['w4',19,18,8,20,22],['w6',20,18,8,20,22]],
   x:18,z:18,w:3,h:1,note:'Original western drop to 1F; statue state and exact access unverified'
  },
  'kanto:victory-road|victory-road-boulder-drop':{
   section:'1_41',target:'1_40',targetLabel:'Victory Road · 2F',group:'Victory Road',
   warps:[['w4',34,18,8,34,19]],boulder:{key:'object7',graphics:97,x:33,z:18},
   x:34,z:18,w:1,h:1,note:'Original boulder drop to 2F; switch state and current boulder position unverified'
  }
 });
 function guideKantoDropCue(directory,region,id,section,goal,matcher=root.V5MapNpcCard?.guideRoomMatch){
  const room=matcher?.(goal),spec=room&&kantoDropScenes[room.routeId+'|'+room.id];
  if(region!=='Kanto'||directory?.unit!==1||!spec||!room.roomOnly||guideRoomSection(directory,goal,matcher)!==id||id!==spec.section||directory.names[spec.target]!==spec.targetLabel||referenceGroup(directory,spec.target)?.name!==spec.group||section?.complete_terrain!==true||!Array.isArray(section.markers))return null;
  for(const [key,x,z,targetWarp,ax,az] of spec.warps){
   const rows=section.markers.filter(m=>m?.key===key),m=rows[0];
   if(rows.length!==1||m.type!=='warp'||m.status!=='linked'||m.x!==x||m.z!==z||String(m.target)!==spec.target||m.target_warp!==targetWarp||!Array.isArray(m.arrival)||m.arrival.length!==2||m.arrival[0]!==ax||m.arrival[1]!==az||m.referenceMapOnly===true||m.footprint!==undefined&&(!Array.isArray(m.footprint)||m.footprint.length!==2||m.footprint.some(n=>n!==1))||section.markers.filter(n=>n.type==='warp'&&n.x===x&&n.z===z).length!==1||!warpHitBox(m,section,directory.names,1))return null;
  }
  if(spec.boulder){
   const rows=section.markers.filter(m=>m?.key===spec.boulder.key),m=rows[0],b=spec.boulder;
   if(rows.length!==1||m.type!=='object'||m.graphics!==b.graphics||m.x!==b.x||m.z!==b.z)return null;
  }
  return {x:spec.x,z:spec.z,width:spec.w,height:spec.h,note:spec.note};
 }
 // Mansion 3F: only the actual prior marked northern stair starts the
 // reference approach. A static original grid cannot prove statue state.
 function mansionDropApproach(section,entry,directory,goal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const cue=guideKantoDropCue(directory,'Kanto','1_61',section,goal,roomMatcher);
  if(!cue||entry?.key!=='w0'||entry.x!==8||entry.z!==3||String(entry.target)!=='1_60'||JSON.stringify(entry.arrival)!=='[9,3]'||!unconditionalGuideDoor(entry)||!warpHitBox(entry,section,directory.names,1))return null;
  const holes=['w3','w4','w6'].map(k=>section.markers.find(m=>m.key===k));
  const paths=holes.map(h=>({hole:h.key,points:referenceWalkBetween(section,1,entry,h,true,false)})).filter(p=>p.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.hole.localeCompare(b.hole));return paths[0]||null;
 }
 async function verifyMansionDropApproach({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.roomRelease!==release||targets.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.leagueEntry||g?.region!=='Kanto'||g.area!=='Pokémon Mansion'||g.routeId!=='kanto:pokemon-mansion'||g.id!=='mansion-west-drop'||guideRoomSection(directory,g,roomMatcher)!=='1_61'||p?.kind!=='exits'||p.id!=='mansion-north-stairs'||p.region!=='Kanto'||p.routeId!==g.routeId||p.area!==g.area||p.section!=='1_60'||p.target!=='1_61'||p.mansionPassage!==true||p.referenceMapOnly!==false||p.goal?.key!=='w0'||p.goal.x!==9||p.goal.z!==3||p.reciprocal?.key!=='w0'||p.reciprocal.x!==8||p.reciprocal.z!==3||directory.names['1_60']!=='Pokémon Mansion · 2F'||referenceGroup(directory,'1_60')?.name!=='Pokémon Mansion'||signal?.aborted||!matcher)return null;
  try{const [upper,third]=await Promise.all(['1_60','1_61'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const pair=coastalGatePair(upper,third,directory,'1_60','1_61',['w0',9,3],['w0',8,3],matcher);if(!pair||!guideKantoDropCue(directory,'Kanto','1_61',third,g,roomMatcher))return null;
   return {release,section:'1_61',entry:portalIdentity(pair[1])};
  }catch{return null}
 }
 // A real drop may land on either source-listed tile, so show alternate
 // walking references only when the player explicitly previews one.
 function mansionBasementLandingWalk(section,landings,stair,selected){
  const expected=[['w7',19,22,3,[18,18]],['w8',20,22,4,[19,18]]];
  if(!Array.isArray(landings)||landings.length!==2||!expected.every(([key,x,z,tw,arr])=>landings.filter(m=>m.key===key&&m.type==='warp'&&m.status==='linked'&&m.x===x&&m.z===z&&String(m.target)==='1_61'&&m.target_warp===tw&&JSON.stringify(m.arrival)===JSON.stringify(arr)).length===1)||stair?.key!=='w4'||stair.type!=='warp'||stair.status!=='linked'||stair.x!==25||stair.z!==27||String(stair.target)!=='1_62'||JSON.stringify(stair.arrival)!=='[34,29]'||!unconditionalGuideDoor(stair))return null;
  const from=landings.find(m=>m.key===selected);return from?referenceWalkBetween(section,1,from,stair,true,false):null;
 }
 // The Secret Key is an independently reviewed item; the prior manual
 // stair mark only selects the original basement entrance. It does not
 // clear the statue-controlled passage or collect the item.
 function mansionSecretKeyWalk(section,entry,item){
  if(entry?.key!=='w0'||entry.x!==34||entry.z!==29||String(entry.target)!=='1_59'||JSON.stringify(entry.arrival)!=='[25,27]'||!unconditionalGuideDoor(entry)||item?.key!=='object5'||item.type!=='object'||item.graphics!==92||item.x!==5||item.z!==7||item.itemRefId!=='secret-key-14'||item.nativeItemName!=='Secret Key'||!pickupApproachMarker(item)||item.referenceMapOnly===true)return null;
  return referenceWalkBetween(section,1,entry,item,true,true);
 }
 // Source-listed basement statue signs are interacted with from their
 // south tile while facing north. A static reference never flips a switch.
 function mansionBasementStatues(section){
  if(section?.complete_terrain!==true||!Array.isArray(section.markers))return null;
  const specs=[['background1',24,29],['background2',27,5]],statues=specs.map(([key,x,z])=>{const hits=section.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&m.type==='background'&&m.x===x&&m.z===z&&coveredOriginalTile(section,x,z)&&billBorderClear(section,x,z+1)?{marker:m,front:{key:'mansion-statue-front-'+key,x,z:z+1}}:null;});return statues.every(Boolean)?statues:null;
 }
 function mansionKeyPuzzleLeg(section,entry,item,phase){
  const statues=mansionBasementStatues(section);if(!statues||!Number.isInteger(phase)||phase<0||phase>2||entry?.key!=='w0'||entry.x!==34||entry.z!==29||String(entry.target)!=='1_59'||JSON.stringify(entry.arrival)!=='[25,27]'||!unconditionalGuideDoor(entry)||item?.key!=='object5'||item.graphics!==92||item.x!==5||item.z!==7||item.itemRefId!=='secret-key-14'||item.nativeItemName!=='Secret Key'||!pickupApproachMarker(item)||item.referenceMapOnly===true)return null;
  const from=phase===0?entry:statues[phase-1].front,to=phase===2?item:statues[phase].front,points=referenceWalkBetween(section,1,from,to,phase===0,phase===2,phase!==2,phase!==0);return {from,to,marker:phase===2?item:statues[phase].marker,points};
 }
 async function verifyMansionSecretKeyArrival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.leagueEntry||g?.kind!=='items'||g.id!=='secret-key-14'||g.area!=='Pokémon Mansion'||g.region!=='Kanto'||g.section!=='1_62'||g.key!=='object5'||g.expected!=='item'||p?.kind!=='exits'||p.region!=='Kanto'||p.area!==g.area||p.routeId!=='kanto:pokemon-mansion'||p.id!=='mansion-basement-stairs'||p.section!=='1_59'||p.target!=='1_62'||p.mansionPassage!==true||p.goal?.key!=='w4'||p.goal.x!==25||p.goal.z!==27||p.reciprocal?.key!=='w0'||p.reciprocal.x!==34||p.reciprocal.z!==29||directory.names['1_59']!=='Pokémon Mansion · 1F'||directory.names['1_62']!=='Pokémon Mansion · B1F'||referenceGroup(directory,'1_59')?.name!=='Pokémon Mansion'||referenceGroup(directory,'1_62')?.name!=='Pokémon Mansion'||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [above,basement]=await Promise.all(['1_59','1_62'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const pair=coastalGatePair(above,basement,directory,'1_59','1_62',['w4',25,27],['w0',34,29],warpMatcher),item=matcher(g,'1_62',basement?.markers);
   if(!pair||!item||item.key!=='object5'||item.graphics!==92||item.x!==5||item.z!==7||item.itemRefId!=='secret-key-14'||item.nativeItemName!=='Secret Key'||!pickupApproachMarker(item)||item.referenceMapOnly===true)return null;return {release,section:'1_62',entry:portalIdentity(pair[1])};
  }catch{return null}
 }
 // After the Secret Key, reverse the historical statue sequence. Preview
 // each leg independently; neither a switch nor an exit is activated.
 function mansionReturnPuzzleLeg(section,entry,item,phase){
  const statues=mansionBasementStatues(section);if(!statues||![0,1,2].includes(phase)||entry?.key!=='w0'||entry.x!==34||entry.z!==29||String(entry.target)!=='1_59'||JSON.stringify(entry.arrival)!=='[25,27]'||!unconditionalGuideDoor(entry)||item?.key!=='object5'||item.graphics!==92||item.x!==5||item.z!==7||item.itemRefId!=='secret-key-14'||item.nativeItemName!=='Secret Key'||!pickupApproachMarker(item)||item.referenceMapOnly===true)return null;
  const from=phase===0?item:statues[2-phase].front,to=phase===2?entry:statues[1-phase].front,points=referenceWalkBetween(section,1,from,to,phase===2,phase===0,phase!==2,phase!==0);return {from,to,marker:phase===2?entry:statues[1-phase].marker,points};
 }
 function mansionSoutheastExit(section,town,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){
  const front=kantoCinnabarMansionDoor(town,section,directory,matcher);if(!front||section?.complete_terrain!==true)return null;
  const hits=section.markers.filter(m=>m.key==='w5'),m=hits[0];return hits.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===34&&m.z===33&&String(m.target)==='3_8'&&String(m.target_warp)==='0'&&JSON.stringify(m.arrival)==='[8,3]'&&oneTileDoor(m)&&!m.referenceMapOnly&&coveredOriginalTile(section,34,33)&&warpHitBox(m,section,directory.names,1)?m:null;
 }
 async function planKantoMansionReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoMansionReturn!==true||targets.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.leagueEntry||g?.region!=='Kanto'||g.area!=='Pokémon Mansion'||g.routeId!=='kanto:pokemon-mansion'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:cinnabar-island'||g.section!=='1_62'||p?.kind!=='items'||p.id!=='secret-key-14'||p.area!==g.area||p.region!==g.region||p.section!=='1_62'||p.key!=='object5'||p.expected!=='item'||directory.names['1_59']!=='Pokémon Mansion · 1F'||directory.names['1_62']!=='Pokémon Mansion · B1F'||referenceGroup(directory,'1_59')?.name!=='Pokémon Mansion'||referenceGroup(directory,'1_62')?.name!=='Pokémon Mansion'||referenceGroup(directory,'3_8')?.name!=='Cinnabar Island'||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [above,basement,town]=await Promise.all(['1_59','1_62','3_8'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;
   const pair=coastalGatePair(above,basement,directory,'1_59','1_62',['w4',25,27],['w0',34,29],warpMatcher),item=matcher(p,'1_62',basement?.markers);if(!pair||!item||item.key!=='object5'||item.graphics!==92||item.x!==5||item.z!==7||item.itemRefId!=='secret-key-14'||item.nativeItemName!=='Secret Key'||!pickupApproachMarker(item)||item.referenceMapOnly===true)return null;
   const exit=mansionSoutheastExit(above,town,directory,warpMatcher);return {release,from:'1_62',to:exit?'1_59':'1_62',rooms:[{section:'1_62',walkSupported:false},...(exit?[{section:'1_59',walkSupported:false}]:[])],partial:true,kantoMansionReturn:true,stair:portalIdentity(pair[1]),landing:portalIdentity(pair[0]),...(exit?{exit:{key:exit.key,x:exit.x,z:exit.z,target:exit.target,target_warp:exit.target_warp,arrival:exit.arrival}}:{})};
  }catch{return null}
 }
 // A recorded drop means the next view is its destination, not the
 // 3F starting room. Mansion has two possible original landing tiles;
 // display both as candidates rather than choosing a player position.
 async function verifyKantoDropArrival({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  const prior=targets?.prior,goal=targets?.goal,room=roomMatcher?.(prior),spec=room&&kantoDropScenes[room.routeId+'|'+room.id];
  if(region!=='BPRE'||directory?.unit!==1||!spec||targets?.hasPrior!==true||targets.arrival||targets.leagueEntry||!goal||goal.kind!=='exits'||goal.region!=='Kanto'||goal.routeId!==room.routeId||goal.area!==room.area||goal.section!==spec.target||goal.id!==(room.id==='mansion-west-drop'?'mansion-basement-stairs':'victory-road-return-ladder'))return null;
  const fallback={release,section:spec.target,points:[],note:'Recorded drop; exact original landing unavailable. No walking line inferred.'};
  try{
   const [p,q]=await Promise.all([client.section(region,spec.section,release,signal),client.section(region,spec.target,release,signal)]),a=p.section,b=q.section;
   if(signal?.aborted||!guideKantoDropCue(directory,'Kanto',spec.section,a,prior,roomMatcher)||b?.complete_terrain!==true||!Array.isArray(b.markers))return fallback;
   // The reverse-direction marker is only original landing evidence, not
   // proof the player can climb back through a dropped floor.
   const landings=room.id==='mansion-west-drop'?[['w7',19,22,3,18,18],['w8',20,22,4,19,18]]:[['w8',34,19,4,34,18]];
   const points=[];
   for(const [key,x,z,targetWarp,ax,az] of landings){
    const rows=b.markers.filter(m=>m?.key===key),m=rows[0];
    if(rows.length!==1||m.type!=='warp'||m.status!=='linked'||m.x!==x||m.z!==z||String(m.target)!==spec.section||m.target_warp!==targetWarp||!Array.isArray(m.arrival)||m.arrival.length!==2||m.arrival[0]!==ax||m.arrival[1]!==az||m.referenceMapOnly===true||m.footprint!==undefined&&(!Array.isArray(m.footprint)||m.footprint.length!==2||m.footprint.some(n=>n!==1))||b.markers.filter(n=>n.type==='warp'&&n.x===x&&n.z===z).length!==1||!warpHitBox(m,b,directory.names,1))return fallback;
    points.push({key,x,z,target:m.target,target_warp:m.target_warp,arrival:m.arrival});
   }
   return {release,section:spec.target,points,note:points.length>1?'Original west-drop landing candidates; exact player tile unverified':'Original drop landing reference; current player position unverified'};
  }catch{return fallback}
 }
 // Some moving actors aren't in the currently reviewed room. Reuse only
 // the exact existing release-bound sprite identity from a known scene.
 // This is an appearance strip, never a map marker or a walking target.
 const regionalMovingStoryScenes=Object.freeze({
  'sinnoh:eterna-city|eterna-jupiter-entrance-reference':{
   section:'220',group:'Spear Pillar',label:'Spear Pillar · section 220',key:'o4',script:7,graphics:123,x:29,z:32,name:'Commander Jupiter',source:'https://pokemmo.shoutwiki.com/wiki/Spear_Pillar',note:'Look for Commander Jupiter upstairs'
  },
  'sinnoh:distortion-world|distortion-cyrus':{
   section:'308',group:'Galactic HQ',referenceArea:'Team Galactic HQ',label:'Galactic HQ · 4F',key:'o0',script:1,graphics:120,x:8,z:8,name:'Cyrus',source:'https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/',note:'Look for Cyrus on the lower platform after the boulder puzzle'
  }
 });
 async function regionalMovingStoryAppearance({client,region,release,directory,id,targets,signal,matcher=root.V5MapNpcCard?.guideRoomMatch}){
  const goal=targets?.goal,room=matcher?.(goal);
  if(region!=='CPUE'||directory?.unit!==32||targets?.lookupOnly||targets?.roomRelease!==release||!validRelease(release)||!room?.roomOnly||guideRoomSection(directory,goal,matcher)!==id||signal?.aborted)return null;
  const spec=regionalMovingStoryScenes[room.routeId+'|'+room.id],members=spec&&directory.groups?.[spec.group];
  if(!spec||!Array.isArray(members)||directory.names[spec.section]!==spec.label||members.filter(x=>String(x)===spec.section).length!==1||referenceGroup(directory,spec.section)?.name!==spec.group)return null;
  try{
   const p=await client.section(region,spec.section,release,signal),s=p?.section;
   if(signal?.aborted||p?.region!==region||p.sectionId!==spec.section||s?.complete_terrain!==true||!Array.isArray(s.markers)||!Array.isArray(s.cells))return null;
   const hits=s.markers.filter(m=>m?.key===spec.key),m=hits[0];
   if(hits.length!==1||m.type!=='object'||m.role!=='Native object — role unverified'||m.script!==spec.script||m.graphics!==spec.graphics||m.x!==spec.x||m.z!==spec.z||m.referenceCandidate!==true||m.referenceTrainer!==true||m.referenceKind!=='interaction'||m.referenceArea!==(spec.referenceArea||spec.group)||m.referenceLabel!==spec.name||m.referenceSource!==spec.source||!s.cells.some(c=>m.x>=c.x*32&&m.x<(c.x+(c.w||1))*32&&m.z>=c.z*32&&m.z<(c.z+(c.h||1))*32))return null;
   const appearance=p.facingSprites?.[region]?.[m.graphics]?.[m.nativeInitialFacing]||p.sprites?.[region]?.[m.graphics];
   if(!imageUrl(appearance?.src)||![appearance.w,appearance.h].every(n=>Number.isFinite(n)&&n>0&&n<=128))return null;
   return {src:appearance.src,name:spec.name,note:spec.note+' · exact position unverified'};
  }catch{return null}
 }

 function sharedSinnohSceneScope(directory,region,section,markers,match=root.V5MapNpcCard?.sharedSinnohScene,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  if(directory?.unit!==32)return null;
  const hit=match?.(region,section,markers);
  return hit&&guideRoomSection(directory,hit.room,roomMatcher)===String(section)?hit:null;
 }
 function individualStorySceneScope(directory,region,section,markers,goal=null,match=root.V5MapNpcCard?.individualStoryScene,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const expectedUnit=['Kanto','Hoenn'].includes(region)?1:32;
  if(directory?.unit!==expectedUnit)return null;
  const hit=match?.(region,section,markers,goal);
  return hit&&guideRoomSection(directory,hit.room,roomMatcher)===String(section)?hit:null;
 }
 function pairedTrainerSceneScope(directory,region,section,markers,goal,ref,match=root.V5MapNpcCard?.pairedTrainerScene,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  if(directory?.unit!==(['Kanto','Hoenn'].includes(region)?1:32))return null;
  const hit=match?.(region,section,markers,goal,ref);
  return hit&&guideRoomSection(directory,hit.room,roomMatcher)===String(section)?hit:null;
 }
 function trainerVisitSceneScope(directory,region,section,markers,goal,ref,match=root.V5MapNpcCard?.trainerVisitScene,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  if(directory?.unit!==1)return null;
  const hit=match?.(region,section,markers,goal,ref);
  return hit&&guideRoomSection(directory,hit.room,roomMatcher)===String(section)?hit:null;
 }
 function reviewedRoomBattleScope(directory,region,section,goal,raw,ref,match=root.V5MapNpcCard?.reviewedRoomBattleContext,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  if(directory?.unit!==(['Kanto','Hoenn'].includes(region)?1:32)||goal?.region!==region)return null;
  const hit=match?.(goal,raw,ref);
  return hit&&guideRoomSection(directory,hit.room,roomMatcher)===String(section)?hit:null;
 }
 function nativeTrainerTitle(marker){
  const clean=x=>typeof x==='string'?x.trim().replace(/\s+/g,' '):'';
  const name=clean(marker.nativeTrainerName),kind=clean(marker.nativeTrainerClass).replace(/_/g,' ');
  if(!name)return '';
  return kind&&!name.toLowerCase().startsWith(kind.toLowerCase()+' ')?kind+' '+name:name;
 }
 function markerGroup(m){
  if(m.type==='warp')return 'Exits';
  if(m.referenceTrainer===true)return 'Trainers';
  if(m.referenceCandidate===true&&(m.referenceGift===true||m.referenceNpc===true||m.referenceTrade===true||m.referenceShop===true))return 'Other';
  if(m.nativeTrainerName||m.role==='Trainer encounter')return 'Trainers';
  if(m.nativeItemName||/item|apricorn|berry/i.test(m.role||''))return 'Items';
  return 'Other';
 }
 // Only mark a native arrival if this release contains a unique linked return
 // marker on that exact tile. A seam or adjacent tile is not a verified exit.
 function arrivalPoint(entry,id,section,unit){
  const m=entry?.marker,a=m?.arrival;
  if(m?.type!=='warp'||m.status!=='linked'||String(m.target)!==id||!Array.isArray(a)||a.length!==2||!a.every(Number.isSafeInteger))return null;
  const [x,y]=a,[left,top,right,bottom]=section.bounds;
  if(x<left*unit||y<top*unit||x>=right*unit||y>=bottom*unit)return null;
  if(!section.cells.some(c=>x>=c.x*unit&&y>=c.z*unit&&x<(c.x+(c.w||1))*unit&&y<(c.z+(c.h||1))*unit))return null;
  const matches=(section.markers||[]).filter(t=>t.type==='warp'&&t.x===x&&t.z===y);
  if(matches.length!==1||matches[0].status!=='linked'||String(matches[0].target)!==entry.from)return null;
  return {x:x-left*unit+.5,y:y-top*unit+.5};
 }
 // A neighboring zone or unresolved transition is not a clickable exit.
 // Explicit linked native footprints must occupy real terrain throughout.
 // Never stretch, truncate, or choose between overlapping destinations.
 function warpHitBox(marker,section,names,unit){
  if(marker?.type!=='warp'||marker.status!=='linked'||!validId(String(marker.target))||!own(names,String(marker.target))||!Number.isSafeInteger(marker.x)||!Number.isSafeInteger(marker.z)||![1,32].includes(unit))return null;
  const bounds=section?.bounds;if(!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite)||!Array.isArray(section.cells))return null;
  const [left,top,right,bottom]=bounds;
  const validFootprint=f=>Array.isArray(f)&&f.length===2&&f.every(n=>Number.isSafeInteger(n)&&n>0&&n<=32);
  if(marker.footprint!==undefined&&!validFootprint(marker.footprint))return null;
  const [width,height]=marker.footprint||[1,1],x=marker.x-left*unit,y=marker.z-top*unit;
  if(x<0||y<0||x+width>(right-left)*unit||y+height>(bottom-top)*unit)return null;
  const occupied=(tx,tz)=>section.cells.some(c=>tx>=c.x*unit&&tz>=c.z*unit&&tx<(c.x+(c.w||1))*unit&&tz<(c.z+(c.h||1))*unit);
  for(let dz=0;dz<height;dz++)for(let dx=0;dx<width;dx++)if(!occupied(marker.x+dx,marker.z+dz))return null;
  const conflicting=(Array.isArray(section.markers)?section.markers:[]).some(m=>{
   if(m===marker||m?.type!=='warp'||!Number.isSafeInteger(m.x)||!Number.isSafeInteger(m.z)||String(m.target)===String(marker.target))return false;
   const [w,h]=validFootprint(m.footprint)?m.footprint:[1,1];
   return m.x<marker.x+width&&m.x+w>marker.x&&m.z<marker.z+height&&m.z+h>marker.z;
  });
  return conflicting?null:{x,y,width,height};
 }
 // The written Johto story specifically leaves Tohjo Falls at the eastern
 // cave mouth onto Route 27. Require exactly two distinct reciprocal mouths
 // on the same original cave and outdoor sections, with both tile axes
 // agreeing which is east. No Surf/Waterfall access or walk is inferred.
 async function resolveGuideDirectionalExit({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  const goal=targets?.goal;
  if(goal?.directionalExit!=='east-route27')return targets;
  if(!matcher||region!=='IPKE'||directory.unit!==32||goal.kind!=='exits'||goal.section!==null||goal.id!=='johto-tohjo-east-exit'||goal.routeId!=='johto:tohjo-falls'||goal.area!=='Tohjo Falls'||goal.region!=='Johto'||goal.referenceMapOnly!==true)return null;
  const groups=directory.groups,ids=groups?.['Tohjo Falls'];
  // Cap reads and fail closed if the native grouping is not exact.
  if(!Array.isArray(ids)||!ids.length||ids.length>4||new Set(ids.map(String)).size!==ids.length)return null;
  const caveIds=ids.map(String);
  if(caveIds.some(id=>referenceGroup(directory,id)?.name!=='Tohjo Falls'))return null;
  try{
   const sections=await Promise.all(caveIds.map(async id=>[id,(await client.section(region,id,release,signal)).section]));
   if(signal?.aborted||sections.some(([,s])=>s?.complete_terrain!==true||!Array.isArray(s.markers)))return null;
   const mouths=sections.flatMap(([id,s])=>s.markers.filter(m=>m?.type==='warp'&&referenceGroup(directory,String(m.target))?.name==='Route 27').map(m=>({id,s,m})));
   if(mouths.length!==2||mouths[0].id!==mouths[1].id||String(mouths[0].m.target)!==String(mouths[1].m.target))return null;
   const [west,east]=mouths.sort((a,b)=>a.m.x-b.m.x),outsideId=String(east.m.target),insideId=east.id;
   if(!(east.m.x>west.m.x)||!Array.isArray(west.m.arrival)||!Array.isArray(east.m.arrival)||!west.m.arrival.every(Number.isSafeInteger)||!east.m.arrival.every(Number.isSafeInteger)||west.m.arrival.length!==2||east.m.arrival.length!==2||!(east.m.arrival[0]>west.m.arrival[0]))return null;
   const outside=(await client.section(region,outsideId,release,signal)).section;
   if(signal?.aborted||outside?.complete_terrain!==true||!Array.isArray(outside.markers)||outside.markers.filter(m=>m?.type==='warp'&&referenceGroup(directory,String(m.target))?.name==='Tohjo Falls').length!==2)return null;
   const spec=m=>({key:m.key,type:'warp',status:'linked',x:m.x,z:m.z,target:m.target,arrival:m.arrival,strictReciprocal:true,...(m.target_warp===undefined?{}:{target_warp:m.target_warp})});
   const back=[];
   for(const {s,m} of [west,east]){
    if(typeof m.key!=='string'||!unconditionalGuideDoor(m)||matcher(spec(m),s.markers)!==m||!warpHitBox(m,s,directory.names,32))return null;
    const pairs=outside.markers.filter(b=>b?.type==='warp'&&b.x===m.arrival[0]&&b.z===m.arrival[1]);
    const b=pairs[0];
    if(pairs.length!==1||typeof b.key!=='string'||String(b.target)!==insideId||!Array.isArray(b.arrival)||b.arrival.length!==2||b.arrival[0]!==m.x||b.arrival[1]!==m.z||!unconditionalGuideDoor(b)||matcher(spec(b),outside.markers)!==b||!warpHitBox(b,outside,directory.names,32))return null;
    back.push(b);
   }
   if(back[0]===back[1])return null;
   return {...targets,prior:null,goal:{...goal,section:insideId,target:outsideId,exitName:'Route 27',goal:spec(east.m),reciprocal:spec(back[1])},exitRelease:release};
  }catch{return null}
 }
 // Verify the inverse door in the same pinned private release before
 // pointing at an original crossing endpoint. Any drift fails closed, and
 // loss of the optional entrance verification never suppresses a valid exit.
 async function verifyGuideExitTargets({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker,objectiveMatcher=root.V5MapNpcCard?.guideObjectiveMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  const goal=targets?.goal;if(goal?.kind!=='exits')return targets;
  const match=matcher,unit=directory.unit===1?1:32;
  if(!match||!own(directory.names,goal.section)||!own(directory.names,goal.target))return null;
  if(goal.directHandoff){
   const a=referenceGroup(directory,goal.section),b=referenceGroup(directory,goal.target);
   const name=root.V5MapNpcCard?.regionalAreaName||((region,name)=>name);
   if(!a||!b||a.name===b.name||a.ids.includes(goal.target)||b.ids.includes(goal.section))return null;
   if(goal.advisoryStoryDoor===true){if(a.name!==goal.sourceGroup||b.name!==goal.targetGroup)return null;}
   else if(name(goal.region,a.name)!==goal.area||name(goal.region,b.name)!==goal.exitName)return null;
  }
  const reviewedPassage=goal.bellTowerPassage===true?{region:'IPKE',unit:32,regionName:'Johto',routeId:'johto:bell-tower',group:'Bell Tower'}:goal.seafloorPassage===true?{region:'BPEE',unit:1,regionName:'Hoenn',routeId:'hoenn:seafloor-cavern',group:'Seafloor Cavern'}:goal.skyPillarPassage===true?{region:'BPEE',unit:1,regionName:'Hoenn',routeId:'hoenn:sky-pillar',group:'Sky Pillar'}:goal.aquaHideoutPassage===true?{region:'BPEE',unit:1,regionName:'Hoenn',routeId:'hoenn:aqua-hideout',group:'Aqua Hideout'}:goal.galacticHqPassage===true?{region:'CPUE',unit:32,regionName:'Sinnoh',routeId:goal.routeId==='sinnoh:galactic-warehouse'?'sinnoh:galactic-warehouse':'sinnoh:team-galactic-hq',area:goal.routeId==='sinnoh:galactic-warehouse'?'Galactic Warehouse':'Team Galactic HQ',group:'Galactic HQ'}:goal.silphPassage===true?{region:'BPRE',unit:1,regionName:'Kanto',routeId:'kanto:silph-co',group:'Silph Co.'}:goal.magmaHideoutPassage===true?{region:'BPEE',unit:1,regionName:'Hoenn',routeId:'hoenn:magma-hideout',group:'Magma Hideout'}:goal.mansionPassage===true?{region:'BPRE',unit:1,regionName:'Kanto',routeId:'kanto:pokemon-mansion',group:'Pokémon Mansion'}:goal.kantoVictoryPassage===true?{region:'BPRE',unit:1,regionName:'Kanto',routeId:'kanto:victory-road',group:'Victory Road',...(goal.id==='kanto-victory-road-cross'?{targetGroup:'Route 23'}:{})}:goal.johtoIcePassage===true?{region:'IPKE',unit:32,regionName:'Johto',routeId:'johto:ice-path',group:'Ice Path'}:goal.johtoRadioPassage===true?{region:'IPKE',unit:32,regionName:'Johto',routeId:'johto:goldenrod-radio-tower',area:'Goldenrod Radio Tower',group:'Radio Tower'}:goal.johtoTunnelPassage===true?{region:'IPKE',unit:32,regionName:'Johto',routeId:'johto:goldenrod-tunnel',area:'Goldenrod Tunnel',group:goal.id==='johto-tunnel-basement-stairs'?'Goldenrod Tunnel':'Goldenrod City',targetGroup:'Goldenrod City'}:goal.hoennVictoryPassage===true?{region:'BPEE',unit:1,regionName:'Hoenn',routeId:'hoenn:victory-road',group:'Victory Road'}:goal.sinnohVictoryPassage===true?{region:'CPUE',unit:32,regionName:'Sinnoh',routeId:'sinnoh:victory-road',group:'Victory Road'}:null;
  if(reviewedPassage&&(region!==reviewedPassage.region||directory.unit!==reviewedPassage.unit||goal.region!==reviewedPassage.regionName||goal.routeId!==reviewedPassage.routeId||goal.area!==(reviewedPassage.area||reviewedPassage.group)||referenceGroup(directory,goal.section)?.name!==reviewedPassage.group||referenceGroup(directory,goal.target)?.name!==(reviewedPassage.targetGroup||reviewedPassage.group)||directory.names[goal.section]!==goal.sourceName||directory.names[goal.target]!==goal.exitName))return null;
  const targetName=directory.names[goal.target];
  // Advisory door targets are exact cross-group references, including the
  // native Radio Tower label. Both source and destination must still agree.
  if(goal.advisoryStoryDoor===true){
   if(!goal.directHandoff||goal.referenceMapOnly!==true||directory.names[goal.section]!==goal.sourceName||targetName!==goal.targetLabel)return null;
  }else if(typeof targetName!=='string'||targetName!==goal.exitName&&!targetName.startsWith(goal.exitName+' · '))return null;
  async function inverse(expected,sectionId){
   if(!expected||!own(directory.names,sectionId))return false;
   try{
    const p=await client.section(region,sectionId,release,signal),s=p.section;
    if(goal.advisoryStoryDoor===true&&s?.complete_terrain!==true)return false;
    const marker=match(expected,s.markers);
    return !!marker&&!!warpHitBox(marker,s,directory.names,unit);
   }catch{return false}
  }
  if(!await inverse(goal.reciprocal,goal.target)||signal?.aborted)return null;
  if((reviewedPassage||goal.advisoryStoryDoor===true)&&(!await inverse(goal.goal,goal.section)||signal?.aborted))return null;
  const entryVerified=goal.entry&&goal.entryReciprocal?await inverse(goal.entryReciprocal,String(goal.entry.target)):false;
  if(signal?.aborted)return null;
  // An immediately preceding reviewed dungeon passage establishes an original
  // arrival doorway only after both exact indexed portal records match the
  // same release. No arrival is inferred for an absent, stale or unrelated
  // prior mark, and no route is drawn across unreviewed ramp jumps.
  let priorExitEntry=null;
  const prior=targets.prior,expected=goal.priorExit;
  if(reviewedPassage&&!goal.referenceMapOnly&&targets.hasPrior===true&&!targets.arrival&&!targets.leagueEntry&&goal.priorExitId&&expected&&prior?.kind==='exits'&&prior.id===goal.priorExitId&&prior.region===goal.region&&prior.area===goal.area&&prior.routeId===goal.routeId&&prior.section===expected.section&&prior.target===expected.target&&prior.target===goal.section&&prior.exitName===expected.exitName&&prior.sourceName===expected.sourceName&&directory.names[prior.section]===expected.sourceName&&directory.names[goal.section]===expected.exitName&&prior.key===expected.goal.key&&JSON.stringify(prior.goal)===JSON.stringify(expected.goal)&&JSON.stringify(prior.reciprocal)===JSON.stringify(expected.reciprocal)&&referenceGroup(directory,prior.section)?.name===reviewedPassage.group&&referenceGroup(directory,goal.section)?.name===reviewedPassage.group&&referenceGroup(directory,goal.target)?.name===(reviewedPassage.targetGroup||reviewedPassage.group)&&await inverse(expected.goal,expected.section)&&await inverse(expected.reciprocal,goal.section)&&!signal?.aborted){
   priorExitEntry={release,section:goal.section,entry:expected.reciprocal};
  }
  const priorDropArrival=await verifyKantoDropArrival({client,region,release,directory,targets,signal,roomMatcher});
  const verified={...targets,exitRelease:release,entryVerified,...(priorExitEntry?{priorExitEntry}:{}),...(priorDropArrival?{priorDropArrival}:{})};
  if(!priorExitEntry)delete verified.priorExitEntry;
  const corridor=priorDropArrival?null:await planReviewedExitCorridor({client,region,release,directory,targets:verified,signal,matcher:match,objectiveMatcher});
  return signal?.aborted?null:corridor?{...verified,portalJourney:corridor}:verified;
 }
 // The private pack has independent, unregistered native elevator artwork.
 // Use it only when the exact room has no normal terrain, and never align
 // navigation markers to a diagnostic image without a registered grid.
 function elevatorArtwork(payload,region,id){
  const s=payload?.section,a=payload?.johtoElevatorArt;
  if(region!=='IPKE'||!s?.elevatorReference||s.elevatorReference.routingEnabled!==false||!Array.isArray(s.cells)||!Array.isArray(a?.sections)||!a.sections.some(n=>String(n)===id)||!imageUrl(a.overhead))return null;
  if(s.cells.some(c=>imageUrl(payload.images?.[c.image])))return null;
  return a.overhead;
 }
 function cameraBox(width,height,vw,vh,camera){
  const zoom=Math.min(16,Math.max(1,camera.zoom)),scale=Math.min(vw/width,vh/height)*zoom;
  const w=vw/scale,h=vh/scale;
  const start=(c,span,total)=>span>=total?(total-span)/2:Math.max(0,Math.min(total-span,c-span/2));
  return {x:start(camera.cx,w,width),y:start(camera.cy,h,height),w,h,scale,zoom};
 }
 // Use native coordinates, not a forced browser layout for every image on every pan.
 function visibleTiles(tiles,box,exclude){
  const priorities=new Map(),cx=box.x+box.w/2,cy=box.y+box.h/2;
  for(const tile of tiles){
   const {x,y,width,height,id}=tile;
   if(!id||exclude(id)||x>=box.x+box.w||y>=box.y+box.h||x+width<=box.x||y+height<=box.y)continue;
   const d=Math.hypot(x+width/2-cx,y+height/2-cy);
   if(!priorities.has(id)||priorities.get(id)>d)priorities.set(id,d);
  }
  return Array.from(priorities).sort((a,b)=>a[1]-b[1]).map(entry=>entry[0]);
 }
 function tileCache(maxBytes=8*1048576){
  const map=new Map();let bytes=0;
  return {
   get(key){const v=map.get(key);if(v){map.delete(key);map.set(key,v)}return v},
   set(key,v){
    if(!imageUrl(v)||v.length>maxBytes)return;
    if(map.has(key)){bytes-=map.get(key).length;map.delete(key)}
    while(bytes+v.length>maxBytes||map.size>=512){const [k,old]=map.entries().next().value;map.delete(k);bytes-=old.length}
    map.set(key,v);bytes+=v.length;
   }
  };
 }
 // This queue belongs to one release, one region and one component. A camera
 // change replaces the backlog, never a running request for the same tile.
 function streamTiles({request,cache,paint,progress,stale,parallel=2}){
  const controller=new AbortController(),loaded=new Set(),inflight=new Set(),failed=new Set();
  let closed=false,active=0,queue=[],first=true;
  const needed=id=>!loaded.has(id)&&!inflight.has(id)&&!failed.has(id);
  function put(id,value){loaded.add(id);paint(id,value)}
  async function send(ids){
   active++;for(const id of ids)inflight.add(id);
   try{
    const images=await withDeadline(controller.signal,30000,signal=>request(ids,signal));
    if(closed)return;
    for(const id of ids){cache.set(id,images[id]);put(id,images[id])}
   }catch(e){
    if(closed)return;
    if(e.status===409){dispose();stale();return}
    for(const id of ids)failed.add(id);
    if(e.status===429){for(const id of queue)failed.add(id);queue=[]}
   }finally{
    active--;for(const id of ids)inflight.delete(id);
    if(!closed)pump();
   }
  }
  function pump(){
   while(!closed&&active<parallel&&queue.length){
    const batch=[];
    // The first six can return in one storage read wave.
    const count=first?6:12;
    while(queue.length&&batch.length<count){const id=queue.shift();if(needed(id))batch.push(id)}
    if(batch.length){first=false;void send(batch)}
   }
   if(!closed)progress({loaded:loaded.size,pending:inflight.size+queue.length,failed:failed.size});
  }
  function update(tiles,box,retry=false){
   if(closed)return;if(retry)failed.clear();
   queue=visibleTiles(tiles,box,id=>!needed(id)).filter(id=>{
    const image=cache.get(id);if(!image)return true;put(id,image);return false;
   });
   pump();
  }
  function dispose(){closed=true;queue=[];controller.abort()}
  return {update,dispose};
 }
 // Pick a real occupied cell for each label, even when the same area has gaps.
 function anchorsFor(cells){
  const groups=new Map();
  for(const c of cells){
   if(!groups.has(c.section))groups.set(c.section,[]);
   groups.get(c.section).push(c);
  }
  const centers=[];
  for(const [section,group] of groups){
   const places=group.map(c=>({x:c.x+c.width/2,y:c.y+c.height/2}));
   const x=places.reduce((s,c)=>s+c.x,0)/places.length,y=places.reduce((s,c)=>s+c.y,0)/places.length;
   const distance=p=>(p.x-x)**2+(p.y-y)**2;
   centers.push({section,...places.reduce((a,b)=>distance(a)<=distance(b)?a:b)});
  }
  return centers;
 }
 // Keep a small in-memory LRU of verified, release-pinned area responses.
 // The client belongs to one map visit; nothing is written to browser storage.
 function sectionCache(maxBytes=8*1048576,maxEntries=6){
  const entries=new Map();let bytes=0;
  return {
   get(key){const entry=entries.get(key);if(!entry)return;entries.delete(key);entries.set(key,entry);return entry.payload},
   set(key,payload){
    const size=JSON.stringify(payload).length*2;
    if(size>maxBytes||maxEntries<1)return;
    if(entries.has(key)){bytes-=entries.get(key).size;entries.delete(key)}
    while(bytes+size>maxBytes||entries.size>=maxEntries){const [old,entry]=entries.entries().next().value;entries.delete(old);bytes-=entry.size}
    entries.set(key,{size,payload});bytes+=size;
   }
  };
 }
 function createClient(fetcher){
  const sections=sectionCache();
  const request=async(path,signal)=>readJson(await fetcher(prefix+path,{credentials:'same-origin',redirect:'error',cache:'no-cache',signal}));
  return {
   async start(region,signal){
    if(!Object.values(codes).includes(region))throw Error('Invalid region');
    let x;
    try{x=await request('/current/'+region,signal)}
    catch(e){
     if(e.status!==404||signal?.aborted)throw e;
     const release=await this.release(signal);
     return {release,directory:await this.directory(region,release,signal)};
    }
    if(x?.schema!==1||x.region!==region||!validRelease(x.release)||!dict(x.payload?.names)||!dict(x.payload?.groups))throw Error('Invalid current map');
    return {release:x.release,directory:x.payload};
   },
   async places(signal){
    const x=await request('/places',signal);
    if(x?.schema!==1||!validRelease(x.release)||!dict(x.places)||Object.keys(x.places).length!==4)throw Error('Invalid place index');
    const rows=[];
    for(const [region,code] of Object.entries(codes)){
     const names=x.places[code];if(!dict(names)||Object.keys(names).length>10000)throw Error('Invalid place names');
     for(const row of placeRows(region,names))rows.push({...row,release:x.release});
    }
    return rows;
   },
   async release(signal){const x=await request('/release',signal);if(x?.schema!==1||!validRelease(x.release)||!Array.isArray(x.regions)||!Object.values(codes).every(c=>x.regions.includes(c)))throw Error('Invalid map release');return x.release},
   async directory(region,release,signal){if(!Object.values(codes).includes(region)||!validRelease(release))throw Error('Invalid region or release');const x=await request('/regions/'+region+'?release='+release,signal);if(x?.schema!==1||x.region!==region||x.release!==release||!dict(x.payload?.names)||!dict(x.payload?.groups))throw Error('Map directory identity mismatch');return x.payload},
   async tiles(region,component,ids,release,signal){
    if(!Object.values(codes).includes(region)||!Number.isSafeInteger(component)||component<0||component>999||!validRelease(release)||!Array.isArray(ids)||ids.length<1||ids.length>12||new Set(ids).size!==ids.length||!ids.every(validRelease))throw Error('Invalid tile request');
    const x=await request('/regions/'+region+'/overview/'+component+'/tiles?release='+release+'&ids='+ids.join(','),signal),images=x?.payload?.images;
    if(x?.schema!==1||x.region!==region||x.release!==release||x.component!==component||x.payload.component!==component||!dict(images)||Object.keys(images).length!==ids.length||!ids.every(id=>own(images,id)&&imageUrl(images[id])))throw Error('Map tile identity mismatch');
    return images;
   },
   async section(region,id,release,signal){
    if(!Object.values(codes).includes(region)||!validId(id)||!validRelease(release))throw Error('Invalid section or release');
    throwIfAborted(signal);
    const key=release+':'+region+':'+id,cached=sections.get(key);if(cached)return cached;
    const x=await request('/regions/'+region+'/sections/'+id+'?release='+release,signal),p=x?.payload;
    if(x?.schema!==1||x.region!==region||x.release!==release||x.sectionId!==id||p?.region!==region||p.sectionId!==id||!dict(p.section)||!Array.isArray(p.section.cells)||!dict(p.images))throw Error('Map section identity mismatch');
    throwIfAborted(signal);
    const b=p.section.bounds;
    if(Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[2]>b[0]&&b[3]>b[1])sections.set(key,p);
    return p;
   }
  };
 }
 // A single bounded poll at a time. Keep the current view until a complete new
 // directory is verified; never combine tiles/sections from different releases.
 function watchRelease({client,region,release,onChange,visible=()=>true,pollMs=30000}){
  let current=release,closed=false,pending=null,controller=null,lastCheck=0;
  function refresh(){
   if(closed||!visible())return Promise.resolve(false);
   if(pending)return pending;
   // Deduplicate failed/stale requests as well as periodic polling.
   if(lastCheck&&Date.now()-lastCheck<1000)return Promise.resolve(false);
   lastCheck=Date.now();controller=new AbortController();
   pending=withDeadline(controller.signal,15000,async signal=>{
    const next=await client.release(signal);if(closed||signal.aborted||!visible()||next===current)return false;
    const directory=await client.directory(region,next,signal);if(closed||signal.aborted||!visible())return false;
    onChange(next,directory);current=next;return true;
   }).catch(()=>false).finally(()=>{pending=null;controller=null});
   return pending;
  }
  const timer=pollMs>0?setInterval(()=>void refresh(),pollMs):null;
  return {refresh,dispose(){closed=true;if(timer!==null)clearInterval(timer);controller?.abort()}};
 }
 // Original collision metadata only. A line needs exact source markers and
 // supported orthogonal approaches on this same complete section.
 // No inference of the current player tile, field abilities, or floor changes.
 function pickupApproachMarker(m){
  return m?.referenceCandidate===true&&typeof m.itemRefId==='string'&&m.itemRefId.length>0&&typeof m.nativeItemName==='string'&&m.nativeItemName.length>0&&!m.nativeTrainerName&&
   ((m.referenceKind==='item'&&m.type==='object')||(m.referenceKind==='hidden'&&['background','interactable'].includes(m.type)));
 }
 function guideReferenceWalk(section,unit,first,last,{portalEndpoints=false}={}){
  if(first?.referenceMapOnly===true||last?.referenceMapOnly===true)return null;
  const strict=referenceWalkBetween(section,unit,first,last,portalEndpoints,false);
  if(strict||!(pickupApproachMarker(first)||pickupApproachMarker(last)))return strict;
  return referenceWalkBetween(section,unit,first,last,portalEndpoints,true);
 }
 function referenceWalkBetween(section,unit,first,last,portalEndpoints,pickupEndpoints,terminalTile=false,initialTile=false){
  if(!section?.complete_terrain||![1,32].includes(unit)||!first||!last||first.key===last.key||!Array.isArray(section.bounds)||section.bounds.length!==4||section.bounds.some(n=>!Number.isSafeInteger(n))||typeof section.walkGrid!=='string'||section.walkGrid.length>350000||(section.walkGridUnit||1)!==unit)return null;
  const [x,z,x1,z1]=section.bounds,w=(x1-x)*unit,h=(z1-z)*unit;
  if(w<=0||h<=0||w*h>262144)return null;
  let grid;try{grid=Uint8Array.from(atob(section.walkGrid),c=>c.charCodeAt(0))}catch{return null}
  if(grid.length!==w*h)return null;
  const pos=m=>Number.isSafeInteger(m?.x)&&Number.isSafeInteger(m?.z)?[m.x-x*unit,m.z-z*unit]:null;
  const inside=p=>p&&p[0]>=0&&p[1]>=0&&p[0]<w&&p[1]<h,idx=p=>p[1]*w+p[0];
  const a=pos(first),b=pos(last);if(!inside(a)||!inside(b)||idx(a)===idx(b))return null;
  for(const m of section.markers||[]){
   if(!['object','actor','background','interactable','warp'].includes(m.type))continue;
   const p=pos(m);if(!inside(p))continue;
   // Block all known actors, interactions and warp footprints, regardless
   // of current visibility or story state (conservative original reference).
   const f=m.type==='warp'&&Array.isArray(m.footprint)&&m.footprint.length===2&&m.footprint.every(n=>Number.isSafeInteger(n)&&n>0&&n<=32)?m.footprint:[1,1];
   for(let dz=0;dz<f[1];dz++)for(let dx=0;dx<f[0];dx++){const q=[p[0]+dx,p[1]+dz];if(inside(q))grid[idx(q)]=0}
  }
  if(!initialTile)grid[idx(a)]=0;if(!terminalTile)grid[idx(b)]=0;
  const near=p=>[[p[0]-1,p[1]],[p[0]+1,p[1]],[p[0],p[1]-1],[p[0],p[1]+1]].filter(q=>inside(q)&&grid[idx(q)]);
  function approaches(m,p){
   const candidates=portalEndpoints&&m.type==='warp'&&threeTileDoor(m)?
    [...new Map([[-1,0],[3,0],[0,-1],[1,-1],[2,-1],[0,1],[1,1],[2,1]].map(([dx,dz])=>[p[0]+dx,p[1]+dz]).filter(q=>inside(q)&&grid[idx(q)]).map(q=>[idx(q),q])).values()]:near(p);
   // Only callers with a checked exact reciprocal portal may choose among
   // its original walkable adjacent tiles. This is one reference approach,
   // never a measured spawn point or movement across the portal itself.
   if(portalEndpoints&&m.type==='warp'||candidates.length===1)return candidates;
   // Source-linked pickups can be approached on any adjacent original
   // walkable tile; unlike an actor they do not have a facing direction.
   // This chooses a reference approach, not the actual player's position.
   if(pickupEndpoints&&pickupApproachMarker(m))return candidates;
   // NPCs and unlinked raw markers still require a unique or fixed front.
   const facing=m.type==='object'||m.type==='actor'?
    m.nativeFacingMode==='fixed movement type'?m.nativeInitialFacing:m.movement===0?m.nativeRecordedFacing:null:null;
   const offsets={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]};
   const offset=typeof facing==='string'&&Object.hasOwn(offsets,facing)?offsets[facing]:null;
   return offset?candidates.filter(q=>q[0]===p[0]+offset[0]&&q[1]===p[1]+offset[1]):[];
  }
  const starts=initialTile?(grid[idx(a)]?[a]:[]):approaches(first,a),ends=new Set(terminalTile?(grid[idx(b)]?[idx(b)]:[]):approaches(last,b).map(idx));
  if(!starts.length||!ends.size)return null;
  const prev=new Int32Array(grid.length).fill(-1),queue=new Int32Array(grid.length);let head=0,tail=0;
  for(const p of starts){const i=idx(p);if(!portalEndpoints&&ends.has(i))return null;prev[i]=i;queue[tail++]=i}
  while(head<tail){const i=queue[head++];if(ends.has(i)){const points=[];for(let j=i;;j=prev[j]){points.push([j%w+.5,Math.floor(j/w)+.5]);if(j===prev[j])break}return points.reverse()}
   for(const j of [i%w?i-1:-1,i%w<w-1?i+1:-1,i>=w?i-w:-1,i+w<grid.length?i+w:-1])if(j>=0&&prev[j]===-1&&grid[j]===grid[i]){prev[j]=i;queue[tail++]=j}
  }
  return null;
 }
 // Unknown/conditional portal state cannot establish a walking leg.
 const oneTileDoor=m=>m&&(m.footprint===undefined||Array.isArray(m.footprint)&&m.footprint.length===2&&m.footprint[0]===1&&m.footprint[1]===1);
 const threeTileDoor=m=>Array.isArray(m?.footprint)&&m.footprint.length===2&&m.footprint[0]===3&&m.footprint[1]===1;
 const unconditionalGuideDoor=(m,allowWide=false)=>m&&(oneTileDoor(m)||allowWide===true&&threeTileDoor(m))&&m.reciprocal!==false&&!m.conditional&&!m.oneWay&&(m.requires===undefined||Array.isArray(m.requires)&&m.requires.length===0);
 function guideDoorCovered(m,s,names,unit,allowWide=false){
  if(!warpHitBox(m,s,names,unit))return false;
  if(!allowWide||!threeTileDoor(m))return true;
  // For a wide reference route, no other original warp may overlap the
  // aperture even when it leads to the same destination. Recheck on display.
  return !s.markers.some(n=>{
   if(n===m||n.type!=='warp'||!Number.isSafeInteger(n.x)||!Number.isSafeInteger(n.z))return false;
   const f=Array.isArray(n.footprint)&&n.footprint.length===2&&n.footprint.every(k=>Number.isSafeInteger(k)&&k>0&&k<=32)?n.footprint:[1,1];
   return n.x<m.x+3&&n.x+f[0]>m.x&&n.z<m.z+1&&n.z+f[1]>m.z;
  });
 }
 function reciprocalGuideDoors(a,b,from,to,directory,unit,{allowWide=false}={}){
  const isPortal=(m,s,dest)=>m?.type==='warp'&&m.status==='linked'&&m.reciprocal!==false&&String(m.target)===dest&&(oneTileDoor(m)||allowWide&&threeTileDoor(m))&&Array.isArray(m.arrival)&&m.arrival.length===2&&m.arrival.every(Number.isSafeInteger)&&guideDoorCovered(m,s,directory.names,unit,allowWide);
  const candidates=[];
  for(const door of a.markers.filter(m=>isPortal(m,a,to))){
   const returns=b.markers.filter(m=>isPortal(m,b,from)&&m.x===door.arrival[0]&&m.z===door.arrival[1]&&m.arrival[0]===door.x&&m.arrival[1]===door.z);
   if(returns.length===1)candidates.push([door,returns[0]]);
  }
  if(candidates.length!==1)return null;
  const [door,back]=candidates[0];
  if(a.markers.filter(m=>m.key===door.key).length!==1||b.markers.filter(m=>m.key===back.key).length!==1||!unconditionalGuideDoor(door,allowWide)||!unconditionalGuideDoor(back,allowWide))return null;
  return [door,back];
 }
 // Shared exact portal loader for source-reviewed ordered corridors.
 // Different story specifications retain their own scope and endpoint
 // checks. The loader only validates release-bound room geometry and the
 // precisely named reciprocal portals; it never chooses a route.
 async function loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher,ids,expectedDoors,unit}){
  if(!Array.isArray(ids)||ids.length<2||!Array.isArray(expectedDoors)||expectedDoors.length!==ids.length-1||![1,32].includes(unit)||!warpMatcher||signal?.aborted)return null;
  const unique=[...new Set(ids)],result=await Promise.all(unique.map(id=>client.section(region,id,release,signal)));
  if(signal?.aborted||!result.every(r=>r.section?.complete_terrain===true))return null;
  const sections=new Map(unique.map((id,i)=>[id,result[i].section])),doors=[];
  const exact=(from,to,side,other)=>{
   const [key,x,z]=side,s=sections.get(from),m=warpMatcher({key,x,z,target:to,arrival:other.slice(1),strictReciprocal:true},s.markers);
   return m&&unconditionalGuideDoor(m)&&s.markers.filter(n=>n.type==='warp'&&n.x===x&&n.z===z).length===1&&warpHitBox(m,s,directory.names,unit)?m:null;
  };
  for(let i=0;i<ids.length-1;i++){
   const [a,b]=expectedDoors[i],door=exact(ids[i],ids[i+1],a,b),back=exact(ids[i+1],ids[i],b,a);
   if(!door||!back)return null;doors.push([door,back]);
  }
  return {sections,doors};
 }
 // A source-reviewed through-route can revisit a floor through distinct
 // reciprocal stairs. Never select a segment from the floor ID alone.
 // PokeMMO four-ladder route: https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/
 // Source: https://pokemmo.shoutwiki.com/wiki/Underground_Route_5-6
 // https://pokemmo.shoutwiki.com/wiki/Underground_Route_7-8. The two tunnels
 // share one native directory group. Keep the entrance/exit pairs scoped
 // to their respective area, direction and exact center doorway.
 const tunnelSpecs=Object.freeze([
  {area:'Underground Route 5-6',sections:['3_23','1_30','1_31','1_32','3_24'],outside:['Route 5','Route 6'],
   labels:{'3_23':'Route 5','3_24':'Route 6','1_30':'Underground Path · North entrance','1_31':'Underground Path · North–south tunnel','1_32':'Underground Path · South entrance'},
   doors:[[['w0',31,31],['w1',6,8]],[['w3',7,4],['w0',4,3]],[['w1',3,60],['w3',7,4]],[['w1',6,8],['w0',19,13]]],
   items:{potion:['background0',5,30],antidote:['background1',5,6],'burn-heal':['background2',2,57],awakening:['background3',1,24],'ice-heal':['background4',6,53],'super-potion':['background5',3,15],ether:['background6',3,39]}},
  {area:'Underground Route 7-8',sections:['3_25','1_33','1_34','1_35','3_26'],outside:['Route 7','Route 8'],
   labels:{'3_25':'Route 7','3_26':'Route 8','1_33':'Underground Path · West entrance','1_34':'Underground Path · East–west tunnel','1_35':'Underground Path · East entrance'},
   doors:[[['w0',7,14],['w1',6,8]],[['w3',7,4],['w1',3,4]],[['w0',76,3],['w3',7,4]],[['w1',6,8],['w0',13,4]]],
   items:{potion:['background0',7,3],'super-potion':['background1',17,5],awakening:['background2',31,4],'burn-heal':['background3',45,3],'fresh-water':['background4',70,3],ether:['background5',55,2],antidote:['background6',62,5]}}
 ]);
 const tunnelCorridors=tunnelSpecs.flatMap(t=>[false,true].map(reverse=>{
  const outside=t.outside[reverse?0:1],entryOutside=t.outside[reverse?1:0];
  return {...t,region:'BPRE',unit:1,group:'Underground Path',outside,entryOutside,goal:'handoff:kanto:'+outside.toLowerCase().replace(' ','-'),sections:reverse?[...t.sections].reverse():t.sections,doors:reverse?[...t.doors].reverse().map(d=>[d[1],d[0]]):t.doors};
 }));
 const reviewedExitCorridors=Object.freeze([{
  region:'BPRE',unit:1,area:'Rock Tunnel',goal:'kanto-rock-tunnel-cross',outside:'Route 10',partialPortalOnly:true,
  sections:['3_28','1_81','1_82','1_81','1_82','1_81','3_28'],
  labels:{'3_28':'Route 10','1_81':'Rock Tunnel · 1F','1_82':'Rock Tunnel · B1F'},
  doors:[[['w0',8,19],['w0',17,2]],[['w1',45,2],['w0',38,28]],[['w1',33,3],['w2',4,2]],[['w3',20,13],['w2',27,12]],[['w3',2,3],['w4',45,21]],[['w5',18,37],['w1',8,57]]]
 },...tunnelCorridors]);
 async function planReviewedExitCorridor({client,region,release,directory,targets,signal,matcher,objectiveMatcher}){
  const goal=targets?.goal,spec=reviewedExitCorridors.find(r=>r.region===region&&r.area===goal?.area&&r.goal===goal.id&&r.unit===directory.unit);
  if(!spec||!validRelease(release)||goal.kind!=='exits'||goal.region!=='Kanto'||goal.referenceMapOnly||targets.arrival||targets.exitRelease!==release)return null;
  const prior=targets.prior,ids=spec.sections,first=ids[1],last=ids.at(-2),outside=ids.at(-1),startOutside=ids[0],unique=[...new Set(ids)],group=referenceGroup(directory,first),outGroup=referenceGroup(directory,outside),inGroup=referenceGroup(directory,startOutside);
  const item=prior&&spec.items&&prior.kind==='items'&&prior.area===spec.area&&prior.region==='Kanto'&&prior.section===ids[2]&&prior.expected==='hidden'&&prior.script==='unresolved'&&own(spec.items,prior.id)?spec.items[prior.id]:null;
  if(prior&&(!item||!objectiveMatcher||prior.key!==item[0])||!prior&&targets.hasPrior)return null;
  if(goal.section!==last||goal.target!==outside||goal.exitName!==spec.outside||goal.key!==spec.doors.at(-1)[0][0]||!group||group.name!==(spec.group||spec.area)||!outGroup||outGroup.name!==spec.outside||!inGroup||inGroup.name!==(spec.entryOutside||spec.outside)||group.ids.includes(outside)||group.ids.includes(startOutside)||!ids.slice(1,-1).every(id=>group.ids.includes(id)&&!outGroup.ids.includes(id)&&!inGroup.ids.includes(id))||!unique.every(id=>directory.names[id]===spec.labels[id]))return null;
  try{
   const sequence=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher:matcher,ids,expectedDoors:spec.doors,unit:spec.unit});
   if(!sequence)return null;const {sections,doors}=sequence;
   if(matcher({...goal.goal,strictReciprocal:true},sections.get(last).markers)!==doors.at(-1)[0]||matcher({...goal.reciprocal,strictReciprocal:true},sections.get(outside).markers)!==doors.at(-1)[1])return null;
   const rooms=[],start=prior?2:1;
   for(let i=start;i<ids.length-1;i++){
    const sourceObjective=prior&&i===start,s=sections.get(ids[i]),entry=sourceObjective?objectiveMatcher(prior,ids[i],s.markers):doors[i-1][1],exit=doors[i][0];
    if(sourceObjective&&(!entry||entry.key!==item[0]||entry.x!==item[1]||entry.z!==item[2]||entry.type!=='background'||!pickupApproachMarker(entry)||entry.referenceMapOnly))return null;
    const walk=guideReferenceWalk(s,spec.unit,entry,exit,{portalEndpoints:true}),walkSupported=!!(walk?.length>1);
    // Only the explicitly reviewed tunnel corridors retain independent
    // local legs when a floor mesh is missing. The entire reciprocal door
    // sequence must still match; an unverified pickup approach fails closed.
    if(!walkSupported&&(!spec.items&&!spec.partialPortalOnly||sourceObjective))return null;
    rooms.push({section:ids[i],...(sourceObjective?{sourceObjective:true}:{incomingSection:ids[i-1],incomingPortal:portalIdentity(doors[i-1][0]),entry:portalIdentity(entry)}),exit:i===ids.length-2?null:portalIdentity(exit),next:i===ids.length-2?null:ids[i+1],walkSupported,...(!walkSupported?{storyPortalCue:true,storyMessage:'The next original doorway is marked. Exact walking path on this floor is unavailable; other independently supported floors retain their lines.'}:{})});
   }
   return {release,from:ids[start],to:last,sourceLeg:rooms[0].walkSupported,destinationLeg:rooms.at(-1).walkSupported,partial:rooms.some(r=>!r.walkSupported),ordered:true,rooms};
  }catch{return null}
 }
 // Granite Cave's story route goes down twice, up twice, then into Steven's
 // room. Source: https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/
 // The Hiker and Steven have no verified interaction approach: display only
 // the exact original actor/first staircase cue there, never a guessed line.
 const graniteLetterSpec=Object.freeze({
  ids:['0_21','24_7','24_8','24_9','24_8','24_7','24_10'],
  labels:{'0_21':'Route 106','24_7':'Granite Cave · 1F','24_8':'Granite Cave · B1F','24_9':'Granite Cave · B2F','24_10':'Granite Cave · Steven’s room'},
  doors:[[['w0',48,16],['w0',37,12]],[['w2',17,11],['w1',4,21]],[['w3',28,21],['w1',28,21]],[['w0',29,13],['w2',29,13]],[['w0',25,13],['w1',35,3]],[['w3',5,10],['w0',7,3]]],
  goal:['24_10','object0',7,8,'interaction',134,'Steven'],
  priors:{flash:['24_7','object0',36,9,'interaction',55,'Hiker near entrance',1],'escape-rope':['24_7','object1',17,7,'item',59,null,1],'poke-ball':['24_8','object0',15,21,'item',59,null,2],'everstone-b1f':['24_9','background1',15,11,'hidden',null,null,3]}
 });
 function graniteObjectiveSpec(d,r){
  return !!d&&!!r&&d.kind==='items'&&d.region==='Hoenn'&&d.area==='Granite Cave'&&d.section===r[0]&&d.key===r[1]&&d.script==='unresolved'&&d.expected===r[4];
 }
 function graniteObjectiveMarker(m,r){
  return !!m&&m.key===r[1]&&m.x===r[2]&&m.z===r[3]&&m.script==='unresolved'&&m.type===(r[4]==='hidden'?'background':'object')&&(r[5]===null||m.graphics===r[5])&&(r[4]==='interaction'?m.referenceCandidate===true&&m.referenceKind==='interaction'&&m.referenceGift===true&&m.referenceLabel===r[6]:pickupApproachMarker(m)&&!m.referenceMapOnly);
 }
 async function planGraniteLetter({client,region,release,directory,targets,signal,matcher,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const spec=graniteLetterSpec,goal=targets.goal,prior=targets.prior,p=prior&&own(spec.priors,prior.id)?spec.priors[prior.id]:null;
  if(region!=='BPEE'||directory.unit!==1||!validRelease(release)||goal.id!=='steel-wing'||!graniteObjectiveSpec(goal,spec.goal)||!warpMatcher||targets.arrival||targets.leagueEntry||prior&&!graniteObjectiveSpec(prior,p)||!prior&&targets.hasPrior)return null;
  const ids=spec.ids,unique=[...new Set(ids)],group=referenceGroup(directory,'24_7');
  if(!group||group.name!=='Granite Cave'||referenceGroup(directory,'0_21')?.name!=='Route 106'||group.ids.includes('0_21')||!ids.slice(1).every(id=>group.ids.includes(id))||!unique.every(id=>directory.names[id]===spec.labels[id]))return null;
  try{
   const sequence=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher,ids,expectedDoors:spec.doors,unit:1});
   if(!sequence)return null;const {sections,doors}=sequence;
   const start=p?p[7]:1,first=p?matcher(prior,ids[start],sections.get(ids[start]).markers):null,last=matcher(goal,'24_10',sections.get('24_10').markers);
   if(p&&!graniteObjectiveMarker(first,p)||!graniteObjectiveMarker(last,spec.goal))return null;
   const rooms=[];
   for(let i=start;i<ids.length;i++){
    const sourceObjective=!!p&&i===start,sourceUnverified=sourceObjective&&prior.id==='flash',destinationUnverified=i===ids.length-1,entry=sourceObjective?first:doors[i-1][1],exit=destinationUnverified?null:doors[i][0],section=sections.get(ids[i]);
    const walk=sourceUnverified||destinationUnverified?null:guideReferenceWalk(section,1,entry,exit,{portalEndpoints:true});
    if(!sourceUnverified&&!destinationUnverified&&(!walk||walk.length<2))return null;
    rooms.push({section:ids[i],...(sourceObjective?{sourceObjective:true,sourceMarker:p}:{incomingSection:ids[i-1],incomingPortal:portalIdentity(doors[i-1][0]),entry:portalIdentity(entry)}),exit:exit?portalIdentity(exit):null,next:exit?ids[i+1]:null,walkSupported:!sourceUnverified&&!destinationUnverified,...(sourceUnverified?{sourceUnverified:true}:{}),...(destinationUnverified?{destinationUnverified:true,destinationMarker:spec.goal}:{})});
   }
   return {release,from:ids[start],to:'24_10',sourceLeg:rooms[0].walkSupported,destinationLeg:false,partial:true,ordered:true,rooms,...(!prior?{entranceCorridor:true}:{})};
  }catch{return null}
 }
 // A documented story corridor is usable up to the last approach even
 // when the final actor/trigger cannot be routed. These exact entrances
 // corroborate the PokeMMO walkthroughs (76529 and 187806); the original
 // actor pin is not a claim about current placement or scene activation.
 const storyEntrySpecs=Object.freeze([
  {region:'IPKE',unit:32,area:'Slowpoke Well',group:'Slowpoke Well',outside:'Azalea Town',ids:['74','114','177'],
   labels:{'74':'Azalea Town','114':'Slowpoke Well · Entrance','177':'Slowpoke Well · B1F'},
   doors:[[['w7',433,454],['w0',17,5]],[['w1',11,6],['w0',42,27]]],
   goals:[['trainers','npc:johto:slowpoke-well:proton']],end:{key:'o4',x:27,z:3,script:3,graphics:294,label:'Proton',role:'referenceTrainer'},
   message:'Clear the Rocket occupation before facing Proton on B1F. The original Proton actor is marked; the exact current approach and battle sequence are unverified.',
   arrivalId:'handoff:johto:slowpoke-well',priorItems:{ball:{section:'114',key:'b0',x:17,z:8,script:8027,type:'background',expected:'hidden',index:1}}},
  {region:'BPRE',unit:1,area:'S.S. Anne',group:'S.S. Anne',outside:'S.S. Anne',entryWithinGroup:true,ids:['1_4','1_5','1_6'],
   labels:{'1_4':'S.S. Anne · Exterior','1_5':'S.S. Anne · 1F corridor','1_6':'S.S. Anne · 2F corridor'},
   doors:[[['w2',32,14],['w2',19,1]],[['w0',3,8],['w0',2,2]]],
   goals:[['trainers','npc:kanto:s-s-anne:rival-gary-17']],end:{key:'object0',x:30,z:2,script:'unresolved',graphics:72,label:'Rival Gary',role:'referenceTrainer'},
   message:'Face Gary in the 2F corridor before obtaining Cut from the captain. Original actor location only; the exact current approach is unverified.'},

  {region:'IPKE',unit:32,area:'Sprout Tower',group:'Sprout Tower',outside:'Violet City',ids:['73','110','155','110','155','156'],
   labels:{'73':'Violet City','110':'Sprout Tower · 1F','155':'Sprout Tower · 2F','156':'Sprout Tower · 3F'},
   doors:[[['w5',487,228],['w0',15,28]],[['w1',10,15],['w0',11,14]],[['w1',24,9],['w2',24,9]],[['w3',6,16],['w2',6,16]],[['w3',15,27],['w0',15,27]]],
   goals:[['trainers','npc:johto:sprout-tower:elder-li']],end:{key:'o3',x:12,z:9,script:3,graphics:387,label:'Elder Li',role:'referenceTrainer'},message:'Elder Li is on 3F. The original actor is marked; the exact approach and current position are unverified.',
   priorItems:{'parlyz-heal':{section:'110',key:'o5',x:24,z:16,script:7007,graphics:87,index:3},'x-accuracy':{section:'155',key:'o2',x:6,z:9,script:7008,graphics:87,index:4}}},
  {region:'BPEE',unit:1,area:'Cave of Origin',group:'Cave of Origin',outside:'Sootopolis City',ids:['0_7','24_37','24_38','24_42'],
   labels:{'0_7':'Sootopolis City','24_37':'Cave of Origin · Entrance','24_38':'Cave of Origin · 1F','24_42':'Cave of Origin · B1F'},
   doors:[[['w3',31,16],['w0',9,20]],[['w1',9,5],['w0',11,17]],[['w1',14,5],['w0',9,3]]],
   goals:[['npcs','interaction:hoenn:cave-of-origin:wallace-sky-pillar']],end:{key:'object0',x:9,z:13,script:'unresolved',graphics:133,label:'Wallace (Sky Pillar dialogue)',role:'referenceNpc',mapOnly:true},message:'Speak to Wallace and choose Sky Pillar. The original actor is marked; the exact current approach is unverified.'},
  {region:'CPUE',unit:32,area:'Canalave City',group:'Canalave Library',outside:'Canalave City',ids:['33','38','39','40'],
   labels:{'33':'Canalave City','38':'Canalave Library · 1F','39':'Canalave Library · 2F','40':'Canalave Library · 3F'},
   doors:[[['w3',37,718],['w0',11,11]],[['w1',11,4],['w0',4,4]],[['w1',11,4],['w0',4,3]]],
   goals:[['npcs','interaction:sinnoh:canalave-city:rowan']],end:{key:'o2',x:8,z:10,script:0,graphics:99,label:'Professor Rowan',role:'referenceNpc'},message:'Attend the library meeting on 3F. Rowan is marked as an original story participant, not a verified current trigger.',
   cityPrior:{id:'npc:sinnoh:canalave-city:gym-leader-byron',section:'35',key:'o4',x:16,z:3,script:2,graphics:132,label:'Gym Leader Byron',role:'referenceTrainer',labelRoom:'Canalave City · Gym',door:[['w0',16,27],['w0',39,731]]}}
 ]);
 function storyEntrySpec(region,goal){
  return goal&&storyEntrySpecs.find(s=>s.region===region&&s.area===goal.area&&codes[goal.region]===region&&goal.section===s.ids.at(-1)&&goal.key===s.end.key&&goal.script===s.end.script&&goal.expected==='interaction'&&s.goals.some(([k,id])=>k===goal.kind&&id===goal.id))||null;
 }
 function storyEntryMarker(m,r,item=false){
  return !!m&&!!r&&m.type===(r.type||'object')&&m.key===r.key&&m.x===r.x&&m.z===r.z&&m.script===r.script&&m.graphics===r.graphics&&
   (item?pickupApproachMarker(m)&&!m.referenceMapOnly:m.referenceCandidate===true&&m.referenceKind==='interaction'&&m.referenceLabel===r.label&&m[r.role]===true&&(!r.mapOnly||m.referenceMapOnly===true));
 }
 function storyEntryArrivalMatches(spec,arrival){
  if(!spec?.arrivalId||arrival?.id!==spec.arrivalId||arrival.kind!=='exits'||arrival.referenceMapOnly||arrival.area!==spec.outside||codes[arrival.region]!==spec.region||arrival.section!==spec.ids[0]||String(arrival.target)!==spec.ids[1])return false;
  const [a,b]=spec.doors[0],matches=(m,p,q,to)=>m?.key===p[0]&&m.x===p[1]&&m.z===p[2]&&String(m.target)===to&&m.arrival?.length===2&&m.arrival[0]===q[1]&&m.arrival[1]===q[2];
  return matches(arrival.goal,a,b,spec.ids[1])&&matches(arrival.reciprocal,b,a,spec.ids[0]);
 }
 async function planStoryEntry({client,region,release,directory,targets,signal,matcher,warpMatcher}){
  const goal=targets.goal,prior=targets.prior,spec=storyEntrySpec(region,goal),p=spec?.priorItems&&prior&&own(spec.priorItems,prior.id)?spec.priorItems[prior.id]:null;
  const city=spec?.cityPrior&&prior?.id===spec.cityPrior.id?spec.cityPrior:null,expectedPrior=p||city;
  if(!spec||!validRelease(release)||directory.unit!==spec.unit||!warpMatcher||targets.arrival&&(prior||!storyEntryArrivalMatches(spec,targets.arrival))||targets.leagueEntry||!prior&&targets.hasPrior||prior&&(!expectedPrior||prior.kind!==(city?'trainers':'items')||prior.region!==goal.region||prior.area!==goal.area||prior.section!==expectedPrior.section||prior.key!==expectedPrior.key||prior.script!==expectedPrior.script||prior.expected!==(city?'interaction':expectedPrior.expected||'item')))return null;
  const ship=targets.kantoShipArrival===true&&spec.area==='S.S. Anne'&&!prior&&!targets.hasPrior&&!targets.arrival?targets.shipReturn:null;
  if(targets.kantoShipArrival===true&&(!ship||ship.region!=='Kanto'||ship.area!=='S.S. Anne'||ship.id!=='handoff:kanto:vermilion-city'||ship.kind!=='exits'||ship.section!==shipExterior||ship.target!==vermilionId||directory.names?.[vermilionId]!=='Vermilion City'||referenceGroup(directory,vermilionId)?.name!=='Vermilion City'))return null;
  const ids=ship?[vermilionId,...spec.ids]:city?[city.section,...spec.ids]:spec.ids,group=referenceGroup(directory,spec.ids[1]),outside=referenceGroup(directory,spec.ids[0]);
  if(!group||group.name!==spec.group||outside?.name!==spec.outside||(!spec.entryWithinGroup&&group.ids.includes(spec.ids[0])||!!spec.entryWithinGroup&&!group.ids.includes(spec.ids[0]))||!spec.ids.slice(1).every(id=>group.ids.includes(id)&&(spec.entryWithinGroup||!outside.ids.includes(id)))||!spec.ids.every(id=>directory.names[id]===spec.labels[id])||city&&(directory.names[city.section]!==city.labelRoom||referenceGroup(directory,city.section)?.name!==spec.outside||group.ids.includes(city.section)))return null;
  try{
   const expectedDoors=ship?[[['w1',23,34],['w1',32,5]],...spec.doors]:city?[city.door,...spec.doors]:spec.doors;
   const sequence=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher,ids,expectedDoors,unit:spec.unit});
   if(!sequence)return null;const {sections,doors}=sequence;
   if(ship&&(warpMatcher(ship.reciprocal,sections.get(vermilionId).markers)!==doors[0][0]||warpMatcher(ship.goal,sections.get(shipExterior).markers)!==doors[0][1]||!kantoVermilionTicketProof(sections.get(vermilionId),doors[0][0],directory)))return null;
   const start=city?0:p?p.index:1,first=expectedPrior?matcher(prior,ids[start],sections.get(ids[start]).markers):null,last=matcher(goal,ids.at(-1),sections.get(ids.at(-1)).markers);
   if(expectedPrior&&!storyEntryMarker(first,expectedPrior,!city)||!storyEntryMarker(last,spec.end))return null;
   const rooms=[];
   for(let i=start;i<ids.length;i++){
    const sourceObjective=!!expectedPrior&&i===start,final=i===ids.length-1,entry=sourceObjective?first:doors[i-1][1],exit=final?null:doors[i][0],sourceCue=!!city&&i===0,cityCue=!!city&&i===1;
    const walk=final||sourceCue||cityCue?null:guideReferenceWalk(sections.get(ids[i]),spec.unit,entry,exit,{portalEndpoints:true});
    const shipCue=!!ship&&!final&&(!walk||walk.length<2);
    if(!final&&!sourceCue&&!cityCue&&!shipCue&&(!walk||walk.length<2))return null;
    rooms.push({section:ids[i],...(sourceObjective?{sourceObjective:true,storySourceMarker:expectedPrior}:{incomingSection:ids[i-1],incomingPortal:portalIdentity(doors[i-1][0]),entry:portalIdentity(entry)}),exit:exit?portalIdentity(exit):null,next:exit?ids[i+1]:null,walkSupported:!final&&!sourceCue&&!cityCue&&!shipCue,...(shipCue?{storyPortalCue:true,storyMessage:'Follow the original marked ship entrance or stairs only if boarding is available. Exact walk unavailable.'}:{}),...(sourceCue?{storySourceCue:true,storyMessage:'Leave the Gym by the marked door. The gym puzzle approach is unverified; no walking line is drawn.'}:{}),...(cityCue?{storyPortalCue:true,storyMessage:'Head north, speak to Barry, then enter the marked library door. The exact outdoor walking path is unverified.'}:{}),...(final?{destinationUnverified:true,storyDestinationMarker:spec.end,storyMessage:spec.message}:{})});
   }
   return {release,from:ids[start],to:ids.at(-1),sourceLeg:rooms[0].walkSupported,destinationLeg:false,partial:true,ordered:true,rooms,...(!prior?{entranceCorridor:true}:{}),...(ship?{shipBoardingReference:true}:{})};
  }catch{return null}
 }
 function guideJourneyRoom(journey,id,entry,initial,matcher=root.V5MapNpcCard?.guideWarpMarker){
  if(!Array.isArray(journey?.rooms))return null;
  if(!journey.ordered)return journey.rooms.find(r=>r.section===id)||null;
  if(!entry)return initial&&id===journey.from&&journey.rooms[0]?.section===id?journey.rooms[0]:null;
  if(!matcher)return null;
  const hits=journey.rooms.filter(r=>r.section===id&&r.incomingSection===entry.from&&matcher(r.incomingPortal,[entry.marker]));
  return hits.length===1?hits[0]:null;
 }
 // Exact reviewed original corridors, never a generic region-wide inferred route.
 // Each pair below has source-supported scope, occupied reciprocal portals and
 // a tested local collision segment on every room. Conditional puzzle routes
 // and the Tower 7F Marowak gate remain out of scope. League paths cover ONLY
 // consecutive forward opponents, not skipped or reversed battles.
 // Source-linked item and trainer approaches aboard the S.S. Anne during
 // its first visit. Exact original room and reciprocal door identities; no
 // later ship access, puzzle bypass, movement or battle validity inferred.
 const shipRoomLabels=Object.freeze({"1_13":"S.S. Anne · 1F room 2","1_5":"S.S. Anne · 1F corridor","1_8":"S.S. Anne · B1F corridor","1_26":"S.S. Anne · B1F room 3","1_25":"S.S. Anne · B1F room 2","1_10":"S.S. Anne · Kitchen","1_6":"S.S. Anne · 2F corridor","1_19":"S.S. Anne · 2F room 2","1_21":"S.S. Anne · 2F room 4","1_16":"S.S. Anne · 1F room 5","1_17":"S.S. Anne · 1F room 7","1_27":"S.S. Anne · B1F room 4","1_24":"S.S. Anne · B1F room 1","1_28":"S.S. Anne · B1F room 5","1_7":"S.S. Anne · 3F corridor","1_9":"S.S. Anne · Deck"});
 const shipRoomDoors=Object.freeze({"1_13|1_5":[["w0",2,1],["w7",8,10]],"1_5|1_8":[["w5",28,17],["w0",19,3]],"1_26|1_8":[["w0",4,7],["w3",10,2]],"1_25|1_8":[["w0",4,7],["w2",6,2]],"1_10|1_5":[["w0",7,1],["w1",2,18]],"1_5|1_6":[["w0",3,8],["w0",2,2]],"1_19|1_6":[["w0",4,7],["w4",10,10]],"1_21|1_6":[["w0",4,7],["w6",18,10]],"1_16|1_5":[["w0",2,1],["w10",17,10]],"1_17|1_5":[["w0",2,1],["w11",23,10]],"1_27|1_8":[["w0",4,7],["w4",14,2]],"1_24|1_8":[["w0",4,7],["w1",2,2]],"1_28|1_8":[["w0",4,7],["w5",18,2]],"1_6|1_7":[["w1",3,12],["w1",18,2]],"1_7|1_9":[["w0",1,4],["w0",16,8]]});
 const shipCollectionCorridors=Object.freeze([
  [["1_13","1_5","1_8"],[["tm-submission-1","items","super-potion-2","items"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","super-potion-2","items"]]],
  [["1_13","1_5","1_8","1_26"],[["tm-submission-1","items","ether-4","items"],["tm-submission-1","items","npc:kanto:s-s-anne:sailor-dylan-7","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","ether-4","items"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:sailor-dylan-7","trainers"]]],
  [["1_13","1_5","1_8","1_25"],[["tm-submission-1","items","tm-pay-day-5","items"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","tm-pay-day-5","items"]]],
  [["1_10","1_5","1_13"],[["great-ball-6","items","tm-submission-1","items"],["pecha-berry-7","items","tm-submission-1","items"],["cheri-berry-8","items","tm-submission-1","items"],["chesto-berry-9","items","tm-submission-1","items"],["great-ball-6","items","npc:kanto:s-s-anne:youngster-tyler-1","trainers"],["pecha-berry-7","items","npc:kanto:s-s-anne:youngster-tyler-1","trainers"],["cheri-berry-8","items","npc:kanto:s-s-anne:youngster-tyler-1","trainers"],["chesto-berry-9","items","npc:kanto:s-s-anne:youngster-tyler-1","trainers"]]],
  [["1_13","1_5","1_6","1_19"],[["tm-submission-1","items","stardust-10","items"],["tm-submission-1","items","npc:kanto:s-s-anne:fisherman-dale-11","trainers"],["tm-submission-1","items","npc:kanto:s-s-anne:gentleman-brooks-12","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","stardust-10","items"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:fisherman-dale-11","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:gentleman-brooks-12","trainers"]]],
  [["1_13","1_5","1_6","1_21"],[["tm-submission-1","items","super-potion-11","items"],["tm-submission-1","items","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["tm-submission-1","items","npc:kanto:s-s-anne:lass-dawn-14","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","super-potion-11","items"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:lass-dawn-14","trainers"]]],
  [["1_13","1_5","1_16"],[["tm-submission-1","items","npc:kanto:s-s-anne:gentleman-arthur-3","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:gentleman-arthur-3","trainers"]]],
  [["1_13","1_5","1_17"],[["tm-submission-1","items","npc:kanto:s-s-anne:gentleman-thomas-4","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:gentleman-thomas-4","trainers"]]],
  [["1_13","1_5","1_8","1_27"],[["tm-submission-1","items","npc:kanto:s-s-anne:sailor-duncan-5","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:sailor-duncan-5","trainers"]]],
  [["1_13","1_5","1_8","1_24"],[["tm-submission-1","items","npc:kanto:s-s-anne:fisherman-barny-9","trainers"],["tm-submission-1","items","npc:kanto:s-s-anne:sailor-phillip-10","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:fisherman-barny-9","trainers"],["npc:kanto:s-s-anne:youngster-tyler-1","trainers","npc:kanto:s-s-anne:sailor-phillip-10","trainers"]]],
  [["1_10","1_5","1_8"],[["great-ball-6","items","super-potion-2","items"],["pecha-berry-7","items","super-potion-2","items"],["cheri-berry-8","items","super-potion-2","items"],["chesto-berry-9","items","super-potion-2","items"]]],
  [["1_19","1_6","1_5","1_8"],[["stardust-10","items","super-potion-2","items"],["npc:kanto:s-s-anne:fisherman-dale-11","trainers","super-potion-2","items"],["npc:kanto:s-s-anne:gentleman-brooks-12","trainers","super-potion-2","items"]]],
  [["1_21","1_6","1_5","1_8"],[["super-potion-11","items","super-potion-2","items"],["npc:kanto:s-s-anne:gentleman-lamar-13","trainers","super-potion-2","items"],["npc:kanto:s-s-anne:lass-dawn-14","trainers","super-potion-2","items"]]],
  [["1_16","1_5","1_8"],[["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","super-potion-2","items"]]],
  [["1_17","1_5","1_8"],[["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","super-potion-2","items"]]],
  [["1_26","1_8","1_28"],[["ether-4","items","super-potion-3","items"],["npc:kanto:s-s-anne:sailor-dylan-7","trainers","super-potion-3","items"]]],
  [["1_25","1_8","1_28"],[["tm-pay-day-5","items","super-potion-3","items"]]],
  [["1_27","1_8","1_28"],[["npc:kanto:s-s-anne:sailor-duncan-5","trainers","super-potion-3","items"]]],
  [["1_24","1_8","1_28"],[["npc:kanto:s-s-anne:fisherman-barny-9","trainers","super-potion-3","items"],["npc:kanto:s-s-anne:sailor-phillip-10","trainers","super-potion-3","items"]]],
  [["1_25","1_8","1_26"],[["tm-pay-day-5","items","ether-4","items"],["tm-pay-day-5","items","npc:kanto:s-s-anne:sailor-dylan-7","trainers"]]],
  [["1_10","1_5","1_8","1_26"],[["great-ball-6","items","ether-4","items"],["pecha-berry-7","items","ether-4","items"],["cheri-berry-8","items","ether-4","items"],["chesto-berry-9","items","ether-4","items"],["great-ball-6","items","npc:kanto:s-s-anne:sailor-dylan-7","trainers"],["pecha-berry-7","items","npc:kanto:s-s-anne:sailor-dylan-7","trainers"],["cheri-berry-8","items","npc:kanto:s-s-anne:sailor-dylan-7","trainers"],["chesto-berry-9","items","npc:kanto:s-s-anne:sailor-dylan-7","trainers"]]],
  [["1_16","1_5","1_8","1_26"],[["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","ether-4","items"],["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","npc:kanto:s-s-anne:sailor-dylan-7","trainers"]]],
  [["1_17","1_5","1_8","1_26"],[["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","ether-4","items"],["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","npc:kanto:s-s-anne:sailor-dylan-7","trainers"]]],
  [["1_26","1_8","1_27"],[["ether-4","items","npc:kanto:s-s-anne:sailor-duncan-5","trainers"],["npc:kanto:s-s-anne:sailor-dylan-7","trainers","npc:kanto:s-s-anne:sailor-duncan-5","trainers"]]],
  [["1_24","1_8","1_26"],[["npc:kanto:s-s-anne:fisherman-barny-9","trainers","ether-4","items"],["npc:kanto:s-s-anne:sailor-phillip-10","trainers","ether-4","items"],["npc:kanto:s-s-anne:fisherman-barny-9","trainers","npc:kanto:s-s-anne:sailor-dylan-7","trainers"],["npc:kanto:s-s-anne:sailor-phillip-10","trainers","npc:kanto:s-s-anne:sailor-dylan-7","trainers"]]],
  [["1_10","1_5","1_8","1_25"],[["great-ball-6","items","tm-pay-day-5","items"],["pecha-berry-7","items","tm-pay-day-5","items"],["cheri-berry-8","items","tm-pay-day-5","items"],["chesto-berry-9","items","tm-pay-day-5","items"]]],
  [["1_16","1_5","1_8","1_25"],[["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","tm-pay-day-5","items"]]],
  [["1_17","1_5","1_8","1_25"],[["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","tm-pay-day-5","items"]]],
  [["1_25","1_8","1_27"],[["tm-pay-day-5","items","npc:kanto:s-s-anne:sailor-duncan-5","trainers"]]],
  [["1_24","1_8","1_25"],[["npc:kanto:s-s-anne:fisherman-barny-9","trainers","tm-pay-day-5","items"],["npc:kanto:s-s-anne:sailor-phillip-10","trainers","tm-pay-day-5","items"]]],
  [["1_10","1_5","1_6","1_19"],[["great-ball-6","items","stardust-10","items"],["great-ball-6","items","npc:kanto:s-s-anne:fisherman-dale-11","trainers"],["great-ball-6","items","npc:kanto:s-s-anne:gentleman-brooks-12","trainers"],["pecha-berry-7","items","stardust-10","items"],["pecha-berry-7","items","npc:kanto:s-s-anne:fisherman-dale-11","trainers"],["pecha-berry-7","items","npc:kanto:s-s-anne:gentleman-brooks-12","trainers"],["cheri-berry-8","items","stardust-10","items"],["cheri-berry-8","items","npc:kanto:s-s-anne:fisherman-dale-11","trainers"],["cheri-berry-8","items","npc:kanto:s-s-anne:gentleman-brooks-12","trainers"],["chesto-berry-9","items","stardust-10","items"],["chesto-berry-9","items","npc:kanto:s-s-anne:fisherman-dale-11","trainers"],["chesto-berry-9","items","npc:kanto:s-s-anne:gentleman-brooks-12","trainers"]]],
  [["1_10","1_5","1_6","1_21"],[["great-ball-6","items","super-potion-11","items"],["great-ball-6","items","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["great-ball-6","items","npc:kanto:s-s-anne:lass-dawn-14","trainers"],["pecha-berry-7","items","super-potion-11","items"],["pecha-berry-7","items","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["pecha-berry-7","items","npc:kanto:s-s-anne:lass-dawn-14","trainers"],["cheri-berry-8","items","super-potion-11","items"],["cheri-berry-8","items","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["cheri-berry-8","items","npc:kanto:s-s-anne:lass-dawn-14","trainers"],["chesto-berry-9","items","super-potion-11","items"],["chesto-berry-9","items","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["chesto-berry-9","items","npc:kanto:s-s-anne:lass-dawn-14","trainers"]]],
  [["1_10","1_5","1_16"],[["great-ball-6","items","npc:kanto:s-s-anne:gentleman-arthur-3","trainers"],["pecha-berry-7","items","npc:kanto:s-s-anne:gentleman-arthur-3","trainers"],["cheri-berry-8","items","npc:kanto:s-s-anne:gentleman-arthur-3","trainers"],["chesto-berry-9","items","npc:kanto:s-s-anne:gentleman-arthur-3","trainers"]]],
  [["1_10","1_5","1_17"],[["great-ball-6","items","npc:kanto:s-s-anne:gentleman-thomas-4","trainers"],["pecha-berry-7","items","npc:kanto:s-s-anne:gentleman-thomas-4","trainers"],["cheri-berry-8","items","npc:kanto:s-s-anne:gentleman-thomas-4","trainers"],["chesto-berry-9","items","npc:kanto:s-s-anne:gentleman-thomas-4","trainers"]]],
  [["1_10","1_5","1_8","1_27"],[["great-ball-6","items","npc:kanto:s-s-anne:sailor-duncan-5","trainers"],["pecha-berry-7","items","npc:kanto:s-s-anne:sailor-duncan-5","trainers"],["cheri-berry-8","items","npc:kanto:s-s-anne:sailor-duncan-5","trainers"],["chesto-berry-9","items","npc:kanto:s-s-anne:sailor-duncan-5","trainers"]]],
  [["1_10","1_5","1_8","1_24"],[["great-ball-6","items","npc:kanto:s-s-anne:fisherman-barny-9","trainers"],["great-ball-6","items","npc:kanto:s-s-anne:sailor-phillip-10","trainers"],["pecha-berry-7","items","npc:kanto:s-s-anne:fisherman-barny-9","trainers"],["pecha-berry-7","items","npc:kanto:s-s-anne:sailor-phillip-10","trainers"],["cheri-berry-8","items","npc:kanto:s-s-anne:fisherman-barny-9","trainers"],["cheri-berry-8","items","npc:kanto:s-s-anne:sailor-phillip-10","trainers"],["chesto-berry-9","items","npc:kanto:s-s-anne:fisherman-barny-9","trainers"],["chesto-berry-9","items","npc:kanto:s-s-anne:sailor-phillip-10","trainers"]]],
  [["1_19","1_6","1_21"],[["stardust-10","items","super-potion-11","items"],["stardust-10","items","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["stardust-10","items","npc:kanto:s-s-anne:lass-dawn-14","trainers"],["npc:kanto:s-s-anne:fisherman-dale-11","trainers","super-potion-11","items"],["npc:kanto:s-s-anne:gentleman-brooks-12","trainers","super-potion-11","items"],["npc:kanto:s-s-anne:fisherman-dale-11","trainers","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["npc:kanto:s-s-anne:fisherman-dale-11","trainers","npc:kanto:s-s-anne:lass-dawn-14","trainers"],["npc:kanto:s-s-anne:gentleman-brooks-12","trainers","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["npc:kanto:s-s-anne:gentleman-brooks-12","trainers","npc:kanto:s-s-anne:lass-dawn-14","trainers"]]],
  [["1_16","1_5","1_6","1_19"],[["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","stardust-10","items"],["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","npc:kanto:s-s-anne:fisherman-dale-11","trainers"],["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","npc:kanto:s-s-anne:gentleman-brooks-12","trainers"]]],
  [["1_17","1_5","1_6","1_19"],[["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","stardust-10","items"],["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","npc:kanto:s-s-anne:fisherman-dale-11","trainers"],["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","npc:kanto:s-s-anne:gentleman-brooks-12","trainers"]]],
  [["1_19","1_6","1_7","1_9"],[["stardust-10","items","npc:kanto:s-s-anne:sailor-trevor-15","trainers"],["npc:kanto:s-s-anne:fisherman-dale-11","trainers","npc:kanto:s-s-anne:sailor-trevor-15","trainers"],["npc:kanto:s-s-anne:gentleman-brooks-12","trainers","npc:kanto:s-s-anne:sailor-trevor-15","trainers"]]],
  [["1_16","1_5","1_6","1_21"],[["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","super-potion-11","items"],["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","npc:kanto:s-s-anne:lass-dawn-14","trainers"]]],
  [["1_17","1_5","1_6","1_21"],[["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","super-potion-11","items"],["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","npc:kanto:s-s-anne:gentleman-lamar-13","trainers"],["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","npc:kanto:s-s-anne:lass-dawn-14","trainers"]]],
  [["1_21","1_6","1_7","1_9"],[["super-potion-11","items","npc:kanto:s-s-anne:sailor-trevor-15","trainers"],["npc:kanto:s-s-anne:gentleman-lamar-13","trainers","npc:kanto:s-s-anne:sailor-trevor-15","trainers"],["npc:kanto:s-s-anne:lass-dawn-14","trainers","npc:kanto:s-s-anne:sailor-trevor-15","trainers"]]],
  [["1_16","1_5","1_17"],[["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","npc:kanto:s-s-anne:gentleman-thomas-4","trainers"]]],
  [["1_16","1_5","1_8","1_27"],[["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","npc:kanto:s-s-anne:sailor-duncan-5","trainers"]]],
  [["1_16","1_5","1_8","1_24"],[["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","npc:kanto:s-s-anne:fisherman-barny-9","trainers"],["npc:kanto:s-s-anne:gentleman-arthur-3","trainers","npc:kanto:s-s-anne:sailor-phillip-10","trainers"]]],
  [["1_17","1_5","1_8","1_27"],[["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","npc:kanto:s-s-anne:sailor-duncan-5","trainers"]]],
  [["1_17","1_5","1_8","1_24"],[["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","npc:kanto:s-s-anne:fisherman-barny-9","trainers"],["npc:kanto:s-s-anne:gentleman-thomas-4","trainers","npc:kanto:s-s-anne:sailor-phillip-10","trainers"]]],
  [["1_24","1_8","1_27"],[["npc:kanto:s-s-anne:fisherman-barny-9","trainers","npc:kanto:s-s-anne:sailor-duncan-5","trainers"],["npc:kanto:s-s-anne:sailor-phillip-10","trainers","npc:kanto:s-s-anne:sailor-duncan-5","trainers"]]]
 ].map(([sections,pairs])=>({region:'BPRE',unit:1,area:'S.S. Anne',sections,pairs,labels:sections.map(id=>shipRoomLabels[id]),doors:sections.slice(1).map((b,i)=>{const a=sections[i];return a<b?shipRoomDoors[a+'|'+b]:shipRoomDoors[b+'|'+a].slice().reverse()})})));
 const reviewedCorridors=Object.freeze([...shipCollectionCorridors,{"region":"IPKE","unit":32,"area":"Violet City","sections":["135","73","157"],"labels":["Violet City · Gym","Violet City","Violet City · Poké Mart"],"doors":[[["w0",15,28],["w2",479,257]],[["w10",469,257],["w0",4,11]]],"pairs":[["npc:johto:violet-city:gym-leader-falkner","trainers","mart-egg","items"]],"partialPairs":[["135","157","trainers","npc:johto:violet-city:gym-leader-falkner","items","mart-egg"]],"forwardOnly":true},{"region":"BPRE","unit":1,"area":"Pokémon Tower","sections":["1_90","1_91","1_92","1_93"],"labels":["Pokémon Tower · 3F","Pokémon Tower · 4F","Pokémon Tower · 5F","Pokémon Tower · 6F"],"doors":[[["w1",18,10],["w1",18,10]],[["w0",4,10],["w0",4,10]],[["w1",18,10],["w1",18,10]]],"partialPairs":[["1_90","1_92","items","escape-rope-3f-ne-of-west-stairs","items","nugget-5f-south-side"],["1_90","1_92","items","escape-rope-3f-ne-of-west-stairs","items","cleanse-tag-5f-center"],["1_90","1_92","items","escape-rope-3f-ne-of-west-stairs","trainers","npc:kanto:pokemon-tower:channeler-ruth-5f"],["1_90","1_92","items","escape-rope-3f-ne-of-west-stairs","trainers","npc:kanto:pokemon-tower:channeler-karina-5f"],["1_90","1_92","items","escape-rope-3f-ne-of-west-stairs","trainers","npc:kanto:pokemon-tower:channeler-janae-5f"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-patricia-3f","items","nugget-5f-south-side"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-patricia-3f","items","cleanse-tag-5f-center"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-patricia-3f","trainers","npc:kanto:pokemon-tower:channeler-ruth-5f"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-patricia-3f","trainers","npc:kanto:pokemon-tower:channeler-karina-5f"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-patricia-3f","trainers","npc:kanto:pokemon-tower:channeler-janae-5f"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-carly-3f","items","nugget-5f-south-side"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-carly-3f","items","cleanse-tag-5f-center"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-carly-3f","trainers","npc:kanto:pokemon-tower:channeler-ruth-5f"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-carly-3f","trainers","npc:kanto:pokemon-tower:channeler-karina-5f"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-carly-3f","trainers","npc:kanto:pokemon-tower:channeler-janae-5f"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-hope-3f","items","tinymushroom-5f-nw-part"],["1_90","1_92","trainers","npc:kanto:pokemon-tower:channeler-hope-3f","trainers","npc:kanto:pokemon-tower:channeler-tammy-5f"],["1_90","1_93","trainers","npc:kanto:pokemon-tower:channeler-hope-3f","items","rare-candy-6f-sw-side"],["1_90","1_93","trainers","npc:kanto:pokemon-tower:channeler-hope-3f","items","x-accuracy-6f-se-side"],["1_90","1_93","trainers","npc:kanto:pokemon-tower:channeler-hope-3f","trainers","npc:kanto:pokemon-tower:channeler-angelica-6f"],["1_90","1_93","trainers","npc:kanto:pokemon-tower:channeler-hope-3f","trainers","npc:kanto:pokemon-tower:channeler-jennifer-6f"],["1_90","1_93","trainers","npc:kanto:pokemon-tower:channeler-hope-3f","trainers","npc:kanto:pokemon-tower:channeler-emilia-6f"]]},{"region":"CPUE","unit":32,"area":"Old Chateau","sections":["296","295","298","299"],"labels":["Old Chateau · Dining area","Old Chateau · section 295","Old Chateau · Corridor","Old Chateau · Back west room"],"doors":[[["w0",19,11],["w2",9,5]],[["w3",9,2],["w0",19,5]],[["w1",4,2],["w0",4,7]]],"pairs":[["rare-candy","items","dread-plate","items"],["honey","items","dread-plate","items"],["big-pearl","items","dread-plate","items"]],"partialPairs":[["296","299","items","big-pearl","items","dread-plate"]]},{"region":"CPUE","unit":32,"area":"Iron Island","sections":["290","289","291"],"labels":["Iron Island · B1F left room","Iron Island · 1F","Iron Island · B1F right room"],"doors":[[["w0",15,3],["w1",4,3]],[["w2",8,3],["w2",2,3]]],"pairs":[["protector","items","escape-rope","items"],["yellow-shard","items","escape-rope","items"],["protector","items","max-repel","items"],["protector","items","star-piece-east","items"],["protector","items","revive","items"]],"partialPairs":[["290","291","items","yellow-shard","items","escape-rope"],["290","291","items","protector","items","max-repel"],["290","291","items","protector","items","star-piece-east"],["290","291","items","protector","items","revive"]]},{"region":"CPUE","unit":32,"area":"Eterna City","sections":["65","76","77"],"labels":["Eterna City","Eterna City · section 76","Eterna City · section 77"],"doors":[[["w4",315,548],["w0",11,12]],[["w1",15,3],["w0",8,3]]],"pairs":[["super","items","recycle","items"],["plate","items","recycle","items"],["moon","items","recycle","items"],["retaliate","items","recycle","items"]],"partialPairs":[["65","77","items","plate","items","recycle"],["65","77","items","moon","items","recycle"],["65","77","items","retaliate","items","recycle"]]},{"region":"BPEE","unit":1,"area":"Ever Grande City","sections":["16_0","16_5","16_1"],"labels":["Ever Grande City · section 16_0","Ever Grande City · section 16_5","Ever Grande City · section 16_1"],"doors":[[["w1",6,2],["w0",5,12]],[["w1",5,2],["w0",6,13]]],"pairs":[["npc:hoenn:ever-grande-city:elite-four-sidney","trainers","npc:hoenn:ever-grande-city:elite-four-phoebe","trainers"]],"forwardOnly":true},{"region":"BPEE","unit":1,"area":"Ever Grande City","sections":["16_1","16_6","16_2"],"labels":["Ever Grande City · section 16_1","Ever Grande City · section 16_6","Ever Grande City · section 16_2"],"doors":[[["w1",6,2],["w0",5,12]],[["w1",5,2],["w0",6,13]]],"pairs":[["npc:hoenn:ever-grande-city:elite-four-phoebe","trainers","npc:hoenn:ever-grande-city:elite-four-glacia","trainers"]],"forwardOnly":true},{"region":"BPEE","unit":1,"area":"Ever Grande City","sections":["16_2","16_7","16_3"],"labels":["Ever Grande City · section 16_2","Ever Grande City · section 16_7","Ever Grande City · section 16_3"],"doors":[[["w1",6,2],["w0",5,12]],[["w1",5,2],["w0",6,13]]],"pairs":[["npc:hoenn:ever-grande-city:elite-four-glacia","trainers","npc:hoenn:ever-grande-city:elite-four-drake","trainers"]],"forwardOnly":true},{"region":"BPEE","unit":1,"area":"Ever Grande City","sections":["16_3","16_8","16_4"],"labels":["Ever Grande City · section 16_3","Ever Grande City · section 16_8","Ever Grande City · section 16_4"],"doors":[[["w1",6,2],["w0",5,33]],[["w1",5,2],["w0",6,12]]],"pairs":[["npc:hoenn:ever-grande-city:elite-four-drake","trainers","npc:hoenn:ever-grande-city:champion-wallace","trainers"]],"forwardOnly":true},{"region":"CPUE","unit":32,"area":"Iron Island","sections":["288","289","290"],"labels":["Iron Island","Iron Island · 1F","Iron Island · B1F left room"],"doors":[[["w1",117,489],["w0",6,8]],[["w1",4,3],["w0",15,3]]],"pairs":[["star-piece-exterior","items","protector","items"],["riley-hm-strength","items","protector","items"]],"partialPairs":[["288","290","items","star-piece-exterior","items","protector"],["288","290","items","riley-hm-strength","items","protector"]]},{"region":"CPUE","unit":32,"area":"Iron Island","sections":["288","289","291"],"labels":["Iron Island","Iron Island · 1F","Iron Island · B1F right room"],"doors":[[["w1",117,489],["w0",6,8]],[["w2",8,3],["w2",2,3]]],"pairs":[["star-piece-exterior","items","escape-rope","items"],["riley-hm-strength","items","escape-rope","items"]],"partialPairs":[["288","291","items","star-piece-exterior","items","escape-rope"],["288","291","items","riley-hm-strength","items","escape-rope"]]},{"region":"CPUE","unit":32,"area":"Pokémon League","sections":["177","178","179"],"labels":["Pokémon League · Aaron room","Pokémon League · Elevator to Bertha","Pokémon League · Bertha room"],"doors":[[["w0",8,2],["w1",4,15]],[["w0",4,2],["w1",8,11]]],"pairs":[["npc:sinnoh:pokemon-league:elite-four-aaron","trainers","npc:sinnoh:pokemon-league:elite-four-bertha","trainers"]],"forwardOnly":true,"liftTrigger":["c0",4,11,3,16384,0]},{"region":"CPUE","unit":32,"area":"Pokémon League","sections":["179","180","181"],"labels":["Pokémon League · Bertha room","Pokémon League · Elevator to Flint","Pokémon League · Flint room"],"doors":[[["w0",8,2],["w1",4,15]],[["w0",4,2],["w1",8,11]]],"pairs":[["npc:sinnoh:pokemon-league:elite-four-bertha","trainers","npc:sinnoh:pokemon-league:elite-four-flint","trainers"]],"forwardOnly":true,"liftTrigger":["c0",4,11,3,16384,0]},{"region":"CPUE","unit":32,"area":"Pokémon League","sections":["181","182","183"],"labels":["Pokémon League · Flint room","Pokémon League · Elevator to Lucian","Pokémon League · Lucian room"],"doors":[[["w0",8,2],["w1",4,15]],[["w0",4,2],["w1",8,11]]],"pairs":[["npc:sinnoh:pokemon-league:elite-four-flint","trainers","npc:sinnoh:pokemon-league:elite-four-lucian","trainers"]],"forwardOnly":true,"liftTrigger":["c0",4,11,3,16384,0]},{"region":"CPUE","unit":32,"area":"Pokémon League","sections":["183","184","185"],"labels":["Pokémon League · Lucian room","Pokémon League · Elevator to Champion","Pokémon League · Champion room"],"doors":[[["w0",8,2],["w1",4,23]],[["w0",4,2],["w1",8,18]]],"pairs":[["npc:sinnoh:pokemon-league:elite-four-lucian","trainers","npc:sinnoh:pokemon-league:champion-cynthia","trainers"]],"forwardOnly":true,"liftTrigger":["c0",4,19,3,16384,0]},{"region":"IPKE","unit":32,"area":"Cianwood City","sections":["233","75","139"],"labels":["Cianwood City · section 233","Cianwood City","Cianwood City · Gym"],"doors":[[["w0",5,9],["w2",179,370]],[["w0",172,357],["w0",13,19]]],"pairs":[["secret","items","npc:johto:cianwood-city:gym-leader-conditional","trainers"]],"isolatedLegs":true,"forwardOnly":true},{"region":"BPEE","unit":1,"area":"Rustboro City","sections":["11_11","0_3","11_3"],"labels":["Rustboro City · Cutter’s house","Rustboro City","Rustboro City · Gym"],"doors":[[["w0",5,8],["w8",9,38]],[["w0",27,19],["w0",5,19]]],"pairs":[["cutter-cut","items","npc:hoenn:rustboro-city:gym-leader-roxanne","trainers"]],"isolatedLegs":true,"forwardOnly":true},{"region":"BPEE","unit":1,"area":"Petalburg City","sections":["8_1","0_0","8_0"],"labels":["Petalburg City · Gym","Petalburg City","Petalburg City · Wally’s house"],"doors":[[["w0",4,111],["w2",15,8]],[["w1",7,5],["w0",3,7]]],"pairs":[["norman-facade","items","wally-surf","items"]],"isolatedLegs":true,"forwardOnly":true}]);
 // Kanto League rooms live under a separate original directory group.
 // Accept only the source-reviewed consecutive forward pairs.
 const reviewedKantoLeagueDoors=Object.freeze([{"sections":["1_75","1_76"],"labels":["Pokémon League · Lorelei’s room","Pokémon League · Bruno’s room"],"pair":["npc:kanto:indigo-plateau:elite-four-lorelei-area","npc:kanto:indigo-plateau:elite-four-bruno-area"],"doors":[["w1",6,2],["w0",6,12]]},{"sections":["1_76","1_77"],"labels":["Pokémon League · Bruno’s room","Pokémon League · Agatha’s room"],"pair":["npc:kanto:indigo-plateau:elite-four-bruno-area","npc:kanto:indigo-plateau:elite-four-agatha-area"],"doors":[["w1",6,2],["w0",6,12]]},{"sections":["1_77","1_78"],"labels":["Pokémon League · Agatha’s room","Pokémon League · Lance’s room"],"pair":["npc:kanto:indigo-plateau:elite-four-agatha-area","npc:kanto:indigo-plateau:elite-four-lance-area"],"doors":[["w1",6,2],["w0",23,13]]},{"sections":["1_78","1_79"],"labels":["Pokémon League · Lance’s room","Pokémon League · Champion’s room"],"pair":["npc:kanto:indigo-plateau:elite-four-lance-area","npc:kanto:indigo-plateau:champion-gary-area"],"doors":[["w1",6,5],["w0",6,19]]}]);
 const portalIdentity=(m,allowWide=false)=>({key:m.key,x:m.x,z:m.z,target:m.target,arrival:[...m.arrival],strictReciprocal:true,...(allowWide&&threeTileDoor(m)?{footprint:[3,1]}:{})});
 function reviewedCorridorSpec(region,unit,targets,from,to,group,directory){
  const hits=[];
  for(const spec of reviewedCorridors){
   if(spec.region!==region||codes[targets.goal.region]!==region||spec.unit!==unit||spec.area!==targets.goal.area)continue;
   const a=spec.sections.indexOf(from),b=spec.sections.indexOf(to),delta=a<b?1:-1;
   if(a<0||b<0||Math.abs(a-b)<2||Math.abs(a-b)>3||spec.forwardOnly&&delta<0)continue;
   if(spec.pairs){
    if(a!==0&&a!==spec.sections.length-1||b!==0&&b!==spec.sections.length-1)continue;
    const left=delta>0?targets.prior:targets.goal,right=delta>0?targets.goal:targets.prior;
    if(!spec.pairs.some(([id,kind,last,lastKind])=>left.id===id&&left.kind===kind&&right.id===last&&right.kind===lastKind))continue;
   }
   const floors=[];for(let i=a;;i+=delta){
    const id=spec.sections[i];if(!group.ids.includes(id)||directory.names[id]!==spec.labels[i])break;
    floors.push(id);if(i===b)break;
   }
   if(floors.length===Math.abs(a-b)+1)hits.push({spec,a,delta,floors});
  }
  return hits.length===1?hits[0]:null;
 }
 async function planReviewedCorridor({client,region,release,directory,targets,signal,first,last,source,destination,from,to,group,unit}){
  const match=reviewedCorridorSpec(region,unit,targets,from,to,group,directory);if(!match)return null;
  const {spec,a,delta,floors}=match;
  const middle=await Promise.all(floors.slice(1,-1).map(id=>client.section(region,id,release,signal)));
  if(signal?.aborted)return null;
  const sections=[source,...middle.map(p=>p.section),destination],doors=[];
  for(let i=0;i<floors.length-1;i++){
   const pair=reciprocalGuideDoors(sections[i],sections[i+1],floors[i],floors[i+1],directory,unit);
   if(!pair)return null;
   const expected=spec.doors[Math.min(a+i*delta,a+(i+1)*delta)];
   if(!expected||pair.some((m,index)=>{
    const [key,x,z]=expected[delta>0?index:1-index],other=expected[delta>0?1-index:index];
    return !!m.conditional||!!m.oneWay||m.key!==key||m.x!==x||m.z!==z||m.arrival[0]!==other[1]||m.arrival[1]!==other[2]||m.requires!==undefined&&(!Array.isArray(m.requires)||m.requires.length);
   }))return null;
   doors.push(pair);
  }
  const rooms=[];
  // Three explicitly documented city handoffs can display independently
  // supported local legs; missing legs remain unpainted, never a continuous
  // route. Exact original corridor door identities and complete referenced
  // terrain still required; no generic blocked/puzzle-room bypass.
  // https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/
  const isolated=spec.isolatedLegs===true;
  if(isolated&&(!sections.every(s=>s.complete_terrain===true)||first.referenceMapOnly||last.referenceMapOnly))return null;
  // Platinum League lift rooms have an exact original coordinate script
  // TriggerPlatformLift. A lift is not a walk; no line across it is drawn.
  // Both supported room walks and exact script/portal identities are required.
  // https://github.com/pret/pokeplatinum/tree/main/res/field/maps
  if(spec.liftTrigger){
   if(floors.length!==3||delta!==1||sections[1].complete_terrain!==true)return null;
   const [key,x,z,script,variable,value]=spec.liftTrigger;
   const hits=sections[1].markers.filter(m=>m.key===key);
   if(hits.length!==1||hits[0].type!=='coordinate'||hits[0].x!==x||hits[0].z!==z||hits[0].width!==1||hits[0].length!==1||hits[0].script!==script||hits[0].variable!==variable||hits[0].value!==value)return null;
  }
  for(let i=0;i<floors.length;i++){
   const entry=i?doors[i-1][1]:null,exit=i<doors.length?doors[i][0]:null;
   const walk=guideReferenceWalk(sections[i],unit,entry||first,exit||last,{portalEndpoints:true});
   const lift=!!spec.liftTrigger&&i===1,walkSupported=!lift&&!!walk&&walk.length>1;
   // No partial route may bypass an unsupported intermediate floor, except
   // the exact original scripted lift. Neither movement nor activation inferred.
   if(i>0&&i<floors.length-1&&!walkSupported&&!lift&&!isolated)return null;
   rooms.push({section:floors[i],entry:entry?portalIdentity(entry):null,exit:exit?portalIdentity(exit):null,next:exit?floors[i+1]:null,walkSupported,...(lift?{lift:true}:{})});
  }
  const sourceLeg=rooms[0].walkSupported,destinationLeg=rooms.at(-1).walkSupported,partial=!(sourceLeg&&destinationLeg)||isolated&&rooms.some(r=>!r.walkSupported);
  if(isolated&&!rooms.some(r=>r.walkSupported))return null;
  if(partial&&!isolated){
   const left=delta>0?targets.prior:targets.goal,right=delta>0?targets.goal:targets.prior;
   if(!sourceLeg&&!destinationLeg||first.referenceMapOnly||last.referenceMapOnly||!spec.partialPairs?.some(([a,b,k,id,l,j])=>a===left.section&&b===right.section&&k===left.kind&&id===left.id&&l===right.kind&&j===right.id))return null;
  }
  return {release,from,to,sourceLeg,destinationLeg,partial:partial||!!spec.liftTrigger,rooms,...(isolated?{isolatedLegs:true}:{})};
 }
 // Exact reviewed local room/gatehouse legs to an already verified exit.
 // The unsupported portion stays unpainted; no path through a story gate is inferred.
 const reviewedExitLegs=Object.freeze([{"region":"Johto","area":"Route 29","from":"33","to":"134","exit":"handoff:johto:route-46","doors":[["w0",626,389],["w0",5,12]],"prior":[["items","east-potion"],["items","green-apricorn"],["items","catch-balls"],["items","tuscany-spoon"]],"labels":["Route 29","Route 29 · section 134"]},{"region":"Johto","area":"Route 31","from":"35","to":"97","exit":"handoff:johto:violet-city","doors":[["w0",518,269],["w1",10,7]],"prior":[["items","black-apricorn"]],"labels":["Route 31","Route 31 · Violet gatehouse"]},{"region":"Johto","area":"Violet City","from":"157","to":"73","exit":"handoff:johto:route-31","doors":[["w0",4,11],["w10",469,257]],"prior":[["items","mart-egg"]],"labels":["Violet City · Poké Mart","Violet City"]},{"region":"Johto","area":"Violet City","from":"157","to":"73","exit":"handoff:johto:route-36","doors":[["w0",4,11],["w10",469,257]],"prior":[["items","mart-egg"]],"labels":["Violet City · Poké Mart","Violet City"]},{"region":"Johto","area":"Azalea Town","from":"74","to":"100","exit":"handoff:johto:ilex-forest","doors":[["w0",392,462],["w0",10,7]],"prior":[["trainers","npc:johto:azalea-town:silver"],["items","full-heal"],["items","white-apricorn"]],"labels":["Azalea Town","Azalea Town · Ilex Forest gatehouse"]},{"region":"Johto","area":"Route 32","from":"36","to":"98","exit":"handoff:johto:ruins-of-alph","doors":[["w0",454,293],["w0",10,7]],"prior":[["items","pier-ball"],["items","repel"],["items","super"],["items","bullet"],["items","bell"],["items","scale"],["items","cave-ball"],["items","seed"],["items","barb"],["items","roar"]],"labels":["Route 32","Route 32 · Ruins of Alph gatehouse"]},{"region":"Johto","area":"Route 32","from":"169","to":"36","exit":"handoff:johto:union-cave","doors":[["w0",8,19],["w3",468,418]],"prior":[["items","rod"],["items","lure"]],"labels":["Route 32 · Pokémon Center 1F","Route 32"]},{"region":"Johto","area":"Slowpoke Well","from":"177","to":"114","exit":"handoff:johto:azalea-town","doors":[["w0",42,27],["w1",11,6]],"prior":[["trainers","npc:johto:slowpoke-well:proton"],["items","super"],["items","hidden-super"],["items","heal"]],"labels":["Slowpoke Well · B1F","Slowpoke Well · Entrance"]}]);
 // A direct room-to-room Guide reference requires a unique, exact one-tile
 // reciprocal portal. A supported local segment may be displayed on its own,
 // but a missing segment is never drawn or described as a complete walk.
 // Fetch only the two relevant sections.
 // Return from the captain's office after the exact confirmed Cut gift.
 // The original corridor is independently bound to each reciprocal room
 // and the exterior-to-city portal. No automatic reboarding or player tile.
 async function planKantoShipReturn({client,region,release,directory,targets,signal,matcher,warpMatcher}){
  const g=targets?.goal,p=targets?.prior,ids=['1_11','1_6','1_5','1_4','3_5'],labels=['S.S. Anne · Captain’s office','S.S. Anne · 2F corridor','S.S. Anne · 1F corridor','S.S. Anne · Exterior','Vermilion City'];
  if(region!=='BPRE'||directory?.unit!==1||!validRelease(release)||targets.exitRelease!==release||targets.lookupOnly||targets.arrival||targets.leagueEntry||targets.hasPrior!==true||g?.region!=='Kanto'||g.area!=='S.S. Anne'||g.kind!=='exits'||g.id!=='handoff:kanto:vermilion-city'||g.section!=='1_4'||g.target!=='3_5'||g.referenceMapOnly||p?.region!=='Kanto'||p.area!==g.area||p.kind!=='items'||p.id!=='hm-cut-12'||p.section!=='1_11'||p.key!=='object0'||p.expected!=='interaction'||p.script!=='unresolved'||!matcher||!warpMatcher||ids.some((id,i)=>directory.names?.[id]!==labels[i]||referenceGroup(directory,id)?.name!==(i<4?'S.S. Anne':'Vermilion City')))return null;
  const captain={key:'object0',x:5,z:4,script:'unresolved',graphics:63,label:'Captain',role:'referenceGift'};
  try{
   const sequence=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher,ids,expectedDoors:[[['w0',3,7],['w2',30,2]],[['w0',2,2],['w0',3,8]],[['w2',19,1],['w2',32,14]],[['w1',32,5],['w1',23,34]]],unit:1});
   if(!sequence)return null;const {sections,doors}=sequence,actor=matcher(p,ids[0],sections.get(ids[0]).markers);
   if(!storyEntryMarker(actor,captain)||warpMatcher(g.goal,sections.get('1_4').markers)!==doors[3][0]||warpMatcher(g.reciprocal,sections.get('3_5').markers)!==doors[3][1])return null;
   const rooms=ids.slice(0,4).map((id,i)=>{
    const entry=i?doors[i-1][1]:actor,exit=doors[i][0],walk=i?guideReferenceWalk(sections.get(id),1,entry,exit,{portalEndpoints:true}):null,walkSupported=!!(walk?.length>1);
    return {section:id,...(i?{incomingSection:ids[i-1],incomingPortal:portalIdentity(doors[i-1][0]),entry:portalIdentity(entry)}:{sourceObjective:true,storySourceMarker:captain,storySourceCue:true,storyMessage:'Leave the captain’s office by the marked door after getting Cut. Exact interaction start is not verified.'}),exit:i<3?portalIdentity(exit):null,next:i<3?ids[i+1]:null,walkSupported,...(i&&!walkSupported?{storyPortalCue:true,storyMessage:'The next original ship doorway is marked. Exact walking path on this floor is unavailable.'}:{})};
   });
   return {release,from:ids[0],to:ids[3],sourceLeg:false,destinationLeg:rooms[3].walkSupported,partial:rooms.some(r=>!r.walkSupported),ordered:true,rooms,shipReturnJourney:true};
  }catch{return null}
 }
 async function planGuidePortalConnection({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,groupMatcher=root.V5MapNpcCard?.guideRegionalSceneGroupMarkers,areaResolver=root.V5MapNpcCard?.regionalAreaName||((region,name)=>name)}){
  const goal=targets?.goal,prior=targets?.prior;
  if(region==='IPKE'&&johtoBurnedSilverGoal(prior)&&johtoBeastsGoal(goal))return planJohtoBurnedBeasts({client,region,release,directory,targets,signal,matcher,groupMatcher});
  if(region==='IPKE'&&johtoBeastsGoal(prior)&&johtoBurnedTownExit(goal))return planJohtoBurnedReturn({client,region,release,directory,targets,signal,matcher,warpMatcher,groupMatcher});
  if(region==='IPKE'&&johtoStoryGateCorridorGoal(goal)&&prior)return planJohtoStoryGateCorridor({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoIlexCutGoal(prior)&&johtoIlexNorthExit(goal))return planJohtoIlexNorthReturn({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoBugsyGoal(prior)&&johtoSilverGoal(goal))return planJohtoBugsyToSilver({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&johtoSilverGoal(prior)&&johtoIlexExit(goal))return planJohtoSilverToIlex({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoWellReturnGoal(goal,prior))return planJohtoWellReturn({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoKurtGoal(prior)&&johtoSlowpokeExit(goal))return planJohtoKurtToWell({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoSproutReturnGoal(goal,prior))return planJohtoSproutReturn({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoOpeningGoal(prior)&&johtoMotherGoal(goal))return planJohtoMotherReturn({client,region,release,directory,targets,signal,matcher});
  if(region==='BPRE'&&goal?.kind==='exits'&&goal.area==='S.S. Anne'&&goal.id==='handoff:kanto:vermilion-city'&&prior?.id==='hm-cut-12')return planKantoShipReturn({client,region,release,directory,targets,signal,matcher,warpMatcher});
  // 5F Card Key: the documented return through the southern 9F panel
  // establishes an original-map approach, never a measured player position.
  // PokeMMO walkthrough topic 187806 and the original Silph room layout.
  if(region==='BPRE'&&goal?.region==='Kanto'&&goal.area==='Silph Co.'&&goal.kind==='items'&&goal.id==='5f-card-key'&&goal.section==='1_51'&&prior?.kind==='exits'){
   if(!matcher||!warpMatcher||targets.hasPrior!==true||targets.arrival||targets.leagueEntry||prior.id!=='silph-card-panel-back'||prior.routeId!=='kanto:silph-co'||prior.area!==goal.area||prior.region!==goal.region||prior.silphPassage!==true||prior.section!=='1_55'||prior.target!=='1_51'||directory.unit!==1||directory.names['1_55']!=='Silph Co. · 9F'||directory.names['1_51']!=='Silph Co. · 5F'||referenceGroup(directory,'1_55')?.name!=='Silph Co.'||referenceGroup(directory,'1_51')?.name!=='Silph Co.')return null;
   try{
    const [p,q]=await Promise.all([client.section(region,'1_55',release,signal),client.section(region,'1_51',release,signal)]);
    if(signal?.aborted||p.section?.complete_terrain!==true||q.section?.complete_terrain!==true)return null;
    const a=p.section,b=q.section,door=warpMatcher({key:'w1',x:22,z:18,target:'1_51',arrival:[10,20],strictReciprocal:true},a.markers),back=warpMatcher({key:'w3',x:10,z:20,target:'1_55',arrival:[22,18],strictReciprocal:true},b.markers),last=matcher(goal,'1_51',b.markers);
    if(!door||!back||warpMatcher(prior.goal,a.markers)!==door||warpMatcher(prior.reciprocal,b.markers)!==back||!warpHitBox(door,a,directory.names,1)||!warpHitBox(back,b,directory.names,1)||!last||last.key!=='object7'||last.x!==22||last.z!==21||last.nativeItemName!=='Card Key'||last.referenceMapOnly||!pickupApproachMarker(last))return null;
    const path=guideReferenceWalk(b,1,back,last,{portalEndpoints:true});
    return path?.length>1?{release,from:'1_51',to:'1_51',sourceLeg:false,destinationLeg:true,partial:false,back:portalIdentity(back),priorPassageArrival:true}:null;
   }catch{return null;}
  }
  if(!matcher||!goal?.section||!prior?.section||goal.section===prior.section||goal.kind==='rooms'||['exits','rooms'].includes(prior.kind)||goal.area!==prior.area||goal.region!==prior.region)return null;
  if(region==='CPUE'&&solaceonSpec(goal)&&solaceonSpec(prior))return planSolaceonJourney({client,region,release,directory,targets,signal,matcher});
  if(region==='BPEE'&&goal.id==='steel-wing'&&goal.area==='Granite Cave')return planGraniteLetter({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(storyEntrySpec(region,goal))return planStoryEntry({client,region,release,directory,targets,signal,matcher,warpMatcher});
  const from=prior.section,to=goal.section,aGroup=referenceGroup(directory,from),bGroup=referenceGroup(directory,to),unit=directory.unit===1?1:32;
  const kantoLeague=region==='BPRE'&&goal.region==='Kanto'&&goal.area==='Indigo Plateau'&&prior.kind==='trainers'&&goal.kind==='trainers'&&aGroup?.name==='Pokémon League'&&bGroup?.name==='Pokémon League';
  const leagueDoor=kantoLeague&&reviewedKantoLeagueDoors.find(r=>r.sections[0]===from&&r.sections[1]===to&&r.labels[0]===directory.names[from]&&r.labels[1]===directory.names[to]&&r.pair[0]===prior.id&&r.pair[1]===goal.id);
  if(kantoLeague&&!leagueDoor)return null;
  if(!aGroup||!bGroup||aGroup.name!==bGroup.name||(!leagueDoor&&areaResolver(goal.region,aGroup.name)!==goal.area)||!aGroup.ids.includes(to)||!bGroup.ids.includes(from))return null;
  const isExit=goal.kind==='exits';
  const exitSpec=isExit&&reviewedExitLegs.find(r=>r.region===goal.region&&codes[r.region]===region&&r.area===aGroup.name&&r.from===from&&r.to===to&&r.exit===goal.id&&r.labels[0]===directory.names[from]&&r.labels[1]===directory.names[to]&&r.prior.some(([kind,id])=>prior.kind===kind&&prior.id===id));
  if(isExit&&(!exitSpec||targets.exitRelease!==release||!goal.directHandoff||goal.referenceMapOnly))return null;
  try{
   const [p,q]=await Promise.all([client.section(region,from,release,signal),client.section(region,to,release,signal)]);
   if(signal?.aborted)return null;
   const a=p.section,b=q.section,first=matcher(prior,from,a.markers),last=matcher(goal,to,b.markers);
   if(!first||!last||isExit&&(first.referenceMapOnly||last.referenceMapOnly||last.type!=='warp'||!unconditionalGuideDoor(last)||!warpHitBox(last,b,directory.names,unit)))return null;
   const pair=reciprocalGuideDoors(a,b,from,to,directory,unit);if(!pair&&isExit)return null;if(!pair)return await planReviewedCorridor({client,region,release,directory,targets,signal,first,last,source:a,destination:b,from,to,group:aGroup,unit});
   if(exitSpec&&pair.some((m,i)=>m.key!==exitSpec.doors[i][0]||m.x!==exitSpec.doors[i][1]||m.z!==exitSpec.doors[i][2]))return null;
   if(leagueDoor&&pair.some((m,i)=>m.key!==leagueDoor.doors[i][0]||m.x!==leagueDoor.doors[i][1]||m.z!==leagueDoor.doors[i][2]))return null;
   const [door,back]=pair;
   const firstLeg=guideReferenceWalk(a,unit,first,door,{portalEndpoints:true}),secondLeg=guideReferenceWalk(b,unit,back,last,{portalEndpoints:true});
   const sourceLeg=!!firstLeg&&firstLeg.length>1,destinationLeg=!!secondLeg&&secondLeg.length>1;
   if(!sourceLeg&&!destinationLeg)return null;
   return {release,from,to,sourceLeg,destinationLeg,partial:!(sourceLeg&&destinationLeg),door:portalIdentity(door),back:portalIdentity(back)};
  }catch{return null}
 }
 // These exact Goldenrod objectives have source-identified actors in
 // separate buildings. Use the street as a reviewed intermediary, not the
 // entire Radio Tower / city group (which contains unrelated gated floors).
 // The native room label and actor identity must still match the catalog.
 const goldenrodGuideStops=Object.freeze({
  bike:['items','182','o0',1,8,6,328,'Bike Shop owner','Goldenrod City','Bike Shop','referenceGift'],
  radio:['items','112','o2',3,13,12,427,'Radio quiz receptionist','Radio Tower','Radio Tower · 1F','referenceGift'],
  'npc:johto:goldenrod-city:gym-leader-whitney':['trainers','137','o0',1,13,4,354,'Gym Leader Whitney','Goldenrod City',null,'referenceTrainer'],
  squirt:['items','184','o0',1,3,5,325,'Flower shop woman','Goldenrod City','Flower Shop','referenceGift']
 });
 function goldenrodGuideStop(d){
  if(d?.region!=='Johto'||d.area!=='Goldenrod City'||d.expected!=='interaction'||!own(goldenrodGuideStops,d.id))return null;
  const spec=goldenrodGuideStops[d.id];
  return d.kind===spec[0]&&d.section===spec[1]&&d.key===spec[2]&&d.script===spec[3]?spec:null;
 }
 function goldenrodStopDirectory(directory,spec){
  const [,id,,,,,,,group,label]=spec;
  const found=Object.entries(directory.groups||{}).filter(([,ids])=>Array.isArray(ids)&&ids.filter(v=>String(v)===id).length>0);
  if(found.length!==1||found[0][0]!==group||found[0][1].filter(v=>String(v)===id).length!==1)return false;
  return label?directory.names[id]===label:referenceGroup(directory,id)?.name===group;
 }
 function goldenrodStopMarker(d,spec,section,directory,matcher){
  const [,id,key,script,x,z,graphics,label,group,,flag]=spec,m=matcher(d,id,section.markers);
  if(!m||m.type!=='object'||m.key!==key||m.script!==script||m.x!==x||m.z!==z||m.graphics!==graphics||m.referenceLabel!==label||m[flag]!==true||m.referenceCandidate!==true||m.referenceArea!=='Goldenrod City'||m.referenceMapOnly||m.conditional)return null;
  // Standalone Bike/Flower Shop labels are accepted here only for their
  // individually reviewed source markers, not for general map navigation.
  if(spec[9]&&markerReferenceArea('Johto',id,referenceGroup(directory,id),directory.names[id],m,directory)!=='Goldenrod City')return null;
  return m;
 }
 // Original Radio Tower transient lobby roles. Public source metadata
 // (not game assets): pret/pokeheartgold zone_event/109_D23R0101.json,
 // scr_seq_0029_D23R0101.s, constants/sprites.h and constants/flags.h.
 // Whitney waits near quiz and leaves after the Card; guard and Silver
 // belong to the later takeover. Silver's original staging tile is not
 // a current interaction location or a source-backed PokeMMO spawn.
 const goldenrodLobbyActors=Object.freeze({
  whitney:['o7',11,354,15,12,0,0x318,'Whitney'],
  guard:['o6',6,222,23,5,16,0x1bc,'Rocket guard'],
  silver:['o5',0,148,26,25,0,0x1bd,'Rival Silver']
 });
 function goldenrodLobbyActor(directory,region,section,markers,role){
  if(region!=='Johto'||directory.unit!==32||String(section)!=='112'||!Array.isArray(markers)||!own(goldenrodLobbyActors,role)||!goldenrodStopDirectory(directory,goldenrodGuideStops.radio))return null;
  const [key,script,graphics,x,z,movement,flag,label]=goldenrodLobbyActors[role],hits=markers.filter(m=>m?.key===key),m=hits[0];
  return hits.length===1&&m.type==='object'&&m.script===script&&m.graphics===graphics&&m.x===x&&m.z===z&&m.movement===movement&&m.flag===flag&&(!m.referenceCandidate||m.referenceLabel===label)?m:null;
 }
 const goldenrodLobbyWhitney=(directory,region,section,markers)=>goldenrodLobbyActor(directory,region,section,markers,'whitney');
 // The later guard's exact original actor shares the first stair tile.
 // This visual exception does not clear the portal, update progression,
 // or remove the guard from collision/pathfinding metadata.
 function goldenrodGuardAppearance(directory,region,section,view,descriptor,matcher){
  const m=goldenrodLobbyActor(directory,region,section,view?.markers,'guard'),d=descriptor;
  if(!m||d?.region!=='Johto'||d.area!=='Goldenrod Radio Tower'||d.routeId!=='johto:goldenrod-radio-tower'||d.kind!=='exits'||d.id!=='johto-radio-first-up-1'||d.section!=='112'||d.target!=='186'||d.johtoRadioPassage!==true||d.referenceMapOnly!==true||!matcher||directory.names['186']!=='Radio Tower · 2F'||referenceGroup(directory,'186')?.name!=='Radio Tower')return null;
  const w=matcher(d.goal,view.markers);
  if(!w||w.key!=='w1'||w.x!==23||w.z!==5||String(w.target)!=='186'||w.target_warp!==0||!Array.isArray(w.arrival)||w.arrival[0]!==23||w.arrival[1]!==5||!warpHitBox(w,view,directory.names,32))return null;
  // Permit only the independently checked stair under this sprite, not a
  // competing NPC or a second warp on the same tile.
  if(view.markers.some(n=>{if(n===w||n.type!=='warp'||!Number.isSafeInteger(n.x)||!Number.isSafeInteger(n.z))return false;const f=Array.isArray(n.footprint)&&n.footprint.length===2&&n.footprint.every(k=>Number.isSafeInteger(k)&&k>0&&k<=32)?n.footprint:[1,1];return m.x>=n.x&&m.x<n.x+f[0]&&m.z>=n.z&&m.z<n.z+f[1];}))return null;
  return {actor:m,view:{...view,markers:view.markers.filter(n=>n!==w)}};
 }
 // A second raw entrance can be the real story route even if only one
 // pair has enough reciprocal metadata. Do not pick one in that case.
 function uniqueGoldenrodPair(a,b,from,to,directory){
  return a.markers.filter(m=>m.type==='warp'&&String(m.target)===to).length===1&&b.markers.filter(m=>m.type==='warp'&&String(m.target)===from).length===1?reciprocalGuideDoors(a,b,from,to,directory,32,{allowWide:true}):null;
 }
 function goldenrodRadioDoor(pair){
  return pair&&pair[0].key==='w7'&&pair[0].x===342&&pair[0].z===349&&pair[1].key==='w0'&&pair[1].x===2&&pair[1].z===14;
 }
 const goldenrodStreetDirectory=directory=>directory.unit===32&&directory.names['76']==='Goldenrod City'&&referenceGroup(directory,'76')?.name==='Goldenrod City';
 // Prior dialogue locations are original moving-actor references, not
 // verified player coordinates. Hearthome's two independent street doors
 // are static; its Gym puzzle has competing leader-room doors, so stop at
 // the foyer. Vista's elevator is dynamic, never a reciprocal walking route.
 // Sources: pret/pokeplatinum res/field/maps/{contest_hall_lobby,
 // hearthome_city,hearthome_city_gym_entrance_room,vista_lighthouse,
 // vista_lighthouse_elevator}/events.json (original metadata only).
 const sinnohGymApproaches=Object.freeze({
  'npc:sinnoh:hearthome-city:gym-leader-fantina':{area:'Hearthome City',alias:'Contest Hall',priorId:'interaction:sinnoh:hearthome-city:fantina-contest',source:'117',sourceKey:'o10',sourceScript:11,sourceX:22,sourceZ:9,graphics:130,sourceLabel:'Fantina (Contest Hall)',target:'91',leaderKey:'o0',leaderScript:1,city:'86'},
  'npc:sinnoh:sunyshore-city:gym-leader-volkner':{area:'Sunyshore City',alias:'Vista Lighthouse',priorId:'interaction:sinnoh:sunyshore-city:volkner-lighthouse',source:'164',sourceKey:'o2',sourceScript:4,sourceX:6,sourceZ:4,graphics:133,sourceLabel:'Volkner (Vista Lighthouse)',target:'156',leaderKey:'o0',leaderScript:4,manualLift:true}
 });
 function sinnohGymApproachScope(region,release,directory,targets){
  const goal=targets?.goal,prior=targets?.prior,spec=goal&&Object.hasOwn(sinnohGymApproaches,goal.id)?sinnohGymApproaches[goal.id]:null;
  if(region!=='CPUE'||directory?.unit!==32||!validRelease(release)||!spec||targets.hasPrior!==true||targets.lookupOnly||targets.leagueEntry||targets.arrival||targets.navigationArrival||targets.originArea!==spec.alias||targets.originCanonicalArea!==spec.area||!prior||prior.kind!=='npcs'||prior.region!=='Sinnoh'||prior.area!==spec.area||prior.id!==spec.priorId||prior.section!==spec.source||prior.key!==spec.sourceKey||prior.script!==spec.sourceScript||prior.expected!=='interaction'||goal.region!=='Sinnoh'||goal.area!==spec.area||goal.kind!=='trainers'||goal.section!==spec.target||goal.key!==spec.leaderKey||goal.script!==spec.leaderScript||goal.expected!=='interaction')return null;
  const group=referenceGroup(directory,spec.source),gym=referenceGroup(directory,spec.target);
  if(!group||group.name!==spec.alias||!gym||gym.name!==spec.area||directory.groups[group.name].filter(v=>String(v)===spec.source).length!==1||directory.groups[gym.name].filter(v=>String(v)===spec.target).length!==1)return null;
  if(spec.city&&(directory.names[spec.city]!==spec.area||referenceGroup(directory,spec.city)?.name!==spec.area||directory.groups[spec.area].filter(v=>String(v)===spec.city).length!==1))return null;
  return spec;
 }
 function gymApproachCovered(section,m){
  return section?.complete_terrain===true&&Array.isArray(section.bounds)&&section.bounds.length===4&&section.bounds.every(Number.isSafeInteger)&&Array.isArray(section.cells)&&Number.isSafeInteger(m?.x)&&Number.isSafeInteger(m?.z)&&m.x>=section.bounds[0]*32&&m.z>=section.bounds[1]*32&&m.x<section.bounds[2]*32&&m.z<section.bounds[3]*32&&section.cells.some(c=>m.x>=c.x*32&&m.x<(c.x+(c.w||1))*32&&m.z>=c.z*32&&m.z<(c.z+(c.h||1))*32);
 }
 function sinnohGymSourceProof(spec,section,prior,matcher){
  if(!spec||section?.complete_terrain!==true||!Array.isArray(section.markers)||!Array.isArray(section.cells))return null;
  const actor=matcher(prior,spec.source,section.markers);
  if(!actor||actor.type!=='object'||actor.key!==spec.sourceKey||actor.x!==spec.sourceX||actor.z!==spec.sourceZ||actor.script!==spec.sourceScript||actor.graphics!==spec.graphics||actor.referenceCandidate!==true||actor.referenceKind!=='interaction'||actor.referenceNpc!==true||actor.referenceMapOnly!==true||actor.referenceArea!==spec.area||actor.referenceLabel!==spec.sourceLabel||actor.referenceSource!=='https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/'||!gymApproachCovered(section,actor))return null;
  return actor;
 }
 function sinnohGymLiftProof(section){
  if(section?.complete_terrain!==true||!Array.isArray(section.markers)||!Array.isArray(section.cells))return null;
  // Dynamic transfer: only the documented entrance tile, no destination.
  const hits=section.markers.filter(m=>m.type==='warp'&&(m.key==='w0'||m.x===6&&m.z===9)),m=hits[0];
  return hits.length===1&&m.key==='w0'&&m.x===6&&m.z===9&&gymApproachCovered(section,m)?m:null;
 }
 async function planSinnohGymApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const spec=sinnohGymApproachScope(region,release,directory,targets);
  if(!spec||!matcher||!warpMatcher||signal?.aborted)return null;
  try{
   const src=(await client.section(region,spec.source,release,signal)).section;
   if(signal?.aborted||!sinnohGymSourceProof(spec,src,targets.prior,matcher))return null;
   // Keep the last original scene and mark the physical elevator if present.
   // Its dynamic destination is never inferred or drawn as a path.
   if(spec.manualLift)return {release,from:spec.source,to:spec.target,rooms:[{section:spec.source,entry:null,exit:null,next:null,walkSupported:false}],sourceLeg:false,destinationLeg:false,partial:true,cityGymApproach:true,manualLift:true};
   const city=(await client.section(region,spec.city,release,signal)).section;
   if(signal?.aborted||city?.complete_terrain!==true||!Array.isArray(city.markers))return null;
   const match=city.markers.filter(m=>m.type==='warp'&&(m.key==='w8'||m.x===499&&m.z===697)),door=match[0],foyer=String(door?.target??'');
   if(match.length!==1||door.key!=='w8'||door.x!==499||door.z!==697||!validId(foyer)||[spec.source,spec.city,spec.target].includes(foyer)||referenceGroup(directory,foyer)?.name!==spec.area||directory.groups[spec.area].filter(id=>String(id)===foyer).length!==1)return null;
   const foyerSection=(await client.section(region,foyer,release,signal)).section;
   if(signal?.aborted||foyerSection?.complete_terrain!==true||!Array.isArray(foyerSection.markers))return null;
   // Two distinct original puzzle-room exits lead to the leader room. They
   // identify the entrance floor, but neither is selected as a puzzle route.
   const puzzles=foyerSection.markers.filter(m=>m.type==='warp'&&String(m.target)===spec.target);
   if(puzzles.length!==2||!puzzles.some(m=>m.key==='w2'&&m.x===12&&m.z===7)||!puzzles.some(m=>m.key==='w4'&&m.x===11&&m.z===3))return null;
   const ids=[spec.source,spec.city,foyer],sections=[src,city,foyerSection],sides=[[['w0',16,13],['w2',479,691]],[['w8',499,697],['w3',4,8]]];
   const pairs=[];
   for(let i=0;i<2;i++){
    const [a,b]=sides[i],from=sections[i],to=sections[i+1];
    if(from.markers.filter(m=>m.type==='warp'&&String(m.target)===ids[i+1]).length!==1||to.markers.filter(m=>m.type==='warp'&&String(m.target)===ids[i]).length!==1)return null;
    const pair=reciprocalGuideDoors(from,to,ids[i],ids[i+1],directory,32,{allowWide:true});
    if(!pair||pair.some((m,j)=>m.key!==sides[i][j][0]||m.x!==sides[i][j][1]||m.z!==sides[i][j][2]))return null;
    pairs.push(pair);
   }
   const walk=guideReferenceWalk(city,32,pairs[0][1],pairs[1][0],{portalEndpoints:true}),cityWalk=!!walk&&walk.length>1;
   return {release,from:spec.source,to:spec.target,rooms:[{section:spec.source,entry:null,exit:portalIdentity(pairs[0][0],true),next:spec.city,walkSupported:false},{section:spec.city,entry:portalIdentity(pairs[0][1],true),exit:portalIdentity(pairs[1][0],true),next:foyer,walkSupported:cityWalk},{section:foyer,entry:portalIdentity(pairs[1][1],true),exit:null,next:null,walkSupported:false}],sourceLeg:false,destinationLeg:false,partial:true,cityGymApproach:true,foyer};
  }catch{return null}
 }
 // The first Radio Card step must begin on the street (not inside the
 // tower). Without a verified arrival, point at the real reviewed doorway
 // but don't fabricate the player's starting tile or outdoor walking line.
 async function planGoldenrodFirstRadio({client,region,release,directory,targets,signal,matcher,areaResolver}){
  const goal=targets.goal,spec=goldenrodGuideStop(goal),source=targets.navigationArrival;
  if(region!=='IPKE'||goal.id!=='radio'||!spec||targets.hasPrior||targets.prior||targets.originArea||targets.arrival||source&&!['Route 34','Route 35'].includes(source)||!goldenrodStreetDirectory(directory)||!goldenrodStopDirectory(directory,spec))return null;
  const from='76',to=spec[1],unit=32;
  try{
   const [p,q]=await Promise.all([client.section(region,from,release,signal),client.section(region,to,release,signal)]),a=p.section,b=q.section;
   if(signal?.aborted||[a,b].some(v=>v?.complete_terrain!==true||!Array.isArray(v.markers)))return null;
   const last=goldenrodStopMarker(goal,spec,b,directory,matcher),door=uniqueGoldenrodPair(a,b,from,to,directory);
   if(!last||!goldenrodRadioDoor(door))return null;
   let arrival=null;
   if(source&&typeof areaResolver==='function')try{
    const groups=Object.keys(directory.groups||{}).filter(n=>areaResolver('Johto',n)===source),raw=groups.length===1&&directory.groups[groups[0]],ids=Array.isArray(raw)?raw.map(String):null;
    // Load source metadata only when the catalog identifies a small unique
    // group. Ordinary outdoor adjacency without a reciprocal portal is not
    // enough to imply where the player entered the town.
    if(Array.isArray(ids)&&ids.length>0&&ids.length<=10&&new Set(ids).size===ids.length&&ids.every(id=>validId(id)&&referenceGroup(directory,id)?.name===groups[0])){
     const read=await Promise.all(ids.map(id=>client.section(region,id,release,signal)));
     if(!signal?.aborted&&read.every(p=>p.section?.complete_terrain===true&&Array.isArray(p.section.markers))){
      const rawA=read.flatMap((p,i)=>p.section.markers.filter(m=>m.type==='warp'&&String(m.target)===from).map(m=>({section:p.section,id:ids[i]})));
      const rawB=a.markers.filter(m=>m.type==='warp'&&ids.includes(String(m.target)));
      if(rawA.length===1&&rawB.length===1){const pair=uniqueGoldenrodPair(rawA[0].section,a,rawA[0].id,from,directory);if(pair)arrival=pair[1];}
     }
    }
   }catch{/* Keep only the reviewed town doorway if source metadata is unavailable. */}
   if(signal?.aborted)return null;
   const sourceWalk=arrival&&guideReferenceWalk(a,unit,arrival,door[0],{portalEndpoints:true}),destWalk=guideReferenceWalk(b,unit,door[1],last,{portalEndpoints:true});
   const sourceLeg=!!sourceWalk&&sourceWalk.length>1,destinationLeg=!!destWalk&&destWalk.length>1;
   return {release,from,to,rooms:[{section:from,entry:arrival?portalIdentity(arrival,true):null,exit:portalIdentity(door[0],true),next:to,walkSupported:sourceLeg},{section:to,entry:portalIdentity(door[1],true),exit:null,next:null,walkSupported:destinationLeg}],sourceLeg,destinationLeg,partial:!sourceLeg||!destinationLeg,doorwayApproach:true,...(arrival?{navigationArrival:true,arrivalFrom:source}:{})};
  }catch{return null}
 }
 async function planGoldenrodGuideStreet({client,region,release,directory,targets,signal,matcher}){
  const goal=targets.goal,prior=targets.prior,a=goldenrodGuideStop(prior),b=goldenrodGuideStop(goal);
  if(region!=='IPKE'||directory.unit!==32||!a||!b||a===b||targets.hasPrior!==true||targets.originCanonicalArea&&targets.originCanonicalArea!=='Goldenrod City'||targets.originArea&&targets.originArea!=='Goldenrod City'&&targets.originArea!==a[8]||!goldenrodStopDirectory(directory,a)||!goldenrodStopDirectory(directory,b)||!goldenrodStreetDirectory(directory))return null;
  const from=a[1],to=b[1],street='76',ids=[from,street,to],unit=32;
  try{
   const read=await Promise.all(ids.map(id=>client.section(region,id,release,signal)));
   if(signal?.aborted||read.some(p=>p.section?.complete_terrain!==true||!Array.isArray(p.section.markers)))return null;
   const sections=read.map(p=>p.section),first=goldenrodStopMarker(prior,a,sections[0],directory,matcher),last=goldenrodStopMarker(goal,b,sections[2],directory,matcher);
   if(!first||!last)return null;
   const out=uniqueGoldenrodPair(sections[0],sections[1],from,street,directory),into=uniqueGoldenrodPair(sections[1],sections[2],street,to,directory);if(!out||!into)return null;
   const radioPair=a[1]==='112'?[out[1],out[0]]:b[1]==='112'?into:null;
   if(radioPair&&!goldenrodRadioDoor(radioPair))return null;
   const rooms=ids.map((id,i)=>{
    const entry=i===1?out[1]:i===2?into[1]:null,exit=i===0?out[0]:i===1?into[0]:null;
    const points=guideReferenceWalk(sections[i],unit,entry||first,exit||last,{portalEndpoints:true});
    return {section:id,entry:entry?portalIdentity(entry,true):null,exit:exit?portalIdentity(exit,true):null,next:exit?ids[i+1]:null,walkSupported:!!points&&points.length>1};
   });
   return {release,from,to,rooms,sourceLeg:rooms[0].walkSupported,destinationLeg:rooms[2].walkSupported,partial:rooms.some(r=>!r.walkSupported),doorwayApproach:true};
  }catch{return null}
 }
 // When a richer reviewed walk is unavailable, keep the Guide on the
 // previous original room (or its unique outdoor approach) and expose a
 // sequence of exact reciprocal doorways. This is reference navigation,
 // not an inferred story gate, live player position or a verified walk.
 async function planGuideDoorwayApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,areaResolver=root.V5MapNpcCard?.regionalAreaName||((region,name)=>name),roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  const goal=targets?.goal,prior=targets?.prior,to=goal?.section,unit=directory.unit===1?1:32;
  if(region==='IPKE'&&johtoMortyGoal(goal)&&!prior)return planJohtoMortyApproach({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoBugsyGoal(goal)&&!prior)return planJohtoBugsyApproach({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoStoryGateCorridorGoal(goal))return planJohtoStoryGateCorridor({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoWellGruntRoom(goal))return planJohtoWellGruntsEntry({client,region,release,directory,targets,signal,warpMatcher,roomMatcher});
  if(region==='IPKE'&&johtoUnionEntry(targets?.arrival)&&johtoUnionExit(goal))return planJohtoUnionCrossing({client,region,release,directory,targets,signal,warpMatcher});
  if(region==='IPKE'&&johtoVioletGateGoal(targets?.arrival)&&goal?.id==='handoff:johto:sprout-tower')return planJohtoVioletTowerArrival({client,region,release,directory,targets,signal,warpMatcher});
  if(!validRelease(release)||!matcher||!to||targets.lookupOnly||targets.leagueEntry||prior?.kind==='exits'||targets.arrival||codes[goal.region]!==region||signal?.aborted)return null;
  if(region==='IPKE'&&johtoElmDeliveryGoal(goal)&&!prior)return planJohtoElmDeliveryApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&johtoVioletGateGoal(goal))return planJohtoVioletGate({client,region,release,directory,targets,signal,warpMatcher});
  if(goal.kind==='exits'&&(!prior||targets.exitRelease!==release||!goal.directHandoff||goal.referenceMapOnly))return null;
  if(region==='IPKE'&&!prior&&goal.id==='radio'&&goldenrodGuideStop(goal))return planGoldenrodFirstRadio({client,region,release,directory,targets,signal,matcher,areaResolver});
  if(region==='IPKE'&&goldenrodGuideStop(prior)&&goldenrodGuideStop(goal)&&prior.section!==to)
   return planGoldenrodGuideStreet({client,region,release,directory,targets,signal,matcher});
  if(region==='CPUE'&&goal?.id&&Object.hasOwn(sinnohGymApproaches,goal.id)&&prior?.id===sinnohGymApproaches[goal.id].priorId)
   return planSinnohGymApproach({client,region,release,directory,targets,signal,matcher,warpMatcher});
  const group=referenceGroup(directory,to);
  const gated=g=>/League|Silph Co\.|Rocket Hideout|Ice Path|Solaceon Ruins|Victory Road|Distortion World/i.test(g.name);
  // Cycle Shop is an independently named physical group, not a general
  // Eterna alias. Only the exact prior Jupiter entrance reference and
  // canonical source-listed Bicycle objective may use this scoped bridge.
  const cycleShop=region==='CPUE'&&goal.region==='Sinnoh'&&goal.area==='Eterna City'&&goal.kind==='items'&&goal.id==='bike'&&to==='71'&&goal.key==='o0'&&goal.script===1&&goal.expected==='interaction'&&group?.name==='Cycle Shop'&&directory.names[to]==='Cycle Shop · section 71'&&
   prior?.kind==='rooms'&&prior.id==='eterna-jupiter-entrance-reference'&&prior.section==='72'&&prior.group==='T.G. Eterna Building'&&prior.area==='Eterna City'&&prior.region==='Sinnoh';
  if(!group||(!cycleShop&&areaResolver(goal.region,group.name)!==goal.area)||gated(group))return null;
  if(goal.kind==='rooms'&&guideRoomSection(directory,goal,roomMatcher)!==to)return null;
  const origin=targets.originArea,canonicalOrigin=targets.originCanonicalArea||origin;
  let sourceGroup=group;
  if(!prior&&origin&&origin!==goal.area){
   const groups=Object.keys(directory.groups||{}).filter(k=>areaResolver(goal.region,k)===canonicalOrigin);
   if(groups.length!==1||!directory.groups[groups[0]]?.length)return null;
   sourceGroup={name:groups[0],ids:[...new Set(directory.groups[groups[0]].map(String).filter(id=>validId(id)&&own(directory.names,id)))]};
   if(sourceGroup.ids.some(id=>referenceGroup(directory,id)?.name!==sourceGroup.name))return null;
   if(gated(sourceGroup))return null;
  }
  if(prior){
   const priorGroup=referenceGroup(directory,prior.section),canonicalSource=canonicalOrigin||goal.area;
   if(prior.area!==canonicalSource||prior.region!==goal.region||!priorGroup||areaResolver(goal.region,priorGroup.name)!==canonicalSource||gated(priorGroup)||prior.kind==='rooms'&&guideRoomSection(directory,prior,roomMatcher)!==prior.section)return null;
   // An alias reference must resolve to its exact physical group unless the
   // origin was the canonical area name itself.
   if(origin&&origin!==canonicalSource&&origin!==priorGroup.name)return null;
   // The prior area's exact recorded original group (rather than an assumed
   // unique outdoor group) starts the route.
   sourceGroup=priorGroup;
  }
  if(!prior&&targets.hasPrior&&!origin)return null;
  const bases=sourceGroup.ids.filter(id=>id!==to&&directory.names[id]===sourceGroup.name),from=prior?.section||(bases.length===1?bases[0]:null);
  if(!from||from===to||!sourceGroup.ids.includes(from))return null;
  // The exact canonical outdoor group may be distinct from both buildings.
  // Include only its unambiguous original members and keep the existing
  // bounded reciprocal search; never infer a connector from alias names.
  let transit=[];
  if(sourceGroup.name!==group.name&&(!canonicalOrigin||canonicalOrigin===goal.area)&&own(directory.groups||{},goal.area)){
   const raw=directory.groups[goal.area];
   if(!Array.isArray(raw)||!raw.length)return null;
   const ids=[...new Set(raw.map(String))];
   if(ids.some(i=>!validId(i)||!own(directory.names,i)||referenceGroup(directory,i)?.name!==goal.area))return null;
   if(gated({name:goal.area}))return null;
   transit=ids;
  }
  const nodes=[...new Set([...sourceGroup.ids,...transit,...group.ids])];
  try{
   const sections=new Map();
   const load=async id=>{const p=await client.section(region,id,release,signal),v=p.section;if(v?.complete_terrain!==true||!Array.isArray(v.markers))return false;sections.set(id,v);return true};
   if(!(await Promise.all([load(from),load(to)])).every(Boolean)||signal?.aborted)return null;
   const first=prior&&prior.kind!=='rooms'?matcher(prior,from,sections.get(from).markers):null,last=goal.kind!=='rooms'?matcher(goal,to,sections.get(to).markers):null;
   if(prior&&prior.kind!=='rooms'&&!first||goal.kind!=='rooms'&&!last||goal.kind==='exits'&&(!unconditionalGuideDoor(last)||!warpHitBox(last,sections.get(to),directory.names,unit)))return null;
   if(cycleShop&&(!last||last.type!=='object'||last.referenceGift!==true||last.referenceLabel!=='Cycle shop owner'||last.graphics!==15||markerReferenceArea(goal.region,to,group,directory.names[to],last,directory)!==goal.area))return null;
   const edge=(a,b)=>reciprocalGuideDoors(sections.get(a),sections.get(b),a,b,directory,unit,{allowWide:true});
   const direct=edge(from,to);
   let chain=direct?[{from,to,pair:direct}]:null;
   if(!chain){
    // Metadata only, strictly bounded. Never download an entire regional map
    // for a single objective and never route around unanalyzed rooms.
    if(nodes.length>12)return null;
    if(!(await Promise.all(nodes.filter(id=>!sections.has(id)).map(load))).every(Boolean)||signal?.aborted)return null;
    chain=guideArrivalReferences?.uniqueDoorChain(nodes,from,to,edge);
   }
   if(!chain?.length)return null;
   const ids=[from,...chain.map(r=>r.to)],rooms=ids.map((id,i)=>{
    const entry=i?chain[i-1].pair[1]:null,exit=i<chain.length?chain[i].pair[0]:null;
    const walk=guideReferenceWalk(sections.get(id),unit,entry||first,exit||last,{portalEndpoints:true});
    return {section:id,entry:entry?portalIdentity(entry,true):null,exit:exit?portalIdentity(exit,true):null,next:exit?ids[i+1]:null,walkSupported:!!walk&&walk.length>1};
   });
   return {release,from,to,rooms,sourceLeg:rooms[0].walkSupported,destinationLeg:rooms.at(-1).walkSupported,partial:rooms.some(r=>!r.walkSupported),doorwayApproach:true};
  }catch{return null}
 }
 // A player-selected ordinary handoff is allowed to suggest the original
 // destination entrance only after reading both exact current catalog groups.
 // Unlike a portal chain to a building, begin on the destination side;
 // the player has already chosen to open the next area. No arrival is
 // inferred if multiple doors, unknown sections or story gates compete.
 async function planRegionalNavigationArrival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,areaResolver=root.V5MapNpcCard?.regionalAreaName||((region,name)=>name),roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  const goal=targets?.goal,to=goal?.section,source=targets?.navigationArrival,unit=directory.unit===1?1:32;
  if(!validRelease(release)||!matcher||!to||!source||targets.prior||targets.hasPrior||targets.lookupOnly||targets.arrival||targets.leagueEntry||codes[goal.region]!==region||signal?.aborted)return null;
  if(region==='BPRE'&&source==='Celadon City'&&goal.id==='npc:kanto:rocket-game-corner:team-rocket-grunt-1')return planKantoCornerGrunt({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&source==='Route 29'&&johtoElmDeliveryGoal(goal))return planJohtoElmDeliveryApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&source==='Route 37'&&johtoTheaterRocketGoal(goal))return planJohtoTheaterApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&source==='Burned Tower'&&johtoMortyGoal(goal))return planJohtoMortyApproach({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&source==='Olivine City'&&johtoLighthouseGoal(goal))return planJohtoLighthouseAscent({client,region,release,directory,targets,signal});
  if(region==='IPKE'&&source==='Ecruteak City'&&johtoBurnedSilverGoal(goal))return planJohtoBurnedRivalArrival({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&johtoStoryGateCorridorGoal(goal))return planJohtoStoryGateCorridor({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&source==='National Park'&&johtoSudowoodoGoal(goal))return planJohtoSudowoodoArrival({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&source==='Azalea Town'&&johtoIlexCutGoal(goal))return planJohtoIlexPuzzleArrival({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&source==='Azalea Town'&&johtoWellGruntRoom(goal))return planJohtoWellGruntsEntry({client,region,release,directory,targets,signal,warpMatcher,roomMatcher});
  if(region==='IPKE'&&source==='Route 32'&&johtoUnionExit(goal))return planJohtoUnionCrossing({client,region,release,directory,targets,signal,warpMatcher});
  if(region==='IPKE'&&source==='Route 33'&&johtoKurtGoal(goal))return planJohtoKurtApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&source==='Route 30'&&johtoVioletGateGoal(goal))return planJohtoVioletGate({client,region,release,directory,targets,signal,warpMatcher});
  if(region==='IPKE'&&source==='Sprout Tower'&&johtoFalknerGoal(goal))return planJohtoFalknerApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&source==='Route 31'&&goal.id==='handoff:johto:sprout-tower')return planJohtoVioletTowerArrival({client,region,release,directory,targets,signal,warpMatcher});
  if(region==='IPKE'&&source==='Cherrygrove City'&&johtoEggGoal(goal))return planJohtoEggApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&goal.id==='radio'&&goldenrodGuideStop(goal))return planGoldenrodFirstRadio({client,region,release,directory,targets,signal,matcher,areaResolver});
  if(goal.kind==='exits'&&(targets.exitRelease!==release||!goal.directHandoff||goal.referenceMapOnly))return null;
  if(goal.kind==='rooms'&&guideRoomSection(directory,goal,roomMatcher)!==to)return null;
  const destination=referenceGroup(directory,to);
  const names=Object.keys(directory.groups||{}).filter(n=>areaResolver(goal.region,n)===source);
  if(!destination||areaResolver(goal.region,destination.name)!==goal.area||names.length!==1||names[0]===destination.name||!Array.isArray(directory.groups[names[0]]))return null;
  const ids=[...new Set(directory.groups[names[0]].map(String).filter(id=>validId(id)&&own(directory.names,id)))],nodes=[...new Set([...ids,...destination.ids])];
  if(!ids.length||nodes.length>12||nodes.length!==ids.length+destination.ids.length||ids.some(id=>referenceGroup(directory,id)?.name!==names[0])||destination.ids.some(id=>referenceGroup(directory,id)?.name!==destination.name))return null;
  // Do not infer routes through the puzzle/story-gated complexes.
  if([names[0],destination.name].some(n=>/League|Silph Co\.|Rocket Hideout|Ice Path|Solaceon Ruins|Victory Road|Distortion World/i.test(n)))return null;
  try{
   const read=await Promise.all(nodes.map(id=>client.section(region,id,release,signal)));
   if(signal?.aborted||read.some(p=>p.section?.complete_terrain!==true||!Array.isArray(p.section.markers)))return null;
   const sections=new Map(nodes.map((id,i)=>[id,read[i].section])),edge=(a,b)=>reciprocalGuideDoors(sections.get(a),sections.get(b),a,b,directory,unit);
   const crossings=[],destIds=new Set(destination.ids),sourceIds=new Set(ids);
   // Another raw cross-group transition may be the actual entrance even
   // when its reciprocal evidence is stale or conditional. Do not select
   // a single validated door while silently ignoring a competing one.
   const crossMarkers=(group,other)=>group.reduce((n,id)=>n+sections.get(id).markers.filter(m=>m?.type==='warp'&&other.has(String(m.target))).length,0);
   if(crossMarkers(ids,destIds)!==1||crossMarkers(destination.ids,sourceIds)!==1)return null;
   for(const a of ids)for(const b of destination.ids){const pair=edge(a,b);if(pair)crossings.push({a,b,pair});}
   if(crossings.length!==1)return null;
   const entry=crossings[0],from=entry.b,last=goal.kind==='rooms'?null:matcher(goal,to,sections.get(to).markers);
   if(goal.kind!=='rooms'&&!last||goal.kind==='exits'&&(!unconditionalGuideDoor(last)||!warpHitBox(last,sections.get(to),directory.names,unit)))return null;
   const chain=from===to?[]:guideArrivalReferences?.uniqueDoorChain(destination.ids,from,to,edge);
   const floors=chain?[from,...chain.map(r=>r.to)]:[from];
   const rooms=floors.map((id,i)=>{
    const incoming=i?chain[i-1].pair[1]:entry.pair[1],outgoing=chain&&i<chain.length?chain[i].pair[0]:null;
    const points=guideReferenceWalk(sections.get(id),unit,incoming,outgoing||(id===to?last:null),{portalEndpoints:true});
    return {section:id,entry:portalIdentity(incoming),exit:outgoing?portalIdentity(outgoing):null,next:outgoing?floors[i+1]:null,walkSupported:!!points&&points.length>1};
   });
   return {release,from,to,rooms,sourceLeg:rooms[0].walkSupported,destinationLeg:rooms.at(-1).section===to&&rooms.at(-1).walkSupported,partial:!chain||rooms.some(r=>!r.walkSupported),doorwayApproach:true,navigationArrival:true,arrivalFrom:source};
  }catch{return null}
 }
 // Original named entrance floors and corridors are not always labeled with
 // exactly the area name. These source-reviewed exceptions are scoped by
 // exact objective, region, directory group, room names and reciprocal tiles.
 // A conditional/puzzle entrance is deliberately not inferred.
 const reviewedFirstEntrances=Object.freeze([{"region":"IPKE","area":"Lighthouse","source":"115","target":"220","labels":["Lighthouse · 1F","Lighthouse · 2F"],"doors":[["w2",2,3],["w0",5,3]],"goals":[["trainers","npc:johto:glitter-lighthouse:gentleman-alfred"],["trainers","npc:johto:glitter-lighthouse:sailor-huey"]]},{"region":"BPEE","area":"Mt. Pyre","source":"24_15","target":"24_21","labels":["Mt. Pyre · 1F","Mt. Pyre · Exterior"],"doors":[["w1",3,6],["w0",10,42]],"goals":[["items","lower-exterior-approach-tm-guard-swap-2"]]},{"region":"BPEE","area":"Artisan Cave","source":"24_100","target":"24_99","labels":["Artisan Cave · 1F","Artisan Cave · B1F"],"doors":[["w1",6,5],["w1",38,5]],"goals":[["items","iron-b1f"],["items","protein-b1f"]]},{"region":"CPUE","area":"Old Chateau","source":"295","target":"296","labels":["Old Chateau · section 295","Old Chateau · Dining area"],"doors":[["w2",9,5],["w0",19,11]],"goals":[["items","honey"],["items","rare-candy"]]},{"region":"BPEE","area":"Abandoned Ship","source":"24_54","target":"24_63","labels":["Abandoned Ship · Deck","Abandoned Ship · Captain’s office"],"doors":[["w4",12,5],["w0",7,6]],"goals":[["items","captain-s-office-storage-key-1"]]},{"region":"BPRE","area":"S.S. Anne","source":"1_5","target":"1_8","labels":["S.S. Anne · 1F corridor","S.S. Anne · B1F corridor"],"doors":[["w5",28,17],["w0",19,3]],"goals":[["items","super-potion-2"]]},{"region":"BPRE","area":"S.S. Anne","source":"1_5","target":"1_10","labels":["S.S. Anne · 1F corridor","S.S. Anne · Kitchen"],"doors":[["w1",2,18],["w0",7,1]],"goals":[["items","great-ball-6"],["items","pecha-berry-7"],["items","cheri-berry-8"],["items","chesto-berry-9"]]},{"region":"BPRE","area":"S.S. Anne","source":"1_5","target":"1_13","labels":["S.S. Anne · 1F corridor","S.S. Anne · 1F room 2"],"doors":[["w7",8,10],["w0",2,1]],"goals":[["items","tm-submission-1"],["trainers","npc:kanto:s-s-anne:youngster-tyler-1"]]},{"region":"BPRE","area":"S.S. Anne","source":"1_5","target":"1_16","labels":["S.S. Anne · 1F corridor","S.S. Anne · 1F room 5"],"doors":[["w10",17,10],["w0",2,1]],"goals":[["trainers","npc:kanto:s-s-anne:gentleman-arthur-3"]]},{"region":"BPRE","area":"S.S. Anne","source":"1_5","target":"1_17","labels":["S.S. Anne · 1F corridor","S.S. Anne · 1F room 7"],"doors":[["w11",23,10],["w0",2,1]],"goals":[["trainers","npc:kanto:s-s-anne:gentleman-thomas-4"]]}]);
 // Only these reviewed original arrival doors have an independently
 // source-linked objective and a supported local collision approach.
 const guideArrivalReferences=typeof module==='object'&&module.exports?require('./v5-guide-arrival-references.js'):root.V5GuideArrivalReferences;
 function guideArrivalCandidate(region,fromArea,id,goal){
  return guideArrivalReferences?.candidate(region,fromArea,id,goal)??null;
 }
 async function planGuideArrivalConnection({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,areaResolver=root.V5MapNpcCard?.regionalAreaName||((region,name)=>name)}){
  const goal=targets?.goal,arrival=targets?.arrival,unit=directory.unit===1?1:32;
  if(region==='IPKE'&&johtoMortyGoal(goal)&&johtoBurnedTownExit(arrival))return planJohtoMortyApproach({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoIlexCutGoal(goal)&&johtoIlexExit(arrival))return planJohtoIlexPuzzleArrival({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoBugsyGoal(goal)&&johtoWellTownExit(arrival))return planJohtoBugsyApproach({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='IPKE'&&johtoFalknerGoal(goal)&&arrival?.id==='handoff:johto:violet-city')return planJohtoFalknerApproach({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(!matcher||!warpMatcher||!goal?.section||!arrival||arrival.kind!=='exits'||arrival.referenceMapOnly||targets.prior||['exits','rooms'].includes(goal.kind)||goal.region!==arrival.region||codes[goal.region]!==region||String(arrival.target)!==goal.section||goal.area===arrival.area)return null;
  const candidate=guideArrivalCandidate(goal.region,arrival.area,arrival.id,goal),spec=candidate?.from===arrival.section?candidate:null;
  const from=arrival.section,to=goal.section,a=referenceGroup(directory,from),b=referenceGroup(directory,to);
  if(!spec||!a||!b||a.name===b.name||a.ids.includes(to)||b.ids.includes(from)||(spec.sourceGroup?a.name!==spec.sourceGroup:areaResolver(goal.region,a.name)!==arrival.area)||areaResolver(goal.region,b.name)!==goal.area||directory.names[from]!==spec.labels[0]||directory.names[to]!==spec.labels[1])return null;
  try{
   const [p,q]=await Promise.all([client.section(region,from,release,signal),client.section(region,to,release,signal)]);
   if(signal?.aborted)return null;
   const first=p.section,last=q.section;
   const door=warpMatcher({...arrival.goal,strictReciprocal:true},first.markers),back=warpMatcher({...arrival.reciprocal,strictReciprocal:true},last.markers);
   // Unlike an inferred corridor, the crossing registry names one exact
   // reviewed door in both directions. Other entrances into the same area
   // are allowed, but a competing warp on either chosen tile is not.
   const uniqueTile=(m,s)=>s.markers.filter(n=>n.type==='warp'&&n.x===m.x&&n.z===m.z).length===1;
   if(!door||!back||!unconditionalGuideDoor(door)||!unconditionalGuideDoor(back)||String(door.target)!==to||String(back.target)!==from||door.arrival[0]!==back.x||door.arrival[1]!==back.z||back.arrival[0]!==door.x||back.arrival[1]!==door.z||!uniqueTile(door,first)||!uniqueTile(back,last)||!warpHitBox(door,first,directory.names,unit)||!warpHitBox(back,last,directory.names,unit))return null;
   const target=matcher(goal,to,last.markers);
   // New source-linked arrivals require complete sections on both sides.
   // A gift or trainer gets a walking approach only for an exact stationary
   // original actor with a validated facing. Moving/unknown actors retain
   // their existing map reference or sprite, never an arrival-specific walk.
   if(spec.strictNative===true){
    if(!validRelease(release)||directory.unit!==32||first.complete_terrain!==true||last.complete_terrain!==true||!target)return null;
    if(goal.expected==='interaction'){
     // These additions are HGSS/Platinum only. The exact numeric native
     // movement mode and recorded direction must agree with the marker's
     // source-linked fixed-facing annotation, rather than trusting a label.
     const facing=Number.isInteger(target.movement)?({14:'north',15:'south',16:'west',17:'east'})[target.movement]:null;
     if(!facing||target.nativeFacingMode!=='fixed movement type'||target.nativeInitialFacing!==facing||target.nativeRecordedFacing!==facing)return null;
    }
   }
   const walk=guideReferenceWalk(last,unit,back,target,{portalEndpoints:true});
   if(!walk||walk.length<2)return null;
   return {release,from,to,back:portalIdentity(back),fromArea:arrival.area};
  }catch{return null}
 }
 // A newly started Sinnoh League attempt can use only the original local
 // Aaron-room approach. The lift itself is not a walking segment.
 async function planAaronEntry({client,region,release,directory,targets,signal,matcher}){
  const goal=targets.goal,group=referenceGroup(directory,'177');
  if(region!=='CPUE'||directory.unit!==32||goal.region!=='Sinnoh'||goal.area!=='Pokémon League'||goal.section!=='177'||goal.kind!=='trainers'||goal.id!=='npc:sinnoh:pokemon-league:elite-four-aaron'||targets.prior||targets.arrival||!group||group.name!=='Pokémon League'||!['175','176','177'].every(id=>group.ids.includes(id))||directory.names['175']!=='Pokémon League · North Pokémon Center 1F'||directory.names['176']!=='Pokémon League · Elevator to Aaron'||directory.names['177']!=='Pokémon League · Aaron room')return null;
  try{
   const [p,q,r]=await Promise.all(['175','176','177'].map(id=>client.section(region,id,release,signal)));
   if(signal?.aborted||![p,q,r].every(x=>x.section?.complete_terrain===true))return null;
   const a=p.section,b=q.section,c=r.section;
   const pair1=reciprocalGuideDoors(a,b,'175','176',directory,32),pair2=reciprocalGuideDoors(b,c,'176','177',directory,32);
   const exact=(pair,expected)=>pair&&pair.every((m,i)=>m.key===expected[i][0]&&m.x===expected[i][1]&&m.z===expected[i][2]&&m.arrival[0]===expected[1-i][1]&&m.arrival[1]===expected[1-i][2]);
   if(!exact(pair1,[['w0',11,2],['w1',4,15]])||!exact(pair2,[['w0',4,2],['w1',8,11]]))return null;
   // Original events and script: https://github.com/pret/pokeplatinum/tree/main/res/field/maps/pokemon_league_elevator_to_aaron_room
   const triggers=b.markers.filter(m=>m.key==='c0'||m.type==='coordinate'&&m.x===4&&m.z===11);
   if(triggers.length!==1)return null;const t=triggers[0];
   if(t.key!=='c0'||t.type!=='coordinate'||t.x!==4||t.z!==11||t.width!==1||t.length!==1||t.script!==3||t.variable!==16384||t.value!==0)return null;
   const back=pair2[1],last=matcher(goal,'177',c.markers),walk=guideReferenceWalk(c,32,back,last,{portalEndpoints:true});
   if(!walk||walk.length<2)return null;
   return {release,to:'177',from:'176',back:portalIdentity(back),leagueEntry:true};
  }catch{return null}
 }
 // The PokeMMO walkthrough describes the six correct stairways and the
 // northeast Defog ball; the exact original event endpoints and each local
 // walking segment must also agree. No current spawn or path outside is inferred.
 // https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/
 // https://forums.pokemmo.com/index.php?/topic/188874-all-pokemmo-plates-and-where-to-find-them/
 const solaceonEntrance=Object.freeze({
  sections:['433','226','229','231','237','239','238','240'],
  doors:[[['w8',595,655],['w0',5,11]],[['w1',6,3],['w0',4,3]],[['w1',4,10],['w0',6,10]],[['w1',6,3],['w1',4,10]],[['w0',4,3],['w1',6,3]],[['w0',2,3],['w1',6,3]],[['w2',4,10],['w0',8,3]]]
 });
 // Only the three documented one-stair dead ends join this reviewed tree;
 // unknown rooms, the Maniac Tunnel reward, and roaming trainer paths do not.
 const solaceonEdges=Object.freeze([...solaceonEntrance.doors.map((doors,i)=>({from:solaceonEntrance.sections[i],to:solaceonEntrance.sections[i+1],doors})),
  {from:'226',to:'228',doors:[['w3',4,3],['w0',5,3]]},
  {from:'231',to:'236',doors:[['w3',4,10],['w0',5,3]]},
  {from:'239',to:'515',doors:[['w3',6,10],['w0',2,3]]}
 ]);
 const solaceonTargets=Object.freeze({
  'hm-defog':['240','o3',7098,6,7,'item',87],
  'mind-plate':['240','o0',7095,4,9,'item',87],
  nugget:['240','o2',7097,4,7,'item',87],
  potion:['240','o1',7096,6,9,'item',87],
  'fire-stone':['228','b0',8036,3,3,'hidden',null],
  'water-stone':['236','b0',8037,3,3,'hidden',null],
  'thunder-stone':['515','b0',8038,4,3,'hidden',null],
  'green-shard':['229','o0',1,4,6,'interaction',20]
 });
 function solaceonSpec(d){
  const r=d?.kind==='items'&&d.area==='Solaceon Ruins'&&d.region==='Sinnoh'&&own(solaceonTargets,d.id)?solaceonTargets[d.id]:null;
  return r&&d.section===r[0]&&d.key===r[1]&&d.script===r[2]&&d.expected===r[5]?r:null;
 }
 function solaceonRoute(from,to){
  function walk(id,seen){
   if(id===to)return [[]];
   const hits=[];
   for(const e of solaceonEdges){
    const forward=e.from===id?true:e.to===id?false:null;
    if(forward===null)continue;const next=forward?e.to:e.from;
    if(seen.has(next))continue;
    const edge={from:id,to:next,doors:forward?e.doors:[e.doors[1],e.doors[0]]};
    for(const tail of walk(next,new Set([...seen,next])))hits.push([edge,...tail]);
   }
   return hits;
  }
  const paths=walk(from,new Set([from]));return paths.length===1?paths[0]:null;
 }
 async function planSolaceonJourney({client,region,release,directory,targets,signal,matcher}){
  const goal=targets.goal,prior=targets.prior,firstVisit=!prior,gSpec=solaceonSpec(goal),pSpec=prior?solaceonSpec(prior):null;
  if(!validRelease(release)||region!=='CPUE'||directory.unit!==32||!gSpec||prior&&!pSpec||targets.arrival||targets.leagueEntry||firstVisit&&targets.hasPrior||goal.id==='green-shard'&&(firstVisit||pSpec?.[0]!=='240')||prior?.id==='green-shard')return null;
  const path=solaceonRoute(firstVisit?'433':pSpec[0],gSpec[0]);if(!path?.length)return null;
  const ids=[path[0].from,...path.map(x=>x.to)];
  if(!ids.every(id=>{const g=referenceGroup(directory,id);return id==='433'?g?.name==='Solaceon Town'&&directory.names[id]==='Solaceon Town':g?.name==='Solaceon Ruins'&&directory.names[id]==='Solaceon Ruins · section '+id;}))return null;
  function exact(d,r,s){
   const m=matcher(d,r[0],s.markers);
   if(!m||m.key!==r[1]||m.script!==r[2]||m.x!==r[3]||m.z!==r[4]||m.type!==(r[5]==='hidden'?'background':'object')||r[6]!==null&&m.graphics!==r[6])return null;
   // The moving gift actor is an original reference only. Never infer its
   // interaction point. Physical pickup records must not be map-only.
   return r[5]==='interaction'?m.referenceMapOnly===true&&m.referenceGift===true?m:null:m.referenceMapOnly?null:m;
  }
  try{
   const sections=[];
   for(let i=0;i<ids.length;i+=3){
    const p=await Promise.all(ids.slice(i,i+3).map(id=>client.section(region,id,release,signal)));
    if(signal?.aborted||!p.every(x=>x.section?.complete_terrain===true))return null;
    sections.push(...p.map(x=>x.section));
   }
   const doors=[];
   for(let i=0;i<path.length;i++){
    const pair=reciprocalGuideDoors(sections[i],sections[i+1],ids[i],ids[i+1],directory,32),expected=path[i].doors;
    if(!pair||pair.some((m,j)=>m.key!==expected[j][0]||m.x!==expected[j][1]||m.z!==expected[j][2]||m.arrival[0]!==expected[1-j][1]||m.arrival[1]!==expected[1-j][2]))return null;
    doors.push(pair);
   }
   const first=prior?exact(prior,pSpec,sections[0]):null,last=exact(goal,gSpec,sections.at(-1));
   if(prior&&!first||!last)return null;
   const rooms=[];
   for(let i=firstVisit?1:0;i<ids.length;i++){
    const entry=i?doors[i-1][1]:null,exit=i<ids.length-1?doors[i][0]:null,movingLast=!exit&&goal.id==='green-shard';
    const walk=movingLast?null:guideReferenceWalk(sections[i],32,entry||first,exit||last,{portalEndpoints:true});
    // A stone in a tiny dead end shares the same adjacent original approach
    // tile as its stair. Show the exact pin but never invent a nonzero line.
    const adjacent=walk?.length===1&&(!entry&&pSpec?.[5]==='hidden'||!exit&&gSpec[5]==='hidden');
    // The adjacent stairs in precisely these two rooms also share a single
    // original approach point. A one-point path is a portal cue, not a line.
    const adjacentStairs=walk?.length===1&&entry&&exit&&((ids[i]==='226'&&[entry.key,exit.key].sort().join('|')==='w1|w3')||(ids[i]==='231'&&[entry.key,exit.key].sort().join('|')==='w0|w3'));
    if(!movingLast&&!adjacent&&!adjacentStairs&&(!walk||walk.length<2))return null;
    rooms.push({section:ids[i],entry:entry?portalIdentity(entry):null,exit:exit?portalIdentity(exit):null,next:exit?ids[i+1]:null,walkSupported:!movingLast&&!adjacent&&!adjacentStairs,...(adjacent?{adjacentInteraction:true}:{}),...(adjacentStairs?{adjacentStairs:true}:{}),...(movingLast?{movingLast:true}:{})});
   }
   return {release,from:rooms[0].section,to:gSpec[0],sourceLeg:true,destinationLeg:goal.id!=='green-shard',partial:goal.id==='green-shard',...(firstVisit?{entranceCorridor:true}:{}),rooms};
  }catch{return null}
 }
 // First objective in a uniquely connected room: show a route from its
 // documented original main-section entrance, not an inferred player tile.
 // First-start-only original Pallet home route. PokeMMO walkthrough topic
 // 76529 identifies the stairs, exit and north-grass Oak event. Original
 // FireRed textual map metadata: pret/pokefirered data/maps/map_groups.json,
 // PalletTown_PlayersHouse_2F/map.json, PalletTown_PlayersHouse_1F/map.json,
 // and PalletTown/map.json. No current spawn or scripted escort is a walk.
 const kantoOpeningIds=Object.freeze(['4_1','4_0','3_0']);
 const kantoOpeningDoors=Object.freeze([
  [['w0',10,2,2],['w2',10,2,0]],
  [['w1',4,8,0],['w0',6,7,1]]
 ]);
 const kantoOakActor=Object.freeze({key:'object2',x:10,z:8,script:'unresolved',graphics:71,label:'Professor Oak (starter scene)',role:'referenceNpc',mapOnly:true,source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'});
 const kantoOakTriggers=Object.freeze([[12,1],[13,1]]);
 function kantoOpeningGoal(goal){
  return goal?.region==='Kanto'&&goal.area==='Pallet Town'&&goal.kind==='npcs'&&goal.id==='interaction:kanto:pallet-town:oak-starter-approach'&&goal.section==='3_0'&&goal.key===kantoOakActor.key&&goal.script===kantoOakActor.script&&goal.expected==='interaction';
 }
 function kantoOpeningScope(region,release,directory,targets){
  if(region!=='BPRE'||directory?.unit!==1||!validRelease(release)||targets?.kantoOpening!==true||targets.hasPrior!==false||targets.prior||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||targets.lookupOnly||!kantoOpeningGoal(targets.goal))return false;
  const members=directory.groups?.['Pallet Town'];
  return Array.isArray(members)&&directory.names?.['3_0']==='Pallet Town'&&new Set(kantoOpeningIds.map(id=>directory.names[id])).size===3&&kantoOpeningIds.every(id=>members.filter(x=>String(x)===id).length===1&&referenceGroup(directory,id)?.name==='Pallet Town');
 }
 function kantoOpeningPortalPair(a,b,index,directory){
  if(a?.complete_terrain!==true||b?.complete_terrain!==true||!Array.isArray(a.markers)||!Array.isArray(b.markers))return null;
  const from=kantoOpeningIds[index],to=kantoOpeningIds[index+1],pair=reciprocalGuideDoors(a,b,from,to,directory,1),spec=kantoOpeningDoors[index];
  return pair&&pair.every((m,i)=>{
   const [key,x,z,targetWarp]=spec[i],room=i?b:a;
   return m.key===key&&m.x===x&&m.z===z&&(m.target_warp===undefined||String(m.target_warp)===String(targetWarp))&&room.markers.filter(n=>n.type==='warp'&&n.x===x&&n.z===z).length===1;
  })?pair:null;
 }
 function coveredOriginalTile(section,x,z,unit=1){
  if(![1,32].includes(unit)||section?.complete_terrain!==true||!Array.isArray(section.bounds)||section.bounds.length!==4||section.bounds.some(n=>!Number.isSafeInteger(n))||!Array.isArray(section.cells))return false;
  const [left,top,right,bottom]=section.bounds;
  return x>=left*unit&&z>=top*unit&&x<right*unit&&z<bottom*unit&&section.cells.some(c=>x>=c.x*unit&&z>=c.z*unit&&x<(c.x+(c.w||1))*unit&&z<(c.z+(c.h||1))*unit);
 }
 function coveredOriginalTriggerTiles(section,tiles){
  return Array.isArray(section?.markers)&&tiles.every(([x,z])=>coveredOriginalTile(section,x,z)&&!section.markers.some(m=>['object','actor','warp','background','interactable'].includes(m.type)&&Number.isInteger(m.x)&&Number.isInteger(m.z)&&x>=m.x&&z>=m.z&&x<m.x+(m.footprint?.[0]||1)&&z<m.z+(m.footprint?.[1]||1)));
 }
 function kantoOpeningActor(section,goal,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  if(section?.complete_terrain!==true||!kantoOpeningGoal(goal)||!Array.isArray(section.markers)||!Array.isArray(section.cells))return null;
  const actor=matcher?.(goal,'3_0',section.markers);
  return storyEntryMarker(actor,kantoOakActor)&&actor.referenceArea==='Pallet Town'&&actor.referenceSource===kantoOakActor.source&&coveredOriginalTile(section,actor.x,actor.z)?actor:null;
 }
 function kantoOpeningTriggerProof(section,goal,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=kantoOpeningActor(section,goal,matcher);
  // Original event metadata only. Never mark a conflicting or uncovered tile.
  return actor&&coveredOriginalTriggerTiles(section,kantoOakTriggers)?{actor,tiles:kantoOakTriggers}:null;
 }
 function kantoOpeningTriggerWalk(section,entry,proof){
  if(!proof||!entry||entry.type!=='warp'||entry.status!=='linked'||entry.key!=='w0'||entry.x!==6||entry.z!==7||String(entry.target)!=='4_0'||entry.arrival?.[0]!==4||entry.arrival?.[1]!==8||!unconditionalGuideDoor(entry))return null;
  const walks=proof.tiles.map(([x,z],i)=>referenceWalkBetween(section,1,entry,{key:'reviewed-oak-trigger-'+i,x,z},true,false,true)).filter(p=>p?.length>1);
  return walks.sort((a,b)=>a.length-b.length)[0]||null;
 }
 // Source-backed original lab: Oak's scripted escort ends inside this room;
 // the rival battle starts when leaving the starter table. No walking line
 // joins the scripted transfer or assumes which starter the player picked.
 // Source: pret/pokefirered data/maps/PalletTown_ProfessorOaksLab/map.json
 // and PokeMMO storyline walkthrough topic 76529 (Pallet first battle).
 const kantoLabId='4_3',kantoLabDoor=Object.freeze([['w2',16,13,0],['w0',6,12,2]]);
 const kantoLabSource='https://pokemmo.shoutwiki.com/w/index.php?title=Pallet_Town&oldid=65272';
 const kantoLabActors=Object.freeze([
  {key:'object3',x:6,z:3,script:'unresolved',graphics:71,label:'Professor Oak',role:'referenceGift'},
  {key:'object7',x:5,z:4,script:'unresolved',graphics:72,label:'Rival Gary',role:'referenceTrainer'}
 ]);
 const kantoStarterChoices=Object.freeze([['object4',8,4,'Bulbasaur'],['object5',9,4,'Squirtle'],['object6',10,4,'Charmander']]);
 const kantoRivalTriggers=Object.freeze([[5,8],[6,8],[7,8]]);
 function kantoLabDirectory(directory){
  const group=referenceGroup(directory,kantoLabId);
  return directory.unit===1&&group?.name==='Pallet Town'&&directory.groups['Pallet Town'].filter(id=>String(id)===kantoLabId).length===1&&directory.names[kantoLabId]!=='Pallet Town'&&kantoOpeningIds.every(id=>directory.names[id]!==directory.names[kantoLabId]);
 }
 function kantoLabPortalPair(outside,lab,directory){
  if(!kantoLabDirectory(directory)||outside?.complete_terrain!==true||lab?.complete_terrain!==true||!Array.isArray(outside.markers)||!Array.isArray(lab.markers))return null;
  const pair=reciprocalGuideDoors(outside,lab,'3_0',kantoLabId,directory,1);
  return pair&&pair.every((m,i)=>{
   const [key,x,z,targetWarp]=kantoLabDoor[i],s=i?lab:outside;
   return m.key===key&&m.x===x&&m.z===z&&(m.target_warp===undefined||String(m.target_warp)===String(targetWarp))&&s.markers.filter(n=>n.type==='warp'&&n.x===x&&n.z===z).length===1;
  })?pair:null;
 }
 function kantoLabActor(section,spec){
  if(!Array.isArray(section?.markers)||!Array.isArray(section.cells)||section.complete_terrain!==true)return null;
  const hits=section.markers.filter(m=>m.key===spec.key),actor=hits[0];
  return hits.length===1&&storyEntryMarker(actor,spec)&&actor.referenceArea==='Pallet Town'&&actor.referenceSource===kantoLabSource&&coveredOriginalTile(section,actor.x,actor.z)?actor:null;
 }
 function kantoLabStarterProof(section){
  const actors=kantoLabActors.map(spec=>kantoLabActor(section,spec));
  if(!actors.every(Boolean))return null;
  const choices=kantoStarterChoices.map(([key,x,z,name])=>{
   const hits=section.markers.filter(m=>m.key===key),m=hits[0];
   return hits.length===1&&m.type==='object'&&m.graphics===59&&m.x===x&&m.z===z&&coveredOriginalTile(section,x,z)&&section.markers.filter(n=>n.type==='object'&&n.x===x&&n.z===z).length===1?{actor:m,name}:null;
  });
  return choices.every(Boolean)?{actors,choices}:null;
 }
 function kantoRivalScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&targets?.kantoLabRival===true&&targets.hasPrior===true&&!targets.lookupOnly&&!targets.originArea&&!targets.arrival&&!targets.navigationArrival&&kantoOpeningGoal(targets.prior)&&kantoLabDirectory(directory)&&g?.region==='Kanto'&&g.area==='Pallet Town'&&g.kind==='trainers'&&g.id==='npc:kanto:pallet-gary-first'&&g.section===kantoLabId&&g.key==='object7'&&g.script==='unresolved'&&g.expected==='interaction';
 }
 function kantoLabRivalProof(section,goal,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=kantoLabActor(section,kantoLabActors[1]);
  if(!actor||matcher?.(goal,kantoLabId,section.markers)!==actor)return null;
  return {actor,tiles:coveredOriginalTriggerTiles(section,kantoRivalTriggers)?kantoRivalTriggers:null};
 }
 const openingPortalIdentity=m=>({...portalIdentity(m),...(m.target_warp===undefined?{}:{target_warp:m.target_warp})});
 async function planKantoStarterOpening({client,region,release,directory,targets,signal}){
  if(!kantoOpeningScope(region,release,directory,targets)||signal?.aborted)return null;
  const ids=kantoLabDirectory(directory)?[...kantoOpeningIds,kantoLabId]:kantoOpeningIds;
  const sections=await Promise.all(ids.map(async id=>{try{return (await client.section(region,id,release,signal)).section}catch{return null}}));
  if(signal?.aborted||!sections[0]||!Array.isArray(sections[0].bounds)||!Array.isArray(sections[0].cells))return null;
  const [up,down,outside]=kantoOpeningIds,rooms=[{section:up,exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Start upstairs in your home. The staircase evidence is unavailable; use the map only as a reference.'}];
  const stairs=kantoOpeningPortalPair(sections[0],sections[1],0,directory);
  if(stairs){
   Object.assign(rooms[0],{exit:openingPortalIdentity(stairs[0]),next:down,openingUnavailable:false,openingStartCue:true,storyMessage:'Go downstairs using the marked staircase. Your exact starting tile is not measured.'});
   const lower={section:down,incomingSection:up,incomingPortal:openingPortalIdentity(stairs[0]),entry:openingPortalIdentity(stairs[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'You are viewing the original downstairs room. The exact exit connection is unavailable; do not jump to town.'};
   rooms.push(lower);
   const door=kantoOpeningPortalPair(sections[1],sections[2],1,directory);
   if(door){
    const path=guideReferenceWalk(sections[1],1,stairs[1],door[0],{portalEndpoints:true});
    Object.assign(lower,{exit:openingPortalIdentity(door[0]),next:outside,openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(path?.length>1),storyPortalCue:!(path?.length>1),storyMessage:'Leave through the marked doorway. The exact original walking segment is unavailable.'});
    rooms.push({section:outside,incomingSection:down,incomingPortal:openingPortalIdentity(door[0]),entry:openingPortalIdentity(door[1]),exit:null,next:null,walkSupported:false,openingOutdoor:true});
   }
  }
  const lab=rooms.at(-1)?.openingOutdoor?kantoLabPortalPair(sections[2],sections[3],directory):null;
  return {release,from:up,to:outside,sourceLeg:false,destinationLeg:false,partial:true,ordered:true,entranceCorridor:true,rooms,...(lab?{scriptedLab:{from:outside,to:kantoLabId,door:openingPortalIdentity(lab[0]),back:openingPortalIdentity(lab[1])}}:{})};
 }
 // The Johto starter is selected in Elm's lab, not in the bedroom.
 // Three reciprocal original doors are independently checked. A missing
 // downstairs grid must not erase the staircase/doorway references or
 // create a straight-line walk. No player spawn or live access is inferred.
 const johtoOpeningIds=Object.freeze(['64','63','60','61']);
 const johtoOpeningLabels=Object.freeze(['New Bark Town · Player’s house 2F','New Bark Town · Player’s house 1F','New Bark Town','New Bark Town · Professor Elm’s lab 1F']);
 const johtoOpeningDoors=Object.freeze([
  [['w0',3,4,1],['w1',3,3,0]],
  [['w0',3,10,1],['w1',695,396,0]],
  [['w0',684,393,0],['w0',4,14,0]]
 ]);
 const johtoStarterMarker=Object.freeze({type:'background',key:'b9',x:8,z:4,script:13,label:'Elm’s starter selection machine',role:'referenceNpc',mapOnly:true});
 function johtoOpeningGoal(g){
  return g?.region==='Johto'&&g.area==='New Bark Town'&&g.kind==='npcs'&&g.id==='interaction:johto:new-bark-town:elm-starter-machine'&&g.section==='61'&&g.key==='b9'&&g.script===13&&g.expected==='interaction';
 }
 function johtoOpeningDirectory(directory){
  const members=directory?.groups?.['New Bark Town'];
  return directory?.unit===32&&Array.isArray(members)&&johtoOpeningIds.every((id,i)=>directory.names?.[id]===johtoOpeningLabels[i]&&members.filter(x=>String(x)===id).length===1&&referenceGroup(directory,id)?.name==='New Bark Town');
 }
 function johtoNamedPair(a,b,from,to,spec,directory){
  if(a?.complete_terrain!==true||b?.complete_terrain!==true||!Array.isArray(a.markers)||!Array.isArray(b.markers)||!spec)return null;
  const pair=reciprocalGuideDoors(a,b,from,to,directory,32);
  return pair&&pair.every((m,i)=>{
   const [key,x,z,targetWarp]=spec[i],s=i?b:a;
   return m.key===key&&m.x===x&&m.z===z&&m.reciprocal===true&&m.target_warp===targetWarp&&s.markers.filter(n=>n.type==='warp'&&n.x===x&&n.z===z).length===1;
  })?pair:null;
 }
 function johtoOpeningPair(a,b,index,directory){
  return johtoOpeningDirectory(directory)?johtoNamedPair(a,b,johtoOpeningIds[index],johtoOpeningIds[index+1],johtoOpeningDoors[index],directory):null;
 }
 function johtoStarterMachine(section,g,matcher){
  if(!johtoOpeningGoal(g)||section?.complete_terrain!==true||!Array.isArray(section.markers)||!coveredOriginalTile(section,8,4,32))return null;
  const m=matcher?.(g,'61',section.markers);
  return storyEntryMarker(m,johtoStarterMarker)&&m.referenceArea==='New Bark Town'?m:null;
 }
 async function planJohtoStarterOpening({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(region!=='IPKE'||!validRelease(release)||targets?.johtoOpening!==true||targets.hasPrior!==false||targets.prior||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||!johtoOpeningGoal(targets.goal)||!johtoOpeningDirectory(directory)||!matcher||signal?.aborted)return null;
  const sections=await Promise.all(johtoOpeningIds.map(async id=>{try{return (await client.section(region,id,release,signal)).section}catch{return null}}));
  if(signal?.aborted||!sections[0]||!Array.isArray(sections[0].bounds)||!Array.isArray(sections[0].cells))return null;
  const rooms=[{section:'64',exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Start upstairs in your home. The original staircase reference is unavailable; no route is inferred.'}];
  for(let i=0;i<johtoOpeningDoors.length;i++){
   const pair=johtoOpeningPair(sections[i],sections[i+1],i,directory);
   if(!pair)break;
   const current=rooms.at(-1),next=johtoOpeningIds[i+1],entry=i?sections[i].markers.find(m=>m.key===current.entry?.key):null;
   const walk=entry?guideReferenceWalk(sections[i],32,entry,pair[0],{portalEndpoints:true}):null;
   Object.assign(current,{exit:openingPortalIdentity(pair[0]),next,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(i===0?{openingStartCue:true,storyMessage:'Go downstairs using the marked staircase. Your exact starting tile is not measured.'}:{openingDoorwayCue:true,storyPortalCue:!(walk?.length>1),storyMessage:i===1?'Leave your house through the marked doorway; exact downstairs walking tiles are unavailable.':'Enter Elm’s laboratory through the marked original doorway; exact walking approach unavailable.'})});
   rooms.push({section:next,incomingSection:current.section,incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'The next original connection is unavailable. No jump to the destination or walking line is shown.'});
  }
  const last=rooms.at(-1);
  if(last.section==='61'&&johtoStarterMachine(sections[3],targets.goal,matcher))Object.assign(last,{openingUnavailable:false,destinationUnverified:true,storyDestinationMarker:johtoStarterMarker,storyMessage:'Speak to Professor Elm, then use the marked starter selection machine. Original interaction reference only; exact current walking approach and event state are unverified.'});
  return {release,from:'64',to:'61',sourceLeg:false,destinationLeg:false,partial:true,ordered:true,entranceCorridor:true,johtoOpening:true,rooms};
 }
 const johtoMotherMarker=Object.freeze({key:'o0',x:6,z:7,script:2,graphics:365,label:'Mother',role:'referenceGift'});
 function johtoMotherGoal(g){
  return g?.region==='Johto'&&g.area==='New Bark Town'&&g.kind==='items'&&g.id==='mom-pokegear'&&g.section==='63'&&g.key==='o0'&&g.script===2&&g.expected==='interaction';
 }
 function johtoMotherProof(section,g,matcher){
  if(!johtoMotherGoal(g)||section?.complete_terrain!==true||!Array.isArray(section.markers)||!coveredOriginalTile(section,6,7,32))return null;
  const m=matcher?.(g,'63',section.markers);
  return storyEntryMarker(m,johtoMotherMarker)&&m.referenceArea==='New Bark Town'?m:null;
 }
 async function planJohtoMotherReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(region!=='IPKE'||!validRelease(release)||targets?.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||!johtoOpeningGoal(targets.prior)||!johtoMotherGoal(targets.goal)||!johtoOpeningDirectory(directory)||!matcher||signal?.aborted)return null;
  const ids=['61','60','63'],sections=await Promise.all(ids.map(async id=>{try{return (await client.section(region,id,release,signal)).section}catch{return null}}));
  if(signal?.aborted||!sections[0]||!Array.isArray(sections[0].bounds)||!Array.isArray(sections[0].cells))return null;
  const rooms=[{section:'61',sourceObjective:true,exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Leave Elm’s laboratory to return to your mother. The original exit reference is unavailable; no route is inferred.'}];
  if(johtoStarterMachine(sections[0],targets.prior,matcher)){
   for(let i=0;i<2;i++){
    const checked=johtoOpeningPair(sections[i+1],sections[i],2-i,directory);
    if(!checked)break;
    const pair=[checked[1],checked[0]],current=rooms.at(-1),next=ids[i+1],entry=i?sections[i].markers.find(m=>m.key===current.entry?.key):null;
    const walk=entry?guideReferenceWalk(sections[i],32,entry,pair[0],{portalEndpoints:true}):null;
    Object.assign(current,{exit:openingPortalIdentity(pair[0]),next,openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(i===0?{storySourceCue:true,storySourceMarker:johtoStarterMarker,storyMessage:'Leave Elm’s marked laboratory doorway after choosing your starter. Exact indoor walking approach is unverified.'}:{storyPortalCue:!(walk?.length>1),storyMessage:'Return to your house through the marked original doorway; exact walking approach unavailable.'})});
    rooms.push({section:next,incomingSection:current.section,incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'The next original connection is unavailable. No jump to the destination or walking line is shown.'});
   }
  }
  const last=rooms.at(-1);
  if(last.section==='63'&&johtoMotherProof(sections[2],targets.goal,matcher))Object.assign(last,{openingUnavailable:false,destinationUnverified:true,storyDestinationMarker:johtoMotherMarker,storyMessage:'Talk to Mother for the Pokégear. Original gift-giver reference only; exact current walking approach is unverified.'});
  return {release,from:'61',to:'63',sourceLeg:false,destinationLeg:false,partial:true,ordered:true,johtoMotherReturn:true,rooms};
 }
 const johtoEggMarker=Object.freeze({key:'o0',x:9,z:7,script:1,graphics:341,label:'Mr. Pokémon',role:'referenceGift'});
 const johtoElmMarker=Object.freeze({key:'o0',x:6,z:5,script:1,graphics:99,label:'Professor Elm',role:'referenceGift',mapOnly:true});
 const johtoMartEggMarker=Object.freeze({key:'o4',x:6,z:8,script:3,graphics:29,label:'Professor Elm’s assistant',role:'referenceGift'});
 function johtoMartEggGoal(g){
  return g?.region==='Johto'&&g.area==='Violet City'&&g.kind==='items'&&g.id==='mart-egg'&&g.section==='157'&&g.key==='o4'&&g.script===3&&g.expected==='interaction';
 }
 function johtoMartDirectory(d){
  return d?.unit===32&&d.names?.['73']==='Violet City'&&d.names?.['157']==='Violet City · Poké Mart'&&['73','157'].every(id=>referenceGroup(d,id)?.name==='Violet City');
 }
 function johtoMartPair(city,mart,d){
  return johtoMartDirectory(d)?johtoNamedPair(city,mart,'73','157',[['w10',469,257,0],['w0',4,11,10]],d):null;
 }

 function johtoEggGoal(g){
  return g?.region==='Johto'&&g.area==='Route 30'&&g.kind==='items'&&g.id==='mystery-egg'&&g.section==='143'&&g.key==='o0'&&g.script===1&&g.expected==='interaction';
 }
 function johtoElmDeliveryGoal(g){
  return g?.region==='Johto'&&g.area==='New Bark Town'&&g.kind==='npcs'&&g.id==='interaction:johto:new-bark-town:elm'&&g.section==='61'&&g.key==='o0'&&g.script===1&&g.expected==='interaction'&&g.giftNpcAlias===true;
 }
 function johtoEggDirectory(d){
  const members=d?.groups?.['Route 30'];
  return d?.unit===32&&Array.isArray(members)&&['34','143'].every((id,i)=>d.names?.[id]===['Route 30','Route 30 · Mr. Pokémon’s house'][i]&&members.filter(x=>String(x)===id).length===1&&referenceGroup(d,id)?.name==='Route 30');
 }
 function johtoEggPair(a,b,d){
  return johtoEggDirectory(d)?johtoNamedPair(a,b,'34','143',[['w0',568,294,0],['w0',4,9,0]],d):null;
 }
 function johtoGiftSceneProof(section,g,marker,matcher){
  if(section?.complete_terrain!==true||!Array.isArray(section.markers)||!coveredOriginalTile(section,marker.x,marker.z,32))return null;
  const m=matcher?.(g,g.section,section.markers);
  return storyEntryMarker(m,marker)&&m.referenceArea===g.area?m:null;
 }
 async function planJohtoEggApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const g=targets?.goal;
  if(region!=='IPKE'||!validRelease(release)||!johtoEggGoal(g)||!johtoEggDirectory(directory)||!matcher||targets.lookupOnly||targets.prior||targets.hasPrior||targets.arrival||targets.originArea||targets.leagueEntry||targets.navigationArrival&&targets.navigationArrival!=='Cherrygrove City'||signal?.aborted)return null;
  try{
   const [road,house]=await Promise.all(['34','143'].map(id=>client.section(region,id,release,signal))).then(r=>r.map(x=>x.section));
   if(signal?.aborted||!road?.complete_terrain)return null;
   const rooms=[{section:'34',exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Follow Route 30 to Mr. Pokémon’s house. Its exact original doorway reference is unavailable; no walking route is inferred.'}];
   const pair=johtoEggPair(road,house,directory);
   if(pair){
    Object.assign(rooms[0],{exit:openingPortalIdentity(pair[0]),next:'143',openingStartCue:true,openingDoorwayCue:true,openingUnavailable:false,storyMessage:'Continue north along Route 30 to the marked Mr. Pokémon’s house entrance. The Cherrygrove crossing and exact walking approach are unverified.'});
    const last=johtoGiftSceneProof(house,g,johtoEggMarker,matcher);
    rooms.push({section:'143',incomingSection:'34',incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,...(last?{destinationUnverified:true,storyDestinationMarker:johtoEggMarker,storyMessage:'Speak to Mr. Pokémon to receive the Mystery Egg. Original gift-giver reference only; exact current walking approach is unverified.'}:{openingUnavailable:true,storyMessage:'The exact original gift-giver reference is unavailable. No interaction tile or walking path is inferred.'})});
   }
   return {release,from:'34',to:'143',rooms,ordered:true,entranceCorridor:true,sourceLeg:false,destinationLeg:false,partial:true,johtoEggApproach:true};
  }catch{return null}
 }
 async function planJohtoHouseDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const p=targets?.prior,g=targets?.goal,mode=targets?.johtoHouseDeparture;
  const spec=mode==='egg'&&johtoEggGoal(p)?{from:'143',to:'34',marker:johtoEggMarker,room:'Mr. Pokémon’s house',next:'Cherrygrove City',pair:(a,b)=>johtoEggPair(b,a,directory)}:
   mode==='mother'&&johtoMotherGoal(p)?{from:'63',to:'60',marker:johtoMotherMarker,room:'your house',next:'Route 29',pair:(a,b)=>johtoOpeningPair(a,b,1,directory)}:
   mode==='elm'&&johtoElmDeliveryGoal(p)?{from:'61',to:'60',marker:johtoElmMarker,room:'Elm’s laboratory',next:'Route 29',pair:(a,b)=>johtoOpeningPair(b,a,2,directory)}:
   mode==='mart'&&johtoMartEggGoal(p)?{from:'157',to:'73',marker:johtoMartEggMarker,room:'the Violet City Poké Mart',next:'Route 32',pair:(a,b)=>johtoMartPair(b,a,directory)}:null;
  if(region!=='IPKE'||!validRelease(release)||!spec||!matcher||targets.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||!g||['region','area','section','key','script','expected','id','kind'].some(k=>g[k]!==p[k])||(mode==='egg'?!johtoEggDirectory(directory):mode==='mart'?!johtoMartDirectory(directory):!johtoOpeningDirectory(directory))||signal?.aborted)return null;
  try{
   const [inside,road]=await Promise.all([spec.from,spec.to].map(id=>client.section(region,id,release,signal))).then(r=>r.map(x=>x.section));
   if(signal?.aborted||!inside?.complete_terrain)return null;
   const room={section:spec.from,sourceObjective:true,exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Leave '+spec.room+'. The exact original departure reference is unavailable; no route is inferred.'},rooms=[room];
   const checked=spec.pair(inside,road),first=johtoGiftSceneProof(inside,p,spec.marker,matcher);
   if(checked&&first){
    const pair=mode==='mother'?checked:[checked[1],checked[0]];
    const walk=mode==='mart'?guideReferenceWalk(inside,32,first,pair[0],{portalEndpoints:true}):null;
    Object.assign(room,{exit:openingPortalIdentity(pair[0]),next:spec.to,openingDoorwayCue:true,openingUnavailable:false,storySourceCue:true,storySourceMarker:spec.marker,sourceWalkMarker:!!(walk?.length>1),walkSupported:!!(walk?.length>1),storyMessage:'Leave '+spec.room+' via the marked original doorway. '+(walk?.length>1?'Original-map reference walk shown; current position and traversal unverified.':'Exact indoor walking approach is unverified.')});
    rooms.push({section:spec.to,incomingSection:spec.from,incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Continue '+(mode==='egg'||mode==='mart'?'south':'west')+' toward '+spec.next+'. The original house doorway is marked; exact road crossing and current walking route are unverified.'});
   }
   return {release,from:spec.from,to:spec.to,rooms,ordered:true,sourceLeg:false,destinationLeg:false,partial:true,navigationArrival:true,arrivalFrom:spec.room,johtoHouseDeparture:true};
  }catch{return null;}
 }
 // Route 31's gatehouse has two separate reciprocal exits. The second
 // adjacent nonreciprocal lane is never substituted for the reviewed tile.
 function johtoVioletGateDirectory(d){
  const names={'35':'Route 31','97':'Route 31 · Violet gatehouse','73':'Violet City'};
  return d?.unit===32&&Object.entries(names).every(([id,n])=>d.names?.[id]===n&&referenceGroup(d,id)?.name===(id==='73'?'Violet City':'Route 31'));
 }
 function johtoVioletGatePair(a,b,index,d){
  const ids=['35','97','73'],doors=[[['w0',518,269,1],['w1',10,7,0]],[['w0',1,7,0],['w0',511,269,0]]];
  return johtoVioletGateDirectory(d)?johtoNamedPair(a,b,ids[index],ids[index+1],doors[index],d):null;
 }
 function johtoVioletGateGoal(g){
  return g?.region==='Johto'&&g.area==='Route 31'&&g.kind==='exits'&&g.id==='handoff:johto:violet-city'&&g.section==='97'&&g.target==='73'&&g.directHandoff===true&&!g.referenceMapOnly;
 }
 async function planJohtoVioletGate({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal;
  if(region!=='IPKE'||!validRelease(release)||!johtoVioletGateGoal(g)||targets.exitRelease!==release||!johtoVioletGateDirectory(directory)||!warpMatcher||targets.lookupOnly||targets.prior||targets.hasPrior||targets.arrival||targets.originArea||targets.leagueEntry||targets.navigationArrival&&targets.navigationArrival!=='Route 30'||signal?.aborted)return null;
  const ids=['35','97','73'],sections=await Promise.all(ids.map(async id=>{try{return (await client.section(region,id,release,signal)).section}catch{return null}}));
  if(signal?.aborted||!sections[0]?.complete_terrain)return null;
  const rooms=[{section:'35',exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Follow Route 31 to the Violet City gatehouse. Its exact original doorway reference is unavailable; no route is inferred.'}];
  for(let i=0;i<2;i++){
   const pair=johtoVioletGatePair(sections[i],sections[i+1],i,directory);
   if(!pair||i===1&&(warpMatcher(g.goal,sections[i].markers)!==pair[0]||warpMatcher(g.reciprocal,sections[i+1].markers)!==pair[1]))break;
   const current=rooms.at(-1),next=ids[i+1],entry=i?sections[i].markers.find(m=>m.key===current.entry?.key):null;
   const walk=entry?guideReferenceWalk(sections[i],32,entry,pair[0],{portalEndpoints:true}):null;
   Object.assign(current,{exit:openingPortalIdentity(pair[0]),next,openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(i===0?{openingStartCue:true,storyMessage:'Follow Route 31 to the marked Violet gatehouse entrance. The Route 30 border and exact approach are unverified.'}:{storyPortalCue:!(walk?.length>1),storyMessage:'Use the marked west doorway to reach Violet City. The original walking segment inside the gatehouse is unavailable.'})});
   rooms.push({section:next,incomingSection:current.section,incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:i===0?'The next original gatehouse doorway is unavailable. No jump to Violet City is shown.':'Original Violet City gate landing. Continue to the next Guide step when ready; current arrival is not measured.'});
  }
  return {release,from:'35',to:'73',rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,navigationArrival:true,arrivalFrom:'Route 31',johtoVioletGate:true};
 }
 async function planJohtoVioletTowerArrival({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal;
  const arrival=targets?.arrival,navigation=targets?.navigationArrival==='Route 31';
  if(region!=='IPKE'||!validRelease(release)||(!navigation&&!johtoVioletGateGoal(arrival)||navigation&&arrival)||targets.exitRelease!==release||!johtoVioletGateDirectory(directory)||!warpMatcher||targets.lookupOnly||targets.prior||targets.hasPrior||targets.originArea||targets.leagueEntry||g?.region!=='Johto'||g.area!=='Violet City'||g.kind!=='exits'||g.id!=='handoff:johto:sprout-tower'||g.section!=='73'||g.target!=='110'||!g.directHandoff||!g.advisoryStoryDoor||g.referenceMapOnly!==true||directory.names['110']!=='Sprout Tower · 1F'||referenceGroup(directory,'110')?.name!=='Sprout Tower'||signal?.aborted)return null;
  try{
   const [gate,city,tower]=await Promise.all(['97','73','110'].map(id=>client.section(region,id,release,signal))).then(r=>r.map(x=>x.section));
   if(signal?.aborted)return null;
   const arrived=johtoVioletGatePair(gate,city,1,directory),door=johtoNamedPair(city,tower,'73','110',[['w5',487,228,0],['w0',15,28,5]],directory);
   if(!arrived||!door||arrival&&(warpMatcher(arrival.goal,gate.markers)!==arrived[0]||warpMatcher(arrival.reciprocal,city.markers)!==arrived[1])||warpMatcher(g.goal,city.markers)!==door[0]||warpMatcher(g.reciprocal,tower.markers)!==door[1])return null;
   const walk=guideReferenceWalk(city,32,arrived[1],door[0],{portalEndpoints:true});
   return {release,from:'73',to:'73',back:openingPortalIdentity(arrived[1]),navigationArrival:true,arrivalFrom:'Route 31',sourceLeg:false,destinationLeg:!!(walk?.length>1),partial:!(walk?.length>1),johtoVioletTowerArrival:true};
  }catch{return null}
 }
 // A revisited hometown may contain old completed objectives. The egg
 // delivery's exact actor is still reached from the original town/lab door,
 // never from assumed old player coordinates or an unrelated later gift.
 async function planJohtoElmDeliveryApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const g=targets?.goal;
  if(region!=='IPKE'||!validRelease(release)||!johtoElmDeliveryGoal(g)||!johtoOpeningDirectory(directory)||!matcher||targets.lookupOnly||targets.prior||targets.arrival||targets.originArea||targets.leagueEntry||targets.navigationArrival&&targets.navigationArrival!=='Route 29'||signal?.aborted)return null;
  try{
   const [town,lab]=await Promise.all(['60','61'].map(id=>client.section(region,id,release,signal))).then(r=>r.map(x=>x.section));
   if(signal?.aborted||!town?.complete_terrain)return null;
   const rooms=[{section:'60',exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Return to Elm’s laboratory with the Mystery Egg. The original doorway reference is unavailable; no walk is inferred.'}];
   const pair=johtoOpeningPair(town,lab,2,directory);
   if(pair){
    Object.assign(rooms[0],{exit:openingPortalIdentity(pair[0]),next:'61',openingStartCue:true,openingDoorwayCue:true,openingUnavailable:false,storyMessage:'Return to Elm’s marked laboratory entrance. The Route 29 boundary and exact walking approach are unverified.'});
    const last=johtoGiftSceneProof(lab,g,johtoElmMarker,matcher);
    rooms.push({section:'61',incomingSection:'60',incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,...(last?{destinationUnverified:true,storyDestinationMarker:johtoElmMarker,storyMessage:'Deliver the Mystery Egg to Professor Elm. This is the original NPC reference, not the later Everstone reward. Exact current approach and event state are unverified.'}:{openingUnavailable:true,storyMessage:'Elm’s exact original interaction reference is unavailable. No walking route is inferred.'})});
   }
   return {release,from:'60',to:'61',rooms,ordered:true,sourceLeg:false,destinationLeg:false,partial:true,johtoElmDeliveryApproach:true};
  }catch{return null}
 }
 // Reverse the already reviewed Sprout Tower ascent rather than infer a
 // shorter staircase sequence. Repeated floors are disambiguated by the
 // exact incoming portal, including the return through 2F and 1F.
 function johtoSproutReturnGoal(g,p){
  return g?.region==='Johto'&&g.area==='Sprout Tower'&&g.kind==='exits'&&g.id==='handoff:johto:violet-city'&&g.section==='110'&&g.target==='73'&&g.directHandoff===true&&!g.referenceMapOnly&&p?.region==='Johto'&&p.area===g.area&&p.kind==='items'&&p.id==='flash'&&p.section==='156'&&p.key==='o3'&&p.script===3&&p.expected==='interaction';
 }
 async function planJohtoSproutReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior,spec=storyEntrySpecs.find(s=>s.region==='IPKE'&&s.area==='Sprout Tower');
  if(region!=='IPKE'||!validRelease(release)||!johtoSproutReturnGoal(g,p)||targets.exitRelease!==release||targets.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||directory.unit!==32||!matcher||!warpMatcher||!spec||signal?.aborted||!spec.ids.every(id=>directory.names[id]===spec.labels[id]&&referenceGroup(directory,id)?.name===(id==='73'?'Violet City':'Sprout Tower')))return null;
  const ids=[...spec.ids].reverse(),expectedDoors=[...spec.doors].reverse().map(([a,b])=>[b,a]);
  try{
   const result=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher,ids,expectedDoors,unit:32});
   if(!result)return null;
   const {sections,doors}=result,first=matcher(p,'156',sections.get('156').markers),last=doors.at(-1);
   if(!storyEntryMarker(first,spec.end)||first.referenceArea!=='Sprout Tower'||warpMatcher(g.goal,sections.get('110').markers)!==last[0]||warpMatcher(g.reciprocal,sections.get('73').markers)!==last[1])return null;
   const rooms=ids.map((id,i)=>{
    const entry=i?doors[i-1][1]:null,exit=i<doors.length?doors[i][0]:null,walk=entry&&exit?guideReferenceWalk(sections.get(id),32,entry,exit,{portalEndpoints:true}):null;
    return {section:id,...(i?{incomingSection:ids[i-1],incomingPortal:openingPortalIdentity(doors[i-1][0]),entry:openingPortalIdentity(entry)}:{sourceObjective:true,storySourceCue:true,storySourceMarker:spec.end,storyMessage:'After receiving Flash from Elder Li, return down the marked staircase. Exact original approach from the elder is unverified.'}),exit:exit?openingPortalIdentity(exit):null,next:exit?ids[i+1]:null,walkSupported:!!(walk?.length>1),...(i===ids.length-2?{openingDoorwayCue:true}:{}),...(i&&exit&&!walk?.length?{storyPortalCue:true,storyMessage:'Use the marked original staircase/door when you reach it; exact walking segment unavailable.'}:{}),...(!exit?{openingUnavailable:true,storyMessage:'Original Sprout Tower doorway in Violet City. Continue with the next Guide step; current arrival is not measured.'}:{})};
   });
   return {release,from:ids[0],to:ids.at(-1),rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,navigationArrival:true,arrivalFrom:'Sprout Tower',johtoSproutReturn:true};
  }catch{return null}
 }
 const johtoFalknerMarker=Object.freeze({key:'o0',x:15,z:4,script:2,graphics:352,label:'Gym Leader Falkner',role:'referenceTrainer'});
 function johtoFalknerGoal(g){
  return g?.region==='Johto'&&g.area==='Violet City'&&g.kind==='trainers'&&g.id==='npc:johto:violet-city:gym-leader-falkner'&&g.section==='135'&&g.key==='o0'&&g.script===2&&g.expected==='interaction';
 }
 async function planJohtoFalknerApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,arrival=targets?.arrival,navigation=targets?.navigationArrival==='Sprout Tower',verifiedArrival=arrival?.region==='Johto'&&arrival.area==='Sprout Tower'&&arrival.kind==='exits'&&arrival.id==='handoff:johto:violet-city'&&arrival.section==='110'&&arrival.target==='73'&&arrival.directHandoff===true&&!arrival.referenceMapOnly,fromTower=navigation||verifiedArrival;
  if(region!=='IPKE'||!validRelease(release)||!johtoFalknerGoal(g)||targets.lookupOnly||targets.prior||targets.hasPrior||arrival&&(!verifiedArrival||navigation)||targets.originArea||targets.leagueEntry||targets.navigationArrival&&!navigation||directory.unit!==32||directory.names['73']!=='Violet City'||directory.names['135']!=='Violet City · Gym'||referenceGroup(directory,'73')?.name!=='Violet City'||referenceGroup(directory,'135')?.name!=='Violet City'||!matcher||signal?.aborted)return null;
  try{
   const [city,gym,tower]=await Promise.all(['73','135',...(fromTower?['110']:[])].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted||!city?.complete_terrain)return null;
   const rooms=[{section:'73',exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Go to Violet Gym. Its exact original doorway reference is unavailable; no walking approach is inferred.'}];
   const pair=johtoNamedPair(city,gym,'73','135',[['w2',479,257,0],['w0',15,28,2]],directory);
   const arrived=fromTower&&directory.names['110']==='Sprout Tower · 1F'&&referenceGroup(directory,'110')?.name==='Sprout Tower'?johtoNamedPair(city,tower,'73','110',[['w5',487,228,0],['w0',15,28,5]],directory):null;
   if(arrival&&(!arrived||!warpMatcher||warpMatcher(arrival.goal,tower.markers)!==arrived[1]||warpMatcher(arrival.reciprocal,city.markers)!==arrived[0]))return null;
   if(pair){
    const walk=arrived?guideReferenceWalk(city,32,arrived[0],pair[0],{portalEndpoints:true}):null;
    Object.assign(rooms[0],{exit:openingPortalIdentity(pair[0]),next:'135',openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(arrived?{entry:openingPortalIdentity(arrived[0]),storyPortalCue:!(walk?.length>1)}:{openingStartCue:true}),storyMessage:'Go to the marked Violet Gym entrance. Exact current walking approach from '+(arrived?'the Sprout Tower doorway':'your location')+' is unverified.'});
    const last=johtoGiftSceneProof(gym,g,johtoFalknerMarker,matcher);
    rooms.push({section:'135',incomingSection:'73',incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,...(last?{destinationUnverified:true,storyDestinationMarker:johtoFalknerMarker,storyMessage:'Challenge Falkner after Sprout Tower. Original leader reference only; current gym access and exact puzzle walking tiles are unverified.'}:{openingUnavailable:true,storyMessage:'The exact original leader reference is unavailable; no route is inferred.'})});
   }
   return {release,from:'73',to:'135',rooms,ordered:true,entranceCorridor:true,partial:true,sourceLeg:false,destinationLeg:false,johtoFalknerApproach:true};
  }catch{return null}
 }
 // Route 32's southern cave entrance and Route 33's exit are distinct
 // original Union Cave doors. Preserve both after selected handoff even
 // when the original collision mesh cannot connect their approaches.
 function johtoUnionEntry(g){
  return g?.region==='Johto'&&g.area==='Route 32'&&g.kind==='exits'&&g.id==='handoff:johto:union-cave'&&g.section==='36'&&g.target==='99'&&g.directHandoff===true&&!g.referenceMapOnly;
 }
 function johtoUnionExit(g){
  return g?.region==='Johto'&&g.area==='Union Cave'&&g.kind==='exits'&&g.id==='handoff:johto:route-33'&&g.section==='99'&&g.target==='37'&&g.directHandoff===true&&!g.referenceMapOnly;
 }
 async function planJohtoUnionCrossing({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,a=targets?.arrival,navigation=targets?.navigationArrival==='Route 32';
  if(region!=='IPKE'||!validRelease(release)||!johtoUnionExit(g)||targets.exitRelease!==release||(!navigation&&!johtoUnionEntry(a)||navigation&&a)||targets.lookupOnly||targets.prior||targets.hasPrior||targets.originArea||targets.leagueEntry||!warpMatcher||directory.unit!==32||signal?.aborted)return null;
  const names={'36':'Route 32','99':'Union Cave · 1F','37':'Route 33'};
  if(!Object.entries(names).every(([id,n])=>directory.names[id]===n&&referenceGroup(directory,id)?.name===(id==='99'?'Union Cave':n)))return null;
  try{
   const [road,cave,south]=await Promise.all(['36','99','37'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted)return null;
   const entry=johtoNamedPair(road,cave,'36','99',[['w2',462,430,0],['w0',27,43,2]],directory),exit=johtoNamedPair(cave,south,'99','37',[['w2',27,93,0],['w0',467,461,2]],directory);
   if(!entry||!exit||a&&(warpMatcher(a.goal,road.markers)!==entry[0]||warpMatcher(a.reciprocal,cave.markers)!==entry[1])||warpMatcher(g.goal,cave.markers)!==exit[0]||warpMatcher(g.reciprocal,south.markers)!==exit[1])return null;
   const walk=guideReferenceWalk(cave,32,entry[1],exit[0],{portalEndpoints:true});
   return {release,from:'99',to:'99',back:openingPortalIdentity(entry[1]),navigationArrival:true,arrivalFrom:'Route 32',destinationLeg:!!(walk?.length>1),sourceLeg:false,partial:!(walk?.length>1),johtoUnionCrossing:true};
  }catch{return null}
 }
 const johtoKurtMarker=Object.freeze({key:'o0',x:4,z:4,script:2,graphics:233,label:'Kurt',role:'referenceGift',mapOnly:true});
 function johtoKurtGoal(g){
  return g?.region==='Johto'&&g.area==='Azalea Town'&&g.kind==='npcs'&&g.id==='interaction:johto:azalea-town:kurt'&&g.section==='164'&&g.key==='o0'&&g.script===2&&g.expected==='interaction'&&g.giftNpcAlias===true;
 }
 function johtoKurtDirectory(d){
  return d?.unit===32&&d.names?.['74']==='Azalea Town'&&d.names?.['164']==='Azalea Town · Kurt’s house'&&['74','164'].every(id=>referenceGroup(d,id)?.name==='Azalea Town');
 }
 function johtoKurtPair(town,house,d){
  return johtoKurtDirectory(d)?johtoNamedPair(town,house,'74','164',[['w6',399,454,0],['w0',4,9,6]],d):null;
 }
 async function planJohtoKurtApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const g=targets?.goal;
  if(region!=='IPKE'||!validRelease(release)||!johtoKurtGoal(g)||targets.lookupOnly||targets.prior||targets.hasPrior||targets.arrival||targets.originArea||targets.leagueEntry||targets.navigationArrival&&targets.navigationArrival!=='Route 33'||!johtoKurtDirectory(directory)||!matcher||signal?.aborted)return null;
  try{
   const [town,house]=await Promise.all(['74','164'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted||!town?.complete_terrain)return null;
   const rooms=[{section:'74',exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Go to Kurt’s house in Azalea Town. Its original doorway reference is unavailable; no walking approach is inferred.'}];
   const pair=johtoKurtPair(town,house,directory);
   if(pair){
    Object.assign(rooms[0],{exit:openingPortalIdentity(pair[0]),next:'164',openingStartCue:true,openingDoorwayCue:true,openingUnavailable:false,storyMessage:'Go northwest to the marked Kurt’s house entrance. The exact route from Route 33 is unverified.'});
    const last=johtoGiftSceneProof(house,g,johtoKurtMarker,matcher);
    rooms.push({section:'164',incomingSection:'74',incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,...(last?{destinationUnverified:true,storyDestinationMarker:johtoKurtMarker,storyMessage:'Speak to Kurt about the Slowpoke Well. This is the original story NPC, not the Fast Ball reward after the rescue; current dialogue and approach are unverified.'}:{openingUnavailable:true,storyMessage:'Kurt’s exact original actor reference is unavailable. No walking approach is inferred.'})});
   }
   return {release,from:'74',to:'164',rooms,ordered:true,entranceCorridor:true,partial:true,sourceLeg:false,destinationLeg:false,johtoKurtApproach:true};
  }catch{return null}
 }
 function johtoSlowpokeExit(g){
  return g?.region==='Johto'&&g.area==='Azalea Town'&&g.kind==='exits'&&g.id==='handoff:johto:slowpoke-well'&&g.section==='74'&&g.target==='114'&&g.directHandoff===true&&!g.referenceMapOnly;
 }
 async function planJohtoKurtToWell({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='IPKE'||!validRelease(release)||!johtoKurtGoal(p)||!johtoSlowpokeExit(g)||targets.hasPrior!==true||targets.exitRelease!==release||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||!johtoKurtDirectory(directory)||directory.names['114']!=='Slowpoke Well · Entrance'||referenceGroup(directory,'114')?.name!=='Slowpoke Well'||!matcher||!warpMatcher||signal?.aborted)return null;
  try{
   const [house,town,well]=await Promise.all(['164','74','114'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted||!house?.complete_terrain)return null;
   const room={section:'164',sourceObjective:true,exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Leave Kurt’s house for Slowpoke Well. The original doorway reference is unavailable; no route is inferred.'},rooms=[room],back=johtoKurtPair(town,house,directory),first=johtoGiftSceneProof(house,p,johtoKurtMarker,matcher);
   if(back&&first){
    Object.assign(room,{exit:openingPortalIdentity(back[1]),next:'74',openingDoorwayCue:true,openingUnavailable:false,storySourceCue:true,storySourceMarker:johtoKurtMarker,storyMessage:'Leave Kurt’s house using the marked original doorway. His scripted departure and exact walking approach are unverified.'});
    const outside={section:'74',incomingSection:'164',incomingPortal:openingPortalIdentity(back[1]),entry:openingPortalIdentity(back[0]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'The original Slowpoke Well doorway reference is unavailable. No route into the well is inferred.'};rooms.push(outside);
    const door=johtoNamedPair(town,well,'74','114',[['w7',433,454,0],['w0',17,5,7]],directory);
    if(door&&warpMatcher(g.goal,town.markers)===door[0]&&warpMatcher(g.reciprocal,well.markers)===door[1]){
     const walk=guideReferenceWalk(town,32,back[0],door[0],{portalEndpoints:true});
     Object.assign(outside,{exit:openingPortalIdentity(door[0]),next:'114',openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),storyPortalCue:!(walk?.length>1),storyMessage:'Go east toward the marked Slowpoke Well entrance. Exact current walking approach and Rocket gate access are unverified.'});
     rooms.push({section:'114',incomingSection:'74',incomingPortal:openingPortalIdentity(door[0]),entry:openingPortalIdentity(door[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Original entrance to Slowpoke Well. Continue with the next Guide step; current arrival and access are not measured.'});
    }
   }
   return {release,from:'164',to:'114',rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,navigationArrival:true,arrivalFrom:'Kurt’s house',johtoKurtToWell:true};
  }catch{return null}
 }
 function johtoWellGruntRoom(g){
  return g?.region==='Johto'&&g.area==='Slowpoke Well'&&g.kind==='rooms'&&g.id==='rocket-well-b1f-room'&&g.routeId==='johto:slowpoke-well'&&g.section==='177'&&g.group==='Slowpoke Well'&&g.label==='Slowpoke Well · B1F'&&g.roomOnly===true;
 }
 function johtoWellReturnGoal(g,p){
  return g?.region==='Johto'&&g.area==='Slowpoke Well'&&g.kind==='exits'&&g.id==='handoff:johto:azalea-town'&&g.section==='114'&&g.target==='74'&&g.directHandoff===true&&!g.referenceMapOnly&&p?.region==='Johto'&&p.area===g.area&&p.kind==='trainers'&&p.id==='npc:johto:slowpoke-well:proton'&&p.section==='177'&&p.key==='o4'&&p.script===3&&p.expected==='interaction';
 }
 const wellStorySpec=()=>storyEntrySpecs.find(s=>s.region==='IPKE'&&s.area==='Slowpoke Well');
 function johtoWellDirectory(d,spec=wellStorySpec()){
  return d?.unit===32&&!!spec&&spec.ids.every(id=>d.names[id]===spec.labels[id]&&referenceGroup(d,id)?.name===(id==='74'?'Azalea Town':'Slowpoke Well'));
 }
 async function planJohtoWellGruntsEntry({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  const g=targets?.goal,spec=wellStorySpec();
  if(region!=='IPKE'||!validRelease(release)||!johtoWellGruntRoom(g)||targets.roomRelease!==release||targets.sceneContinued||targets.lookupOnly||targets.prior||targets.hasPrior||targets.originArea||targets.leagueEntry||targets.navigationArrival&&targets.navigationArrival!=='Azalea Town'||targets.arrival&&!johtoSlowpokeExit(targets.arrival)||!johtoWellDirectory(directory,spec)||!warpMatcher||!roomMatcher||guideRoomSection(directory,g,roomMatcher)!=='177'||signal?.aborted)return null;
  try{
   const result=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher,ids:spec.ids,expectedDoors:spec.doors,unit:32});
   if(!result)return null;
   const {sections,doors}=result,incoming=doors[0][1],exit=doors[1][0],walk=guideReferenceWalk(sections.get('114'),32,incoming,exit,{portalEndpoints:true});
   if(targets.arrival&&(warpMatcher(targets.arrival.goal,sections.get('74').markers)!==doors[0][0]||warpMatcher(targets.arrival.reciprocal,sections.get('114').markers)!==incoming))return null;
   const rooms=[{section:'114',entry:openingPortalIdentity(incoming),exit:openingPortalIdentity(exit),next:'177',walkSupported:!!(walk?.length>1),storyPortalCue:!(walk?.length>1),storyMessage:'Enter the original Slowpoke Well stairs toward the Rocket group. Exact current walking approach is unverified.'},{section:'177',incomingSection:'114',incomingPortal:openingPortalIdentity(exit),entry:openingPortalIdentity(doors[1][1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:g.message}];
   return {release,from:'114',to:'177',rooms,ordered:true,partial:true,sourceLeg:rooms[0].walkSupported,destinationLeg:false,johtoWellGruntsEntry:true};
  }catch{return null}
 }
 async function planJohtoWellReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior,spec=wellStorySpec();
  if(region!=='IPKE'||!validRelease(release)||!johtoWellReturnGoal(g,p)||targets.exitRelease!==release||targets.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||!johtoWellDirectory(directory,spec)||!matcher||!warpMatcher||signal?.aborted)return null;
  const ids=[...spec.ids].reverse(),expectedDoors=[...spec.doors].reverse().map(([a,b])=>[b,a]);
  try{
   const result=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher,ids,expectedDoors,unit:32});
   if(!result)return null;
   const {sections,doors}=result,first=matcher(p,'177',sections.get('177').markers);
   if(!storyEntryMarker(first,spec.end)||first.referenceArea!=='Slowpoke Well'||warpMatcher(g.goal,sections.get('114').markers)!==doors[1][0]||warpMatcher(g.reciprocal,sections.get('74').markers)!==doors[1][1])return null;
   const walk=guideReferenceWalk(sections.get('114'),32,doors[0][1],doors[1][0],{portalEndpoints:true});
   const rooms=[{section:'177',sourceObjective:true,storySourceCue:true,storySourceMarker:spec.end,exit:openingPortalIdentity(doors[0][0]),next:'114',walkSupported:false,storyMessage:'After defeating Proton, return up the marked original staircase. Exact approach from the moving story encounter is unverified.'},{section:'114',incomingSection:'177',incomingPortal:openingPortalIdentity(doors[0][0]),entry:openingPortalIdentity(doors[0][1]),exit:openingPortalIdentity(doors[1][0]),next:'74',openingDoorwayCue:true,walkSupported:!!(walk?.length>1),storyPortalCue:!(walk?.length>1),storyMessage:'Leave the well through the marked original doorway. Exact current walking approach is unverified.'},{section:'74',incomingSection:'114',incomingPortal:openingPortalIdentity(doors[1][0]),entry:openingPortalIdentity(doors[1][1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Original Slowpoke Well doorway in Azalea Town. Continue toward the Gym; current arrival is not measured.'}];
   return {release,from:'177',to:'74',rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,navigationArrival:true,arrivalFrom:'Slowpoke Well',johtoWellReturn:true};
  }catch{return null}
 }
 const johtoBugsyMarker=Object.freeze({key:'o5',x:9,z:5,script:2,graphics:353,label:'Gym Leader Bugsy',role:'referenceTrainer'});
 function johtoBugsyGoal(g){
  return g?.region==='Johto'&&g.area==='Azalea Town'&&g.kind==='trainers'&&g.id==='npc:johto:azalea-town:gym-leader-bugsy'&&g.section==='180'&&g.key==='o5'&&g.script===2&&g.expected==='interaction';
 }
 function johtoWellTownExit(g){
  return g?.region==='Johto'&&g.area==='Slowpoke Well'&&g.kind==='exits'&&g.id==='handoff:johto:azalea-town'&&g.section==='114'&&g.target==='74'&&g.directHandoff===true&&!g.referenceMapOnly;
 }
 async function planJohtoBugsyApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,a=targets?.arrival,navigation=targets?.navigationArrival==='Slowpoke Well',fromWell=navigation||johtoWellTownExit(a);
  const ids=['74','136','180'],labels=['Azalea Town','Azalea Town · Gym entrance','Azalea Town · Gym'];
  if(region!=='IPKE'||!validRelease(release)||!johtoBugsyGoal(g)||targets.lookupOnly||targets.prior||a&&(!johtoWellTownExit(a)||navigation)||targets.navigationArrival&&!navigation||targets.originArea||targets.leagueEntry||directory.unit!==32||!ids.every((id,i)=>directory.names[id]===labels[i]&&referenceGroup(directory,id)?.name==='Azalea Town')||!matcher||!warpMatcher||signal?.aborted)return null;
  const sections=await Promise.all([...ids,...(fromWell?['114']:[])].map(async id=>{try{return (await client.section(region,id,release,signal)).section}catch{return null}}));
  if(signal?.aborted||!sections[0]?.complete_terrain)return null;
  const arrived=fromWell&&directory.names['114']==='Slowpoke Well · Entrance'&&referenceGroup(directory,'114')?.name==='Slowpoke Well'?johtoNamedPair(sections[0],sections[3],'74','114',[['w7',433,454,0],['w0',17,5,7]],directory):null;
  if(a&&(!arrived||warpMatcher(a.goal,sections[3].markers)!==arrived[1]||warpMatcher(a.reciprocal,sections[0].markers)!==arrived[0]))return null;
  const rooms=[{section:'74',...(arrived?{entry:openingPortalIdentity(arrived[0])}:{}),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Go to Bugsy’s Gym. The exact original entrance is unavailable; no route is inferred.'}];
  const pairs=[[['w2',405,471,0],['w0',7,11,2]],[['w1',7,3,0],['w0',9,37,1]]];
  for(let i=0;i<2;i++){
   const pair=johtoNamedPair(sections[i],sections[i+1],ids[i],ids[i+1],pairs[i],directory);
   if(!pair)break;
   const current=rooms.at(-1),entry=current.entry?sections[i].markers.find(m=>m.key===current.entry.key):null,walk=entry?guideReferenceWalk(sections[i],32,entry,pair[0],{portalEndpoints:true}):null;
   Object.assign(current,{exit:openingPortalIdentity(pair[0]),next:ids[i+1],openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(i===0&&!entry?{openingStartCue:true}:{storyPortalCue:!(walk?.length>1)}),storyMessage:i===0?'Go to the marked Azalea Gym entrance. Exact current walking approach is unverified.':'Use the marked original Gym room doorway. The current puzzle and exact walking route are unverified.'});
   rooms.push({section:ids[i+1],incomingSection:ids[i],incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'The next original Gym interaction reference is unavailable; no route is inferred.'});
  }
  const last=rooms.at(-1);
  if(last.section==='180'&&johtoGiftSceneProof(sections[2],g,johtoBugsyMarker,matcher))Object.assign(last,{openingUnavailable:false,destinationUnverified:true,storyDestinationMarker:johtoBugsyMarker,storyMessage:'Challenge Bugsy after navigating the Gym puzzle. Original leader reference only; actual puzzle state and exact walking tiles are unverified.'});
  return {release,from:'74',to:'180',rooms,ordered:true,partial:true,entranceCorridor:true,sourceLeg:false,destinationLeg:false,johtoBugsyApproach:true};
 }
 const johtoSilverMarker=Object.freeze({key:'o9',x:384,z:448,script:0,graphics:148,label:'Rival Silver',role:'referenceTrainer'});
 function johtoSilverGoal(g){
  return g?.region==='Johto'&&g.area==='Azalea Town'&&g.kind==='trainers'&&g.id==='npc:johto:azalea-town:silver'&&g.section==='74'&&g.key==='o9'&&g.script===0&&g.expected==='interaction';
 }
 async function planJohtoBugsyToSilver({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const p=targets?.prior,g=targets?.goal,ids=['180','136','74'],labels=['Azalea Town · Gym','Azalea Town · Gym entrance','Azalea Town'];
  if(region!=='IPKE'||!validRelease(release)||!johtoBugsyGoal(p)||!johtoSilverGoal(g)||targets.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||directory.unit!==32||!ids.every((id,i)=>directory.names[id]===labels[i]&&referenceGroup(directory,id)?.name==='Azalea Town')||!matcher||signal?.aborted)return null;
  const sections=await Promise.all(ids.map(async id=>{try{return (await client.section(region,id,release,signal)).section}catch{return null}}));
  if(signal?.aborted||!sections[0]?.complete_terrain)return null;
  const rooms=[{section:'180',sourceObjective:true,exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Leave Bugsy’s Gym after the battle. Exact original exit reference unavailable; no route is inferred.'}];
  if(johtoGiftSceneProof(sections[0],p,johtoBugsyMarker,matcher)){
   const specs=[[['w0',9,37,1],['w1',7,3,0]],[['w0',7,11,2],['w2',405,471,0]]];
   for(let i=0;i<2;i++){
    const pair=johtoNamedPair(sections[i],sections[i+1],ids[i],ids[i+1],specs[i],directory);
    if(!pair)break;
    const current=rooms.at(-1),entry=i?sections[i].markers.find(m=>m.key===current.entry?.key):null,walk=entry?guideReferenceWalk(sections[i],32,entry,pair[0],{portalEndpoints:true}):null;
    Object.assign(current,{exit:openingPortalIdentity(pair[0]),next:ids[i+1],openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(i===0?{storySourceCue:true,storySourceMarker:johtoBugsyMarker,storyMessage:'Leave the Gym leader room through the marked original doorway. Exact current puzzle route is unverified.'}:{storyPortalCue:!(walk?.length>1),storyMessage:'Leave the Gym entrance through the marked outdoor doorway. Exact walking approach is unverified.'})});
    rooms.push({section:ids[i+1],incomingSection:ids[i],incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'The next original scene reference is unavailable. No route is inferred.'});
   }
  }
  const last=rooms.at(-1);
  if(last.section==='74'&&johtoGiftSceneProof(sections[2],g,johtoSilverMarker,matcher))Object.assign(last,{openingUnavailable:false,destinationUnverified:true,storyDestinationMarker:johtoSilverMarker,storyMessage:'Look for the red-haired Rival Silver on the way toward Ilex Forest. The original moving story actor is a visual reference, not a verified live position or walking destination.'});
  return {release,from:'180',to:'74',rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,johtoBugsyToSilver:true};
 }
 function johtoIlexExit(g){
  return g?.region==='Johto'&&g.area==='Azalea Town'&&g.kind==='exits'&&g.id==='handoff:johto:ilex-forest'&&g.section==='100'&&g.target==='117'&&g.directHandoff===true&&!g.referenceMapOnly;
 }
 async function planJohtoSilverToIlex({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior,ids=['74','100','117'],labels=['Azalea Town','Azalea Town · Ilex Forest gatehouse','Ilex Forest · section 117'];
  if(region!=='IPKE'||!validRelease(release)||!johtoSilverGoal(p)||!johtoIlexExit(g)||targets.hasPrior!==true||targets.exitRelease!==release||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||directory.unit!==32||!ids.every((id,i)=>directory.names[id]===labels[i]&&referenceGroup(directory,id)?.name===(i===2?'Ilex Forest':'Azalea Town'))||!matcher||!warpMatcher||signal?.aborted)return null;
  const sections=await Promise.all(ids.map(async id=>{try{return (await client.section(region,id,release,signal)).section}catch{return null}}));
  if(signal?.aborted||!sections[0]?.complete_terrain)return null;
  const rooms=[{section:'74',sourceObjective:true,exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'After the rival battle, leave west toward Ilex Forest. Exact original gate reference unavailable.'}];
  if(johtoGiftSceneProof(sections[0],p,johtoSilverMarker,matcher)){
   const specs=[[['w0',392,462,0],['w0',10,7,0]],[['w1',1,7,0],['w0',15,80,1]]];
   for(let i=0;i<2;i++){
    const pair=johtoNamedPair(sections[i],sections[i+1],ids[i],ids[i+1],specs[i],directory);
    if(!pair||i===1&&(warpMatcher(g.goal,sections[i].markers)!==pair[0]||warpMatcher(g.reciprocal,sections[i+1].markers)!==pair[1]))break;
    const current=rooms.at(-1),entry=i?sections[i].markers.find(m=>m.key===current.entry?.key):null,walk=entry?guideReferenceWalk(sections[i],32,entry,pair[0],{portalEndpoints:true}):null;
    Object.assign(current,{exit:openingPortalIdentity(pair[0]),next:ids[i+1],openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(i===0?{storySourceCue:true,storySourceMarker:johtoSilverMarker,storyMessage:'Go to the marked Ilex Forest gatehouse after defeating Silver. His moving story position is not used as a walking start.'}:{storyPortalCue:!(walk?.length>1),storyMessage:'Use the marked original west gatehouse doorway. Exact current crossing is unverified.'})});
    rooms.push({section:ids[i+1],incomingSection:ids[i],incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:i===0?'The next original gatehouse doorway is unavailable; no route is inferred.':'Original Ilex Forest entrance. Continue to the Farfetch’d story puzzle when ready; current arrival is not measured.'});
   }
  }
  return {release,from:'74',to:'117',rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,navigationArrival:true,arrivalFrom:'Azalea Town',johtoSilverToIlex:true};
 }
 const johtoIlexCutMarker=Object.freeze({key:'o4',x:11,z:75,script:12,graphics:344,label:'Charcoal maker',role:'referenceGift'});
 function johtoIlexCutGoal(g){
  return g?.region==='Johto'&&g.area==='Ilex Forest'&&g.kind==='items'&&g.id==='cut'&&g.section==='117'&&g.key==='o4'&&g.script===12&&g.expected==='interaction';
 }
 function johtoIlexNorthExit(g){
  return g?.region==='Johto'&&g.area==='Ilex Forest'&&g.kind==='exits'&&g.id==='handoff:johto:route-34'&&g.section==='117'&&g.target==='171'&&g.directHandoff===true&&!g.referenceMapOnly;
 }
 // The Cut gift marks the end of the Farfetch’d puzzle, not its first
 // movement target. Show the exact original entrance and the giver, but
 // do not draw a misleading walk straight to the reward before recovery.
 async function planJohtoIlexPuzzleArrival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,a=targets?.arrival,nav=targets?.navigationArrival==='Azalea Town';
  if(region!=='IPKE'||!validRelease(release)||!johtoIlexCutGoal(g)||(!nav&&!johtoIlexExit(a)||nav&&a)||targets.lookupOnly||targets.prior||targets.hasPrior||targets.originArea||targets.leagueEntry||!matcher||!warpMatcher||directory.unit!==32||directory.names['100']!=='Azalea Town · Ilex Forest gatehouse'||directory.names['117']!=='Ilex Forest · section 117'||referenceGroup(directory,'100')?.name!=='Azalea Town'||referenceGroup(directory,'117')?.name!=='Ilex Forest'||signal?.aborted)return null;
  try{
   const [gate,forest]=await Promise.all(['100','117'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted)return null;
   const pair=johtoNamedPair(gate,forest,'100','117',[['w1',1,7,0],['w0',15,80,1]],directory),giver=johtoGiftSceneProof(forest,g,johtoIlexCutMarker,matcher);
   if(!pair||!giver||giver.movement!==14||giver.nativeRecordedFacing!=='north'||giver.nativeInitialFacing!=='north'||giver.nativeFacingMode!=='fixed movement type'||a&&(warpMatcher(a.goal,gate.markers)!==pair[0]||warpMatcher(a.reciprocal,forest.markers)!==pair[1]))return null;
   return {release,from:'117',to:'117',back:openingPortalIdentity(pair[1]),navigationArrival:true,arrivalFrom:'Azalea Town',sourceLeg:false,destinationLeg:false,partial:true,johtoIlexPuzzle:true};
  }catch{return null}
 }
 // A recorded Cut receipt is not proof that the tree is gone or that the
 // field action is available. Preserve the original north doorway and
 // the independent local gatehouse reference only, not a forest shortcut.
 async function planJohtoIlexNorthReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const p=targets?.prior,g=targets?.goal,ids=['117','171','38'],labels=['Ilex Forest · section 117','Route 34 · section 171','Route 34'];
  if(region!=='IPKE'||!validRelease(release)||!johtoIlexCutGoal(p)||!johtoIlexNorthExit(g)||targets.hasPrior!==true||targets.exitRelease!==release||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||directory.unit!==32||!ids.every((id,i)=>directory.names[id]===labels[i]&&referenceGroup(directory,id)?.name===(i?'Route 34':'Ilex Forest'))||!matcher||!warpMatcher||signal?.aborted)return null;
  const sections=await Promise.all(ids.map(async id=>{try{return (await client.section(region,id,release,signal)).section}catch{return null}}));
  if(signal?.aborted||!sections[0]?.complete_terrain)return null;
  const rooms=[{section:'117',sourceObjective:true,exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'After receiving Cut, use a permitted field action to continue north. The original exit reference is unavailable; no route is inferred.'}];
  if(johtoGiftSceneProof(sections[0],p,johtoIlexCutMarker,matcher)){
   const specs=[[['w2',12,18,1],['w1',5,12,2]],[['w0',5,2,0],['w0',372,449,0]]];
   for(let i=0;i<2;i++){
    const pair=johtoNamedPair(sections[i],sections[i+1],ids[i],ids[i+1],specs[i],directory);
    if(!pair||i===0&&(warpMatcher(g.goal,sections[i].markers)!==pair[0]||warpMatcher(g.reciprocal,sections[i+1].markers)!==pair[1]))break;
    const current=rooms.at(-1),entry=i?sections[i].markers.find(m=>m.key===current.entry?.key):null,walk=entry?guideReferenceWalk(sections[i],32,entry,pair[0],{portalEndpoints:true}):null;
    Object.assign(current,{exit:openingPortalIdentity(pair[0]),next:ids[i+1],openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(i===0?{storySourceCue:true,storySourceMarker:johtoIlexCutMarker,storyMessage:'After both birds and Cut, use a permitted field Cut action. The north forest doorway is marked, but no verified forest walking route or cleared-tree state is inferred.'}:{storyPortalCue:!(walk?.length>1),storyMessage:'Use the original north gatehouse doorway when you reach it. Exact current walking approach is unverified.'})});
    rooms.push({section:ids[i+1],incomingSection:ids[i],incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:i===0?'The next original gatehouse doorway is unavailable; no route is inferred.':'Original Route 34 gatehouse landing. Continue north toward Goldenrod City; exact current road crossing is unverified.'});
   }
  }
  return {release,from:'117',to:'38',rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,navigationArrival:true,arrivalFrom:'Ilex Forest',johtoIlexNorthReturn:true};
 }
 // Three source-reviewed gate corridors on the story-selected National
 // Park route. No inferred field permission, open gate or current position.
 // The first corridor retains the actual SquirtBottle gift room; the other
 // two begin on the original outdoor map, not an assumed entrance tile.
 const johtoStoryGateCorridors=Object.freeze([
  {id:'handoff:johto:glitter-lighthouse',area:'Olivine City',ids:['77','115'],cross:0,labels:['Olivine City','Lighthouse · 1F'],groups:['Olivine City','Lighthouse'],doors:[[['w3',301,263,0],['w0',8,17,3]]],message:'Enter the marked lighthouse doorway. Exact current walking approach and elevator access are unverified.',arrival:'Olivine lighthouse entrance'},
  {id:'handoff:johto:route-38',area:'Ecruteak City',ids:['80','78','172','42'],cross:1,labels:['Ecruteak City · Gym','Ecruteak City','Route 38 · section 172','Route 38'],groups:['Ecruteak City','Ecruteak City','Route 38','Route 38'],doors:[[['w0',16,53,7],['w7',376,183,0]],[['w8',358,166,0],['w0',10,7,8]],[['w1',1,7,0],['w0',351,166,1]]],source:{kind:'trainers',id:'npc:johto:ecruteak-city:gym-leader-morty',section:'80',key:'o1',script:2,expected:'interaction',marker:{key:'o1',x:10,z:8,script:2,graphics:355,label:'Gym Leader Morty',role:'referenceTrainer'}},message:'After defeating Morty, leave the Gym at the marked doorway. The current puzzle and exact walking approach are unverified.',arrival:'Route 38 east gate'},
  {id:'handoff:johto:route-35',area:'Goldenrod City',ids:['184','76','101','39'],cross:1,labels:['Flower Shop','Goldenrod City','Route 35 gatehouse','Route 35'],groups:['Goldenrod City','Goldenrod City','Route 35','Route 35'],doors:[[['w0',5,9,4],['w4',371,332,0]],[['w0',358,325,0],['w0',5,12,0]],[['w1',5,2,0],['w0',358,316,1]]],source:{kind:'items',id:'squirt',section:'184',key:'o0',script:1,expected:'interaction',marker:{key:'o0',x:3,z:5,script:1,graphics:325,label:'Flower shop woman',role:'referenceGift'}},message:'Leave the Flower Shop after receiving the SquirtBottle. Exact current walking approach is unverified.',arrival:'Goldenrod City north gate'},
  {id:'handoff:johto:national-park',area:'Route 35',ids:['39','102','96'],cross:1,labels:['Route 35','Route 35 · National Park / Pokéathlon gatehouse','National Park · section 96'],groups:['Route 35','Route 35','National Park'],doors:[[['w2',362,266,0],['w0',25,11,2]],[['w1',25,2,0],['w0',40,86,1]]],message:'Take the marked National Park gatehouse, not the Cut-gated shortcut. Exact current walking approach is unverified.',arrival:'National Park southern gate'},
  {id:'handoff:johto:route-36',area:'National Park',ids:['96','104','40'],cross:0,labels:['National Park · section 96','Route 36 · National Park gatehouse','Route 36'],groups:['National Park','Route 36','Route 36'],doors:[[['w2',75,39,0],['w0',1,7,2]],[['w1',10,7,1],['w1',374,237,1]]],message:'Cross the park to the marked east gate toward Route 36. Exact current walking approach is unverified.',arrival:'Route 36 west gate'},
  {id:'handoff:johto:burned-tower',area:'Ecruteak City',ids:['86','78','7'],cross:1,labels:['Ecruteak City · section 86','Ecruteak City','Burned Tower · 1F'],groups:['Ecruteak City','Ecruteak City','Burned Tower'],doors:[[['w0',7,17,4],['w4',397,173,0]],[['w0',376,149,0],['w0',15,26,0]]],source:{kind:'items',id:'surf',section:'86',key:'o2',script:1,expected:'interaction',marker:{key:'o2',x:8,z:12,script:1,graphics:341,label:'Dance Theater gentleman',role:'referenceGift'}},message:'Leave the Dance Theater after receiving Surf. The gentleman’s moving scene position is not used as a walking start.',arrival:'Burned Tower entrance'}
 ]);
 function johtoStoryGateCorridorGoal(g){
  return g?.region==='Johto'&&g.kind==='exits'&&g.directHandoff===true&&g.referenceMapOnly===true&&g.advisoryStoryDoor===true?johtoStoryGateCorridors.find(s=>s.area===g.area&&s.id===g.id&&s.ids[s.cross]===g.section&&s.ids[s.cross+1]===g.target):null;
 }
 async function planJohtoStoryGateCorridor({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior,spec=johtoStoryGateCorridorGoal(g),nav=targets?.navigationArrival;
  const incoming=nav==='Goldenrod City'&&spec?.area==='Route 35'?{id:'101',label:'Route 35 gatehouse',group:'Route 35',pair:[['w1',5,2,0],['w0',358,316,1]]}:nav==='Route 35'&&spec?.area==='National Park'?{id:'102',label:'Route 35 · National Park / Pokéathlon gatehouse',group:'Route 35',pair:[['w1',25,2,0],['w0',40,86,1]]}:null;
  if(region!=='IPKE'||!validRelease(release)||!spec||targets.exitRelease!==release||targets.lookupOnly||targets.arrival||nav&&!incoming||targets.originArea||targets.leagueEntry||directory.unit!==32||!matcher||!warpMatcher||!spec.ids.every((id,i)=>directory.names[id]===spec.labels[i]&&referenceGroup(directory,id)?.name===spec.groups[i])||signal?.aborted)return null;
  if(spec.source?(targets.hasPrior!==true||p?.region!=='Johto'||p.area!==spec.area||['kind','id','section','key','script','expected'].some(k=>p[k]!==spec.source[k])):p||targets.hasPrior)return null;
  const sections=await Promise.all(spec.ids.map(async id=>{try{return (await client.section(region,id,release,signal)).section}catch{return null}}));
  if(signal?.aborted||!sections[0]?.complete_terrain)return null;
  let arrived=null;
  if(incoming&&directory.names[incoming.id]===incoming.label&&referenceGroup(directory,incoming.id)?.name===incoming.group){
   try{const old=(await client.section(region,incoming.id,release,signal)).section;const pair=johtoNamedPair(old,sections[0],incoming.id,spec.ids[0],incoming.pair,directory);if(pair)arrived=pair[1];}catch{/* Keep only the known next doorway. */}
  }
  if(signal?.aborted)return null;
  const rooms=[{section:spec.ids[0],...(arrived?{entry:openingPortalIdentity(arrived)}:{}),...(spec.source?{sourceObjective:true}:{}),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'The next original gate reference is unavailable. No route is inferred.'}];
  if(!spec.source||johtoGiftSceneProof(sections[0],p,spec.source.marker,matcher)){
   for(let i=0;i<spec.doors.length;i++){
    const pair=johtoNamedPair(sections[i],sections[i+1],spec.ids[i],spec.ids[i+1],spec.doors[i],directory);
    if(!pair||i===spec.cross&&(warpMatcher(g.goal,sections[i].markers)!==pair[0]||warpMatcher(g.reciprocal,sections[i+1].markers)!==pair[1]))break;
    const current=rooms.at(-1),entry=current.entry?sections[i].markers.find(m=>m.key===current.entry.key):null,walk=entry?guideReferenceWalk(sections[i],32,entry,pair[0],{portalEndpoints:true}):null;
    Object.assign(current,{exit:openingPortalIdentity(pair[0]),next:spec.ids[i+1],openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(i===0?(spec.source?{storySourceCue:true,storySourceMarker:spec.source.marker}:arrived?{storyPortalCue:!(walk?.length>1)}:{openingStartCue:true}):{storyPortalCue:!(walk?.length>1)}),storyMessage:i===0?spec.message:'Use the marked original gatehouse doorway when you reach it. Exact current route and access are unverified.'});
    rooms.push({section:spec.ids[i+1],incomingSection:spec.ids[i],incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:i===spec.doors.length-1?'Original '+spec.arrival+' landing. Continue with the next Guide step; current arrival is not measured.':'The next original gate reference is unavailable. No route is inferred.'});
   }
  }
  return {release,from:spec.ids[0],to:spec.ids.at(-1),rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,navigationArrival:true,arrivalFrom:nav||spec.area,johtoStoryGateCorridor:true};
 }
 function johtoLighthouseGoal(g){
  return g?.region==='Johto'&&g.area==='Glitter Lighthouse'&&g.kind==='npcs'&&g.id==='interaction:johto:glitter-lighthouse:jasmine-amphy'&&g.section==='225'&&g.key==='o1'&&g.script===1&&g.expected==='interaction';
 }
 // First visit: use only reciprocal ordinary stairs; no elevator shortcut
 // or puzzle/drop tile is inferred. Stop at the first unresolved passage.
 async function planJohtoLighthouseAscent({client,region,release,directory,targets,signal}){
  const g=targets?.goal,ids=['115','220','222','223'],labels=['Lighthouse · 1F','Lighthouse · 2F','Lighthouse · 3F','Lighthouse · 4F'],nav=targets?.navigationArrival;
  if(region!=='IPKE'||!validRelease(release)||!johtoLighthouseGoal(g)||targets.prior||targets.hasPrior||targets.lookupOnly||targets.arrival||targets.originArea||targets.leagueEntry||nav&&nav!=='Olivine City'||directory.unit!==32||ids.some((id,i)=>directory.names[id]!==labels[i]||referenceGroup(directory,id)?.name!=='Lighthouse')||signal?.aborted)return null;
  try{
   const sections=await Promise.all(ids.map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted||!sections[0]?.complete_terrain)return null;
   let entered=null;
   if(nav&&directory.names['77']==='Olivine City'&&referenceGroup(directory,'77')?.name==='Olivine City'){
    const city=(await client.section(region,'77',release,signal)).section,door=johtoNamedPair(city,sections[0],'77','115',[['w3',301,263,0],['w0',8,17,3]],directory);if(door)entered=door[1];
   }
   const rooms=[{section:'115',...(entered?{entry:openingPortalIdentity(entered)}:{}),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Take the stairs, not an assumed elevator. The next original passage is unavailable.'}];
   const specs=[[['w2',2,3,0],['w0',5,3,2]],[['w1',13,6,0],['w0',13,7,1]],[['w1',10,7,0],['w0',10,7,1]]];
   for(let i=0;i<specs.length;i++){
    // Third floor has two separate connections to 4F. Only the original
    // east-side stair is reachable from the selected 2F arrival.
    let pair=i<2?johtoNamedPair(sections[i],sections[i+1],ids[i],ids[i+1],specs[i],directory):null;
    const cur=rooms.at(-1),entry=cur.entry?sections[i].markers.find(m=>m.key===cur.entry.key):null;
    if(i===2&&entry){
     const [a,b]=specs[i],one=(s,key,x,z,t,tw,rx,rz)=>s.markers.filter(m=>m.key===key&&m.type==='warp'&&m.status==='linked'&&m.reciprocal===true&&m.x===x&&m.z===z&&String(m.target)===t&&m.target_warp===tw&&JSON.stringify(m.arrival)===JSON.stringify([rx,rz])&&unconditionalGuideDoor(m)&&guideDoorCovered(m,s,directory.names,32)&&s.markers.filter(n=>n.type==='warp'&&n.x===x&&n.z===z).length===1);
     const aa=one(sections[i],...a.slice(0,3),ids[i+1],a[3],b[1],b[2]),bb=one(sections[i+1],...b.slice(0,3),ids[i],b[3],a[1],a[2]),other=sections[i].markers.find(m=>m.key==='w3');
     if(aa.length===1&&bb.length===1&&guideReferenceWalk(sections[i],32,entry,aa[0],{portalEndpoints:true})?.length>1&&other&&!(guideReferenceWalk(sections[i],32,entry,other,{portalEndpoints:true})?.length>1))pair=[aa[0],bb[0]];
    }
    if(!pair)break;
    const walk=entry?guideReferenceWalk(sections[i],32,entry,pair[0],{portalEndpoints:true}):null;
    Object.assign(cur,{exit:openingPortalIdentity(pair[0]),next:ids[i+1],openingUnavailable:false,walkSupported:!!(walk?.length>1),...(entry?{storyPortalCue:!(walk?.length>1)}:{openingStartCue:true}),storyMessage:'Take the marked original staircase. Exact current walking path and puzzle state are unverified.'});
    rooms.push({section:ids[i+1],incomingSection:ids[i],incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:i===2?'Continue the lighthouse puzzle from this floor. The next exact exterior/drop passage to Jasmine is unverified; no guessed path is shown.':'The next original staircase reference is unavailable; no route is inferred.'});
   }
   return {release,from:'115',to:'223',rooms,ordered:true,entranceCorridor:true,partial:true,sourceLeg:false,destinationLeg:false,johtoLighthouseAscent:true};
  }catch{return null}
 }
 function johtoSudowoodoGoal(g){
  return g?.region==='Johto'&&g.area==='Route 36'&&g.kind==='npcs'&&g.id==='interaction:johto:route-36:sudowoodo-roadblock'&&g.section==='40'&&g.key==='o4'&&g.script===1&&g.expected==='interaction';
 }
 async function planJohtoSudowoodoArrival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const g=targets?.goal;
  if(region!=='IPKE'||!validRelease(release)||!johtoSudowoodoGoal(g)||targets.navigationArrival!=='National Park'||targets.prior||targets.hasPrior||targets.lookupOnly||targets.arrival||targets.originArea||targets.leagueEntry||directory.unit!==32||directory.names['104']!=='Route 36 · National Park gatehouse'||directory.names['40']!=='Route 36'||['104','40'].some(id=>referenceGroup(directory,id)?.name!=='Route 36')||!matcher||signal?.aborted)return null;
  try{
   const [gate,road]=await Promise.all(['104','40'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted)return null;
   const pair=johtoNamedPair(gate,road,'104','40',[['w1',10,7,1],['w1',374,237,1]],directory),actor=matcher(g,'40',road.markers);
   if(!pair||!actor||actor.type!=='object'||actor.key!=='o4'||actor.x!==415||actor.z!==246||actor.script!==1||actor.referenceArea!=='Route 36'||actor.referenceCandidate!==true)return null;
   // The roadblock is a story-gated interaction, not a measured live
   // position or a verified walk from the selected gatehouse.
   return {release,from:'40',to:'40',back:openingPortalIdentity(pair[1]),navigationArrival:true,arrivalFrom:'National Park',destinationLeg:false,sourceLeg:false,partial:true,johtoSudowoodoArrival:true};
  }catch{return null}
 }
 const johtoTheaterRocketMarker=Object.freeze({key:'o9',x:7,z:6,script:4,graphics:222,label:'Rocket Grunt',role:'referenceTrainer',mapOnly:true});
 function johtoTheaterRocketGoal(g){
  return g?.region==='Johto'&&g.area==='Ecruteak City'&&g.kind==='trainers'&&g.id==='npc:johto:ecruteak-city:rocket-grunt'&&g.section==='86'&&g.key==='o9'&&g.script===4&&g.expected==='interaction';
 }
 async function planJohtoTheaterApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const g=targets?.goal;
  if(region!=='IPKE'||!validRelease(release)||!johtoTheaterRocketGoal(g)||targets.lookupOnly||targets.prior||targets.hasPrior||targets.arrival||targets.originArea||targets.leagueEntry||targets.navigationArrival&&targets.navigationArrival!=='Route 37'||directory.unit!==32||directory.names['78']!=='Ecruteak City'||directory.names['86']!=='Ecruteak City · section 86'||['78','86'].some(id=>referenceGroup(directory,id)?.name!=='Ecruteak City')||!matcher||signal?.aborted)return null;
  try{
   const [city,theater]=await Promise.all(['78','86'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted||!city?.complete_terrain)return null;
   const rooms=[{section:'78',exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Go to Ecruteak Dance Theater. Its original doorway reference is unavailable; no route is inferred.'}];
   const pair=johtoNamedPair(city,theater,'78','86',[['w4',397,173,0],['w0',7,17,4]],directory);
   if(pair){
    Object.assign(rooms[0],{exit:openingPortalIdentity(pair[0]),next:'86',openingStartCue:true,openingDoorwayCue:true,openingUnavailable:false,storyMessage:'Enter the marked Dance Theater doorway. The Route 37 crossing and exact street walking approach are unverified.'});
    const actor=johtoGiftSceneProof(theater,g,johtoTheaterRocketMarker,matcher);
    rooms.push({section:'86',incomingSection:'78',incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,...(actor?{destinationUnverified:true,storyDestinationMarker:johtoTheaterRocketMarker,storyMessage:'Defeat the Rocket Grunt in the Dance Theater. Original moving story actor reference only; exact current position and walking approach are unverified.'}:{openingUnavailable:true,storyMessage:'The exact original Rocket actor reference is unavailable; no route is inferred.'})});
   }
   return {release,from:'78',to:'86',rooms,ordered:true,entranceCorridor:true,sourceLeg:false,destinationLeg:false,partial:true,johtoTheaterApproach:true};
  }catch{return null}
 }
 const johtoBurnedSilverMarker=Object.freeze({key:'o0',x:23,z:14,script:0,graphics:148,label:'Rival Silver',role:'referenceTrainer',mapOnly:true});
 function johtoBurnedSilverGoal(g){
  return g?.region==='Johto'&&g.area==='Burned Tower'&&g.kind==='trainers'&&g.id==='npc:johto:burned-tower:rival-silver'&&g.section==='7'&&g.key==='o0'&&g.script===0&&g.expected==='interaction';
 }
 async function planJohtoBurnedRivalArrival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const g=targets?.goal;
  if(region!=='IPKE'||!validRelease(release)||!johtoBurnedSilverGoal(g)||targets.navigationArrival!=='Ecruteak City'||targets.lookupOnly||targets.prior||targets.hasPrior||targets.arrival||targets.originArea||targets.leagueEntry||directory.unit!==32||directory.names['78']!=='Ecruteak City'||directory.names['7']!=='Burned Tower · 1F'||referenceGroup(directory,'78')?.name!=='Ecruteak City'||referenceGroup(directory,'7')?.name!=='Burned Tower'||!matcher||signal?.aborted)return null;
  try{
   const [city,tower]=await Promise.all(['78','7'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted)return null;
   const pair=johtoNamedPair(city,tower,'78','7',[['w0',376,149,0],['w0',15,26,0]],directory),actor=johtoGiftSceneProof(tower,g,johtoBurnedSilverMarker,matcher);
   if(!pair||!actor)return null;
   return {release,from:'7',to:'7',back:openingPortalIdentity(pair[1]),navigationArrival:true,arrivalFrom:'Ecruteak City',destinationLeg:false,sourceLeg:false,partial:true,johtoBurnedRivalArrival:true};
  }catch{return null}
 }
 const johtoBeastsMarker=Object.freeze({key:'o0',x:15,z:16,script:0,graphics:1039,label:'Legendary beasts (basement scene)',role:'referenceNpc',mapOnly:true});
 function johtoBeastsGoal(g){
  return g?.region==='Johto'&&g.area==='Burned Tower'&&g.kind==='npcs'&&g.id==='interaction:johto:burned-tower:beasts-scene'&&g.section==='217'&&g.regionalScene==='johto:burned-tower|interaction:johto:burned-tower:beasts-scene'&&g.expected==='interaction'&&Array.isArray(g.sharedMembers)&&g.sharedMembers.length===3;
 }
 function johtoBurnedTownExit(g){
  return g?.region==='Johto'&&g.area==='Burned Tower'&&g.kind==='exits'&&g.id==='handoff:johto:ecruteak-city'&&g.section==='7'&&g.target==='78'&&g.directHandoff===true&&!g.referenceMapOnly;
 }
 function johtoBurnedDirectory(d){
  return d?.unit===32&&d.names?.['7']==='Burned Tower · 1F'&&d.names?.['217']==='Burned Tower · B1F'&&['7','217'].every(id=>referenceGroup(d,id)?.name==='Burned Tower');
 }
 function johtoBurnedStair(a,b,d){
  return johtoBurnedDirectory(d)?johtoNamedPair(a,b,'7','217',[['w1',22,16,0],['w0',23,16,1]],d):null;
 }
 async function planJohtoBurnedBeasts({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,groupMatcher=root.V5MapNpcCard?.guideRegionalSceneGroupMarkers}){
  const p=targets?.prior,g=targets?.goal;
  if(region!=='IPKE'||!validRelease(release)||!johtoBurnedSilverGoal(p)||!johtoBeastsGoal(g)||targets.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||!johtoBurnedDirectory(directory)||!matcher||!groupMatcher||signal?.aborted)return null;
  try{
   const [tower,basement]=await Promise.all(['7','217'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted||!tower?.complete_terrain)return null;
   const room={section:'7',sourceObjective:true,exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'After the rival battle, descend into Burned Tower. The exact original staircase reference is unavailable; no route is inferred.'},rooms=[room];
   const pair=johtoBurnedStair(tower,basement,directory),first=johtoGiftSceneProof(tower,p,johtoBurnedSilverMarker,matcher);
   if(pair&&first){
    Object.assign(room,{exit:openingPortalIdentity(pair[0]),next:'217',openingUnavailable:false,storySourceCue:true,storySourceMarker:johtoBurnedSilverMarker,storyMessage:'After Silver, descend the marked original staircase. His moving story position is not used as a walking start.'});
    const actors=groupMatcher(g,'217',basement.markers),last=matcher(g,'217',basement.markers);
    rooms.push({section:'217',incomingSection:'7',incomingPortal:openingPortalIdentity(pair[0]),entry:openingPortalIdentity(pair[1]),exit:null,next:null,walkSupported:false,...(actors.length===3&&actors.includes(last)&&storyEntryMarker(last,johtoBeastsMarker)?{destinationUnverified:true,storyDestinationMarker:johtoBeastsMarker,storyMessage:'Approach the three legendary beasts to trigger their story scene. Original group appearance only; exact current positions, activation and walking route are unverified.'}:{openingUnavailable:true,storyMessage:'The complete original beast group is unavailable; no scene positions or path are inferred.'})});
   }
   return {release,from:'7',to:'217',rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,johtoBurnedBeasts:true};
  }catch{return null}
 }
 async function planJohtoBurnedReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,groupMatcher=root.V5MapNpcCard?.guideRegionalSceneGroupMarkers}){
  const p=targets?.prior,g=targets?.goal;
  if(region!=='IPKE'||!validRelease(release)||!johtoBeastsGoal(p)||!johtoBurnedTownExit(g)||targets.hasPrior!==true||targets.exitRelease!==release||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.originArea||targets.leagueEntry||!johtoBurnedDirectory(directory)||directory.names['78']!=='Ecruteak City'||referenceGroup(directory,'78')?.name!=='Ecruteak City'||!matcher||!warpMatcher||!groupMatcher||signal?.aborted)return null;
  try{
   const [basement,tower,city]=await Promise.all(['217','7','78'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted||!basement?.complete_terrain)return null;
   const rooms=[{section:'217',sourceObjective:true,exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'After the legendary beasts scene, return upstairs. Exact original stair reference unavailable.'}];
   const actors=groupMatcher(p,'217',basement.markers),first=matcher(p,'217',basement.markers),stair=johtoBurnedStair(tower,basement,directory);
   if(stair&&actors.length===3&&actors.includes(first)&&storyEntryMarker(first,johtoBeastsMarker)){
    Object.assign(rooms[0],{exit:openingPortalIdentity(stair[1]),next:'7',openingUnavailable:false,storySourceCue:true,storySourceMarker:johtoBeastsMarker,storyMessage:'Return up the marked staircase after the beast scene. Their scripted positions are not a measured walking start.'});
    const upper={section:'7',incomingSection:'217',incomingPortal:openingPortalIdentity(stair[1]),entry:openingPortalIdentity(stair[0]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'The original tower doorway is unavailable; no route out is inferred.'};rooms.push(upper);
    const out=johtoNamedPair(tower,city,'7','78',[['w0',15,26,0],['w0',376,149,0]],directory);
    if(out&&warpMatcher(g.goal,tower.markers)===out[0]&&warpMatcher(g.reciprocal,city.markers)===out[1]){
     const walk=guideReferenceWalk(tower,32,stair[0],out[0],{portalEndpoints:true});
     Object.assign(upper,{exit:openingPortalIdentity(out[0]),next:'78',openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),storyPortalCue:!(walk?.length>1),storyMessage:'Leave the tower via the marked original doorway. Exact current walking approach is unverified.'});
     rooms.push({section:'78',incomingSection:'7',incomingPortal:openingPortalIdentity(out[0]),entry:openingPortalIdentity(out[1]),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Original Burned Tower doorway in Ecruteak. Continue toward Morty when ready; current arrival is not measured.'});
    }
   }
   return {release,from:'217',to:'78',rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false,navigationArrival:true,arrivalFrom:'Burned Tower',johtoBurnedReturn:true};
  }catch{return null}
 }
 const johtoMortyMarker=Object.freeze({key:'o1',x:10,z:8,script:2,graphics:355,label:'Gym Leader Morty',role:'referenceTrainer'});
 function johtoMortyGoal(g){
  return g?.region==='Johto'&&g.area==='Ecruteak City'&&g.kind==='trainers'&&g.id==='npc:johto:ecruteak-city:gym-leader-morty'&&g.section==='80'&&g.key==='o1'&&g.script===2&&g.expected==='interaction';
 }
 async function planJohtoMortyApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,a=targets?.arrival,nav=targets?.navigationArrival==='Burned Tower',fromTower=nav||johtoBurnedTownExit(a);
  if(region!=='IPKE'||!validRelease(release)||!johtoMortyGoal(g)||targets.lookupOnly||targets.prior||a&&(!johtoBurnedTownExit(a)||nav)||targets.navigationArrival&&!nav||targets.originArea||targets.leagueEntry||directory.unit!==32||directory.names['78']!=='Ecruteak City'||directory.names['80']!=='Ecruteak City · Gym'||['78','80'].some(id=>referenceGroup(directory,id)?.name!=='Ecruteak City')||!matcher||!warpMatcher||signal?.aborted)return null;
  try{
   const [city,gym]=await Promise.all(['78','80'].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(signal?.aborted||!city?.complete_terrain)return null;
   let arrived=null;
   if(fromTower&&directory.names['7']==='Burned Tower · 1F'&&referenceGroup(directory,'7')?.name==='Burned Tower'){
    const tower=(await client.section(region,'7',release,signal)).section,pair=johtoNamedPair(tower,city,'7','78',[['w0',15,26,0],['w0',376,149,0]],directory);
    if(a&&(!pair||warpMatcher(a.goal,tower.markers)!==pair[0]||warpMatcher(a.reciprocal,city.markers)!==pair[1]))return null;
    if(pair)arrived=pair[1];
   }
   if(a&&!arrived||signal?.aborted)return null;
   const rooms=[{section:'78',...(arrived?{entry:openingPortalIdentity(arrived)}:{}),exit:null,next:null,walkSupported:false,openingUnavailable:true,storyMessage:'Go to Morty’s Gym. Its exact original entrance reference is unavailable; no route is inferred.'}];
   const door=johtoNamedPair(city,gym,'78','80',[['w7',376,183,0],['w0',16,53,7]],directory);
   if(door){
    const walk=arrived?guideReferenceWalk(city,32,arrived,door[0],{portalEndpoints:true}):null;
    Object.assign(rooms[0],{exit:openingPortalIdentity(door[0]),next:'80',openingDoorwayCue:true,openingUnavailable:false,walkSupported:!!(walk?.length>1),...(arrived?{storyPortalCue:!(walk?.length>1)}:{openingStartCue:true}),storyMessage:'Go to the marked Ecruteak Gym entrance. Exact current street walking approach is unverified.'});
    const last=johtoGiftSceneProof(gym,g,johtoMortyMarker,matcher);
    rooms.push({section:'80',incomingSection:'78',incomingPortal:openingPortalIdentity(door[0]),entry:openingPortalIdentity(door[1]),exit:null,next:null,walkSupported:false,...(last?{destinationUnverified:true,storyDestinationMarker:johtoMortyMarker,storyMessage:'Challenge Morty after following the Gym puzzle instructions. Original leader reference only; current puzzle state and exact walking tiles are unverified.'}:{openingUnavailable:true,storyMessage:'The original leader reference is unavailable; no walking approach is inferred.'})});
   }
   return {release,from:'78',to:'80',rooms,ordered:true,entranceCorridor:true,partial:true,sourceLeg:false,destinationLeg:false,johtoMortyApproach:true};
  }catch{return null}
 }
 // Pallet lab departure after the actual first rival or Pokédex action.
 // The canonical next area is Route 1, but the original lab doorway leads
 // only to Pallet Town. Never convert that room portal into a Route 1 warp.
 function kantoLabDepartureScope(region,release,directory,targets){
  const p=targets?.prior,g=targets?.goal;
  const kind=p?.kind==='trainers'&&p.id==='npc:kanto:pallet-gary-first'&&p.key==='object7'?'rival':p?.kind==='items'&&p.id==='oak-dex'&&p.key==='object3'?'dex':null;
  if(region!=='BPRE'||!validRelease(release)||targets?.kantoLabDeparture!==true||targets.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.originArea||targets.navigationArrival||targets.leagueEntry||!kind||!kantoLabDirectory(directory)||directory.names['3_0']!=='Pallet Town'||referenceGroup(directory,'3_0')?.name!=='Pallet Town'||directory.groups['Pallet Town'].filter(id=>String(id)==='3_0').length!==1||p.region!=='Kanto'||p.area!=='Pallet Town'||p.section!==kantoLabId||p.script!=='unresolved'||p.expected!=='interaction'||g?.id!==p.id||g?.kind!==p.kind||g?.section!==p.section||g?.key!==p.key||g?.script!==p.script||g?.region!==p.region||g?.area!==p.area)return null;
  return kind;
 }
 async function planKantoLabDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const kind=kantoLabDepartureScope(region,release,directory,targets);
  if(!kind||!matcher||signal?.aborted)return null;
  try{
   const [out,lab]=await Promise.all(['3_0',kantoLabId].map(id=>client.section(region,id,release,signal)));
   if(signal?.aborted)return null;
   const a=lab.section,b=out.section,pair=kantoLabPortalPair(b,a,directory),actor=kantoLabActor(a,kantoLabActors[kind==='rival'?1:0]);
   if(!pair||!actor||matcher(targets.prior,kantoLabId,a.markers)!==actor)return null;
   // Gary moves during the scripted battle, so his original staging tile
   // cannot determine the player's last position. For the source-linked
   // Pokédex gift, use the existing conservative fixed/unique approach.
   const walk=kind==='dex'?guideReferenceWalk(a,1,actor,pair[1],{portalEndpoints:true}):null;
   return {release,from:kantoLabId,to:'3_0',door:openingPortalIdentity(pair[1]),back:openingPortalIdentity(pair[0]),sourceLeg:!!(walk?.length>1),destinationLeg:false,partial:true,kantoLabDeparture:true,departureKind:kind};
  }catch{return null;}
 }
 function kantoLabNorthApproach(section,entry,directory){
  if(!entry||entry.type!=='warp'||entry.status!=='linked'||entry.key!=='w2'||entry.x!==16||entry.z!==13||String(entry.target)!==kantoLabId||entry.arrival?.[0]!==6||entry.arrival?.[1]!==12||!unconditionalGuideDoor(entry)||!warpHitBox(entry,section,directory.names,1)||!coveredOriginalTriggerTiles(section,kantoOakTriggers))return null;
  // The original north-grass tiles are a source-backed approach landmark,
  // NOT an active Oak event after this stage, nor measured border crossing.
  const walks=kantoOakTriggers.map(([x,z],i)=>referenceWalkBetween(section,1,entry,{key:'reviewed-north-grass-'+i,x,z},true,false,true)).filter(p=>p?.length>1);
  return {tiles:kantoOakTriggers,walk:walks.sort((a,b)=>a.length-b.length)[0]||null};
 }
 // Bill's completed ticket scene is inside the Sea Cottage, not at the
 // Route 25 road boundary. Original factual map IDs, portal rows, dimensions
 // and the reciprocal west/east offset 0: pret/pokefirered data/maps/
 // {Route25,Route25_SeaCottage,Route24}/map.json and data/layouts/layouts.json.
 // PokeMMO route order is already documented by the Guide. No inferred
 // player position from either Bill appearance; only a verified local
 // reference segment from the outdoor doorway to a compatible border tile.
 const billCottage='30_0',billRoute25='3_44',billRoute24='3_43';
 function kantoBillDepartureScope(region,release,directory,targets,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const p=targets?.prior,g=targets?.goal;
  return !!(region==='BPRE'&&directory?.unit===1&&validRelease(release)&&targets?.kantoBillDeparture===true&&targets.hasPrior===true&&!targets.lookupOnly&&!targets.arrival&&!targets.navigationArrival&&!targets.originArea&&!targets.leagueEntry&&p?.region==='Kanto'&&p.area==='Route 25'&&p.routeId==='kanto:route-25'&&p.kind==='rooms'&&p.id==='bill-ticket'&&p.section===billCottage&&g?.kind===p.kind&&g.id===p.id&&g.section===p.section&&guideRoomSection(directory,p,roomMatcher)===billCottage&&guideRoomSection(directory,g,roomMatcher)===billCottage&&directory.names[billRoute25]==='Route 25'&&referenceGroup(directory,billRoute25)?.name==='Route 25'&&directory.groups['Route 25'].filter(id=>String(id)===billRoute25).length===1);
 }
 function kantoBillRoomProof(section,goal,appearance=root.V5MapNpcCard?.guideRoomAppearance,alternate=root.V5MapNpcCard?.guideRoomAlternateAppearance){
  const before=appearance?.(goal,billCottage,section?.markers),after=alternate?.(goal,billCottage,section?.markers);
  return before&&after&&before!==after&&coveredOriginalTile(section,before.x,before.z)&&coveredOriginalTile(section,after.x,after.z);
 }
 function kantoBillDoorPair(inside,outside,directory){
  if(inside?.complete_terrain!==true||outside?.complete_terrain!==true||!Array.isArray(inside.markers)||!Array.isArray(outside.markers))return null;
  const pair=reciprocalGuideDoors(inside,outside,billCottage,billRoute25,directory,1);
  if(!pair||pair[0].key!=='w1'||pair[0].x!==7||pair[0].z!==9||pair[1].key!=='w0'||pair[1].x!==51||pair[1].z!==4||(pair[0].target_warp!==undefined&&String(pair[0].target_warp)!=='0')||(pair[1].target_warp!==undefined&&String(pair[1].target_warp)!=='1'))return null;
  // The three interior tiles all lead out of this same aperture. Reject
  // any competing doorway or conflicting return instead of guessing.
  const ins=inside.markers.filter(m=>m.type==='warp'&&String(m.target)===billRoute25),outs=outside.markers.filter(m=>m.type==='warp'&&String(m.target)===billCottage);
  if(outs.length!==1||ins.length!==3)return null;
  for(let i=0;i<3;i++){
   const hits=ins.filter(m=>m.key==='w'+i),m=hits[0];
   if(hits.length!==1||m.x!==6+i||m.z!==9||m.status!=='linked'||!oneTileDoor(m)||m.conditional||m.oneWay||m.requires!==undefined&&(!Array.isArray(m.requires)||m.requires.length!==0)||m.arrival?.length!==2||m.arrival[0]!==51||m.arrival[1]!==4||m.target_warp!==undefined&&String(m.target_warp)!=='0'||!warpHitBox(m,inside,directory.names,1))return null;
  }
  return pair;
 }
 function billBorderGrid(section,w,h){
  if(section?.complete_terrain!==true||JSON.stringify(section.bounds)!==JSON.stringify([0,0,w,h])||(section.walkGridUnit||1)!==1||typeof section.walkGrid!=='string'||section.walkGrid.length>10000||!Array.isArray(section.markers))return null;
  try{const grid=Uint8Array.from(atob(section.walkGrid),c=>c.charCodeAt(0));return grid.length===w*h?grid:null;}catch{return null}
 }
 function billBorderClear(section,x,z){
  return coveredOriginalTile(section,x,z)&&!section.markers.some(m=>['object','actor','warp','background','interactable'].includes(m.type)&&Number.isInteger(m.x)&&Number.isInteger(m.z)&&x>=m.x&&z>=m.z&&x<m.x+(m.footprint?.[0]||1)&&z<m.z+(m.footprint?.[1]||1));
 }
 function kantoBillWestCandidates(outside,west){
  const a=billBorderGrid(outside,72,20),b=billBorderGrid(west,24,40);
  if(!a||!b)return [];
  // Original offset 0: Route 25 left edge corresponds to Route 24's right
  // edge. Only equal, nonzero native grid values and clear covered tiles.
  return Array.from({length:20},(_,z)=>z).filter(z=>a[z*72]>0&&a[z*72]===b[z*24+23]&&billBorderClear(outside,0,z)&&billBorderClear(west,23,z));
 }
 function kantoBillWestApproach(outside,entry,candidates){
  if(!entry||entry.type!=='warp'||entry.status!=='linked'||entry.key!=='w0'||entry.x!==51||entry.z!==4||String(entry.target)!==billCottage||entry.arrival?.[0]!==7||entry.arrival?.[1]!==9||!unconditionalGuideDoor(entry)||!Array.isArray(candidates)||!billBorderGrid(outside,72,20))return null;
  const paths=candidates.filter(z=>Number.isInteger(z)&&z>=0&&z<20&&billBorderClear(outside,0,z)).map(z=>({z,walk:referenceWalkBetween(outside,1,entry,{key:'route25-west-border-'+z,x:0,z},true,false,true)})).filter(p=>p.walk?.length>1);
  return paths.sort((a,b)=>a.walk.length-b.walk.length||a.z-b.z)[0]||null;
 }
 async function planKantoBillDeparture({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearance=root.V5MapNpcCard?.guideRoomAppearance,alternate=root.V5MapNpcCard?.guideRoomAlternateAppearance}){
  if(!kantoBillDepartureScope(region,release,directory,targets,roomMatcher)||signal?.aborted)return null;
  try{
   const [inside,outside]=await Promise.all([billCottage,billRoute25].map(id=>client.section(region,id,release,signal)));
   const a=inside.section,b=outside.section,pair=kantoBillDoorPair(a,b,directory);
   if(signal?.aborted||!pair||!kantoBillRoomProof(a,targets.prior,appearance,alternate))return null;
   let west=[];
   if(directory.names[billRoute24]==='Route 24'&&referenceGroup(directory,billRoute24)?.name==='Route 24'&&directory.groups['Route 24'].filter(id=>String(id)===billRoute24).length===1){
    try{const next=await client.section(region,billRoute24,release,signal);west=kantoBillWestCandidates(b,next.section);}catch{/* Keep the cottage doorway even when the boundary proof is unavailable. */}
   }
   // All three original tiles reach the identical outdoor landing;
   // only the central tile is the inverse of the outside portal.
   const aperture=a.markers.filter(m=>m.type==='warp'&&String(m.target)===billRoute25).map(m=>({...portalIdentity(m),strictReciprocal:false,...(m.target_warp===undefined?{}:{target_warp:m.target_warp})}));
   return signal?.aborted?null:{release,from:billCottage,to:billRoute25,door:portalIdentity(pair[0]),back:portalIdentity(pair[1]),sourceLeg:false,destinationLeg:false,partial:true,kantoBillDeparture:true,west,aperture};
  }catch{return null}
 }
 function threeTileArrivalEntry(journey,entry,from,matcher=root.V5MapNpcCard?.guideWarpMarker){
  const m=entry?.marker;
  return entry?.from===from&&Array.isArray(journey?.aperture)&&journey.aperture.length===3&&oneTileDoor(m)&&!m.conditional&&!m.oneWay&&(m.requires===undefined||Array.isArray(m.requires)&&m.requires.length===0)&&journey.aperture.filter(d=>matcher?.(d,[m])===m).length===1;
 }
 function kantoBillArrivalEntry(journey,entry,matcher=root.V5MapNpcCard?.guideWarpMarker){
  return journey?.kantoBillDeparture===true&&threeTileArrivalEntry(journey,entry,billCottage,matcher);
 }
 // Reciprocal original Route 24 → Cerulean City south/north offsets
 // -12/+12 (pret/pokefirered map.json), section 3_3, 48 x 40 original
 // layout. A user-selected Guide area is not telemetry. Carry only the
 // same local original reference used by the preceding Ticket departure.
 const billCerulean='3_3';
 function kantoBillReturnScope(region,release,directory,targets,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const g=targets?.goal;
  if(targets?.kantoBillReturn!==true||targets.lookupOnly||targets.prior||targets.originArea||targets.arrival||targets.leagueEntry||g?.kind!=='boundary-reference'||g.region!=='Kanto'||g.area!=='Route 24'||g.routeId!=='kanto:route-24'||g.id!=='handoff:kanto:cerulean-city'||g.section!==billRoute24||directory.names[billRoute24]!=='Route 24'||referenceGroup(directory,billRoute24)?.name!=='Route 24'||directory.groups['Route 24'].filter(id=>String(id)===billRoute24).length!==1)return false;
  return kantoBillDepartureScope(region,release,directory,{goal:targets.billPrior,prior:targets.billPrior,hasPrior:true,kantoBillDeparture:true},roomMatcher);
 }
 function kantoBillSouthCandidates(route,city){
  const a=billBorderGrid(route,24,40),b=billBorderGrid(city,48,40);
  if(!a||!b)return [];
  return Array.from({length:24},(_,x)=>x).filter(x=>a[39*24+x]>0&&a[39*24+x]===b[x+12]&&billBorderClear(route,x,39)&&billBorderClear(city,x+12,0));
 }
 function kantoBillSouthApproach(route,z,candidates){
  if(!billBorderGrid(route,24,40)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(route,23,z)||!Array.isArray(candidates))return null;
  const paths=candidates.filter(x=>Number.isInteger(x)&&x>=0&&x<24&&billBorderClear(route,x,39)).map(x=>({x,walk:referenceWalkBetween(route,1,{key:'route24-east-border',x:23,z},{key:'route24-south-border-'+x,x,z:39},false,false,true,true)})).filter(p=>p.walk?.length>1);
  return paths.sort((a,b)=>a.walk.length-b.walk.length||a.x-b.x)[0]||null;
 }
 async function planKantoBillReturn({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearance=root.V5MapNpcCard?.guideRoomAppearance,alternate=root.V5MapNpcCard?.guideRoomAlternateAppearance,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoBillReturnScope(region,release,directory,targets,roomMatcher)||signal?.aborted)return null;
  const prev=await planKantoBillDeparture({client,region,release,directory,targets:{goal:targets.billPrior,prior:targets.billPrior,hasPrior:true,kantoBillDeparture:true},signal,roomMatcher,appearance,alternate});
  if(!prev||signal?.aborted)return null;
  try{
   const [east,route]=await Promise.all([billRoute25,billRoute24].map(id=>client.section(region,id,release,signal)));
   const entry=warpMatcher?.(prev.back,east.section.markers);
   const first=kantoBillWestApproach(east.section,entry,prev.west),a=route.section;
   if(!first||signal?.aborted||!billBorderGrid(a,24,40)||!billBorderClear(a,23,first.z))return null;
   let south=[];
   if(directory.names[billCerulean]==='Cerulean City'&&referenceGroup(directory,billCerulean)?.name==='Cerulean City'&&directory.groups['Cerulean City'].filter(id=>String(id)===billCerulean).length===1){
    try{south=kantoBillSouthCandidates(a,(await client.section(region,billCerulean,release,signal)).section);}catch{/* Keep verified original arrival reference when exit is unavailable. */}
   }
   return signal?.aborted?null:{release,section:billRoute24,z:first.z,south};
  }catch{return null}
 }
 // Original source-reviewed Cerulean gym: city warp 4 at 31,21
 // returns to the middle of the gym's three-tile exit at 8,18. The
 // Rocket scene is a moving conditional encounter, not a walk target.
 const billGym='7_5',billMisty='npc:kanto:cerulean-city:gym-leader-misty',billRocket='npc:kanto:cerulean-city:team-rocket-grunt';
 function kantoBillCeruleanScope(region,release,directory,targets,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const g=targets?.goal;
  if(targets?.kantoBillCerulean!==true||targets.lookupOnly||targets.prior||targets.originArea||targets.arrival||targets.navigationArrival||targets.leagueEntry||g?.region!=='Kanto'||g.area!=='Cerulean City'||g.kind!=='trainers'||g.expected!=='interaction'||g.script!=='unresolved'||!(g.id===billMisty&&g.section===billGym&&g.key==='object2'||g.id===billRocket&&g.section===billCerulean&&g.key==='object1')||directory?.names?.[billCerulean]!=='Cerulean City'||referenceGroup(directory,billCerulean)?.name!=='Cerulean City'||directory.groups['Cerulean City'].filter(id=>String(id)===billCerulean).length!==1)return false;
  return kantoBillReturnScope(region,release,directory,{goal:{region:'Kanto',area:'Route 24',routeId:'kanto:route-24',kind:'boundary-reference',id:'handoff:kanto:cerulean-city',section:billRoute24},prior:null,billPrior:targets.billPrior,kantoBillReturn:true},roomMatcher);
 }
 function kantoBillGymDoorPair(city,gym,directory){
  if(city?.complete_terrain!==true||gym?.complete_terrain!==true||!Array.isArray(city.markers)||!Array.isArray(gym.markers))return null;
  const pair=reciprocalGuideDoors(city,gym,billCerulean,billGym,directory,1);
  if(!pair||pair[0].key!=='w4'||pair[0].x!==31||pair[0].z!==21||pair[1].key!=='w1'||pair[1].x!==8||pair[1].z!==18||(pair[0].target_warp!==undefined&&String(pair[0].target_warp)!=='1')||(pair[1].target_warp!==undefined&&String(pair[1].target_warp)!=='4'))return null;
  const ins=gym.markers.filter(m=>m.type==='warp'&&String(m.target)===billCerulean),outs=city.markers.filter(m=>m.type==='warp'&&String(m.target)===billGym);
  if(outs.length!==1||ins.length!==3)return null;
  for(let i=0;i<3;i++){
   const hits=ins.filter(m=>m.key==='w'+i),m=hits[0];
   if(hits.length!==1||m.x!==7+i||m.z!==18||m.status!=='linked'||!oneTileDoor(m)||m.conditional||m.oneWay||m.requires!==undefined&&(!Array.isArray(m.requires)||m.requires.length!==0)||m.arrival?.length!==2||m.arrival[0]!==31||m.arrival[1]!==21||m.target_warp!==undefined&&String(m.target_warp)!=='4'||!warpHitBox(m,gym,directory.names,1))return null;
  }
  return pair;
 }
 function kantoBillCeruleanGymApproach(city,x,door){
  if(!billBorderGrid(city,48,40)||!Number.isInteger(x)||x<12||x>=36||!billBorderClear(city,x,0)||door?.key!=='w4'||door.type!=='warp'||door.status!=='linked'||door.x!==31||door.z!==21||String(door.target)!==billGym||door.arrival?.length!==2||door.arrival[0]!==8||door.arrival[1]!==18||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(city,1,{key:'cerulean-north-border-'+x,x,z:0},door,true,false,false,true);
 }
 async function planKantoBillCerulean({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearance=root.V5MapNpcCard?.guideRoomAppearance,alternate=root.V5MapNpcCard?.guideRoomAlternateAppearance,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoBillCeruleanScope(region,release,directory,targets,roomMatcher)||signal?.aborted)return null;
  const prior=await planKantoBillReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 24',routeId:'kanto:route-24',kind:'boundary-reference',id:'handoff:kanto:cerulean-city',section:billRoute24},prior:null,billPrior:targets.billPrior,kantoBillReturn:true},signal,roomMatcher,appearance,alternate,warpMatcher});
  if(!prior||signal?.aborted)return null;
  try{
   const [route,city]=await Promise.all([billRoute24,billCerulean].map(id=>client.section(region,id,release,signal)));
   const compatible=kantoBillSouthCandidates(route.section,city.section).filter(x=>prior.south.includes(x));
   const approach=kantoBillSouthApproach(route.section,prior.z,compatible),a=city.section;
   if(!approach||signal?.aborted||!billBorderClear(a,approach.x+12,0))return null;
   const plan={release,section:billCerulean,x:approach.x+12};
   if(targets.goal.id!==billMisty||!matcher||referenceGroup(directory,billGym)?.name!=='Cerulean City'||directory.groups['Cerulean City'].filter(id=>String(id)===billGym).length!==1)return plan;
   try{
    const gym=(await client.section(region,billGym,release,signal)).section,pair=kantoBillGymDoorPair(a,gym,directory),misty=matcher(targets.goal,billGym,gym.markers);
    if(!pair||!misty||misty.type!=='object'||misty.x!==8||misty.z!==6||!coveredOriginalTile(gym,8,6)||signal?.aborted)return signal?.aborted?null:plan;
    const destinationLeg=!!guideReferenceWalk(gym,1,pair[1],misty,{portalEndpoints:true})?.length;
    plan.journey={release,from:billCerulean,to:billGym,door:portalIdentity(pair[0]),back:portalIdentity(pair[1]),sourceLeg:false,destinationLeg,partial:true,doorwayApproach:true,kantoBillCerulean:true};
   }catch{/* Preserve the north reference if the Gym is unavailable. */}
   return signal?.aborted?null:plan;
  }catch{return null}
 }
 // Original Cerulean south and Route 5 north connections have offset 0,
 // both 48 × 40. The north underground entrance is the exact paired w0/w1
 // at (31,31)/(6,8), not the daycare or Saffron gate. A local line starts
 // at a compatible reference boundary, never a measured player position.
 const route5Id='3_23',route5NorthRoom='1_30';
 function kantoRoute5Scope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.lookupOnly||directory.names?.[billCerulean]!=='Cerulean City'||directory.names?.[route5Id]!=='Route 5'||directory.names?.[route5NorthRoom]!=='Underground Path · North entrance'||referenceGroup(directory,billCerulean)?.name!=='Cerulean City'||referenceGroup(directory,route5Id)?.name!=='Route 5'||referenceGroup(directory,route5NorthRoom)?.name!=='Underground Path')return false;
  if(targets.kantoCeruleanSouth===true)return g?.region==='Kanto'&&g.area==='Cerulean City'&&g.routeId==='kanto:cerulean-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-5'&&g.section===billCerulean&&targets.hasPrior===true&&p?.region==='Kanto'&&p.area==='Cerulean City'&&p.kind==='trainers'&&p.expected==='interaction'&&p.script==='unresolved'&&(p.id===billMisty&&p.section===billGym&&p.key==='object2'||p.id===billRocket&&p.section===billCerulean&&p.key==='object1');
  return targets.kantoRoute5Approach===true&&targets.navigationArrival==='Cerulean City'&&!p&&!targets.hasPrior&&targets.exitRelease===release&&g?.kantoRoute5Entrance===true&&g.region==='Kanto'&&g.area==='Route 5'&&g.kind==='exits'&&g.id==='handoff:kanto:underground-route-5-6'&&g.section===route5Id&&g.target===route5NorthRoom;
 }
 function kantoRoute5Walk(route,x,door){
  if(!billBorderGrid(route,48,40)||!Number.isInteger(x)||x<0||x>=48||!billBorderClear(route,x,0)||door?.key!=='w0'||door.type!=='warp'||door.status!=='linked'||door.x!==31||door.z!==31||String(door.target)!==route5NorthRoom||door.arrival?.length!==2||door.arrival[0]!==6||door.arrival[1]!==8||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(route,1,{key:'route5-north-border-'+x,x,z:0},door,true,false,false,true);
 }
 function kantoCeruleanSouthWalk(city,x,door){
  if(!billBorderGrid(city,48,40)||!Number.isInteger(x)||x<0||x>=48||!billBorderClear(city,x,39)||door?.key!=='w4'||door.type!=='warp'||door.status!=='linked'||door.x!==31||door.z!==21||String(door.target)!==billGym||door.arrival?.length!==2||door.arrival[0]!==8||door.arrival[1]!==18||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(city,1,door,{key:'cerulean-south-border-'+x,x,z:39},true,false,true);
 }
 async function planKantoRoute5Entrance({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoRoute5Scope(region,release,directory,targets)||signal?.aborted)return null;
  try{
   const [city,route,entrance]=await Promise.all([billCerulean,route5Id,route5NorthRoom].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(!Array.isArray(route.markers)||!Array.isArray(entrance.markers)||entrance.complete_terrain!==true)return null;
   const pair=reciprocalGuideDoors(route,entrance,route5Id,route5NorthRoom,directory,1);
   if(!pair||pair[0].key!=='w0'||pair[0].x!==31||pair[0].z!==31||pair[1].key!=='w1'||pair[1].x!==6||pair[1].z!==8||(pair[0].target_warp!==undefined&&String(pair[0].target_warp)!=='1')||(pair[1].target_warp!==undefined&&String(pair[1].target_warp)!=='0')||signal?.aborted)return null;
   const a=billBorderGrid(city,48,40),b=billBorderGrid(route,48,40);
   if(!a||!b)return null;
   const paths=Array.from({length:48},(_,x)=>x).filter(x=>a[39*48+x]>0&&a[39*48+x]===b[x]&&billBorderClear(city,x,39)&&billBorderClear(route,x,0)).map(x=>({x,walk:kantoRoute5Walk(route,x,pair[0])})).filter(p=>p.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.x-b.x);
   if(!paths.length||signal?.aborted)return null;
   const plan={release,x:paths[0].x,door:portalIdentity(pair[0])};
   if(!targets.kantoCeruleanSouth||targets.prior.id!==billMisty||!matcher||referenceGroup(directory,billGym)?.name!=='Cerulean City')return plan;
   try{
    const gym=(await client.section(region,billGym,release,signal)).section,doors=kantoBillGymDoorPair(city,gym,directory),misty=matcher(targets.prior,billGym,gym.markers);
    if(!doors||!misty||misty.type!=='object'||misty.x!==8||misty.z!==6||!coveredOriginalTile(gym,8,6)||signal?.aborted)return signal?.aborted?null:plan;
    const sourceLeg=!!guideReferenceWalk(gym,1,misty,doors[1],{portalEndpoints:true})?.length;
    const aperture=gym.markers.filter(m=>m.type==='warp'&&String(m.target)===billCerulean).map(m=>({...portalIdentity(m),strictReciprocal:false,...(m.target_warp===undefined?{}:{target_warp:m.target_warp})}));
    plan.journey={release,from:billGym,to:billCerulean,door:portalIdentity(doors[1]),back:portalIdentity(doors[0]),sourceLeg,destinationLeg:false,partial:true,kantoCeruleanSouth:true,aperture};
   }catch{/* Retain only the original south-edge reference. */}
   return signal?.aborted?null:plan;
  }catch{return null}
 }
 // Original Route 6 south → Vermilion north uses mutually inverse
 // offsets -12/+12, 24×40 and 48×40. The previous selected tunnel
 // exit must be the exact south entrance, not a guessed arrival point.
 const route6Id='3_24',route6SouthRoom='1_32',vermilionId='3_5';
 function kantoRoute6Scope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.route6Prior,a=p?.goal,b=p?.reciprocal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute6Departure===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.kind==='boundary-reference'&&g.region==='Kanto'&&g.area==='Route 6'&&g.routeId==='kanto:route-6'&&g.id==='handoff:kanto:vermilion-city'&&g.section===route6Id&&p?.region==='Kanto'&&p.area==='Underground Route 5-6'&&p.kind==='exits'&&p.id==='handoff:kanto:route-6'&&p.section===route6SouthRoom&&p.target===route6Id&&a?.key==='w1'&&a.x===6&&a.z===8&&String(a.target)===route6Id&&a.arrival?.[0]===19&&a.arrival?.[1]===13&&a.strictReciprocal===true&&b?.key==='w0'&&b.x===19&&b.z===13&&String(b.target)===route6SouthRoom&&b.arrival?.[0]===6&&b.arrival?.[1]===8&&b.strictReciprocal===true&&directory.names?.[route6Id]==='Route 6'&&directory.names?.[route6SouthRoom]==='Underground Path · South entrance'&&referenceGroup(directory,route6Id)?.name==='Route 6'&&referenceGroup(directory,route6SouthRoom)?.name==='Underground Path';
 }
 function kantoRoute6SouthWalk(route,entry,candidates){
  if(!billBorderGrid(route,24,40)||entry?.key!=='w0'||entry.type!=='warp'||entry.status!=='linked'||entry.x!==19||entry.z!==13||String(entry.target)!==route6SouthRoom||entry.arrival?.length!==2||entry.arrival[0]!==6||entry.arrival[1]!==8||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(x=>Number.isInteger(x)&&x>=0&&x<24&&billBorderClear(route,x,39)).map(x=>({x,walk:referenceWalkBetween(route,1,entry,{key:'route6-south-border-'+x,x,z:39},true,false,true)})).filter(p=>p.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.x-b.x)[0]||null;
 }
 async function planKantoRoute6Departure({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute6Scope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  try{
   const [room,route]=await Promise.all([route6SouthRoom,route6Id].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(room.complete_terrain!==true||route.complete_terrain!==true)return null;
   const pair=reciprocalGuideDoors(room,route,route6SouthRoom,route6Id,directory,1),p=targets.route6Prior;
   if(!pair||matcher(p.goal,room.markers)!==pair[0]||matcher(p.reciprocal,route.markers)!==pair[1]||signal?.aborted)return null;
   let south=[];
   if(directory.names[vermilionId]==='Vermilion City'&&referenceGroup(directory,vermilionId)?.name==='Vermilion City'){
    try{const city=(await client.section(region,vermilionId,release,signal)).section,a=billBorderGrid(route,24,40),b=billBorderGrid(city,48,40);
     if(a&&b)south=Array.from({length:24},(_,x)=>x).filter(x=>a[39*24+x]>0&&a[39*24+x]===b[x+12]&&billBorderClear(route,x,39)&&billBorderClear(city,x+12,0));
    }catch{/* Keep exact original doorway even if the destination grid is missing. */}
   }
   return signal?.aborted?null:{release,entry:portalIdentity(pair[1]),south};
  }catch{return null}
 }
 // Source-reviewed ORIGINAL Vermilion ticket check (22/23,33), just
 // north of the three dock warps (22–24,34). Stop before boarding. The
 // original exterior reciprocal pair is independently checked; no ferry,
 // current NPC position, ticket possession or ship access is inferred.
 // Source: pret/pokefirered data/maps/VermilionCity/map.json.
 const ticketTiles=Object.freeze([[22,33],[23,33]]),shipExterior='1_4';
 function kantoVermilionScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.shipReturn,a=p?.goal,b=p?.reciprocal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoVermilionTicket===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Vermilion City'&&g.routeId==='kanto:vermilion-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:s-s-anne'&&g.section===vermilionId&&directory.names?.[vermilionId]==='Vermilion City'&&referenceGroup(directory,vermilionId)?.name==='Vermilion City'&&p?.region==='Kanto'&&p.area==='S.S. Anne'&&p.kind==='exits'&&p.id==='handoff:kanto:vermilion-city'&&p.section===shipExterior&&p.target===vermilionId&&a?.key==='w1'&&a.x===32&&a.z===5&&String(a.target)===vermilionId&&a.arrival?.[0]===23&&a.arrival?.[1]===34&&a.strictReciprocal===true&&b?.key==='w1'&&b.x===23&&b.z===34&&String(b.target)===shipExterior&&b.arrival?.[0]===32&&b.arrival?.[1]===5&&b.strictReciprocal===true&&directory.names[shipExterior]==='S.S. Anne · Exterior'&&referenceGroup(directory,shipExterior)?.name==='S.S. Anne';
 }
 function kantoVermilionTicketProof(city,door,directory){
  if(city?.complete_terrain!==true||!Array.isArray(city.markers)||!door||door.key!=='w1'||door.x!==23||door.z!==34||String(door.target)!==shipExterior||!warpHitBox(door,city,directory.names,1))return null;
  const docks=city.markers.filter(m=>m.type==='warp'&&String(m.target)===shipExterior);
  if(docks.length!==3||!coveredOriginalTriggerTiles(city,ticketTiles))return null;
  for(let i=0;i<3;i++){
   const hits=docks.filter(m=>m.key==='w'+i),m=hits[0];
   if(hits.length!==1||m.x!==22+i||m.z!==34||m.status!=='linked'||!oneTileDoor(m)||m.arrival?.length!==2||m.arrival[0]!==32||m.arrival[1]!==5||m.target_warp!==undefined&&String(m.target_warp)!=='1'||!warpHitBox(m,city,directory.names,1))return null;
  }
  return ticketTiles;
 }
 function kantoVermilionTicketWalk(city,x,tiles){
  if(!billBorderGrid(city,48,40)||!Number.isInteger(x)||x<12||x>=36||!billBorderClear(city,x,0)||tiles!==ticketTiles)return null;
  return tiles.map(([tx,tz],i)=>referenceWalkBetween(city,1,{key:'vermilion-north-'+x,x,z:0},{key:'ticket-check-'+i,x:tx,z:tz},true,false,true,true)).filter(p=>p?.length>1).sort((a,b)=>a.length-b.length)[0]||null;
 }
 async function planKantoVermilionTicket({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoVermilionScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  const base=await planKantoRoute6Departure({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 6',routeId:'kanto:route-6',kind:'boundary-reference',id:'handoff:kanto:vermilion-city',section:route6Id},route6Prior:targets.route6Prior,prior:null,hasPrior:false,kantoRoute6Departure:true},signal,matcher});
  if(!base||signal?.aborted||!base.south.length)return null;
  try{
   const [route,city]=await Promise.all([route6Id,vermilionId].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const entry=matcher(base.entry,route.markers),next=entry&&kantoRoute6SouthWalk(route,entry,base.south);
   if(!next||!billBorderGrid(city,48,40)||!billBorderClear(city,next.x+12,0)||signal?.aborted)return null;
   const plan={release,x:next.x+12};
   try{
    const ship=(await client.section(region,shipExterior,release,signal)).section,p=targets.shipReturn;
    const pair=ship.complete_terrain===true&&reciprocalGuideDoors(city,ship,vermilionId,shipExterior,directory,1);
    if(pair&&matcher(p.reciprocal,city.markers)===pair[0]&&matcher(p.goal,ship.markers)===pair[1]&&kantoVermilionTicketProof(city,pair[0],directory))plan.door=portalIdentity(pair[0]);
   }catch{/* Keep north arrival reference if original ship proof is absent. */}
   return signal?.aborted?null:plan;
  }catch{return null}
 }
 // Original S.S. Anne 2F encounter trigger is three tiles at z=6,
 // not Gary's conditional original actor standing on the captain's door.
 // Source: pret/pokefirered data/maps/SSAnne_2F_Corridor/map.json.
 const shipRivalTiles=Object.freeze([[30,6],[31,6],[32,6]]);
 function kantoShipRivalTriggerProof(section,goal,entry,directory,actor){
  const spec=storyEntrySpec('BPRE',goal),room='1_6';
  if(spec?.area!=='S.S. Anne'||directory?.unit!==1||directory.names?.[room]!=='S.S. Anne · 2F corridor'||directory.names['1_5']!=='S.S. Anne · 1F corridor'||referenceGroup(directory,room)?.name!=='S.S. Anne'||referenceGroup(directory,'1_5')?.name!=='S.S. Anne'||section?.complete_terrain!==true||!storyEntryMarker(actor,spec.end)||!coveredOriginalTile(section,30,2)||entry?.key!=='w0'||entry.x!==2||entry.z!==2||String(entry.target)!=='1_5'||entry.arrival?.[0]!==3||entry.arrival?.[1]!==8||!unconditionalGuideDoor(entry)||!warpHitBox(entry,section,directory.names,1)||!coveredOriginalTriggerTiles(section,shipRivalTiles))return null;
  return shipRivalTiles;
 }
 function kantoShipRivalTriggerWalk(section,entry,tiles){
  if(tiles!==shipRivalTiles)return null;
  return tiles.map(([x,z],i)=>referenceWalkBetween(section,1,entry,{key:'ship-rival-event-'+i,x,z},true,false,true)).filter(p=>p?.length>1).sort((a,b)=>a.length-b.length)[0]||null;
 }
 // Original dock return → tree outside Vermilion Gym. The Cut gift is
 // not proof that the tree has been cleared, or the two-switch puzzle solved.
 // Source: pret/pokefirered VermilionCity and VermilionCity_Gym map.json.
 const vermilionGymId='9_6',surgeId='npc:kanto:vermilion-city:gym-leader-lt-surge';
 function kantoShipGymTree(city,obstacle=root.V5MapNpcCard?.fieldObstacleReference){
  if(city?.complete_terrain!==true||!Array.isArray(city.markers)||!obstacle)return null;
  const hits=city.markers.filter(m=>m.key==='object6'),m=hits[0];
  return hits.length===1&&m.x===19&&m.z===24&&m.type==='object'&&m.script==='unresolved'&&m.graphics===95&&obstacle('Kanto',m)?.move==='Cut'&&coveredOriginalTile(city,19,24)?m:null;
 }
 function kantoShipGymTreeWalk(city,dock,tree){
  if(!billBorderGrid(city,48,40)||dock?.key!=='w1'||dock.x!==23||dock.z!==34||String(dock.target)!==shipExterior||dock.arrival?.[0]!==32||dock.arrival?.[1]!==5||!unconditionalGuideDoor(dock)||tree?.key!=='object6'||tree.x!==19||tree.z!==24)return null;
  return [[18,24],[20,24],[19,23],[19,25]].filter(([x,z])=>billBorderClear(city,x,z)).map(([x,z],i)=>referenceWalkBetween(city,1,dock,{key:'gym-cut-tree-approach-'+i,x,z},true,false,true)).filter(p=>p?.length>1).sort((a,b)=>a.length-b.length)[0]||null;
 }
 function vermilionGymDoorPair(city,gym,directory){
  if(city?.complete_terrain!==true||gym?.complete_terrain!==true||!Array.isArray(city.markers)||!Array.isArray(gym.markers))return null;
  const door=reciprocalGuideDoors(city,gym,vermilionId,vermilionGymId,directory,1);
  if(!door||door[0].key!=='w9'||door[0].x!==14||door[0].z!==25||door[1].key!=='w1'||door[1].x!==5||door[1].z!==19)return null;
  const aperture=gym.markers.filter(m=>m.type==='warp'&&String(m.target)===vermilionId);
  return aperture.length===3&&aperture.every(m=>/^w[0-2]$/.test(m.key)&&m.x===4+Number(m.key[1])&&m.z===19&&m.status==='linked'&&oneTileDoor(m)&&m.arrival?.[0]===14&&m.arrival?.[1]===25&&warpHitBox(m,gym,directory.names,1))&&new Set(aperture.map(m=>m.key)).size===3?door:null;
 }
 async function planKantoShipGym({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.shipReturn;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoShipGym!==true||targets.lookupOnly||targets.hasPrior||targets.prior||g?.region!=='Kanto'||g.area!=='Vermilion City'||g.kind!=='trainers'||g.id!==surgeId||g.section!==vermilionGymId||g.key!=='object0'||g.expected!=='interaction'||g.script!=='unresolved'||p?.region!=='Kanto'||p.area!=='S.S. Anne'||p.kind!=='exits'||p.id!=='handoff:kanto:vermilion-city'||p.section!==shipExterior||p.target!==vermilionId||!matcher||!warpMatcher||directory.names?.[vermilionId]!=='Vermilion City'||directory.names[vermilionGymId]!=='Vermilion City · Gym'||directory.names[shipExterior]!=='S.S. Anne · Exterior'||referenceGroup(directory,vermilionId)?.name!=='Vermilion City'||referenceGroup(directory,vermilionGymId)?.name!=='Vermilion City'||referenceGroup(directory,shipExterior)?.name!=='S.S. Anne'||signal?.aborted)return null;
  try{
   const [ship,city,gym]=await Promise.all([shipExterior,vermilionId,vermilionGymId].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if([ship,city,gym].some(s=>s.complete_terrain!==true||!Array.isArray(s.markers))||signal?.aborted)return null;
   const docks=reciprocalGuideDoors(ship,city,shipExterior,vermilionId,directory,1),door=vermilionGymDoorPair(city,gym,directory),surge=matcher(g,vermilionGymId,gym.markers);
   if(!docks||!door||warpMatcher(p.goal,ship.markers)!==docks[0]||warpMatcher(p.reciprocal,city.markers)!==docks[1]||docks[1].key!=='w1'||docks[1].x!==23||docks[1].z!==34||docks[0].key!=='w1'||docks[0].x!==32||docks[0].z!==5||!surge||surge.type!=='object'||surge.x!==5||surge.z!==2||!coveredOriginalTile(gym,5,2))return null;
   return {release,from:vermilionId,to:vermilionGymId,door:portalIdentity(door[0]),back:portalIdentity(door[1]),dock:portalIdentity(docks[1]),sourceLeg:false,destinationLeg:false,partial:true,doorwayApproach:true,shipGymApproach:true};
  }catch{return null}
 }
 // Returning north after Surge retains the last confirmed Gym room.
 // The original Cut tree can be approached, never assumed cleared. Route 6
 // northbound travel is suggested using the same compatible border proof.
 function kantoSurgeDepartureScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSurgeDeparture===true&&!targets.lookupOnly&&!targets.arrival&&targets.hasPrior===true&&g?.region==='Kanto'&&g.area==='Vermilion City'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-6'&&g.section===vermilionId&&p?.region==='Kanto'&&p.area===g.area&&p.kind==='trainers'&&p.id===surgeId&&p.section===vermilionGymId&&p.key==='object0'&&p.script==='unresolved'&&p.expected==='interaction'&&directory.names?.[vermilionId]==='Vermilion City'&&directory.names[vermilionGymId]==='Vermilion City · Gym'&&referenceGroup(directory,vermilionId)?.name==='Vermilion City'&&referenceGroup(directory,vermilionGymId)?.name==='Vermilion City';
 }
 function kantoSurgeNorthCandidates(city,route){
  const a=billBorderGrid(city,48,40),b=billBorderGrid(route,24,40);
  return a&&b?Array.from({length:24},(_,x)=>x).filter(x=>a[x+12]>0&&a[x+12]===b[39*24+x]&&billBorderClear(city,x+12,0)&&billBorderClear(route,x,39)).map(x=>x+12):[];
 }
 function kantoSurgeTreeWalk(city,door,tree){
  if(!billBorderGrid(city,48,40)||door?.key!=='w9'||door.x!==14||door.z!==25||String(door.target)!==vermilionGymId||door.arrival?.[0]!==5||door.arrival?.[1]!==19||!unconditionalGuideDoor(door)||tree?.key!=='object6'||tree.x!==19||tree.z!==24)return null;
  return [[18,24],[20,24],[19,23],[19,25]].filter(([x,z])=>billBorderClear(city,x,z)).map(([x,z],i)=>referenceWalkBetween(city,1,door,{key:'gym-exit-tree-'+i,x,z},true,false,true)).filter(p=>p?.length>1).sort((a,b)=>a.length-b.length)[0]||null;
 }
 async function planKantoSurgeDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoSurgeDepartureScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  try{
   const [gym,city]=await Promise.all([vermilionGymId,vermilionId].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const pair=vermilionGymDoorPair(city,gym,directory),surge=matcher(targets.prior,vermilionGymId,gym.markers);
   if(!pair||!surge||surge.type!=='object'||surge.x!==5||surge.z!==2||!coveredOriginalTile(gym,5,2)||signal?.aborted)return null;
   const aperture=gym.markers.filter(m=>m.type==='warp'&&String(m.target)===vermilionId).map(m=>({...portalIdentity(m),strictReciprocal:false,...(m.target_warp===undefined?{}:{target_warp:m.target_warp})}));
   const plan={release,from:vermilionGymId,to:vermilionId,door:portalIdentity(pair[1]),back:portalIdentity(pair[0]),sourceLeg:false,destinationLeg:false,partial:true,doorwayApproach:true,kantoSurgeDeparture:true,aperture,north:[]};
   if(directory.names[route6Id]==='Route 6'&&referenceGroup(directory,route6Id)?.name==='Route 6'){
    try{const route=(await client.section(region,route6Id,release,signal)).section;plan.north=kantoSurgeNorthCandidates(city,route)}catch{/* Keep exact Gym doorway without inferring north border. */}
   }
   return signal?.aborted?null:plan;
  }catch{return null}
 }
 function kantoRoute6NorthScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute6North===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Route 6'&&g.routeId==='kanto:route-6'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:underground-route-5-6'&&g.section===route6Id&&directory.names?.[route6Id]==='Route 6'&&referenceGroup(directory,route6Id)?.name==='Route 6';
 }
 function kantoRoute6NorthWalk(route,x,door){
  if(!billBorderGrid(route,24,40)||!Number.isInteger(x)||x<0||x>=24||!billBorderClear(route,x,39)||door?.key!=='w0'||door.x!==19||door.z!==13||String(door.target)!==route6SouthRoom||door.arrival?.[0]!==6||door.arrival?.[1]!==8||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(route,1,{key:'route6-south-reference-'+x,x,z:39},door,true,false,false,true);
 }
 async function planKantoRoute6North({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute6NorthScope(region,release,directory,targets)||!matcher||!warpMatcher||signal?.aborted)return null;
  const previous=await planKantoSurgeDeparture({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Vermilion City',kind:'boundary-reference',id:'handoff:kanto:route-6',section:vermilionId},prior:targets.surgePrior,hasPrior:true,kantoSurgeDeparture:true},signal,matcher});
  if(!previous?.north.length||signal?.aborted)return null;
  const routePlan=await planKantoRoute6Departure({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 6',routeId:'kanto:route-6',kind:'boundary-reference',id:'handoff:kanto:vermilion-city',section:route6Id},route6Prior:targets.route6Prior,prior:null,hasPrior:false,kantoRoute6Departure:true},signal,matcher:warpMatcher});
  const x=previous.north[Math.floor(previous.north.length/2)]-12;
  return routePlan?.south.includes(x)&&!signal?.aborted?{release,x,door:routePlan.entry}:null;
 }
 // Reverse Underground Path north exit → Route 5 → Cerulean.
 // Original north entrance pair w1(6,8) ↔ w0(31,31), compatible 48×40
 // Route 5 north/Cerulean south boundary with zero reciprocal offset.
 function kantoRoute5NorthScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.route5Prior,a=p?.goal,b=p?.reciprocal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute5North===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Route 5'&&g.routeId==='kanto:route-5'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:cerulean-city'&&g.section===route5Id&&p?.region==='Kanto'&&p.area==='Underground Route 5-6'&&p.kind==='exits'&&p.id==='handoff:kanto:route-5'&&p.section===route5NorthRoom&&p.target===route5Id&&a?.key==='w1'&&a.x===6&&a.z===8&&String(a.target)===route5Id&&a.arrival?.[0]===31&&a.arrival?.[1]===31&&a.strictReciprocal===true&&b?.key==='w0'&&b.x===31&&b.z===31&&String(b.target)===route5NorthRoom&&b.arrival?.[0]===6&&b.arrival?.[1]===8&&b.strictReciprocal===true&&directory.names?.[route5Id]==='Route 5'&&directory.names[route5NorthRoom]==='Underground Path · North entrance'&&referenceGroup(directory,route5Id)?.name==='Route 5'&&referenceGroup(directory,route5NorthRoom)?.name==='Underground Path';
 }
 function kantoRoute5NorthWalk(route,entry,candidates){
  if(!billBorderGrid(route,48,40)||entry?.key!=='w0'||entry.x!==31||entry.z!==31||String(entry.target)!==route5NorthRoom||entry.arrival?.[0]!==6||entry.arrival?.[1]!==8||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(x=>Number.isInteger(x)&&x>=0&&x<48&&billBorderClear(route,x,0)).map(x=>({x,walk:referenceWalkBetween(route,1,entry,{key:'route5-north-boundary-'+x,x,z:0},true,false,true)})).filter(r=>r.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.x-b.x)[0]||null;
 }
 async function planKantoRoute5North({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute5NorthScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  try{
   const [room,route]=await Promise.all([route5NorthRoom,route5Id].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   if(room.complete_terrain!==true||route.complete_terrain!==true)return null;
   const pair=reciprocalGuideDoors(room,route,route5NorthRoom,route5Id,directory,1),p=targets.route5Prior;
   if(!pair||matcher(p.goal,room.markers)!==pair[0]||matcher(p.reciprocal,route.markers)!==pair[1]||signal?.aborted)return null;
   let north=[];
   if(directory.names[billCerulean]==='Cerulean City'&&referenceGroup(directory,billCerulean)?.name==='Cerulean City'){
    try{const city=(await client.section(region,billCerulean,release,signal)).section,a=billBorderGrid(city,48,40),b=billBorderGrid(route,48,40);if(a&&b)north=Array.from({length:48},(_,x)=>x).filter(x=>b[x]>0&&b[x]===a[39*48+x]&&billBorderClear(route,x,0)&&billBorderClear(city,x,39));}catch{/* Keep original doorway only without original boundary evidence. */}
   }
   return signal?.aborted?null:{release,entry:portalIdentity(pair[1]),north};
  }catch{return null}
 }
 // Original Cerulean 48×40 east edge ↔ Route 9 72×20 west edge,
 // reciprocal vertical offsets +10/-10. Stop at the compatible road edge;
 // the real Cut obstacle is on Route 9, not the other tree in Cerulean.
 const route9Id='3_27';
 function kantoCeruleanEastScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoCeruleanEast===true&&!targets.lookupOnly&&!targets.prior&&g?.region==='Kanto'&&g.area==='Cerulean City'&&g.routeId==='kanto:cerulean-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-9'&&g.section===billCerulean&&directory.names?.[billCerulean]==='Cerulean City'&&referenceGroup(directory,billCerulean)?.name==='Cerulean City';
 }
 function kantoCeruleanEastCandidates(city,route){
  const a=billBorderGrid(city,48,40),b=billBorderGrid(route,72,20);
  return a&&b?Array.from({length:20},(_,z)=>z+10).filter(z=>a[z*48+47]>0&&a[z*48+47]===b[(z-10)*72]&&billBorderClear(city,47,z)&&billBorderClear(route,0,z-10)):[];
 }
 function kantoCeruleanEastWalk(city,x,candidates){
  if(!billBorderGrid(city,48,40)||!Number.isInteger(x)||x<0||x>=48||!billBorderClear(city,x,39)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=10&&z<30&&billBorderClear(city,47,z)).map(z=>({z,walk:referenceWalkBetween(city,1,{key:'cerulean-south-'+x,x,z:39},{key:'cerulean-east-'+z,x:47,z},true,false,true,true)})).filter(r=>r.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.z-b.z)[0]||null;
 }
 async function planKantoCeruleanEast({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoCeruleanEastScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  const prior=await planKantoRoute5North({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 5',routeId:'kanto:route-5',kind:'boundary-reference',id:'handoff:kanto:cerulean-city',section:route5Id},route5Prior:targets.route5Prior,prior:null,hasPrior:false,kantoRoute5North:true},signal,matcher});
  if(!prior?.north.length||signal?.aborted)return null;
  try{
   const [route,city]=await Promise.all([route5Id,billCerulean].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const entry=matcher(prior.entry,route.markers),next=entry&&kantoRoute5NorthWalk(route,entry,prior.north);
   if(!next||!billBorderGrid(city,48,40)||!billBorderClear(city,next.x,39)||signal?.aborted)return null;
   let east=[];
   if(directory.names[route9Id]==='Route 9'&&referenceGroup(directory,route9Id)?.name==='Route 9')try{const r=(await client.section(region,route9Id,release,signal)).section;east=kantoCeruleanEastCandidates(city,r)}catch{/* Keep south reference without fabricating the east approach. */}
   return signal?.aborted?null:{release,x:next.x,east};
  }catch{return null}
 }
 // The actual Route 9 tree is original object9(2,8), not the city clone.
 // Approach from the verified west border only. The separate east boundary
 // is a reference landmark, never an inferred path through the Cut gate.
 const route10Id='3_28';
 function kantoRoute9CutScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute9Cut===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Route 9'&&g.routeId==='kanto:route-9'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-10'&&g.section===route9Id&&directory.names?.[route9Id]==='Route 9'&&referenceGroup(directory,route9Id)?.name==='Route 9';
 }
 function kantoRoute9Tree(route,obstacle=root.V5MapNpcCard?.fieldObstacleReference){
  if(route?.complete_terrain!==true||!Array.isArray(route.markers)||!obstacle)return null;
  const hits=route.markers.filter(m=>m.key==='object9'||m.type==='object'&&m.x===2&&m.z===8),m=hits[0];
  return hits.length===1&&m.key==='object9'&&m.x===2&&m.z===8&&m.type==='object'&&m.script==='unresolved'&&m.graphics===95&&obstacle('Kanto',m)?.move==='Cut'&&coveredOriginalTile(route,2,8)?m:null;
 }
 function kantoRoute9TreeWalk(route,z,tree){
  if(!billBorderGrid(route,72,20)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(route,0,z)||!billBorderClear(route,1,8)||tree?.key!=='object9'||tree.x!==2||tree.z!==8)return null;
  return referenceWalkBetween(route,1,{key:'route9-west-'+z,x:0,z},{key:'route9-cut-west',x:1,z:8},true,false,true,true);
 }
 function kantoRoute9EastCandidates(route,next){
  const a=billBorderGrid(route,72,20),b=billBorderGrid(next,24,80);
  return a&&b?Array.from({length:20},(_,z)=>z).filter(z=>a[z*72+71]>0&&a[z*72+71]===b[z*24]&&billBorderClear(route,71,z)&&billBorderClear(next,0,z)):[];
 }
 async function planKantoRoute9Cut({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute9CutScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  const prior=await planKantoCeruleanEast({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Cerulean City',routeId:'kanto:cerulean-city',kind:'boundary-reference',id:'handoff:kanto:route-9',section:billCerulean},route5Prior:targets.route5Prior,prior:null,hasPrior:true,kantoCeruleanEast:true},signal,matcher});
  if(!prior?.east.length||signal?.aborted)return null;
  try{
   const [city,route]=await Promise.all([billCerulean,route9Id].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const next=kantoCeruleanEastWalk(city,prior.x,prior.east);if(!next||!billBorderGrid(route,72,20)||!billBorderClear(route,0,next.z-10)||signal?.aborted)return null;
   let east=[];
   if(directory.names[route10Id]==='Route 10'&&referenceGroup(directory,route10Id)?.name==='Route 10')try{const r=(await client.section(region,route10Id,release,signal)).section;east=kantoRoute9EastCandidates(route,r)}catch{/* Original west approach is retained without an inferred east edge. */}
   return signal?.aborted?null:{release,z:next.z-10,east};
  }catch{return null}
 }
 // Original Route 10 west edge uses offset 0 from Route 9. Retain the
 // selected reference at the NORTH mouth only; both original cave mouths
 // must resolve independently, so the southern exit cannot be substituted.
 const rockTunnel1F='1_81';
 function kantoRoute10NorthScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute10North===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Route 10'&&g.routeId==='kanto:route-10'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:rock-tunnel'&&g.section===route10Id&&directory.names?.[route10Id]==='Route 10'&&referenceGroup(directory,route10Id)?.name==='Route 10'&&directory.names[rockTunnel1F]==='Rock Tunnel · 1F'&&referenceGroup(directory,rockTunnel1F)?.name==='Rock Tunnel';
 }
 function kantoRoute10NorthWalk(route,z,door){
  if(!billBorderGrid(route,24,80)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(route,0,z)||door?.key!=='w0'||door.x!==8||door.z!==19||String(door.target)!==rockTunnel1F||door.arrival?.[0]!==17||door.arrival?.[1]!==2||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(route,1,{key:'route10-west-'+z,x:0,z},door,true,false,false,true);
 }
 async function planKantoRoute10North({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute10NorthScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  const prior=await planKantoRoute9Cut({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 9',routeId:'kanto:route-9',kind:'boundary-reference',id:'handoff:kanto:route-10',section:route9Id},route5Prior:targets.route5Prior,prior:null,hasPrior:false,kantoRoute9Cut:true},signal,matcher});
  if(!prior?.east.length||signal?.aborted)return null;
  try{
   const sequence=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher:matcher,ids:[route10Id,rockTunnel1F,route10Id],expectedDoors:[[['w0',8,19],['w0',17,2]],[['w5',18,37],['w1',8,57]]],unit:1});
   if(!sequence)return null;const {sections,doors}=sequence,route=sections.get(route10Id),cave=sections.get(rockTunnel1F),z=prior.east[Math.floor(prior.east.length/2)];
   if(route.markers.filter(m=>m.type==='warp'&&String(m.target)===rockTunnel1F).length!==2||cave.markers.filter(m=>m.type==='warp'&&String(m.target)===route10Id).length!==2||!billBorderGrid(route,24,80)||!billBorderClear(route,0,z)||signal?.aborted)return null;
   return {release,z,door:portalIdentity(doors[0][0])};
  }catch{return null}
 }
 // Original south Rock Tunnel mouth and 24×80 Route 10 south edge
 // meet Lavender Town's 24×20 north edge, reciprocal offset zero.
 const lavenderId='3_4';
 function kantoRoute10SouthScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.rockPrior,a=p?.goal,b=p?.reciprocal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute10South===true&&!targets.lookupOnly&&!targets.prior&&g?.region==='Kanto'&&g.area==='Route 10'&&g.routeId==='kanto:route-10'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:lavender-town'&&g.section===route10Id&&p?.region==='Kanto'&&p.area==='Rock Tunnel'&&p.kind==='exits'&&p.id==='kanto-rock-tunnel-cross'&&p.section===rockTunnel1F&&p.target===route10Id&&a?.key==='w5'&&a.x===18&&a.z===37&&String(a.target)===route10Id&&a.arrival?.[0]===8&&a.arrival?.[1]===57&&b?.key==='w1'&&b.x===8&&b.z===57&&String(b.target)===rockTunnel1F&&b.arrival?.[0]===18&&b.arrival?.[1]===37&&directory.names?.[route10Id]==='Route 10'&&referenceGroup(directory,route10Id)?.name==='Route 10'&&directory.names[rockTunnel1F]==='Rock Tunnel · 1F'&&referenceGroup(directory,rockTunnel1F)?.name==='Rock Tunnel';
 }
 function kantoRoute10SouthWalk(route,entry,candidates){
  if(!billBorderGrid(route,24,80)||entry?.key!=='w1'||entry.x!==8||entry.z!==57||String(entry.target)!==rockTunnel1F||entry.arrival?.[0]!==18||entry.arrival?.[1]!==37||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(x=>Number.isInteger(x)&&x>=0&&x<24&&billBorderClear(route,x,79)).map(x=>({x,walk:referenceWalkBetween(route,1,entry,{key:'route10-south-boundary-'+x,x,z:79},true,false,true)})).filter(r=>r.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.x-b.x)[0]||null;
 }
 async function planKantoRoute10South({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute10SouthScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  try{
   const sequence=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher:matcher,ids:[route10Id,rockTunnel1F,route10Id],expectedDoors:[[['w0',8,19],['w0',17,2]],[['w5',18,37],['w1',8,57]]],unit:1});
   if(!sequence)return null;const {sections,doors}=sequence,route=sections.get(route10Id),cave=sections.get(rockTunnel1F),p=targets.rockPrior;
   if(route.markers.filter(m=>m.type==='warp'&&String(m.target)===rockTunnel1F).length!==2||cave.markers.filter(m=>m.type==='warp'&&String(m.target)===route10Id).length!==2||matcher({...p.goal,strictReciprocal:true},cave.markers)!==doors[1][0]||matcher({...p.reciprocal,strictReciprocal:true},route.markers)!==doors[1][1]||signal?.aborted)return null;
   let south=[];
   if(directory.names[lavenderId]==='Lavender Town'&&referenceGroup(directory,lavenderId)?.name==='Lavender Town')try{const town=(await client.section(region,lavenderId,release,signal)).section,a=billBorderGrid(route,24,80),b=billBorderGrid(town,24,20);if(a&&b)south=Array.from({length:24},(_,x)=>x).filter(x=>a[79*24+x]>0&&a[79*24+x]===b[x]&&billBorderClear(route,x,79)&&billBorderClear(town,x,0));}catch{/* Keep original southern mouth without a guessed road crossing. */}
   return signal?.aborted?null:{release,entry:portalIdentity(doors[1][1]),south};
  }catch{return null}
 }
 // Original Lavender Town 24×20 west edge ↔ Route 8 72×20 east edge,
 // offset zero. The selected post-tunnel north border is carried forward.
 const route8Id='3_26';
 function kantoLavenderWestScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoLavenderWest===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Lavender Town'&&g.routeId==='kanto:lavender-town'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-8'&&g.section===lavenderId&&directory.names?.[lavenderId]==='Lavender Town'&&referenceGroup(directory,lavenderId)?.name==='Lavender Town';
 }
 function kantoLavenderWestCandidates(town,route){
  const a=billBorderGrid(town,24,20),b=billBorderGrid(route,72,20);
  return a&&b?Array.from({length:20},(_,z)=>z).filter(z=>a[z*24]>0&&a[z*24]===b[z*72+71]&&billBorderClear(town,0,z)&&billBorderClear(route,71,z)):[];
 }
 function kantoLavenderWestWalk(town,x,candidates){
  if(!billBorderGrid(town,24,20)||!Number.isInteger(x)||x<0||x>=24||!billBorderClear(town,x,0)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=0&&z<20&&billBorderClear(town,0,z)).map(z=>({z,walk:referenceWalkBetween(town,1,{key:'lavender-north-'+x,x,z:0},{key:'lavender-west-'+z,x:0,z},true,false,true,true)})).filter(r=>r.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.z-b.z)[0]||null;
 }
 async function planKantoLavenderWest({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoLavenderWestScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  const previous=await planKantoRoute10South({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 10',routeId:'kanto:route-10',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:route10Id},rockPrior:targets.rockPrior,prior:null,hasPrior:false,kantoRoute10South:true},signal,matcher});
  if(!previous?.south.length||signal?.aborted)return null;
  try{
   const [route,town]=await Promise.all([route10Id,lavenderId].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const entry=matcher(previous.entry,route.markers),next=entry&&kantoRoute10SouthWalk(route,entry,previous.south);
   if(!next||!billBorderGrid(town,24,20)||!billBorderClear(town,next.x,0)||signal?.aborted)return null;
   let west=[];
   if(directory.names[route8Id]==='Route 8'&&referenceGroup(directory,route8Id)?.name==='Route 8')try{const r=(await client.section(region,route8Id,release,signal)).section;west=kantoLavenderWestCandidates(town,r)}catch{/* Retain the known northern reference only. */}
   return signal?.aborted?null:{release,x:next.x,west};
  }catch{return null}
 }
 // Original Route 8 east boundary ↔ Lavender west offset zero. The
 // northwest underground entrance is the exact w0(13,4)↔w1(6,8) pair,
 // distinct from the Saffron access gates.
 const route8TunnelRoom='1_35';
 function kantoRoute8WestScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.tunnelExit;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute8West===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Route 8'&&g.routeId==='kanto:route-8'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:underground-route-7-8'&&g.section===route8Id&&p?.region==='Kanto'&&p.area==='Underground Route 7-8'&&p.kind==='exits'&&p.id==='handoff:kanto:route-8'&&p.section===route8TunnelRoom&&p.target===route8Id&&directory.names?.[route8Id]==='Route 8'&&referenceGroup(directory,route8Id)?.name==='Route 8'&&directory.names[route8TunnelRoom]==='Underground Path · East entrance'&&referenceGroup(directory,route8TunnelRoom)?.name==='Underground Path';
 }
 function kantoRoute8WestWalk(route,z,door){
  if(!billBorderGrid(route,72,20)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(route,71,z)||door?.key!=='w0'||door.x!==13||door.z!==4||String(door.target)!==route8TunnelRoom||door.arrival?.[0]!==6||door.arrival?.[1]!==8||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(route,1,{key:'route8-east-'+z,x:71,z},door,true,false,false,true);
 }
 async function planKantoRoute8West({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute8WestScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  const previous=await planKantoLavenderWest({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Lavender Town',routeId:'kanto:lavender-town',kind:'boundary-reference',id:'handoff:kanto:route-8',section:lavenderId},rockPrior:targets.rockPrior,prior:null,hasPrior:false,kantoLavenderWest:true},signal,matcher});
  if(!previous?.west.length||signal?.aborted)return null;
  try{
   const sequence=await loadReviewedPortalSequence({client,region,release,directory,signal,warpMatcher:matcher,ids:[route8Id,route8TunnelRoom],expectedDoors:[[['w0',13,4],['w1',6,8]]],unit:1});if(!sequence)return null;const {sections,doors}=sequence,route=sections.get(route8Id),room=sections.get(route8TunnelRoom),town=(await client.section(region,lavenderId,release,signal)).section,p=targets.tunnelExit,next=kantoLavenderWestWalk(town,previous.x,previous.west);
   if(!next||matcher(p.goal,room.markers)!==doors[0][1]||matcher(p.reciprocal,route.markers)!==doors[0][0]||!billBorderGrid(route,72,20)||!billBorderClear(route,71,next.z)||signal?.aborted)return null;
   return {release,z:next.z,door:portalIdentity(doors[0][0])};
  }catch{return null}
 }
 function kantoRoute8EastReturnScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.tunnelExit,a=p?.goal,b=p?.reciprocal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute8EastReturn===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Route 8'&&g.routeId==='kanto:route-8'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:lavender-town'&&g.section===route8Id&&p?.region==='Kanto'&&p.area==='Underground Route 7-8'&&p.kind==='exits'&&p.id==='handoff:kanto:route-8'&&p.section===route8TunnelRoom&&p.target===route8Id&&a?.key==='w1'&&a.x===6&&a.z===8&&String(a.target)===route8Id&&a.arrival?.[0]===13&&a.arrival?.[1]===4&&a.strictReciprocal===true&&b?.key==='w0'&&b.x===13&&b.z===4&&String(b.target)===route8TunnelRoom&&b.arrival?.[0]===6&&b.arrival?.[1]===8&&b.strictReciprocal===true&&directory.names[route8Id]==='Route 8'&&referenceGroup(directory,route8Id)?.name==='Route 8'&&directory.names[route8TunnelRoom]==='Underground Path · East entrance'&&referenceGroup(directory,route8TunnelRoom)?.name==='Underground Path';
 }
 function kantoRoute8EastCandidates(route,town){
  const a=billBorderGrid(route,72,20),b=billBorderGrid(town,24,20);if(!a||!b)return [];
  return Array.from({length:20},(_,z)=>z).filter(z=>a[z*72+71]>0&&a[z*72+71]===b[z*24]&&billBorderClear(route,71,z)&&billBorderClear(town,0,z));
 }
 function kantoRoute8EastReturnWalk(route,door,candidates){
  if(!billBorderGrid(route,72,20)||door?.key!=='w0'||door.x!==13||door.z!==4||String(door.target)!==route8TunnelRoom||JSON.stringify(door.arrival)!=='[6,8]'||!unconditionalGuideDoor(door)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=0&&z<20&&billBorderClear(route,71,z)).map(z=>({z,walk:referenceWalkBetween(route,1,door,{key:'route8-east-boundary-'+z,x:71,z},true,false,true)})).filter(r=>r.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.z-b.z)[0]||null;
 }
 async function planKantoRoute8EastReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute8EastReturnScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  try{
   const [route,room,town]=await Promise.all([route8Id,route8TunnelRoom,lavenderId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(route?.complete_terrain!==true||room?.complete_terrain!==true)return null;
   const pair=reciprocalGuideDoors(route,room,route8Id,route8TunnelRoom,directory,1),p=targets.tunnelExit;
   if(!pair||matcher(p.goal,room.markers)!==pair[1]||matcher(p.reciprocal,route.markers)!==pair[0]||signal?.aborted)return null;
   const east=directory.names[lavenderId]==='Lavender Town'&&referenceGroup(directory,lavenderId)?.name==='Lavender Town'?kantoRoute8EastCandidates(route,town):[];
   return {release,entry:portalIdentity(pair[0]),east};
  }catch{return null}
 }
 // Original Lavender street door to Pokémon Tower: w0(18,6) ↔
 // 1F w1(11,18), with two adjacent exit tiles to the same exterior.
 const tower1Id='1_88';
 function kantoLavenderTowerScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoLavenderTowerArrival===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Lavender Town'&&g.routeId==='kanto:lavender-town'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:pokemon-tower'&&g.section===lavenderId&&directory.names[lavenderId]==='Lavender Town'&&referenceGroup(directory,lavenderId)?.name==='Lavender Town'&&directory.names[tower1Id]==='Pokémon Tower · 1F'&&referenceGroup(directory,tower1Id)?.name==='Pokémon Tower';
 }
 function kantoLavenderTowerDoor(town,tower,directory){
  if(town?.complete_terrain!==true||tower?.complete_terrain!==true||!Array.isArray(town.markers)||!Array.isArray(tower.markers))return null;
  const pair=reciprocalGuideDoors(town,tower,lavenderId,tower1Id,directory,1);
  if(!pair||pair[0].key!=='w0'||pair[0].x!==18||pair[0].z!==6||pair[1].key!=='w1'||pair[1].x!==11||pair[1].z!==18)return null;
  const aperture=tower.markers.filter(m=>m.type==='warp'&&String(m.target)===lavenderId),spec={w0:[10,19],w1:[11,18],w2:[12,19]};
  return aperture.length===3&&new Set(aperture.map(m=>m.key)).size===3&&aperture.every(m=>own(spec,m.key)&&m.x===spec[m.key][0]&&m.z===spec[m.key][1]&&m.status==='linked'&&oneTileDoor(m)&&m.arrival?.[0]===18&&m.arrival?.[1]===6&&warpHitBox(m,tower,directory.names,1))?pair[0]:null;
 }
 function kantoLavenderTowerWalk(town,z,door){
  if(!billBorderGrid(town,24,20)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(town,0,z)||door?.key!=='w0'||door.x!==18||door.z!==6||String(door.target)!==tower1Id||JSON.stringify(door.arrival)!=='[11,18]'||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(town,1,{key:'lavender-west-arrival-'+z,x:0,z},door,true,false,false,true);
 }
 async function planKantoLavenderTowerArrival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoLavenderTowerScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  const prior=await planKantoRoute8EastReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 8',routeId:'kanto:route-8',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:route8Id},prior:null,hasPrior:false,kantoRoute8EastReturn:true,tunnelExit:targets.tunnelExit},signal,matcher});if(!prior?.east.length||signal?.aborted)return null;
  try{
   const [route,town,tower]=await Promise.all([route8Id,lavenderId,tower1Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   const entry=route&&matcher(prior.entry,route.markers),next=entry&&kantoRoute8EastReturnWalk(route,entry,prior.east);
   if(!next||!billBorderGrid(town,24,20)||!billBorderClear(town,0,next.z)||signal?.aborted)return null;
   const door=kantoLavenderTowerDoor(town,tower,directory);return {release,z:next.z,door:door?portalIdentity(door):null};
  }catch{return null}
 }
 // Original Tower Rival scene: enters 1F, takes northeast stairs, then
 // the original 2F encounter has two trigger positions. Source:
 // pret/pokefirered PokemonTower_1F/2F map.json and 2F scripts.inc.
 const tower2Id='1_89',towerGaryTiles=[[17,5],[16,6]];
 function kantoTowerGaryArrivalScope(region,release,directory,targets,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoTowerGaryArrival===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&targets.navigationArrival==='Lavender Town'&&g?.region==='Kanto'&&g.area==='Pokémon Tower'&&g.kind==='rooms'&&g.id==='tower-gary-scene'&&g.section===tower2Id&&guideRoomSection(directory,g,roomMatcher)===tower2Id&&directory.names[tower1Id]==='Pokémon Tower · 1F'&&referenceGroup(directory,tower1Id)?.name==='Pokémon Tower'&&directory.names[lavenderId]==='Lavender Town'&&referenceGroup(directory,lavenderId)?.name==='Lavender Town';
 }
 function kantoTowerGaryTriggerProof(section,goal,entry,directory,appearanceMatcher=root.V5MapNpcCard?.guideRoomAppearance){
  const actor=appearanceMatcher?.(goal,tower2Id,section?.markers);
  if(!actor||actor.key!=='object0'||actor.x!==16||actor.z!==5||actor.graphics!==72||directory.names[tower2Id]!=='Pokémon Tower · 2F'||referenceGroup(directory,tower2Id)?.name!=='Pokémon Tower'||section?.complete_terrain!==true||entry?.key!=='w1'||entry.x!==18||entry.z!==10||String(entry.target)!==tower1Id||JSON.stringify(entry.arrival)!=='[18,9]'||!unconditionalGuideDoor(entry)||!warpHitBox(entry,section,directory.names,1)||!coveredOriginalTriggerTiles(section,towerGaryTiles))return null;
  return towerGaryTiles;
 }
 function kantoTowerGaryTriggerWalk(section,entry,tiles){
  if(tiles!==towerGaryTiles)return null;
  return tiles.map(([x,z],i)=>referenceWalkBetween(section,1,entry,{key:'tower-gary-event-'+i,x,z},true,false,true)).filter(w=>w?.length>1).sort((a,b)=>a.length-b.length)[0]||null;
 }
 async function planKantoTowerGaryArrival({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearanceMatcher=root.V5MapNpcCard?.guideRoomAppearance}){
  if(!kantoTowerGaryArrivalScope(region,release,directory,targets,roomMatcher)||signal?.aborted)return null;
  try{
   const [town,one,two]=await Promise.all([lavenderId,tower1Id,tower2Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   const street=kantoLavenderTowerDoor(town,one,directory);if(!street||signal?.aborted)return null;
   const entry=one.markers.find(m=>m.key==='w1'),stair=two&&reciprocalGuideDoors(one,two,tower1Id,tower2Id,directory,1),valid=stair&&stair[0].key==='w3'&&stair[0].x===18&&stair[0].z===9&&stair[1].key==='w1'&&stair[1].x===18&&stair[1].z===10;
   const rooms=[{section:tower1Id,entry:portalIdentity(entry),...(valid?{exit:portalIdentity(stair[0]),next:tower2Id}:{}),walkSupported:!!valid&&!!guideReferenceWalk(one,1,entry,stair[0],{portalEndpoints:true})}];
   if(valid)rooms.push({section:tower2Id,entry:portalIdentity(stair[1]),walkSupported:false});
   return {release,from:tower1Id,to:valid?tower2Id:tower1Id,rooms,partial:true,kantoTowerGaryArrival:true,blockedNext:!valid};
  }catch{return null}
 }
 // Original 2F→6F ascent after Gary, stopping before the Marowak
 // encounter. Source: pret/pokefirered PokemonTower_2F–6F map.json;
 // 6F trigger positions are (11,15) and (12,16), not the 7F arrival.
 const towerAscentIds=['1_89','1_90','1_91','1_92','1_93'],towerAscentDoors=[['w0',4,10],['w1',18,10],['w0',4,10],['w1',18,10]],towerGhostTiles=[[11,15],[12,16]];
 function kantoTowerGhostAscentScope(region,release,directory,targets,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const g=targets?.goal,p=targets?.prior,e=targets?.ghostExit;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoTowerGhostAscent===true&&!targets.lookupOnly&&targets.hasPrior===true&&g?.region==='Kanto'&&g.area==='Pokémon Tower'&&g.kind==='boundary-reference'&&g.id==='tower-ghost'&&g.section==='1_93'&&p?.region==='Kanto'&&p.area==='Pokémon Tower'&&p.kind==='rooms'&&p.id==='tower-gary-scene'&&p.section===tower2Id&&guideRoomSection(directory,p,roomMatcher)===tower2Id&&e?.region==='Kanto'&&e.area==='Pokémon Tower'&&e.kind==='exits'&&e.id==='tower-ghost'&&e.referenceMapOnly===true&&e.section==='1_93'&&e.target==='1_94'&&e.goal?.key==='w0'&&e.goal.x===11&&e.goal.z===16&&String(e.goal.target)==='1_94'&&JSON.stringify(e.goal.arrival)==='[11,16]'&&e.goal.strictReciprocal===true;
 }
 function kantoTowerGaryDepartureWalk(section,prior,door,appearanceMatcher=root.V5MapNpcCard?.guideRoomAppearance){
  const actor=appearanceMatcher?.(prior,tower2Id,section?.markers);
  if(!actor||actor.key!=='object0'||actor.x!==16||actor.z!==5||actor.graphics!==72||!coveredOriginalTriggerTiles(section,towerGaryTiles)||door?.key!=='w0'||door.x!==4||door.z!==10||String(door.target)!=='1_90'||JSON.stringify(door.arrival)!=='[4,10]'||!unconditionalGuideDoor(door))return null;
  return towerGaryTiles.map(([x,z],i)=>referenceWalkBetween(section,1,{key:'tower-gary-return-'+i,x,z},door,true,false,false,true)).filter(w=>w?.length>1).sort((a,b)=>a.length-b.length)[0]||null;
 }
 function kantoTowerGhostProof(section,targets,entry,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){
  const e=targets?.ghostExit,gate=matcher?.(e?.goal,section?.markers);
  if(!gate||!warpHitBox(gate,section,directory.names,1)||!coveredOriginalTriggerTiles(section,towerGhostTiles)||entry?.key!=='w1'||entry.x!==18||entry.z!==10||String(entry.target)!=='1_92'||JSON.stringify(entry.arrival)!=='[18,10]'||!unconditionalGuideDoor(entry)||!warpHitBox(entry,section,directory.names,1))return null;
  return towerGhostTiles;
 }
 function kantoTowerGhostWalk(section,entry,tiles){
  if(tiles!==towerGhostTiles)return null;
  return tiles.map(([x,z],i)=>referenceWalkBetween(section,1,entry,{key:'tower-ghost-event-'+i,x,z},true,false,true)).filter(w=>w?.length>1).sort((a,b)=>a.length-b.length)[0]||null;
 }
 async function planKantoTowerGhostAscent({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearanceMatcher=root.V5MapNpcCard?.guideRoomAppearance}){
  if(!kantoTowerGhostAscentScope(region,release,directory,targets,roomMatcher)||!appearanceMatcher||signal?.aborted)return null;
  try{
   const sections=await Promise.all(towerAscentIds.map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section)),actor=appearanceMatcher(targets.prior,tower2Id,sections[0]?.markers);
   if(!actor||actor.key!=='object0'||actor.x!==16||actor.z!==5||actor.graphics!==72||sections[0]?.complete_terrain!==true||signal?.aborted)return null;
   const doors=[];
   for(let i=0;i<towerAscentDoors.length;i++){
    const from=towerAscentIds[i],to=towerAscentIds[i+1],[key,x,z]=towerAscentDoors[i],a=sections[i],b=sections[i+1];if(directory.names[to]!=='Pokémon Tower · '+(i+3)+'F'||referenceGroup(directory,to)?.name!=='Pokémon Tower'||a?.complete_terrain!==true||b?.complete_terrain!==true)break;
    const pair=reciprocalGuideDoors(a,b,from,to,directory,1);
    if(!pair||pair.some(m=>m.key!==key||m.x!==x||m.z!==z))break;doors.push(pair);
   }
   if(signal?.aborted)return null;
   const prefix=towerAscentIds.slice(0,doors.length+1),rooms=prefix.map((section,i)=>({section,...(i?{entry:portalIdentity(doors[i-1][1])}:{}),...(i<doors.length?{exit:portalIdentity(doors[i][0]),next:towerAscentIds[i+1]}:{}),walkSupported:i>0&&i<doors.length&&!!guideReferenceWalk(sections[i],1,doors[i-1][1],doors[i][0],{portalEndpoints:true})}));
   return {release,from:tower2Id,to:prefix.at(-1),rooms,partial:true,kantoTowerGhostAscent:true,blockedNext:doors.length<4,initialWalk:!!doors.length&&!!kantoTowerGaryDepartureWalk(sections[0],targets.prior,doors[0][0],appearanceMatcher)};
  }catch{return null}
 }
 // Original 6F→7F staircase after the explicit Ghost objective.
 // Source: pret/pokefirered PokemonTower_6F and PokemonTower_7F map.json,
 // 7F scripts.inc (the first guard faces east, sight range four, moves and
 // disappears after victory). Use original sightline positions only,
 // not the guard's dynamic interaction square or a claimed player tile.
 const towerGhostFloor='1_93',towerRescueFloor='1_94',towerFirstGuard='npc:kanto:pokemon-tower:team-rocket-grunt-1-7f',towerFirstSight=[[10,10],[11,10],[12,10],[13,10]];
 function kantoTowerGuardScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior,e=p?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoTowerGuardArrival===true&&!targets.lookupOnly&&targets.hasPrior===true&&g?.region==='Kanto'&&g.area==='Pokémon Tower'&&g.kind==='trainers'&&g.id===towerFirstGuard&&g.section===towerRescueFloor&&g.key==='object1'&&g.script==='unresolved'&&g.expected==='interaction'&&p?.region==='Kanto'&&p.area==='Pokémon Tower'&&p.kind==='exits'&&p.id==='tower-ghost'&&p.referenceMapOnly===true&&p.section===towerGhostFloor&&p.target===towerRescueFloor&&e?.key==='w0'&&e.x===11&&e.z===16&&String(e.target)===towerRescueFloor&&JSON.stringify(e.arrival)==='[11,16]'&&e.strictReciprocal===true&&directory.names[towerGhostFloor]==='Pokémon Tower · 6F'&&directory.names[towerRescueFloor]==='Pokémon Tower · 7F'&&referenceGroup(directory,towerGhostFloor)?.name==='Pokémon Tower'&&referenceGroup(directory,towerRescueFloor)?.name==='Pokémon Tower';
 }
 function kantoTowerFirstGuardProof(section,goal,entry,directory,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(goal,towerRescueFloor,section?.markers);
  if(!actor||actor.key!=='object1'||actor.type!=='object'||actor.x!==9||actor.z!==10||actor.graphics!==49||actor.referenceTrainer!==true||actor.referenceMapOnly!==true||actor.trainerId!==towerFirstGuard||!coveredOriginalTile(section,actor.x,actor.z)||!coveredOriginalTriggerTiles(section,towerFirstSight)||entry?.key!=='w0'||entry.x!==11||entry.z!==16||String(entry.target)!==towerGhostFloor||JSON.stringify(entry.arrival)!=='[11,16]'||!unconditionalGuideDoor(entry)||!warpHitBox(entry,section,directory.names,1))return null;
  return towerFirstSight;
 }
 function kantoTowerFirstGuardWalk(section,entry,tiles){
  if(tiles!==towerFirstSight)return null;
  return tiles.map(([x,z],i)=>referenceWalkBetween(section,1,entry,{key:'tower-first-guard-sight-'+i,x,z},true,false,true)).filter(w=>w?.length>1).sort((a,b)=>a.length-b.length)[0]||null;
 }
 async function planKantoTowerGuardArrival({client,region,release,directory,targets,signal}){
  if(!kantoTowerGuardScope(region,release,directory,targets)||signal?.aborted)return null;
  try{
   const [six,seven]=await Promise.all([towerGhostFloor,towerRescueFloor].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const pair=six?.complete_terrain===true&&coveredOriginalTriggerTiles(six,towerGhostTiles)&&seven?.complete_terrain===true&&reciprocalGuideDoors(six,seven,towerGhostFloor,towerRescueFloor,directory,1),valid=pair&&pair.every(m=>m.key==='w0'&&m.x===11&&m.z===16);
   const rooms=[{section:towerGhostFloor,...(valid?{exit:portalIdentity(pair[0]),next:towerRescueFloor}:{}),walkSupported:false}];
   if(valid)rooms.push({section:towerRescueFloor,entry:portalIdentity(pair[1]),walkSupported:false});
   return {release,from:towerGhostFloor,to:valid?towerRescueFloor:towerGhostFloor,rooms,partial:true,kantoTowerGuardArrival:true,blockedNext:!valid};
  }catch{return null}
 }
 // Continue the original 7F encounter sequence using the same reference
 // endpoint shown in the previous step. Source guards have variable battle
 // positions; this conditional line is never a measured player position.
 const towerGuardSpecs=[{x:9,z:10,facing:1,tiles:towerFirstSight},{x:13,z:8,facing:-1,tiles:[[12,8],[11,8],[10,8],[9,8]]},{x:9,z:6,facing:1,tiles:[[10,6],[11,6],[12,6],[13,6]]}];
 function towerGuardIdentity(goal,i){
  return !!goal&&goal.region==='Kanto'&&goal.area==='Pokémon Tower'&&goal.kind==='trainers'&&goal.id==='npc:kanto:pokemon-tower:team-rocket-grunt-'+(i+1)+'-7f'&&goal.section===towerRescueFloor&&goal.key==='object'+(i+1)&&goal.script==='unresolved'&&goal.expected==='interaction';
 }
 function kantoTowerGuardContinuationScope(region,release,directory,targets){
  const list=targets?.towerGuards,i=Array.isArray(list)?list.indexOf(targets.goal):-1;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoTowerGuardContinuation!==true||targets.lookupOnly||targets.hasPrior!==true||!Array.isArray(list)||list.length!==3||i<1||i>2||targets.prior!==list[i-1]||!list.every(towerGuardIdentity)||directory.names[towerGhostFloor]!=='Pokémon Tower · 6F'||directory.names[towerRescueFloor]!=='Pokémon Tower · 7F'||referenceGroup(directory,towerGhostFloor)?.name!=='Pokémon Tower'||referenceGroup(directory,towerRescueFloor)?.name!=='Pokémon Tower')return -1;
  return i;
 }
 function kantoTowerGuardSightProof(section,goal,i,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const spec=towerGuardSpecs[i],actor=spec&&towerGuardIdentity(goal,i)&&matcher?.(goal,towerRescueFloor,section?.markers);
  return actor&&actor.type==='object'&&actor.key===goal.key&&actor.x===spec.x&&actor.z===spec.z&&actor.graphics===49&&actor.referenceTrainer===true&&actor.referenceMapOnly===true&&actor.trainerId===goal.id&&coveredOriginalTile(section,actor.x,actor.z)&&coveredOriginalTriggerTiles(section,spec.tiles)?spec.tiles:null;
 }
 function kantoTowerGuardContinuationProof(section,targets,entry,directory,i,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  if(![1,2].includes(i)||!Array.isArray(targets?.towerGuards)||targets.towerGuards.length!==3||!targets.towerGuards.every(towerGuardIdentity)||targets.goal!==targets.towerGuards[i]||targets.prior!==targets.towerGuards[i-1])return null;
  const tiles=kantoTowerGuardSightProof(section,targets.goal,i,matcher);
  if(!tiles)return null;
  const first=kantoTowerFirstGuardProof(section,targets.towerGuards[0],entry,directory,matcher);
  let walk=first&&kantoTowerFirstGuardWalk(section,entry,first),start=null;
  for(let n=1;n<=i&&walk?.length>1;n++){
   const next=kantoTowerGuardSightProof(section,targets.towerGuards[n],n,matcher);
   if(!next){walk=null;break;}
   const [left,top]=section.bounds,[px,pz]=walk.at(-1);start=[px+left-.5,pz+top-.5];
   if(!start.every(Number.isSafeInteger)||!coveredOriginalTriggerTiles(section,[start])){walk=null;break;}
   walk=next.map(([x,z],j)=>referenceWalkBetween(section,1,{key:'tower-prior-guard-'+n,x:start[0],z:start[1]},{key:'tower-next-guard-'+n+'-'+j,x,z},true,false,true,true)).filter(w=>w?.length>1).sort((a,b)=>a.length-b.length)[0]||null;
  }
  return {tiles,walk:walk?.length>1?walk:null,start:walk?.length>1?start:null};
 }
 async function planKantoTowerGuardContinuation({client,region,release,directory,targets,signal}){
  const index=kantoTowerGuardContinuationScope(region,release,directory,targets);
  if(index<1||signal?.aborted)return null;
  try{
   const [six,seven]=await Promise.all([towerGhostFloor,towerRescueFloor].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const pair=six?.complete_terrain===true&&seven?.complete_terrain===true&&reciprocalGuideDoors(six,seven,towerGhostFloor,towerRescueFloor,directory,1),valid=pair&&pair.every(m=>m.key==='w0'&&m.x===11&&m.z===16);
   return {release,from:towerRescueFloor,to:towerRescueFloor,rooms:[{section:towerRescueFloor,walkSupported:false}],partial:true,kantoTowerGuardContinuation:true,guardIndex:index,...(valid?{originalEntry:portalIdentity(pair[1])}:{})};
  }catch{return null}
 }
 // Original Fuji rescue dialogue and separate scripted house arrival.
 // PokemonTower_7F scripts.inc gives a direct script warp to the
 // Volunteer Pokémon House (4,7). This is not a walking passage or
 // proof that the PokeMMO player arrived or collected the Flute.
 const towerFujiHouse='8_2',towerFujiScene='tower-fuji-rescue-scene';
 function kantoTowerFujiActor(section,goal,matcher=root.V5MapNpcCard?.guideRoomAppearance){
  const actor=matcher?.(goal,towerRescueFloor,section?.markers);
  return actor&&actor.key==='object0'&&actor.type==='object'&&actor.graphics===78&&actor.x===11&&actor.z===4&&coveredOriginalTile(section,11,4)&&coveredOriginalTriggerTiles(section,[[11,5]])?actor:null;
 }
 function kantoTowerFujiDepartureProof(section,targets,entry,directory,matcher=root.V5MapNpcCard?.guideObjectiveMarker,appearance=root.V5MapNpcCard?.guideRoomAppearance){
  if(targets?.goal?.id!==towerFujiScene||!Array.isArray(targets.towerGuards)||targets.towerGuards.length!==3||targets.prior!==targets.towerGuards[2]||!kantoTowerFujiActor(section,targets.goal,appearance))return null;
  const prior=kantoTowerGuardContinuationProof(section,{...targets,goal:targets.towerGuards[2],prior:targets.towerGuards[1]},entry,directory,2,matcher);
  if(!prior?.walk?.length)return {walk:null};
  const [left,top]=section.bounds,[px,pz]=prior.walk.at(-1),start=[px+left-.5,pz+top-.5];
  if(!start.every(Number.isSafeInteger)||!coveredOriginalTriggerTiles(section,[start]))return {walk:null};
  const walk=referenceWalkBetween(section,1,{key:'tower-fuji-prior',x:start[0],z:start[1]},{key:'tower-fuji-front',x:11,z:5},true,false,true,true);
  return {walk:walk?.length>1?walk:null,start:walk?.length>1?start:null};
 }
 async function planKantoTowerFujiDeparture({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  const g=targets?.goal,list=targets?.towerGuards;
  if(targets?.kantoTowerFujiDeparture!==true||targets.hasPrior!==true||targets.lookupOnly||!Array.isArray(list)||list.length!==3||targets.prior!==list[2]||g?.region!=='Kanto'||g.area!=='Pokémon Tower'||g.id!==towerFujiScene||guideRoomSection(directory,g,roomMatcher)!==towerRescueFloor)return null;
  const prev=await planKantoTowerGuardContinuation({client,region,release,directory,targets:{...targets,goal:list[2],prior:list[1],kantoTowerGuardContinuation:true},signal});
  return prev?{...prev,kantoTowerGuardContinuation:false,kantoTowerFujiDeparture:true}:null;
 }
 function kantoTowerFujiHouseScope(region,release,directory,targets,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const g=targets?.goal,f=targets?.fujiRoom;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoTowerFujiHouse===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Lavender Town'&&g.kind==='items'&&g.id==='poke-flute'&&g.section===towerFujiHouse&&g.key==='object0'&&g.script==='unresolved'&&g.expected==='interaction'&&f?.id===towerFujiScene&&guideRoomSection(directory,f,roomMatcher)===towerRescueFloor&&directory.names[towerFujiHouse]==='Lavender Town · Volunteer Pokémon house'&&referenceGroup(directory,towerFujiHouse)?.name==='Lavender Town'&&directory.names[lavenderId]==='Lavender Town'&&referenceGroup(directory,lavenderId)?.name==='Lavender Town';
 }
 function kantoTowerFujiHouseEntry(town,house,directory){
  if(town?.complete_terrain!==true||house?.complete_terrain!==true||!Array.isArray(town.markers)||!Array.isArray(house.markers))return null;
  const pair=reciprocalGuideDoors(town,house,lavenderId,towerFujiHouse,directory,1);
  if(!pair||pair[0].key!=='w2'||pair[0].x!==10||pair[0].z!==11||pair[1].key!=='w1'||pair[1].x!==4||pair[1].z!==7)return null;
  const exit=house.markers.filter(m=>m.type==='warp'&&String(m.target)===lavenderId),spec={w0:3,w1:4,w2:5};
  return exit.length===3&&new Set(exit.map(m=>m.key)).size===3&&exit.every(m=>own(spec,m.key)&&m.x===spec[m.key]&&m.z===7&&m.status==='linked'&&oneTileDoor(m)&&m.arrival?.[0]===10&&m.arrival?.[1]===11&&warpHitBox(m,house,directory.names,1))?pair[1]:null;
 }
 function kantoTowerFujiHouseWalk(section,goal,entry,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(goal,towerFujiHouse,section?.markers);
  if(!actor||actor.key!=='object0'||actor.type!=='object'||actor.graphics!==78||actor.x!==3||actor.z!==3||actor.referenceGift!==true||actor.referenceMapOnly!==true||JSON.stringify(actor.giftIds)!=='["poke-flute"]'||!coveredOriginalTriggerTiles(section,[[4,6],[3,4]])||entry?.key!=='w1'||entry.x!==4||entry.z!==7||String(entry.target)!==lavenderId||JSON.stringify(entry.arrival)!=='[10,11]')return null;
  return referenceWalkBetween(section,1,{key:'fuji-house-landing',x:4,z:6},{key:'fuji-house-front',x:3,z:4},true,false,true,true);
 }
 async function planKantoTowerFujiHouse({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearance=root.V5MapNpcCard?.guideRoomAppearance}){
  if(!kantoTowerFujiHouseScope(region,release,directory,targets,roomMatcher)||signal?.aborted)return null;
  try{
   const [tower,town,house]=await Promise.all([towerRescueFloor,lavenderId,towerFujiHouse].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const entry=kantoTowerFujiActor(tower,targets.fujiRoom,appearance)&&kantoTowerFujiHouseEntry(town,house,directory);
   return {release,from:towerFujiHouse,to:towerFujiHouse,rooms:[{section:towerFujiHouse,walkSupported:false}],partial:true,kantoTowerFujiHouse:true,...(entry?{originalEntry:portalIdentity(entry)}:{})};
  }catch{return null}
 }
 // Original Volunteer Pokémon House departure, then reciprocal offset
 // zero between Lavender's south edge and Route 12's north edge.
 // Source: pret/pokefirered LavenderTown, VolunteerPokemonHouse,
 // and Route12 map.json. The last explicit item mark is not a live tile.
 const fujiRoute12Id='3_30';
 function kantoFujiSouthScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoFujiSouthDeparture===true&&!targets.lookupOnly&&targets.hasPrior===true&&g?.region==='Kanto'&&g.area==='Lavender Town'&&g.routeId==='kanto:lavender-town'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-12'&&g.section===lavenderId&&p?.region==='Kanto'&&p.area==='Lavender Town'&&p.kind==='items'&&p.id==='poke-flute'&&p.section===towerFujiHouse&&p.key==='object0'&&p.script==='unresolved'&&p.expected==='interaction'&&directory.names[towerFujiHouse]==='Lavender Town · Volunteer Pokémon house'&&referenceGroup(directory,towerFujiHouse)?.name==='Lavender Town'&&directory.names[lavenderId]==='Lavender Town'&&referenceGroup(directory,lavenderId)?.name==='Lavender Town';
 }
 function kantoFujiHouseDepartureWalk(section,prior,door,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(prior,towerFujiHouse,section?.markers);
  if(!actor||actor.key!=='object0'||actor.type!=='object'||actor.graphics!==78||actor.x!==3||actor.z!==3||actor.referenceGift!==true||actor.referenceMapOnly!==true||JSON.stringify(actor.giftIds)!=='["poke-flute"]'||!coveredOriginalTriggerTiles(section,[[3,4]])||door?.key!=='w1'||door.x!==4||door.z!==7||String(door.target)!==lavenderId||JSON.stringify(door.arrival)!=='[10,11]')return null;
  return referenceWalkBetween(section,1,{key:'fuji-original-front',x:3,z:4},door,true,false,false,true);
 }
 function kantoFujiSouthCandidates(town,route){
  const a=billBorderGrid(town,24,20),b=billBorderGrid(route,24,120);
  return a&&b?Array.from({length:24},(_,x)=>x).filter(x=>a[19*24+x]>0&&a[19*24+x]===b[x]&&billBorderClear(town,x,19)&&billBorderClear(route,x,0)):[];
 }
 function kantoFujiSouthWalk(town,entry,candidates){
  if(!billBorderGrid(town,24,20)||entry?.key!=='w2'||entry.x!==10||entry.z!==11||String(entry.target)!==towerFujiHouse||JSON.stringify(entry.arrival)!=='[4,7]'||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(x=>Number.isInteger(x)&&x>=0&&x<24&&billBorderClear(town,x,19)).map(x=>({x,points:referenceWalkBetween(town,1,entry,{key:'lavender-south-boundary-'+x,x,z:19},true,false,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x)[0]||null;
 }
 async function planKantoFujiSouthDeparture({client,region,release,directory,targets,signal}){
  if(!kantoFujiSouthScope(region,release,directory,targets)||signal?.aborted)return null;
  try{
   const routeVerified=directory.names[fujiRoute12Id]==='Route 12'&&referenceGroup(directory,fujiRoute12Id)?.name==='Route 12';
   const [house,town,route]=await Promise.all([towerFujiHouse,lavenderId,fujiRoute12Id].map(id=>id===fujiRoute12Id&&!routeVerified?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const exit=kantoTowerFujiHouseEntry(town,house,directory),back=exit&&town.markers.find(m=>m.key==='w2'),candidates=kantoFujiSouthCandidates(town,route);
   const rooms=[{section:towerFujiHouse,...(back?{exit:portalIdentity(exit),next:lavenderId}:{}),walkSupported:false}];
   if(back)rooms.push({section:lavenderId,entry:portalIdentity(back),walkSupported:false});
   return {release,from:towerFujiHouse,to:back?lavenderId:towerFujiHouse,rooms,partial:true,kantoFujiSouthDeparture:true,candidates};
  }catch{return null}
 }
 // Original Route 12 north boundary → gate 1F → southern approach
 // to the story Snorlax, via distinct reciprocal native doors even though
 // the first and final outdoor views share the same section ID.
 const fujiRoute12Gate='23_0',route12Snorlax='interaction:kanto:route-12:snorlax-roadblock';
 function kantoRoute12ApproachScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoRoute12Approach===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 12'&&g.kind==='npcs'&&g.id===route12Snorlax&&g.section===fujiRoute12Id&&g.key==='object4'&&g.script==='unresolved'&&g.expected==='interaction'&&directory.names[fujiRoute12Id]==='Route 12'&&referenceGroup(directory,fujiRoute12Id)?.name==='Route 12'&&kantoFujiSouthScope(region,release,directory,{goal:{region:'Kanto',area:'Lavender Town',routeId:'kanto:lavender-town',kind:'boundary-reference',id:'handoff:kanto:route-12',section:lavenderId},prior:targets.fujiPrior,hasPrior:true,kantoFujiSouthDeparture:true});
 }
 // Validate a caller-scoped original gate pair. Exact identities and
 // source geometry, never merely adjacency of two native areas.
 function coastalGatePair(route,gate,directory,routeId,gateId,a,b,matcher=root.V5MapNpcCard?.guideWarpMarker){
  if(route?.complete_terrain!==true||gate?.complete_terrain!==true||!matcher)return null;
  const exact=(s,from,other,target)=>{const [key,x,z]=from,m=matcher({key,x,z,target,arrival:other.slice(1),strictReciprocal:true},s.markers);return m&&unconditionalGuideDoor(m)&&s.markers.filter(n=>n.type==='warp'&&n.x===x&&n.z===z).length===1&&warpHitBox(m,s,directory.names,1)?m:null};
  const door=exact(route,a,b,gateId),back=exact(gate,b,a,routeId);
  return door&&back?[door,back]:null;
 }
 function route12GatePair(route,gate,directory,a,b,matcher=root.V5MapNpcCard?.guideWarpMarker){
  return coastalGatePair(route,gate,directory,fujiRoute12Id,fujiRoute12Gate,a,b,matcher);
 }
 function kantoRoute12NorthWalk(section,x,door){
  if(!billBorderGrid(section,24,120)||!Number.isInteger(x)||x<0||x>=24||!billBorderClear(section,x,0)||!door||!((door.key==='w1'&&door.x===14&&door.z===15&&JSON.stringify(door.arrival)==='[5,1]')||(door.key==='w2'&&door.x===15&&door.z===15&&JSON.stringify(door.arrival)==='[6,1]'))||String(door.target)!==fujiRoute12Gate||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(section,1,{key:'route12-north-boundary-'+x,x,z:0},door,true,false,false,true);
 }
 function kantoRoute12SnorlaxWalk(section,goal,entry,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(goal,fujiRoute12Id,section?.markers);
  if(!actor||actor.key!=='object4'||actor.type!=='object'||actor.graphics!==109||actor.x!==14||actor.z!==70||actor.referenceNpc!==true||actor.referenceMapOnly!==true||actor.referenceSharedTilePhase!==true||actor.npcId!==route12Snorlax||!coveredOriginalTriggerTiles(section,[[14,69]])||entry?.key!=='w3'||entry.x!==14||entry.z!==21||String(entry.target)!==fujiRoute12Gate||JSON.stringify(entry.arrival)!=='[5,11]')return null;
  return referenceWalkBetween(section,1,entry,{key:'route12-snorlax-north',x:14,z:69},true,false,true);
 }
 async function planKantoRoute12Approach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute12ApproachScope(region,release,directory,targets)||signal?.aborted||!matcher)return null;
  try{
   const gateKnown=['Route 12 · section 23_0','Route 12 · North entrance 1F'].includes(directory.names[fujiRoute12Gate])&&referenceGroup(directory,fujiRoute12Gate)?.name==='Route 12';
   const [house,town,route,gate]=await Promise.all([towerFujiHouse,lavenderId,fujiRoute12Id,fujiRoute12Gate].map(id=>id===fujiRoute12Gate&&!gateKnown?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const sourceDoor=kantoTowerFujiHouseEntry(town,house,directory),street=sourceDoor&&town.markers.find(m=>m.key==='w2'),next=street&&kantoFujiSouthWalk(town,street,kantoFujiSouthCandidates(town,route));
   const south=route12GatePair(route,gate,directory,['w3',14,21],['w2',5,11],matcher);
   const northPairs=[route12GatePair(route,gate,directory,['w1',14,15],['w0',5,1],matcher),route12GatePair(route,gate,directory,['w2',15,15],['w1',6,1],matcher)].filter(Boolean);
   const options=northPairs.map(pair=>({pair,north:next&&kantoRoute12NorthWalk(route,next.x,pair[0]),inside:south&&guideReferenceWalk(gate,1,pair[1],south[1],{portalEndpoints:true})})).sort((a,b)=>Number(!!b.north&&!!b.inside)-Number(!!a.north&&!!a.inside)||Number(!!b.north)-Number(!!a.north)||(a.north?.length||9999)-(b.north?.length||9999));
   const picked=options[0],rooms=[{section:fujiRoute12Id,phase:'north',...(picked?{exit:portalIdentity(picked.pair[0]),next:fujiRoute12Gate}:{}),walkSupported:false}];
   if(picked)rooms.push({section:fujiRoute12Gate,phase:'gate',incomingSection:fujiRoute12Id,incomingPortal:portalIdentity(picked.pair[0]),entry:portalIdentity(picked.pair[1]),...(south?{exit:portalIdentity(south[1]),next:fujiRoute12Id}:{}),walkSupported:!!picked.inside});
   if(picked&&south)rooms.push({section:fujiRoute12Id,phase:'south',incomingSection:fujiRoute12Gate,incomingPortal:portalIdentity(south[1]),entry:portalIdentity(south[0]),walkSupported:false});
   return {release,from:fujiRoute12Id,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoRoute12Approach:true,boundaryX:next?.x};
  }catch{return null}
 }
 // Route12 original south boundary offset -48, Route13 north +48.
 // The explicit obstruction mark permits a conditional source reference
 // after the original actor disappears (Route12 scripts.inc). It does not
 // record a catch, a Leftovers pickup or an observed player position.
 const route13Id='3_31';
 function kantoRoute12SouthScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute12SouthDeparture===true&&!targets.lookupOnly&&targets.hasPrior===true&&g?.region==='Kanto'&&g.area==='Route 12'&&g.routeId==='kanto:route-12'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-13'&&g.section===fujiRoute12Id&&p?.region==='Kanto'&&p.area==='Route 12'&&p.kind==='npcs'&&p.id===route12Snorlax&&p.section===fujiRoute12Id&&p.key==='object4'&&p.script==='unresolved'&&p.expected==='interaction'&&directory.names[fujiRoute12Id]==='Route 12'&&referenceGroup(directory,fujiRoute12Id)?.name==='Route 12';
 }
 function kantoRoute12ClearedProof(section,prior,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(prior,fujiRoute12Id,section?.markers);
  if(!billBorderGrid(section,24,120)||!actor||actor.key!=='object4'||actor.type!=='object'||actor.graphics!==109||actor.x!==14||actor.z!==70||actor.referenceNpc!==true||actor.referenceMapOnly!==true||actor.referenceSharedTilePhase!==true||actor.npcId!==route12Snorlax||!coveredOriginalTile(section,14,70)||!coveredOriginalTriggerTiles(section,[[14,69]]))return null;
  const hidden=section.markers.filter(m=>m.key==='background3');
  // The original nonphysical hidden item on this tile is not collected by
  // resolving Snorlax. Exclude just the exact hidden marker from collision
  // for this conditional local calculation, never from the map or saved state.
  if(hidden.length>1||hidden.length===1&&!(hidden[0].type==='background'&&hidden[0].role==='Hidden item'&&hidden[0].script==='unresolved'&&hidden[0].x===14&&hidden[0].z===70&&hidden[0].itemRefId==='leftovers'&&hidden[0].referenceKind==='hidden'&&hidden[0].referenceArea==='Route 12'&&hidden[0].nativeItemName==='Leftovers'))return null;
  return {actor,hidden:hidden[0]||null};
 }
 function kantoRoute12SouthCandidates(route,next){
  const a=billBorderGrid(route,24,120),b=billBorderGrid(next,72,20);
  return a&&b?Array.from({length:24},(_,x)=>x).filter(x=>a[119*24+x]>0&&a[119*24+x]===b[x+48]&&billBorderClear(route,x,119)&&billBorderClear(next,x+48,0)):[];
 }
 function kantoRoute12SouthWalk(section,prior,candidates,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const proof=kantoRoute12ClearedProof(section,prior,matcher);
  if(!proof||!Array.isArray(candidates))return null;
  const after={...section,markers:section.markers.filter(m=>m!==proof.actor&&m!==proof.hidden)};
  return candidates.filter(x=>Number.isInteger(x)&&x>=0&&x<24&&billBorderClear(after,x,119)).map(x=>({x,points:referenceWalkBetween(after,1,{key:'route12-prior-approach',x:14,z:69},{key:'route12-south-boundary-'+x,x,z:119},true,false,true,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x)[0]||null;
 }
 async function planKantoRoute12SouthDeparture({client,region,release,directory,targets,signal}){
  if(!kantoRoute12SouthScope(region,release,directory,targets)||signal?.aborted)return null;
  try{
   const nextKnown=directory.names[route13Id]==='Route 13'&&referenceGroup(directory,route13Id)?.name==='Route 13', [route,next]=await Promise.all([fujiRoute12Id,route13Id].map(id=>id===route13Id&&!nextKnown?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   return {release,from:fujiRoute12Id,to:fujiRoute12Id,rooms:[{section:fujiRoute12Id,walkSupported:false}],partial:true,kantoRoute12SouthDeparture:true,candidates:kantoRoute12SouthCandidates(route,next)};
  }catch{return null}
 }
 // Original Route13 north arrival from Route12 offset +48 and
 // its west boundary offset zero to Route14 east. The source catalog
 // remains advisory for these directions; no current access is inferred.
 const route14Id='3_32';
 function kantoRoute13WestScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoRoute13West===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 13'&&g.routeId==='kanto:route-13'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-14'&&g.section===route13Id&&directory.names[route13Id]==='Route 13'&&referenceGroup(directory,route13Id)?.name==='Route 13'&&kantoRoute12SouthScope(region,release,directory,{goal:{region:'Kanto',area:'Route 12',routeId:'kanto:route-12',kind:'boundary-reference',id:'handoff:kanto:route-13',section:fujiRoute12Id},prior:targets.snorlaxPrior,hasPrior:true,kantoRoute12SouthDeparture:true});
 }
 function kantoRoute13WestCandidates(route,next){
  const a=billBorderGrid(route,72,20),b=billBorderGrid(next,24,60);
  return a&&b?Array.from({length:20},(_,z)=>z).filter(z=>a[z*72]>0&&a[z*72]===b[z*24+23]&&billBorderClear(route,0,z)&&billBorderClear(next,23,z)):[];
 }
 function kantoRoute13WestWalk(section,x,candidates){
  if(!billBorderGrid(section,72,20)||!Number.isInteger(x)||x<48||x>=72||!billBorderClear(section,x,0)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=0&&z<20&&billBorderClear(section,0,z)).map(z=>({z,points:referenceWalkBetween(section,1,{key:'route13-north-boundary-'+x,x,z:0},{key:'route13-west-boundary-'+z,x:0,z},true,false,true,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z)[0]||null;
 }
 async function planKantoRoute13West({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoRoute13WestScope(region,release,directory,targets)||signal?.aborted||!matcher)return null;
  try{
   const nextKnown=directory.names[route14Id]==='Route 14'&&referenceGroup(directory,route14Id)?.name==='Route 14', [prior,route,next]=await Promise.all([fujiRoute12Id,route13Id,route14Id].map(id=>id===route14Id&&!nextKnown?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const source=kantoRoute12SouthWalk(prior,targets.snorlaxPrior,kantoRoute12SouthCandidates(prior,route),matcher);
   return {release,from:route13Id,to:route13Id,rooms:[{section:route13Id,walkSupported:false}],partial:true,kantoRoute13West:true,...(source?{boundaryX:source.x+48}:{}),candidates:kantoRoute13WestCandidates(route,next)};
  }catch{return null}
 }
 // Original Route14 east arrival at the same zero-offset Route13
 // western boundary. Its west connection offset +40 reaches Route15
 // at z-40. Keep source offsets distinct from current PokeMMO access.
 const route15Id='3_33';
 function kantoRoute14WestScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoRoute14West===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 14'&&g.routeId==='kanto:route-14'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-15'&&g.section===route14Id&&directory.names[route14Id]==='Route 14'&&referenceGroup(directory,route14Id)?.name==='Route 14'&&kantoRoute13WestScope(region,release,directory,{goal:{region:'Kanto',area:'Route 13',routeId:'kanto:route-13',kind:'boundary-reference',id:'handoff:kanto:route-14',section:route13Id},prior:null,hasPrior:false,snorlaxPrior:targets.snorlaxPrior,kantoRoute13West:true});
 }
 function kantoRoute14WestCandidates(route,next){
  const a=billBorderGrid(route,24,60),b=billBorderGrid(next,72,20);
  return a&&b?Array.from({length:20},(_,i)=>i+40).filter(z=>a[z*24]>0&&a[z*24]===b[(z-40)*72+71]&&billBorderClear(route,0,z)&&billBorderClear(next,71,z-40)):[];
 }
 function kantoRoute14WestWalk(section,z,candidates){
  if(!billBorderGrid(section,24,60)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(section,23,z)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=40&&z<60&&billBorderClear(section,0,z)).map(to=>({z:to,points:referenceWalkBetween(section,1,{key:'route14-east-boundary-'+z,x:23,z},{key:'route14-west-boundary-'+to,x:0,z:to},true,false,true,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z)[0]||null;
 }
 async function planKantoRoute14West({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoRoute14WestScope(region,release,directory,targets)||signal?.aborted||!matcher)return null;
  try{
   const nextKnown=directory.names[route15Id]==='Route 15'&&referenceGroup(directory,route15Id)?.name==='Route 15',[prior,coast,route,next]=await Promise.all([fujiRoute12Id,route13Id,route14Id,route15Id].map(id=>id===route15Id&&!nextKnown?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const source=kantoRoute12SouthWalk(prior,targets.snorlaxPrior,kantoRoute12SouthCandidates(prior,coast),matcher),west=source&&kantoRoute13WestWalk(coast,source.x+48,kantoRoute13WestCandidates(coast,route));
   return {release,from:route14Id,to:route14Id,rooms:[{section:route14Id,walkSupported:false}],partial:true,kantoRoute14West:true,...(west?{boundaryZ:west.z}:{}),candidates:kantoRoute14WestCandidates(route,next)};
  }catch{return null}
 }
 // Route15 original east arrival z-40 → west gate 1F → original
 // western exit and compatible Fuchsia boundary z+10. Separate the
 // two outdoor visits by the exact incoming reciprocal portal.
 const route15Gate='24_0',coastFuchsiaId='3_7';
 function kantoRoute15ApproachScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoRoute15Approach===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 15'&&g.routeId==='kanto:route-15'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:fuchsia-city'&&g.section===route15Id&&directory.names[route15Id]==='Route 15'&&referenceGroup(directory,route15Id)?.name==='Route 15'&&kantoRoute14WestScope(region,release,directory,{goal:{region:'Kanto',area:'Route 14',routeId:'kanto:route-14',kind:'boundary-reference',id:'handoff:kanto:route-15',section:route14Id},prior:null,hasPrior:false,snorlaxPrior:targets.snorlaxPrior,kantoRoute14West:true});
 }
 function kantoRoute15EastWalk(section,z,door){
  if(!billBorderGrid(section,72,20)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(section,71,z)||door?.key!=='w1'||door.x!==16||door.z!==11||String(door.target)!==route15Gate||JSON.stringify(door.arrival)!=='[11,6]'||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(section,1,{key:'route15-east-boundary-'+z,x:71,z},door,true,false,false,true);
 }
 function kantoRoute15WestCandidates(route,next){
  const a=billBorderGrid(route,72,20),b=billBorderGrid(next,48,40);
  return a&&b?Array.from({length:20},(_,z)=>z).filter(z=>a[z*72]>0&&a[z*72]===b[(z+10)*48+47]&&billBorderClear(route,0,z)&&billBorderClear(next,47,z+10)):[];
 }
 function kantoRoute15WestWalk(section,entry,candidates){
  if(!billBorderGrid(section,72,20)||entry?.key!=='w0'||entry.x!==9||entry.z!==11||String(entry.target)!==route15Gate||JSON.stringify(entry.arrival)!=='[1,6]'||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=0&&z<20&&billBorderClear(section,0,z)).map(z=>({z,points:referenceWalkBetween(section,1,entry,{key:'route15-west-boundary-'+z,x:0,z},true,false,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z)[0]||null;
 }
 async function planKantoRoute15Approach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute15ApproachScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const gateKnown=['Route 15 · section 24_0','Route 15 · West entrance 1F'].includes(directory.names[route15Gate])&&referenceGroup(directory,route15Gate)?.name==='Route 15',townKnown=directory.names[coastFuchsiaId]==='Fuchsia City'&&referenceGroup(directory,coastFuchsiaId)?.name==='Fuchsia City';
   const [prior,coast,route14,route,gate,town]=await Promise.all([fujiRoute12Id,route13Id,route14Id,route15Id,route15Gate,coastFuchsiaId].map(id=>id===route15Gate&&!gateKnown||id===coastFuchsiaId&&!townKnown?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const source=kantoRoute12SouthWalk(prior,targets.snorlaxPrior,kantoRoute12SouthCandidates(prior,coast),matcher),west13=source&&kantoRoute13WestWalk(coast,source.x+48,kantoRoute13WestCandidates(coast,route14)),west14=west13&&kantoRoute14WestWalk(route14,west13.z,kantoRoute14WestCandidates(route14,route));
   const east=coastalGatePair(route,gate,directory,route15Id,route15Gate,['w1',16,11],['w2',11,6],warpMatcher),west=coastalGatePair(route,gate,directory,route15Id,route15Gate,['w0',9,11],['w0',1,6],warpMatcher);
   const rooms=[{section:route15Id,phase:'east',...(east?{exit:portalIdentity(east[0]),next:route15Gate}:{}),walkSupported:false}];
   if(east)rooms.push({section:route15Gate,phase:'gate',incomingSection:route15Id,incomingPortal:portalIdentity(east[0]),entry:portalIdentity(east[1]),...(west?{exit:portalIdentity(west[1]),next:route15Id}:{}),walkSupported:!!west&&!!guideReferenceWalk(gate,1,east[1],west[1],{portalEndpoints:true})});
   if(east&&west)rooms.push({section:route15Id,phase:'west',incomingSection:route15Gate,incomingPortal:portalIdentity(west[1]),entry:portalIdentity(west[0]),walkSupported:false});
   return {release,from:route15Id,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoRoute15Approach:true,...(west14?{boundaryZ:west14.z-40}:{}),candidates:kantoRoute15WestCandidates(route,town)};
  }catch{return null}
 }
 // Original Fuchsia street from Route15 west gate, then exact gym
 // doorway. The original invisible-wall puzzle is not certified by
 // the entrance or by a leader marker; retain the written Guide.
 const coastFuchsiaGym='11_3',coastKoga='npc:kanto:fuchsia-city:gym-leader-koga';
 function kantoCoastFuchsiaScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoCoastFuchsiaGym===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Fuchsia City'&&g.kind==='trainers'&&g.id===coastKoga&&g.section===coastFuchsiaGym&&g.key==='object6'&&g.script==='unresolved'&&g.expected==='interaction'&&directory.names[coastFuchsiaId]==='Fuchsia City'&&referenceGroup(directory,coastFuchsiaId)?.name==='Fuchsia City'&&kantoRoute15ApproachScope(region,release,directory,{goal:{region:'Kanto',area:'Route 15',routeId:'kanto:route-15',kind:'boundary-reference',id:'handoff:kanto:fuchsia-city',section:route15Id},prior:null,hasPrior:false,snorlaxPrior:targets.snorlaxPrior,kantoRoute15Approach:true});
 }
 function kantoCoastFuchsiaGymDoor(town,gym,directory){
  if(town?.complete_terrain!==true||gym?.complete_terrain!==true||!Array.isArray(town.markers)||!Array.isArray(gym.markers))return null;
  const pair=reciprocalGuideDoors(town,gym,coastFuchsiaId,coastFuchsiaGym,directory,1);
  if(!pair||pair[0].key!=='w4'||pair[0].x!==9||pair[0].z!==32||pair[1].key!=='w1'||pair[1].x!==7||pair[1].z!==21)return null;
  const exit=gym.markers.filter(m=>m.type==='warp'&&String(m.target)===coastFuchsiaId),spec={w0:6,w1:7,w2:8};
  return exit.length===3&&new Set(exit.map(m=>m.key)).size===3&&exit.every(m=>own(spec,m.key)&&m.x===spec[m.key]&&m.z===21&&m.status==='linked'&&oneTileDoor(m)&&m.arrival?.[0]===9&&m.arrival?.[1]===32&&warpHitBox(m,gym,directory.names,1))?pair:null;
 }
 function kantoCoastFuchsiaWalk(town,z,door){
  if(!billBorderGrid(town,48,40)||!Number.isInteger(z)||z<10||z>=30||!billBorderClear(town,47,z)||door?.key!=='w4'||door.x!==9||door.z!==32||String(door.target)!==coastFuchsiaGym||JSON.stringify(door.arrival)!=='[7,21]'||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(town,1,{key:'fuchsia-east-boundary-'+z,x:47,z},door,true,false,false,true);
 }
 async function planKantoCoastFuchsiaGym({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoCoastFuchsiaScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const prior=await planKantoRoute15Approach({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 15',routeId:'kanto:route-15',kind:'boundary-reference',id:'handoff:kanto:fuchsia-city',section:route15Id},prior:null,hasPrior:false,snorlaxPrior:targets.snorlaxPrior,kantoRoute15Approach:true},signal,matcher,warpMatcher});
   const gymKnown=directory.names[coastFuchsiaGym]==='Fuchsia City · Gym'&&referenceGroup(directory,coastFuchsiaGym)?.name==='Fuchsia City',[route,town,gym]=await Promise.all([route15Id,coastFuchsiaId,coastFuchsiaGym].map(id=>id===coastFuchsiaGym&&!gymKnown?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const last=prior?.rooms.at(-1),entry=last?.phase==='west'&&last.entry&&warpMatcher(last.entry,route?.markers),next=entry&&kantoRoute15WestWalk(route,entry,prior.candidates),pair=kantoCoastFuchsiaGymDoor(town,gym,directory);
   const rooms=[{section:coastFuchsiaId,...(pair?{exit:portalIdentity(pair[0]),next:coastFuchsiaGym}:{}),walkSupported:false}];
   if(pair)rooms.push({section:coastFuchsiaGym,entry:portalIdentity(pair[1]),walkSupported:false});
   return {release,from:coastFuchsiaId,to:pair?coastFuchsiaGym:coastFuchsiaId,rooms,partial:true,kantoCoastFuchsiaGym:true,...(next?{boundaryZ:next.z+10}:{})};
  }catch{return null}
 }
 // Original Fuchsia Gym exit and Safari fee entrance. Do not draw
 // through Koga's invisible-wall puzzle nor through the paid gate.
 const safariFeeRoom='11_0',safariCenter='1_63',kogaSpec={key:'object6',x:7,z:13,script:'unresolved',graphics:84,label:'Gym Leader Koga',role:'referenceTrainer'};
 function kantoSafariDepartureScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSafariDeparture===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Fuchsia City'&&g.routeId==='kanto:fuchsia-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:safari-zone'&&g.section===coastFuchsiaId&&p?.region==='Kanto'&&p.area===g.area&&p.kind==='trainers'&&p.id===coastKoga&&p.section===coastFuchsiaGym&&p.key===kogaSpec.key&&p.script===kogaSpec.script&&p.expected==='interaction'&&directory.names[coastFuchsiaId]==='Fuchsia City'&&referenceGroup(directory,coastFuchsiaId)?.name==='Fuchsia City'&&directory.names[coastFuchsiaGym]==='Fuchsia City · Gym'&&referenceGroup(directory,coastFuchsiaGym)?.name==='Fuchsia City';
 }
 function kantoSafariEntranceDoor(town,gate,directory){
  if(town?.complete_terrain!==true||gate?.complete_terrain!==true||!Array.isArray(town.markers)||!Array.isArray(gate.markers))return null;
  const pair=reciprocalGuideDoors(town,gate,coastFuchsiaId,safariFeeRoom,directory,1);
  if(!pair||pair[0].key!=='w0'||pair[0].x!==24||pair[0].z!==5||pair[1].key!=='w2'||pair[1].x!==4||pair[1].z!==7)return null;
  const exits=gate.markers.filter(m=>m.type==='warp'&&String(m.target)===coastFuchsiaId),spec={w1:5,w2:4,w3:3};
  return exits.length===3&&new Set(exits.map(m=>m.key)).size===3&&exits.every(m=>own(spec,m.key)&&m.x===spec[m.key]&&m.z===7&&unconditionalGuideDoor(m)&&JSON.stringify(m.arrival)==='[24,5]'&&warpHitBox(m,gate,directory.names,1))?pair:null;
 }
 function kantoSafariFeeProof(gate,directory){
  if(gate?.complete_terrain!==true||gate.bounds?.[0]!==0||gate.bounds?.[1]!==0||!Array.isArray(gate.markers))return null;
  const matches=gate.markers.filter(m=>m.key==='w0'),m=matches[0];
  // Retain the original fee gate even if access is conditional. This is
  // only a landmark; do not certify crossing or draw beyond the trigger.
  if(matches.length!==1||m.type!=='warp'||m.status!=='linked'||m.x!==4||m.z!==1||String(m.target)!==safariCenter||JSON.stringify(m.arrival)!=='[26,30]'||!warpHitBox(m,gate,directory.names,1)||referenceGroup(directory,safariCenter)?.name!=='Safari Zone')return null;
  if(!billBorderClear(gate,4,4)||!billBorderClear(gate,4,3))return null;
  return {x:4,z:3};
 }
 function kantoSafariFeeWalk(gate,entry,directory){
  if(entry?.key!=='w2'||entry.x!==4||entry.z!==7||String(entry.target)!==coastFuchsiaId||JSON.stringify(entry.arrival)!=='[24,5]'||!unconditionalGuideDoor(entry)||!kantoSafariFeeProof(gate,directory))return null;
  const walk=referenceWalkBetween(gate,1,entry,{key:'safari-fee-approach',x:4,z:4},true,false,true);
  return walk?.length>1&&walk.every(p=>p[1]>=4.5)?walk:null;
 }
 async function planKantoSafariDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoSafariDepartureScope(region,release,directory,targets)||signal?.aborted||!matcher)return null;
  try{
   const known=['Fuchsia City','Safari Zone'].includes(referenceGroup(directory,safariFeeRoom)?.name);
   const [gym,town,gate]=await Promise.all([coastFuchsiaGym,coastFuchsiaId,safariFeeRoom].map(id=>id===safariFeeRoom&&!known?null:client.section(region,id,release,signal).catch(()=>null))).then(a=>a.map(r=>r?.section));
   if(signal?.aborted||!gym||!town)return null;
   const actor=matcher(targets.prior,coastFuchsiaGym,gym.markers),gymPair=kantoCoastFuchsiaGymDoor(town,gym,directory);
   if(!gymPair||!storyEntryMarker(actor,kogaSpec))return null;
   const rooms=[{section:coastFuchsiaGym,exit:portalIdentity(gymPair[1]),next:coastFuchsiaId,walkSupported:false,sourceObjective:true,storySourceCue:true,storySourceMarker:kogaSpec},{section:coastFuchsiaId,entry:portalIdentity(gymPair[0]),incomingSection:coastFuchsiaGym,incomingPortal:portalIdentity(gymPair[1]),walkSupported:false}];
   const pair=kantoSafariEntranceDoor(town,gate,directory);
   if(pair){
    const walk=referenceWalkBetween(town,1,gymPair[0],pair[0],true,false);
    Object.assign(rooms[1],{exit:portalIdentity(pair[0]),next:safariFeeRoom,walkSupported:!!(walk?.length>1),storyPortalCue:!(walk?.length>1)});
    rooms.push({section:safariFeeRoom,entry:portalIdentity(pair[1]),incomingSection:coastFuchsiaId,incomingPortal:portalIdentity(pair[0]),walkSupported:false});
   }
   return {release,from:coastFuchsiaGym,to:rooms.at(-1).section,rooms,partial:true,ordered:true,kantoSafariDeparture:true,isolatedLegs:true};
  }catch{return null}
 }
 // The historical PokeMMO walking order enters Center, then East,
 // North and West toward Gold Teeth. Do not take a Surf shortcut.
 // https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/
 const safariAreaIds=[safariCenter,'1_64','1_65','1_66'];
 const safariGoldSpec={key:'object0',x:28,z:14,script:'unresolved',graphics:92};
 const safariDoorSpecs=[
  [[['w9',43,15],['w3',8,26]],[['w10',43,16],['w4',8,27]],[['w11',43,17],['w5',8,28]]],
  [[['w0',8,9],['w6',48,31]],[['w1',8,10],['w7',48,32]],[['w2',8,11],['w8',48,33]]],
  [[['w0',10,34],['w0',30,5]],[['w1',11,34],['w1',31,5]],[['w2',12,34],['w2',32,5]]]
 ];
 function kantoSafariGoldScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSafariGoldTeeth===true&&!targets.lookupOnly&&!targets.hasPrior&&!targets.prior&&g?.region==='Kanto'&&g.area==='Safari Zone'&&g.kind==='items'&&g.id==='gold-teeth-10'&&g.section==='1_66'&&g.key==='object0'&&g.script==='unresolved'&&g.expected==='item'&&referenceGroup(directory,safariCenter)?.name==='Safari Zone'&&directory.names[safariCenter]==='Safari Zone · Center';
 }
 function kantoSafariCenterEntry(gate,center,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){
  if(!matcher||!kantoSafariFeeProof(gate,directory)||center?.complete_terrain!==true||!Array.isArray(center.markers))return null;
  const door=matcher({key:'w1',x:26,z:30,target:safariFeeRoom,arrival:[4,1],strictReciprocal:true},center.markers),fee=matcher({key:'w0',x:4,z:1,target:safariCenter,arrival:[26,30],strictReciprocal:true},gate.markers);
  return door&&fee&&unconditionalGuideDoor(door)&&warpHitBox(door,center,directory.names,1)?door:null;
 }
 function kantoSafariGoldMarker(west,goal,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const m=matcher?.(goal,'1_66',west?.markers);
  return storyEntryMarker(m,safariGoldSpec,true)&&m.itemRefId==='gold-teeth-10'&&m.nativeItemName==='Gold Teeth'&&m.referenceArea==='Safari Zone'?m:null;
 }
 async function planKantoSafariGoldTeeth({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker,itemMatcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoSafariGoldScope(region,release,directory,targets)||signal?.aborted||!matcher||!itemMatcher)return null;
  try{
   const ids=[safariFeeRoom,...safariAreaIds],known=id=>id===safariFeeRoom?['Fuchsia City','Safari Zone'].includes(referenceGroup(directory,id)?.name):referenceGroup(directory,id)?.name==='Safari Zone';
   const data=await Promise.all(ids.map(id=>known(id)?client.section(region,id,release,signal).catch(()=>null):null)).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const [gate,...areas]=data,entry=kantoSafariCenterEntry(gate,areas[0],directory,matcher);
   if(!entry)return null;
   // Bounded original alternatives: prefer the most fully supported
   // corridor from the entrance, then fewest reference-step tiles.
   const pairs=safariDoorSpecs.map((spec,i)=>spec.map(([a,b])=>coastalGatePair(areas[i],areas[i+1],directory,safariAreaIds[i],safariAreaIds[i+1],a,b,matcher)).filter(Boolean));
   const gold=kantoSafariGoldMarker(areas[3],targets.goal,itemMatcher);
   const candidates=[];
   function visit(i,start,rooms,score,length,previous){
    const room={section:safariAreaIds[i],entry:portalIdentity(start),...(previous?{incomingSection:safariAreaIds[i-1],incomingPortal:portalIdentity(previous)}:{}),walkSupported:false};
    if(i===3){
     const walk=gold&&guideReferenceWalk(areas[3],1,start,gold,{portalEndpoints:true});
     candidates.push({rooms:[...rooms,room],score:score+Number(!!(walk?.length>1)),length:length+(walk?.length||0)});return;
    }
    if(!pairs[i].length){candidates.push({rooms:[...rooms,room],score,length});return;}
    for(const [door,back] of pairs[i]){
     const walk=guideReferenceWalk(areas[i],1,start,door,{portalEndpoints:true});
     const supported=!!(walk?.length>1);
     visit(i+1,back,[...rooms,{...room,exit:portalIdentity(door),next:safariAreaIds[i+1],walkSupported:supported,storyPortalCue:!supported}],score+Number(supported),length+(walk?.length||0),door);
    }
   }
   visit(0,entry,[],0,0,null);
   const best=candidates.sort((a,b)=>b.rooms.length-a.rooms.length||b.score-a.score||a.length-b.length)[0];
   return best?{release,from:safariCenter,to:best.rooms.at(-1).section,rooms:best.rooms,partial:true,ordered:true,isolatedLegs:true,kantoSafariGoldTeeth:true}:null;
  }catch{return null}
 }
 // A conditional walking return after the manual Surf receipt uses
 // the same reviewed sector doors in reverse. Safari expiration, exit
 // dialogue, fee state and Surf ability are not inferred.
 const safariHouse='1_71',safariSurfSpec={key:'object0',x:6,z:5,script:'unresolved',graphics:47,label:'Secret house attendant',role:'referenceGift'};
 function kantoSafariReturnScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSafariReturn===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Safari Zone'&&g.routeId==='kanto:safari-zone'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:fuchsia-city'&&g.section===safariCenter&&p?.region===g.region&&p.area===g.area&&p.kind==='items'&&p.id==='hm-surf-12'&&p.section===safariHouse&&p.key==='object0'&&p.script==='unresolved'&&p.expected==='interaction'&&referenceGroup(directory,safariHouse)?.name==='Safari Zone';
 }
 function kantoSafariSurfMarker(house,prior,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const m=matcher?.(prior,safariHouse,house?.markers);
  return storyEntryMarker(m,safariSurfSpec)&&m.referenceArea==='Safari Zone'?m:null;
 }
 function kantoSafariHouseDoor(west,house,directory){
  if(west?.complete_terrain!==true||house?.complete_terrain!==true||!Array.isArray(west.markers)||!Array.isArray(house.markers))return null;
  const pair=reciprocalGuideDoors(west,house,'1_66',safariHouse,directory,1);
  if(!pair||pair[0].key!=='w9'||pair[0].x!==12||pair[0].z!==7||pair[1].key!=='w1'||pair[1].x!==4||pair[1].z!==9)return null;
  const exits=house.markers.filter(m=>m.type==='warp'&&String(m.target)==='1_66'),spec={w0:3,w1:4,w2:5};
  return exits.length===3&&new Set(exits.map(m=>m.key)).size===3&&exits.every(m=>own(spec,m.key)&&m.x===spec[m.key]&&m.z===9&&unconditionalGuideDoor(m)&&JSON.stringify(m.arrival)==='[12,7]'&&warpHitBox(m,house,directory.names,1))?pair:null;
 }
 async function planKantoSafariReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker,itemMatcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoSafariReturnScope(region,release,directory,targets)||signal?.aborted||!matcher||!itemMatcher)return null;
  try{
   const ids=[safariHouse,...safariAreaIds.slice().reverse(),safariFeeRoom,coastFuchsiaId],
    known=id=>id===safariFeeRoom?['Fuchsia City','Safari Zone'].includes(referenceGroup(directory,id)?.name):id===coastFuchsiaId?referenceGroup(directory,id)?.name==='Fuchsia City':referenceGroup(directory,id)?.name==='Safari Zone';
   const data=await Promise.all(ids.map(id=>known(id)?client.section(region,id,release,signal).catch(()=>null):null)).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const [house,west,north,east,center,gate,town]=data,actor=kantoSafariSurfMarker(house,targets.prior,itemMatcher),houseDoor=kantoSafariHouseDoor(west,house,directory);
   if(!actor||!houseDoor)return null;
   const centerDoor=kantoSafariCenterEntry(gate,center,directory,matcher),gateBack=centerDoor&&matcher({key:'w0',x:4,z:1,target:safariCenter,arrival:[26,30],strictReciprocal:true},gate.markers);
   const townDoor=kantoSafariEntranceDoor(town,gate,directory);
   const pairs=[[],...safariDoorSpecs.slice().reverse().map((spec,i)=>spec.map(([a,b])=>coastalGatePair(data[i+1],data[i+2],directory,ids[i+1],ids[i+2],b,a,matcher)).filter(Boolean)),centerDoor&&gateBack&&unconditionalGuideDoor(gateBack)?[[centerDoor,gateBack]]:[],townDoor?[[townDoor[1],townDoor[0]]]:[]];
   const candidates=[];
   function visit(i,start,rooms,score,length,previous){
    const room={section:ids[i],entry:portalIdentity(start),incomingSection:ids[i-1],incomingPortal:portalIdentity(previous),walkSupported:false};
    if(i===ids.length-1||!pairs[i]?.length){candidates.push({rooms:[...rooms,room],score,length});return;}
    for(const [door,back] of pairs[i]){
     // The fee building's script remains conditional on exit; keep the
     // exact doorway reference rather than a guessed line through it.
     const walk=i===5?null:guideReferenceWalk(data[i],1,start,door,{portalEndpoints:true}),supported=!!(walk?.length>1);
     visit(i+1,back,[...rooms,{...room,exit:portalIdentity(door),next:ids[i+1],walkSupported:supported,storyPortalCue:!supported}],score+Number(supported),length+(walk?.length||0),door);
    }
   }
   const first={section:safariHouse,exit:portalIdentity(houseDoor[1]),next:'1_66',sourceObjective:true,storySourceCue:true,storySourceMarker:safariSurfSpec,walkSupported:false};
   visit(1,houseDoor[0],[first],0,0,houseDoor[1]);
   const best=candidates.sort((a,b)=>b.rooms.length-a.rooms.length||b.score-a.score||a.length-b.length)[0];
   return best?{release,from:safariHouse,to:best.rooms.at(-1).section,rooms:best.rooms,partial:true,ordered:true,isolatedLegs:true,kantoSafariReturn:true}:null;
  }catch{return null}
 }
 // Original Safari city doorway to Warden's house. The Warden looks
 // around; the map does not invent a facing direction or actual trade.
 const safariWardenHouse='11_7',safariWardenSpec={key:'object0',x:3,z:5,script:'unresolved',graphics:33,label:'Safari Warden',role:'referenceGift'};
 function kantoSafariWardenScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSafariWarden===true&&targets.hasPrior===true&&!targets.prior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Fuchsia City'&&g.kind==='items'&&g.id==='strength'&&g.section===safariWardenHouse&&g.key==='object0'&&g.script==='unresolved'&&g.expected==='interaction'&&directory.names[coastFuchsiaId]==='Fuchsia City'&&referenceGroup(directory,coastFuchsiaId)?.name==='Fuchsia City'&&referenceGroup(directory,safariWardenHouse)?.name==='Fuchsia City';
 }
 function kantoSafariWardenDoor(town,house,directory){
  if(town?.complete_terrain!==true||house?.complete_terrain!==true||!Array.isArray(town.markers)||!Array.isArray(house.markers))return null;
  const p=reciprocalGuideDoors(town,house,coastFuchsiaId,safariWardenHouse,directory,1);
  if(!p||p[0].key!=='w1'||p[0].x!==33||p[0].z!==31||p[1].key!=='w1'||p[1].x!==6||p[1].z!==9)return null;
  const exits=house.markers.filter(m=>m.type==='warp'&&String(m.target)===coastFuchsiaId),spec={w0:[5,10],w1:[6,9],w2:[7,10]};
  return exits.length===3&&new Set(exits.map(m=>m.key)).size===3&&exits.every(m=>own(spec,m.key)&&m.x===spec[m.key][0]&&m.z===spec[m.key][1]&&unconditionalGuideDoor(m)&&JSON.stringify(m.arrival)==='[33,31]'&&warpHitBox(m,house,directory.names,1))?p:null;
 }
 function kantoSafariWardenMarker(house,goal,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const m=matcher?.(goal,safariWardenHouse,house?.markers);
  return storyEntryMarker(m,safariWardenSpec)&&m.referenceArea==='Fuchsia City'?m:null;
 }
 async function planKantoSafariWarden({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoSafariWardenScope(region,release,directory,targets)||signal?.aborted||!matcher)return null;
  try{
   const [town,gate,house]=await Promise.all([coastFuchsiaId,safariFeeRoom,safariWardenHouse].map(id=>id===safariFeeRoom&&!['Safari Zone','Fuchsia City'].includes(referenceGroup(directory,id)?.name)?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const start=kantoSafariEntranceDoor(town,gate,directory),p=kantoSafariWardenDoor(town,house,directory),actor=kantoSafariWardenMarker(house,targets.goal,matcher);
   if(!start||!p||!actor)return null;
   const walk=guideReferenceWalk(town,1,start[0],p[0],{portalEndpoints:true}),supported=!!(walk?.length>1);
   return {release,from:coastFuchsiaId,to:safariWardenHouse,partial:true,ordered:true,rooms:[{section:coastFuchsiaId,entry:portalIdentity(start[0]),exit:portalIdentity(p[0]),next:safariWardenHouse,walkSupported:supported,storyPortalCue:!supported},{section:safariWardenHouse,entry:portalIdentity(p[1]),incomingSection:coastFuchsiaId,incomingPortal:portalIdentity(p[0]),walkSupported:false}],kantoSafariWarden:true};
  }catch{return null}
 }
 function kantoWardenEastScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoWardenEastDeparture===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Fuchsia City'&&g.routeId==='kanto:fuchsia-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-15'&&g.section===coastFuchsiaId&&p?.region===g.region&&p.area===g.area&&p.kind==='items'&&p.id==='strength'&&p.section===safariWardenHouse&&p.key==='object0'&&p.script==='unresolved'&&p.expected==='interaction'&&directory.names[coastFuchsiaId]==='Fuchsia City'&&referenceGroup(directory,coastFuchsiaId)?.name==='Fuchsia City'&&referenceGroup(directory,safariWardenHouse)?.name==='Fuchsia City'&&directory.names[route15Id]==='Route 15'&&referenceGroup(directory,route15Id)?.name==='Route 15';
 }
 function kantoWardenEastWalk(town,entry,candidates){
  if(!billBorderGrid(town,48,40)||entry?.key!=='w1'||entry.x!==33||entry.z!==31||String(entry.target)!==safariWardenHouse||JSON.stringify(entry.arrival)!=='[6,9]'||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=0&&z<20&&billBorderClear(town,47,z+10)).map(z=>({z:z+10,points:referenceWalkBetween(town,1,entry,{key:'warden-east-boundary-'+(z+10),x:47,z:z+10},true,false,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z)[0]||null;
 }
 async function planKantoWardenEastDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoWardenEastScope(region,release,directory,targets)||signal?.aborted||!matcher)return null;
  try{
   const [house,town,road]=await Promise.all([safariWardenHouse,coastFuchsiaId,route15Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const pair=kantoSafariWardenDoor(town,house,directory),actor=kantoSafariWardenMarker(house,targets.prior,matcher);
   if(!pair||!actor)return null;
   const candidates=kantoRoute15WestCandidates(road,town);
   return {release,from:safariWardenHouse,to:coastFuchsiaId,rooms:[{section:safariWardenHouse,exit:portalIdentity(pair[1]),next:coastFuchsiaId,sourceObjective:true,storySourceCue:true,storySourceMarker:safariWardenSpec,walkSupported:false},{section:coastFuchsiaId,entry:portalIdentity(pair[0]),incomingSection:safariWardenHouse,incomingPortal:portalIdentity(pair[1]),walkSupported:false}],partial:true,ordered:true,kantoWardenEastDeparture:true,candidates};
  }catch{return null}
 }
 function kantoRoute15EastReturnScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoRoute15EastReturn===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 15'&&g.routeId==='kanto:route-15'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-14'&&g.section===route15Id&&kantoWardenEastScope(region,release,directory,{goal:{region:'Kanto',area:'Fuchsia City',routeId:'kanto:fuchsia-city',kind:'boundary-reference',id:'handoff:kanto:route-15',section:coastFuchsiaId},prior:targets.wardenPrior,hasPrior:true,kantoWardenEastDeparture:true})&&directory.names[route14Id]==='Route 14'&&referenceGroup(directory,route14Id)?.name==='Route 14';
 }
 function kantoRoute15WestEntryWalk(road,z,door){
  if(!billBorderGrid(road,72,20)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(road,0,z)||door?.key!=='w0'||door.x!==9||door.z!==11||String(door.target)!==route15Gate||JSON.stringify(door.arrival)!=='[1,6]'||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(road,1,{key:'route15-west-arrival-'+z,x:0,z},door,true,false,false,true);
 }
 function kantoRoute15EastBoundaryWalk(road,entry,candidates){
  if(!billBorderGrid(road,72,20)||entry?.key!=='w1'||entry.x!==16||entry.z!==11||String(entry.target)!==route15Gate||JSON.stringify(entry.arrival)!=='[11,6]'||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=40&&z<60&&billBorderClear(road,71,z-40)).map(z=>({z:z-40,points:referenceWalkBetween(road,1,entry,{key:'route15-east-exit-'+(z-40),x:71,z:z-40},true,false,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z)[0]||null;
 }
 async function planKantoRoute15EastReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute15EastReturnScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const gateKnown=['Route 15 · section 24_0','Route 15 · West entrance 1F'].includes(directory.names[route15Gate])&&referenceGroup(directory,route15Gate)?.name==='Route 15';
   const [house,town,road,gate,next]=await Promise.all([safariWardenHouse,coastFuchsiaId,route15Id,route15Gate,route14Id].map(id=>id===route15Gate&&!gateKnown?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const houseDoor=kantoSafariWardenDoor(town,house,directory),actor=kantoSafariWardenMarker(house,targets.wardenPrior,matcher);
   if(!houseDoor||!actor)return null;
   const first=kantoWardenEastWalk(town,houseDoor[0],kantoRoute15WestCandidates(road,town)),west=coastalGatePair(road,gate,directory,route15Id,route15Gate,['w0',9,11],['w0',1,6],warpMatcher),east=coastalGatePair(road,gate,directory,route15Id,route15Gate,['w1',16,11],['w2',11,6],warpMatcher);
   const rooms=[{section:route15Id,phase:'west',...(west?{exit:portalIdentity(west[0]),next:route15Gate}:{}),walkSupported:false}];
   if(west)rooms.push({section:route15Gate,phase:'gate',entry:portalIdentity(west[1]),incomingSection:route15Id,incomingPortal:portalIdentity(west[0]),...(east?{exit:portalIdentity(east[1]),next:route15Id}:{}),walkSupported:!!east&&!!guideReferenceWalk(gate,1,west[1],east[1],{portalEndpoints:true})});
   if(west&&east)rooms.push({section:route15Id,phase:'east',entry:portalIdentity(east[0]),incomingSection:route15Gate,incomingPortal:portalIdentity(east[1]),walkSupported:false});
   return {release,from:route15Id,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoRoute15EastReturn:true,...(first?{boundaryZ:first.z-10}:{}),candidates:kantoRoute14WestCandidates(next,road)};
  }catch{return null}
 }
 function kantoRoute14EastReturnScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoRoute14EastReturn===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 14'&&g.routeId==='kanto:route-14'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-13'&&g.section===route14Id&&kantoRoute15EastReturnScope(region,release,directory,{goal:{region:'Kanto',area:'Route 15',routeId:'kanto:route-15',kind:'boundary-reference',id:'handoff:kanto:route-14',section:route15Id},prior:null,hasPrior:false,wardenPrior:targets.wardenPrior,kantoRoute15EastReturn:true})&&directory.names[route13Id]==='Route 13'&&referenceGroup(directory,route13Id)?.name==='Route 13';
 }
 function kantoRoute14EastReturnWalk(section,z,candidates){
  if(!billBorderGrid(section,24,60)||!Number.isInteger(z)||z<40||z>=60||!billBorderClear(section,0,z)||!Array.isArray(candidates))return null;
  return candidates.filter(v=>Number.isInteger(v)&&v>=0&&v<20&&billBorderClear(section,23,v)).map(v=>({z:v,points:referenceWalkBetween(section,1,{key:'route14-west-return-'+z,x:0,z},{key:'route14-east-return-'+v,x:23,z:v},true,false,true,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z)[0]||null;
 }
 async function planKantoRoute14EastReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute14EastReturnScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const prior=await planKantoRoute15EastReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 15',routeId:'kanto:route-15',kind:'boundary-reference',id:'handoff:kanto:route-14',section:route15Id},prior:null,hasPrior:false,wardenPrior:targets.wardenPrior,kantoRoute15EastReturn:true},signal,matcher,warpMatcher});
   const [road,route,next]=await Promise.all([route15Id,route14Id,route13Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||!prior)return null;
   const last=prior.rooms.at(-1),entry=last?.phase==='east'&&last.entry&&warpMatcher(last.entry,road?.markers),first=entry&&kantoRoute15EastBoundaryWalk(road,entry,prior.candidates);
   return {release,from:route14Id,to:route14Id,rooms:[{section:route14Id,walkSupported:false}],partial:true,kantoRoute14EastReturn:true,...(first?{boundaryZ:first.z+40}:{}),candidates:kantoRoute13WestCandidates(next,route)};
  }catch{return null}
 }
 function kantoRoute13NorthReturnScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoRoute13NorthReturn===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 13'&&g.routeId==='kanto:route-13'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-12'&&g.section===route13Id&&kantoRoute14EastReturnScope(region,release,directory,{goal:{region:'Kanto',area:'Route 14',routeId:'kanto:route-14',kind:'boundary-reference',id:'handoff:kanto:route-13',section:route14Id},prior:null,hasPrior:false,wardenPrior:targets.wardenPrior,kantoRoute14EastReturn:true})&&directory.names[fujiRoute12Id]==='Route 12'&&referenceGroup(directory,fujiRoute12Id)?.name==='Route 12';
 }
 function kantoRoute13NorthReturnWalk(section,z,candidates){
  if(!billBorderGrid(section,72,20)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(section,0,z)||!Array.isArray(candidates))return null;
  return candidates.filter(v=>Number.isInteger(v)&&v>=0&&v<24&&billBorderClear(section,v+48,0)).map(v=>({x:v+48,points:referenceWalkBetween(section,1,{key:'route13-west-return-'+z,x:0,z},{key:'route13-north-return-'+(v+48),x:v+48,z:0},true,false,true,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x)[0]||null;
 }
 async function planKantoRoute13NorthReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute13NorthReturnScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const prior=await planKantoRoute14EastReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 14',routeId:'kanto:route-14',kind:'boundary-reference',id:'handoff:kanto:route-13',section:route14Id},prior:null,hasPrior:false,wardenPrior:targets.wardenPrior,kantoRoute14EastReturn:true},signal,matcher,warpMatcher});
   const [road,route,next]=await Promise.all([route14Id,route13Id,fujiRoute12Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||!prior)return null;
   const first=kantoRoute14EastReturnWalk(road,prior.boundaryZ,prior.candidates);
   return {release,from:route13Id,to:route13Id,rooms:[{section:route13Id,walkSupported:false}],partial:true,kantoRoute13NorthReturn:true,...(first?{boundaryZ:first.z}:{}),candidates:kantoRoute12SouthCandidates(next,route)};
  }catch{return null}
 }
 function kantoRoute12NorthReturnScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoRoute12NorthReturn===true&&!targets.prior&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 12'&&g.routeId==='kanto:route-12'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:lavender-town'&&g.section===fujiRoute12Id&&kantoRoute13NorthReturnScope(region,release,directory,{goal:{region:'Kanto',area:'Route 13',routeId:'kanto:route-13',kind:'boundary-reference',id:'handoff:kanto:route-12',section:route13Id},prior:null,hasPrior:false,wardenPrior:targets.wardenPrior,kantoRoute13NorthReturn:true})&&kantoRoute12SouthScope(region,release,directory,{goal:{region:'Kanto',area:'Route 12',routeId:'kanto:route-12',kind:'boundary-reference',id:'handoff:kanto:route-13',section:fujiRoute12Id},prior:targets.snorlaxPrior,hasPrior:true,kantoRoute12SouthDeparture:true})&&directory.names[lavenderId]==='Lavender Town'&&referenceGroup(directory,lavenderId)?.name==='Lavender Town';
 }
 function kantoRoute12SouthReturnWalk(section,x,entry,prior,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  if(!billBorderGrid(section,24,120)||!Number.isInteger(x)||x<0||x>=24||!billBorderClear(section,x,119)||entry?.key!=='w3'||entry.x!==14||entry.z!==21||String(entry.target)!==fujiRoute12Gate||JSON.stringify(entry.arrival)!=='[5,11]'||!unconditionalGuideDoor(entry))return null;
  const proof=kantoRoute12ClearedProof(section,prior,matcher);
  if(!proof)return null;
  const after={...section,markers:section.markers.filter(m=>m!==proof.actor&&m!==proof.hidden)};
  return referenceWalkBetween(after,1,{key:'route12-south-return-'+x,x,z:119},entry,true,false,false,true);
 }
 function kantoRoute12NorthBoundaryWalk(section,entry,candidates){
  if(!billBorderGrid(section,24,120)||!((entry?.key==='w1'&&entry.x===14&&entry.z===15&&JSON.stringify(entry.arrival)==='[5,1]')||(entry?.key==='w2'&&entry.x===15&&entry.z===15&&JSON.stringify(entry.arrival)==='[6,1]'))||String(entry.target)!==fujiRoute12Gate||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(x=>Number.isInteger(x)&&x>=0&&x<24&&billBorderClear(section,x,0)).map(x=>({x,points:referenceWalkBetween(section,1,entry,{key:'route12-north-return-'+x,x,z:0},true,false,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x)[0]||null;
 }
 async function planKantoRoute12NorthReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute12NorthReturnScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const prior=await planKantoRoute13NorthReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 13',routeId:'kanto:route-13',kind:'boundary-reference',id:'handoff:kanto:route-12',section:route13Id},prior:null,hasPrior:false,wardenPrior:targets.wardenPrior,kantoRoute13NorthReturn:true},signal,matcher,warpMatcher});
   const gateKnown=['Route 12 · section 23_0','Route 12 · North entrance 1F'].includes(directory.names[fujiRoute12Gate])&&referenceGroup(directory,fujiRoute12Gate)?.name==='Route 12';
   const [road,route,gate,town]=await Promise.all([route13Id,fujiRoute12Id,fujiRoute12Gate,lavenderId].map(id=>id===fujiRoute12Gate&&!gateKnown?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||!prior||!kantoRoute12ClearedProof(route,targets.snorlaxPrior,matcher))return null;
   const first=kantoRoute13NorthReturnWalk(road,prior.boundaryZ,prior.candidates),south=route12GatePair(route,gate,directory,['w3',14,21],['w2',5,11],warpMatcher),candidates=kantoFujiSouthCandidates(town,route);
   const northPairs=[route12GatePair(route,gate,directory,['w1',14,15],['w0',5,1],warpMatcher),route12GatePair(route,gate,directory,['w2',15,15],['w1',6,1],warpMatcher)].filter(Boolean);
   const options=northPairs.map(pair=>({pair,north:kantoRoute12NorthBoundaryWalk(route,pair[0],candidates),inside:south&&guideReferenceWalk(gate,1,south[1],pair[1],{portalEndpoints:true})})).sort((a,b)=>Number(!!b.north&&!!b.inside)-Number(!!a.north&&!!a.inside)||Number(!!b.north)-Number(!!a.north)||(a.north?.points.length||9999)-(b.north?.points.length||9999));
   const picked=options[0],rooms=[{section:fujiRoute12Id,phase:'south',...(south?{exit:portalIdentity(south[0]),next:fujiRoute12Gate}:{}),walkSupported:false}];
   if(south)rooms.push({section:fujiRoute12Gate,phase:'gate',entry:portalIdentity(south[1]),incomingSection:fujiRoute12Id,incomingPortal:portalIdentity(south[0]),...(picked?{exit:portalIdentity(picked.pair[1]),next:fujiRoute12Id}:{}),walkSupported:!!picked?.inside});
   if(south&&picked)rooms.push({section:fujiRoute12Id,phase:'north',entry:portalIdentity(picked.pair[0]),incomingSection:fujiRoute12Gate,incomingPortal:portalIdentity(picked.pair[1]),walkSupported:false});
   return {release,from:fujiRoute12Id,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoRoute12NorthReturn:true,...(first?{boundaryX:first.x-48}:{}),candidates};
  }catch{return null}
 }
 function kantoLavenderCoastReturnScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoLavenderCoastReturn===true&&!targets.prior&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Lavender Town'&&g.routeId==='kanto:lavender-town'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-8'&&g.section===lavenderId&&kantoRoute12NorthReturnScope(region,release,directory,{goal:{region:'Kanto',area:'Route 12',routeId:'kanto:route-12',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:fujiRoute12Id},prior:null,hasPrior:true,wardenPrior:targets.wardenPrior,snorlaxPrior:targets.snorlaxPrior,kantoRoute12NorthReturn:true})&&directory.names[route8Id]==='Route 8'&&referenceGroup(directory,route8Id)?.name==='Route 8';
 }
 function kantoLavenderCoastReturnWalk(town,x,candidates){
  if(!billBorderGrid(town,24,20)||!Number.isInteger(x)||x<0||x>=24||!billBorderClear(town,x,19)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=0&&z<20&&billBorderClear(town,0,z)).map(z=>({z,points:referenceWalkBetween(town,1,{key:'lavender-south-return-'+x,x,z:19},{key:'lavender-west-return-'+z,x:0,z},true,false,true,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z)[0]||null;
 }
 async function planKantoLavenderCoastReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoLavenderCoastReturnScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const prior=await planKantoRoute12NorthReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 12',routeId:'kanto:route-12',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:fujiRoute12Id},prior:null,hasPrior:true,wardenPrior:targets.wardenPrior,snorlaxPrior:targets.snorlaxPrior,kantoRoute12NorthReturn:true},signal,matcher,warpMatcher});
   const [road,town,next]=await Promise.all([fujiRoute12Id,lavenderId,route8Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||!prior)return null;
   const last=prior.rooms.at(-1),entry=last?.phase==='north'&&last.entry&&warpMatcher(last.entry,road?.markers),first=entry&&kantoRoute12NorthBoundaryWalk(road,entry,prior.candidates);
   return {release,from:lavenderId,to:lavenderId,rooms:[{section:lavenderId,walkSupported:false}],partial:true,kantoLavenderCoastReturn:true,...(first?{boundaryX:first.x}:{}),candidates:kantoLavenderWestCandidates(town,next)};
  }catch{return null}
 }
 const route8TeaGate='20_0',route8TeaGuard='interaction:kanto:route-8:saffron-tea-guard',saffronCityId='3_10';
 function kantoRoute8TeaArrivalScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoRoute8TeaArrival===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 8'&&g.kind==='npcs'&&g.expected==='interaction'&&g.id===route8TeaGuard&&g.section===route8TeaGate&&g.key==='object0'&&g.script==='unresolved'&&kantoLavenderCoastReturnScope(region,release,directory,{goal:{region:'Kanto',area:'Lavender Town',routeId:'kanto:lavender-town',kind:'boundary-reference',id:'handoff:kanto:route-8',section:lavenderId},prior:null,hasPrior:true,wardenPrior:targets.wardenPrior,snorlaxPrior:targets.snorlaxPrior,kantoLavenderCoastReturn:true})&&['Route 8 · section 20_0','Route 8 · West entrance'].includes(directory.names[route8TeaGate])&&referenceGroup(directory,route8TeaGate)?.name==='Route 8';
 }
 function kantoRoute8TeaRoadWalk(road,z,door){
  if(!billBorderGrid(road,72,20)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(road,71,z)||door?.key!=='w1'||door.x!==7||door.z!==10||String(door.target)!==route8TeaGate||JSON.stringify(door.arrival)!=='[11,5]'||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(road,1,{key:'route8-tea-east-'+z,x:71,z},door,true,false,false,true);
 }
 function kantoTeaGuardActor(gate,goal,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(goal,route8TeaGate,gate?.markers);
  return actor&&actor.key==='object0'&&actor.type==='object'&&actor.graphics===60&&actor.x===6&&actor.z===2&&actor.referenceNpc===true&&actor.referenceMapOnly===true&&actor.npcId===route8TeaGuard&&coveredOriginalTile(gate,6,2)&&coveredOriginalTriggerTiles(gate,[[6,3],[6,4],[6,5],[6,6]])?actor:null;
 }
 function kantoTeaGuardSafeRoom(gate){return {...gate,markers:[...gate.markers,...[[6,4],[6,5],[6,6]].map(([x,z])=>({type:'object',key:'tea-script-trigger-'+z,x,z}))]};}
 function kantoRoute8TeaGuardWalk(gate,goal,entry,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  if(!kantoTeaGuardActor(gate,goal,matcher)||entry?.key!=='w2'||entry.x!==11||entry.z!==5||String(entry.target)!==route8Id||JSON.stringify(entry.arrival)!=='[7,10]'||!unconditionalGuideDoor(entry))return null;
  // Do not draw through the three original guard script triggers.
  return referenceWalkBetween(kantoTeaGuardSafeRoom(gate),1,entry,{key:'tea-guard-front',x:6,z:3},true,false,true);
 }
 async function planKantoRoute8TeaArrival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute8TeaArrivalScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const prior=await planKantoLavenderCoastReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Lavender Town',routeId:'kanto:lavender-town',kind:'boundary-reference',id:'handoff:kanto:route-8',section:lavenderId},prior:null,hasPrior:true,wardenPrior:targets.wardenPrior,snorlaxPrior:targets.snorlaxPrior,kantoLavenderCoastReturn:true},signal,matcher,warpMatcher});
   const [town,road,gate]=await Promise.all([lavenderId,route8Id,route8TeaGate].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||!prior)return null;
   const last=kantoLavenderCoastReturnWalk(town,prior.boundaryX,prior.candidates),pair=coastalGatePair(road,gate,directory,route8Id,route8TeaGate,['w1',7,10],['w2',11,5],warpMatcher),rooms=[{section:route8Id,phase:'road',...(pair?{exit:portalIdentity(pair[0]),next:route8TeaGate}:{}),walkSupported:false}];
   if(pair)rooms.push({section:route8TeaGate,phase:'gate',entry:portalIdentity(pair[1]),incomingSection:route8Id,incomingPortal:portalIdentity(pair[0]),walkSupported:false});
   return {release,from:route8Id,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoRoute8TeaArrival:true,...(last?{boundaryZ:last.z}:{})};
  }catch{return null}
 }
 function kantoRoute8TeaDepartureScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&typeof release==='string'&&/^[a-f0-9]{64}$/.test(release)&&directory?.unit===1&&targets?.kantoRoute8TeaDeparture===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 8'&&g.routeId==='kanto:route-8'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:saffron-city'&&g.section===route8TeaGate&&p?.region==='Kanto'&&p.area==='Route 8'&&p.kind==='npcs'&&p.id===route8TeaGuard&&p.section===route8TeaGate&&p.key==='object0'&&p.expected==='interaction'&&p.script==='unresolved'&&['Route 8 · section 20_0','Route 8 · West entrance'].includes(directory.names[route8TeaGate])&&referenceGroup(directory,route8TeaGate)?.name==='Route 8'&&['Saffron City','Saffron City · section 3_10','Saffron City · Detailed city map'].includes(directory.names[saffronCityId])&&referenceGroup(directory,saffronCityId)?.name==='Saffron City';
 }
 function kantoTeaGateWestWalk(gate,prior,door,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  if(!kantoTeaGuardActor(gate,prior,matcher)||door?.key!=='w1'||door.x!==1||door.z!==5||String(door.target)!==saffronCityId||JSON.stringify(door.arrival)!=='[58,27]'||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(kantoTeaGuardSafeRoom(gate),1,{key:'tea-delivered-front',x:6,z:3},door,true,false,false,true);
 }
 async function planKantoRoute8TeaDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute8TeaDepartureScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const [gate,city]=await Promise.all([route8TeaGate,saffronCityId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||!kantoTeaGuardActor(gate,targets.prior,matcher))return null;
   const pair=coastalGatePair(city,gate,directory,saffronCityId,route8TeaGate,['w10',58,27],['w1',1,5],warpMatcher);
   const rooms=[{section:route8TeaGate,phase:'gate',...(pair?{exit:portalIdentity(pair[1]),next:saffronCityId}:{}),sourceObjective:true,walkSupported:false}];
   if(pair)rooms.push({section:saffronCityId,phase:'city',entry:portalIdentity(pair[0]),incomingSection:route8TeaGate,incomingPortal:portalIdentity(pair[1]),walkSupported:false});
   return {release,from:route8TeaGate,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoRoute8TeaDeparture:true};
  }catch{return null}
 }
 const silphLobbyId='1_47';
 function kantoSaffronSilphArrivalScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoSaffronSilphArrival===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Saffron City'&&g.routeId==='kanto:saffron-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:silph-co'&&g.section===saffronCityId&&kantoRoute8TeaDepartureScope(region,release,directory,{goal:{region:'Kanto',area:'Route 8',routeId:'kanto:route-8',kind:'boundary-reference',id:'handoff:kanto:saffron-city',section:route8TeaGate},prior:targets.teaPrior,hasPrior:true,kantoRoute8TeaDeparture:true})&&directory.names[silphLobbyId]==='Silph Co. · 1F'&&referenceGroup(directory,silphLobbyId)?.name==='Silph Co.';
 }
 function kantoSaffronSilphStreetWalk(city,entry,door){
  if(entry?.key!=='w10'||entry.x!==58||entry.z!==27||String(entry.target)!==route8TeaGate||JSON.stringify(entry.arrival)!=='[1,5]'||!unconditionalGuideDoor(entry)||door?.key!=='w0'||door.x!==33||door.z!==30||String(door.target)!==silphLobbyId||JSON.stringify(door.arrival)!=='[8,20]'||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(city,1,entry,door,true,false);
 }
 async function planKantoSaffronSilphArrival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSaffronSilphArrivalScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const [gate,city,lobby]=await Promise.all([route8TeaGate,saffronCityId,silphLobbyId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||!kantoTeaGuardActor(gate,targets.teaPrior,matcher))return null;
   const east=coastalGatePair(city,gate,directory,saffronCityId,route8TeaGate,['w10',58,27],['w1',1,5],warpMatcher),silph=coastalGatePair(city,lobby,directory,saffronCityId,silphLobbyId,['w0',33,30],['w1',8,20],warpMatcher);
   if(!east)return null;
   const rooms=[{section:saffronCityId,phase:'city',entry:portalIdentity(east[0]),...(silph?{exit:portalIdentity(silph[0]),next:silphLobbyId}:{}),walkSupported:false}];
   if(silph)rooms.push({section:silphLobbyId,phase:'lobby',entry:portalIdentity(silph[1]),incomingSection:saffronCityId,incomingPortal:portalIdentity(silph[0]),walkSupported:false});
   return {release,from:saffronCityId,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoSaffronSilphArrival:true};
  }catch{return null}
 }
 const silphLiftId='1_58',silph5FId='1_51',silph9FId='1_55';
 function kantoSilphLobbyLiftScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoSilphLobbyLift===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Silph Co.'&&g.routeId==='kanto:silph-co'&&g.kind==='exits'&&g.id==='silph-card-panel-out'&&g.silphPassage===true&&g.section===silph5FId&&g.target===silph9FId&&g.goal?.key==='w3'&&g.goal.x===10&&g.goal.z===20&&String(g.goal.target)===silph9FId&&JSON.stringify(g.goal.arrival)==='[22,18]'&&g.reciprocal?.key==='w1'&&g.reciprocal.x===22&&g.reciprocal.z===18&&String(g.reciprocal.target)===silph5FId&&JSON.stringify(g.reciprocal.arrival)==='[10,20]'&&kantoSaffronSilphArrivalScope(region,release,directory,{goal:{region:'Kanto',area:'Saffron City',routeId:'kanto:saffron-city',kind:'boundary-reference',id:'handoff:kanto:silph-co',section:saffronCityId},prior:null,hasPrior:false,teaPrior:targets.teaPrior,kantoSaffronSilphArrival:true})&&['Silph Co. · Elevator','Silph Co. · section 1_58'].includes(directory.names[silphLiftId])&&referenceGroup(directory,silphLiftId)?.name==='Silph Co.'&&directory.names[silph5FId]==='Silph Co. · 5F'&&referenceGroup(directory,silph5FId)?.name==='Silph Co.'&&directory.names[silph9FId]==='Silph Co. · 9F'&&referenceGroup(directory,silph9FId)?.name==='Silph Co.';
 }
 function kantoSilphLiftDoor(section,directory,floor){
  const key=floor===silphLobbyId?'w4':floor===silph5FId?'w6':floor==='1_49'?'w9':floor===silph11FId?'w2':null;
  if(!key||section?.complete_terrain!==true||!Array.isArray(section.markers)||referenceGroup(directory,floor)?.name!=='Silph Co.'||referenceGroup(directory,silphLiftId)?.name!=='Silph Co.')return null;
  const hits=section.markers.filter(m=>m.key===key),m=hits[0];
  return hits.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===(floor===silph11FId?13:22)&&m.z===3&&String(m.target)===silphLiftId&&JSON.stringify(m.arrival)==='[2,5]'&&oneTileDoor(m)&&warpHitBox(m,section,directory.names,1)?m:null;
 }
 function kantoSilphLiftControl(section,directory,journey,entry){
  const m=entry?.marker,returning=journey?.kantoSilphReturnLift===true,departing=journey?.kantoSilphExit===true;
  if((!returning&&!departing&&!journey?.kantoSilphLobbyLift)||!journey.liftDoor||entry?.from!==(departing?silph11FId:returning?silph5FId:silphLobbyId)||m?.key!==(departing?'w2':returning?'w6':'w4')||m.type!=='warp'||m.status!=='linked'||m.x!==(departing?13:22)||m.z!==3||String(m.target)!==silphLiftId||JSON.stringify(m.arrival)!=='[2,5]'||!oneTileDoor(m)||referenceGroup(directory,silphLiftId)?.name!=='Silph Co.'||section?.complete_terrain!==true||!Array.isArray(section.markers))return null;
  const signs=section.markers.filter(m=>m.key==='background0'),sign=signs[0],warps=section.markers.filter(m=>m.key==='w0'),warp=warps[0];
  return signs.length===1&&sign.type==='background'&&sign.x===0&&sign.z===2&&coveredOriginalTile(section,0,2)&&warps.length===1&&warp.type==='warp'&&warp.status!=='linked'&&warp.x===2&&warp.z===5&&oneTileDoor(warp)&&coveredOriginalTile(section,2,5)?sign:null;
 }
 function kantoSilphLobbyWalk(lobby,entry,lift){
  if(entry?.key!=='w1'||entry.x!==8||entry.z!==20||String(entry.target)!==saffronCityId||JSON.stringify(entry.arrival)!=='[33,30]'||!unconditionalGuideDoor(entry)||lift?.key!=='w4'||lift.x!==22||lift.z!==3||String(lift.target)!==silphLiftId||JSON.stringify(lift.arrival)!=='[2,5]')return null;
  return referenceWalkBetween(lobby,1,entry,lift,true,false);
 }
 function kantoSilph5FPanelWalk(section,landing,panel){
  if(landing?.key!=='w6'||landing.x!==22||landing.z!==3||String(landing.target)!==silphLiftId||JSON.stringify(landing.arrival)!=='[2,5]'||panel?.key!=='w3'||panel.x!==10||panel.z!==20||String(panel.target)!==silph9FId||JSON.stringify(panel.arrival)!=='[22,18]'||!unconditionalGuideDoor(panel))return null;
  return referenceWalkBetween(section,1,landing,panel,true,false);
 }
 async function planKantoSilphLobbyLift({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSilphLobbyLiftScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const prior=await planKantoSaffronSilphArrival({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Saffron City',routeId:'kanto:saffron-city',kind:'boundary-reference',id:'handoff:kanto:silph-co',section:saffronCityId},prior:null,hasPrior:false,teaPrior:targets.teaPrior,kantoSaffronSilphArrival:true},signal,matcher,warpMatcher});
   const [lobby,five,nine]=await Promise.all([silphLobbyId,silph5FId,silph9FId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||prior?.rooms.at(-1)?.section!==silphLobbyId)return null;
   const entry=prior.rooms.at(-1).entry,lift=kantoSilphLiftDoor(lobby,directory,silphLobbyId),landing=kantoSilphLiftDoor(five,directory,silph5FId),pair=coastalGatePair(five,nine,directory,silph5FId,silph9FId,['w3',10,20],['w1',22,18],warpMatcher);
   return {release,from:silphLobbyId,to:silphLobbyId,rooms:[{section:silphLobbyId,entry,walkSupported:false}],partial:true,kantoSilphLobbyLift:true,liftDoor:lift?{key:lift.key,x:lift.x,z:lift.z,target:lift.target,arrival:[...lift.arrival]}:null,landing:!!landing,panel:pair?portalIdentity(pair[0]):null,panelBack:pair?portalIdentity(pair[1]):null};
  }catch{return null}
 }
 function kantoSilphReturnLiftScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSilphReturnLift===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Silph Co.'&&g.kind==='exits'&&g.routeId==='kanto:silph-co'&&g.id==='silph-card-return-panel'&&g.silphPassage===true&&g.section===silph9FId&&g.target===silph5FId&&g.goal?.key==='w1'&&g.goal.x===22&&g.goal.z===18&&g.reciprocal?.key==='w3'&&g.reciprocal.x===10&&g.reciprocal.z===20&&p?.region==='Kanto'&&p.area==='Silph Co.'&&p.kind==='exits'&&p.routeId==='kanto:silph-co'&&p.id==='silph-card-exit-panel'&&p.silphPassage===true&&p.section===silph5FId&&p.target===silph9FId&&p.goal?.key==='w3'&&p.goal.x===10&&p.goal.z===20&&p.reciprocal?.key==='w1'&&p.reciprocal.x===22&&p.reciprocal.z===18&&[silph5FId,silph9FId,silphLiftId,'1_49'].every(id=>referenceGroup(directory,id)?.name==='Silph Co.')&&directory.names[silph5FId]==='Silph Co. · 5F'&&directory.names[silph9FId]==='Silph Co. · 9F'&&directory.names['1_49']==='Silph Co. · 3F'&&['Silph Co. · Elevator','Silph Co. · section 1_58'].includes(directory.names[silphLiftId]);
 }
 function kantoSilphReturnLiftWalk(five,entry,lift){
  if(entry?.key!=='w3'||entry.x!==10||entry.z!==20||String(entry.target)!==silph9FId||JSON.stringify(entry.arrival)!=='[22,18]'||!unconditionalGuideDoor(entry)||lift?.key!=='w6'||lift.x!==22||lift.z!==3||String(lift.target)!==silphLiftId||JSON.stringify(lift.arrival)!=='[2,5]')return null;
  return referenceWalkBetween(five,1,entry,lift,true,false);
 }
 async function planKantoSilphReturnLift({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSilphReturnLiftScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const [five,nine,three]=await Promise.all([silph5FId,silph9FId,'1_49'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const pair=coastalGatePair(five,nine,directory,silph5FId,silph9FId,['w3',10,20],['w1',22,18],warpMatcher);
   if(!pair)return null;
   const lift=kantoSilphLiftDoor(five,directory,silph5FId),landing=kantoSilphLiftDoor(three,directory,'1_49');
   return {release,from:silph9FId,to:silph5FId,rooms:[{section:silph9FId,entry:portalIdentity(pair[1]),walkSupported:false},{section:silph5FId,entry:portalIdentity(pair[0]),walkSupported:false}],returnFrom:portalIdentity(pair[1]),partial:true,kantoSilphReturnLift:true,liftDoor:lift?{key:lift.key,x:lift.x,z:lift.z,target:lift.target,arrival:[...lift.arrival]}:null,landing:!!landing};
  }catch{return null}
 }
 const silph3FId='1_49',silph7FId='1_53';
 function kantoSilphRivalApproachScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior,guard=targets?.guard;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSilphRivalApproach===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Silph Co.'&&g.kind==='exits'&&g.routeId==='kanto:silph-co'&&g.id==='silph-rival-panel'&&g.silphPassage===true&&g.section===silph3FId&&g.target===silph7FId&&g.goal?.key==='w2'&&g.goal.x===13&&g.goal.z===14&&g.reciprocal?.key==='w4'&&g.reciprocal.x===5&&g.reciprocal.z===4&&p?.region==='Kanto'&&p.area==='Silph Co.'&&p.kind==='exits'&&p.routeId==='kanto:silph-co'&&p.id==='silph-card-return-panel'&&p.silphPassage===true&&p.section===silph9FId&&p.target===silph5FId&&p.goal?.key==='w1'&&p.goal.x===22&&p.goal.z===18&&p.reciprocal?.key==='w3'&&p.reciprocal.x===10&&p.reciprocal.z===20&&guard?.region==='Kanto'&&guard.area==='Silph Co.'&&guard.kind==='trainers'&&guard.id==='npc:kanto:silph-co:3f-team-rocket-grunt-a'&&guard.section===silph3FId&&guard.key==='object0'&&[silph5FId,silph9FId,silphLiftId,silph3FId,silph7FId].every(id=>referenceGroup(directory,id)?.name==='Silph Co.')&&directory.names[silph3FId]==='Silph Co. · 3F'&&directory.names[silph7FId]==='Silph Co. · 7F'&&directory.names[silph5FId]==='Silph Co. · 5F'&&directory.names[silph9FId]==='Silph Co. · 9F';
 }
 function kantoSilph3FGuardApproach(section,goal,landing,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const guard=matcher?.(goal,silph3FId,section?.markers),tiles=[[22,9],[23,9],[24,9]];
  if(!guard||guard.key!=='object0'||guard.type!=='object'||guard.graphics!==49||guard.x!==25||guard.z!==9||guard.referenceTrainer!==true||guard.trainerId!=='npc:kanto:silph-co:3f-team-rocket-grunt-a'||!coveredOriginalTile(section,25,9)||!coveredOriginalTriggerTiles(section,tiles)||landing?.key!=='w9'||landing.x!==22||landing.z!==3||String(landing.target)!==silphLiftId||JSON.stringify(landing.arrival)!=='[2,5]')return null;
  const walks=tiles.map(([x,z])=>({x,z,points:referenceWalkBetween(section,1,landing,{key:'silph-guard-sight-'+x,x,z},true,false,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x);
  return {guard,tiles,walk:walks[0]||null};
 }
 function kantoSilph3FDoorApproach(section,approach){
  const specs=[['background2',21,12],['background3',21,13],['background6',20,12],['background7',20,13]];
  if(!approach||!Array.isArray(section?.markers)||!specs.every(([key,x,z])=>{const hits=section.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&m.type==='background'&&m.x===x&&m.z===z&&coveredOriginalTile(section,x,z)})||!coveredOriginalTriggerTiles(section,[[22,12],[22,13],[19,12],[19,13]]))return null;
  const start=approach.walk;
  const walks=start?[12,13].map(z=>({z,points:referenceWalkBetween(section,1,{key:'silph-guard-reviewed-'+start.x,x:start.x,z:start.z},{key:'silph-door-east-'+z,x:22,z},true,false,true,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z):[];
  return {specs,walk:walks[0]||null};
 }
 function kantoSilph3FPanelApproach(section,door,panel){
  if(!door?.walk||panel?.key!=='w2'||panel.x!==13||panel.z!==14||String(panel.target)!==silph7FId||JSON.stringify(panel.arrival)!=='[5,4]'||!unconditionalGuideDoor(panel))return null;
  // The original door itself is never crossed by a drawn segment. The
  // player explicitly previews the separate interior side only after unlocking.
  return referenceWalkBetween(section,1,{key:'silph-room-interior-'+door.walk.z,x:19,z:door.walk.z},panel,true,false,false,true);
 }
 async function planKantoSilphRivalApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSilphRivalApproachScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const [five,nine,three,seven]=await Promise.all([silph5FId,silph9FId,silph3FId,silph7FId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||!coastalGatePair(five,nine,directory,silph5FId,silph9FId,['w3',10,20],['w1',22,18],warpMatcher)||!kantoSilphLiftDoor(five,directory,silph5FId))return null;
   const landing=kantoSilphLiftDoor(three,directory,silph3FId),pair=coastalGatePair(three,seven,directory,silph3FId,silph7FId,['w2',13,14],['w4',5,4],warpMatcher);
   if(!landing)return null;
   return {release,from:silph3FId,to:silph3FId,rooms:[{section:silph3FId,walkSupported:false}],partial:true,kantoSilphRivalApproach:true,panel:pair?portalIdentity(pair[0]):null,panelBack:pair?portalIdentity(pair[1]):null};
  }catch{return null}
 }
 const silphGaryTrainer='npc:kanto:silph-co:7f-rival-gary',silphGaryTiles=[[2,4],[2,5]];
 function kantoSilphGaryApproachScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSilphGaryApproach===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Silph Co.'&&g.kind==='trainers'&&g.id===silphGaryTrainer&&g.section===silph7FId&&g.key==='object0'&&g.script==='unresolved'&&g.expected==='interaction'&&p?.region==='Kanto'&&p.area===g.area&&p.routeId==='kanto:silph-co'&&p.kind==='exits'&&p.id==='silph-rival-panel'&&p.silphPassage===true&&p.section===silph3FId&&p.target===silph7FId&&p.goal?.key==='w2'&&p.goal.x===13&&p.goal.z===14&&String(p.goal.target)===silph7FId&&JSON.stringify(p.goal.arrival)==='[5,4]'&&p.reciprocal?.key==='w4'&&p.reciprocal.x===5&&p.reciprocal.z===4&&String(p.reciprocal.target)===silph3FId&&JSON.stringify(p.reciprocal.arrival)==='[13,14]'&&directory.names[silph3FId]==='Silph Co. · 3F'&&directory.names[silph7FId]==='Silph Co. · 7F'&&[silph3FId,silph7FId].every(id=>referenceGroup(directory,id)?.name==='Silph Co.');
 }
 function kantoSilphGaryActor(section,goal,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(goal,silph7FId,section?.markers);
  return actor&&actor.key==='object0'&&actor.type==='object'&&actor.graphics===72&&actor.x===2&&actor.z===6&&actor.referenceTrainer===true&&actor.trainerId===silphGaryTrainer&&coveredOriginalTile(section,2,6)&&coveredOriginalTriggerTiles(section,silphGaryTiles)?actor:null;
 }
 function kantoSilphGaryEncounter(section,goal,entry,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=kantoSilphGaryActor(section,goal,matcher);
  if(!actor||entry?.key!=='w4'||entry.x!==5||entry.z!==4||String(entry.target)!==silph3FId||JSON.stringify(entry.arrival)!=='[13,14]'||!unconditionalGuideDoor(entry))return null;
  const walks=silphGaryTiles.map(([x,z])=>({x,z,points:referenceWalkBetween(section,1,entry,{key:'silph-gary-trigger-'+z,x,z},true,false,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z);
  return {actor,tiles:silphGaryTiles,walk:walks[0]||null};
 }
 async function planKantoSilphGaryApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSilphGaryApproachScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [three,seven]=await Promise.all([silph3FId,silph7FId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   const pair=coastalGatePair(three,seven,directory,silph3FId,silph7FId,['w2',13,14],['w4',5,4],warpMatcher);if(signal?.aborted||!pair||!kantoSilphGaryActor(seven,targets.goal,matcher))return null;
   return {release,from:silph7FId,to:silph7FId,rooms:[{section:silph7FId,entry:portalIdentity(pair[1]),walkSupported:false}],partial:true,kantoSilphGaryApproach:true};
  }catch{return null}
 }
 const silph11FId='1_57';
 function kantoSilphBoardroomDepartureScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSilphBoardroomDeparture===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Silph Co.'&&g.kind==='exits'&&g.routeId==='kanto:silph-co'&&g.id==='silph-boardroom-panel'&&g.silphPassage===true&&g.section===silph7FId&&g.target===silph11FId&&g.goal?.key==='w1'&&g.goal.x===5&&g.goal.z===8&&String(g.goal.target)===silph11FId&&JSON.stringify(g.goal.arrival)==='[2,5]'&&g.reciprocal?.key==='w1'&&g.reciprocal.x===2&&g.reciprocal.z===5&&String(g.reciprocal.target)===silph7FId&&JSON.stringify(g.reciprocal.arrival)==='[5,8]'&&p?.region==='Kanto'&&p.area===g.area&&p.kind==='trainers'&&p.id===silphGaryTrainer&&p.section===silph7FId&&p.key==='object0'&&p.script==='unresolved'&&p.expected==='interaction'&&directory.names[silph7FId]==='Silph Co. · 7F'&&directory.names[silph11FId]==='Silph Co. · 11F'&&[silph7FId,silph11FId].every(id=>referenceGroup(directory,id)?.name==='Silph Co.');
 }
 function kantoSilphBoardroomWalk(section,prior,panel,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=kantoSilphGaryActor(section,prior,matcher);
  if(!actor||panel?.key!=='w1'||panel.x!==5||panel.z!==8||String(panel.target)!==silph11FId||JSON.stringify(panel.arrival)!=='[2,5]'||!unconditionalGuideDoor(panel))return null;
  // Original script removes the rival after victory. This conditional local
  // reference excludes only that exact actor, never changes native terrain.
  const cleared={...section,markers:section.markers.filter(m=>m!==actor)};
  const walks=silphGaryTiles.map(([x,z])=>({x,z,points:referenceWalkBetween(cleared,1,{key:'silph-gary-after-'+z,x,z},panel,true,false,false,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z);
  return {actor,tiles:silphGaryTiles,walk:walks[0]||null};
 }
 async function planKantoSilphBoardroomDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSilphBoardroomDepartureScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [seven,eleven]=await Promise.all([silph7FId,silph11FId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   const pair=coastalGatePair(seven,eleven,directory,silph7FId,silph11FId,['w1',5,8],['w1',2,5],warpMatcher);
   if(signal?.aborted||!kantoSilphGaryActor(seven,targets.prior,matcher))return null;
   return {release,from:silph7FId,to:silph7FId,rooms:[{section:silph7FId,walkSupported:false}],partial:true,kantoSilphBoardroomDeparture:true,panel:pair?portalIdentity(pair[0]):null,panelBack:pair?portalIdentity(pair[1]):null};
  }catch{return null}
 }
 const silphGiovanniTrainer='npc:kanto:silph-co:11f-boss-giovanni',silphGiovanniTiles=[[5,15],[6,15]],silph11FGuardTrainer='npc:kanto:silph-co:11f-team-rocket-grunt-b';
 function kantoSilphGiovanniScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior,guard=targets?.guard;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSilphGiovanniApproach===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Silph Co.'&&g.kind==='trainers'&&g.id===silphGiovanniTrainer&&g.section===silph11FId&&g.key==='object2'&&g.script==='unresolved'&&g.expected==='interaction'&&p?.region==='Kanto'&&p.area===g.area&&p.routeId==='kanto:silph-co'&&p.kind==='exits'&&p.id==='silph-boardroom-panel'&&p.silphPassage===true&&p.section===silph7FId&&p.target===silph11FId&&p.goal?.key==='w1'&&p.goal.x===5&&p.goal.z===8&&String(p.goal.target)===silph11FId&&JSON.stringify(p.goal.arrival)==='[2,5]'&&p.reciprocal?.key==='w1'&&p.reciprocal.x===2&&p.reciprocal.z===5&&String(p.reciprocal.target)===silph7FId&&JSON.stringify(p.reciprocal.arrival)==='[5,8]'&&guard?.region==='Kanto'&&guard.area===g.area&&guard.kind==='trainers'&&guard.id===silph11FGuardTrainer&&guard.section===silph11FId&&guard.key==='object5'&&directory.names[silph7FId]==='Silph Co. · 7F'&&directory.names[silph11FId]==='Silph Co. · 11F'&&[silph7FId,silph11FId].every(id=>referenceGroup(directory,id)?.name==='Silph Co.');
 }
 function kantoSilphGiovanniActor(section,goal,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(goal,silph11FId,section?.markers);
  return actor&&actor.key==='object2'&&actor.type==='object'&&actor.graphics===87&&actor.x===6&&actor.z===11&&actor.referenceTrainer===true&&actor.trainerId===silphGiovanniTrainer&&coveredOriginalTile(section,6,11)&&coveredOriginalTriggerTiles(section,silphGiovanniTiles)?actor:null;
 }
 function kantoSilph11FGuardApproach(section,goal,entry,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(goal,silph11FId,section?.markers),tiles=[[2,14],[2,15],[2,16],[2,17],[2,18]];
  if(!actor||actor.key!=='object5'||actor.type!=='object'||actor.graphics!==49||actor.x!==2||actor.z!==19||actor.referenceTrainer!==true||actor.trainerId!==silph11FGuardTrainer||!coveredOriginalTile(section,2,19)||!coveredOriginalTriggerTiles(section,tiles)||entry?.key!=='w1'||entry.x!==2||entry.z!==5||String(entry.target)!==silph7FId||JSON.stringify(entry.arrival)!=='[5,8]'||!unconditionalGuideDoor(entry))return null;
  const walks=tiles.map(([x,z])=>({x,z,points:referenceWalkBetween(section,1,entry,{key:'silph-11f-guard-sight-'+z,x,z},true,false,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.z-b.z);
  return {actor,tiles,walk:walks[0]||null};
 }
 function kantoSilph11FDoorApproach(section,approach){
  const specs=[['background0',5,16],['background1',5,17],['background2',6,16],['background3',6,17]];
  if(!approach||!Array.isArray(section?.markers)||!specs.every(([key,x,z])=>{const hits=section.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&m.type==='background'&&m.x===x&&m.z===z&&coveredOriginalTile(section,x,z)})||!coveredOriginalTriggerTiles(section,[[5,18],[6,18],...silphGiovanniTiles]))return null;
  const start=approach.walk,walks=start?[5,6].map(x=>({x,points:referenceWalkBetween(section,1,{key:'silph-11f-guard-reviewed-'+start.z,x:start.x,z:start.z},{key:'silph-11f-door-south-'+x,x,z:18},true,false,true,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x):[];
  return {specs,walk:walks[0]||null};
 }
 async function planKantoSilphGiovanniApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSilphGiovanniScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [seven,eleven]=await Promise.all([silph7FId,silph11FId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));const pair=coastalGatePair(seven,eleven,directory,silph7FId,silph11FId,['w1',5,8],['w1',2,5],warpMatcher);if(signal?.aborted||!pair||!kantoSilphGiovanniActor(eleven,targets.goal,matcher))return null;
   return {release,from:silph11FId,to:silph11FId,rooms:[{section:silph11FId,entry:portalIdentity(pair[1]),walkSupported:false}],partial:true,kantoSilphGiovanniApproach:true};
  }catch{return null}
 }
 function kantoSilphPresidentScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSilphPresidentApproach===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Silph Co.'&&g.kind==='items'&&g.id==='11f-master-ball'&&g.section===silph11FId&&g.key==='object0'&&g.script==='unresolved'&&g.expected==='interaction'&&p?.region==='Kanto'&&p.area===g.area&&p.kind==='trainers'&&p.id===silphGiovanniTrainer&&p.section===silph11FId&&p.key==='object2'&&p.script==='unresolved'&&p.expected==='interaction'&&directory.names[silph11FId]==='Silph Co. · 11F'&&referenceGroup(directory,silph11FId)?.name==='Silph Co.';
 }
 function kantoSilphPresidentActor(section,goal,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actor=matcher?.(goal,silph11FId,section?.markers);return actor&&actor.key==='object0'&&actor.type==='object'&&actor.graphics===33&&actor.x===9&&actor.z===9&&actor.referenceGift===true&&Array.isArray(actor.giftIds)&&actor.giftIds.includes('11f-master-ball')&&coveredOriginalTile(section,9,9)&&coveredOriginalTriggerTiles(section,[[9,10]])?actor:null;
 }
 function kantoSilph11FClearedActors(section,prior,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const boss=kantoSilphGiovanniActor(section,prior,matcher);if(!boss)return null;
  const actors=[boss];
  // The original defeat script removes exactly these two guards as well.
  // Exclude only exact source-linked original records, not arbitrary actors.
  for(const [key,x,z,id] of [['object3',16,12,'npc:kanto:silph-co:11f-team-rocket-grunt-a'],['object5',2,19,silph11FGuardTrainer]]){const hits=section.markers.filter(m=>m.key===key),m=hits[0];if(hits.length===1&&m.type==='object'&&m.x===x&&m.z===z&&m.graphics===49&&m.referenceTrainer===true&&m.trainerId===id)actors.push(m);}
  return actors;
 }
 function kantoSilphPresidentWalk(section,goal,prior,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const president=kantoSilphPresidentActor(section,goal,matcher),clearedActors=kantoSilph11FClearedActors(section,prior,matcher);if(!president||!clearedActors)return null;
  const cleared={...section,markers:section.markers.filter(m=>!clearedActors.includes(m))};
  const walks=silphGiovanniTiles.map(([x,z])=>({x,z,points:referenceWalkBetween(cleared,1,{key:'silph-giovanni-after-'+x,x,z},{key:'silph-president-front',x:9,z:10},true,false,true,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x);
  return {president,clearedActors,tiles:silphGiovanniTiles,walk:walks[0]||null};
 }
 const saffronGymId='14_3',saffronSabrina='npc:kanto:saffron-city:gym-leader-sabrina';
 function kantoSaffronGymScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSaffronGymArrival===true&&!targets.prior&&!targets.hasPrior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Saffron City'&&g.kind==='trainers'&&g.id===saffronSabrina&&g.section===saffronGymId&&g.key==='object6'&&g.script==='unresolved'&&g.expected==='interaction'&&directory.names[saffronCityId]==='Saffron City'&&directory.names[saffronGymId]==='Saffron City · Gym'&&directory.names[silphLobbyId]==='Silph Co. · 1F'&&[saffronCityId,saffronGymId].every(id=>referenceGroup(directory,id)?.name==='Saffron City')&&referenceGroup(directory,silphLobbyId)?.name==='Silph Co.';
 }
 function kantoSaffronGymDoor(town,gym,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){
  if(town?.complete_terrain!==true||gym?.complete_terrain!==true||!Array.isArray(town.markers)||!Array.isArray(gym.markers))return null;
  const pair=coastalGatePair(town,gym,directory,saffronCityId,saffronGymId,['w3',46,12],['w1',14,23],matcher);if(!pair)return null;
  const exits=gym.markers.filter(m=>m.type==='warp'&&String(m.target)===saffronCityId),spec={w0:13,w1:14,w2:15};
  return exits.length===3&&new Set(exits.map(m=>m.key)).size===3&&exits.every(m=>own(spec,m.key)&&m.x===spec[m.key]&&m.z===23&&m.status==='linked'&&oneTileDoor(m)&&m.arrival?.[0]===46&&m.arrival?.[1]===12&&warpHitBox(m,gym,directory.names,1))?pair:null;
 }
 function kantoSaffronGymFirstPad(gym,entry,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){
  if(entry?.key!=='w1'||entry.x!==14||entry.z!==23||String(entry.target)!==saffronCityId||JSON.stringify(entry.arrival)!=='[46,12]')return null;
  const pads=coastalGatePair(gym,gym,directory,saffronGymId,saffronGymId,['w3',18,20],['w32',28,23],matcher);if(!pads)return null;
  return {pad:pads[0],arrival:pads[1],walk:referenceWalkBetween(gym,1,entry,pads[0],true,false)};
 }
 // Exact original self-warp metadata. Runtime must independently confirm
 // each reciprocal pair and each walk through the original local grid.
 const saffronPadSpecs=Object.freeze([
  [['w3',18,20],['w32',28,23]],[['w4',0,4],['w22',20,7]],[['w5',0,7],['w20',18,15]],[['w6',0,12],['w30',28,15]],[['w7',0,15],['w11',8,7]],
  [['w8',0,20],['w28',28,7]],[['w9',0,23],['w19',16,7]],[['w10',8,4],['w18',16,4]],[['w12',8,12],['w17',12,7]],[['w13',8,15],['w15',8,23]],
  [['w14',8,20],['w26',20,23]],[['w16',12,4],['w24',20,15]],[['w21',20,4],['w23',20,12]],[['w25',20,20],['w27',28,4]],[['w29',28,12],['w31',28,20]]
 ]);
 function kantoSaffronGymPuzzle(gym,entry,directory,goal,objectiveMatcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker){
  const first=kantoSaffronGymFirstPad(gym,entry,directory,warpMatcher),leader=objectiveMatcher?.(goal,saffronGymId,gym?.markers);
  if(!first||!first.walk?.length||!leader||leader.key!=='object6'||leader.type!=='object'||leader.graphics!==85||leader.x!==14||leader.z!==11||leader.referenceTrainer!==true||leader.trainerId!==saffronSabrina||!coveredOriginalTriggerTiles(gym,[[14,12]]))return null;
  const pairs=saffronPadSpecs.map(([a,b])=>coastalGatePair(gym,gym,directory,saffronGymId,saffronGymId,a,b,warpMatcher));
  // A missing or conflicting pair never becomes an inferred portal.
  if(pairs.some(p=>!p))return null;
  const edges=pairs.flatMap(([a,b])=>[[a,b],[b,a]]),seen=new Set([entry.key,first.arrival.key]),queue=[{entry:first.arrival,legs:[{from:entry,exit:first.pad,arrival:first.arrival,points:first.walk}]}];
  for(let i=0;i<queue.length&&i<31;i++){
   const state=queue[i],front={key:'saffron-sabrina-front',x:14,z:12};
   const end=referenceWalkBetween(gym,1,state.entry,front,true,false,true);
   if(end?.length)return [...state.legs,{from:state.entry,leader,front,points:end}];
   for(const [exit,arrival] of edges){
    if(exit.key===state.entry.key||seen.has(arrival.key))continue;
    const walk=referenceWalkBetween(gym,1,state.entry,exit,true,false);
    if(!walk?.length)continue;
    seen.add(arrival.key);queue.push({entry:arrival,legs:[...state.legs,{from:state.entry,exit,arrival,points:walk}]});
   }
  }
  return null;
 }
 async function planKantoSaffronGymArrival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSaffronGymScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [lobby,city,gym]=await Promise.all([silphLobbyId,saffronCityId,saffronGymId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;
   const entry=coastalGatePair(city,lobby,directory,saffronCityId,silphLobbyId,['w0',33,30],['w1',8,20],warpMatcher),pair=kantoSaffronGymDoor(city,gym,directory,warpMatcher),leader=matcher(targets.goal,saffronGymId,gym?.markers);
   if(!entry)return null;
   const verified=pair&&leader?.key==='object6'&&leader.type==='object'&&leader.graphics===85&&leader.x===14&&leader.z===11&&leader.referenceTrainer===true&&leader.trainerId===saffronSabrina;
   const rooms=[{section:saffronCityId,phase:'city',entry:portalIdentity(entry[0]),...(verified?{exit:portalIdentity(pair[0]),next:saffronGymId}:{}),walkSupported:false}];
   if(verified)rooms.push({section:saffronGymId,phase:'gym',entry:portalIdentity(pair[1]),incomingSection:saffronCityId,incomingPortal:portalIdentity(pair[0]),walkSupported:false});
   return {release,from:saffronCityId,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoSaffronGymArrival:true};
  }catch{return null}
 }
 const route19Id='3_37',route20Id='3_38';
 // The grid encodes original collision/elevation, not independent Surf
 // behavior. Candidate water components additionally require exact public
 // original water-swimmer anchors. Never join the two surface legs.
 function nativeSurfaceGrid(section,w,h){const grid=billBorderGrid(section,w,h);if(!grid)return null;const clear=new Uint8Array(w*h);for(let i=0;i<grid.length;i++)if(grid[i]&&billBorderClear(section,i%w,Math.floor(i/w)))clear[i]=grid[i];return {w,h,grid,clear};}
 function surfaceNeighbors(mesh,i){const {w,h}=mesh;return [i%w?i-1:-1,i%w<w-1?i+1:-1,i>=w?i-w:-1,i+w<w*h?i+w:-1].filter(j=>j>=0);}
 function surfaceFlood(mesh,value,starts,allowed){
  const parent=new Int32Array(mesh.clear.length).fill(-1),dist=new Int32Array(mesh.clear.length).fill(-1),q=[];
  for(const i of starts)if(Number.isInteger(i)&&i>=0&&i<parent.length&&mesh.clear[i]===value&&(!allowed||allowed[i]>=0)&&dist[i]<0){parent[i]=i;dist[i]=0;q.push(i);}
  for(let k=0;k<q.length;k++){const i=q[k];for(const j of surfaceNeighbors(mesh,i))if(dist[j]<0&&mesh.clear[j]===value&&(!allowed||allowed[j]>=0)){parent[j]=i;dist[j]=dist[i]+1;q.push(j);}}
  const points=i=>{if(dist[i]<0)return null;const path=[];for(let j=i;;j=parent[j]){path.push([j%mesh.w+.5,Math.floor(j/mesh.w)+.5]);if(parent[j]===j)break;}return path.reverse();};
  return {dist,points};
 }
 function originalWaterAnchor(section,mesh,spec){const [key,x,z,gfx,id]=spec,hits=section.markers.filter(m=>m.key===key),m=hits[0],i=z*mesh.w+x;
  return hits.length===1&&m.type==='object'&&m.graphics===gfx&&m.x===x&&m.z===z&&m.referenceTrainer===true&&m.trainerId===id&&mesh.grid[i]===1&&coveredOriginalTile(section,x,z)?i:null;
 }
 function surfaceToShore(section,mesh,land,waterAnchors,exits,{reverse=false}={}){
  // land is a flood from actual entry (or cave approach for reverse).
  // Choose a candidate adjacent land/water pair, not a proven transition.
  const anchors=waterAnchors.map(a=>originalWaterAnchor(section,mesh,a));if(anchors.some(a=>a===null)||!exits.length)return null;
  const first=surfaceNeighbors(mesh,anchors[0]),second=surfaceNeighbors(mesh,anchors[1]);let best=null;
  for(const seed of first){const component=surfaceFlood(mesh,1,[seed]);if(!second.some(i=>component.dist[i]>=0))continue;const water=surfaceFlood(mesh,1,exits,component.dist);
   for(let i=0;i<land.dist.length;i++){if(land.dist[i]<0)continue;for(const j of surfaceNeighbors(mesh,i)){if(water.dist[j]<0)continue;const cost=land.dist[i]+water.dist[j];if(!best||cost<best.cost||(cost===best.cost&&(i<best.land||i===best.land&&j<best.water)))best={cost,land:i,water:j,landPoints:land.points(i),waterPoints:water.points(j).reverse()};}}
  }
  return best;
 }
 function kantoRoute19SurfProof(section,x,next){
  const mesh=nativeSurfaceGrid(section,24,60),border=billBorderGrid(next,120,20);if(!mesh||!border||!Number.isInteger(x)||x<0||x>=24||mesh.clear[x]!==3)return null;
  const exits=Array.from({length:20},(_,z)=>z).filter(z=>mesh.clear[(z+40)*24]===1&&border[z*120+119]===1&&billBorderClear(next,119,z)).map(z=>(z+40)*24);
  const anchors=[['object2',12,17,43,'npc:kanto:route-19:swimmer-tony'],['object3',18,33,43,'npc:kanto:route-19:swimmer-matthew']],land=surfaceFlood(mesh,3,[x]),proof=surfaceToShore(section,mesh,land,anchors,exits);
  if(!proof)return null;
  return {...proof,landTile:[proof.land%24,Math.floor(proof.land/24)],waterTile:[proof.water%24,Math.floor(proof.water/24)],boundaryZ:Math.floor(proof.waterPoints.at(-1)[1])};
 }
 const seafoam1FId='1_83';
 function kantoRoute20SeafoamDoor(section,cave,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){
  return coastalGatePair(section,cave,directory,route20Id,seafoam1FId,['w1',72,14],['w4',32,21],matcher);
 }
 // A selected eastern entrance is a reference, not a recorded player tile.
 // All original boulders stay blocked. Do not simulate pushes, Strength or
 // currents. Choose one clear adjacent approach within the original ground.
 const cinnabarIslandId='3_8';
 const blaineGymId='12_0',blaineId='npc:kanto:cinnabar-island:gym-leader-blaine',blaineQuizSpecs=[[22,10],[15,2],[13,10],[13,17],[1,18],[1,10]];
 function kantoBlaineGymDoor(town,gym,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){const pair=coastalGatePair(town,gym,directory,cinnabarIslandId,blaineGymId,['w1',20,4],['w1',25,23],matcher);if(!pair)return null;const exits=gym.markers.filter(m=>m.type==='warp'&&String(m.target)===cinnabarIslandId),spec={w0:24,w1:25,w2:26};return exits.length===3&&new Set(exits.map(m=>m.key)).size===3&&exits.every(m=>own(spec,m.key)&&m.x===spec[m.key]&&m.z===23&&m.status==='linked'&&oneTileDoor(m)&&JSON.stringify(m.arrival)==='[20,4]'&&warpHitBox(m,gym,directory.names,1))?pair:null;}
 function blaineQuizPair(gym,index){const spec=blaineQuizSpecs[index];if(!spec||gym?.complete_terrain!==true||!Array.isArray(gym.markers))return null;const [x,z]=spec,rows=[0,1].map(i=>{const key='background'+(2+index*2+i),hits=gym.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&m.type==='background'&&m.x===x+i&&m.z===z&&coveredOriginalTile(gym,m.x,m.z)&&billBorderClear(gym,m.x,m.z+1)?{marker:m,front:{key:'blaine-quiz-front-'+key,x:m.x,z:m.z+1}}:null;});return rows.every(Boolean)?rows:null;}
 function blaineQuizLeg(gym,entry,leader,phase,previous){
  if(!Number.isInteger(phase)||phase<0||phase>6||entry?.key!=='w1'||entry.x!==25||entry.z!==23||String(entry.target)!==cinnabarIslandId||JSON.stringify(entry.arrival)!=='[20,4]'||!unconditionalGuideDoor(entry)||leader?.key!=='object7'||leader.type!=='object'||leader.graphics!==86||leader.x!==5||leader.z!==4||leader.referenceTrainer!==true||leader.trainerId!==blaineId)return null;
  const prior=phase===0?entry:blaineQuizPair(gym,phase-1)?.find(p=>p.front.key===previous)?.front;if(!prior)return null;
  const next=phase===6?[{marker:leader,front:{key:'blaine-front',x:5,z:5}}]:blaineQuizPair(gym,phase);if(!next?.length)return null;
  const choices=next.map(p=>({...p,points:referenceWalkBetween(gym,1,prior,p.front,phase===0,false,true,phase!==0)})),best=choices.filter(p=>p.points?.length>0).sort((a,b)=>a.points.length-b.points.length||a.front.key.localeCompare(b.front.key))[0]||choices[0];return {...best,from:prior};
 }
 const route21SouthId='3_40',route21NorthId='3_39';
 // Route 21 original source has two physical 24×50 sections in one
 // logical area. Match original water actor evidence and equal-column
 // boundaries independently; never connect across a land tile.
 function route21WaterFlood(section,mesh,start,specs){
  const anchors=specs.map(spec=>originalWaterAnchor(section,mesh,spec));if(anchors.some(i=>i===null)||!Number.isInteger(start)||start<0||start>=mesh.clear.length||mesh.clear[start]!==1)return null;
  const component=surfaceFlood(mesh,1,[start]);return anchors.every(i=>surfaceNeighbors(mesh,i).some(j=>component.dist[j]>=0))?component:null;
 }
 function route21NorthReturnProof(south,north,pallet,x){
  const a=nativeSurfaceGrid(south,24,50),b=nativeSurfaceGrid(north,24,50),p=billBorderGrid(pallet,24,20);if(!a||!b||!p||!Number.isInteger(x)||x<0||x>=24)return null;
  const southSpecs=[['object2',15,24,43,'npc:kanto:route-21:swimmer-jack'],['object3',15,38,43,'npc:kanto:route-21:swimmer-jerome']],northSpecs=[['object2',12,44,43,'npc:kanto:route-21:swimmer-spencer'],['object3',14,35,44,'npc:kanto:route-21:sis-and-bro-lil-ian'],['object4',15,35,36,'npc:kanto:route-21:sis-and-bro-lil-ian']];
  const s=route21WaterFlood(south,a,49*24+x,southSpecs);if(!s)return null;let best=null;
  for(let cross=0;cross<24;cross++){if(s.dist[cross]<0||b.clear[49*24+cross]!==1)continue;const n=route21WaterFlood(north,b,49*24+cross,northSpecs);if(!n)continue;
   for(let finish=0;finish<24;finish++){if(n.dist[finish]<0||p[19*24+finish]!==1||!billBorderClear(pallet,finish,19))continue;const cost=s.dist[cross]+n.dist[finish];if(!best||cost<best.cost||(cost===best.cost&&(cross<best.crossingX||cross===best.crossingX&&finish<best.exitX)))best={cost,entryX:x,crossingX:cross,exitX:finish,southPoints:s.points(cross),northPoints:n.points(finish)};}}
  return best;
 }
 const palletNorthReturnId='3_0',route1ReturnId='3_19';
 function palletNorthShoreProof(pallet,route1,x){
  const m=nativeSurfaceGrid(pallet,24,20),r=billBorderGrid(route1,24,40);if(!m||!r||!Number.isInteger(x)||x<0||x>=24||m.clear[19*24+x]!==1)return null;
  const exits=Array.from({length:24},(_,i)=>i).filter(i=>m.clear[i]===3&&r[39*24+i]===3&&billBorderClear(route1,i,39));if(!exits.length)return null;
  const land=surfaceFlood(m,3,exits),water=surfaceFlood(m,1,[19*24+x]);let best=null;
  for(let i=0;i<land.dist.length;i++){if(land.dist[i]<0)continue;for(const j of surfaceNeighbors(m,i)){if(water.dist[j]<0)continue;const cost=land.dist[i]+water.dist[j];if(!best||cost<best.cost||(cost===best.cost&&(i<best.land||i===best.land&&j<best.water)))best={cost,land:i,water:j,landPoints:land.points(i).reverse(),waterPoints:water.points(j)};}}
  return best?{...best,entryX:x,landTile:[best.land%24,Math.floor(best.land/24)],waterTile:[best.water%24,Math.floor(best.water/24)],exitX:Math.floor(best.landPoints.at(-1)[0])}:null;
 }
 const viridianNorthReturnId='3_1';
 function route1NorthReturnProof(route,city,x){
  const m=nativeSurfaceGrid(route,24,40),c=billBorderGrid(city,48,40);if(!m||!c||!Number.isInteger(x)||x<0||x>=24||m.clear[39*24+x]!==3)return null;
  // Original north offset -12 (Route 1 to Viridian), so city column = route column+12.
  const land=surfaceFlood(m,3,[39*24+x]),choices=Array.from({length:24},(_,i)=>i).filter(i=>land.dist[i]>=0&&c[39*48+i+12]===3&&billBorderClear(city,i+12,39)).sort((a,b)=>land.dist[a]-land.dist[b]||a-b);if(!choices.length)return null;return {entryX:x,exitX:choices[0],viridianX:choices[0]+12,points:land.points(choices[0])};
 }
 const viridianGymReturnId='5_1',viridianLeaderId='npc:kanto:viridian-city:gym-leader-giovanni';
 function kantoViridianGymDoor(town,gym,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){const pair=coastalGatePair(town,gym,directory,viridianNorthReturnId,viridianGymReturnId,['w2',36,10],['w1',17,22],matcher);if(!pair)return null;const exits=gym.markers.filter(m=>m.type==='warp'&&String(m.target)===viridianNorthReturnId),spec={w0:16,w1:17,w2:18};return exits.length===3&&new Set(exits.map(m=>m.key)).size===3&&exits.every(m=>own(spec,m.key)&&m.x===spec[m.key]&&m.z===22&&m.status==='linked'&&oneTileDoor(m)&&JSON.stringify(m.arrival)==='[36,10]'&&warpHitBox(m,gym,directory.names,1))?pair:null;}
 function viridianGymCityProof(city,door,x){if(!billBorderGrid(city,48,40)||!Number.isInteger(x)||x<12||x>=36||!billBorderClear(city,x,39)||door?.key!=='w2'||door.x!==36||door.z!==10||String(door.target)!==viridianGymReturnId||JSON.stringify(door.arrival)!=='[17,22]'||!unconditionalGuideDoor(door))return null;return referenceWalkBetween(city,1,{key:'viridian-south-return',x,z:39},door,true,false,false,true);}
 const route22ReturnId='3_41';
 function viridianWestDepartureProof(city,door,road){
  const m=nativeSurfaceGrid(city,48,40),r=billBorderGrid(road,48,24);if(!m||!r||door?.key!=='w2'||door.x!==36||door.z!==10||String(door.target)!==viridianGymReturnId||JSON.stringify(door.arrival)!=='[17,22]'||!unconditionalGuideDoor(door))return null;
  // Original west offset 10 from Viridian, inverse east -10 from Route 22.
  const land=surfaceFlood(m,3,surfaceNeighbors(m,10*48+36)),choices=Array.from({length:24},(_,z)=>z).filter(z=>land.dist[(z+10)*48]>=0&&r[z*48+47]===3&&billBorderClear(road,47,z)).sort((a,b)=>land.dist[(a+10)*48]-land.dist[(b+10)*48]||a-b);return choices.length?{cityZ:choices[0]+10,roadZ:choices[0],points:land.points((choices[0]+10)*48)}:null;
 }
 // Original Route 22 late rival top/middle script coordinates (33,4/5),
 // shared with the early event but selected only after the late badge mark;
 // the bottom coordinate has original elevation zero and is excluded.
 function route22LateRivalProof(section,z,room,appearance=root.V5MapNpcCard?.guideRoomAppearance){
  const m=nativeSurfaceGrid(section,48,24),actor=appearance?.(room,route22ReturnId,section?.markers);if(!m||!Number.isInteger(z)||z<0||z>=24||m.clear[z*48+47]!==3||!actor||actor.key!=='object0'||actor.graphics!==72||actor.x!==25||actor.z!==4||actor.flag!==79||actor.movement!==10||!coveredOriginalTriggerTiles(section,[[33,4],[33,5]]))return null;
  const land=surfaceFlood(m,3,[z*48+47]),candidates=[4,5].filter(i=>land.dist[i*48+33]>=0).sort((a,b)=>land.dist[a*48+33]-land.dist[b*48+33]||a-b);return candidates.length?{entryZ:z,triggerZ:candidates[0],points:land.points(candidates[0]*48+33)}:null;
 }
 const route22ReceptionId='28_0',route23EntryId='3_42';
 // Only the exact reciprocal central door; side doors have asymmetric original
 // warp indices. Do not treat the south map boundary as an open shortcut.
 function kantoReceptionDoors(road,gate,route23,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){
  const south=coastalGatePair(road,gate,directory,route22ReturnId,route22ReceptionId,['w0',8,5],['w2',7,10],matcher);
  const north=coastalGatePair(gate,route23,directory,route22ReceptionId,route23EntryId,['w0',7,1],['w2',8,153],matcher);
  return south&&north?{south,north}:null;
 }
 function kantoReceptionProof(road,gate,doors,rival,appearance=root.V5MapNpcCard?.guideRoomAppearance){
  const m=nativeSurfaceGrid(road,48,24),g=nativeSurfaceGrid(gate,15,12),actor=appearance?.(rival,route22ReturnId,road?.markers),guard=gate?.markers?.filter(o=>o.key==='object0');
  if(!m||!g||!doors||!actor||actor.graphics!==72||actor.x!==25||actor.z!==4||actor.flag!==79||actor.movement!==10||!coveredOriginalTriggerTiles(road,[[33,4],[33,5]])||guard?.length!==1||guard[0].type!=='object'||guard[0].graphics!==60||guard[0].x!==8||guard[0].z!==2||!coveredOriginalTriggerTiles(gate,[[7,2]])||g.clear[2*15+7]!==3)return null;
  const legs=[4,5].filter(z=>m.clear[z*48+33]===3).map(z=>({z,points:referenceWalkBetween(road,1,{key:'original-late-rival-trigger-'+z,x:33,z},doors.south[0],true,false,false,true)})).filter(l=>l.points?.length>1);
  const guardPoints=referenceWalkBetween(gate,1,doors.south[1],{key:'original-boulder-check',x:7,z:2},true,false,true);
  return {legs,guardPoints:guardPoints?.length>1?guardPoints:null};
 }
 // Seven original Route 23 checkpoints. Only clear, same-elevation land
 // legs are drawn; Surf and story-dependent check transitions remain explicit.
 const route23BadgeChecks=Object.freeze([
  ['Cascade',15,149,[[13,149],[14,149]]],['Thunder',8,140,[[7,140],[6,140]]],['Rainbow',14,123,[[12,123],[13,123]]],
  ['Soul',16,112,[]],['Marsh',10,94,[]],['Volcano',14,61,[[12,61],[13,61]]],['Earth',6,35,[[1,32],[5,35],[4,35]]]
 ]);
 function kantoRoute23CheckProof(section,entry){
  const mesh=nativeSurfaceGrid(section,24,160);if(!mesh||entry?.key!=='w2'||entry.x!==8||entry.z!==153||String(entry.target)!==route22ReceptionId||JSON.stringify(entry.arrival)!=='[7,1]'||!unconditionalGuideDoor(entry))return null;
  let previous=entry,prevPortal=true;const phases=[];
  for(let i=0;i<route23BadgeChecks.length;i++){const [badge,x,z,tiles]=route23BadgeChecks[i],actors=section.markers.filter(m=>m.key==='object'+i),a=actors[0];if(actors.length!==1||a.type!=='object'||a.graphics!==60||a.x!==x||a.z!==z||!coveredOriginalTile(section,x,z))return null;
   const eligible=tiles.filter(([u,v])=>coveredOriginalTriggerTiles(section,[[u,v]])&&mesh.clear[v*24+u]===3).map(([u,v])=>({key:'badge-check-'+i+'-'+u+'-'+v,x:u,z:v}));let chosen=null,points=null;
   if(previous){const walks=eligible.map(t=>({t,points:referenceWalkBetween(section,1,previous,t,true,false,true,!prevPortal)})).filter(l=>l.points?.length>1).sort((a,b)=>a.points.length-b.points.length);if(walks.length){chosen=walks[0].t;points=walks[0].points;}}
   // An unconnected candidate is a landmark only, not a claim of crossing.
   if(!chosen)chosen=eligible[0]||null;phases.push({badge,actor:{x,z},trigger:chosen,points});previous=chosen;prevPortal=false;
  }
  return phases;
 }
 const victoryRoadEntryId='1_39';
 function kantoVictoryEntranceDoor(road,cave,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){return coastalGatePair(road,cave,directory,route23EntryId,victoryRoadEntryId,['w0',5,28],['w1',11,20],matcher);}
 // Common approach to a source-identified Strength boulder, not a push solution.
 function kantoBoulderAdjacentApproach(cave,entry,w,h,key,bx,bz){
  const mesh=nativeSurfaceGrid(cave,w,h),hits=cave?.markers?.filter(m=>m.key===key),b=hits?.[0];if(!mesh||!entry||!unconditionalGuideDoor(entry)||hits.length!==1||b.type!=='object'||b.graphics!==97||b.x!==bx||b.z!==bz||!coveredOriginalTile(cave,b.x,b.z))return null;
  const walks=[[bx-1,bz],[bx+1,bz],[bx,bz-1],[bx,bz+1]].filter(([x,z])=>coveredOriginalTriggerTiles(cave,[[x,z]])&&mesh.clear[z*w+x]===3).map(([x,z])=>({x,z,points:referenceWalkBetween(cave,1,entry,{key:'boulder-candidate-'+x+'-'+z,x,z},true,false,true)})).filter(l=>l.points?.length>1).sort((a,b)=>a.points.length-b.points.length);
  return {boulder:{x:b.x,z:b.z},approach:walks[0]||null};
 }
 // The lower boulder is an original conditionally visible object, adjacent to
 // the original downward landing. No path through a pushed boulder is inferred.
 const indigoExteriorId='3_9';
 function kantoRoute23NorthProof(road,entry,town){
  const r=nativeSurfaceGrid(road,24,160),t=nativeSurfaceGrid(town,24,20);if(!r||!t||entry?.key!=='w1'||entry.x!==18||entry.z!==28||String(entry.target)!=='1_40'||JSON.stringify(entry.arrival)!=='[48,12]'||!unconditionalGuideDoor(entry))return null;
  const walks=[];for(let x=0;x<24;x++){if(r.clear[x]!==3||t.clear[19*24+x]!==3)continue;const points=referenceWalkBetween(road,1,entry,{key:'indigo-north-'+x,x,z:0},true,false,true);if(points?.length>1&&points.every(([a,b])=>r.clear[Math.floor(b)*24+Math.floor(a)]===3))walks.push({x,points});}walks.sort((a,b)=>a.points.length-b.points.length||a.x-b.x);return walks[0]||null;
 }
 const indigoLobbyId='13_0',loreleiRoomId='1_75';
 function kantoIndigoExteriorProof(town,door,x){
  const t=nativeSurfaceGrid(town,24,20);if(!t||!Number.isInteger(x)||x<0||x>=24||t.clear[19*24+x]!==3||door?.key!=='w0'||door.x!==11||door.z!==6||String(door.target)!==indigoLobbyId||JSON.stringify(door.arrival)!=='[11,16]'||!unconditionalGuideDoor(door))return null;return referenceWalkBetween(town,1,{key:'route23-south-boundary',x,z:19},door,true,false,false,true);
 }
 async function planKantoIndigoArrival({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoIndigoArrival!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Indigo Plateau'||g.routeId!=='kanto:indigo-plateau'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto-league-lobby'||g.section!==indigoExteriorId||referenceGroup(directory,indigoExteriorId)?.name!=='Indigo Plateau'||referenceGroup(directory,indigoLobbyId)?.name!=='Indigo Plateau'||signal?.aborted||!warpMatcher)return null;
  try{const [cave,road,town,lobby,lorelei]=await Promise.all(['1_40',route23EntryId,indigoExteriorId,indigoLobbyId,loreleiRoomId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const prev=coastalGatePair(cave,road,directory,'1_40',route23EntryId,['w6',48,12],['w1',18,28],warpMatcher),door=coastalGatePair(town,lobby,directory,indigoExteriorId,indigoLobbyId,['w0',11,6],['w0',11,16],warpMatcher),first=coastalGatePair(lobby,lorelei,directory,indigoLobbyId,loreleiRoomId,['w1',4,1],['w0',6,12],warpMatcher);if(!prev||!door)return null;const north=kantoRoute23NorthProof(road,prev[1],town),proof=north&&kantoIndigoExteriorProof(town,door[0],north.x),lobbyProof=first&&referenceWalkBetween(lobby,1,door[1],first[0],true,false);return {release,from:indigoExteriorId,to:indigoLobbyId,rooms:[{section:indigoExteriorId,walkSupported:false},{section:indigoLobbyId,walkSupported:false}],partial:true,kantoIndigoArrival:true,door:portalIdentity(door[0]),entry:portalIdentity(door[1]),...(north&&proof?{entryX:north.x,proof}:{}),...(first?{leagueDoor:portalIdentity(first[0]),lobbyProof}:{})};}catch{return null}
 }
 async function planKantoRoute23North({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.exitPrior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoRoute23North!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Route 23'||g.routeId!=='kanto:route-23'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:indigo-plateau'||g.section!==route23EntryId||p?.region!==g.region||p.area!=='Victory Road'||p.routeId!=='kanto:victory-road'||p.kind!=='exits'||p.id!=='kanto-victory-road-cross'||p.section!=='1_40'||p.target!==route23EntryId||p.kantoVictoryPassage!==true||referenceGroup(directory,route23EntryId)?.name!=='Route 23'||referenceGroup(directory,indigoExteriorId)?.name!=='Indigo Plateau'||signal?.aborted||!warpMatcher)return null;
  try{const [cave,road,town]=await Promise.all(['1_40',route23EntryId,indigoExteriorId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const pair=coastalGatePair(cave,road,directory,'1_40',route23EntryId,['w6',48,12],['w1',18,28],warpMatcher);if(!pair)return null;const proof=kantoRoute23NorthProof(road,pair[1],town);return {release,from:route23EntryId,to:route23EntryId,rooms:[{section:route23EntryId,walkSupported:false}],partial:true,kantoRoute23North:true,entry:portalIdentity(pair[1]),...(proof?{proof}:{})};}catch{return null}
 }
 function kantoVictoryFinalLadderProof(upper,arrival,ladder){
  if(!billBorderGrid(upper,45,22)||arrival?.key!=='w1'||arrival.x!==34||arrival.z!==9||String(arrival.target)!=='1_40'||JSON.stringify(arrival.arrival)!=='[34,9]'||ladder?.key!=='w2'||ladder.x!==37||ladder.z!==10||String(ladder.target)!=='1_40'||JSON.stringify(ladder.arrival)!=='[38,9]'||!unconditionalGuideDoor(arrival)||!unconditionalGuideDoor(ladder))return null;
  return referenceWalkBetween(upper,1,arrival,ladder,true,false);
 }
 async function planKantoVictoryFinalApproach({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoVictoryFinalApproach!==true||targets.hasPrior!==true||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Victory Road'||g.routeId!=='kanto:victory-road'||g.kind!=='exits'||g.id!=='victory-road-final-ladder'||g.section!=='1_41'||g.target!=='1_40'||g.kantoVictoryPassage!==true||p?.region!==g.region||p.area!==g.area||p.routeId!==g.routeId||p.kind!=='exits'||p.id!=='victory-road-return-ladder'||p.section!=='1_40'||p.target!=='1_41'||p.kantoVictoryPassage!==true||['1_40','1_41'].some(id=>referenceGroup(directory,id)?.name!=='Victory Road')||signal?.aborted||!warpMatcher)return null;
  try{const [lower,upper]=await Promise.all(['1_40','1_41'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const arrival=coastalGatePair(lower,upper,directory,'1_40','1_41',['w2',34,9],['w1',34,9],warpMatcher),ladder=coastalGatePair(upper,lower,directory,'1_41','1_40',['w2',37,10],['w3',38,9],warpMatcher);if(!arrival||!ladder)return null;const proof=kantoVictoryFinalLadderProof(upper,arrival[1],ladder[0]);return {release,from:'1_41',to:'1_41',rooms:[{section:'1_41',walkSupported:false}],partial:true,kantoVictoryFinalApproach:true,entry:portalIdentity(arrival[1]),ladder:portalIdentity(ladder[0]),...(proof?{proof}:{})};}catch{return null}
 }
 function kantoVictoryLowerDropProof(upper,lower,directory,prior,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,warpMatcher=root.V5MapNpcCard?.guideWarpMarker){
  const drop=guideKantoDropCue(directory,'Kanto','1_41',upper,prior,roomMatcher),landing=warpMatcher?.({key:'w8',x:34,z:19,target:'1_41',target_warp:4,arrival:[34,18]},lower?.markers),boulders=lower?.markers?.filter(m=>m.key==='object11'),b=boulders?.[0];
  if(!drop||!landing||!warpHitBox(landing,lower,directory.names,1)||!billBorderGrid(lower,51,22)||boulders.length!==1||b.type!=='object'||b.graphics!==97||b.x!==33||b.z!==19||b.flag!==88||!coveredOriginalTile(lower,33,19)||!coveredOriginalTriggerTiles(lower,[[14,19]]))return null;
  return {landing:{x:34,z:19},boulder:{x:33,z:19},switchTile:{x:14,z:19}};
 }
 async function planKantoVictoryReturnApproach({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  const g=targets?.goal,p=targets?.prior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoVictoryReturnApproach!==true||targets.hasPrior!==true||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Victory Road'||g.routeId!=='kanto:victory-road'||g.kind!=='exits'||g.id!=='victory-road-return-ladder'||g.section!=='1_40'||g.target!=='1_41'||g.kantoVictoryPassage!==true||p?.region!==g.region||p.area!==g.area||p.routeId!==g.routeId||p.kind!=='rooms'||p.id!=='victory-road-boulder-drop'||p.section!=='1_41'||guideRoomSection(directory,p,roomMatcher)!=='1_41'||referenceGroup(directory,'1_40')?.name!=='Victory Road'||signal?.aborted||!warpMatcher)return null;
  try{const [lower,upper]=await Promise.all(['1_40','1_41'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const ladder=coastalGatePair(lower,upper,directory,'1_40','1_41',['w2',34,9],['w1',34,9],warpMatcher);if(!ladder)return null;const proof=kantoVictoryLowerDropProof(upper,lower,directory,p,roomMatcher,warpMatcher);return {release,from:'1_40',to:'1_40',rooms:[{section:'1_40',walkSupported:false}],partial:true,kantoVictoryReturnApproach:true,ladder:portalIdentity(ladder[0]),...(proof?{proof}:{})};}catch{return null}
 }
 function kantoVictoryDropBoulderProof(cave,entry,directory,goal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  if(entry?.key!=='w0'||entry.x!==5||entry.z!==2||String(entry.target)!=='1_40'||JSON.stringify(entry.arrival)!=='[3,3]'||!coveredOriginalTriggerTiles(cave,[[7,7]]))return null;
  const drop=guideKantoDropCue(directory,'Kanto','1_41',cave,goal,roomMatcher),p=kantoBoulderAdjacentApproach(cave,entry,45,22,'object6',19,15);return drop&&p?{...p,switchTile:{x:7,z:7},drop:{x:34,z:18},eastBoulder:{x:33,z:18}}:null;
 }
 async function planKantoVictoryDropApproach({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  const g=targets?.goal,p=targets?.prior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoVictoryDropApproach!==true||targets.hasPrior!==true||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Victory Road'||g.routeId!=='kanto:victory-road'||g.kind!=='rooms'||g.id!=='victory-road-boulder-drop'||g.section!=='1_41'||guideRoomSection(directory,g,roomMatcher)!=='1_41'||p?.region!==g.region||p.area!==g.area||p.routeId!==g.routeId||p.kind!=='exits'||p.id!=='victory-road-second-ladder'||p.section!=='1_40'||p.target!=='1_41'||p.kantoVictoryPassage!==true||referenceGroup(directory,'1_40')?.name!=='Victory Road'||signal?.aborted||!warpMatcher)return null;
  try{const [lower,cave]=await Promise.all(['1_40','1_41'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const door=coastalGatePair(lower,cave,directory,'1_40','1_41',['w1',3,3],['w0',5,2],warpMatcher);if(!door)return null;const proof=kantoVictoryDropBoulderProof(cave,door[1],directory,g,roomMatcher);return {release,from:'1_41',to:'1_41',rooms:[{section:'1_41',walkSupported:false}],partial:true,kantoVictoryDropApproach:true,entry:portalIdentity(door[1]),...(proof?{proof}:{})};}catch{return null}
 }
 function kantoVictorySecondBoulderProof(cave,entry){
  if(entry?.key!=='w0'||entry.x!==1||entry.z!==9||String(entry.target)!==victoryRoadEntryId||JSON.stringify(entry.arrival)!=='[3,2]'||!coveredOriginalTriggerTiles(cave,[[2,19]]))return null;
  const p=kantoBoulderAdjacentApproach(cave,entry,51,22,'object10',6,17);return p?{...p,switchTile:{x:2,z:19}}:null;
 }
 async function planKantoVictorySecondApproach({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoVictorySecondApproach!==true||targets.hasPrior!==true||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Victory Road'||g.routeId!=='kanto:victory-road'||g.kind!=='exits'||g.id!=='victory-road-second-ladder'||g.section!=='1_40'||g.target!=='1_41'||g.kantoVictoryPassage!==true||p?.region!==g.region||p.area!==g.area||p.routeId!==g.routeId||p.kind!=='exits'||p.id!=='victory-road-first-ladder'||p.section!==victoryRoadEntryId||p.target!=='1_40'||p.kantoVictoryPassage!==true||[victoryRoadEntryId,'1_40','1_41'].some(id=>referenceGroup(directory,id)?.name!=='Victory Road')||signal?.aborted||!warpMatcher)return null;
  try{const [lower,cave,upper]=await Promise.all([victoryRoadEntryId,'1_40','1_41'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const entrance=coastalGatePair(lower,cave,directory,victoryRoadEntryId,'1_40',['w0',3,2],['w0',1,9],warpMatcher),ladder=coastalGatePair(cave,upper,directory,'1_40','1_41',['w1',3,3],['w0',5,2],warpMatcher);if(!entrance||!ladder)return null;const proof=kantoVictorySecondBoulderProof(cave,entrance[1]);return {release,from:'1_40',to:'1_40',rooms:[{section:'1_40',walkSupported:false}],partial:true,kantoVictorySecondApproach:true,entry:portalIdentity(entrance[1]),ladder:portalIdentity(ladder[0]),...(proof?{proof}:{})};}catch{return null}
 }
 function kantoVictoryFirstBoulderProof(cave,entry){
  if(entry?.key!=='w1'||entry.x!==11||entry.z!==20||String(entry.target)!==route23EntryId||JSON.stringify(entry.arrival)!=='[5,28]')return null;return kantoBoulderAdjacentApproach(cave,entry,48,22,'object4',7,18);
 }
 async function planKantoVictoryEntrance({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoVictoryEntrance!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Victory Road'||g.routeId!=='kanto:victory-road'||g.kind!=='exits'||g.id!=='victory-road-first-ladder'||g.section!==victoryRoadEntryId||g.target!=='1_40'||g.kantoVictoryPassage!==true||referenceGroup(directory,victoryRoadEntryId)?.name!=='Victory Road'||referenceGroup(directory,route23EntryId)?.name!=='Route 23'||signal?.aborted||!warpMatcher)return null;
  try{const [road,cave,upper]=await Promise.all([route23EntryId,victoryRoadEntryId,'1_40'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const door=kantoVictoryEntranceDoor(road,cave,directory,warpMatcher),ladder=coastalGatePair(cave,upper,directory,victoryRoadEntryId,'1_40',['w0',3,2],['w0',1,9],warpMatcher);if(!door||!ladder)return null;const proof=kantoVictoryFirstBoulderProof(cave,door[1]);return {release,from:victoryRoadEntryId,to:victoryRoadEntryId,rooms:[{section:victoryRoadEntryId,walkSupported:false}],partial:true,kantoVictoryEntrance:true,entry:portalIdentity(door[1]),ladder:portalIdentity(ladder[0]),...(proof?{proof}:{})};}catch{return null}
 }
 async function planKantoRoute23Checks({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearance=root.V5MapNpcCard?.guideRoomAppearance}){
  const g=targets?.goal,p=targets?.rivalPrior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoRoute23Checks!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Route 23'||g.routeId!=='kanto:route-23'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:victory-road'||g.section!==route23EntryId||p?.kind!=='rooms'||p.id!=='late-rival-scene'||p.section!==route22ReturnId||guideRoomSection(directory,p,roomMatcher)!==route22ReturnId||referenceGroup(directory,route23EntryId)?.name!=='Route 23'||referenceGroup(directory,route22ReceptionId)?.name!=='Route 22'||signal?.aborted||!warpMatcher||!appearance)return null;
  try{const [road,gate,section]=await Promise.all([route22ReturnId,route22ReceptionId,route23EntryId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const doors=kantoReceptionDoors(road,gate,section,directory,warpMatcher),prior=doors&&kantoReceptionProof(road,gate,doors,p,appearance);if(!doors||!prior)return null;const phases=kantoRoute23CheckProof(section,doors.north[1]),cave=(await client.section(region,victoryRoadEntryId,release,signal).catch(()=>null))?.section,mouth=kantoVictoryEntranceDoor(section,cave,directory,warpMatcher),last=phases?.at(-1)?.trigger,approach=mouth&&last?referenceWalkBetween(section,1,last,mouth[0],true,false,false,true):null;if(signal?.aborted)return null;return {release,from:route23EntryId,to:route23EntryId,rooms:[{section:route23EntryId,walkSupported:false}],partial:true,kantoRoute23Checks:true,entry:portalIdentity(doors.north[1]),...(phases?{phases}:{}),...(mouth?{caveDoor:portalIdentity(mouth[0]),caveApproach:approach}: {})};}catch{return null}
 }
 async function planKantoReceptionDeparture({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearance=root.V5MapNpcCard?.guideRoomAppearance}){
  const g=targets?.goal,p=targets?.prior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoReceptionDeparture!==true||targets.hasPrior!==true||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Route 22'||g.routeId!=='kanto:route-22'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:route-23'||g.section!==route22ReturnId||p?.kind!=='rooms'||p.id!=='late-rival-scene'||p.section!==route22ReturnId||guideRoomSection(directory,p,roomMatcher)!==route22ReturnId||referenceGroup(directory,route22ReceptionId)?.name!=='Route 22'||referenceGroup(directory,route23EntryId)?.name!=='Route 23'||signal?.aborted||!warpMatcher||!appearance)return null;
  try{const [road,gate,route23]=await Promise.all([route22ReturnId,route22ReceptionId,route23EntryId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const doors=kantoReceptionDoors(road,gate,route23,directory,warpMatcher);if(!doors)return null;const proof=kantoReceptionProof(road,gate,doors,p,appearance);return {release,from:route22ReturnId,to:route22ReceptionId,rooms:[{section:route22ReturnId,walkSupported:false},{section:route22ReceptionId,walkSupported:false}],partial:true,kantoReceptionDeparture:true,door:portalIdentity(doors.south[0]),entry:portalIdentity(doors.south[1]),north:portalIdentity(doors.north[0]),...(proof?{proof}:{})};}catch{return null}
 }
 async function planKantoRoute22LateRival({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearance=root.V5MapNpcCard?.guideRoomAppearance}){
  const g=targets?.goal,p=targets?.giovanniPrior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoRoute22LateRival!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Route 22'||g.routeId!=='kanto:route-22'||g.kind!=='rooms'||g.id!=='late-rival-scene'||g.section!==route22ReturnId||guideRoomSection(directory,g,roomMatcher)!==route22ReturnId||p?.kind!=='trainers'||p.id!==viridianLeaderId||p.area!=='Viridian City'||p.region!=='Kanto'||p.section!==viridianGymReturnId||p.key!=='object7'||signal?.aborted||!matcher||!warpMatcher||!appearance)return null;
  const prev=await planKantoGiovanniDeparture({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Viridian City',routeId:'kanto:viridian-city',kind:'boundary-reference',id:'handoff:kanto:route-22',section:viridianGymReturnId},prior:p,hasPrior:true,kantoGiovanniDeparture:true},signal,matcher,warpMatcher});if(!prev||signal?.aborted)return null;
  try{const section=(await client.section(region,route22ReturnId,release,signal))?.section;if(signal?.aborted)return null;const proof=prev.proof&&route22LateRivalProof(section,prev.proof.roadZ,g,appearance);return {release,from:route22ReturnId,to:route22ReturnId,rooms:[{section:route22ReturnId,walkSupported:false}],partial:true,kantoRoute22LateRival:true,...(proof?{proof}:{})};}catch{return null}
 }
 async function planKantoGiovanniDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoGiovanniDeparture!==true||targets.hasPrior!==true||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Viridian City'||g.routeId!=='kanto:viridian-city'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:route-22'||g.section!==viridianGymReturnId||p?.kind!=='trainers'||p.id!==viridianLeaderId||p.area!==g.area||p.region!==g.region||p.section!==viridianGymReturnId||p.key!=='object7'||referenceGroup(directory,viridianNorthReturnId)?.name!=='Viridian City'||referenceGroup(directory,viridianGymReturnId)?.name!=='Viridian City'||referenceGroup(directory,route22ReturnId)?.name!=='Route 22'||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [city,gym,road]=await Promise.all([viridianNorthReturnId,viridianGymReturnId,route22ReturnId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const pair=kantoViridianGymDoor(city,gym,directory,warpMatcher),leader=matcher(p,viridianGymReturnId,gym?.markers);if(!pair||leader?.key!=='object7'||leader.type!=='object'||leader.graphics!==87||leader.x!==2||leader.z!==2||leader.referenceTrainer!==true||leader.trainerId!==viridianLeaderId)return null;const proof=viridianWestDepartureProof(city,pair[0],road);return {release,from:viridianGymReturnId,to:viridianNorthReturnId,rooms:[{section:viridianGymReturnId,walkSupported:false},{section:viridianNorthReturnId,walkSupported:false}],partial:true,kantoGiovanniDeparture:true,door:portalIdentity(pair[0]),entry:portalIdentity(pair[1]),...(proof?{proof}:{})};}catch{return null}
 }
 async function planKantoViridianGymApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.blainePrior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoViridianGymApproach!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Viridian City'||g.kind!=='trainers'||g.id!==viridianLeaderId||g.section!==viridianGymReturnId||g.key!=='object7'||p?.kind!=='trainers'||p.id!==blaineId||p.area!=='Cinnabar Island'||p.region!=='Kanto'||p.section!==blaineGymId||p.key!=='object7'||referenceGroup(directory,viridianNorthReturnId)?.name!=='Viridian City'||referenceGroup(directory,viridianGymReturnId)?.name!=='Viridian City'||signal?.aborted||!matcher||!warpMatcher)return null;
  const prev=await planKantoRoute1NorthReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 1',routeId:'kanto:route-1',kind:'boundary-reference',id:'handoff:kanto:viridian-city',section:route1ReturnId},prior:null,blainePrior:p,kantoRoute1NorthReturn:true},signal,matcher,warpMatcher});if(!prev||signal?.aborted)return null;
  try{const [city,gym]=await Promise.all([viridianNorthReturnId,viridianGymReturnId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const pair=kantoViridianGymDoor(city,gym,directory,warpMatcher),leader=matcher(g,viridianGymReturnId,gym?.markers);if(!pair||leader?.key!=='object7'||leader.type!=='object'||leader.graphics!==87||leader.x!==2||leader.z!==2||leader.referenceTrainer!==true||leader.trainerId!==viridianLeaderId)return null;
   const proof=prev.proof&&viridianGymCityProof(city,pair[0],prev.proof.viridianX);return {release,from:viridianNorthReturnId,to:viridianGymReturnId,rooms:[{section:viridianNorthReturnId,walkSupported:false},{section:viridianGymReturnId,walkSupported:false}],partial:true,kantoViridianGymApproach:true,door:portalIdentity(pair[0]),entry:portalIdentity(pair[1]),...(proof?{proof,entryX:prev.proof.viridianX}:{})};}catch{return null}
 }
 async function planKantoRoute1NorthReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.blainePrior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoRoute1NorthReturn!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Route 1'||g.routeId!=='kanto:route-1'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:viridian-city'||g.section!==route1ReturnId||p?.kind!=='trainers'||p.id!==blaineId||p.area!=='Cinnabar Island'||p.region!=='Kanto'||p.section!==blaineGymId||p.key!=='object7'||referenceGroup(directory,route1ReturnId)?.name!=='Route 1'||referenceGroup(directory,viridianNorthReturnId)?.name!=='Viridian City'||signal?.aborted||!matcher||!warpMatcher)return null;
  const prev=await planKantoPalletNorthReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Pallet Town',routeId:'kanto:pallet-town',kind:'boundary-reference',id:'handoff:kanto:route-1',section:palletNorthReturnId},prior:null,blainePrior:p,kantoPalletNorthReturn:true},signal,matcher,warpMatcher});if(!prev||signal?.aborted)return null;
  try{const [road,city]=await Promise.all([route1ReturnId,viridianNorthReturnId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const proof=prev.proof&&route1NorthReturnProof(road,city,prev.proof.exitX);return {release,from:route1ReturnId,to:route1ReturnId,rooms:[{section:route1ReturnId,walkSupported:false}],partial:true,kantoRoute1NorthReturn:true,...(proof?{proof}:{})};}catch{return null}
 }
 async function planKantoPalletNorthReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.blainePrior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoPalletNorthReturn!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Pallet Town'||g.routeId!=='kanto:pallet-town'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:route-1'||g.section!==palletNorthReturnId||p?.kind!=='trainers'||p.id!==blaineId||p.area!=='Cinnabar Island'||p.region!=='Kanto'||p.section!==blaineGymId||p.key!=='object7'||referenceGroup(directory,palletNorthReturnId)?.name!=='Pallet Town'||referenceGroup(directory,route1ReturnId)?.name!=='Route 1'||signal?.aborted||!matcher||!warpMatcher)return null;
  const sea=await planKantoRoute21Return({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 21',routeId:'kanto:route-21',kind:'boundary-reference',id:'handoff:kanto:pallet-town',section:route21SouthId},prior:null,blainePrior:p,kantoRoute21Return:true},signal,matcher,warpMatcher});if(!sea||signal?.aborted)return null;
  try{const [pallet,road]=await Promise.all([palletNorthReturnId,route1ReturnId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const proof=sea.proof&&palletNorthShoreProof(pallet,road,sea.proof.exitX);return {release,from:palletNorthReturnId,to:palletNorthReturnId,rooms:[{section:palletNorthReturnId,walkSupported:false}],partial:true,kantoPalletNorthReturn:true,...(proof?{proof}:{})};}catch{return null}
 }
 async function planKantoRoute21Return({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.blainePrior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoRoute21Return!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Route 21'||g.routeId!=='kanto:route-21'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:pallet-town'||g.section!==route21SouthId||p?.kind!=='trainers'||p.id!==blaineId||p.area!=='Cinnabar Island'||p.region!=='Kanto'||p.section!==blaineGymId||p.key!=='object7'||referenceGroup(directory,route21SouthId)?.name!=='Route 21'||referenceGroup(directory,route21NorthId)?.name!=='Route 21'||referenceGroup(directory,'3_0')?.name!=='Pallet Town'||signal?.aborted||!matcher||!warpMatcher)return null;
  const dep=await planKantoBlaineDeparture({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Cinnabar Island',routeId:'kanto:cinnabar-island',kind:'boundary-reference',id:'handoff:kanto:route-21',section:blaineGymId},prior:p,hasPrior:true,kantoBlaineDeparture:true},signal,matcher,warpMatcher});if(!dep||signal?.aborted)return null;
  try{const [south,north,pallet]=await Promise.all([route21SouthId,route21NorthId,'3_0'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const proof=dep.proof&&route21NorthReturnProof(south,north,pallet,dep.proof.boundaryX);return {release,from:route21SouthId,to:route21NorthId,rooms:[{section:route21SouthId,walkSupported:false},{section:route21NorthId,walkSupported:false}],partial:true,kantoRoute21Return:true,...(proof?{proof}:{})};}catch{return null}
 }

 function blaineReturnLegs(gym,entry,leader){let previous=null;const legs=[];for(let i=0;i<=6;i++){const leg=blaineQuizLeg(gym,entry,leader,i,previous);if(!leg)return null;legs.push(leg);previous=leg.front.key;}return legs.map(l=>({...l,points:l.points?.slice().reverse()})).reverse();}
 function cinnabarNorthShoreProof(town,door,road){
  const landmesh=nativeSurfaceGrid(town,24,20),watermesh=nativeSurfaceGrid(road,24,50);if(!landmesh||!watermesh||door?.key!=='w1'||door.x!==20||door.z!==4||String(door.target)!==blaineGymId||JSON.stringify(door.arrival)!=='[25,23]'||!unconditionalGuideDoor(door))return null;
  const anchors=[['object2',15,24,43,'npc:kanto:route-21:swimmer-jack'],['object3',15,38,43,'npc:kanto:route-21:swimmer-jerome']].map(a=>originalWaterAnchor(road,watermesh,a));if(anchors.some(i=>i===null))return null;
  const first=surfaceNeighbors(watermesh,anchors[0]),second=surfaceNeighbors(watermesh,anchors[1]),land=surfaceFlood(landmesh,3,surfaceNeighbors(landmesh,4*24+20));let best=null;
  for(const seed of first){const component=surfaceFlood(watermesh,1,[seed]);if(!second.some(i=>component.dist[i]>=0))continue;const exits=Array.from({length:24},(_,x)=>x).filter(x=>component.dist[49*24+x]>=0&&watermesh.clear[49*24+x]===1&&landmesh.clear[x]===1);const water=surfaceFlood(landmesh,1,exits);
   for(let i=0;i<land.dist.length;i++){if(land.dist[i]<0)continue;for(const j of surfaceNeighbors(landmesh,i)){if(water.dist[j]<0)continue;const cost=land.dist[i]+water.dist[j];if(!best||cost<best.cost||(cost===best.cost&&(i<best.land||i===best.land&&j<best.water)))best={cost,land:i,water:j,landPoints:land.points(i),waterPoints:water.points(j).reverse()};}}}
  return best?{...best,landTile:[best.land%24,Math.floor(best.land/24)],waterTile:[best.water%24,Math.floor(best.water/24)],boundaryX:Math.floor(best.waterPoints.at(-1)[0])}:null;
 }
 async function planKantoBlaineDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,p=targets?.prior;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoBlaineDeparture!==true||targets.hasPrior!==true||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Cinnabar Island'||g.routeId!=='kanto:cinnabar-island'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:route-21'||g.section!==blaineGymId||p?.kind!=='trainers'||p.id!==blaineId||p.area!==g.area||p.region!==g.region||p.section!==blaineGymId||p.key!=='object7'||referenceGroup(directory,cinnabarIslandId)?.name!=='Cinnabar Island'||referenceGroup(directory,blaineGymId)?.name!=='Cinnabar Gym'||referenceGroup(directory,route21SouthId)?.name!=='Route 21'||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [town,gym,road]=await Promise.all([cinnabarIslandId,blaineGymId,route21SouthId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const pair=kantoBlaineGymDoor(town,gym,directory,warpMatcher),leader=matcher(p,blaineGymId,gym?.markers);if(!pair||!leader||leader.key!=='object7'||leader.graphics!==86||leader.x!==5||leader.z!==4||leader.referenceTrainer!==true||leader.trainerId!==blaineId)return null;
   const legs=blaineReturnLegs(gym,pair[1],leader),proof=cinnabarNorthShoreProof(town,pair[0],road);return {release,from:blaineGymId,to:cinnabarIslandId,rooms:[{section:blaineGymId,walkSupported:false},{section:cinnabarIslandId,walkSupported:false}],partial:true,kantoBlaineDeparture:true,door:portalIdentity(pair[0]),entry:portalIdentity(pair[1]),legs,...(proof?{proof}:{})};
  }catch{return null}
 }
 async function planKantoBlaineApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal;if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets?.kantoBlaineApproach!==true||targets.prior||targets.lookupOnly||g?.kind!=='trainers'||g.id!==blaineId||g.area!=='Cinnabar Island'||g.region!=='Kanto'||g.section!==blaineGymId||g.key!=='object7'||referenceGroup(directory,cinnabarIslandId)?.name!=='Cinnabar Island'||referenceGroup(directory,'1_59')?.name!=='Pokémon Mansion'||referenceGroup(directory,blaineGymId)?.name!=='Cinnabar Gym'||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [town,mansion,gym]=await Promise.all([cinnabarIslandId,'1_59',blaineGymId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;const home=kantoCinnabarMansionDoor(town,mansion,directory,warpMatcher),pair=kantoBlaineGymDoor(town,gym,directory,warpMatcher),leader=matcher(g,blaineGymId,gym?.markers);if(!home)return null;const verified=pair&&leader?.key==='object7'&&leader.graphics===86&&leader.x===5&&leader.z===4&&leader.referenceTrainer===true&&leader.trainerId===blaineId;
   return {release,from:cinnabarIslandId,to:verified?blaineGymId:cinnabarIslandId,rooms:[{section:cinnabarIslandId,walkSupported:false},...(verified?[{section:blaineGymId,walkSupported:false}]:[])],partial:true,kantoBlaineApproach:true,home:portalIdentity(home[0]),...(verified?{door:portalIdentity(pair[0]),entry:portalIdentity(pair[1])}:{})};
  }catch{return null}
 }
 function kantoCinnabarMansionDoor(town,mansion,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){return coastalGatePair(town,mansion,directory,cinnabarIslandId,'1_59',['w0',8,3],['w1',8,33],matcher);}
 function kantoCinnabarShoreProof(town,z,door){
  const mesh=nativeSurfaceGrid(town,24,20);if(!mesh||!Number.isInteger(z)||z<0||z>=20||mesh.clear[z*24+23]!==1||door?.key!=='w0'||door.x!==8||door.z!==3||String(door.target)!=='1_59'||JSON.stringify(door.arrival)!=='[8,33]'||!unconditionalGuideDoor(door))return null;
  const land=surfaceFlood(mesh,3,surfaceNeighbors(mesh,3*24+8)),water=surfaceFlood(mesh,1,[z*24+23]);let best=null;
  for(let i=0;i<land.dist.length;i++){if(land.dist[i]<0)continue;for(const j of surfaceNeighbors(mesh,i)){if(water.dist[j]<0)continue;const cost=land.dist[i]+water.dist[j];if(!best||cost<best.cost||(cost===best.cost&&(i<best.land||i===best.land&&j<best.water)))best={cost,land:i,water:j,landPoints:land.points(i).reverse(),waterPoints:water.points(j)};}}
  return best?{...best,landTile:[best.land%24,Math.floor(best.land/24)],waterTile:[best.water%24,Math.floor(best.water/24)]}:null;
 }
 async function planKantoCinnabarMansionApproach({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  const g=targets?.goal,m=targets?.mansion;if(targets?.kantoCinnabarMansionApproach!==true||targets.prior||targets.lookupOnly||g?.region!=='Kanto'||g.area!=='Cinnabar Island'||g.routeId!=='kanto:cinnabar-island'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:pokemon-mansion'||g.section!==cinnabarIslandId||m?.section!==cinnabarIslandId||m.goal?.key!=='w0'||m.goal.x!==8||m.goal.z!==3||m.goal.target!=='1_59'||referenceGroup(directory,'1_59')?.name!=='Pokémon Mansion'||signal?.aborted||!warpMatcher)return null;
  try{const prior=await planKantoSeafoamWest({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 20',routeId:'kanto:route-20',kind:'boundary-reference',id:'handoff:kanto:cinnabar-island',section:route20Id},prior:null,caveExit:targets.caveExit,kantoSeafoamWest:true},signal,warpMatcher}),[town,mansion]=await Promise.all([cinnabarIslandId,'1_59'].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted||!prior)return null;
   const pair=kantoCinnabarMansionDoor(town,mansion,directory,warpMatcher),z=prior.proof?.boundaryZ,proof=pair&&kantoCinnabarShoreProof(town,z,pair[0]);return {release,from:cinnabarIslandId,to:cinnabarIslandId,rooms:[{section:cinnabarIslandId,walkSupported:false}],partial:true,kantoCinnabarMansionApproach:true,boundaryZ:z,...(pair?{door:portalIdentity(pair[0])}:{}),...(proof?{proof}:{})};
  }catch{return null}
 }
 function kantoSeafoamWestDoor(road,cave,directory,matcher=root.V5MapNpcCard?.guideWarpMarker){return coastalGatePair(road,cave,directory,route20Id,seafoam1FId,['w0',60,8],['w3',6,21],matcher);}
 function kantoSeafoamWestSurfProof(section,entry,town){
  const mesh=nativeSurfaceGrid(section,120,20),b=billBorderGrid(town,24,20);if(!mesh||!b||entry?.key!=='w0'||entry.x!==60||entry.z!==8||String(entry.target)!==seafoam1FId||JSON.stringify(entry.arrival)!=='[6,21]'||!unconditionalGuideDoor(entry))return null;
  const starts=surfaceNeighbors(mesh,8*120+60).filter(i=>mesh.clear[i]===3),land=surfaceFlood(mesh,3,starts),exits=Array.from({length:20},(_,z)=>z).filter(z=>mesh.clear[z*120]===1&&b[z*24+23]===1&&billBorderClear(town,23,z)).map(z=>z*120),anchors=[['object0',8,11,44,'npc:kanto:route-20:swimmer-melissa'],['object4',23,10,43,'npc:kanto:route-20:swimmer-dean']],proof=surfaceToShore(section,mesh,land,anchors,exits);
  return proof?{...proof,landTile:[proof.land%120,Math.floor(proof.land/120)],waterTile:[proof.water%120,Math.floor(proof.water/120)],boundaryZ:Math.floor(proof.waterPoints.at(-1)[1])}:null;
 }
 function kantoSeafoamWestScope(region,release,directory,targets){const g=targets?.goal,p=targets?.caveExit;
  return region==='BPRE'&&/^[a-f0-9]{64}$/.test(release)&&directory?.unit===1&&targets?.kantoSeafoamWest===true&&!targets.prior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 20'&&g.routeId==='kanto:route-20'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:cinnabar-island'&&g.section===route20Id&&p?.region==='Kanto'&&p.area==='Seafoam Islands'&&p.kind==='exits'&&p.id==='kanto-seafoam-cross'&&p.section===seafoam1FId&&p.goal?.key==='w3'&&p.goal.x===6&&p.goal.z===21&&p.goal.target===route20Id&&directory.names[route20Id]==='Route 20'&&directory.names[cinnabarIslandId]==='Cinnabar Island'&&referenceGroup(directory,route20Id)?.name==='Route 20'&&referenceGroup(directory,cinnabarIslandId)?.name==='Cinnabar Island'&&referenceGroup(directory,seafoam1FId)?.name==='Seafoam Islands';
 }
 async function planKantoSeafoamWest({client,region,release,directory,targets,signal,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSeafoamWestScope(region,release,directory,targets)||signal?.aborted||!warpMatcher)return null;
  try{const [road,cave,town]=await Promise.all([route20Id,seafoam1FId,cinnabarIslandId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;
   const pair=kantoSeafoamWestDoor(road,cave,directory,warpMatcher);if(!pair)return null;
   const proof=kantoSeafoamWestSurfProof(road,pair[0],town);return {release,from:route20Id,to:route20Id,rooms:[{section:route20Id,walkSupported:false}],partial:true,kantoSeafoamWest:true,landing:portalIdentity(pair[0]),...(proof?{proof}:{})};
  }catch{return null}
 }
 function kantoSeafoamBoulderApproach(section,entry){
  const mesh=nativeSurfaceGrid(section,38,24);if(!mesh||entry?.key!=='w4'||entry.x!==32||entry.z!==21||String(entry.target)!==route20Id||JSON.stringify(entry.arrival)!=='[72,14]'||!unconditionalGuideDoor(entry))return null;
  const originals=[['object0',22,12],['object1',32,9]].map(([key,x,z])=>{const hits=section.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&m.type==='object'&&m.graphics===97&&m.x===x&&m.z===z&&coveredOriginalTile(section,x,z)?m:null;});
  if(originals.some(m=>!m))return null;
  const start=surfaceNeighbors(mesh,21*38+32).filter(i=>mesh.clear[i]===3),land=surfaceFlood(mesh,3,start),b=originals[1];
  const stops=surfaceNeighbors(mesh,b.z*38+b.x).filter(i=>land.dist[i]>=0).sort((a,b)=>land.dist[a]-land.dist[b]||a-b);
  if(!stops.length)return {boulder:{key:b.key,x:b.x,z:b.z},points:null};
  return {boulder:{key:b.key,x:b.x,z:b.z},points:land.points(stops[0])};
 }
 // Original east-side falls. B3F landing metadata intentionally points
 // back to B2F w8, not w10. Never treat the landing as a climb or a ladder.
 const seafoamEastDrops=Object.freeze([
  {from:'1_83',to:'1_84',hole:['w6',30,8,10],landing:['w10',29,8,6],back:[30,8],floor:'B1F'},
  {from:'1_84',to:'1_85',hole:['w8',28,8,8],landing:['w8',29,8,8],back:[28,8],floor:'B2F'},
  {from:'1_85',to:'1_86',hole:['w10',27,8,6],landing:['w6',24,9,8],back:[29,8],floor:'B3F'}
 ]);
 function seafoamDropMarkers(section,directory,sourceId,otherId,spec,arrival){
  if(section?.complete_terrain!==true||!Array.isArray(section.markers)||referenceGroup(directory,sourceId)?.name!=='Seafoam Islands'||referenceGroup(directory,otherId)?.name!=='Seafoam Islands')return null;
  const [key,x,z,targetWarp]=spec,hits=section.markers.filter(m=>m.key===key),m=hits[0];
  return hits.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===x&&m.z===z&&String(m.target)===otherId&&String(m.target_warp)===String(targetWarp)&&JSON.stringify(m.arrival)===JSON.stringify(arrival)&&m.referenceMapOnly!==true&&coveredOriginalTile(section,x,z)&&section.markers.filter(n=>n.type==='warp'&&n.x===x&&n.z===z).length===1&&warpHitBox(m,section,directory.names,1)?m:null;
 }
 function kantoSeafoamDropReference(section,below,directory,index){const spec=seafoamEastDrops[index];if(!spec)return null;
  const a=seafoamDropMarkers(section,directory,spec.from,spec.to,spec.hole,spec.landing.slice(1,3)),b=seafoamDropMarkers(below,directory,spec.to,spec.from,spec.landing,spec.back);
  return a&&b?{index,from:spec.from,to:spec.to,floor:spec.floor,hole:{key:a.key,x:a.x,z:a.z},landing:{key:b.key,x:b.x,z:b.z}}:null;
 }
 function kantoSeafoamEastScope(region,release,directory,targets){const g=targets?.goal;
  return targets?.kantoSeafoamEast===true&&!targets.prior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Seafoam Islands'&&g.routeId==='kanto:seafoam-islands'&&g.kind==='boundary-reference'&&g.id==='kanto-seafoam-cross'&&g.section===seafoam1FId&&kantoSabrinaRoute20Scope(region,release,directory,{goal:{region:'Kanto',area:'Route 20',routeId:'kanto:route-20',kind:'boundary-reference',id:'handoff:kanto:seafoam-islands',section:route20Id},prior:null,teaPrior:targets.teaPrior,snorlaxPrior:targets.snorlaxPrior,kantoSabrinaRoute20Seafoam:true});
 }
 async function planKantoSeafoamEast({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSeafoamEastScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [road,cave]=await Promise.all([route20Id,seafoam1FId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;
   const pair=kantoRoute20SeafoamDoor(road,cave,directory,warpMatcher);if(!pair)return null;
   const proof=kantoSeafoamBoulderApproach(cave,pair[1]),lower=await Promise.all(seafoamEastDrops.map(d=>client.section(region,d.to,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;
   const floors=[cave,...lower],drops=[];for(let i=0;i<seafoamEastDrops.length;i++){const drop=kantoSeafoamDropReference(floors[i],floors[i+1],directory,i);if(!drop)break;drops.push(drop);}
   return {release,from:seafoam1FId,to:seafoam1FId,rooms:[{section:seafoam1FId,walkSupported:false}],partial:true,kantoSeafoamEast:true,landing:portalIdentity(pair[1]),drops,...(proof?{proof}:{})};
  }catch{return null}
 }
 function kantoRoute20SeafoamProof(section,z,door){
  const mesh=nativeSurfaceGrid(section,120,20);if(!mesh||!Number.isInteger(z)||z<0||z>=20||mesh.clear[z*120+119]!==1||door?.key!=='w1'||door.x!==72||door.z!==14||String(door.target)!==seafoam1FId||JSON.stringify(door.arrival)!=='[32,21]'||!unconditionalGuideDoor(door))return null;
  const starts=surfaceNeighbors(mesh,14*120+72).filter(i=>mesh.clear[i]===3),land=surfaceFlood(mesh,3,starts),anchors=[['object6',111,9,43,'npc:kanto:route-20:swimmer-barry'],['object7',106,11,43,'npc:kanto:route-20:swimmer-darrin']],proof=surfaceToShore(section,mesh,land,anchors,[z*120+119]);if(!proof)return null;
  return {...proof,landTile:[proof.land%120,Math.floor(proof.land/120)],waterTile:[proof.water%120,Math.floor(proof.water/120)],landPoints:proof.landPoints.reverse(),waterPoints:proof.waterPoints.reverse()};
 }
 function kantoSabrinaRoute20Scope(region,release,directory,targets){const g=targets?.goal;
  return targets?.kantoSabrinaRoute20Seafoam===true&&!targets.prior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 20'&&g.routeId==='kanto:route-20'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:seafoam-islands'&&g.section===route20Id&&referenceGroup(directory,seafoam1FId)?.name==='Seafoam Islands'&&kantoSabrinaRoute19Scope(region,release,directory,{goal:{region:'Kanto',area:'Route 19',routeId:'kanto:route-19',kind:'boundary-reference',id:'handoff:kanto:route-20',section:route19Id},prior:null,teaPrior:targets.teaPrior,snorlaxPrior:targets.snorlaxPrior,kantoSabrinaRoute19Surf:true});
 }
 async function planKantoSabrinaRoute20Seafoam({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSabrinaRoute20Scope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const prior=await planKantoSabrinaRoute19Surf({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 19',routeId:'kanto:route-19',kind:'boundary-reference',id:'handoff:kanto:route-20',section:route19Id},prior:null,teaPrior:targets.teaPrior,snorlaxPrior:targets.snorlaxPrior,kantoSabrinaRoute19Surf:true},signal,matcher,warpMatcher}),[road,cave]=await Promise.all([route20Id,seafoam1FId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted||!prior)return null;
   const pair=kantoRoute20SeafoamDoor(road,cave,directory,warpMatcher),z=prior.proof?prior.proof.boundaryZ-40:undefined,proof=pair&&kantoRoute20SeafoamProof(road,z,pair[0]);
   return {release,from:route20Id,to:route20Id,rooms:[{section:route20Id,walkSupported:false}],partial:true,kantoSabrinaRoute20Seafoam:true,boundaryZ:z,...(pair?{door:portalIdentity(pair[0]),landing:portalIdentity(pair[1])}:{}),...(proof?{proof}:{})};
  }catch{return null}
 }
 function kantoSabrinaRoute19Scope(region,release,directory,targets){const g=targets?.goal;
  return targets?.kantoSabrinaRoute19Surf===true&&!targets.prior&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Route 19'&&g.routeId==='kanto:route-19'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-20'&&g.section===route19Id&&directory.names[route20Id]==='Route 20'&&referenceGroup(directory,route20Id)?.name==='Route 20'&&kantoSabrinaFuchsiaScope(region,release,directory,{goal:{region:'Kanto',area:'Fuchsia City',routeId:'kanto:fuchsia-city',kind:'boundary-reference',id:'handoff:kanto:route-19',section:coastFuchsiaId},prior:null,teaPrior:targets.teaPrior,snorlaxPrior:targets.snorlaxPrior,coastIndex:5,kantoSabrinaFuchsiaSouth:true});
 }
 async function planKantoSabrinaRoute19Surf({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSabrinaRoute19Scope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const prior=await planKantoSabrinaFuchsiaSouth({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Fuchsia City',routeId:'kanto:fuchsia-city',kind:'boundary-reference',id:'handoff:kanto:route-19',section:coastFuchsiaId},prior:null,teaPrior:targets.teaPrior,snorlaxPrior:targets.snorlaxPrior,coastIndex:5,kantoSabrinaFuchsiaSouth:true},signal,matcher,warpMatcher}),[town,road,next]=await Promise.all([coastFuchsiaId,route19Id,route20Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted||!prior)return null;
   const last=kantoFuchsiaSouthWalk(town,prior.boundaryZ,prior.candidates),x=last?last.x-12:undefined,proof=kantoRoute19SurfProof(road,x,next);
   return {release,from:route19Id,to:route19Id,rooms:[{section:route19Id,walkSupported:false}],partial:true,kantoSabrinaRoute19Surf:true,boundaryX:x,...(proof?{proof}: {})};
  }catch{return null}
 }
 function kantoSabrinaFuchsiaScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoSabrinaFuchsiaSouth===true&&!targets.prior&&!targets.lookupOnly&&targets.coastIndex===5&&g?.region==='Kanto'&&g.area==='Fuchsia City'&&g.routeId==='kanto:fuchsia-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-19'&&g.section===coastFuchsiaId&&directory.names[coastFuchsiaId]==='Fuchsia City'&&referenceGroup(directory,coastFuchsiaId)?.name==='Fuchsia City'&&directory.names[route19Id]==='Route 19'&&referenceGroup(directory,route19Id)?.name==='Route 19'&&kantoSabrinaCoastForwardScope(region,release,directory,{goal:{region:'Kanto',area:'Route 15',routeId:'kanto:route-15',kind:'boundary-reference',id:'handoff:kanto:fuchsia-city',section:route15Id},prior:null,teaPrior:targets.teaPrior,snorlaxPrior:targets.snorlaxPrior,coastIndex:4,kantoSabrinaCoastForward:true});
 }
 function kantoFuchsiaSouthCandidates(town,road){
  const a=billBorderGrid(town,48,40),b=billBorderGrid(road,24,60);return a&&b?Array.from({length:24},(_,x)=>x+12).filter(x=>a[39*48+x]>0&&a[39*48+x]===b[x-12]&&billBorderClear(town,x,39)&&billBorderClear(road,x-12,0)):[];
 }
 function kantoFuchsiaSouthWalk(town,z,candidates){
  if(!billBorderGrid(town,48,40)||!Number.isInteger(z)||z<10||z>=30||!billBorderClear(town,47,z)||!Array.isArray(candidates))return null;
  return candidates.filter(x=>Number.isInteger(x)&&x>=12&&x<36&&billBorderClear(town,x,39)).map(x=>({x,points:referenceWalkBetween(town,1,{key:'fuchsia-return-east-'+z,x:47,z},{key:'fuchsia-south-beach-'+x,x,z:39},true,false,true,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x)[0]||null;
 }
 async function planKantoSabrinaFuchsiaSouth({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSabrinaFuchsiaScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const prior=await planKantoSabrinaCoastForward({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 15',routeId:'kanto:route-15',kind:'boundary-reference',id:'handoff:kanto:fuchsia-city',section:route15Id},prior:null,teaPrior:targets.teaPrior,snorlaxPrior:targets.snorlaxPrior,coastIndex:4,kantoSabrinaCoastForward:true},signal,matcher,warpMatcher}),[road15,town,beach]=await Promise.all([route15Id,coastFuchsiaId,route19Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted||!prior)return null;
   const last=prior.rooms.at(-1),entry=last?.phase==='west'&&last.entry&&warpMatcher(last.entry,road15?.markers),next=entry&&kantoRoute15WestWalk(road15,entry,prior.candidates);
   return {release,from:coastFuchsiaId,to:coastFuchsiaId,rooms:[{section:coastFuchsiaId,walkSupported:false}],partial:true,kantoSabrinaFuchsiaSouth:true,boundaryZ:next?next.z+10:undefined,candidates:kantoFuchsiaSouthCandidates(town,beach)};
  }catch{return null}
 }
 function kantoSabrinaCoastForwardScope(region,release,directory,targets){
  const g=targets?.goal,n=targets?.coastIndex;
  if(!targets?.kantoSabrinaCoastForward||targets.lookupOnly||targets.prior||![2,3,4].includes(n)||!kantoSabrinaRoute12Scope(region,release,directory,{goal:{region:'Kanto',area:'Route 12',routeId:'kanto:route-12',kind:'boundary-reference',id:'handoff:kanto:route-13',section:fujiRoute12Id},prior:null,teaPrior:targets.teaPrior,snorlaxPrior:targets.snorlaxPrior,hasPrior:true,kantoSabrinaRoute12South:true}))return false;
  const mapped={goal:g,prior:null,hasPrior:false,snorlaxPrior:targets.snorlaxPrior};
  return n===2?kantoRoute13WestScope(region,release,directory,{...mapped,kantoRoute13West:true}):n===3?kantoRoute14WestScope(region,release,directory,{...mapped,kantoRoute14West:true}):kantoRoute15ApproachScope(region,release,directory,{...mapped,kantoRoute15Approach:true});
 }
 // Carry the exact gate-to-coast boundary, rather than reusing the old
 // encounter position. Existing later coastal geometry is shared unchanged.
 async function planKantoSabrinaCoastForward({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSabrinaCoastForwardScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const n=targets.coastIndex,sourcePlan=await planKantoSabrinaRoute12South({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 12',routeId:'kanto:route-12',kind:'boundary-reference',id:'handoff:kanto:route-13',section:fujiRoute12Id},prior:null,teaPrior:targets.teaPrior,snorlaxPrior:targets.snorlaxPrior,hasPrior:true,kantoSabrinaRoute12South:true},signal,matcher,warpMatcher});
   const [coast,road13,road14,road15,gate,town]=await Promise.all([fujiRoute12Id,route13Id,route14Id,route15Id,route15Gate,coastFuchsiaId].map((id,i)=>i>=3&&n===2||i>=4&&n===3?null:client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted||!sourcePlan)return null;
   const last=sourcePlan.rooms.at(-1),entry=last?.phase==='south'&&last.entry&&warpMatcher(last.entry,coast?.markers),source=entry&&kantoSabrinaRoute12SouthWalk(coast,entry,targets.snorlaxPrior,sourcePlan.candidates,matcher),x=source?source.x+48:undefined;
   if(n===2)return {release,from:route13Id,to:route13Id,rooms:[{section:route13Id,walkSupported:false}],partial:true,kantoRoute13West:true,boundaryX:x,candidates:kantoRoute13WestCandidates(road13,road14)};
   const west13=source&&kantoRoute13WestWalk(road13,x,kantoRoute13WestCandidates(road13,road14));
   if(n===3)return {release,from:route14Id,to:route14Id,rooms:[{section:route14Id,walkSupported:false}],partial:true,kantoRoute14West:true,boundaryZ:west13?.z,candidates:kantoRoute14WestCandidates(road14,road15)};
   const west14=west13&&kantoRoute14WestWalk(road14,west13.z,kantoRoute14WestCandidates(road14,road15)),east=coastalGatePair(road15,gate,directory,route15Id,route15Gate,['w1',16,11],['w2',11,6],warpMatcher),west=coastalGatePair(road15,gate,directory,route15Id,route15Gate,['w0',9,11],['w0',1,6],warpMatcher);
   const rooms=[{section:route15Id,phase:'east',...(east?{exit:portalIdentity(east[0]),next:route15Gate}:{}),walkSupported:false}];if(east)rooms.push({section:route15Gate,phase:'gate',incomingSection:route15Id,incomingPortal:portalIdentity(east[0]),entry:portalIdentity(east[1]),...(west?{exit:portalIdentity(west[1]),next:route15Id}:{}),walkSupported:!!west&&!!guideReferenceWalk(gate,1,east[1],west[1],{portalEndpoints:true})});if(east&&west)rooms.push({section:route15Id,phase:'west',incomingSection:route15Gate,incomingPortal:portalIdentity(west[1]),entry:portalIdentity(west[0]),walkSupported:false});
   return {release,from:route15Id,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoRoute15Approach:true,boundaryZ:west14?west14.z-40:undefined,candidates:kantoRoute15WestCandidates(road15,town)};
  }catch{return null}
 }
 function kantoSabrinaRoute12Scope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.snorlaxPrior;
  return targets?.kantoSabrinaRoute12South===true&&targets.hasPrior===true&&!targets.lookupOnly&&!targets.prior&&g?.region==='Kanto'&&g.area==='Route 12'&&g.routeId==='kanto:route-12'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-13'&&g.section===fujiRoute12Id&&kantoRoute12SouthScope(region,release,directory,{goal:g,prior:p,hasPrior:true,kantoRoute12SouthDeparture:true})&&kantoSabrinaLavenderScope(region,release,directory,{goal:{region:'Kanto',area:'Lavender Town',routeId:'kanto:lavender-town',kind:'boundary-reference',id:'handoff:kanto:route-12',section:lavenderId},prior:null,teaPrior:targets.teaPrior,kantoSabrinaLavenderSouth:true})&&referenceGroup(directory,fujiRoute12Gate)?.name==='Route 12';
 }
 function kantoSabrinaRoute12SouthWalk(section,entry,prior,candidates,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const proof=kantoRoute12ClearedProof(section,prior,matcher);
  if(!proof||!Array.isArray(candidates)||entry?.key!=='w3'||entry.x!==14||entry.z!==21||String(entry.target)!==fujiRoute12Gate||JSON.stringify(entry.arrival)!=='[5,11]'||!unconditionalGuideDoor(entry))return null;
  const after={...section,markers:section.markers.filter(m=>m!==proof.actor&&m!==proof.hidden)};
  return candidates.filter(x=>Number.isInteger(x)&&x>=0&&x<24&&billBorderClear(after,x,119)).map(x=>({x,points:referenceWalkBetween(after,1,entry,{key:'route12-sabrina-south-'+x,x,z:119},true,false,true)})).filter(v=>v.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x)[0]||null;
 }
 async function planKantoSabrinaRoute12South({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSabrinaRoute12Scope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{
   const prior=await planKantoSabrinaLavenderSouth({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Lavender Town',routeId:'kanto:lavender-town',kind:'boundary-reference',id:'handoff:kanto:route-12',section:lavenderId},prior:null,teaPrior:targets.teaPrior,kantoSabrinaLavenderSouth:true},signal,matcher,warpMatcher}),[town,route,gate,next]=await Promise.all([lavenderId,fujiRoute12Id,fujiRoute12Gate,route13Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted||!prior||!kantoRoute12ClearedProof(route,targets.snorlaxPrior,matcher))return null;
   const incoming=kantoSabrinaLavenderSouthWalk(town,prior.boundaryZ,prior.candidates),south=route12GatePair(route,gate,directory,['w3',14,21],['w2',5,11],warpMatcher),northPairs=[route12GatePair(route,gate,directory,['w1',14,15],['w0',5,1],warpMatcher),route12GatePair(route,gate,directory,['w2',15,15],['w1',6,1],warpMatcher)].filter(Boolean);
   const options=northPairs.map(pair=>({pair,north:incoming&&kantoRoute12NorthWalk(route,incoming.x,pair[0]),inside:south&&guideReferenceWalk(gate,1,pair[1],south[1],{portalEndpoints:true})})).sort((a,b)=>Number(!!b.north&&!!b.inside)-Number(!!a.north&&!!a.inside)||Number(!!b.north)-Number(!!a.north)||(a.north?.length||9999)-(b.north?.length||9999));
   const picked=options[0],rooms=[{section:fujiRoute12Id,phase:'north',...(picked?{exit:portalIdentity(picked.pair[0]),next:fujiRoute12Gate}:{}),walkSupported:false}];
   if(picked)rooms.push({section:fujiRoute12Gate,phase:'gate',incomingSection:fujiRoute12Id,incomingPortal:portalIdentity(picked.pair[0]),entry:portalIdentity(picked.pair[1]),...(south?{exit:portalIdentity(south[1]),next:fujiRoute12Id}:{}),walkSupported:!!picked.inside});
   if(picked&&south)rooms.push({section:fujiRoute12Id,phase:'south',incomingSection:fujiRoute12Gate,incomingPortal:portalIdentity(south[1]),entry:portalIdentity(south[0]),walkSupported:false});
   return {release,from:fujiRoute12Id,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoSabrinaRoute12South:true,boundaryX:incoming?.x,candidates:directory.names[route13Id]==='Route 13'?kantoRoute12SouthCandidates(route,next):[]};
  }catch{return null}
 }
 function kantoSabrinaLavenderScope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoSabrinaLavenderSouth===true&&!targets.lookupOnly&&!targets.prior&&g?.region==='Kanto'&&g.area==='Lavender Town'&&g.routeId==='kanto:lavender-town'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-12'&&g.section===lavenderId&&kantoSabrinaRoute8Scope(region,release,directory,{goal:{region:'Kanto',area:'Route 8',routeId:'kanto:route-8',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:route8TeaGate},prior:null,teaPrior:targets.teaPrior,hasPrior:true,kantoSabrinaRoute8Return:true})&&directory.names[lavenderId]==='Lavender Town'&&referenceGroup(directory,lavenderId)?.name==='Lavender Town'&&directory.names[fujiRoute12Id]==='Route 12';
 }
 function kantoSabrinaLavenderSouthWalk(town,z,candidates){
  if(!billBorderGrid(town,24,20)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(town,0,z)||!Array.isArray(candidates))return null;
  return candidates.filter(x=>Number.isInteger(x)&&x>=0&&x<24&&billBorderClear(town,x,19)).map(x=>({x,points:referenceWalkBetween(town,1,{key:'lavender-post-sabrina-west-'+z,x:0,z},{key:'lavender-post-sabrina-south-'+x,x,z:19},true,false,true,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x)[0]||null;
 }
 async function planKantoSabrinaLavenderSouth({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSabrinaLavenderScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const prior=await planKantoSabrinaRoute8Return({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 8',routeId:'kanto:route-8',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:route8TeaGate},prior:null,teaPrior:targets.teaPrior,hasPrior:true,kantoSabrinaRoute8Return:true},signal,matcher,warpMatcher}),[road,town,coast]=await Promise.all([route8Id,lavenderId,fujiRoute12Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted||!prior)return null;
   const last=prior.rooms.at(-1),entry=last?.phase==='road'&&last.entry&&warpMatcher(last.entry,road?.markers),next=entry&&kantoRoute8FromTeaGateWalk(road,entry,prior.candidates);
   return {release,from:lavenderId,to:lavenderId,rooms:[{section:lavenderId,walkSupported:false}],partial:true,kantoSabrinaLavenderSouth:true,...(next?{boundaryZ:next.z}:{}),candidates:kantoFujiSouthCandidates(town,coast)};
  }catch{return null}
 }
 function kantoSabrinaRoute8Scope(region,release,directory,targets){
  const g=targets?.goal;
  return targets?.kantoSabrinaRoute8Return===true&&targets.hasPrior===true&&!targets.lookupOnly&&!targets.prior&&g?.region==='Kanto'&&g.area==='Route 8'&&g.routeId==='kanto:route-8'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:lavender-town'&&g.section===route8TeaGate&&kantoRoute8TeaDepartureScope(region,release,directory,{goal:{region:'Kanto',area:'Route 8',routeId:'kanto:route-8',kind:'boundary-reference',id:'handoff:kanto:saffron-city',section:route8TeaGate},prior:targets.teaPrior,hasPrior:true,kantoRoute8TeaDeparture:true})&&directory.names[route8Id]==='Route 8'&&referenceGroup(directory,route8Id)?.name==='Route 8';
 }
 function kantoRoute8FromTeaGateWalk(road,entry,candidates){
  if(!billBorderGrid(road,72,20)||entry?.key!=='w1'||entry.x!==7||entry.z!==10||String(entry.target)!==route8TeaGate||JSON.stringify(entry.arrival)!=='[11,5]'||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=0&&z<20&&billBorderClear(road,71,z)).map(z=>({z,walk:referenceWalkBetween(road,1,entry,{key:'route8-sabrina-east-'+z,x:71,z},true,false,true)})).filter(r=>r.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.z-b.z)[0]||null;
 }
 async function planKantoSabrinaRoute8Return({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSabrinaRoute8Scope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [city,gate,road,town]=await Promise.all([saffronCityId,route8TeaGate,route8Id,lavenderId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted||!kantoTeaGuardActor(gate,targets.teaPrior,matcher))return null;
   const from=coastalGatePair(city,gate,directory,saffronCityId,route8TeaGate,['w10',58,27],['w1',1,5],warpMatcher),to=coastalGatePair(gate,road,directory,route8TeaGate,route8Id,['w2',11,5],['w1',7,10],warpMatcher);if(!from)return null;
   const rooms=[{section:route8TeaGate,phase:'gate',entry:portalIdentity(from[1]),...(to?{exit:portalIdentity(to[0]),next:route8Id}:{}),walkSupported:false}];if(to)rooms.push({section:route8Id,phase:'road',entry:portalIdentity(to[1]),incomingSection:route8TeaGate,incomingPortal:portalIdentity(to[0]),walkSupported:false});
   return {release,from:route8TeaGate,to:rooms.at(-1).section,rooms,ordered:true,partial:true,kantoSabrinaRoute8Return:true,candidates:directory.names[lavenderId]==='Lavender Town'?kantoRoute8EastCandidates(road,town):[]};
  }catch{return null}
 }
 function kantoSabrinaDepartureScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior;
  return targets?.kantoSabrinaDeparture===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Saffron City'&&g.routeId==='kanto:saffron-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-8'&&g.section===saffronGymId&&kantoSaffronGymScope(region,release,directory,{goal:p,prior:null,hasPrior:false,kantoSaffronGymArrival:true})&&referenceGroup(directory,route8TeaGate)?.name==='Route 8';
 }
 function kantoSaffronReversePuzzle(gym,entry,directory,prior,objectiveMatcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker){
  const forward=kantoSaffronGymPuzzle(gym,entry,directory,prior,objectiveMatcher,warpMatcher);if(!forward)return null;
  return [...forward].reverse().map((leg,i)=>{const previous=forward[forward.length-2-i];return {from:leg.exit||leg.front,exit:leg.from,arrival:previous?.exit||null,points:[...leg.points].reverse()};});
 }
 async function planKantoSabrinaDeparture({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSabrinaDepartureScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [gym,city,gate]=await Promise.all([saffronGymId,saffronCityId,route8TeaGate].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;
   const doors=kantoSaffronGymDoor(city,gym,directory,warpMatcher),east=coastalGatePair(city,gate,directory,saffronCityId,route8TeaGate,['w10',58,27],['w1',1,5],warpMatcher);
   if(!doors||!kantoSaffronReversePuzzle(gym,doors[1],directory,targets.prior,matcher,warpMatcher))return null;
   return {release,from:saffronGymId,to:saffronGymId,rooms:[{section:saffronGymId,walkSupported:false}],partial:true,kantoSabrinaDeparture:true,gymEntrance:portalIdentity(doors[1]),streetDoor:portalIdentity(doors[0]),eastGate:east?portalIdentity(east[0]):null};
  }catch{return null}
 }
 function kantoSilphExitScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior,b=targets?.boss;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoSilphExit===true&&targets.hasPrior===true&&!targets.lookupOnly&&g?.region==='Kanto'&&g.area==='Silph Co.'&&g.routeId==='kanto:silph-co'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:saffron-city'&&g.section===silph11FId&&p?.region==='Kanto'&&p.area===g.area&&p.section===silph11FId&&p.expected==='interaction'&&((p.kind==='items'&&p.id==='11f-master-ball'&&p.key==='object0')||(p.kind==='trainers'&&p.id===silphGiovanniTrainer&&p.key==='object2'))&&b?.region==='Kanto'&&b.area===g.area&&b.kind==='trainers'&&b.id===silphGiovanniTrainer&&b.section===silph11FId&&b.key==='object2'&&b.expected==='interaction'&&directory.names[silph11FId]==='Silph Co. · 11F'&&directory.names[silphLobbyId]==='Silph Co. · 1F'&&[silph11FId,silphLobbyId,silphLiftId].every(id=>referenceGroup(directory,id)?.name==='Silph Co.')&&directory.names[saffronCityId]==='Saffron City';
 }
 function kantoSilphExitWalk(section,targets,lift,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const actors=kantoSilph11FClearedActors(section,targets.boss,matcher);if(!actors||!lift||lift.key!=='w2'||lift.x!==13||lift.z!==3||String(lift.target)!==silphLiftId)return null;
  const gift=targets.prior.kind==='items',president=gift&&kantoSilphPresidentActor(section,targets.prior,matcher);
  if(gift&&!president)return null;
  const specs=[['background0',5,16],['background1',5,17],['background2',6,16],['background3',6,17]];
  if(!specs.every(([key,x,z])=>{const hits=section.markers.filter(m=>m.key===key),m=hits[0];return hits.length===1&&m.type==='background'&&m.x===x&&m.z===z&&coveredOriginalTile(section,x,z)})||!coveredOriginalTriggerTiles(section,[[5,18],[6,18],...silphGiovanniTiles]))return null;
  const cleared={...section,markers:section.markers.filter(m=>!actors.includes(m))};
  const starts=gift?[[9,10]]:silphGiovanniTiles;
  const inside=gift?starts.flatMap(([x,z])=>silphGiovanniTiles.map(([tx,tz])=>({x:tx,z:tz,points:referenceWalkBetween(cleared,1,{key:'silph-president-exit',x,z},{key:'silph-inside-door-'+tx,x:tx,z:tz},true,false,true,true)}))).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x)[0]||null:null;
  const outside=[5,6].map(x=>({x,z:18,points:referenceWalkBetween(cleared,1,{key:'silph-outside-door-'+x,x,z:18},lift,true,false,false,true)})).filter(w=>w.points?.length>1).sort((a,b)=>a.points.length-b.points.length||a.x-b.x)[0]||null;
  return {actors,specs,starts,inside,outside,gift};
 }
 async function planKantoSilphExit({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoSilphExitScope(region,release,directory,targets)||signal?.aborted||!matcher||!warpMatcher)return null;
  try{const [eleven,lobby,city]=await Promise.all([silph11FId,silphLobbyId,saffronCityId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));if(signal?.aborted)return null;
   const lift=kantoSilphLiftDoor(eleven,directory,silph11FId),landing=kantoSilphLiftDoor(lobby,directory,silphLobbyId),exit=coastalGatePair(lobby,city,directory,silphLobbyId,saffronCityId,['w1',8,20],['w0',33,30],warpMatcher);
   if(!kantoSilphExitWalk(eleven,targets,lift,matcher)||!landing||!exit)return null;
   return {release,from:silph11FId,to:silph11FId,rooms:[{section:silph11FId,walkSupported:false}],partial:true,kantoSilphExit:true,liftDoor:portalIdentity(lift),landing:portalIdentity(landing),exit:portalIdentity(exit[0]),cityDoor:portalIdentity(exit[1])};
  }catch{return null}
 }
 async function planKantoSilphPresidentApproach({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  if(!kantoSilphPresidentScope(region,release,directory,targets)||signal?.aborted||!matcher)return null;
  try{const section=(await client.section(region,silph11FId,release,signal)).section;if(signal?.aborted||!kantoSilphPresidentWalk(section,targets.goal,targets.prior,matcher))return null;return {release,from:silph11FId,to:silph11FId,rooms:[{section:silph11FId,walkSupported:false}],partial:true,kantoSilphPresidentApproach:true};}catch{return null}
 }
 // West Underground Route 7–8 exit → Route 7 west boundary to Celadon.
 // Original Route7 24×20 / Celadon 60×40 with reciprocal -10/+10 offsets.
 const route7Id='3_25',route7TunnelRoom='1_33',celadonId='3_6';
 function kantoRoute7DepartureScope(region,release,directory,targets){
  const g=targets?.goal,p=targets?.route7Prior,a=p?.goal,b=p?.reciprocal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute7Departure===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Route 7'&&g.routeId==='kanto:route-7'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:celadon-city'&&g.section===route7Id&&p?.region==='Kanto'&&p.area==='Underground Route 7-8'&&p.kind==='exits'&&p.id==='handoff:kanto:route-7'&&p.section===route7TunnelRoom&&p.target===route7Id&&a?.key==='w1'&&a.x===6&&a.z===8&&String(a.target)===route7Id&&a.arrival?.[0]===7&&a.arrival?.[1]===14&&a.strictReciprocal===true&&b?.key==='w0'&&b.x===7&&b.z===14&&String(b.target)===route7TunnelRoom&&b.arrival?.[0]===6&&b.arrival?.[1]===8&&b.strictReciprocal===true&&directory.names?.[route7Id]==='Route 7'&&directory.names[route7TunnelRoom]==='Underground Path · West entrance'&&referenceGroup(directory,route7Id)?.name==='Route 7'&&referenceGroup(directory,route7TunnelRoom)?.name==='Underground Path';
 }
 function kantoRoute7WestWalk(route,entry,candidates){
  if(!billBorderGrid(route,24,20)||entry?.key!=='w0'||entry.x!==7||entry.z!==14||String(entry.target)!==route7TunnelRoom||entry.arrival?.[0]!==6||entry.arrival?.[1]!==8||!unconditionalGuideDoor(entry)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=0&&z<20&&billBorderClear(route,0,z)).map(z=>({z,walk:referenceWalkBetween(route,1,entry,{key:'route7-west-boundary-'+z,x:0,z},true,false,true)})).filter(r=>r.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.z-b.z)[0]||null;
 }
 async function planKantoRoute7Departure({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute7DepartureScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  try{
   const [room,route]=await Promise.all([route7TunnelRoom,route7Id].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));if(room.complete_terrain!==true||route.complete_terrain!==true)return null;
   const pair=reciprocalGuideDoors(room,route,route7TunnelRoom,route7Id,directory,1),p=targets.route7Prior;if(!pair||matcher(p.goal,room.markers)!==pair[0]||matcher(p.reciprocal,route.markers)!==pair[1]||signal?.aborted)return null;
   let west=[];
   if(directory.names[celadonId]==='Celadon City'&&referenceGroup(directory,celadonId)?.name==='Celadon City')try{const city=(await client.section(region,celadonId,release,signal)).section,a=billBorderGrid(route,24,20),b=billBorderGrid(city,60,40);if(a&&b)west=Array.from({length:20},(_,z)=>z).filter(z=>a[z*24]>0&&a[z*24]===b[(z+10)*60+59]&&billBorderClear(route,0,z)&&billBorderClear(city,59,z+10));}catch{/* Keep exact doorway without guessed west boundary. */}
   return signal?.aborted?null:{release,entry:portalIdentity(pair[1]),west};
  }catch{return null}
 }
 // Original Celadon east arrival from Route 7 → street Game Corner.
 // City w0(34,21) ↔ Game Corner w0(9,13), the LEFT tile of its three
 // exit apertures. No basement entry or poster switch is inferred.
 const celadonCornerId='10_14';
 function kantoCeladonCornerScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoCeladonCorner===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Celadon City'&&g.routeId==='kanto:celadon-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:rocket-game-corner'&&g.section===celadonId&&directory.names?.[celadonId]==='Celadon City'&&referenceGroup(directory,celadonId)?.name==='Celadon City';
 }
 function kantoCeladonCornerDoor(city,room,directory){
  if(city?.complete_terrain!==true||room?.complete_terrain!==true||!Array.isArray(city.markers)||!Array.isArray(room.markers))return null;
  const pair=reciprocalGuideDoors(city,room,celadonId,celadonCornerId,directory,1);
  if(!pair||pair[0].key!=='w0'||pair[0].x!==34||pair[0].z!==21||pair[1].key!=='w0'||pair[1].x!==9||pair[1].z!==13)return null;
  const aperture=room.markers.filter(m=>m.type==='warp'&&String(m.target)===celadonId);
  return aperture.length===3&&new Set(aperture.map(m=>m.key)).size===3&&aperture.every(m=>/^w[0-2]$/.test(m.key)&&m.x===9+Number(m.key[1])&&m.z===13&&m.status==='linked'&&oneTileDoor(m)&&m.arrival?.[0]===34&&m.arrival?.[1]===21&&warpHitBox(m,room,directory.names,1))?pair[0]:null;
 }
 function kantoCeladonCornerWalk(city,z,door){
  if(!billBorderGrid(city,60,40)||!Number.isInteger(z)||z<10||z>=30||!billBorderClear(city,59,z)||door?.key!=='w0'||door.x!==34||door.z!==21||String(door.target)!==celadonCornerId||door.arrival?.[0]!==9||door.arrival?.[1]!==13||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(city,1,{key:'celadon-east-'+z,x:59,z},door,true,false,false,true);
 }
 // Selected return from the street-level Game Corner; go east toward
 // Route 7 using the same reciprocal original offset, not a guessed warp.
 function kantoCeladonEastReturnScope(region,release,directory,targets,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const g=targets?.goal,p=targets?.scopeRef;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoCeladonEastReturn===true&&!targets.lookupOnly&&!targets.prior&&targets.hasPrior===true&&g?.region==='Kanto'&&g.area==='Celadon City'&&g.routeId==='kanto:celadon-city'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:route-7'&&g.section===celadonId&&p?.region==='Kanto'&&p.area==='Rocket Game Corner'&&p.kind==='rooms'&&p.id==='hideout-scope'&&p.section==='1_45'&&guideRoomSection(directory,p,roomMatcher)==='1_45'&&directory.names[celadonId]==='Celadon City'&&referenceGroup(directory,celadonId)?.name==='Celadon City'&&directory.names[celadonCornerId]==='Celadon City · Game Corner'&&referenceGroup(directory,celadonCornerId)?.name==='Celadon City'&&directory.names[route7Id]==='Route 7'&&referenceGroup(directory,route7Id)?.name==='Route 7';
 }
 function kantoCeladonEastCandidates(city,route){
  const a=billBorderGrid(city,60,40),b=billBorderGrid(route,24,20);if(!a||!b)return [];
  return Array.from({length:20},(_,z)=>z+10).filter(z=>a[z*60+59]>0&&a[z*60+59]===b[(z-10)*24]&&billBorderClear(city,59,z)&&billBorderClear(route,0,z-10));
 }
 function kantoCeladonEastReturnWalk(city,door,candidates){
  if(!billBorderGrid(city,60,40)||door?.key!=='w0'||door.x!==34||door.z!==21||String(door.target)!==celadonCornerId||JSON.stringify(door.arrival)!=='[9,13]'||!unconditionalGuideDoor(door)||!Array.isArray(candidates))return null;
  return candidates.filter(z=>Number.isInteger(z)&&z>=10&&z<30&&billBorderClear(city,59,z)).map(z=>({z,walk:referenceWalkBetween(city,1,door,{key:'celadon-east-boundary-'+z,x:59,z},true,false,true)})).filter(r=>r.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.z-b.z)[0]||null;
 }
 async function planKantoCeladonEastReturn({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  if(!kantoCeladonEastReturnScope(region,release,directory,targets,roomMatcher)||signal?.aborted)return null;
  try{
   const [city,corner,route]=await Promise.all([celadonId,celadonCornerId,route7Id].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   const door=kantoCeladonCornerDoor(city,corner,directory);if(!door||signal?.aborted)return null;
   return {release,entry:portalIdentity(door),east:kantoCeladonEastCandidates(city,route)};
  }catch{return null}
 }
 function kantoRoute7EastArrivalScope(region,release,directory,targets){
  const g=targets?.goal;
  return region==='BPRE'&&validRelease(release)&&directory?.unit===1&&targets?.kantoRoute7EastArrival===true&&!targets.lookupOnly&&!targets.prior&&!targets.hasPrior&&g?.region==='Kanto'&&g.area==='Route 7'&&g.routeId==='kanto:route-7'&&g.kind==='boundary-reference'&&g.id==='handoff:kanto:underground-route-7-8'&&g.section===route7Id&&directory.names[route7Id]==='Route 7'&&referenceGroup(directory,route7Id)?.name==='Route 7'&&directory.names[route7TunnelRoom]==='Underground Path · West entrance'&&referenceGroup(directory,route7TunnelRoom)?.name==='Underground Path';
 }
 function kantoRoute7EastArrivalWalk(route,z,door){
  if(!billBorderGrid(route,24,20)||!Number.isInteger(z)||z<0||z>=20||!billBorderClear(route,0,z)||door?.key!=='w0'||door.x!==7||door.z!==14||String(door.target)!==route7TunnelRoom||JSON.stringify(door.arrival)!=='[6,8]'||!unconditionalGuideDoor(door))return null;
  return referenceWalkBetween(route,1,{key:'route7-west-approach-'+z,x:0,z},door,true,false,false,true);
 }
 async function planKantoRoute7EastArrival({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,warpMatcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoRoute7EastArrivalScope(region,release,directory,targets)||!warpMatcher||signal?.aborted)return null;
  const prior=await planKantoCeladonEastReturn({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Celadon City',routeId:'kanto:celadon-city',kind:'boundary-reference',id:'handoff:kanto:route-7',section:celadonId},prior:null,hasPrior:true,kantoCeladonEastReturn:true,scopeRef:targets.scopeRef},signal,roomMatcher});if(!prior?.east.length||signal?.aborted)return null;
  try{
   const [city,route,room]=await Promise.all([celadonId,route7Id,route7TunnelRoom].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const entry=warpMatcher(prior.entry,city.markers),next=entry&&kantoCeladonEastReturnWalk(city,entry,prior.east);
   if(!next||!billBorderGrid(route,24,20)||!billBorderClear(route,0,next.z-10)||signal?.aborted)return null;
   const pair=reciprocalGuideDoors(route,room,route7Id,route7TunnelRoom,directory,1),door=pair&&pair[0].key==='w0'&&pair[0].x===7&&pair[0].z===14&&pair[1].key==='w1'&&pair[1].x===6&&pair[1].z===8?portalIdentity(pair[0]):null;
   return {release,z:next.z-10,door};
  }catch{return null}
 }
 async function planKantoCeladonCorner({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideWarpMarker}){
  if(!kantoCeladonCornerScope(region,release,directory,targets)||!matcher||signal?.aborted)return null;
  const previous=await planKantoRoute7Departure({client,region,release,directory,targets:{goal:{region:'Kanto',area:'Route 7',routeId:'kanto:route-7',kind:'boundary-reference',id:'handoff:kanto:celadon-city',section:route7Id},route7Prior:targets.route7Prior,prior:null,hasPrior:false,kantoRoute7Departure:true},signal,matcher});if(!previous?.west.length||signal?.aborted)return null;
  try{
   const [route,city]=await Promise.all([route7Id,celadonId].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const entry=matcher(previous.entry,route.markers),next=entry&&kantoRoute7WestWalk(route,entry,previous.west);
   if(!next||!billBorderGrid(city,60,40)||!billBorderClear(city,59,next.z+10)||signal?.aborted)return null;
   const plan={release,z:next.z+10};
   if(directory.names[celadonCornerId]==='Celadon City · Game Corner'&&referenceGroup(directory,celadonCornerId)?.name==='Celadon City')try{const room=(await client.section(region,celadonCornerId,release,signal)).section,door=kantoCeladonCornerDoor(city,room,directory);if(door)plan.door=portalIdentity(door)}catch{/* Keep arrival reference without guessing the entrance. */}
   return signal?.aborted?null:plan;
  }catch{return null}
 }
 // The mandatory Tea gift precedes the Game Corner handoff. Original
 // front mansion doorway city w3(30,11) to w1(12,18); the rear entrance
 // and its upstairs routes are distinct. Source: pret/pokefirered
 // data/maps/CeladonCity and CeladonCity_Condominiums_1F map.json.
 const celadonTeaId='10_7',teaSpec={key:'object3',x:2,z:9,script:'unresolved',graphics:35,label:'Tea giver',role:'referenceGift'};
 function celadonTeaDoor(city,room,directory){
  if(city?.complete_terrain!==true||room?.complete_terrain!==true||!Array.isArray(city.markers)||!Array.isArray(room.markers))return null;
  const a=city.markers.filter(m=>m.key==='w3'),b=room.markers.filter(m=>m.key==='w1'),front=room.markers.filter(m=>['w0','w1','w2'].includes(m.key)&&m.type==='warp');
  const valid=(m,x,z,to,arr,s)=>m?.type==='warp'&&m.status==='linked'&&m.x===x&&m.z===z&&String(m.target)===to&&JSON.stringify(m.arrival)===JSON.stringify(arr)&&unconditionalGuideDoor(m)&&warpHitBox(m,s,directory.names,1);
  return a.length===1&&b.length===1&&front.length===3&&valid(a[0],30,11,celadonTeaId,[12,18],city)&&valid(b[0],12,18,celadonId,[30,11],room)&&front.every(m=>valid(m,11+Number(m.key[1]),m.key==='w1'?18:19,celadonId,[30,11],room))?[a[0],b[0]]:null;
 }
 function celadonTeaWalk(room,door,actor,returning=false){
  if(!storyEntryMarker(actor,teaSpec)||door?.key!=='w1'||door.x!==12||door.z!==18||String(door.target)!==celadonId||!unconditionalGuideDoor(door)||!billBorderClear(room,2,10))return null;
  const adjacent={key:'tea-south-approach',x:2,z:10};
  return returning?referenceWalkBetween(room,1,adjacent,door,true,false,false,true):referenceWalkBetween(room,1,door,adjacent,true,false,true);
 }
 async function planKantoCeladonTea({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const returning=targets?.kantoCeladonTeaReturn===true,g=returning?targets.prior:targets.goal;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||!matcher||targets.lookupOnly||(!returning&&(!targets.kantoCeladonTea||targets.prior||targets.hasPrior))||(returning&&(!targets.hasPrior||targets.goal?.id!=='handoff:kanto:rocket-game-corner'))||g?.region!=='Kanto'||g.area!=='Celadon City'||g.kind!=='items'||g.id!=='tea'||g.section!==celadonTeaId||g.key!==teaSpec.key||g.script!==teaSpec.script||g.expected!=='interaction'||directory.names[celadonId]!=='Celadon City'||referenceGroup(directory,celadonId)?.name!=='Celadon City'||referenceGroup(directory,celadonTeaId)?.name!=='Celadon City'||signal?.aborted)return null;
  try{
   const [city,room]=await Promise.all([celadonId,celadonTeaId].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const pair=celadonTeaDoor(city,room,directory),actor=matcher(g,celadonTeaId,room.markers);if(!pair||!storyEntryMarker(actor,teaSpec)||signal?.aborted)return null;
   const walk=celadonTeaWalk(room,pair[1],actor,returning),plan={release,kantoCeladonTea:true,returning,actor:teaSpec,walkSupported:!!walk&&walk.length>1};
   if(returning){
    const corner=(await client.section(region,celadonCornerId,release,signal)).section,door=kantoCeladonCornerDoor(city,corner,directory);
    return {...plan,from:celadonTeaId,to:celadonId,sourceLeg:false,destinationLeg:false,partial:true,rooms:[{section:celadonTeaId,exit:portalIdentity(pair[1]),next:celadonId,walkSupported:false},{section:celadonId,entry:portalIdentity(pair[0]),walkSupported:false}],cornerDoor:door?portalIdentity(door):null};
   }
   const arrival=await planKantoCeladonCorner({client,region,release,directory,targets:{...targets,kantoCeladonCorner:true,goal:{region:'Kanto',area:'Celadon City',routeId:'kanto:celadon-city',kind:'boundary-reference',id:'handoff:kanto:rocket-game-corner',section:celadonId}},signal});
   return {...plan,from:celadonId,to:celadonTeaId,sourceLeg:false,destinationLeg:false,partial:true,z:arrival?.z,rooms:[{section:celadonId,exit:portalIdentity(pair[0]),next:celadonTeaId,walkSupported:false},{section:celadonTeaId,entry:portalIdentity(pair[1]),walkSupported:false}]};
  }catch{return null}
 }
 // Celadon Gym is the actual initial Guide objective on this visit.
 // Original city w6(11,30) ↔ gym w1(6,18); all three exit tiles
 // return to the same city door. Keep Cut trees as obstacles.
 // Source: pret/pokefirered data/maps/CeladonCity_Gym/map.json.
 const celadonGymId='10_16',erikaSpec={key:'object6',x:6,z:4,script:'unresolved',graphics:83,label:'Gym Leader Erika',role:'referenceTrainer'};
 function celadonGymDoor(city,room,directory){
  if(city?.complete_terrain!==true||room?.complete_terrain!==true||!Array.isArray(city.markers)||!Array.isArray(room.markers))return null;
  const pair=reciprocalGuideDoors(city,room,celadonId,celadonGymId,directory,1);
  const aperture=room.markers.filter(m=>m.type==='warp'&&String(m.target)===celadonId);
  return pair&&pair[0].key==='w6'&&pair[0].x===11&&pair[0].z===30&&pair[1].key==='w1'&&pair[1].x===6&&pair[1].z===18&&aperture.length===3&&new Set(aperture.map(m=>m.key)).size===3&&aperture.every(m=>/^w[0-2]$/.test(m.key)&&m.x===5+Number(m.key[1])&&m.z===18&&m.status==='linked'&&oneTileDoor(m)&&m.arrival?.[0]===11&&m.arrival?.[1]===30&&warpHitBox(m,room,directory.names,1))?pair:null;
 }
 function celadonGymLocalWalk(room,door,actor,returning=false){
  if(!storyEntryMarker(actor,erikaSpec)||door?.key!=='w1'||door.x!==6||door.z!==18||String(door.target)!==celadonId||!unconditionalGuideDoor(door)||!billBorderClear(room,6,5))return null;
  // No route through a removed tree: original native markers are collision
  // obstacles, and their exact presence is required before drawing.
  if(![[8,6,8],[9,3,5],[10,9,6]].every(([id,x,z])=>room.markers.some(m=>m.key==='object'+id&&m.type==='object'&&m.x===x&&m.z===z&&m.graphics===95)))return null;
  const adjacent={key:'erika-south-approach',x:6,z:5};
  return returning?referenceWalkBetween(room,1,adjacent,door,true,false,false,true):referenceWalkBetween(room,1,door,adjacent,true,false,true);
 }
 async function planKantoCeladonGym({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const after=targets?.kantoCeladonTeaAfterGym===true,g=after?targets.prior:targets.goal;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||!matcher||targets.lookupOnly||(!after&&(!targets.kantoCeladonGym||targets.prior||targets.hasPrior))||(after&&(!targets.hasPrior||targets.goal?.id!=='tea'||targets.goal?.section!==celadonTeaId))||g?.region!=='Kanto'||g.area!=='Celadon City'||g.kind!=='trainers'||g.id!=='npc:kanto:celadon-city:gym-leader-erika'||g.section!==celadonGymId||g.key!==erikaSpec.key||g.script!==erikaSpec.script||g.expected!=='interaction'||directory.names[celadonId]!=='Celadon City'||referenceGroup(directory,celadonId)?.name!=='Celadon City'||referenceGroup(directory,celadonGymId)?.name!=='Celadon City'||signal?.aborted)return null;
  try{
   const [city,gym]=await Promise.all([celadonId,celadonGymId].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const pair=celadonGymDoor(city,gym,directory),actor=matcher(g,celadonGymId,gym.markers);if(!pair||!storyEntryMarker(actor,erikaSpec)||signal?.aborted)return null;
   const walk=celadonGymLocalWalk(gym,pair[1],actor,after),base={release,kantoCeladonGym:true,after,walkSupported:!!walk&&walk.length>1,sourceLeg:false,destinationLeg:false,partial:true};
   if(after){
    const room=(await client.section(region,celadonTeaId,release,signal)).section,tea=celadonTeaDoor(city,room,directory),giver=matcher(targets.goal,celadonTeaId,room.markers);
    if(!tea||!storyEntryMarker(giver,teaSpec))return null;
    return {...base,from:celadonGymId,to:celadonTeaId,teaWalkSupported:!!celadonTeaWalk(room,tea[1],giver),rooms:[{section:celadonGymId,exit:portalIdentity(pair[1]),next:celadonId,walkSupported:false},{section:celadonId,entry:portalIdentity(pair[0]),exit:portalIdentity(tea[0]),next:celadonTeaId,walkSupported:false},{section:celadonTeaId,entry:portalIdentity(tea[1]),walkSupported:false}]};
   }
   const arrival=await planKantoCeladonCorner({client,region,release,directory,targets:{...targets,kantoCeladonCorner:true,goal:{region:'Kanto',area:'Celadon City',routeId:'kanto:celadon-city',kind:'boundary-reference',id:'handoff:kanto:rocket-game-corner',section:celadonId}},signal});
   return {...base,from:celadonId,to:celadonGymId,z:arrival?.z,rooms:[{section:celadonId,exit:portalIdentity(pair[0]),next:celadonGymId,walkSupported:false},{section:celadonGymId,entry:portalIdentity(pair[1]),walkSupported:false}]};
  }catch{return null}
 }
 // Original Game Corner event: fixed grunt at (11,2), facing the poster
 // north. The original trainer script explicitly handles different player
 // facings and removes the actor after battle. Approach from the south
 // (11,3) facing north, only where the original collision grid supports it.
 // https://github.com/pret/pokefirered/tree/master/data/maps/CeladonCity_GameCorner
 const cornerGruntSpec={key:'object10',x:11,z:2,script:'unresolved',graphics:49,label:'Team Rocket Grunt',role:'referenceTrainer',mapOnly:true};
 function kantoCornerGruntWalk(room,entry,actor){
  if(!storyEntryMarker(actor,cornerGruntSpec)||entry?.key!=='w0'||entry.x!==9||entry.z!==13||String(entry.target)!==celadonId||entry.arrival?.[0]!==34||entry.arrival?.[1]!==21||!unconditionalGuideDoor(entry)||!billBorderGrid(room,18,15)||!billBorderClear(room,11,3))return null;
  return referenceWalkBetween(room,1,entry,{key:'corner-grunt-south-approach',x:11,z:3},true,false,true);
 }
 // The original guard leaves after the battle; the poster sign allows
 // any facing. This is a conditional ONE-tile approach toward the sign
 // after an explicit guard completion, not a claim that the live guard
 // has moved or the player stands on that tile.
 // Source: pret/pokefirered data/maps/CeladonCity_GameCorner/map.json
 // and scripts.inc EventScript_RocketGrunt / EventScript_DefeatedGrunt.
 const cornerPosterSpec={key:'background34',x:11,z:1,script:'unresolved',type:'background',label:'Game Corner poster switch',role:'referenceNpc',mapOnly:true};
 function kantoCornerPosterProof(region,release,directory,targets,section,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||!matcher||targets?.kantoCornerPoster!==true||targets.lookupOnly||!targets.hasPrior||targets.originArea!=='Rocket Game Corner'||targets.originCanonicalArea!=='Rocket Game Corner'||g?.region!=='Kanto'||g.area!=='Celadon City'||g.kind!=='npcs'||g.id!=='interaction:kanto:celadon-city:game-corner-poster'||g.section!==celadonCornerId||g.key!==cornerPosterSpec.key||g.script!==cornerPosterSpec.script||g.expected!=='interaction'||p?.region!=='Kanto'||p.area!=='Rocket Game Corner'||p.kind!=='trainers'||p.id!=='npc:kanto:rocket-game-corner:team-rocket-grunt-1'||p.section!==celadonCornerId||p.key!==cornerGruntSpec.key||p.script!==cornerGruntSpec.script||p.expected!=='interaction'||directory.names[celadonCornerId]!=='Celadon City · Game Corner'||referenceGroup(directory,celadonCornerId)?.name!=='Celadon City'||section?.complete_terrain!==true)return null;
  const poster=matcher(g,celadonCornerId,section.markers),guard=matcher(p,celadonCornerId,section.markers);
  return storyEntryMarker(poster,cornerPosterSpec)&&storyEntryMarker(guard,cornerGruntSpec)?{poster,guard}:null;
 }
 function kantoCornerPosterWalk(section,proof){
  if(!storyEntryMarker(proof?.poster,cornerPosterSpec)||!storyEntryMarker(proof?.guard,cornerGruntSpec)||!billBorderGrid(section,18,15)||!section.markers.includes(proof.poster)||!section.markers.includes(proof.guard))return null;
  const after={...section,markers:section.markers.filter(m=>m!==proof.guard)};
  if(!billBorderClear(after,11,3)||!billBorderClear(after,11,2))return null;
  return referenceWalkBetween(after,1,{key:'guard-south-approach',x:11,z:3},{key:'poster-south-approach',x:11,z:2},true,false,true,true);
 }
 // Original staircase chain after the poster, not an elevator shortcut.
 // B3F contains a spinner puzzle; never infer a walk through it.
 const hideoutFloorIds=['10_14','1_42','1_43','1_44','1_45'];
 const hideoutStairs=[['w3',15,2,'w0',12,2],['w1',17,2,'w1',28,2],['w0',21,2,'w0',18,2],['w1',15,18,'w0',11,15]];
 function kantoHideoutPosterProof(region,release,directory,targets,section,matcher=root.V5MapNpcCard?.guideObjectiveMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||!matcher||targets?.kantoHideoutPosterDeparture!==true||targets.lookupOnly||!targets.hasPrior||targets.originArea!=='Celadon City'||targets.originCanonicalArea!=='Celadon City'||g?.region!=='Kanto'||g.area!=='Rocket Game Corner'||g.kind!=='rooms'||g.id!=='hideout-lift-key-scene'||g.section!=='1_45'||guideRoomSection(directory,g,roomMatcher)!=='1_45'||p?.region!=='Kanto'||p.area!=='Celadon City'||p.kind!=='npcs'||p.id!=='interaction:kanto:celadon-city:game-corner-poster'||p.section!==celadonCornerId||p.key!==cornerPosterSpec.key||p.script!==cornerPosterSpec.script||p.expected!=='interaction'||directory.names[celadonCornerId]!=='Celadon City · Game Corner'||referenceGroup(directory,celadonCornerId)?.name!=='Celadon City'||section?.complete_terrain!==true)return null;
  const poster=matcher(p,celadonCornerId,section.markers),guards=section.markers.filter(m=>m.key===cornerGruntSpec.key),guard=guards.length===1?guards[0]:null;
  return storyEntryMarker(poster,cornerPosterSpec)&&storyEntryMarker(guard,cornerGruntSpec)?{poster,guard}:null;
 }
 function kantoHideoutPosterWalk(section,proof,door){
  if(!storyEntryMarker(proof?.poster,cornerPosterSpec)||!storyEntryMarker(proof?.guard,cornerGruntSpec)||!billBorderGrid(section,18,15)||!section.markers.includes(proof.poster)||!section.markers.includes(proof.guard)||door?.key!=='w3'||door.x!==15||door.z!==2||String(door.target)!=='1_42'||door.arrival?.[0]!==12||door.arrival?.[1]!==2||!unconditionalGuideDoor(door))return null;
  const after={...section,markers:section.markers.filter(m=>m!==proof.guard)};
  return billBorderClear(after,11,2)?referenceWalkBetween(after,1,{key:'poster-south-approach',x:11,z:2},door,true,false,false,true):null;
 }
 async function planKantoHideoutPoster({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch}){
  if(!targets?.kantoHideoutPosterDeparture||!matcher||signal?.aborted)return null;
  try{
   const sections=await Promise.all(hideoutFloorIds.map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   const proof=kantoHideoutPosterProof(region,release,directory,targets,sections[0],matcher,roomMatcher);if(!proof||signal?.aborted)return null;
   const doors=[];
   for(let i=0;i<hideoutStairs.length;i++){
    const [ka,xa,za,kb,xb,zb]=hideoutStairs[i],a=sections[i],b=sections[i+1],from=hideoutFloorIds[i],to=hideoutFloorIds[i+1];if(directory.names[to]!=='Rocket Hideout · B'+(i+1)+'F'||referenceGroup(directory,to)?.name!=='Rocket Hideout'||a?.complete_terrain!==true||b?.complete_terrain!==true||!Array.isArray(a.markers)||!Array.isArray(b.markers))break;
    const exact=(s,k,x,z,target,arr)=>{const hits=s.markers.filter(m=>m.key===k);const m=hits[0];return hits.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===x&&m.z===z&&String(m.target)===target&&JSON.stringify(m.arrival)===JSON.stringify(arr)&&unconditionalGuideDoor(m)&&warpHitBox(m,s,directory.names,1)?m:null};
    const first=exact(a,ka,xa,za,to,[xb,zb]),back=exact(b,kb,xb,zb,from,[xa,za]);if(!first||!back)break;doors.push([first,back]);
   }
   if(signal?.aborted)return null;
   const prefix=hideoutFloorIds.slice(0,doors.length+1),rooms=prefix.map((section,i)=>({section,...(i?{entry:portalIdentity(doors[i-1][1])}:{}),...(i<doors.length?{exit:portalIdentity(doors[i][0]),next:hideoutFloorIds[i+1]}:{}),walkSupported:i>0&&i<3&&i<doors.length&&!!guideReferenceWalk(sections[i],1,doors[i-1][1],doors[i][0],{portalEndpoints:true})}));
   return {release,from:hideoutFloorIds[0],to:prefix.at(-1),rooms,partial:true,kantoHideoutPoster:true,blockedNext:doors.length<hideoutStairs.length,initialWalk:!!doors.length&&!!kantoHideoutPosterWalk(sections[0],proof,doors[0][0])};
  }catch{return null}
 }
 // Lift Key to Giovanni: the original northwest key room and east-side
 // boss room are not connected by an inferred walk. Source: pret/pokefirered
 // RocketHideout_B4F/B3F/B2F map.json and elevator scripts.inc.
 const hideoutBossSpec={key:'object0',x:19,z:4,script:'unresolved',graphics:87,label:'Boss Giovanni',role:'referenceTrainer'};
 function kantoHideoutLiftReturnProof(region,release,directory,targets,section,matcher=root.V5MapNpcCard?.guideObjectiveMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearanceMatcher=root.V5MapNpcCard?.guideRoomAppearance){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||!matcher||!appearanceMatcher||targets?.kantoHideoutLiftReturn!==true||targets.lookupOnly||!targets.hasPrior||targets.originArea||g?.region!=='Kanto'||g.area!=='Rocket Game Corner'||g.kind!=='trainers'||g.id!=='npc:kanto:rocket-game-corner:boss-giovanni-14'||g.section!=='1_45'||g.key!==hideoutBossSpec.key||g.script!==hideoutBossSpec.script||g.expected!=='interaction'||p?.region!=='Kanto'||p.area!=='Rocket Game Corner'||p.kind!=='rooms'||p.id!=='hideout-lift-key-scene'||p.section!=='1_45'||guideRoomSection(directory,p,roomMatcher)!=='1_45'||section?.complete_terrain!==true||!Array.isArray(section.markers))return null;
  const boss=matcher(g,'1_45',section.markers),ball=appearanceMatcher(p,'1_45',section.markers);
  return storyEntryMarker(boss,hideoutBossSpec)&&ball?.key==='object3'&&ball.x===3&&ball.z===2&&ball.graphics===92?{boss,ball}:null;
 }
 function kantoHideoutKeyReturnWalk(section,proof,door){
  if(!proof?.ball||!section.markers.includes(proof.ball)||!billBorderGrid(section,24,26)||door?.key!=='w0'||door.x!==11||door.z!==15||String(door.target)!=='1_44'||JSON.stringify(door.arrival)!=='[15,18]'||!unconditionalGuideDoor(door)||!billBorderClear(section,3,3))return null;
  return referenceWalkBetween(section,1,{key:'original-key-ball-south-approach',x:3,z:3},door,true,false,false,true);
 }
 // Both original B2F lift door tiles point into the car. The car's return
 // uses script-selected dynamic warps, so this is only a visible doorway,
 // not a reciprocal staircase or an inferred elevator ride.
 function kantoHideoutLiftDoors(section,directory){
  if(section?.complete_terrain!==true||!Array.isArray(section.markers)||referenceGroup(directory,'1_46')?.name!=='Rocket Hideout')return [];
  const hits=['w3','w4'].map((key,i)=>{
   const a=section.markers.filter(m=>m.key===key),m=a[0];
   return a.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===28+i&&m.z===16&&String(m.target)==='1_46'&&JSON.stringify(m.arrival)==='[2,5]'&&oneTileDoor(m)&&warpHitBox(m,section,directory.names,1)?m:null;
  });
  return hits.every(Boolean)?hits:[];
 }
 // The original elevator exits are MAP_DYNAMIC, never a reciprocal stair.
 // Only a selected B2F native entrance and exact car controls permit a
 // separate manual preview of the documented B4F landing.
 function kantoHideoutLiftControl(section,directory,journey,entry,serviceMatcher=root.V5MapNpcCard?.nativeServiceReference){
  const m=entry?.marker,returning=journey?.kantoHideoutScopeDeparture===true,keys=returning?['w1','w2']:['w3','w4'],from=returning?'1_45':'1_43';
  if(!serviceMatcher||(!returning&&journey?.kantoHideoutLiftReturn!==true)||journey.liftDoorKeys?.join(',')!==keys.join(',')||entry?.from!==from||m?.type!=='warp'||m.status!=='linked'||!keys.includes(m.key)||m.x!==(returning?20:28)+keys.indexOf(m.key)||m.z!==(returning?23:16)||String(m.target)!=='1_46'||JSON.stringify(m.arrival)!=='[2,5]'||!oneTileDoor(m)||referenceGroup(directory,'1_46')?.name!=='Rocket Hideout'||section?.complete_terrain!==true||JSON.stringify(section.bounds)!=='[0,0,5,7]'||!Array.isArray(section.markers))return null;
  const controls=section.markers.filter(x=>x.key==='background0'),control=controls[0];
  if(controls.length!==1||serviceMatcher('Kanto','1_46',control)?.name!=='Elevator controls'||!coveredOriginalTile(section,0,2))return null;
  for(let i=0;i<2;i++){const hits=section.markers.filter(x=>x.key==='w'+i),w=hits[0];if(hits.length!==1||w.type!=='warp'||w.status==='linked'||w.x!==i+1||w.z!==5||!oneTileDoor(w)||!coveredOriginalTile(section,w.x,w.z))return null}
  return control;
 }
 function kantoHideoutLiftLanding(section,directory,journey,entry){
  if(journey?.kantoHideoutLiftReturn!==true||journey.liftDoorKeys?.join(',')!=='w3,w4'||entry?.from!=='1_46'||entry.hideoutFloorSelection!=='B4F'||section?.complete_terrain!==true||!Array.isArray(section.markers)||directory.names['1_45']!=='Rocket Hideout · B4F'||referenceGroup(directory,'1_45')?.name!=='Rocket Hideout')return null;
  const exits=['w1','w2'].map((key,i)=>{const h=section.markers.filter(m=>m.key===key),m=h[0];return h.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===20+i&&m.z===23&&String(m.target)==='1_46'&&JSON.stringify(m.arrival)==='[2,5]'&&oneTileDoor(m)&&warpHitBox(m,section,directory.names,1)?m:null});
  // The original setdynamicwarp script chooses exactly (20,23) for B4F.
  return exits.every(Boolean)?exits[0]:null;
 }
 // Original B4F's two door guards are individually unmatched in current
 // PokeMMO. The public original script removes the barrier only after BOTH
 // are defeated; never simulate that state or change collision tiles.
 const hideoutGuardSpecs=[{key:'object4',x:19,z:14},{key:'object5',x:16,z:14}].map(g=>({...g,script:'unresolved',graphics:49,label:'Team Rocket Grunt (original battle reference)',role:'referenceNpc'}));
 function kantoHideoutGuardProof(section,targets,matcher=root.V5MapNpcCard?.guideObjectiveMarker){
  if(!matcher||!billBorderGrid(section,24,26)||!Array.isArray(section.markers)||targets?.kantoHideoutLiftReturn!==true||!targets.hasPrior||targets.lookupOnly)return null;
  const boss=matcher(targets.goal,'1_45',section.markers),guards=hideoutGuardSpecs.map(spec=>{const h=section.markers.filter(m=>m.key===spec.key);return h.length===1&&storyEntryMarker(h[0],spec)&&h[0].nativeTrainerName==='GRUNT'&&h[0].nativeTrainerClass==='TEAM_ROCKET'?h[0]:null});
  return storyEntryMarker(boss,hideoutBossSpec)&&guards.every(Boolean)?{boss,guards}:null;
 }
 function kantoHideoutGuardApproach(section,proof,landing){
  if(!proof?.guards?.every(m=>section.markers.includes(m))||!landing||landing.x!==20||landing.z!==23||!section.markers.includes(landing)||!billBorderClear(section,20,22))return null;
  // Restrict the first approaches to the southern side of the guards;
  // original state of the barrier is not inferred even on an open grid.
  const grid=billBorderGrid(section,24,26);if(!grid)return null;
  grid.fill(0,0,24*15);const south={...section,walkGrid:btoa(String.fromCharCode(...grid))};
  const start={key:'lift-north-approach',x:20,z:22};
  return proof.guards.filter(m=>billBorderClear(south,m.x,15)).map(m=>({guard:m,walk:referenceWalkBetween(south,1,start,{key:'south-'+m.key,x:m.x,z:15},true,false,true,true)})).filter(x=>x.walk?.length>1).sort((a,b)=>a.walk.length-b.walk.length||a.guard.x-b.guard.x)[0]||null;
 }
 function kantoHideoutAfterGuardsWalk(section,proof){
  if(!proof?.guards?.every(m=>section.markers.includes(m))||!proof.boss||!section.markers.includes(proof.boss)||!billBorderGrid(section,24,26)||!billBorderClear(section,19,5))return null;
  const paths=[];
  for(const guard of proof.guards)for(const x of [17,18]){
   if(!billBorderClear(section,guard.x,15)||![11,12,13,14].every(z=>billBorderClear(section,x,z)))continue;
   const from={key:'guard-south-'+guard.key,x:guard.x,z:15},middle={key:'barrier-south-'+x,x,z:14},north={key:'barrier-north-'+x,x,z:11},boss={key:'boss-south',x:19,z:5};
   const a=referenceWalkBetween(section,1,from,middle,true,false,true,true),gate=referenceWalkBetween(section,1,middle,north,true,false,true,true),b=referenceWalkBetween(section,1,north,boss,true,false,true,true);
   if(a?.length>1&&gate?.length===4&&gate.every((p,i)=>p[0]===x+.5&&p[1]===14.5-i)&&b?.length>1&&a.every(p=>p[1]>=14.5)&&b.every(p=>p[1]<=11.5))paths.push({guard,walk:[...a,...gate.slice(1),...b.slice(1)]});
  }
  return paths.sort((a,b)=>a.walk.length-b.walk.length||a.guard.x-b.guard.x)[0]||null;
 }
 // Original Giovanni removal and Scope spawn are separate script actions.
 // The same original square south of Giovanni is west of the Scope; only
 // show a conditional turn when that square is independently walkable.
 function kantoHideoutScopeProof(region,release,directory,targets,section,matcher=root.V5MapNpcCard?.guideObjectiveMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearanceMatcher=root.V5MapNpcCard?.guideRoomAppearance){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||!matcher||!appearanceMatcher||targets?.kantoHideoutScope!==true||targets.lookupOnly||!targets.hasPrior||targets.originArea||g?.region!=='Kanto'||g.area!=='Rocket Game Corner'||g.kind!=='rooms'||g.id!=='hideout-scope'||g.section!=='1_45'||guideRoomSection(directory,g,roomMatcher)!=='1_45'||p?.region!=='Kanto'||p.area!=='Rocket Game Corner'||p.kind!=='trainers'||p.id!=='npc:kanto:rocket-game-corner:boss-giovanni-14'||p.section!=='1_45'||p.key!==hideoutBossSpec.key||p.script!==hideoutBossSpec.script||p.expected!=='interaction'||section?.complete_terrain!==true||!Array.isArray(section.markers))return null;
  const boss=matcher(p,'1_45',section.markers),scope=appearanceMatcher(g,'1_45',section.markers);
  if(!storyEntryMarker(boss,hideoutBossSpec)||scope?.key!=='object1'||scope.x!==20||scope.z!==5||scope.graphics!==92||!coveredOriginalTile(section,20,5))return null;
  const grid=billBorderGrid(section,24,26),turn=!!grid&&grid[5*24+19]>0&&billBorderClear(section,19,5);
  return {boss,scope,turn};
 }
 function kantoHideoutScopeDepartureProof(region,release,directory,targets,section,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearanceMatcher=root.V5MapNpcCard?.guideRoomAppearance){
  const g=targets?.goal,p=targets?.prior;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||!appearanceMatcher||targets?.kantoHideoutScopeDeparture!==true||targets.lookupOnly||!targets.hasPrior||targets.originArea||g?.region!=='Kanto'||g.area!=='Rocket Game Corner'||g.routeId!=='kanto:rocket-game-corner'||g.kind!=='boundary-reference'||g.id!=='handoff:kanto:celadon-city'||g.section!=='1_45'||p?.region!=='Kanto'||p.area!=='Rocket Game Corner'||p.kind!=='rooms'||p.id!=='hideout-scope'||p.section!=='1_45'||guideRoomSection(directory,p,roomMatcher)!=='1_45'||section?.complete_terrain!==true||!Array.isArray(section.markers))return null;
  const scope=appearanceMatcher(p,'1_45',section.markers),bosses=section.markers.filter(m=>m.key===hideoutBossSpec.key),boss=bosses.length===1?bosses[0]:null;
  return scope?.key==='object1'&&scope.x===20&&scope.z===5&&scope.graphics===92&&storyEntryMarker(boss,hideoutBossSpec)?{scope,boss}:null;
 }
 function kantoHideoutB4LiftDoors(section,directory){
  if(section?.complete_terrain!==true||!Array.isArray(section.markers)||referenceGroup(directory,'1_46')?.name!=='Rocket Hideout')return [];
  const hits=['w1','w2'].map((key,i)=>{const a=section.markers.filter(m=>m.key===key),m=a[0];return a.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===20+i&&m.z===23&&String(m.target)==='1_46'&&JSON.stringify(m.arrival)==='[2,5]'&&oneTileDoor(m)&&warpHitBox(m,section,directory.names,1)?m:null});
  return hits.every(Boolean)?hits:[];
 }
 function kantoHideoutB1Landing(section,directory,journey,entry){
  if(journey?.kantoHideoutScopeDeparture!==true||journey.liftDoorKeys?.join(',')!=='w1,w2'||entry?.from!=='1_46'||entry.hideoutFloorSelection!=='B1F'||section?.complete_terrain!==true||!Array.isArray(section.markers)||directory.names['1_42']!=='Rocket Hideout · B1F'||referenceGroup(directory,'1_42')?.name!=='Rocket Hideout')return null;
  const exits=['w3','w4','w5'].map((key,i)=>{const h=section.markers.filter(m=>m.key===key),m=h[0];return h.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===23+i&&m.z===25&&String(m.target)==='1_46'&&JSON.stringify(m.arrival)==='[2,5]'&&oneTileDoor(m)&&warpHitBox(m,section,directory.names,1)?m:null});
  return exits.every(Boolean)?exits[1]:null;
 }
 function kantoHideoutB1ExitPair(b1,corner,directory){
  if(referenceGroup(directory,'1_42')?.name!=='Rocket Hideout'||directory.names['1_42']!=='Rocket Hideout · B1F'||directory.names[celadonCornerId]!=='Celadon City · Game Corner'||referenceGroup(directory,celadonCornerId)?.name!=='Celadon City')return null;
  const exact=(s,key,x,z,to,arr)=>{if(s?.complete_terrain!==true||!Array.isArray(s.markers))return null;const h=s.markers.filter(m=>m.key===key),m=h[0];return h.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===x&&m.z===z&&String(m.target)===to&&JSON.stringify(m.arrival)===JSON.stringify(arr)&&unconditionalGuideDoor(m)&&warpHitBox(m,s,directory.names,1)?m:null};
  const a=exact(b1,'w0',12,2,celadonCornerId,[15,2]),b=exact(corner,'w3',15,2,'1_42',[12,2]);return a&&b?[a,b]:null;
 }
 function kantoHideoutB1ExitWalk(section,landing,door){
  if(!landing||landing.x!==24||landing.z!==25||!section.markers.includes(landing)||!door||door.key!=='w0'||door.x!==12||door.z!==2||String(door.target)!==celadonCornerId||!unconditionalGuideDoor(door)||!billBorderGrid(section,28,34)||!billBorderClear(section,24,24))return null;
  return referenceWalkBetween(section,1,{key:'b1-lift-north',x:24,z:24},door,true,false,false,true);
 }
 function kantoHideoutScopeReturnWalk(section,proof,doors){
  if(!proof?.scope||!section.markers.includes(proof.scope)||!section.markers.includes(proof.boss)||doors?.length!==2||doors.some(m=>!section.markers.includes(m))||!billBorderGrid(section,24,26)||!billBorderClear(section,19,5)||!billBorderClear(section,20,22))return null;
  const paths=[];
  for(const x of [17,18]){
   if(![11,12,13,14].every(z=>billBorderClear(section,x,z)))continue;
   const from={key:'scope-west',x:19,z:5},north={key:'barrier-north-'+x,x,z:11},south={key:'barrier-south-'+x,x,z:14},lift={key:'lift-north',x:20,z:22};
   const a=referenceWalkBetween(section,1,from,north,true,false,true,true),gate=referenceWalkBetween(section,1,north,south,true,false,true,true),b=referenceWalkBetween(section,1,south,lift,true,false,true,true);
   if(a?.length>1&&gate?.length===4&&gate.every((p,i)=>p[0]===x+.5&&p[1]===11.5+i)&&b?.length>1&&a.every(p=>p[1]<=11.5)&&b.every(p=>p[1]>=14.5))paths.push([...a,...gate.slice(1),...b.slice(1)]);
  }
  return paths.sort((a,b)=>a.length-b.length)[0]||null;
 }
 async function planKantoHideoutScopeDeparture({client,region,release,directory,targets,signal,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearanceMatcher=root.V5MapNpcCard?.guideRoomAppearance}){
  if(!targets?.kantoHideoutScopeDeparture||signal?.aborted)return null;
  try{
   const section=(await client.section(region,'1_45',release,signal)).section,proof=kantoHideoutScopeDepartureProof(region,release,directory,targets,section,roomMatcher,appearanceMatcher);if(!proof||signal?.aborted)return null;
   const doors=kantoHideoutB4LiftDoors(section,directory);
   const [b1,corner,city]=await Promise.all(['1_42',celadonCornerId,celadonId].map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   if(signal?.aborted)return null;
   const pair=kantoHideoutB1ExitPair(b1,corner,directory),cityDoor=pair&&kantoCeladonCornerDoor(city,corner,directory),street=cityDoor&&corner.markers.find(m=>m.key==='w0');
   return {release,from:'1_45',to:'1_45',rooms:[{section:'1_45',walkSupported:false}],partial:true,kantoHideoutScopeDeparture:true,liftDoorKeys:doors.map(m=>m.key),initialWalk:!!kantoHideoutScopeReturnWalk(section,proof,doors),b1Exit:pair?portalIdentity(pair[0]):null,cornerEntry:pair?portalIdentity(pair[1]):null,streetExit:street?portalIdentity(street):null,cityEntry:cityDoor?portalIdentity(cityDoor):null};
  }catch{return null}
 }
 async function planKantoHideoutLiftReturn({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,roomMatcher=root.V5MapNpcCard?.guideRoomMatch,appearanceMatcher=root.V5MapNpcCard?.guideRoomAppearance}){
  if(!targets?.kantoHideoutLiftReturn||signal?.aborted)return null;
  try{
   const ids=['1_45','1_44','1_43'],sections=await Promise.all(ids.map(id=>client.section(region,id,release,signal).catch(()=>null))).then(rows=>rows.map(r=>r?.section));
   const proof=kantoHideoutLiftReturnProof(region,release,directory,targets,sections[0],matcher,roomMatcher,appearanceMatcher);if(!proof||signal?.aborted)return null;
   const doors=[];
   for(let i=0;i<2;i++){
    const [kb,xb,zb,ka,xa,za]=hideoutStairs[3-i],from=ids[i],to=ids[i+1],a=sections[i],b=sections[i+1];
    if(directory.names[to]!=='Rocket Hideout · B'+(3-i)+'F'||referenceGroup(directory,to)?.name!=='Rocket Hideout'||a?.complete_terrain!==true||b?.complete_terrain!==true||!Array.isArray(a.markers)||!Array.isArray(b.markers))break;
    const exact=(s,k,x,z,target,arr)=>{const h=s.markers.filter(m=>m.key===k),m=h[0];return h.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===x&&m.z===z&&String(m.target)===target&&JSON.stringify(m.arrival)===JSON.stringify(arr)&&unconditionalGuideDoor(m)&&warpHitBox(m,s,directory.names,1)?m:null};
    const first=exact(a,ka,xa,za,to,[xb,zb]),back=exact(b,kb,xb,zb,from,[xa,za]);if(!first||!back)break;doors.push([first,back]);
   }
   if(signal?.aborted)return null;
   const prefix=ids.slice(0,doors.length+1),rooms=prefix.map((section,i)=>({section,...(i?{entry:portalIdentity(doors[i-1][1])}:{}),...(i<doors.length?{exit:portalIdentity(doors[i][0]),next:ids[i+1]}:{}),walkSupported:false}));
   return {release,from:ids[0],to:prefix.at(-1),rooms,partial:true,kantoHideoutLiftReturn:true,blockedNext:doors.length<2,initialWalk:!!doors.length&&!!kantoHideoutKeyReturnWalk(sections[0],proof,doors[0][0]),liftDoorKeys:doors.length===2?kantoHideoutLiftDoors(sections[2],directory).map(m=>m.key):[]};
  }catch{return null}
 }
 async function planKantoCornerGrunt({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker}){
  const g=targets?.goal;
  if(region!=='BPRE'||!validRelease(release)||directory?.unit!==1||targets.navigationArrival!=='Celadon City'||targets.lookupOnly||targets.prior||targets.hasPrior||targets.arrival||!matcher||g?.region!=='Kanto'||g.area!=='Rocket Game Corner'||g.id!=='npc:kanto:rocket-game-corner:team-rocket-grunt-1'||g.kind!=='trainers'||g.section!==celadonCornerId||g.key!==cornerGruntSpec.key||g.script!==cornerGruntSpec.script||g.expected!=='interaction'||directory.names[celadonId]!=='Celadon City'||directory.names[celadonCornerId]!=='Celadon City · Game Corner'||referenceGroup(directory,celadonId)?.name!=='Celadon City'||referenceGroup(directory,celadonCornerId)?.name!=='Celadon City'||signal?.aborted)return null;
  try{
   const [city,room]=await Promise.all([celadonId,celadonCornerId].map(id=>client.section(region,id,release,signal))).then(rows=>rows.map(r=>r.section));
   const door=kantoCeladonCornerDoor(city,room,directory),entry=door&&room.markers.find(m=>m.key==='w0'),actor=matcher(g,celadonCornerId,room.markers);
   if(!entry||!storyEntryMarker(actor,cornerGruntSpec)||signal?.aborted)return null;
   const walk=kantoCornerGruntWalk(room,entry,actor);
   return {release,from:celadonCornerId,to:celadonCornerId,rooms:[{section:celadonCornerId,entry:portalIdentity(entry),exit:null,next:null,walkSupported:false}],sourceLeg:false,destinationLeg:false,partial:true,navigationArrival:true,arrivalFrom:'Celadon City',kantoCornerGrunt:true,walkSupported:!!walk&&walk.length>1};
  }catch{return null}
 }
 async function planGuideEntranceConnection({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,warpMatcher=root.V5MapNpcCard?.guideWarpMarker,areaResolver=root.V5MapNpcCard?.regionalAreaName||((region,name)=>name)}){
  const goal=targets?.goal,to=goal?.section;
  if(!matcher||!to||['exits','rooms'].includes(goal.kind)||targets.prior)return null;
  if(targets.leagueEntry===true)return planAaronEntry({client,region,release,directory,targets,signal,matcher});
  if(targets.hasPrior)return null;
  if(targets.kantoOpening)return planKantoStarterOpening({client,region,release,directory,targets,signal});
  if(targets.johtoOpening)return planJohtoStarterOpening({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&johtoEggGoal(goal))return planJohtoEggApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&johtoFalknerGoal(goal))return planJohtoFalknerApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&johtoKurtGoal(goal))return planJohtoKurtApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&johtoLighthouseGoal(goal))return planJohtoLighthouseAscent({client,region,release,directory,targets,signal});
  if(region==='IPKE'&&johtoTheaterRocketGoal(goal))return planJohtoTheaterApproach({client,region,release,directory,targets,signal,matcher});
  if(region==='IPKE'&&johtoBugsyGoal(goal))return planJohtoBugsyApproach({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(region==='CPUE'&&solaceonSpec(goal)&&goal.id!=='green-shard')return planSolaceonJourney({client,region,release,directory,targets,signal,matcher});
  if(region==='BPEE'&&goal.id==='steel-wing'&&goal.area==='Granite Cave')return planGraniteLetter({client,region,release,directory,targets,signal,matcher,warpMatcher});
  if(storyEntrySpec(region,goal))return planStoryEntry({client,region,release,directory,targets,signal,matcher,warpMatcher});
  const group=referenceGroup(directory,to),unit=directory.unit===1?1:32;
  if(!group||areaResolver(goal.region,group.name)!==goal.area)return null;
  const bases=group.ids.filter(id=>id!==to&&directory.names[id]===group.name);
  const named=reviewedFirstEntrances.filter(r=>r.region===region&&r.area===group.name&&r.target===to&&r.goals.some(([kind,id])=>kind===goal.kind&&id===goal.id));
  if(named.length>1||!named.length&&bases.length!==1)return null;
  const special=named[0];
  if(special&&(codes[goal.region]!==region||bases.length||!group.ids.includes(special.source)||directory.names[special.source]!==special.labels[0]||directory.names[to]!==special.labels[1]))return null;
  const from=special?.source||bases[0];
  try{
   // Read the goal room first. No extra main-section art request when
   // local evidence already rules out a usable approach.
   const q=await client.section(region,to,release,signal),b=q.section,last=matcher(goal,to,b.markers);
   if(!last||signal?.aborted)return null;
   const potential=b.markers.filter(m=>m.type==='warp'&&String(m.target)===from&&m.status==='linked'&&unconditionalGuideDoor(m)&&(!m.footprint||m.footprint[0]===1&&m.footprint[1]===1)&&warpHitBox(m,b,directory.names,unit)).some(m=>guideReferenceWalk(b,unit,m,last,{portalEndpoints:true})?.length>1);
   if(!potential)return null;
   const p=await client.section(region,from,release,signal),a=p.section;
   if(signal?.aborted)return null;
   const pair=reciprocalGuideDoors(a,b,from,to,directory,unit);if(!pair)return null;
   if(special&&pair.some((m,i)=>m.key!==special.doors[i][0]||m.x!==special.doors[i][1]||m.z!==special.doors[i][2]))return null;
   const [,back]=pair,leg=guideReferenceWalk(b,unit,back,last,{portalEndpoints:true});
   if(!leg||leg.length<2)return null;
   return {release,to,from,back:portalIdentity(back)};
  }catch{return null}
 }
 function mount(options){
  const {host,regionName,release,directory,client,onBack,onLegacy}=options,doc=host.ownerDocument;
  let active,watcher,closed=false;
  const onVisibility=()=>{if(!doc.hidden)void watcher.refresh()};
  function dispose(){if(closed)return;closed=true;doc.removeEventListener('visibilitychange',onVisibility);watcher?.dispose();active?.dispose()}
  function show(next,nextDirectory,initial){
   active?.dispose();
   active=mountSnapshot({...options,release:next,directory:nextDirectory,initial,onBack:()=>{dispose();onBack()},onLegacy:()=>{dispose();onLegacy()},onStale:()=>void watcher?.refresh()});
  }
  // A reviewed entrance corridor starts in the first interior chamber, not
  // at the final item. Later manual navigation keeps the same release-bound
  // chain. A refreshed release cannot reuse its old walking evidence.
  const entrance=options.guideTargets?.entranceJourney;
  if(entrance?.entranceCorridor===true&&entrance.release===release&&entrance.to===options.guideTargets.goal?.section&&Array.isArray(entrance.rooms)&&entrance.rooms[0]?.section===entrance.from&&own(directory.names,entrance.from)){
   options={...options,target:{name:directory.names[entrance.from],id:entrance.from,release},guideTargets:{...options.guideTargets,portalJourney:entrance}};
  }
  const target=options.target,area=target?.chooseSection&&options.guideTargets?.lookupOnly?null:resolvePlace(directory.names,target,release,regionName,directory.groups);
  show(release,directory,target?{area,search:area?'':target.name,unresolved:!area}:null);
  watcher=watchRelease({client,region:codes[regionName],release,visible:()=>!doc.hidden,onChange(next,nextDirectory){if(!closed)show(next,nextDirectory,active.getState())}});
  doc.addEventListener('visibilitychange',onVisibility);
  return {dispose,open:(...args)=>active.open(...args),get hasOverview(){return active.hasOverview}};
 }
 // Regional PokeMMO feature leads. Exact area names from the community
 // index, corroborated evolution sites and the official travel rules.
 // No location below asserts a current exact NPC, model, or interaction tile.
 const regionalFeatureAreas=Object.freeze({
  Kanto:{moss:['Viridian Forest'],ice:['Seafoam Islands'],magnetic:['Power Plant'],port:['Vermilion City'],breeding:['Route 5','Four Island'],bp:['Trainer Tower'],tm:['Celadon City']},
  Johto:{moss:['Ilex Forest'],ice:['Ice Path'],magnetic:['Team Rocket HQ'],port:['Olivine City'],breeding:['Route 34'],tm:['Goldenrod City'],red:['Mt. Silver']},
  Hoenn:{moss:['Petalburg Woods'],ice:['Shoal Cave'],magnetic:['New Mauville'],port:['Slateport City'],breeding:['Route 117'],bp:['Battle Frontier'],tm:['Lilycove City']},
  Sinnoh:{moss:['Eterna Forest'],ice:['Route 217'],magnetic:['Mt. Coronet'],port:['Pastoria City'],breeding:['Solaceon Town'],tm:['Veilstone City'],rotom:['Eterna City']}
 });
 // Archived den evidence, not present-day raid assignments or physical pins.
 const halloweenDenAreas=Object.freeze({
  Kanto:{'Viridian Forest':'Galvantula','Route 7':'Banette','Berry Forest':'Hypno','Victory Road':'Golurk','Water Path':'Scolipede','Sevault Canyon':'Mandibuzz','Route 10':'Absol'},
  Johto:{'Dark Cave':'Banette','Route 39':'Hypno','Ruins of Alph':'Golurk','Ilex Forest':'Scolipede','Route 46':'Mandibuzz','Route 45':'Absol'},
  Hoenn:{'Route 119':'Galvantula','Route 123':'Banette','Route 117':'Hypno','Granite Cave':'Golurk','Petalburg Woods':'Scolipede','Mt. Chimney':'Mandibuzz','Route 120':'Absol'},
  Sinnoh:{'Route 221':'Galvantula','Route 225':'Banette','Fuego Ironworks':'Hypno','Iron Island':'Golurk','Eterna Forest':'Scolipede','Route 207':'Mandibuzz','Route 217':'Absol'}
 });
 const halloweenHubAreas=Object.freeze({Kanto:'Lavender Town',Johto:'Ecruteak City',Hoenn:'Fallarbor Town',Sinnoh:'Solaceon Town'});
 // Official PokeMMO changes place move services in healing centers. Restrict
 // the reference to named, reviewed center areas; it is not an actor pin.
 // The four regional masters predate Johto, so only the Move Maniac is
 // listed there (official Johto healing-center update).
 const moveServiceAreas=Object.freeze({"Kanto":["Celadon City","Cerulean City","Cinnabar Island","Five Island","Four Island","Fuchsia City","Indigo Plateau","Lavender Town","Pewter City","Route 10","Route 4","Saffron City","Seven Island","Six Island","Three Island","Two Island","Vermilion City","Viridian City"],"Johto":["Azalea Town","Blackthorn City","Cherrygrove City","Cianwood City","Ecruteak City","Frontier Access","Goldenrod City","Mahogany Town","Mt. Silver","Olivine City","Route 32","Safari Zone Gate","Violet City"],"Hoenn":["Battle Frontier","Dewford Town","Ever Grande City","Fallarbor Town","Fortree City","Lavaridge Town","Lilycove City","Mauville City","Mossdeep City","Oldale Town","Pacifidlog Town","Petalburg City","Rustboro City","Slateport City","Sootopolis City","Verdanturf Town"],"Sinnoh":["Canalave City","Celestic Town","Eterna City","Fight Area","Floaroma Town","Hearthome City","Jubilife City","Oreburgh City","Pastoria City","Resort Area","Sandgem Town","Snowpoint City","Solaceon Town","Sunyshore City","Survival Area","Veilstone City"]});
 function centerMoveServiceReference(region,area){
  if(!own(moveServiceAreas,region)||!moveServiceAreas[region].includes(area))return null;
  const general='https://forums.pokemmo.com/index.php?/topic/123296-changelog-29072020/';
  const guide='https://forums.pokemmo.com/index.php?/topic/157054-pokemmo-tutor-moves-listing-and-requirements-2nd-edition/';
  const johto=region==='Johto';
  return {id:'center-moves-'+region.toLowerCase()+'-'+area.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:johto?'Move Maniac · Pokémon Center':'Move-learning services · Pokémon Center',kind:'Service reference',
   note:(johto?'Move Maniac: relearn eligible level-up moves or forget moves. A separate Johto shard master is not established by these sources.':'Move Maniac: relearn eligible level-up moves or forget moves. Regional Move Master: offers region-specific moves for materials, subject to unlocks.')+' Check the current NPC menu for availability, badge requirements and cost. Exact NPC position is not verified.',
   sources:johto?[general,'https://forums.pokemmo.com/index.php?/topic/159797-pokemmo-heartgoldsoulsilver-12082023/']: [general,guide],
   historical:false,scope:'Official service class, reviewed center area only; no actor identity, tile or access claim.'};
 }
 function regionalFeatureReferences(region,area,reference=root.V5RaidReference){
  if(typeof area!=='string')return [];
  const entries=(Array.isArray(reference?.rows)?reference.rows:[]).filter(r=>r.region===region&&r.area===area).map(r=>({name:r.boss+' permanent raid',kind:'Raid reference',note:r.notes,sources:[r.source,r.extra].filter(Boolean),historical:false}));
  for(const [name,scope] of [['Jirachi','Kanto'],['Shaymin','Sinnoh'],['Darkrai','Sinnoh'],['Ho-Oh','Johto']]){
   const r=reference?.specialAcquisition?.(name);
   if(scope!==region||r?.area!==area)continue;
   entries.push({name:name+' · '+r.label,kind:name==='Ho-Oh'?'Story rematch reference':'Past seasonal event',note:r.detail,sources:[r.source,r.extra].filter(Boolean),historical:name!=='Ho-Oh'});
  }
  const index='https://pokemmo.info/index',evolution='https://scatteredwolf.github.io/pokemmo-resources/tools/specialareas/',travel='https://support.pokemmo.com/knowledgebase/article/traveling-system';
  const types={moss:['Mossy Rock','Evolution site','Level up Eevee near the source-listed Mossy Rock for Leafeon; exact current interaction tile and conditions unverified.',evolution],
   ice:['Icy Rock','Evolution site','Level up Eevee near the source-listed Icy Rock for Glaceon; exact current interaction tile and conditions unverified.',evolution],
   magnetic:['Magnetic evolution area','Evolution site','Magneton and Nosepass have source-listed area evolution methods here; exact eligible tiles and current conditions unverified.',evolution],
   port:['Inter-region travel port','Transport','Source-listed region-switching port; check the current captain and personal travel unlocks.',travel],
   breeding:['Day Care / breeding location','Service','Source-listed regional Day Care or breeding location; exact current NPC, inventory and access unverified.'],
   bp:['Battle Point exchange','Service','Source-listed Battle Point exchange area; exact counter and stock unverified.'],
   tm:['TM store','Service','Source-listed TM shop area; exact counter, inventory and prices unverified.'],
   red:['Trainer Red','Post-story encounter','Source lists Trainer Red at Mt. Silver; current access and encounter state unverified.'],
   rotom:['Rotom room','Evolution / form service','Source lists the Rotom room within the Team Galactic building; exact current access and interaction tiles unverified.']};
  for(const [id,locations] of Object.entries(regionalFeatureAreas[region]||{}))if(locations.includes(area)){
   const [name,kind,note,extra]=types[id];
   entries.push({name,kind,note:id==='ice'&&region==='Hoenn'?note+' Source names the ice room at low tide.':note,sources:[index,...(extra?[extra]:[])],historical:false});
  }
  for(const name of ['Mewtwo','Lugia','Rayquaza','Arceus']){
   const r=reference?.specialAcquisition?.(name);
   if(r?.region!==region||r.area!==area)continue;
   entries.push({name:name+' · Temporary encounter',kind:'King of the Hill reference',note:r.detail,sources:[r.source,r.extra].filter(Boolean),historical:false});
  }
  if(region==='Kanto'&&area==='Viridian Forest')entries.push({name:'Raid den',kind:'Reported PokeMMO point of interest',note:'The community world map lists a raid den in this area; its exact position and active boss are not confirmed here.',sources:['https://pokemmo.info/maps'],historical:false});
  const denAreas=own(halloweenDenAreas,region)?halloweenDenAreas[region]:null;
  const historicalBoss=denAreas&&own(denAreas,area)?denAreas[area]:null;
  const halloween='https://forums.pokemmo.com/index.php?/topic/201256-halloween-2026-the-ultimate-halloween-event-guide/&comment=2249711&do=findComment';
  if(historicalBoss)entries.push({name:historicalBoss+' · Past Halloween raid',kind:'Archived den reference',note:'Community guides list this area for a previous Halloween event. Its present-day den location, boss and access are unverified.',sources:[halloween,...(historicalBoss==='Scolipede'?['https://mmobreeder.com/raids/scolipede']:[])],historical:true});
  if(halloweenHubAreas[region]===area)entries.push({name:'Halloween event hub',kind:'Past seasonal service',note:'In the 2026 event, the nearby Pumpking and swarm turn-in NPC were reported here. This is not a current event or exact encounter tile.',sources:['https://forums.pokemmo.com/index.php?/topic/201445-changelog-halloween-2026/', 'https://mmobreeder.com/events/halloween'],historical:true});
  const farmRef=root.V5MapNpcCard?.berryPlotReference||(typeof module==='object'&&module.exports&&typeof require==='function'?require('./v5-map-npc-card.js').berryPlotReference:null);
  const farm=farmRef?.(region,area);if(farm)entries.push(farm);
  const moveService=centerMoveServiceReference(region,area);if(moveService)entries.push(moveService);
  return entries;
 }
 // The documented story returns below are walks out of the same physical
 // dungeon (not a scripted relocation like Mr. Fuji's rescue). If the
 // reviewed door-chain planner cannot connect the last completed original
 // scene to its verified exit, keep that exact prior floor visible instead.
 // Source: PokeMMO five-region walkthrough topic 76529 (Sprout Tower,
 // Granite Cave), Johto story guide Burned Tower basement, and topic 187806
 // (Cave of Origin Wallace). A retained original floor is not player location.
 const regionalDepartureOriginSpecs=Object.freeze({
  'Johto|Sprout Tower|handoff:johto:violet-city':{section:'156',exit:'110',kind:'items',id:'flash',key:'o3',script:3},
  'Johto|Burned Tower|handoff:johto:ecruteak-city':{section:'217',exit:'7',kind:'npcs',id:'interaction:johto:burned-tower:beasts-scene',count:3},
  'Hoenn|Granite Cave|handoff:hoenn:route-106':{section:'24_10',exit:'24_7',kind:'items',id:'steel-wing',key:'object0',script:'unresolved'},
  'Hoenn|Cave of Origin|handoff:hoenn:sootopolis-city':{section:'24_42',exit:'24_37',kind:'npcs',id:'interaction:hoenn:cave-of-origin:wallace-sky-pillar',key:'object0',script:'unresolved'},
  'Kanto|Pokémon Mansion|handoff:kanto:cinnabar-island':{section:'1_62',exit:'1_59',kind:'items',id:'secret-key-14',key:'object5',script:'unresolved',expected:'item'},
  'Kanto|Silph Co.|handoff:kanto:saffron-city':{section:'1_57',exit:'1_47',alternates:[{kind:'items',id:'11f-master-ball',key:'object0',script:'unresolved'},{kind:'trainers',id:'npc:kanto:silph-co:11f-boss-giovanni',key:'object2',script:'unresolved'}]},
  'Kanto|S.S. Anne|handoff:kanto:vermilion-city':{section:'1_11',exit:'1_4',kind:'items',id:'hm-cut-12',key:'object0',script:'unresolved'},
  'Hoenn|Aqua Hideout|handoff:hoenn:lilycove-city':{section:'24_25',exit:'24_23',kind:'trainers',id:'npc:hoenn:aqua-hideout:aqua-admin-matt-9',key:'object0',script:'unresolved'},
  'Johto|Team Rocket HQ|handoff:johto:mahogany-town':{section:'248',exit:'247',kind:'items',id:'b2f-hm-whirlpool',key:'o0',script:0}
 });
 function regionalDepartureOriginSpec(region,release,directory,targets){
  const g=targets?.goal,p=targets?.prior,base=g&&regionalDepartureOriginSpecs[g.region+'|'+g.area+'|'+g.id];
  const choice=base?.alternates?.find(x=>x.kind===p?.kind&&x.id===p?.id);
  const spec=base?.alternates?(choice?{...base,...choice}:null):base;
  if(!spec||codes[g.region]!==region||!validRelease(release)||targets.exitRelease!==release||g.kind!=='exits'||g.directHandoff!==true||g.section!==spec.exit||targets.hasPrior!==true||targets.lookupOnly||targets.arrival||targets.navigationArrival||targets.leagueEntry||targets.portalJourney||targets.arrivalJourney||targets.entranceJourney||targets.priorDropArrival||!p||p.region!==g.region||p.area!==g.area||p.section!==spec.section||p.kind!==spec.kind||p.id!==spec.id||p.expected!==(spec.expected||'interaction')||targets.originArea&&targets.originArea!==g.area||targets.originCanonicalArea&&targets.originCanonicalArea!==g.area)return null;
  const a=referenceGroup(directory,p.section),b=referenceGroup(directory,g.section);
  if(!a||!b||a.name!==g.area||b.name!==g.area||!a.ids.includes(g.section)||!b.ids.includes(p.section)||directory.groups[a.name].filter(x=>String(x)===p.section).length!==1||directory.groups[a.name].filter(x=>String(x)===g.section).length!==1)return null;
  if(spec.count?(!Array.isArray(p.sharedMembers)||p.sharedMembers.length!==spec.count||p.region!=='Johto'):p.key!==spec.key||p.script!==spec.script)return null;
  return spec;
 }
 function regionalDepartureOriginProof(region,release,directory,targets,section,matcher=root.V5MapNpcCard?.guideObjectiveMarker,groupMatcher=root.V5MapNpcCard?.guideRegionalSceneGroupMarkers){
  const spec=regionalDepartureOriginSpec(region,release,directory,targets);
  const unit=directory.unit===1?1:32;
  if(!spec||section?.complete_terrain!==true||!Array.isArray(section.markers)||!Array.isArray(section.cells)||!Array.isArray(section.bounds)||section.bounds.length!==4||section.bounds.some(n=>!Number.isSafeInteger(n))||section.bounds[2]<=section.bounds[0]||section.bounds[3]<=section.bounds[1])return null;
  const candidates=spec.count?groupMatcher?.(targets.prior,spec.section,section.markers):[matcher?.(targets.prior,spec.section,section.markers)];
  const covered=m=>m&&section.markers.includes(m)&&m.type==='object'&&typeof m.key==='string'&&section.markers.filter(x=>x.key===m.key).length===1&&Number.isSafeInteger(m.x)&&Number.isSafeInteger(m.z)&&m.x>=section.bounds[0]*unit&&m.z>=section.bounds[1]*unit&&m.x<section.bounds[2]*unit&&m.z<section.bounds[3]*unit&&section.cells.some(c=>m.x>=c.x*unit&&m.z>=c.z*unit&&m.x<(c.x+(c.w||1))*unit&&m.z<(c.z+(c.h||1))*unit);
  if(!Array.isArray(candidates)||candidates.length!==(spec.count||1)||!candidates.every(covered)||new Set(candidates.map(m=>m.key)).size!==candidates.length)return null;
  return {section:spec.section,roomOnly:!!spec.count,marker:spec.count?null:candidates[0]};
 }
 async function verifyRegionalDepartureOrigin({client,region,release,directory,targets,signal,matcher=root.V5MapNpcCard?.guideObjectiveMarker,groupMatcher=root.V5MapNpcCard?.guideRegionalSceneGroupMarkers}){
  const spec=regionalDepartureOriginSpec(region,release,directory,targets);
  if(!spec||signal?.aborted)return null;
  try{
   const {section}=await client.section(region,spec.section,release,signal);
   const proof=regionalDepartureOriginProof(region,release,directory,targets,section,matcher,groupMatcher);
   return proof&&!signal?.aborted?{release,section:proof.section,roomOnly:proof.roomOnly,...(proof.marker?{key:proof.marker.key,x:proof.marker.x,z:proof.marker.z}:{})}:null;
  }catch{return null}
 }
 // Source-linked Sinnoh story-only group appearances. The library helper
 // can be Dawn or Lucas; the original Dawn staging sprite is labelled as
 // such rather than assuming the player's version or current NPC position.
 // The three captive Lake Pokémon are visual context for the existing
 // release-switch objective, never separate fights, catches or marks.
 const regionalDialogueSpecs=Object.freeze({
  '40':{group:'Canalave Library',label:'Canalave Library · 3F',area:'Canalave City',
   source:'https://pokemmo.shoutwiki.com/wiki/Canalave_City',
   note:'Original library story scene · the professor’s assistant may be Dawn or Lucas; positions unverified.',
   actors:[['o2',0,99,8,10,'Professor Rowan','interaction:sinnoh:canalave-city:rowan'],['o3',0,101,7,10,'Dawn','interaction:sinnoh:canalave-city:dawn-library'],['o4',0,148,2,3,'Barry','interaction:sinnoh:canalave-city:barry-library']]},
  '494':{group:'Galactic HQ',label:'Galactic HQ · Control room',area:'Team Galactic HQ',
   source:'https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/',
   note:'Original containment scene · defeat Saturn, then use the release switch; no separate catches.',
   switchKey:'b3',switchId:'interaction:sinnoh:team-galactic-hq:release-switch',
   actors:[['o1',13,153,14,4,'Azelf (containment machine)','interaction:sinnoh:team-galactic-hq:captive-azelf'],['o2',12,152,2,4,'Mesprit (containment machine)','interaction:sinnoh:team-galactic-hq:captive-mesprit'],['o3',11,151,8,10,'Uxie (containment machine)','interaction:sinnoh:team-galactic-hq:captive-uxie']]},
  '0_7':{region:'Hoenn',unit:1,group:'Sootopolis City',label:'Sootopolis City',area:'Sootopolis City',
   source:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-hoenn.html',
   note:'Original Maxie and Archie resolution after Rayquaza; Wallace’s Waterfall gift is a separate step.',
   earlyId:'interaction:hoenn:sootopolis-city:steven-origin',earlyNote:'Original Steven approach before entering the Cave of Origin; current position unverified.',
   actors:[['object6','unresolved',134,20,36,'Steven (Cave of Origin)','interaction:hoenn:sootopolis-city:steven-origin'],['object15','unresolved',196,29,33,'Maxie (legendary resolution)','interaction:hoenn:sootopolis-city:maxie-resolution'],['object16','unresolved',195,31,33,'Archie (legendary resolution)','interaction:hoenn:sootopolis-city:archie-resolution']]},
  '14_10':{region:'Hoenn',unit:1,group:'Mossdeep City',area:'Mossdeep City',
   source:'https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/',
   note:'Original Space Center scene · Steven joins the battle against Team Magma. Current positions and battle tiles unverified.',
   actors:[['object3','unresolved',134,1,8,'Steven (Space Center)','interaction:hoenn:mossdeep-city:steven-space-center'],['object7','unresolved',119,0,8,'Tabitha (Space Center)','interaction:hoenn:mossdeep-city:tabitha-space-center'],['object8','unresolved',196,1,9,'Maxie (Space Center)','interaction:hoenn:mossdeep-city:maxie-space-center']]}
 });
 function regionalDialogueSceneActors(directory,regionName,id,section,d,matcher=root.V5MapNpcCard?.guideObjectiveMarker,placements=root.V5MapNpcCard?.temporaryStoryActorPlacements){
  const spec=regionalDialogueSpecs[id],g=referenceGroup(directory,id);
  if(!spec||regionName!==(spec.region||'Sinnoh')||directory.unit!==(spec.unit||32)||spec.label&&directory.names[id]!==spec.label||g?.name!==spec.group||directory.groups[spec.group].filter(n=>String(n)===id).length!==1||section?.complete_terrain!==true||!Array.isArray(section.markers)||!matcher||!placements)return null;
  const hits=spec.actors.map(([key,script,graphics,x,z,label,npcId])=>{
   const m=matcher({section:id,key,script,expected:'interaction',id:npcId,kind:'npcs',area:spec.area,region:regionName},id,section.markers);
   return m&&m.type==='object'&&m.graphics===graphics&&m.x===x&&m.z===z&&m.referenceLabel===label&&m.referenceSource===spec.source&&m.referenceCandidate===true&&m.referenceKind==='interaction'&&m.referenceNpc===true?m:null;
  });
  const all=hits.filter(Boolean),phase=spec.earlyId?(d?.id===spec.earlyId?hits.slice(0,1):hits.slice(1)):hits;
  if(!phase.every(Boolean)||placements(phase,section,regionName,directory.unit).length!==phase.length)return {all,active:[],note:''};
  const selected=d?.region===regionName&&d.area===spec.area&&d.section===id&&d.kind==='npcs'&&d.expected==='interaction'?matcher(d,id,section.markers):null;
  const active=spec.switchId?d?.id===spec.switchId&&d.key===spec.switchKey&&d.script===10&&selected?.type==='background'&&selected.x===8&&selected.z===5&&selected.referenceSource===spec.source:phase.includes(selected)&&spec.actors.some(([key,script,,,,,npcId])=>d.id===npcId&&d.key===key&&d.script===script);
  return {all,active:active?phase:[],note:active?(spec.earlyId&&d.id===spec.earlyId?spec.earlyNote:spec.note):''};
 }
 function mountSnapshot({host,regionName,release,directory,client,onBack,onLegacy,onStatus=null,onStale=()=>{},initial=null,guideTargets=null}){
  const region=codes[regionName];if(!region||!validRelease(release)||!dict(directory.names))throw Error('Invalid map preview');
  if(guideTargets?.goal?.kind==='rooms'&&(guideTargets.roomRelease!==release||guideRoomSection(directory,guideTargets.goal)!==guideTargets.goal.section))guideTargets=null;
  if(guideTargets?.goal?.variantMembers){const ids=guideVariantSections(directory,guideTargets.goal);guideTargets=ids?{...guideTargets,variantSections:ids}:null;}
  const doc=host.ownerDocument,ns='http://www.w3.org/2000/svg',panel=doc.createElement('section');panel.setAttribute('aria-label',regionName+' map');
  const el=(tag,label,parent=panel)=>{const e=doc.createElement(tag);if(label)e.textContent=label;parent.append(e);return e};
  const button=(label,fn,parent=panel)=>{const b=el('button',label,parent);b.type='button';b.onclick=fn;return b};
  let generation=0,controller=null,closed=false,selected=null,requested=null,history=[],overview=null,scriptedLabSelected=false;
  const overviewData=directory.overview?.schema===1&&[1,32].includes(directory.overview.unit)&&Array.isArray(directory.overview.components)&&directory.overview.components.length<=1000?directory.overview:null;
  const rows=placeRows(regionName,directory.names,directory.groups).sort((a,b)=>collator.compare(a.name,b.name)||collator.compare(a.id,b.id));
  const label=id=>own(directory.names,String(id))?directory.names[String(id)]:'Section '+id;
  const finaleLabels=regionName==='Johto'?{...johtoFinaleDirectory(directory,'Indigo Plateau'),...johtoFinaleDirectory(directory,'Victory Road')}:{};
  const presentLabel=id=>finaleLabels[String(id)]||displayReferenceSection(regionName,directory.names,String(id),directory.groups)||label(id);
  const cache=tileCache(),pointers=new Map();
  let scene=null,frame=0,regionCamera=null,suppressTap=false;
  const toolbar=el('div','');toolbar.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap';
  button('↑ World map',onBack,toolbar);
  const overviewButton=button('↑ Region overview',()=>renderOverview(regionCamera?.component??0,regionCamera),toolbar);
  const back=button('← Previous section',()=>{const prior=history.at(-1);if(prior)void open(prior.id,false,prior)},toolbar);back.hidden=true;
  const find=button('Find',()=>toggleSearch(searchPanel.hidden),toolbar);
  const more=el('details','',toolbar);el('summary','Options',more);
  button('Full map / offline preview',onLegacy,more);
  const note=el('p','',more);note.className='muted';
  const searchPanel=el('div','');searchPanel.hidden=true;searchPanel.style.cssText='padding:6px 0';
  const search=el('input','',searchPanel);search.type='search';search.placeholder='Find a city, route or floor';search.setAttribute('aria-label','Find area or floor');search.style.cssText='width:100%;padding:9px;border-radius:7px';
  const picker=el('select','',searchPanel);picker.setAttribute('aria-label','Choose section');picker.style.cssText='max-width:100%;font:inherit;padding:7px;margin:4px 6px 4px 0';
  const openButton=button('Open area',()=>void open(picker.value),searchPanel);
  const matches=el('span','',searchPanel);matches.className='muted';matches.setAttribute('aria-live','polite');
  const title=el('h2',regionName);title.style.cssText='font-size:18px;margin:8px 0;overflow-wrap:anywhere';
  const componentPicker=el('select','');componentPicker.setAttribute('aria-label','Regional map component');componentPicker.style.cssText='font:inherit;max-width:100%;padding:6px;margin:0 0 6px';componentPicker.hidden=true;
  if(overviewData)for(const [i,c] of overviewData.components.entries()){const o=el('option',String(c.name||'Component '+(i+1)),componentPicker);o.value=String(i)}
  componentPicker.onchange=()=>renderOverview(Number(componentPicker.value));
  const explore=el('details','');explore.hidden=true;
  const summary=el('summary','Explore this area',explore);summary.style.cssText='cursor:pointer;padding:8px 0;color:#a8e4da';
  const sightingPreview=doc.body?.classList.contains('sighting-embed');
  const floors=el('select','',guideTargets?.goal||doc.body?.classList.contains('guide-embed')||sightingPreview?panel:explore);if(sightingPreview)floors.dataset.sightingFloor='';floors.setAttribute('aria-label','Browse sections in this area');floors.style.cssText='font:inherit;max-width:100%;padding:7px;margin-bottom:6px';
  floors.onchange=()=>{if(floors.value)void open(floors.value)};
  const categories=el('div','',explore);categories.style.cssText='display:flex;flex-wrap:wrap;gap:4px';
  const points=el('div','',explore);points.style.cssText='display:grid;max-height:25dvh;overflow:auto;overscroll-behavior:contain;gap:4px;padding:6px 0';
  const featureDialog=el('dialog','');featureDialog.setAttribute('aria-label','PokeMMO area references');
  featureDialog.style.cssText='width:min(520px,calc(100% - 24px));max-height:78dvh;overflow:auto;border:1px solid #486473;border-radius:12px;padding:14px;background:#10212d;color:#edf5f8;overflow-wrap:anywhere';
  const closeFeatures=()=>{if(featureDialog.open)featureDialog.close()};button('Close',closeFeatures,featureDialog);
  featureDialog.onclick=e=>{if(e.target!==featureDialog)return;const r=featureDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeFeatures()};
  const featureBody=el('div','',featureDialog),featureButton=button('PokeMMO area references',()=>{if(!featureDialog.open)featureDialog.showModal()},explore);
  featureButton.hidden=true;
  function areaFeatures(area){
   closeFeatures();featureBody.replaceChildren();
   const refs=guideTargets?.goal&&!guideTargets.lookupOnly||doc.body?.classList.contains('guide-embed')?[]:regionalFeatureReferences(regionName,area);
   featureButton.hidden=!refs.length;
   if(!refs.length)return false;
   featureButton.textContent='PokeMMO area references ('+refs.length+')';
   el('h2',area+' · PokeMMO references',featureBody);
   el('p','Source-listed area references, not exact positions or confirmed active events.',featureBody);
   function show(r,parent){el('strong',r.name,parent);el('p',r.note,parent);for(const source of r.sources){try{const u=new URL(source);if(u.protocol!=='https:'||!['forums.pokemmo.com','pokemmo.info','scatteredwolf.github.io','support.pokemmo.com','mmobreeder.com','pokemmo-guide.netlify.app','www.pikammo.fr'].includes(u.hostname)||u.username||u.password||u.port)continue;const a=el('a','Source · '+u.hostname,parent);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.style.display='block'}catch{}}}
   for(const r of refs.filter(r=>!r.historical))show(r,featureBody);
   const old=refs.filter(r=>r.historical);if(old.length){const details=el('details','',featureBody);el('summary','Past events ('+old.length+')',details);for(const r of old)show(r,details)}
   return true;
  }
  function exploreArea(id,group,markers){
   const alternatives=guideTargets?.variantSections?.includes(id)?guideTargets.variantSections:[];
   const sectionIds=visibleAreaSections(regionName,directory.names,group?.ids||[],id,alternatives);
   floors.replaceChildren();floors.hidden=sectionIds.length<2;
   if(!floors.hidden){
    for(const key of sectionIds){const o=el('option',(alternatives.includes(key)?'Reference view · ':'')+presentLabel(key)+' ['+key+']',floors);o.value=key}
    floors.value=id;
   }
   categories.replaceChildren();points.replaceChildren();
   const hasFeatures=areaFeatures(root.V5MapNpcCard?.regionalAreaName?.(regionName,group?.name||label(id))||group?.name||label(id));
   explore.hidden=(floors.parentElement!==explore||floors.hidden)&&!markers.length&&!hasFeatures;
   summary.textContent=[floors.hidden?'':sectionIds.length+' sections',markers.length?markers.length+' map markers':'',hasFeatures?'PokeMMO references':''].filter(Boolean).join(' · ');
   const groups=new Map();
   for(const entry of markers){
    const key=markerGroup(entry.m);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(entry);
   }
   function list(key,tab){
    points.replaceChildren();
    for(const b of categories.children){
     b.setAttribute('aria-pressed',String(b===tab));
     b.style.background=b===tab?'#17655a':'';
    }
    for(const e of groups.get(key)){
     const b=button(e.title+' · '+e.m.x+', '+e.m.z,()=>{
      explore.open=false;
      const fitScale=Math.min(svg.clientWidth/scene.width,svg.clientHeight/scene.height);
      scene.camera={cx:e.x,cy:e.y,zoom:Math.min(16,Math.max(scene.camera.zoom,20/Math.max(.01,fitScale)))};
      redraw();e.inspect();if(!panel.querySelector('dialog[open]'))svg.focus({preventScroll:true});
     },points);b.style.textAlign='left';
    }
   }
   for(const key of ['Trainers','Items','Exits','Other']){
    if(!groups.has(key))continue;
    const tab=button(key+' ('+groups.get(key).length+')',()=>list(key,tab),categories);
    if(categories.children.length===1)list(key,tab);
   }
  }
  const appearanceStrip=el('div','');appearanceStrip.hidden=true;appearanceStrip.dataset.guideSceneGroupPreview='';appearanceStrip.setAttribute('aria-label','Original NPC appearance reference');
  appearanceStrip.style.cssText='display:flex;align-items:center;gap:6px;height:44px;padding:2px 6px;max-width:100%;overflow:hidden;background:#14242f;color:#d6e8e9';
  const view=el('div','');view.style.cssText='position:relative;overflow:hidden;height:clamp(260px,calc(100dvh - 255px),800px);background:#132e40;border:1px solid #486473;border-radius:10px;';
  const svg=doc.createElementNS(ns,'svg');svg.setAttribute('role','group');svg.setAttribute('aria-label','Map viewport, drag to pan or pinch to zoom');svg.setAttribute('tabindex','0');
  svg.style.cssText='display:block;width:100%;height:100%;touch-action:none;user-select:none;cursor:grab;image-rendering:pixelated';view.append(svg);
  const controls=el('div','',view);controls.style.cssText='position:absolute;top:9px;right:9px;display:flex;gap:5px;align-items:center';
  const minus=button('−',()=>scaleBy(1/1.6),controls),fit=button('Fit',()=>resetCamera(true),controls),plus=button('+',()=>scaleBy(1.6),controls);
  const scriptedLabButton=button('Lab after escort',()=>{if(selected==='3_0'&&guideTargets?.portalJourney?.release===release&&guideTargets.portalJourney.scriptedLab?.to===kantoLabId&&!scriptedLabButton.hidden){scriptedLabSelected=true;void open(kantoLabId)}},controls);scriptedLabButton.hidden=true;scriptedLabButton.dataset.guideScriptedLab='';scriptedLabButton.style.minHeight='42px';
  const gymReferenceButton=button('Gym reference',()=>{if(!gymReferenceButton.hidden&&guideTargets?.portalJourney?.cityGymApproach===true)void open(guideTargets.goal.section)},controls);gymReferenceButton.hidden=true;gymReferenceButton.dataset.guideGymReference='';gymReferenceButton.style.minHeight='42px';
  const previousExitMap=button('Exit map',()=>{if(guideTargets?.goal?.kind==='exits')void open(guideTargets.goal.section)},controls);previousExitMap.hidden=true;previousExitMap.dataset.guidePreviousExitMap='';previousExitMap.style.minHeight='42px';
  for(const [b,name] of [[minus,'Zoom out'],[fit,'Fit map'],[plus,'Zoom in']]){b.setAttribute('aria-label',name);b.style.cssText='min-width:42px;min-height:42px;background:#142a38ef;box-shadow:0 1px 5px #08141e66'}
  // Guide controls belong beside the floor picker, not over the map.
  // A ladder at the upper edge must always remain directly tappable.
  const dockedGuide=doc.body?.classList.contains('guide-embed')&&guideTargets?.goal&&!guideTargets.lookupOnly;
  const guideControlRow=dockedGuide?doc.createElement('div'):null;
  if(guideControlRow){
   guideControlRow.dataset.guideMapControls='';guideControlRow.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;max-width:100%;margin:0 0 4px';
   panel.insertBefore(guideControlRow,floors);guideControlRow.append(floors,controls);
   floors.style.minWidth='0';floors.style.flex='1 1 100px';floors.style.margin='0';
   controls.style.cssText='display:flex;gap:5px;align-items:center;flex:0 1 auto;max-width:100%;flex-wrap:wrap';
  }
  const info=el('div','');info.style.cssText='margin:5px 0;font-size:14px';info.setAttribute('role','status');
  const links=el('div','');links.style.cssText='display:flex;gap:5px;flex-wrap:wrap';
  const retry=button('Retry visible terrain',()=>{retry.hidden=true;redraw(true)});retry.hidden=true;
  if(sightingPreview){view.dataset.sightingView='';for(const node of [toolbar,searchPanel,title,componentPicker,explore,links])node.dataset.sightingHide='';}
  function guidePresentation(found){
   if(!found){previousExitMap.hidden=true;gymReferenceButton.hidden=true;delete view.dataset.guidePreviousRoom;delete view.dataset.guideRoomReference;}
   if(!guideTargets?.goal||guideTargets.lookupOnly)return;
   for(const node of [toolbar,searchPanel,title,componentPicker,explore,links]){
    if(found)node.dataset.guideHide='';else delete node.dataset.guideHide;
   }
   view.style.height=found?'max(240px,calc(100dvh - '+Math.max(76,guideControlRow?Math.ceil(guideControlRow.getBoundingClientRect().height)+34:76)+'px))':'clamp(260px,calc(100dvh - 255px),800px)';
  }

  const npc=globalThis.V5MapNpcCard?.mount(panel,response=>readJson(response,1048576),undefined,undefined,regionName);
  const status=el('p','');status.className='muted';status.setAttribute('role','status');
  function setStatus(s){if(onStatus)onStatus(s);else status.textContent=s}
  function cancelOverview(){overview?.stream?.dispose();overview=null}
  function dispose(){closed=true;generation++;controller?.abort();cancelOverview();npc?.close();closeFeatures();resizeObserver?.disconnect();if(frame)cancelAnimationFrame(frame)}
  function filter(){
   const previous=picker.value,q=search.value.trim();
   const subset=q?searchPlaces(rows,q,rows.length):rows;
   if(q&&own(directory.names,q)&&!subset.some(row=>row.id===q)){
    const byId=rows.find(row=>row.id===q);if(byId)subset.push(byId);
   }
   const fragment=doc.createDocumentFragment();
   for(const {name,display,id} of subset){const o=el('option',(display||name)+' ['+id+']',fragment);o.value=id}
   picker.replaceChildren(fragment);
   if(subset.some(r=>r.id===previous))picker.value=previous;
   openButton.disabled=!subset.length;matches.textContent=' '+subset.length+' matching sections';
  }
  function toggleSearch(show){find.setAttribute('aria-expanded',String(show));searchPanel.hidden=!show;if(show){filter();search.focus()}}
  search.oninput=filter;search.onkeydown=e=>{if(e.key==='Enter'&&picker.options.length===1)void open(picker.value);if(e.key==='Escape'){toggleSearch(false);find.focus()}};
  const draw=(tag,attrs,parent=svg)=>{const e=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e};
  function drawReferencePath(points,description){
   const g=draw('g',{'pointer-events':'none',role:'img','aria-label':description,'data-guide-reference-path':''});
   for(const [color,width] of [['#142a2c','6'],['#85f7cc','3']])draw('polyline',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:color,'stroke-width':width,'stroke-dasharray':'6 4','vector-effect':'non-scaling-stroke','stroke-linejoin':'round','stroke-linecap':'round'},g);
  }
  function prepare(width,height,prior){
   closeFeatures();featureButton.hidden=true;explore.hidden=true;explore.open=false;points.replaceChildren();categories.replaceChildren();floors.replaceChildren();
   pointers.clear();suppressTap=false;npc?.close();retry.hidden=true;toggleSearch(false);svg.style.cursor='grab';
   svg.replaceChildren();links.replaceChildren();info.replaceChildren();appearanceStrip.replaceChildren();appearanceStrip.hidden=true;scriptedLabButton.hidden=true;view.removeAttribute('data-scene-preview');
   scene={width,height,camera:prior?{...prior}:{cx:width/2,cy:height/2,zoom:1}};
  }
  function box(){
   return cameraBox(scene.width,scene.height,Math.max(1,svg.clientWidth),Math.max(1,svg.clientHeight),scene.camera);
  }
  function redraw(retry=false){
   if(closed||!scene)return;
   const b=box();scene.camera={cx:b.x+b.w/2,cy:b.y+b.h/2,zoom:b.zoom};
   svg.setAttribute('viewBox',[b.x,b.y,b.w,b.h].join(' '));minus.disabled=b.zoom<=1;plus.disabled=b.zoom>=16;
   if(overview){placeLabels(overview,b);overview.stream?.update(overview.tiles,b,retry)}
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;redraw()})}
  const resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;resizeObserver?.observe(svg);
  function resetCamera(retry=false){if(scene){scene.camera.zoom=1;redraw(retry)}}
  function move(from,to,ratio){
   if(!scene)return;
   const b=box(),rect=svg.getBoundingClientRect(),camera=scene.camera;
   camera.zoom=Math.max(1,Math.min(16,b.zoom*ratio));
   const scale=b.scale*camera.zoom/b.zoom;
   camera.cx=b.x+(from.x-rect.left)/b.scale-(to.x-rect.left-rect.width/2)/scale;
   camera.cy=b.y+(from.y-rect.top)/b.scale-(to.y-rect.top-rect.height/2)/scale;
   schedule();
  }
  function scaleBy(ratio){const r=svg.getBoundingClientRect(),p={x:r.left+r.width/2,y:r.top+r.height/2};move(p,p,ratio)}
  svg.addEventListener('wheel',e=>{
   if(!scene||!e.deltaY)return;
   e.preventDefault();const at={x:e.clientX,y:e.clientY};move(at,at,e.deltaY>0?.8:1.25);
  },{passive:false});
  svg.addEventListener('keydown',e=>{
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(!scene)return;
   if(delta){const b=box();scene.camera.cx+=delta[0]*b.w*.2;scene.camera.cy+=delta[1]*b.h*.2;schedule()}
   else if(e.key==='+'||e.key==='=')scaleBy(1.6);else if(e.key==='-')scaleBy(1/1.6);else if(e.key==='0')resetCamera();else return;
   e.preventDefault();
  });
  const gesture=()=>{
   const [a,b]=pointers.values();if(!b)return a;
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  };
  svg.addEventListener('pointerdown',e=>{
   if(!scene||e.button!==0||pointers.size>=2)return;
   suppressTap=pointers.size>0;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   try{e.target.setPointerCapture(e.pointerId)}catch{}
   svg.style.cursor='grabbing';
  });
  svg.addEventListener('pointermove',e=>{
   const old=pointers.get(e.pointerId);if(!old)return;
   if(!suppressTap&&Math.hypot(e.clientX-old.x,e.clientY-old.y)<5)return;
   suppressTap=true;const before=gesture();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   const after=gesture();move(before,after,before.span?after.span/before.span:1);
  });
  const end=e=>{pointers.delete(e.pointerId);if(!pointers.size)svg.style.cursor='grab'};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,end);
  svg.addEventListener('click',e=>{if(suppressTap&&e.detail){e.preventDefault();e.stopImmediatePropagation()}},true);
  // Label boxes live in map coordinates but stay the same size in screen pixels.
  function placeLabels(state,b){
   const vw=svg.clientWidth,vh=svg.clientHeight,used=[{x:vw-165,y:0,w:165,h:58}];
   if(!vw||!vh)return;
   for(const item of state.labels){
    const {g,x,y,line,dot,tag,width}=item,px=(x-b.x)*b.scale,py=(y-b.y)*b.scale;
    if(px<0||py<0||px>vw||py>vh){g.setAttribute('visibility','hidden');continue}
    g.setAttribute('visibility','visible');g.setAttribute('transform','translate('+x+' '+y+') scale('+1/b.scale+')');
    const w=width,h=24;
    const candidates=[[-w/2,-h-8],[-w/2,8],[9,-h/2],[-w-9,-h/2],[-w/2,-h-36],[-w/2,36]];
    const offset=candidates.find(([dx,dy])=>{
     const left=px+dx,top=py+dy;
     return left>=3&&top>=3&&left+w<=vw-3&&top+h<=vh-3&&!used.some(r=>left<r.x+r.w+3&&left+w+3>r.x&&top<r.y+r.h+3&&top+h+3>r.y);
    });
    tag.setAttribute('visibility',offset?'visible':'hidden');line.setAttribute('visibility',offset?'visible':'hidden');
    dot.setAttribute('r',offset?3.5:2.7);
    if(!offset)continue;
    const [dx,dy]=offset;used.push({x:px+dx,y:py+dy,w,h});tag.setAttribute('transform','translate('+dx+' '+dy+')');
    line.setAttribute('x2',dx+w/2);line.setAttribute('y2',dy+h/2);
   }
  }
  function addLabels(state){
   const anchors=anchorsFor(state.tiles),measure=doc.createElement('canvas').getContext('2d');
   measure.font='600 12px system-ui';
   const priority=n=>/\b(Town|City|Village)\b/i.test(n)?0:/^Route\b/i.test(n)?1:2;
   anchors.sort((a,b)=>priority(label(a.section))-priority(label(b.section))||collator.compare(label(a.section),label(b.section)));
   for(const a of anchors){
    const name=label(a.section),w=Math.min(185,Math.ceil(measure.measureText(name).width)+18);
    const g=draw('g',{'data-area-label':a.section,'aria-hidden':'true'});g.style.cursor='pointer';g.onclick=()=>void open(a.section);
    const line=draw('line',{stroke:'#c4e0de','stroke-width':1.3,'pointer-events':'none'},g);
    const dot=draw('circle',{r:3,fill:priority(name)===0?'#ffd67f':'#96e1d3',stroke:'#0b2232','stroke-width':1.5},g);
    const tag=draw('g',{},g);draw('rect',{width:w,height:24,rx:6,fill:'#0e2536ed',stroke:'#74959e'},tag);
    const t=draw('text',{x:w/2,y:16,'text-anchor':'middle','font-size':12,'font-weight':600,fill:'#f4fafc'},tag);
    if(w===185){t.setAttribute('textLength','167');t.setAttribute('lengthAdjust','spacingAndGlyphs')}
    t.textContent=name;state.labels.push({...a,g,line,dot,tag,width:w});
   }
  }
  function renderOverview(component=0,prior=null){
   if(!overviewData||closed)return;
   const comp=overviewData.components[component],cells=comp?.cells;if(!Array.isArray(cells)||!cells.length||cells.length>4096)return;
   const good=cells.filter(c=>dict(c)&&validId(c.id)&&own(directory.names,c.id)&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&(c.w===undefined||Number.isFinite(c.w)&&c.w>0)&&(c.h===undefined||Number.isFinite(c.h)&&c.h>0)&&(!c.image||validRelease(c.image)));
   if(good.length!==cells.length){setStatus('Invalid regional layout. Use full map preview.');return}
   const unit=overviewData.unit,x0=Math.min(...cells.map(c=>c.x)),z0=Math.min(...cells.map(c=>c.z)),width=(Math.max(...cells.map(c=>c.x+(c.w||1)))-x0)*unit,height=(Math.max(...cells.map(c=>c.z+(c.h||1)))-z0)*unit;
   if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||width>100000||height>100000){setStatus('Invalid regional bounds.');return}
   generation++;controller?.abort();cancelOverview();selected=null;requested=null;history=[];back.hidden=true;overviewButton.hidden=true;
   componentPicker.hidden=overviewData.components.length<=1;componentPicker.value=String(component);
   prepare(width,height,prior?.camera);guidePresentation(false);
   const state={component,width,height,tiles:[],labels:[],nodes:new Map()};overview=state;
   const seen=new Set();
   for(const c of cells){
    const g=draw('g',seen.has(c.id)?{'aria-hidden':'true'}:{role:'button',tabindex:0,'aria-label':'Open '+label(c.id)});seen.add(c.id);
    g.onclick=()=>void open(c.id);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();void open(c.id)}};
    const attrs={x:(c.x-x0)*unit,y:(c.z-z0)*unit,width:(c.w||1)*unit,height:(c.h||1)*unit};
    draw('rect',{...attrs,fill:'#25495a',stroke:'#487080','stroke-width':.8,'vector-effect':'non-scaling-stroke'},g);
    state.tiles.push({...attrs,id:c.image,section:c.id});
    if(c.image){
     const node=draw('image',{...attrs,preserveAspectRatio:'none','pointer-events':'none'},g);
     if(!state.nodes.has(c.image))state.nodes.set(c.image,[]);state.nodes.get(c.image).push(node);
    }
    draw('title',{},g).textContent=label(c.id);
   }
   addLabels(state);
   state.stream=streamTiles({
    cache,parallel:doc.defaultView.navigator.connection?.saveData?1:2,
    request:(ids,signal)=>client.tiles(region,component,ids,release,signal),
    paint:(id,image)=>{for(const node of state.nodes.get(id))node.setAttribute('href',image)},
    progress:({pending,failed,loaded})=>{
     if(closed||overview!==state||requested!==null)return;
     retry.hidden=!failed;
     setStatus(failed?'Some terrain could not load. You can still open an area.':pending?'Loading terrain · '+loaded+' of '+(pending+loaded)+' images':'Tap an area to open it. Pinch or scroll to zoom.');
    },
    stale:()=>{if(overview!==state||closed)return;setStatus('Checking for a newer map…');onStale()}
   });
   title.textContent=regionName+' · regional overview';
   info.textContent=comp.review?'Map seams under review.':'';
   note.textContent='Native terrain reference. Movement and access still need in-game verification.';
   redraw();
  }
  function render(id,p,prior,entry,movingAppearance=null){
   const s=p.section,unit=directory.unit===1?1:32,b=s.bounds;
   if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[2]<=b[0]||b[3]<=b[1])throw Error('Invalid area bounds');
   const [x,z,x1,z1]=b,w=(x1-x)*unit,h=(z1-z)*unit;if(w>100000||h>100000)throw Error('Area bounds too large');
   cancelOverview();overviewButton.hidden=!overviewData?.components.length;componentPicker.hidden=true;
   prepare(w,h,prior?.camera);guidePresentation(false);info.textContent='Tap a doorway, staircase or interaction.';
   const diagnostic=elevatorArtwork(p,region,id);
   if(diagnostic){
    draw('image',{x:0,y:0,width:w,height:h,href:diagnostic,preserveAspectRatio:'xMidYMid meet','aria-label':'Native elevator artwork preview'});
    exploreArea(id,referenceGroup(directory,id),[]);
    title.textContent=presentLabel(id)+' · '+id;info.textContent='Native elevator artwork preview. Its tile alignment and walking paths are not verified.';
    note.textContent='Separate artwork reference; no movement overlay is applied.';redraw();return;
   }

   for(const c of s.cells){if(!Number.isFinite(c.x)||!Number.isFinite(c.z))continue;const attrs={x:(c.x-x)*unit,y:(c.z-z)*unit,width:(c.w||1)*unit,height:(c.h||1)*unit};const image=p.images[c.image];if(imageUrl(image))draw('image',{...attrs,href:image,preserveAspectRatio:'none'});else draw('rect',{...attrs,fill:'#354550'})}
   const group=referenceGroup(directory,id),markers=[],tileItems=new Map();
   const nativeMarkers=Array.isArray(s.markers)?s.markers:[];
   const journey=guideTargets?.portalJourney?.release===release?guideTargets.portalJourney:null;
   const chainRoom=guideJourneyRoom(journey,id,entry,selected===null);
   const orderedExpected=journey?.ordered&&chainRoom?(chainRoom.exit||guideTargets.goal?.goal):null;
   const orderedPortal=desc=>desc?root.V5MapNpcCard?.guideWarpMarker?.({...desc,strictReciprocal:true},nativeMarkers):null;
   const orderedFrom=journey?.ordered&&chainRoom?(chainRoom.sourceObjective?root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.prior,id,nativeMarkers):orderedPortal(chainRoom.entry)):null,orderedTo=orderedPortal(orderedExpected);
   const orderedSourceValid=orderedFrom&&(chainRoom?.sourceObjective?!orderedFrom.referenceMapOnly&&(chainRoom.sourceWalkMarker===true?storyEntryMarker(orderedFrom,chainRoom.storySourceMarker):pickupApproachMarker(orderedFrom)&&(!chainRoom.sourceMarker||graniteObjectiveMarker(orderedFrom,chainRoom.sourceMarker))&&(!chainRoom.storySourceMarker||storyEntryMarker(orderedFrom,chainRoom.storySourceMarker,true))):warpHitBox(orderedFrom,s,directory.names,unit));
   const orderedPoints=chainRoom?.walkSupported!==false&&orderedSourceValid&&orderedTo&&warpHitBox(orderedTo,s,directory.names,unit)?guideReferenceWalk(s,unit,orderedFrom,orderedTo,{portalEndpoints:true}):null;
   const orderedReady=orderedPoints?.length>1;
   const orderedFinal=chainRoom?.destinationUnverified?root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.goal,id,nativeMarkers):null;
   const openingStartCue=chainRoom?.openingStartCue&&s.complete_terrain===true&&orderedTo&&warpHitBox(orderedTo,s,directory.names,unit)&&nativeMarkers.filter(m=>m.type==='warp'&&m.x===orderedTo.x&&m.z===orderedTo.z).length===1;
   const openingOutdoor=chainRoom?.openingOutdoor&&s.complete_terrain===true&&orderedSourceValid&&nativeMarkers.filter(m=>m.type==='warp'&&m.x===orderedFrom.x&&m.z===orderedFrom.z).length===1;
   const orderedCue=openingStartCue||openingOutdoor||chainRoom?.storySourceCue&&storyEntryMarker(orderedFrom,chainRoom.storySourceMarker)&&orderedTo&&warpHitBox(orderedTo,s,directory.names,unit)||chainRoom?.storyPortalCue&&orderedSourceValid&&orderedTo&&warpHitBox(orderedTo,s,directory.names,unit)||chainRoom?.sourceUnverified&&graniteObjectiveMarker(orderedFrom,chainRoom.sourceMarker)&&orderedTo&&warpHitBox(orderedTo,s,directory.names,unit)||chainRoom?.destinationUnverified&&orderedSourceValid&&(chainRoom.storyDestinationMarker?storyEntryMarker(orderedFinal,chainRoom.storyDestinationMarker):graniteObjectiveMarker(orderedFinal,chainRoom.destinationMarker));
   const orderedSkip=journey?.ordered&&journey.rooms.some(r=>r.section===id)&&!orderedReady&&!orderedCue&&!((journey.kantoSabrinaRoute12South||journey.kantoSabrinaRoute8Return||journey.kantoSaffronGymArrival||journey.kantoSaffronSilphArrival||journey.kantoRoute8TeaDeparture||journey.kantoRoute8TeaArrival||journey.kantoRoute12Approach||journey.kantoRoute15Approach||journey.kantoRoute15EastReturn||journey.kantoRoute12NorthReturn||(journey.kantoSafariDeparture||journey.kantoSafariGoldTeeth||journey.kantoSafariReturn||journey.kantoSafariWarden||journey.kantoWardenEastDeparture)&&!chainRoom?.exit)&&chainRoom);
   const coastalDoorCue=(journey?.kantoSabrinaRoute12South||journey?.kantoSabrinaRoute8Return||journey?.kantoSaffronGymArrival||journey?.kantoSaffronSilphArrival||journey?.kantoRoute8TeaDeparture||journey?.kantoRoute8TeaArrival||journey?.kantoRoute12Approach||journey?.kantoRoute15Approach||journey?.kantoRoute15EastReturn||journey?.kantoRoute12NorthReturn)&&chainRoom?.exit&&orderedTo&&unconditionalGuideDoor(orderedTo)&&warpHitBox(orderedTo,s,directory.names,unit);
   const orderedNext=orderedReady||orderedCue||coastalDoorCue?orderedTo:null;

   const billDepartureRequested=doc.body?.classList.contains('guide-embed')&&guideTargets?.kantoBillDeparture===true&&!guideTargets.lookupOnly&&guideTargets.roomRelease===release;
   const leavingBill=billDepartureRequested&&kantoBillDepartureScope(region,release,directory,guideTargets);
   const billDepartureSourceValid=leavingBill&&id===billCottage&&kantoBillRoomProof(s,guideTargets.prior);
   const sceneRoom=!billDepartureRequested&&guideTargets?.goal?.kind==='rooms'&&guideTargets.roomRelease===release&&guideRoomSection(directory,guideTargets.goal)===id&&s.complete_terrain===true;
   const sceneActor=sceneRoom?root.V5MapNpcCard?.guideRoomAppearance?.(guideTargets.goal,id,nativeMarkers):null;
   const sceneAlternate=sceneRoom?root.V5MapNpcCard?.guideRoomAlternateAppearance?.(guideTargets.goal,id,nativeMarkers):null;
   const sceneGroup=sceneRoom?root.V5MapNpcCard?.regionalRoomAppearanceActors?.(guideTargets.goal,guideTargets.roomAppearances,id,s,unit)||[]:[];
   const sceneGroupSet=new Set(sceneGroup);
   const activeGuide=doc.body?.classList.contains('guide-embed')&&guideTargets&&!guideTargets.lookupOnly&&s.complete_terrain===true;
   const route12SouthProof=activeGuide&&journey?.kantoRoute12SouthDeparture===true&&id===fujiRoute12Id?kantoRoute12ClearedProof(s,guideTargets.prior):null;
   const route12SouthPath=route12SouthProof?kantoRoute12SouthWalk(s,guideTargets.prior,journey.candidates):null;
   const cornerPosterProof=activeGuide&&id===celadonCornerId?kantoCornerPosterProof(region,release,directory,guideTargets,s):null;
   const cornerPosterWalk=cornerPosterProof?kantoCornerPosterWalk(s,cornerPosterProof):null;
   const hideoutPosterProof=activeGuide&&journey?.kantoHideoutPoster===true&&id===celadonCornerId?kantoHideoutPosterProof(region,release,directory,guideTargets,s):null;
   const hideoutScopeProof=activeGuide&&id==='1_45'&&sceneRoom?kantoHideoutScopeProof(region,release,directory,guideTargets,s):null;
   const stagedActors=activeGuide?new Set(root.V5MapNpcCard?.guideStoryStagingActors?.(regionName,id,nativeMarkers)||[]):new Set();
   // A directly selected objective still keeps its reviewed native marker.
   // The phase-specific filter is only presentation, not collision or routing.
   // A manually completed original guard scene may show the conditional
   // reference without the old guard sprite; leave normal maps unchanged.
   if(route12SouthPath?.points?.length>1)stagedActors.add(route12SouthProof.actor);
   const sabrinaClearedProof=activeGuide&&journey?.kantoSabrinaRoute12South===true&&id===fujiRoute12Id?kantoRoute12ClearedProof(s,guideTargets.snorlaxPrior):null;
   if(sabrinaClearedProof)stagedActors.add(sabrinaClearedProof.actor);
   if(cornerPosterProof&&cornerPosterWalk?.length>1)stagedActors.add(cornerPosterProof.guard);
   if(hideoutPosterProof&&journey.initialWalk)stagedActors.add(hideoutPosterProof.guard);
   if(hideoutScopeProof)stagedActors.add(hideoutScopeProof.boss);
   const silphDepartedGary=activeGuide&&journey?.kantoSilphBoardroomDeparture===true&&id===silph7FId?kantoSilphGaryActor(s,guideTargets.prior):null;
   if(silphDepartedGary)stagedActors.add(silphDepartedGary);
   const silphPresidentProof=activeGuide&&journey?.kantoSilphPresidentApproach===true&&id===silph11FId?kantoSilphPresidentWalk(s,guideTargets.goal,guideTargets.prior):null;
   if(silphPresidentProof)for(const actor of silphPresidentProof.clearedActors)stagedActors.add(actor);
   const silphExitProof=activeGuide&&journey?.kantoSilphExit===true&&id===silph11FId?kantoSilphExitWalk(s,guideTargets,kantoSilphLiftDoor(s,directory,silph11FId)):null;
   if(silphExitProof)for(const actor of silphExitProof.actors)stagedActors.add(actor);
   const selectedActor=activeGuide&&guideTargets.goal?.kind!=='rooms'?root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.goal,id,nativeMarkers):null;
   const openingActor=activeGuide&&openingOutdoor?kantoOpeningActor(s,guideTargets.goal):null;
   const labBack=activeGuide&&scriptedLabSelected&&id===kantoLabId&&journey?.scriptedLab?.to===id?root.V5MapNpcCard?.guideWarpMarker?.(journey.scriptedLab.back,nativeMarkers):null;
   const starterLab=!!(labBack&&s.complete_terrain===true&&warpHitBox(labBack,s,directory.names,unit)&&kantoLabDirectory(directory));
   const labStarter=starterLab?kantoLabStarterProof(s):null;
   const rivalLab=doc.body?.classList.contains('guide-embed')&&id===kantoLabId&&kantoRivalScope(region,release,directory,guideTargets);
   const labRival=rivalLab?kantoLabRivalProof(s,guideTargets.goal):null;
   const labStaged=labStarter?new Set(labStarter.actors):new Set(labRival?[labRival.actor]:[]);
   const dialogueScene=activeGuide?regionalDialogueSceneActors(directory,regionName,id,s,guideTargets.goal):null;
   if(dialogueScene)for(const actor of dialogueScene.all)stagedActors.add(actor);
   const lobbyWhitney=activeGuide?goldenrodLobbyWhitney(directory,regionName,id,nativeMarkers):null;
   const lobbyGuard=activeGuide?goldenrodLobbyActor(directory,regionName,id,nativeMarkers,'guard'):null;
   const lobbySilver=activeGuide?goldenrodLobbyActor(directory,regionName,id,nativeMarkers,'silver'):null;
   for(const actor of [lobbyWhitney,lobbyGuard,lobbySilver])if(actor)stagedActors.add(actor);
   const guardScene=activeGuide&&guideTargets.exitRelease===release&&lobbyGuard?goldenrodGuardAppearance(directory,regionName,id,s,guideTargets.goal,root.V5MapNpcCard?.guideWarpMarker):null;
   // Keep Whitney's lobby appearance separate from her Gym battle and from
   // the takeover. The receptionist remains the actual quest target.
   const radioQuizScene=lobbyWhitney&&guideTargets.goal?.id==='radio'&&goldenrodGuideStop(guideTargets.goal)===goldenrodGuideStops.radio&&
    goldenrodGuideStop(guideTargets.prior)!==goldenrodGuideStops.radio&&!!selectedActor&&selectedActor===goldenrodStopMarker(guideTargets.goal,goldenrodGuideStops.radio,s,directory,root.V5MapNpcCard?.guideObjectiveMarker);

   const psyduckRequested=activeGuide&&regionName==='Sinnoh'&&guideTargets.goal?.regionalScene==='sinnoh-route210-psyduck';
   const coveredPsyduck=descriptor=>{
    const group=root.V5MapNpcCard?.guidePsyduckGroupMarkers?.(descriptor,id,nativeMarkers)||[];
    return group.length===4&&root.V5MapNpcCard?.temporaryStoryActorPlacements?.(group,s,regionName,unit)?.length===4?group:[];
   };
   const psyduckGroup=psyduckRequested?coveredPsyduck(guideTargets.goal):[];
   const regionalGroupRequested=activeGuide&&!psyduckRequested&&regionName!=='Unova'&&guideTargets.goal?.kind==='npcs'&&typeof guideTargets.goal.regionalScene==='string'&&Array.isArray(guideTargets.goal.sharedMembers);
   const regionalGroup=regionalGroupRequested?root.V5MapNpcCard?.guideRegionalSceneGroupMarkers?.(guideTargets.goal,id,nativeMarkers)||[]:[];
   const cynthia=activeGuide&&regionName==='Sinnoh'?root.V5MapNpcCard?.guidePsyduckCynthiaMarker?.(regionName,id,nativeMarkers):null;
   const charmScene=!!(cynthia&&selectedActor===cynthia&&guideTargets.goal?.kind==='items'&&guideTargets.goal.id==='charm');
   // Preserve the ordinary Map and original collision data. Only a complete
   // current group or a completed exact preceding group controls this visual.
   const previousPsyduck=charmScene&&guideTargets.hasPrior?coveredPsyduck(guideTargets.prior):[];
   if(psyduckGroup.length===4&&cynthia)stagedActors.add(cynthia);
   if(previousPsyduck.length===4)for(const actor of previousPsyduck)stagedActors.add(actor);

   for(const m of nativeMarkers){
    const kind=root.V5MapNpcCard?.itemKind?.(m);
    const phase=m.referenceSharedTilePhase===true&&m.referenceMapOnly===true&&(m.referenceNpc===true||m.referenceTrainer===true)&&m.referenceKind==="interaction";
    if(m.referenceCandidate!==true||(!phase&&(!kind||!m.nativeItemName))||!Number.isFinite(m.x)||!Number.isFinite(m.z))continue;
    const key=m.x+','+m.z;const items=tileItems.get(key)||[];
    if(!items.some(n=>n.key===m.key||!phase&&!!kind&&n.nativeItemName===m.nativeItemName&&root.V5MapNpcCard.itemKind(n)===kind))items.push(m);
    tileItems.set(key,items);
   }
   const spriteFor=m=>m.type==='object'?(p.facingSprites?.[region]?.[m.graphics]?.[m.nativeInitialFacing]||p.sprites?.[region]?.[m.graphics]):null;
   const finaleCardScope=m=>m.referenceJohtoFinale===true&&nativeMarkers.filter(x=>x.key===m.key).length===1&&!!johtoFinaleReferenceScope(regionName,id,group,label(id),m,directory);
   const sharedScene=s.complete_terrain===true?sharedSinnohSceneScope(directory,regionName,id,nativeMarkers):null;
   const sharedScope=m=>sharedScene?.actors.includes(m)===true;
   const individualScene=s.complete_terrain===true?individualStorySceneScope(directory,regionName,id,nativeMarkers,sceneRoom?guideTargets.goal:null):null;
   const individualScope=m=>individualScene?.actor===m;
   const pairedScene=sceneRoom&&!guideTargets.lookupOnly?pairedTrainerSceneScope(directory,regionName,id,nativeMarkers,guideTargets.goal,guideTargets.pairedTrainerRef):null;
   const pairedScope=m=>pairedScene?.actors.includes(m)===true;
   const battleContext=sceneRoom&&!guideTargets.lookupOnly?reviewedRoomBattleScope(directory,regionName,id,guideTargets.goal,guideTargets.roomBattleObjective,guideTargets.roomBattleRef):null;
   const roomBattle=battleContext?.requiresGroupActors&&!sceneGroup.length||battleContext?.requiresSceneActor&&!sceneActor?null:battleContext;
   const visitScene=sceneRoom&&!guideTargets.lookupOnly?trainerVisitSceneScope(directory,regionName,id,nativeMarkers,guideTargets.goal,guideTargets.trainerVisitRef):null;
   function openVisitReferenceCard(){
    if(npc&&visitScene){const m=visitScene.actor;void npc.open(visitScene.room.area,{...cardMarker(m,visitScene.phase?spriteFor(m):null,m.referenceLabel),visitGuideScope:true,visitGuideRoom:visitScene.room,visitGuideActors:[m]});}
   }

   function cardMarker(m,sp,title){
    const johtoFinaleScope=finaleCardScope(m);
    const shared=sharedScope(m)?{sharedSceneScope:true,sharedSceneRoom:sharedScene.room.id,sharedSceneActors:sharedScene.actors}:{};
    const individual=individualScope(m)?{sceneTrainerScope:true,sceneTrainerKey:individualScene.key}:{};
    return {...shared,...individual,type:root.V5MapNpcCard?.itemKind?.(m)?m.type:'regional',nativeMarkerType:m.type,kind:m.kind,native_type:m.native_type,graphics:m.graphics,key:m.key,label:title,nativeTrainerName:nativeTrainerTitle(m),nativeItemName:m.nativeItemName,role:m.role,script:m.script,sectionId:id,movement:m.movement,flag:m.flag,referenceJohtoFinale:m.referenceJohtoFinale,johtoFinaleScope,referenceLabel:m.referenceLabel,referenceCandidate:m.referenceJohtoFinale===true?johtoFinaleScope:m.referenceCandidate,referenceTrainer:m.referenceTrainer,referenceGift:m.referenceGift,referenceNpc:m.referenceNpc,referenceTrade:m.referenceTrade,referenceShop:m.referenceShop,referenceStock:m.referenceStock,referenceSharedTilePhase:m.referenceSharedTilePhase,referenceMapOnly:m.referenceMapOnly,referenceTideSite:m.referenceTideSite,referenceKind:m.referenceKind,itemRefId:m.itemRefId,referenceFloor:m.referenceFloor,referenceArea:m.referenceArea,referenceSource:m.referenceSource,referenceEvidence:m.referenceEvidence,section:label(id),portrait:imageUrl(sp?.src)?sp.src:null,x:m.x,z:m.z};
   }
   function openFinaleReferenceCard(m,sp,title){
    if(npc&&finaleCardScope(m))void npc.open(markerReferenceArea(regionName,id,group,label(id),m,directory),cardMarker(m,sp,title));
   }
   function openSharedReferenceCard(m,sp,title){
    if(npc&&sharedScope(m))void npc.open(sharedScene.room.area,cardMarker(m,sp,title));
   }
   function openIndividualReferenceCard(m,sp,title){
    if(npc&&individualScope(m))void npc.open(individualScene.room.area,cardMarker(m,sp,title));
   }
   function openPairedReferenceCard(m,sp,title){
    if(npc&&pairedScope(m))void npc.open(pairedScene.room.area,{...cardMarker(m,sp,title),pairedGuideScope:true,pairedGuideRoom:pairedScene.room,pairedGuideActors:pairedScene.actors});
   }
   function inspect(m,sp,title){
    if((m.type==='object'||(m.referenceCandidate===true&&m.referenceKind==='interaction')||root.V5MapNpcCard?.itemKind?.(m)||root.V5MapNpcCard?.nativeSignReference?.(regionName,id,m)||root.V5MapNpcCard?.nativeServiceReference?.(regionName,id,m))&&npc){
     info.textContent=title+' · Tile '+m.x+', '+m.z;
     if(individualScope(m))openIndividualReferenceCard(m,sp,title);else void npc.open(markerReferenceArea(regionName,id,group,label(id),m,directory),cardMarker(m,sp,title));
     return;
    }
    info.replaceChildren();
    el('strong',title,info);
    el('span',' · Tile '+m.x+', '+m.z,info);
   }
   const displayedActorAliases=new Set();
   for(const m of nativeMarkers){
    // Conditional original variants of the same reviewed actor can share a tile.
    // Keep distinct positions and distinct identities; never collapse generic NPCs.
    if(m.referenceCandidate===true&&m.referenceTrainer===true&&m.referenceMapOnly===true&&m.referenceKind==='interaction'&&typeof m.referenceActorAliasGroup==='string'){
     const alias=JSON.stringify([m.referenceActorAliasGroup,m.referenceLabel,m.referenceSource,m.x,m.z,m.graphics]);
     if(displayedActorAliases.has(alias))continue;
     displayedActorAliases.add(alias);
    }
    // Hide the reviewed moving actor's off-scene staging tile in Guide;
    // its sprite appears below the map instead. Normal map stays unchanged.
    if(labStaged.has(m)||m===openingActor||m===sceneActor||m===sceneAlternate||sceneGroupSet.has(m)||stagedActors.has(m)&&m!==selectedActor||m.referenceInactiveTide===true||!Number.isFinite(m.x)||!Number.isFinite(m.z))continue;
    const px=m.x-x*unit+.5,py=m.z-z*unit+.5;if(px<0||py<0||px>=w||py>=h)continue;
    const warp=m.type==='warp',hit=warp?warpHitBox(m,s,directory.names,unit):null;
    if(warp&&!hit)continue;
    const referenceTitle=individualScope(m)?individualScene.spec.linkName||individualScene.spec.name:sharedScope(m)?'Galactic Grunts · shared encounter':m.referenceJohtoFinale===true&&!finaleCardScope(m)?null:m.referenceLabel;
    const markerTitle=warp?presentLabel(m.target):referenceTitle||root.V5MapNpcCard?.fieldObstacleReference?.(regionName,m)?.name||root.V5MapNpcCard?.nativeSignReference?.(regionName,id,m)?.name||root.V5MapNpcCard?.nativeServiceReference?.(regionName,id,m)?.name||nativeTrainerTitle(m)||m.nativeItemName||m.role||m.key||'Interaction';
    const g=draw('g',{role:'button',tabindex:0,'aria-label':warp&&m===orderedNext?(chainRoom.exit&&!chainRoom.openingDoorwayCue?'Next guide stair: ':'Next guide exit: ')+markerTitle:(warp?'Open ':'Inspect ')+markerTitle});g.style.cursor='pointer';
    const sp=spriteFor(m);
    const action=warp?()=>void open(String(m.target),true,null,{from:id,marker:m}):()=>inspect(m,sp,markerTitle);
    markers.push({m,title:markerTitle,x:px,y:py,inspect:action});
    const coincident=tileItems.get(m.x+','+m.z)||[];
    const selectedScope=markerReferenceArea(regionName,id,group,label(id),m,directory);
    const mapAction=coincident.length>1&&coincident.includes(m)&&npc?.choose&&coincident.every(n=>markerReferenceArea(regionName,id,group,label(id),n,directory)===selectedScope)?()=>npc.choose(selectedScope,coincident.map(n=>cardMarker(n,spriteFor(n),n.referenceLabel||n.nativeItemName))):action;
    g.onclick=mapAction;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();mapAction()}};
    draw('title',{},g).textContent=markerTitle;
    if(sp&&imageUrl(sp.src)&&Number.isFinite(sp.w)&&Number.isFinite(sp.h))draw('image',{x:px-sp.w/32,y:py+.5-sp.h/16,width:sp.w/16,height:sp.h/16,href:sp.src,...(m.referenceActorAliasGroup?{'pointer-events':'none'}:{})},g);
    const itemType=root.V5MapNpcCard?.itemKind?.(m);
    if(itemType&&(!sp||!imageUrl(sp.src)||itemType==='hidden'))draw('circle',{cx:px,cy:py,r:.23,fill:itemType==='hidden'?'none':'#f8cb64',stroke:itemType==='hidden'?'#e9e9e9':'#302b23','stroke-width':.10,'pointer-events':'none','data-map-item-kind':itemType},g);
    draw('rect',{...(hit||{x:px-.5,y:py-.5,width:1,height:1}),fill:'transparent','pointer-events':warp||m.referenceActorAliasGroup?'fill':'all',...(warp||m.referenceActorAliasGroup?{'stroke-width':0}:{}),...(warp?{'data-native-exit':'true'}:{})},g);
   }
   exploreArea(id,group,markers);
   // Draw the active story role once. The ordinary Map retains all native
   // records; the temporary sprite has no action and cannot block a tap.
   const lobbyScene=radioQuizScene?{actor:lobbyWhitney,view:s,name:'Whitney',phase:'Radio Card'}:guardScene?{...guardScene,name:'Rocket guard',phase:'Radio Tower takeover'}:null;
   if(lobbyScene){
    const placement=root.V5MapNpcCard?.temporaryStoryActorPlacements?.([lobbyScene.actor],lobbyScene.view,regionName,unit)?.[0];
    if(placement){
     const {x:cx,y:cy}=placement,sp=spriteFor(lobbyScene.actor);
     const g=draw('g',{'data-guide-temporary-story-npc':'','pointer-events':'none',role:'img','aria-label':lobbyScene.name+' · temporary original '+lobbyScene.phase+' scene reference; current position unverified'});
     draw('title',{},g).textContent=lobbyScene.name+' · '+lobbyScene.phase+' scene reference';
     if(sp&&imageUrl(sp.src)&&Number.isFinite(sp.w)&&Number.isFinite(sp.h))draw('image',{x:cx-sp.w/32,y:cy+.5-sp.h/16,width:sp.w/16,height:sp.h/16,href:sp.src},g);
     else{
      draw('circle',{cx,cy,r:'.24',fill:'#87eac5',stroke:'#173139','stroke-width':'.08'},g);
      draw('text',{x:cx,y:cy-.5,'text-anchor':'middle','font-size':'.6',fill:'#e7f7ef',stroke:'#172f35','stroke-width':'.08','paint-order':'stroke'},g).textContent=lobbyScene.name;
     }
     draw('ellipse',{cx,cy:cy+.18,rx:'.42',ry:'.18',fill:'none',stroke:'#87eac5','stroke-dasharray':'2 2','stroke-width':'1.5','vector-effect':'non-scaling-stroke'},g);
    }
   }
   const exit=guideTargets?.goal?.kind==='exits';
   const exitValid=!exit||guideTargets.exitRelease===release;

   const outgoing=journey?.rooms?chainRoom?.exit:journey?.from===id?journey.door:null;
   const incoming=journey?.rooms?chainRoom?.entry:journey?.to===id?journey.back:null;
   const departing=!!outgoing,arriving=!!incoming,nextRoom=chainRoom?.next||journey?.to;
   const portalMarker=desc=>{if(!desc)return null;const m=root.V5MapNpcCard?.guideWarpMarker?.(desc,nativeMarkers);return m&&guideDoorCovered(m,s,directory.names,unit,threeTileDoor(desc))&&unconditionalGuideDoor(m,threeTileDoor(desc))?m:null};
   const departurePortal=portalMarker(outgoing),arrivalPortal=portalMarker(incoming);
   const portalValid=(!departing||!!departurePortal)&&(!arriving||!!arrivalPortal);
   const leavingLab=doc.body?.classList.contains('guide-embed')&&guideTargets?.kantoLabDeparture===true&&!guideTargets.lookupOnly&&kantoLabDepartureScope(region,release,directory,guideTargets);
   const labDepartureActor=leavingLab&&id===kantoLabId?kantoLabActor(s,kantoLabActors[leavingLab==='rival'?1:0]):null;
   const labDepartureSourceValid=labDepartureActor&&root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.prior,id,nativeMarkers)===labDepartureActor;
   const labDepartureOutdoor=leavingLab&&journey?.kantoLabDeparture===true&&id==='3_0'&&portalValid&&arrivalPortal&&entry?.from===kantoLabId&&root.V5MapNpcCard?.guideWarpMarker?.(journey.door,[entry.marker]);
   const billDepartureOutdoor=leavingBill&&journey?.kantoBillDeparture===true&&id===billRoute25&&portalValid&&arrivalPortal&&kantoBillArrivalEntry(journey,entry);
   if(journey?.navigationArrival&&arriving&&(!departing||journey.johtoStoryGateCorridor&&id===journey.from)&&portalValid){
    guidePresentation(true);
    draw('circle',{cx:arrivalPortal.x-x*unit+.5,cy:arrivalPortal.z-z*unit+.5,r:'.35',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original entrance reference from '+journey.arrivalFrom+'; current player position unverified','data-guide-navigation-arrival':''});
   }
   let goal=guideTargets?.mansionSecretKeyArrival?.release===release&&guideTargets.mansionSecretKeyArrival.section===id&&entry?.mansionKeyPreview!==2||journey?.kantoIndigoArrival||journey?.kantoRoute23North||journey?.kantoVictoryFinalApproach||journey?.kantoVictoryReturnApproach||journey?.kantoVictoryDropApproach||journey?.kantoVictorySecondApproach||journey?.kantoVictoryEntrance||journey?.kantoRoute23Checks||journey?.kantoReceptionDeparture||journey?.kantoRoute22LateRival||journey?.kantoGiovanniDeparture||journey?.kantoViridianGymApproach||journey?.kantoRoute1NorthReturn||journey?.kantoPalletNorthReturn||journey?.kantoRoute21Return||journey?.kantoBlaineDeparture||journey?.kantoBlaineApproach||journey?.kantoMansionReturn||journey?.kantoCinnabarMansionApproach||journey?.kantoSeafoamWest||journey?.kantoSeafoamEast||journey?.kantoSabrinaRoute20Seafoam||journey?.kantoSabrinaRoute19Surf||journey?.kantoSabrinaFuchsiaSouth||journey?.kantoSabrinaRoute12South||journey?.kantoSabrinaLavenderSouth||journey?.kantoSabrinaRoute8Return||journey?.kantoSabrinaDeparture||journey?.kantoSaffronGymArrival||journey?.kantoSilphExit||journey?.kantoSilphPresidentApproach||journey?.kantoSilphGiovanniApproach||journey?.kantoSilphBoardroomDeparture||journey?.kantoSilphGaryApproach||journey?.kantoSilphRivalApproach||journey?.kantoSilphReturnLift||journey?.kantoSilphLobbyLift||journey?.kantoRoute12Approach&&chainRoom?.phase==='north'&&!departing||journey?.kantoHideoutLiftReturn&&(!departing||entry?.hideoutFloorSelection==='B4F')||orderedSkip||openingOutdoor||starterLab||rivalLab||leavingLab&&(!departing||!labDepartureSourceValid)||leavingBill&&(!departing||!billDepartureSourceValid)?null:departing?(portalValid?departurePortal:null):exitValid?root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets?.goal,id,nativeMarkers):null;
   if(guideTargets?.lookupOnly&&goal&&root.V5MapNpcCard?.regionalAreaName(regionName,markerReferenceArea(regionName,id,group,label(id),goal,directory))!==guideTargets.goal.area)goal=null;
   const reviewedPriorExit=guideTargets?.priorExitEntry;
   const priorExitCandidate=exit&&exitValid&&reviewedPriorExit?.release===release&&reviewedPriorExit.section===id?portalMarker(reviewedPriorExit.entry):null;
   const dropArrival=guideTargets?.priorDropArrival?.release===release&&guideTargets.priorDropArrival.section===id?guideTargets.priorDropArrival:null;
   const dropMarkers=dropArrival?.points?.map(p=>{const hits=nativeMarkers.filter(m=>m.key===p.key),m=hits[0];return hits.length===1&&m.type==='warp'&&m.status==='linked'&&m.x===p.x&&m.z===p.z&&m.target===p.target&&m.target_warp===p.target_warp&&Array.isArray(m.arrival)&&m.arrival.length===2&&m.arrival.every((n,i)=>n===p.arrival[i])&&warpHitBox(m,s,directory.names,unit)?m:null;})||[];
   const validDropMarkers=dropMarkers.every(Boolean)?dropMarkers:[];
   if(dropArrival&&!guideTargets.lookupOnly)for(const m of validDropMarkers)draw('circle',{cx:m.x-x*unit+.5,cy:m.z-z*unit+.5,r:'.35',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':dropArrival.note,'data-guide-navigation-arrival':'','data-guide-drop-arrival':''});
   const previous=arriving?(portalValid?arrivalPortal:null):priorExitCandidate||(validDropMarkers.length===1?validDropMarkers[0]:null)||(guideTargets?.prior?.kind!=='exits'?root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets?.prior,id,nativeMarkers):null);
   const entryCandidate=exit&&exitValid&&guideTargets.entryVerified&&!guideTargets.hasPrior&&!guideTargets.prior?root.V5MapNpcCard?.guideWarpMarker?.(guideTargets.goal.entry,nativeMarkers):null;
   const roomEntry=guideTargets?.entranceJourney;
   const roomCandidate=roomEntry?.release===release&&roomEntry.to===id&&(!guideTargets.hasPrior||guideTargets.leagueEntry===true&&roomEntry.leagueEntry===true)&&!guideTargets.prior?portalMarker(roomEntry.back):null;
   const crossEntry=guideTargets?.arrivalJourney;
   const crossCandidate=crossEntry?.release===release&&crossEntry.to===id&&!guideTargets.prior?portalMarker(crossEntry.back):null;
   const entrance=crossCandidate||(entryCandidate&&warpHitBox(entryCandidate,s,directory.names,unit)?entryCandidate:roomCandidate&&warpHitBox(roomCandidate,s,directory.names,unit)?roomCandidate:null);
   if(goal&&Number.isFinite(goal.x)&&Number.isFinite(goal.z)&&(!(exit||departing)||warpHitBox(goal,s,directory.names,unit))){
    const px=goal.x-x*unit+.5,py=goal.z-z*unit+.5;
    if(px>=0&&py>=0&&px<w&&py<h){
     guidePresentation(true);
     const legSupported=portalValid&&(chainRoom?chainRoom.walkSupported===true:(!departing||journey.sourceLeg)&&(!arriving||journey.destinationLeg));
     const points=legSupported&&!guideTargets?.lookupOnly?(journey?.ordered?orderedPoints:guideReferenceWalk(s,unit,previous||entrance,goal,{portalEndpoints:!!(exit&&exitValid||(departing||arriving)&&portalValid||roomCandidate===entrance&&entrance||crossCandidate===entrance&&entrance)})):null;
     if(points&&points.length>1){
      drawReferencePath(points,departing&&arriving?(journey.isolatedLegs?'Original-map reference walk between reviewed doorways; current traversal unverified':'Original-map reference walk between reviewed stairways; current traversal unverified')+(journey.partial?'; partial journey, other segment unavailable':''):arriving?(journey.navigationArrival?'Original-map reference walk from documented arrival from '+journey.arrivalFrom+'; current arrival and walking path unverified':'Original-map reference approach from the reciprocal door; current arrival and walking path unverified')+(journey.partial?'; partial journey, other segment unavailable':''):departing?'Original-map reference approach to the next room’s door; current walking path unverified'+(journey.partial?'; partial journey, other segment unavailable':''):crossCandidate?'Original-map reference walk from the documented arrival from '+crossEntry.fromArea+'; current position and walking path unverified':entrance?'Original-map reference walk from the documented entrance; current position and walking path unverified':'Original-map reference walk from previous objective; current walking path unverified');
     }
     // A directly matched conditional story actor is already rendered by
     // its original marker; mark it temporary without drawing a duplicate.
     if(activeGuide&&!dialogueScene&&!departing&&!exit&&goal.type==='object'&&goal.referenceCandidate===true&&(goal.conditional||goal.referenceMapOnly||goal.referenceSharedTilePhase||charmScene)){
      const candidates=psyduckRequested?psyduckGroup:regionalGroupRequested?regionalGroup:[goal];
      const placements=root.V5MapNpcCard?.temporaryStoryActorPlacements?.(candidates,s,regionName,unit)||[];
      // A complete staged group is shown together, never a misleading
      // partial group or a second copy of its already visible sprites.
      if(candidates.length&&placements.length===candidates.length)for(const {actor:m,x:cx,y:cy} of placements){
       draw('ellipse',{cx,cy:cy+.18,rx:'.42',ry:'.18',fill:'none',stroke:'#87eac5','stroke-dasharray':'2 2','stroke-width':'1.5','vector-effect':'non-scaling-stroke',role:'img','aria-label':(m.referenceLabel||'Story NPC')+' · temporary original scene reference; current position unverified','pointer-events':'none','data-guide-temporary-story-npc':''});
      }
     }
     const sameInteraction=!journey&&!exit&&!entrance&&s.complete_terrain===true&&root.V5MapNpcCard?.guideSameInteraction?.(guideTargets?.prior,guideTargets?.goal,id,nativeMarkers);
     draw('circle',{cx:px,cy:py,r:'.42',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':guideTargets?.lookupOnly?'Selected original-map reference location, current placement unverified':departing?'Next room · '+label(nextRoom)+' · original-map portal, current access unverified':exit?'Next exit · '+guideTargets.goal.exitName+' · original-map reference, current access unverified':'Next objective · original-map reference location, current placement unverified','data-guide-objective-pin':'',...(departing&&journey?.doorwayApproach?{'data-guide-doorway-approach':''}:{}),...(guideTargets?.lookupOnly?{'data-wiki-location-pin':''}:{}),...(sameInteraction?{'data-guide-same-interaction':''}: {})});
     info.textContent=guideTargets?.lookupOnly?'Selected original-map reference location; exact current placement and walking route unverified.':departing?'Next room: '+label(nextRoom)+'. Tap its doorway. Original map only; actual access unverified.':points?'Original-map reference walk; current position, facing, access and traversal unverified.':sameInteraction?'Same original interaction reference as the preceding objective; no separate walking segment is mapped. Current position unverified.':goal.guideVariantReference?'Objective marker on an alternate original reference view; active map state, access and exact path unverified.':'Next objective marker · original-map position; exact walking path unverified.';
     if(journey?.johtoIlexPuzzle)info.textContent='Recover both Farfetch’d using the guide’s puzzle instructions, then return to the marked charcoal maker for Cut. The entrance and reward giver are original references; current bird positions, twig triggers and walking route are unverified.';
     if(chainRoom?.adjacentStairs)info.textContent='These two stairs share an adjacent original approach. Tap the marked next staircase; no separate walking segment is needed.';
     if(chainRoom?.adjacentInteraction)info.textContent=departing?'The hidden stone and staircase share the same adjacent original approach. Tap the staircase; no separate walking segment is needed.':'The hidden stone is beside the staircase on the original map; no separate walking segment is needed.';
     if(journey?.ordered&&chainRoom)info.textContent='Passage '+(journey.rooms.indexOf(chainRoom)+1)+' of '+journey.rooms.length+'. '+info.textContent;
     if(chainRoom?.lift)info.textContent='Original platform lift transfer; current activation and access unverified. No walking line is drawn.';
     else if(journey?.rooms?.some(r=>r.lift)&&(departing||arriving))info.textContent+=' Original platform lift between rooms; no walking line across lift.';
     else if(journey?.isolatedLegs&&journey.partial&&(departing||arriving))info.textContent+=' Independent local reference: '+(points?'other walking segments unavailable.':'no supported walking segment on this map.');
     else if(chainRoom?.movingLast)info.textContent='Look for the Green Shard giver in this chamber after obtaining Defog; the original actor is a reference, not a current position or walking destination.';
     else if(chainRoom?.openingStartCue||chainRoom?.storySourceCue||chainRoom?.storyPortalCue)info.textContent=chainRoom.storyMessage;
     else if(chainRoom?.sourceUnverified)info.textContent='The first staircase is marked. The Hiker’s exact interaction approach is unverified; no line is drawn for this segment. Tap the stairs when you reach them.';
     else if(chainRoom?.destinationUnverified)info.textContent=chainRoom.storyMessage||'Steven is the marked original actor. Deliver the letter here; the exact current approach is unverified, so no walking line is drawn.';
     else if(guideTargets?.goal?.directionalExit==='east-route27')info.textContent='Eastern Route 27 cave mouth · original reciprocal door reference. Surf/Waterfall access and exact walking path unverified.';
     else if(journey?.partial&&(departing||arriving))info.textContent+=' Partial journey: '+(points?'other room’s walking segment unavailable.':'no supported walking segment on this floor.');
    }
   }
   const mansionReturnCue=activeGuide&&journey?.kantoMansionReturn===true&&chainRoom;
   if(mansionReturnCue){guidePresentation(true);const ring=(m,label,attr,color)=>draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});
    if(id==='1_62'){const item=root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.prior,id,nativeMarkers),stair=root.V5MapNpcCard?.guideWarpMarker?.(journey.stair,nativeMarkers),phase=[0,1,2].includes(entry?.mansionReturnPreview)?entry.mansionReturnPreview:0,leg=mansionReturnPuzzleLeg(s,stair,item,phase);
     if(leg){ring(leg.from,phase===0?'Original last marked Secret Key location':'Original preceding statue interaction tile','data-guide-mansion-return-start','#8cf5df');ring(leg.marker,phase===2?'Original basement staircase':'Original '+(phase===0?'northeast':'southwest')+' statue switch','data-guide-mansion-return-target','#ffdc75');if(leg.points?.length>1)drawReferencePath(leg.points,'Conditional original basement return leg; actual switch state unverified');}
     const directions=['Return to the northeast statue and operate it in game.','Return to the southwest statue and operate it in game.','Return to the basement staircase.'];info.textContent=directions[phase]+' '+(leg?.points?.length>1?'Original approach shown.':'Exact original approach unavailable.')+' No switch or exit is recorded. ';
     if(phase>0){const back=el('button','Previous passage preview',info);back.type='button';back.onclick=()=>void open(id,true,null,{mansionReturnPreview:phase-1});}
     if(phase<2||journey.exit){const next=el('button',phase===0?'Preview southwest statue':phase===1?'Preview return staircase':'Preview 1F southeast exit',info);next.type='button';next.onclick=()=>void open(phase===2?'1_59':id,true,null,phase===2?{mansionReturnPreview:3}:{mansionReturnPreview:phase+1});}
    }else if(id==='1_59'&&entry?.mansionReturnPreview===3){const landing=root.V5MapNpcCard?.guideWarpMarker?.(journey.landing,nativeMarkers),hits=nativeMarkers.filter(m=>m.key===journey.exit?.key&&m.type==='warp'&&m.status==='linked'&&m.x===journey.exit.x&&m.z===journey.exit.z&&String(m.target)===String(journey.exit.target)&&String(m.target_warp)===String(journey.exit.target_warp)&&JSON.stringify(m.arrival)===JSON.stringify(journey.exit.arrival)),exit=hits.length===1?hits[0]:null,points=landing&&exit&&warpHitBox(exit,s,directory.names,1)&&referenceWalkBetween(s,1,landing,exit,true,false);
     if(landing)ring(landing,'Original 1F basement stair arrival','data-guide-mansion-return-start','#8cf5df');if(exit)ring(exit,'Original southeast exit to Cinnabar','data-guide-mansion-return-target','#ffdc75');if(points?.length>1)drawReferencePath(points,'Conditional original 1F approach to southeast exit; actual statue state unverified');info.textContent='From the basement stairs, follow the original southeast exit approach. '+(points?.length>1?'Original approach shown.':'Exact original approach unavailable.')+' Exit only when actually reachable. ';const back=el('button','Previous passage preview',info);back.type='button';back.onclick=()=>void open('1_62',true,null,{mansionReturnPreview:2});}
   }
   const mansionKeyEntry=activeGuide&&guideTargets?.mansionSecretKeyArrival?.release===release&&guideTargets.mansionSecretKeyArrival.section===id&&root.V5MapNpcCard?.guideWarpMarker?.(guideTargets.mansionSecretKeyArrival.entry,nativeMarkers);
   if(mansionKeyEntry){guidePresentation(true);const item=root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.goal,id,nativeMarkers),phase=[0,1,2].includes(entry?.mansionKeyPreview)?entry.mansionKeyPreview:0,leg=mansionKeyPuzzleLeg(s,mansionKeyEntry,item,phase),ring=(m,label,attr,color)=>draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});
    if(leg){ring(leg.from,phase===0?'Original basement stair reference':'Original preceding statue interaction tile','data-guide-mansion-key-entry','#8cf5df');if(phase!==2)ring(leg.marker,'Original '+(phase===0?'southwest':'northeast')+' statue switch','data-guide-mansion-statue','#ffdc75');if(leg.points?.length>1)drawReferencePath(leg.points,'Conditional original basement leg; switch state and actual access unverified');}
    const directions=['First, approach the southwest statue and operate its switch in game.','Next, approach the northeast statue and operate its switch in game.','After opening the correct passage, approach the Secret Key.'];info.textContent=directions[phase]+' '+(leg?.points?.length>1?'Original approach shown.':'Exact original walking segment unavailable.')+' No switch or pickup is recorded by a preview. ';
    if(phase>0){const back=el('button','Previous passage preview',info);back.type='button';back.onclick=()=>void open(id,true,null,{mansionKeyPreview:phase-1});}
    if(phase<2){const next=el('button',phase===0?'Preview northeast statue':'Preview Secret Key approach',info);next.type='button';next.onclick=()=>void open(id,true,null,{mansionKeyPreview:phase+1});}
   }
   const mansionLandingCue=activeGuide&&exit&&exitValid&&id==='1_59'&&guideTargets?.goal?.routeId==='kanto:pokemon-mansion'&&guideTargets.goal.id==='mansion-basement-stairs'&&guideTargets.prior?.id==='mansion-west-drop'&&dropArrival&&validDropMarkers.length===2&&goal?.key==='w4';
   if(mansionLandingCue){guidePresentation(true);const selected=entry?.mansionLandingPreview,points=mansionBasementLandingWalk(s,validDropMarkers,goal,selected);
    if(points?.length>1)drawReferencePath(points,'Original candidate landing-to-basement approach; statue state and actual landing unverified');
    info.textContent=selected==='w7'||selected==='w8'?(points?.length>1?'Original selected landing approach to basement stairs. Check statue state before walking. ':'Exact original selected approach unavailable. '):'The western drop has two original landing candidates. Preview the matching landing to see a basement approach. ';
    for(const [key,label] of [['w7','Preview left landing'],['w8','Preview right landing']]){const button=el('button',label,info);button.type='button';button.setAttribute('aria-pressed',String(selected===key));button.onclick=()=>void open(id,true,null,{mansionLandingPreview:key});}
   }
   if(activeGuide&&journey?.kantoCeladonGym===true&&portalValid){
    if(id===celadonId&&departurePortal){
     const z0=journey.z,walk=journey.after&&arrivalPortal?referenceWalkBetween(s,1,arrivalPortal,departurePortal,true,false):Number.isInteger(z0)&&billBorderGrid(s,60,40)&&billBorderClear(s,59,z0)?referenceWalkBetween(s,1,{key:'celadon-east-gym',x:59,z:z0},departurePortal,true,false,false,true):null;
     if(walk?.length>1)drawReferencePath(walk,'Original outdoor approach to the next reviewed Celadon entrance; actual crossing unverified');
     info.textContent=(journey.after?'Enter the front Condominiums door for Tea.':'Approach the original Celadon Gym entrance.')+' '+(walk?.length>1?'Original approach shown.':'Exact outdoor approach unavailable.')+' Current field access unverified.';
    }else if(id===celadonGymId){
     const actor=root.V5MapNpcCard?.guideObjectiveMarker?.(journey.after?guideTargets.prior:guideTargets.goal,id,nativeMarkers),door=journey.after?departurePortal:arrivalPortal,walk=journey.walkSupported?celadonGymLocalWalk(s,door,actor,journey.after):null;
     if(walk?.length>1)drawReferencePath(walk,'Original local walk avoiding recorded Cut trees; current event state and access unverified');
     info.textContent=(journey.after?'Leave the Gym by its marked front door.':'Challenge Erika. Follow the Gym puzzle and use Cut where required.')+' '+(walk?.length>1?'Original approach shown.':'Exact local walk unavailable.')+' No Cut clearance is inferred.';
    }else if(id===celadonTeaId&&journey.after&&arrivalPortal){
     const actor=root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.goal,id,nativeMarkers),walk=journey.teaWalkSupported?celadonTeaWalk(s,arrivalPortal,actor):null;
     if(walk?.length>1)drawReferencePath(walk,'Original front doorway approach to Tea giver; actual traversal unverified');
     info.textContent='Speak to the Tea giver. '+(walk?.length>1?'Original approach shown.':'Exact local walk unavailable.');
    }
   }
   const celadonTeaReturnCue=activeGuide&&journey?.kantoCeladonTea===true&&journey.returning&&id===celadonId&&portalValid&&!!arrivalPortal;
   if(activeGuide&&journey?.kantoCeladonTea===true&&portalValid){
    if(id===celadonId&&!journey.returning&&departurePortal){
     const z0=journey.z,walk=Number.isInteger(z0)&&billBorderGrid(s,60,40)&&billBorderClear(s,59,z0)?referenceWalkBetween(s,1,{key:'celadon-east-tea',x:59,z:z0},departurePortal,true,false,false,true):null;
     if(walk?.length>1)drawReferencePath(walk,'Original Route 7 boundary approach to the front Condominiums door; actual crossing unverified');
     info.textContent='Enter the front Condominiums door for Tea. '+(walk?.length>1?'Original approach shown.':'Exact outdoor approach unavailable.');
    }else if(id===celadonTeaId){
     const actor=root.V5MapNpcCard?.guideObjectiveMarker?.(journey.returning?guideTargets.prior:guideTargets.goal,id,nativeMarkers),door=journey.returning?departurePortal:arrivalPortal,walk=journey.walkSupported?celadonTeaWalk(s,door,actor,journey.returning):null;
     if(walk?.length>1)drawReferencePath(walk,journey.returning?'Original Tea interaction approach to front exit; actual traversal unverified':'Original front doorway approach to Tea giver; actual traversal unverified');
     info.textContent=(journey.returning?'Leave the Condominiums through the front door.':'Speak to the Tea giver.')+' '+(walk?.length>1?'Original approach shown.':'Exact local walk unavailable.');
    }else if(celadonTeaReturnCue){
     const door=journey.cornerDoor&&root.V5MapNpcCard?.guideWarpMarker?.(journey.cornerDoor,nativeMarkers),valid=door&&warpHitBox(door,s,directory.names,1)&&unconditionalGuideDoor(door),walk=valid?referenceWalkBetween(s,1,arrivalPortal,door,true,false):null;
     if(valid)draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original street-level Game Corner door; current access unverified','data-guide-celadon-corner-door':''});
     if(walk?.length>1)drawReferencePath(walk,'Original Condominiums exit to the Game Corner street entrance; actual access unverified');
     info.textContent='Enter the street-level Game Corner. '+(walk?.length>1?'Original door approach shown.':'Exact walk unavailable.');
    }
   }
   const route15EastReturnCue=activeGuide&&journey?.kantoRoute15EastReturn===true&&portalValid&&chainRoom;
   if(route15EastReturnCue){
    guidePresentation(true);
    if(chainRoom.phase==='west'){
     const bz=journey.boundaryZ,walk=departurePortal&&kantoRoute15WestEntryWalk(s,bz,departurePortal);
     if(Number.isInteger(bz)&&billBorderClear(s,0,bz))draw('circle',{cx:.5-x,cy:bz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible western boundary; actual arrival unverified','data-guide-route15-return-west':''});
     if(walk?.length>1)drawReferencePath(walk,'Original western boundary approach to Route 15 gate; actual arrival unverified');
     info.textContent=departurePortal?'Enter the marked Route 15 gate from the west. '+(walk?.length>1?'Original gate approach shown.':'Exact original approach unavailable.')+' Actual arrival unverified.':'Exact original gate doorway unavailable.';
    }else if(chainRoom.phase==='gate')info.textContent=departurePortal?'Cross the original gate to its eastern doorway. '+(chainRoom.walkSupported?'Original gate passage shown.':'Exact indoor walk unavailable.')+' Actual access unverified.':'Original eastern gate doorway unavailable.';
    else if(chainRoom.phase==='east'&&arrivalPortal){
     const next=kantoRoute15EastBoundaryWalk(s,arrivalPortal,journey.candidates);
     if(next){drawReferencePath(next.points,'Original gate exit approach to compatible Route 14 boundary; actual crossing unverified');draw('circle',{cx:71-x+.5,cy:next.z-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible eastern boundary; actual crossing unverified','data-guide-route15-return-east':''});}
     info.textContent='Continue east toward Route 14 from the original gate exit. '+(next?'Original road approach shown.':'Exact original boundary approach unavailable.')+' Actual crossing unverified.';
    }
   }
   const wardenEastCue=activeGuide&&journey?.kantoWardenEastDeparture===true&&chainRoom&&portalValid&&!orderedSkip;
   if(wardenEastCue){
    guidePresentation(true);
    if(id===safariWardenHouse){const actor=kantoSafariWardenMarker(s,guideTargets.prior),walk=actor&&departurePortal&&guideReferenceWalk(s,1,actor,departurePortal,{portalEndpoints:true});if(walk?.length>1)drawReferencePath(walk,'Original Warden interaction approach to doorway; actual facing and position unverified');info.textContent='Leave the Warden’s house through the marked doorway. '+(walk?.length>1?'Original approach shown.':'Exact original indoor walk unavailable.');}
    else if(id===coastFuchsiaId&&arrivalPortal){
     const walk=kantoWardenEastWalk(s,arrivalPortal,journey.candidates);
     if(walk){drawReferencePath(walk.points,'Original city street to compatible Route 15 boundary; actual crossing unverified');draw('circle',{cx:47-x+.5,cy:walk.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible Route 15 boundary; current crossing unverified','data-guide-warden-east':''});}
     info.textContent='Leave Fuchsia City east toward Route 15. '+(walk?'Original road approach shown.':'Exact original boundary approach unavailable.')+' Actual crossing unverified.';
    }
   }
   const safariWardenCue=activeGuide&&journey?.kantoSafariWarden===true&&chainRoom&&portalValid&&!orderedSkip;
   if(safariWardenCue){
    guidePresentation(true);
    if(id===coastFuchsiaId)info.textContent='After actually returning to Fuchsia, approach the Warden’s house from the original Safari entrance. '+(chainRoom.walkSupported?'Original street approach shown.':'Exact original street walk unavailable.')+' Actual arrival is unverified.';
    else if(id===safariWardenHouse){
     const actor=kantoSafariWardenMarker(s,guideTargets.goal),walk=actor&&arrivalPortal&&guideReferenceWalk(s,1,arrivalPortal,actor,{portalEndpoints:true});
     if(walk?.length>1)drawReferencePath(walk,'Original reference from doorway to Warden approach; actual facing and trade unverified');
     info.textContent='Give the Gold Teeth to the Warden for HM04 Strength. '+(walk?.length>1?'Original interaction approach shown.':actor?'Original Warden reference shown; exact facing and walk unavailable.':'Exact original Warden reference unavailable.')+' Mark done only after receiving Strength.';
    }
   }
   const safariReturnCue=activeGuide&&journey?.kantoSafariReturn===true&&chainRoom&&portalValid&&!orderedSkip;
   if(safariReturnCue){
    guidePresentation(true);
    if(id===safariHouse){
     const actor=kantoSafariSurfMarker(s,guideTargets.prior),walk=actor&&departurePortal&&guideReferenceWalk(s,1,actor,departurePortal,{portalEndpoints:true});
     if(walk?.length>1)drawReferencePath(walk,'Original Secret House attendant interaction approach to exit; actual position and session unverified');
     info.textContent='If still in the Safari session, leave the Secret House. '+(walk?.length>1?'Original doorway approach shown.':'Exact original indoor walk unavailable.')+' If the session has ended, use your actual location.';
    }else if(id===safariFeeRoom)info.textContent=departurePortal?'Follow the exit attendant instructions and leave through the marked city doorway. Exact scripted passage unverified.':'Original exit gate shown; city doorway unavailable.';
    else if(id===coastFuchsiaId)info.textContent='Fuchsia City return reference. Open the next Guide area after you actually leave the Safari session.';
    else info.textContent=departurePortal?'If still in the Safari session, follow the marked return passage. '+(chainRoom.walkSupported?'Original return approach shown.':'Exact original walking segment unavailable.')+' No Surf shortcut or current session access is assumed.':'Next original return passage unavailable; use your actual in-game exit.';
   }
   const safariGoldCue=activeGuide&&journey?.kantoSafariGoldTeeth===true&&chainRoom&&portalValid&&!orderedSkip;
   if(safariGoldCue){
    guidePresentation(true);
    if(id==='1_66'){
     const gold=kantoSafariGoldMarker(s,guideTargets.goal),walk=gold&&arrivalPortal&&guideReferenceWalk(s,1,arrivalPortal,gold,{portalEndpoints:true});
     if(walk?.length>1)drawReferencePath(walk,'Original western sector approach to Gold Teeth; actual admission and pickup unverified');
     info.textContent='Collect the Gold Teeth in the west sector. '+(walk?.length>1?'Original item approach shown.':gold?'Original item reference shown; exact walk unavailable.':'Exact original Gold Teeth reference unavailable.')+' Mark done only after collection.';
    }else{
     const prefix=id===safariCenter?'Once admitted, start from the original center entrance. ':'';
     info.textContent=prefix+(departurePortal?'Follow the marked passage to '+directory.names[nextRoom]+'. '+(chainRoom.walkSupported?'Original sector approach shown.':'Exact original walking segment unavailable.'):'Next original sector passage unavailable.')+' Actual Safari access and travel unverified.';
    }
   }
   const safariDepartureCue=activeGuide&&journey?.kantoSafariDeparture===true&&portalValid&&chainRoom&&!orderedSkip;
   if(safariDepartureCue){
    guidePresentation(true);
    if(id===coastFuchsiaGym)info.textContent='Leave Fuchsia Gym by the marked doorway. Use the written invisible-wall puzzle directions; no exact puzzle walk is claimed.';
    else if(id===coastFuchsiaId)info.textContent=departurePortal?'Approach the Safari Zone entrance. '+(chainRoom.walkSupported?'Original street approach shown.':'Exact original street walk unavailable.')+' Pay the admission fee for this visit.':'Original gym exit shown. Exact Safari entrance reference unavailable.';
    else if(id===safariFeeRoom&&arrivalPortal){
     const fee=kantoSafariFeeProof(s,directory),walk=fee&&kantoSafariFeeWalk(s,arrivalPortal,directory);
     if(walk?.length>1)drawReferencePath(walk,'Original approach to Safari admission; no crossing, payment or access inferred');
     if(fee)draw('circle',{cx:fee.x-x+.5,cy:fee.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Safari fee trigger; payment and admission unverified','data-guide-safari-fee':''});
     info.textContent='Pay the Safari admission fee before entering. '+(walk?.length>1?'Original fee approach shown.':fee?'Original fee landmark shown; exact walking path unavailable.':'Exact original fee approach unavailable.')+' No payment, admission or crossing is assumed.';
    }
   }
   const coastFuchsiaCue=activeGuide&&journey?.kantoCoastFuchsiaGym===true&&portalValid&&chainRoom;
   if(coastFuchsiaCue){
    guidePresentation(true);
    if(id===coastFuchsiaId){
     const bz=journey.boundaryZ,walk=departurePortal&&kantoCoastFuchsiaWalk(s,bz,departurePortal);
     if(Number.isInteger(bz)&&billBorderClear(s,47,bz))draw('circle',{cx:47-x+.5,cy:bz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible Fuchsia east boundary; actual arrival unverified','data-guide-fuchsia-east':''});
     if(walk?.length>1)drawReferencePath(walk,'Original Fuchsia street approach to gym door; actual access unverified');
     info.textContent=departurePortal?'From the original Route 15 connection, approach Fuchsia Gym. '+(walk?.length>1?'Original gym doorway approach shown.':'Exact original street walk unavailable.')+' Confirm actual access in game.':'The exact original gym doorway is unavailable; keep the reviewed city.';
    }else if(id===coastFuchsiaGym&&arrivalPortal)info.textContent='In the original Fuchsia Gym, use the written invisible-wall puzzle directions to reach Koga. Exact puzzle walking path and current trainer placement are unverified.';
   }
   const route15ApproachCue=activeGuide&&journey?.kantoRoute15Approach===true&&portalValid&&chainRoom;
   if(route15ApproachCue){
    guidePresentation(true);
    if(chainRoom.phase==='east'){
     const bz=journey.boundaryZ,walk=departurePortal&&kantoRoute15EastWalk(s,bz,departurePortal);
     if(Number.isInteger(bz)&&billBorderClear(s,71,bz))draw('circle',{cx:71-x+.5,cy:bz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible east boundary; actual arrival unverified','data-guide-route15-east':''});
     if(walk?.length>1)drawReferencePath(walk,'Original eastern boundary approach to Route15 gate; actual access unverified');
     info.textContent=departurePortal?'From the east, enter the marked Route 15 gate. '+(walk?.length>1?'Original gate approach shown.':'Exact boundary walk unavailable.')+' Actual arrival and access unverified.':'The exact original gate connection is unavailable; no path beyond it is inferred.';
    }else if(chainRoom.phase==='gate'){
     info.textContent=departurePortal?'Cross the original gate to the marked western doorway. '+(chainRoom.walkSupported?'Original gate passage shown.':'Exact indoor walk unavailable.')+' Actual access unverified.':'Keep the reviewed original gate; western doorway unavailable.';
    }else if(chainRoom.phase==='west'&&arrivalPortal){
     const next=kantoRoute15WestWalk(s,arrivalPortal,journey.candidates);
     if(next){drawReferencePath(next.points,'Original gate exit approach to compatible Fuchsia boundary; actual crossing unverified');draw('circle',{cx:.5-x,cy:next.z-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible western boundary; actual crossing unverified','data-guide-route15-west':''});}
     info.textContent='Continue west from the original gate exit toward Fuchsia City. '+(next?'Original town boundary approach shown.':'Exact original boundary approach unavailable.')+' Confirm actual crossing in game.';
    }
   }
   const indigoArrivalCue=activeGuide&&journey?.kantoIndigoArrival===true&&chainRoom;
   if(indigoArrivalCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});if(id===indigoExteriorId){const door=root.V5MapNpcCard?.guideWarpMarker?.(journey.door,nativeMarkers);if(door)ring(door.x,door.z,'Original Pokémon Center exterior entrance','data-guide-indigo-center');if(journey.proof){ring(journey.entryX,19,'Original compatible Route 23 border','data-guide-indigo-border','#8cf5df');if(journey.proof.length>1)drawReferencePath(journey.proof,'Original compatible Route 23 border to Pokémon Center');}info.textContent='Head to the Indigo Plateau Pokémon Center before starting the Elite Four attempt. '+(journey.proof?.length>1?'Original exterior approach shown. ':'Exact exterior approach unavailable. ')+'Heal and prepare first. ';const go=el('button','Preview League lobby',info);go.type='button';go.onclick=()=>void open(indigoLobbyId,true);}else if(id===indigoLobbyId){const start=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers),door=root.V5MapNpcCard?.guideWarpMarker?.(journey.leagueDoor,nativeMarkers);if(start)ring(start.x,start.z,'Original lobby entrance','data-guide-indigo-lobby-entry','#8cf5df');if(door)ring(door.x,door.z,'Original Elite Four entrance','data-guide-indigo-league-door');if(journey.lobbyProof?.length>1)drawReferencePath(journey.lobbyProof,'Original lobby approach to the Elite Four door');info.textContent='Approach the Elite Four doorway when ready. '+(journey.lobbyProof?.length>1?'Original lobby approach shown. ':'Exact lobby approach unavailable. ')+'Start the attempt manually only when ready. ';const back=el('button','Preview exterior',info);back.type='button';back.onclick=()=>void open(indigoExteriorId,true);}}
   const route23NorthCue=activeGuide&&journey?.kantoRoute23North===true&&chainRoom&&id===route23EntryId;
   if(route23NorthCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''}),m=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers),p=journey.proof;if(m)ring(m.x,m.z,'Original northern Victory Road exit','data-guide-route23-north-cave','#8cf5df');if(p){ring(p.x,0,'Original compatible Indigo Plateau boundary','data-guide-route23-north-indigo');drawReferencePath(p.points,'Original north cave exit to compatible Indigo Plateau boundary');}info.textContent='From the northern Victory Road exit, follow Route 23 north to Indigo Plateau. '+(p?'Original compatible northward approach shown. ':'Exact original northward approach unavailable. ')+'Confirm the actual open path in game.';}
   const victoryFinalCue=activeGuide&&journey?.kantoVictoryFinalApproach===true&&chainRoom&&id==='1_41';
   if(victoryFinalCue){guidePresentation(true);const ring=(m,label,attr,color='#ffdc75')=>draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''}),m=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers),ladder=root.V5MapNpcCard?.guideWarpMarker?.(journey.ladder,nativeMarkers);if(m)ring(m,'Original return ladder arrival','data-guide-victory-final-entry','#8cf5df');if(ladder)ring(ladder,'Original final descending ladder','data-guide-victory-final-ladder');if(journey.proof?.length>1)drawReferencePath(journey.proof,'Original conditional approach from return ladder to final ladder');info.textContent='After clearing the lower switch and climbing back up, approach the final descending ladder. '+(journey.proof?.length>1?'Original local approach shown. ':'Exact original approach unavailable. ')+'Confirm that the actual barrier is clear.';}
   const victoryReturnCue=activeGuide&&journey?.kantoVictoryReturnApproach===true&&chainRoom&&id==='1_40';
   if(victoryReturnCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''}),ladder=root.V5MapNpcCard?.guideWarpMarker?.(journey.ladder,nativeMarkers),p=journey.proof;if(ladder)ring(ladder.x,ladder.z,'Original return ladder to 3F','data-guide-victory-return-ladder');if(p){ring(p.landing.x,p.landing.z,'Original conditional drop landing','data-guide-victory-return-landing','#8cf5df');ring(p.boulder.x,p.boulder.z,'Original conditionally visible lower boulder','data-guide-victory-return-boulder');ring(p.switchTile.x,p.switchTile.z,'Original lower floor switch','data-guide-victory-return-switch');}info.textContent='After the boulder drop, use the lower-floor boulder and clear the lower switch, then climb back to 3F. '+(p?'The original landing and conditional boulder are adjacent; no extra approach movement is inferred. ':'Exact original landing and boulder reference unavailable. ')+'The push sequence and barrier state remain unverified.';}
   const victoryDropCue=activeGuide&&journey?.kantoVictoryDropApproach===true&&chainRoom&&id==='1_41'&&sceneRoom;
   if(victoryDropCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''}),m=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers),p=journey.proof;if(m)ring(m.x,m.z,'Original 2F ladder arrival','data-guide-victory-drop-entry','#8cf5df');if(p){ring(p.boulder.x,p.boulder.z,'Original western boulder candidate','data-guide-victory-drop-boulder');ring(p.switchTile.x,p.switchTile.z,'Original western switch','data-guide-victory-drop-switch');ring(p.eastBoulder.x,p.eastBoulder.z,'Original eastern boulder next to drop','data-guide-victory-drop-east');if(p.approach?.points?.length>1)drawReferencePath(p.approach.points,'Original ladder to candidate adjacent western boulder; switch and push state unverified');}}
   const victorySecondCue=activeGuide&&journey?.kantoVictorySecondApproach===true&&chainRoom&&id==='1_40';
   if(victorySecondCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''}),m=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers),ladder=root.V5MapNpcCard?.guideWarpMarker?.(journey.ladder,nativeMarkers),p=journey.proof;if(m)ring(m.x,m.z,'Original 1F ladder arrival','data-guide-victory-second-entry','#8cf5df');if(ladder)ring(ladder.x,ladder.z,'Original ladder to 3F after the southern switch','data-guide-victory-second-ladder');if(p){ring(p.boulder.x,p.boulder.z,'Original southern Strength boulder','data-guide-victory-second-boulder');ring(p.switchTile.x,p.switchTile.z,'Original southern switch','data-guide-victory-second-switch');if(p.approach?.points?.length>1)drawReferencePath(p.approach.points,'Original previous ladder to candidate adjacent southern boulder approach; push direction unverified');}info.textContent='On 2F, approach the southern Strength boulder and clear the southern switch before climbing to 3F. '+(p?.approach?'Original adjacent approach shown. ':'Exact original approach unavailable. ')+'Confirm the puzzle state in game. No boulder movement is inferred.';}
   const victoryEntranceCue=activeGuide&&journey?.kantoVictoryEntrance===true&&chainRoom&&id===victoryRoadEntryId;
   if(victoryEntranceCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''}),m=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers),ladder=root.V5MapNpcCard?.guideWarpMarker?.(journey.ladder,nativeMarkers),p=journey.proof;if(m)ring(m.x,m.z,'Original southern cave entrance','data-guide-victory-entrance','#8cf5df');if(ladder)ring(ladder.x,ladder.z,'Original ladder to 2F after the first switch','data-guide-victory-ladder');if(p){ring(p.boulder.x,p.boulder.z,'Original first Strength boulder','data-guide-victory-boulder');if(p.approach?.points?.length>1)drawReferencePath(p.approach.points,'Original cave entrance to candidate adjacent boulder approach; push direction unverified');}info.textContent='Enter Victory Road from the southern cave entrance and approach the first Strength boulder. '+(p?.approach?'Original adjacent boulder approach shown. ':'Exact original boulder approach unavailable. ')+'Follow the written switch puzzle and confirm the actual puzzle state in game. No boulder movement is inferred.';}
   const route23ChecksCue=activeGuide&&journey?.kantoRoute23Checks===true&&chainRoom&&id===route23EntryId;
   if(route23ChecksCue){guidePresentation(true);const phase=Number.isInteger(entry?.route23BadgePreview)&&entry.route23BadgePreview>=0&&entry.route23BadgePreview<8?entry.route23BadgePreview:0,leg=journey.phases?.[phase],ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});if(phase===0){const m=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers);if(m)ring(m.x,m.z,'Original reception north exit landing','data-guide-route23-entry','#8cf5df');}if(leg){ring(leg.actor.x,leg.actor.z,'Original '+leg.badge+' Badge guard','data-guide-route23-guard');if(leg.trigger)ring(leg.trigger.x,leg.trigger.z,'Original '+leg.badge+' Badge trigger candidate','data-guide-route23-trigger','#8cf5df');if(leg.points?.length>1)drawReferencePath(leg.points,'Original land-only candidate approach to '+leg.badge+' Badge check; approval unverified');}
    if(phase===7){const mouth=root.V5MapNpcCard?.guideWarpMarker?.(journey.caveDoor,nativeMarkers),last=journey.phases?.at(-1)?.trigger;if(mouth)ring(mouth.x,mouth.z,'Original southern Victory Road cave mouth','data-guide-route23-victory');if(last)ring(last.x,last.z,'Original Earth Badge check candidate','data-guide-route23-earth-start','#8cf5df');if(journey.caveApproach?.length>1)drawReferencePath(journey.caveApproach,'Original candidate Earth Badge trigger to southern cave mouth');info.textContent='After passing the Earth Badge check, approach the southern Victory Road entrance. '+(journey.caveApproach?.length>1?'Original cave approach shown. ':'Exact original cave approach unavailable. ')+'Confirm actual access in game. ';const back=el('button','Previous badge preview',info);back.type='button';back.onclick=()=>void open(id,true,null,{route23BadgePreview:6});}else{const badge=route23BadgeChecks[phase][0];info.textContent=badge+' Badge check ('+(phase+1)+' of 7). '+(leg?.points?.length>1?'Original land-only approach shown. ':leg?'Original guard landmark; exact approach unavailable. ':'Exact original guard reference unavailable. ')+(phase===3||phase===4?'Use Surf only where permitted in game. ':'')+'Confirm passage in game; this is a preview only. ';if(phase>0){const back=el('button','Previous badge preview',info);back.type='button';back.onclick=()=>void open(id,true,null,{route23BadgePreview:phase-1});}if(phase<6){const go=el('button','Next badge preview',info);go.type='button';go.onclick=()=>void open(id,true,null,{route23BadgePreview:phase+1});}else{const go=el('button','Preview Victory Road entrance',info);go.type='button';go.onclick=()=>void open(id,true,null,{route23BadgePreview:7});}}}
   const receptionCue=activeGuide&&journey?.kantoReceptionDeparture===true&&chainRoom;
   if(receptionCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''}),p=journey.proof;if(id===route22ReturnId){const door=root.V5MapNpcCard?.guideWarpMarker?.(journey.door,nativeMarkers),legs=p?.legs||[],leg=legs[entry?.receptionOriginPreview===1?1:0]||legs[0];if(door)ring(door.x,door.z,'Original League reception exterior door','data-guide-reception-door');if(leg){ring(33,leg.z,'Candidate original late-rival trigger, not measured position','data-guide-reception-start','#8cf5df');drawReferencePath(leg.points,'Original candidate late-rival trigger to reception door approach');}info.textContent='After the marked late rival battle, head to the League reception gate. '+(leg?'Original candidate trigger-to-door approach shown. ':'Exact original approach unavailable. ')+'Confirm your actual position in game. ';if(legs.length>1){const alt=el('button','Preview alternate trigger approach',info);alt.type='button';alt.onclick=()=>void open(id,true,null,{receptionOriginPreview:entry?.receptionOriginPreview===1?0:1});}const go=el('button','Preview reception gate',info);go.type='button';go.onclick=()=>void open(route22ReceptionId,true);}else if(id===route22ReceptionId){const entryMarker=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers),north=root.V5MapNpcCard?.guideWarpMarker?.(journey.north,nativeMarkers);if(entryMarker)ring(entryMarker.x,entryMarker.z,'Original south entrance','data-guide-reception-entry','#8cf5df');if(north)ring(north.x,north.z,'Original Route 23 exit','data-guide-reception-north');if(p?.guardPoints){ring(7,2,'Original Boulder Badge check trigger','data-guide-reception-check');drawReferencePath(p.guardPoints,'Original reception approach to Boulder Badge check, approval unverified');}info.textContent='Approach the Boulder Badge check, then leave through the north door when the guard allows it. '+(p?.guardPoints?'Original check approach shown. ':'Exact original check approach unavailable. ')+'This preview does not verify approval. ';const back=el('button','Preview exterior approach',info);back.type='button';back.onclick=()=>void open(route22ReturnId,true);}}
   const route22RivalCue=activeGuide&&journey?.kantoRoute22LateRival===true&&chainRoom&&id===route22ReturnId&&sceneRoom;
   if(route22RivalCue){guidePresentation(true);const p=journey.proof,ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});if(p){ring(47,p.entryZ,'Original compatible Viridian border','data-guide-route22-east','#8cf5df');for(const z0 of [4,5])ring(33,z0,'Original late rival trigger tile','data-guide-route22-rival-trigger');if(p.points.length>1)drawReferencePath(p.points,'Original approach to a source-listed late-rival trigger; encounter activation unverified');}info.textContent='Approach the late rival encounter after the eighth badge. '+(p?'Original trigger approach shown. ':'Exact original trigger approach unavailable. ')+'The actual rival event is not recorded by this preview.';}
   const giovanniDepartureCue=activeGuide&&journey?.kantoGiovanniDeparture===true&&chainRoom;
   if(giovanniDepartureCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});if(id===viridianGymReturnId){const leader=root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.prior,id,nativeMarkers),entry=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers);if(leader)ring(leader.x,leader.z,'Original marked Giovanni landmark','data-guide-giovanni-return-start','#8cf5df');if(entry)ring(entry.x,entry.z,'Original Gym exit','data-guide-giovanni-return-exit');info.textContent='Leave the Gym after the marked Giovanni victory. Exact forced spinner movement is unverified; use the written puzzle directions. ';const go=el('button','Preview city westward approach',info);go.type='button';go.onclick=()=>void open(viridianNorthReturnId,true);}else if(id===viridianNorthReturnId){const door=root.V5MapNpcCard?.guideWarpMarker?.(journey.door,nativeMarkers),p=journey.proof;if(door)ring(door.x,door.z,'Original Gym exterior reference','data-guide-giovanni-city-start','#8cf5df');if(p){ring(0,p.cityZ,'Original compatible Route 22 border','data-guide-giovanni-route22');if(p.points.length>1)drawReferencePath(p.points,'Original land-only westward Route 22 approach');}info.textContent='Head west toward Route 22. '+(p?'Original compatible Route 22 approach shown. ':'Exact original boundary path unavailable. ')+'Confirm the actual open path in game. ';const back=el('button','Preview Gym exit',info);back.type='button';back.onclick=()=>void open(viridianGymReturnId,true);}}
   const viridianGymCue=activeGuide&&journey?.kantoViridianGymApproach===true&&chainRoom;
   if(viridianGymCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});if(id===viridianNorthReturnId){const door=root.V5MapNpcCard?.guideWarpMarker?.(journey.door,nativeMarkers),p=journey.proof;if(p){ring(journey.entryX,39,'Original compatible Route 1 border','data-guide-viridian-south','#8cf5df');if(p.length>1)drawReferencePath(p,'Original Route 1 border to Viridian Gym exterior approach');}if(door)ring(door.x,door.z,'Original Viridian Gym door','data-guide-viridian-gym');info.textContent='Head to Viridian Gym with the first seven badges. '+(p?'Original exterior approach shown. ':'Exact exterior approach unavailable. ')+'Confirm the actual door is open in game. ';if(door){const go=el('button','Preview Gym entrance',info);go.type='button';go.onclick=()=>void open(viridianGymReturnId,true);}}else if(id===viridianGymReturnId){const entrance=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers),leader=root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.goal,id,nativeMarkers);if(entrance)ring(entrance.x,entrance.z,'Original Gym entrance','data-guide-viridian-gym-entry','#8cf5df');if(leader)ring(leader.x,leader.z,'Original Giovanni landmark','data-guide-viridian-giovanni');info.textContent='Navigate the spinner puzzle to Giovanni using the written directions below. The exact forced slide movement is unverified, so no walking line through the puzzle is drawn. ';const back=el('button','Preview exterior',info);back.type='button';back.onclick=()=>void open(viridianNorthReturnId,true);}}
   const route1NorthCue=activeGuide&&journey?.kantoRoute1NorthReturn===true&&chainRoom&&id===route1ReturnId;
   if(route1NorthCue){guidePresentation(true);const p=journey.proof,ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});if(p){ring(p.entryX,39,'Original compatible Pallet Town border','data-guide-route1-pallet','#8cf5df');ring(p.exitX,0,'Original compatible Viridian City border','data-guide-route1-viridian');if(p.points.length>1)drawReferencePath(p.points,'Original land-only Route 1 north-side reference');}info.textContent='Return north along Route 1. '+(p?'Original compatible Route 1 passage toward Viridian City shown. ':'Exact connected original passage unavailable. ')+'Confirm the actual open path in game.';}
   const palletNorthCue=activeGuide&&journey?.kantoPalletNorthReturn===true&&chainRoom&&id===palletNorthReturnId;
   if(palletNorthCue){guidePresentation(true);const p=journey.proof,ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});if(p&&entry?.palletShorePreview===1){ring(...p.landTile,'Original candidate land-side shoreline','data-guide-pallet-shore');ring(p.exitX,0,'Original compatible north Route 1 border','data-guide-pallet-route1','#8cf5df');if(p.landPoints.length>1)drawReferencePath(p.landPoints,'Original land-only approach north through Pallet Town');info.textContent='After landing at the candidate shoreline in game, follow the original land-side reference to Route 1. ';const back=el('button','Preview water-side approach',info);back.type='button';back.onclick=()=>void open(id,true,null,{palletShorePreview:0});}else if(p){ring(p.entryX,19,'Original compatible Route 21 border','data-guide-pallet-entry','#8cf5df');ring(...p.waterTile,'Original candidate water-side shoreline','data-guide-pallet-water');if(p.waterPoints.length>1)drawReferencePath(p.waterPoints,'Conditional original water-side approach to the Pallet shoreline');info.textContent='Approach the candidate Pallet shoreline by Surf. Confirm the actual dismount tile in game. ';const go=el('button','Preview land-side approach',info);go.type='button';go.onclick=()=>void open(id,true,null,{palletShorePreview:1});}else info.textContent='Original Pallet Town shoreline return. Exact connected water and land-side references unavailable.';}
   const route21ReturnCue=activeGuide&&journey?.kantoRoute21Return===true&&chainRoom;
   if(route21ReturnCue){guidePresentation(true);const p=journey.proof,ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});if(id===route21SouthId){if(p){ring(p.entryX,49,'Original compatible Cinnabar border','data-guide-route21-entry','#8cf5df');ring(p.crossingX,0,'Original compatible southern to northern boundary','data-guide-route21-crossing');if(p.southPoints.length>1)drawReferencePath(p.southPoints,'Conditional original Route 21 southern water-side approach');}info.textContent='Route 21 southern section. '+(p?'Follow the original compatible water-side reference north. ':'Exact connected water-side reference unavailable. ')+'Confirm usable Surf in game. ';const go=el('button','Preview northern section',info);go.type='button';go.onclick=()=>void open(route21NorthId,true);}else if(id===route21NorthId){if(p){ring(p.crossingX,49,'Original compatible southern entry','data-guide-route21-entry','#8cf5df');ring(p.exitX,0,'Original compatible Pallet Town border','data-guide-route21-pallet');if(p.northPoints.length>1)drawReferencePath(p.northPoints,'Conditional original Route 21 northern water-side approach');}info.textContent='Route 21 northern section. '+(p?'Follow the original compatible water-side reference toward Pallet Town. ':'Exact connected water-side reference unavailable. ')+'Continue only if reachable in game. ';const back=el('button','Preview southern section',info);back.type='button';back.onclick=()=>void open(route21SouthId,true);}}
   const blaineDepartureCue=activeGuide&&journey?.kantoBlaineDeparture===true&&chainRoom;
   if(blaineDepartureCue){guidePresentation(true);const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});
    if(id===blaineGymId){const phase=Number.isInteger(entry?.blaineReturnPreview)&&entry.blaineReturnPreview>=0&&entry.blaineReturnPreview<=6?entry.blaineReturnPreview:0,leg=journey.legs?.[phase];if(leg){ring(leg.front.x,leg.front.z,'Original return start reference','data-guide-blaine-return-start','#8cf5df');ring(leg.from.x,leg.from.z,'Original next return landmark','data-guide-blaine-return-target');if(leg.points?.length>1)drawReferencePath(leg.points,'Conditional original reverse Gym passage; gate state unverified');}info.textContent='Return through the Gym toward the entrance. '+(leg?.points?.length>1?'Original passage '+(phase+1)+' of 7 shown.':'Exact original return passage unavailable.')+' Confirm each gate is clear in game. ';if(phase>0){const back=el('button','Previous passage preview',info);back.type='button';back.onclick=()=>void open(id,true,null,{blaineReturnPreview:phase-1});}const go=el('button',phase===6||!journey.legs?'Preview city shoreline':'Preview next return passage',info);go.type='button';go.onclick=()=>void open(phase===6||!journey.legs?cinnabarIslandId:id,true,null,phase===6||!journey.legs?{blaineShorePreview:0}:{blaineReturnPreview:phase+1});}
    else if(id===cinnabarIslandId){const proof=journey.proof,door=root.V5MapNpcCard?.guideWarpMarker?.(journey.door,nativeMarkers);if(proof&&entry?.blaineShorePreview===1){ring(...proof.waterTile,'Original candidate north water-side shoreline','data-guide-blaine-north-water');ring(proof.boundaryX,0,'Original compatible Route 21 south border','data-guide-blaine-north-border','#8cf5df');if(proof.waterPoints.length>1)drawReferencePath(proof.waterPoints,'Conditional original water-side approach north to Route 21');info.textContent='After using Surf at a valid shoreline, follow the original water-side reference north. '+(proof.waterPoints.length===1?'The compatible border is at this candidate water tile; no extra water-side movement is inferred. ':'');const back=el('button','Preview land-side approach',info);back.type='button';back.onclick=()=>void open(id,true,null,{blaineShorePreview:0});}else if(door){ring(door.x,door.z,'Original Gym exterior reference','data-guide-blaine-north-gym','#8cf5df');if(proof){ring(...proof.landTile,'Original candidate land-side shoreline','data-guide-blaine-north-shore');if(proof.landPoints.length>1)drawReferencePath(proof.landPoints,'Original land-only approach to candidate north shoreline');info.textContent='From the Gym exterior, approach the candidate north shoreline. Confirm usable Surf. ';const go=el('button','Preview water-side approach',info);go.type='button';go.onclick=()=>void open(id,true,null,{blaineShorePreview:1});}else info.textContent='Original Gym exterior toward Route 21. Exact compatible shoreline reference unavailable.';}}
   }
   const blaineApproachCue=activeGuide&&journey?.kantoBlaineApproach===true&&chainRoom;
   if(blaineApproachCue){guidePresentation(true);const ring=(m,label,attr,color)=>draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':label,[attr]:''});
    if(id===cinnabarIslandId){const home=root.V5MapNpcCard?.guideWarpMarker?.(journey.home,nativeMarkers),door=journey.door&&root.V5MapNpcCard?.guideWarpMarker?.(journey.door,nativeMarkers),points=home&&door&&referenceWalkBetween(s,1,home,door,true,false);if(home)ring(home,'Original Mansion exterior return reference','data-guide-blaine-mansion','#8cf5df');if(door)ring(door,'Original Cinnabar Gym door','data-guide-blaine-gym','#ffdc75');if(points?.length>1)drawReferencePath(points,'Original Mansion exterior to Cinnabar Gym approach; actual access unverified');info.textContent='From the Mansion exterior, head to the original Gym entrance with the Secret Key. '+(points?.length>1?'Original approach shown.':'Exact local approach unavailable.')+' Confirm the door is unlocked in game. ';if(door){const go=el('button','Preview Gym entrance',info);go.type='button';go.onclick=()=>void open(blaineGymId,true,null,{blaineQuizPreview:0,previousQuizFront:null});}}
    else if(id===blaineGymId&&journey.entry){const entrance=root.V5MapNpcCard?.guideWarpMarker?.(journey.entry,nativeMarkers),leader=root.V5MapNpcCard?.guideObjectiveMarker?.(guideTargets.goal,id,nativeMarkers),phase=Number.isInteger(entry?.blaineQuizPreview)&&entry.blaineQuizPreview>=0&&entry.blaineQuizPreview<=6?entry.blaineQuizPreview:0,leg=blaineQuizLeg(s,entrance,leader,phase,entry?.previousQuizFront),pair=phase<6?blaineQuizPair(s,phase):null;if(leg){ring(leg.from,'Original previous passage reference','data-guide-blaine-quiz-from','#8cf5df');ring(leg.marker,phase===6?'Original Blaine landmark':'Original quiz '+(phase+1)+' terminal','data-guide-blaine-quiz-to','#ffdc75');if(leg.points?.length>1)drawReferencePath(leg.points,'Conditional original Gym quiz approach; gates and answers unverified');}else if(pair){for(const p of pair)ring(p.marker,'Original quiz '+(phase+1)+' terminal','data-guide-blaine-quiz-to','#ffdc75');}else if(phase===6&&leader)ring(leader,'Original Blaine landmark','data-guide-blaine-quiz-to','#ffdc75');
     info.textContent=(phase<6?'Quiz '+(phase+1)+' of 6. Answer the current question or battle the trainer in game.':'After the quiz passages are clear, approach Blaine.')+' '+(leg?.points?.length>1?'Original approach shown.':'Exact original approach unavailable.')+' No quiz answer, gate or battle is recorded. ';
     if(phase===0){const back=el('button','Preview exterior',info);back.type='button';back.onclick=()=>void open(cinnabarIslandId,true);}else{const back=el('button','Restart quiz preview',info);back.type='button';back.onclick=()=>void open(blaineGymId,true,null,{blaineQuizPreview:0,previousQuizFront:null});}
     if(phase<6){const go=el('button',phase===5?'Preview Blaine':'Preview next quiz',info);go.type='button';go.onclick=()=>void open(blaineGymId,true,null,{blaineQuizPreview:phase+1,previousQuizFront:leg?.front?.key||pair?.[0]?.front?.key});}
    }
   }
   const cinnabarMansionCue=activeGuide&&journey?.kantoCinnabarMansionApproach===true&&id===cinnabarIslandId&&chainRoom;
   if(cinnabarMansionCue){guidePresentation(true);const proof=journey.proof,door=journey.door&&root.V5MapNpcCard?.guideWarpMarker?.(journey.door,nativeMarkers),ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':label,[attr]:''});
    if(proof&&door&&entry?.cinnabarLandPreview===true){ring(...proof.landTile,'Original candidate Cinnabar land-side shoreline','data-guide-cinnabar-land','#8cf5df');ring(door.x,door.z,'Original Pokémon Mansion entrance','data-guide-cinnabar-mansion');if(proof.landPoints.length>1)drawReferencePath(proof.landPoints,'Original land-only approach toward Pokémon Mansion');info.textContent='After a valid in-game dismount, head to the original Pokémon Mansion entrance for the Secret Key. ';const back=el('button','Preview water-side approach',info);back.type='button';back.onclick=()=>void open(cinnabarIslandId,true,null,{cinnabarLandPreview:false});}
    else if(proof){ring(23,journey.boundaryZ,'Original compatible Route 20 border','data-guide-cinnabar-east','#8cf5df');ring(...proof.waterTile,'Original candidate Cinnabar water-side shoreline','data-guide-cinnabar-water');if(proof.waterPoints.length>1)drawReferencePath(proof.waterPoints,'Conditional original water-side path from Route 20 boundary');info.textContent='Follow the original water-side reference toward a valid Cinnabar shoreline. Confirm dismount in game. ';const go=el('button','Preview land-side approach',info);go.type='button';go.onclick=()=>void open(cinnabarIslandId,true,null,{cinnabarLandPreview:true});}
    else{if(door)ring(door.x,door.z,'Original Pokémon Mansion entrance','data-guide-cinnabar-mansion');info.textContent='Original Pokémon Mansion entrance. Exact water or land approach unavailable; no speculative path shown.';}
   }
   const seafoamWestCue=activeGuide&&journey?.kantoSeafoamWest===true&&id===route20Id&&chainRoom;
   if(seafoamWestCue){guidePresentation(true);const proof=journey.proof,landing=root.V5MapNpcCard?.guideWarpMarker?.(journey.landing,nativeMarkers),ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':label,[attr]:''});
    if(landing&&proof&&entry?.seafoamWestWaterPreview){ring(...proof.waterTile,'Original candidate west-side shoreline','data-guide-seafoam-west-water');ring(0,proof.boundaryZ,'Original compatible Cinnabar border','data-guide-seafoam-west-border','#8cf5df');if(proof.waterPoints.length>1)drawReferencePath(proof.waterPoints,'Conditional original water-side reference toward Cinnabar');info.textContent='After using Surf at a valid shoreline, follow the original water-side reference west to Cinnabar. Actual Surf movement unverified. ';const back=el('button','Preview land-side approach',info);back.type='button';back.onclick=()=>void open(route20Id,true,null,{seafoamWestWaterPreview:false});}
    else if(landing){ring(landing.x,landing.z,'Original western Seafoam exit','data-guide-seafoam-west-exit','#8cf5df');if(proof){ring(...proof.landTile,'Original candidate west-side shoreline','data-guide-seafoam-west-shore');if(proof.landPoints.length>1)drawReferencePath(proof.landPoints,'Original land-only approach from western Seafoam exit to candidate shoreline');info.textContent='From the western Seafoam exit, approach the candidate shoreline. Confirm usable Surf and an actual valid launch tile. ';const go=el('button','Preview water-side approach',info);go.type='button';go.onclick=()=>void open(route20Id,true,null,{seafoamWestWaterPreview:true});}else info.textContent='Original western Seafoam exit toward Cinnabar. Exact compatible land and water approach unavailable; no speculative path shown.';}
   }
   const seafoamDrop=activeGuide&&journey?.kantoSeafoamEast===true&&Number.isInteger(entry?.seafoamDropPreview)?journey.drops?.find(d=>d.index===entry.seafoamDropPreview&&d.to===id):null;
   const seafoamDropCue=!!seafoamDrop;
   if(seafoamDropCue){guidePresentation(true);const spec=seafoamEastDrops[seafoamDrop.index],landing=seafoamDropMarkers(s,directory,spec.to,spec.from,spec.landing,spec.back);
    const ring=(m,label,attr,color)=>draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':label,[attr]:''});
    if(landing)ring(landing,'Original '+spec.floor+' landing reference','data-guide-seafoam-drop-landing','#8cf5df');
    const next=journey.drops?.find(d=>d.index===seafoamDrop.index+1),nextSpec=next&&seafoamEastDrops[next.index],hole=nextSpec&&seafoamDropMarkers(s,directory,nextSpec.from,nextSpec.to,nextSpec.hole,nextSpec.landing.slice(1,3));
    const actors=nativeMarkers.filter(m=>m.key==='object1'&&m.type==='object'&&m.graphics===97&&m.x===30&&m.z===8);
    if(landing&&seafoamDrop.index<2&&actors.length===1)ring(actors[0],'Original conditional boulder location','data-guide-seafoam-lower-boulder','#ffdc75');
    if(hole)ring(hole,'Original next drop opening','data-guide-seafoam-next-hole','#ffdc75');
    info.textContent=seafoamDrop.index<2?'Original '+spec.floor+' landing preview. Only continue if the boulder is actually present and the in-game drop is clear. No push or landing is recorded.':'Original B3F landing preview. Both current-blocking boulders must actually be in place before continuing; current and Surf access unverified.';
    const back=el('button','Previous floor preview',info);back.type='button';back.onclick=()=>void open(spec.from,true,null,seafoamDrop.index?{seafoamDropPreview:seafoamDrop.index-1}:null);
    if(hole){const go=el('button','Preview '+next.floor+' drop',info);go.type='button';go.onclick=()=>void open(next.to,true,null,{seafoamDropPreview:next.index});}
   }
   const seafoamEastCue=activeGuide&&journey?.kantoSeafoamEast===true&&id===seafoam1FId&&chainRoom;
   if(seafoamEastCue){guidePresentation(true);const landing=root.V5MapNpcCard?.guideWarpMarker?.(journey.landing,nativeMarkers),proof=journey.proof;
    if(landing){draw('circle',{cx:landing.x-x+.5,cy:landing.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original eastern Seafoam entrance','data-guide-seafoam-east':''});}
    if(proof&&nativeMarkers.filter(m=>m.key===proof.boulder.key&&m.type==='object'&&m.graphics===97&&m.x===proof.boulder.x&&m.z===proof.boulder.z).length===1){draw('circle',{cx:proof.boulder.x-x+.5,cy:proof.boulder.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original eastern Strength boulder','data-guide-seafoam-boulder':''});if(landing&&proof.points?.length>1)drawReferencePath(proof.points,'Original ground-only route from eastern entrance to adjacent boulder tile');}
    info.textContent=proof?.points?.length?'From the eastern entrance, approach the original eastern Strength boulder. Confirm usable Strength and the actual puzzle before pushing; this does not mark a boulder moved or the crossing completed.':'Original eastern entrance. Confirm usable Strength and the actual boulder puzzle; no speculative walking path shown.';
    const drop=journey.drops?.[0],spec=seafoamEastDrops[0],hole=drop&&seafoamDropMarkers(s,directory,spec.from,spec.to,spec.hole,spec.landing.slice(1,3));if(hole){draw('circle',{cx:hole.x-x+.5,cy:hole.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original B1F drop opening','data-guide-seafoam-next-hole':''});const go=el('button','Preview B1F drop',info);go.type='button';go.onclick=()=>void open(drop.to,true,null,{seafoamDropPreview:drop.index});}
   }
   const sabrinaRoute20Cue=activeGuide&&journey?.kantoSabrinaRoute20Seafoam===true;
   if(sabrinaRoute20Cue){guidePresentation(true);const proof=journey.proof,bz=journey.boundaryZ,ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':label,[attr]:''});
    if(id===route20Id){const door=journey.door&&root.V5MapNpcCard?.guideWarpMarker?.(journey.door,nativeMarkers);
     if(proof&&entry?.route20LandPreview===true&&door){ring(...proof.landTile,'Original candidate land-side approach; actual dismount unverified','data-guide-route20-land','#8cf5df');ring(door.x,door.z,'Original eastern Seafoam entrance','data-guide-route20-seafoam');if(proof.landPoints.length>1)drawReferencePath(proof.landPoints,'Original land-only eastern cave approach; actual dismount unverified');info.textContent='After dismounting at a valid shoreline, approach the original eastern Seafoam entrance. Original land approach shown. ';const back=el('button','Preview water-side approach',info);back.type='button';back.onclick=()=>void open(route20Id,true,null,{route20LandPreview:false});
     }else if(proof){ring(119,bz,'Original compatible Route 19 border','data-guide-route20-east','#8cf5df');ring(...proof.waterTile,'Original candidate water-side shoreline; actual dismount unverified','data-guide-route20-water-shore');if(proof.waterPoints.length>1)drawReferencePath(proof.waterPoints,'Conditional original water-elevation reference toward eastern Seafoam shore; actual Surf movement unverified');info.textContent='Surf toward the eastern Seafoam shore using the original water-side reference. Confirm a valid dismount in game. ';const preview=el('button','Preview land-side approach',info);preview.type='button';preview.onclick=()=>void open(route20Id,true,null,{route20LandPreview:true});
     }else{if(door)ring(door.x,door.z,'Original eastern Seafoam entrance','data-guide-route20-seafoam');info.textContent='Original eastern Seafoam entrance reference. Exact compatible water-side and land-side routes unavailable; no speculative path shown.';}
    }
   }
   const sabrinaRoute19Cue=activeGuide&&journey?.kantoSabrinaRoute19Surf===true&&id===route19Id&&chainRoom;
   if(sabrinaRoute19Cue){guidePresentation(true);const proof=journey.proof,bx=journey.boundaryX;
    const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':label,[attr]:''});
    if(proof&&entry?.route19WaterPreview===true){ring(...proof.waterTile,'Original water-side candidate; actual Surf entry unverified','data-guide-route19-water-entry','#8cf5df');if(proof.waterPoints.length>1)drawReferencePath(proof.waterPoints,'Conditional original water-elevation component toward Route 20; actual Surf and crossing unverified');ring(0,proof.boundaryZ,'Original compatible Route 20 boundary','data-guide-route19-west');info.textContent='After using Surf at a valid in-game shoreline, follow the original water-side reference toward Route 20. Actual Surf movement and border crossing are unverified. ';const back=el('button','Preview land approach',info);back.type='button';back.onclick=()=>void open(route19Id,true,null,{route19WaterPreview:false});
    }else if(proof){ring(bx,0,'Original Route 19 arrival boundary','data-guide-route19-north','#8cf5df');ring(...proof.landTile,'Original candidate land-side shoreline approach; actual Surf tile unverified','data-guide-route19-shore');if(proof.landPoints.length>1)drawReferencePath(proof.landPoints,'Original land-only approach to candidate adjacent water component; actual Surf transition unverified');info.textContent='Approach the candidate shoreline. Original land approach shown. Confirm a usable Surf tile in game; no land-to-water transition is inferred. ';const preview=el('button','Preview water-side approach',info);preview.type='button';preview.onclick=()=>void open(route19Id,true,null,{route19WaterPreview:true});
    }else{if(Number.isInteger(bx)&&billBorderClear(s,bx,0))ring(bx,0,'Original compatible north boundary','data-guide-route19-north','#8cf5df');info.textContent='Original Route 19 entry retained. Use Surf south then west toward Route 20. Exact land and water components or shoreline reference unavailable; no speculative path shown.';}
   }
   const sabrinaFuchsiaCue=activeGuide&&journey?.kantoSabrinaFuchsiaSouth===true&&id===coastFuchsiaId&&chainRoom;
   if(sabrinaFuchsiaCue){guidePresentation(true);const bz=journey.boundaryZ,next=kantoFuchsiaSouthWalk(s,bz,journey.candidates);if(Number.isInteger(bz)&&billBorderClear(s,47,bz))draw('circle',{cx:47.5-x,cy:bz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible east boundary','data-guide-sabrina-fuchsia-east':''});if(next){drawReferencePath(next.points,'Original Fuchsia land approach to Route 19; actual border crossing unverified');draw('circle',{cx:next.x-x+.5,cy:39.5-z,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible south beach boundary','data-guide-sabrina-fuchsia-south':''});}info.textContent='From the original Route 15 connection, head south toward the Route 19 beach. '+(next?'Original south boundary approach shown.':'Exact compatible beach approach unavailable.')+' Confirm usable Surf before entering the water.';}
   const sabrinaRoute12Cue=activeGuide&&journey?.kantoSabrinaRoute12South===true&&portalValid&&chainRoom;
   if(sabrinaRoute12Cue){guidePresentation(true);
    if(chainRoom.phase==='north'){const bx=journey.boundaryX,walk=departurePortal&&kantoRoute12NorthWalk(s,bx,departurePortal);if(Number.isInteger(bx)&&billBorderClear(s,bx,0))draw('circle',{cx:bx-x+.5,cy:.5-z,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible north boundary','data-guide-sabrina-route12-north':''});if(walk?.length>1)drawReferencePath(walk,'Original northern route approach after Sabrina; crossing unverified');info.textContent=departurePortal?'Return south to the original Route 12 gate. '+(walk?.length>1?'Original gate approach shown.':'Exact boundary walk unavailable.'):'Exact original gate doorway unavailable.';
    }else if(chainRoom.phase==='gate'){if(orderedPoints?.length>1)drawReferencePath(orderedPoints,'Original Route 12 indoor gate passage; actual access unverified');info.textContent=departurePortal?'Cross the original gate toward the south doorway. '+(orderedPoints?.length>1?'Original indoor passage shown.':'Exact indoor walk unavailable.'):'Original southern doorway unavailable.';
    }else if(chainRoom.phase==='south'&&arrivalPortal){const next=kantoSabrinaRoute12SouthWalk(s,arrivalPortal,guideTargets.snorlaxPrior,journey.candidates);if(next){drawReferencePath(next.points,'Conditional original post-clearance approach from gate toward Route 13; actual access unverified');draw('circle',{cx:next.x-x+.5,cy:119-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible Route 13 boundary','data-guide-sabrina-route12-south':''});}info.textContent='From the original gate exit, continue south past the previously resolved Snorlax obstruction toward Route 13. '+(next?'Original conditional south approach shown.':'Exact original south approach unavailable.')+' No catch or hidden item is inferred.';}
   }
   const sabrinaLavenderCue=activeGuide&&journey?.kantoSabrinaLavenderSouth===true&&id===lavenderId&&chainRoom;
   if(sabrinaLavenderCue){guidePresentation(true);const bz=journey.boundaryZ,next=kantoSabrinaLavenderSouthWalk(s,bz,journey.candidates);if(Number.isInteger(bz)&&billBorderClear(s,0,bz))draw('circle',{cx:.5-x,cy:bz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible west boundary; actual arrival unverified','data-guide-sabrina-lavender-west':''});if(next){drawReferencePath(next.points,'Original Lavender west-to-south boundary approach; actual crossing unverified');draw('circle',{cx:next.x-x+.5,cy:19-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible Route 12 south boundary','data-guide-sabrina-lavender-south':''});}info.textContent='From the original west boundary, head south through Lavender toward Route 12. '+(next?'Original south boundary approach shown.':'Exact compatible boundary approach unavailable.');}
   const sabrinaRoute8Cue=activeGuide&&journey?.kantoSabrinaRoute8Return===true&&portalValid&&chainRoom;
   if(sabrinaRoute8Cue){guidePresentation(true);
    if(chainRoom.phase==='gate'&&arrivalPortal){const walk=departurePortal&&kantoTeaGuardActor(s,guideTargets.teaPrior)&&referenceWalkBetween(kantoTeaGuardSafeRoom(s),1,arrivalPortal,departurePortal,true,false);if(walk?.length>1)drawReferencePath(walk,'Original Tea gate room passage; actual current access unverified');info.textContent=departurePortal?'Return through the original gate toward Route 8. '+(walk?.length>1?'Original gate passage shown.':'Exact original gate passage unavailable.')+' Confirm actual clearance in game.':'Original gate entry retained; eastern doorway unavailable.';
    }else if(chainRoom.phase==='road'&&arrivalPortal){const next=kantoRoute8FromTeaGateWalk(s,arrivalPortal,journey.candidates);if(next){drawReferencePath(next.walk,'Original Route 8 east approach from Tea gate; actual border crossing unverified');draw('circle',{cx:71.5-x,cy:next.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Lavender boundary approach','data-guide-sabrina-route8-boundary':''});}info.textContent='From the original Tea gate doorway, continue east toward Lavender Town. '+(next?'Original east boundary approach shown.':'Exact compatible boundary approach unavailable.');}
   }
   const sabrinaDepartureCue=activeGuide&&journey?.kantoSabrinaDeparture===true;
   if(sabrinaDepartureCue){guidePresentation(true);
    const ring=(tx,tz,label,attr,val='')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':label,[attr]:val});
    if(id===saffronGymId){const start=journey.gymEntrance&&root.V5MapNpcCard?.guideWarpMarker?.(journey.gymEntrance,nativeMarkers),legs=start&&kantoSaffronReversePuzzle(s,start,directory,guideTargets.prior),index=Number.isSafeInteger(entry?.sabrinaReturnPreview)?entry.sabrinaReturnPreview:0,leg=legs?.[index];
     if(leg){ring(leg.from.x,leg.from.z,'Original return reference; actual location unverified','data-guide-sabrina-return-origin',String(index));ring(leg.exit.x,leg.exit.z,'Original next return entrance','data-guide-sabrina-return-exit');if(leg.points.length>1)drawReferencePath(leg.points,'Original reverse room-only approach; actual transfer unverified');
      if(leg.arrival){info.textContent='Return through the marked original teleporter. Pad '+(index+1)+' / '+(legs.length-1)+'. ';const preview=el('button','Preview return teleporter landing',info);preview.type='button';preview.onclick=()=>void open(saffronGymId,true,null,{sabrinaReturnPreview:index+1});}
      else{info.textContent='Leave the gym through the original street doorway. ';const preview=el('button','Preview Saffron street',info);preview.type='button';preview.onclick=()=>void open(saffronCityId,true,null,{from:saffronGymId,marker:leg.exit});}
      if(index>0){const back=el('button','Preview previous return room',info);back.type='button';back.onclick=()=>void open(saffronGymId,true,null,{sabrinaReturnPreview:index-1});}
     }else info.textContent='Exact reverse gym puzzle unavailable; use the written original directions.';
    }else if(id===saffronCityId){const street=journey.streetDoor&&entry?.from===saffronGymId&&root.V5MapNpcCard?.guideWarpMarker?.(journey.gymEntrance,[entry.marker])&&root.V5MapNpcCard?.guideWarpMarker?.(journey.streetDoor,nativeMarkers),east=journey.eastGate&&root.V5MapNpcCard?.guideWarpMarker?.(journey.eastGate,nativeMarkers);
     if(street&&east){ring(east.x,east.z,'Original Saffron east gate','data-guide-sabrina-east-exit');const walk=referenceWalkBetween(s,1,street,east,true,false);if(walk?.length>1)drawReferencePath(walk,'Original street approach toward Route 8 after Sabrina; actual access unverified');info.textContent='From the original gym doorway, approach the Saffron east gate toward Route 8. '+(walk?.length>1?'Original street approach shown.':'Exact street walk unavailable.');}else info.textContent='Saffron street reference; exact east gate approach unavailable.';
    }
   }
   const saffronGymArrivalCue=activeGuide&&journey?.kantoSaffronGymArrival===true&&portalValid&&chainRoom;
   if(saffronGymArrivalCue){
    guidePresentation(true);
    if(chainRoom.phase==='city'&&arrivalPortal){
     const walk=departurePortal&&referenceWalkBetween(s,1,arrivalPortal,departurePortal,true,false);
     draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Silph street doorway; actual location unverified','data-guide-saffron-return':''});
     if(walk?.length>1)drawReferencePath(walk,'Original street approach from Silph Co. to Saffron Gym; actual position and access unverified');
     info.textContent=departurePortal?'From the original Silph Co. doorway, approach Saffron Gym. '+(walk?.length>1?'Original street approach shown.':'Exact original street approach unavailable.')+' Confirm actual entry in game.':'Exact original gym entrance unavailable.';
    }else if(chainRoom.phase==='gym'&&arrivalPortal){
     const puzzle=kantoSaffronGymPuzzle(s,arrivalPortal,directory,guideTargets.goal),index=Number.isSafeInteger(entry?.saffronPadPreview)?entry.saffronPadPreview:0,leg=puzzle?.[index];
     if(leg){
      draw('circle',{cx:leg.from.x-x+.5,cy:leg.from.z-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original previous teleporter arrival; actual location unverified','data-guide-saffron-pad-origin':String(index)});
      if(leg.points.length>1)drawReferencePath(leg.points,leg.exit?'Original room-only approach to the next teleporter; no walk across the transfer inferred':'Original approach to Sabrina from the last reciprocal teleporter');
      if(leg.exit){draw('circle',{cx:leg.exit.x-x+.5,cy:leg.exit.z-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original next teleporter; actual transfer unverified','data-guide-saffron-next-pad':'',...(index===0?{'data-guide-saffron-first-pad':''}:{})});
       info.textContent=(index===0?'Approach the original first teleporter. '+(leg.points.length>1?'Original entry approach shown.':'Original adjacent approach. '):'Approach the marked original teleporter. ')+' Pad '+(index+1)+' / '+(puzzle.length-1)+'. Confirm each transfer in game. ';
       const preview=el('button','Preview next teleporter landing',info);preview.type='button';preview.onclick=()=>void open(saffronGymId,true,null,{...entry,saffronPadPreview:index+1});
      }else{draw('circle',{cx:leg.leader.x-x+.5,cy:leg.leader.z-z+.5,r:'.42',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Sabrina interaction; victory unverified','data-guide-saffron-sabrina':''});info.textContent='Approach Sabrina from the final original teleporter. Mark done only after the actual battle.';}
      if(index>0){const previous=el('button','Preview previous room',info);previous.type='button';previous.onclick=()=>void open(saffronGymId,true,null,{...entry,saffronPadPreview:index-1});}
     }else{
     const proof=kantoSaffronGymFirstPad(s,arrivalPortal,directory);
     if(proof){draw('circle',{cx:proof.pad.x-x+.5,cy:proof.pad.z-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original first teleporter; puzzle state unverified','data-guide-saffron-first-pad':''});if(proof.walk?.length>1)drawReferencePath(proof.walk,'Original gym entry approach to first pad; no transfer inferred');}
     info.textContent=proof?'Approach the original first teleporter. '+(proof.walk?.length>1?'Original entry approach shown.':'Exact entry walk unavailable.')+' Use the written puzzle directions for the remaining pads.':'Original gym entry retained; first reciprocal pad unavailable.';
     }
    }
   }
   const silphExitCue=activeGuide&&journey?.kantoSilphExit===true;
   if(silphExitCue){
    guidePresentation(true);
    const ring=(tx,tz,label,attr,color='#ffdc75')=>draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.34',fill:'none',stroke:color,'stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':label,[attr]:''});
    if(id===silph11FId&&silphExitProof){const proof=silphExitProof,lift=kantoSilphLiftDoor(s,directory,silph11FId);
     if(entry?.silphExitPhase==='outside'&&lift&&journey.liftDoor){
      ring(lift.x,lift.z,'Original 11F elevator entrance','data-guide-silph-exit-lift');
      if(proof.outside?.points.length>1)drawReferencePath(proof.outside.points,'Original approach from outside the boardroom to the elevator; actual location and access unverified');
      info.textContent='After leaving the boardroom, approach the original 11F elevator. '+(proof.outside?'Original exterior-side approach shown.':'Exact original approach unavailable.')+' Select 1F in game. ';
      const preview=el('button','Preview Silph elevator',info);preview.type='button';preview.onclick=()=>void open(silphLiftId,true,null,{from:silph11FId,marker:lift});
     }else{
      for(const [tx,tz] of proof.starts)ring(tx,tz,'Original previous boardroom objective; current position unverified','data-guide-silph-exit-origin','#8cf5df');
      for(const [,tx,tz] of proof.specs)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original boardroom doorway; actual access unverified','data-guide-silph-exit-lock':''});
      if(proof.inside?.points.length>1)drawReferencePath(proof.inside.points,'Original interior-side return toward boardroom doorway; no crossing of the lock inferred');
      info.textContent='Return to the boardroom doorway. '+(proof.gift?(proof.inside?'Original interior-side approach shown. ':'Exact original interior approach unavailable. '):'The previous encounter trigger is already on the interior side. ')+'Confirm the doorway is open in game. ';
      const preview=el('button','Preview outside boardroom',info);preview.type='button';preview.onclick=()=>void open(silph11FId,true,null,{silphExitPhase:'outside'});
     }
    }else if(id===silphLiftId){const control=kantoSilphLiftControl(s,directory,journey,entry);if(control){ring(0,2,'Original floor selector; actual ride unverified','data-guide-silph-lift-control');info.textContent='Choose 1F using the original floor selector in game. No actual ride inferred. ';const preview=el('button','Preview 1F landing',info);preview.type='button';preview.onclick=()=>void open(silphLobbyId,true,null,{from:silphLiftId,silphFloorSelection:'1F'});}else info.textContent='Original elevator controls not confirmed from the selected 11F doorway.';
    }else if(id===silphLobbyId){const landing=entry?.from===silphLiftId&&entry.silphFloorSelection==='1F'&&journey.landing&&kantoSilphLiftDoor(s,directory,silphLobbyId),exit=journey.exit&&root.V5MapNpcCard?.guideWarpMarker?.(journey.exit,nativeMarkers);
     if(landing&&exit){ring(landing.x,landing.z,'Original 1F elevator landing; current position unverified','data-guide-silph-exit-landing','#8cf5df');ring(exit.x,exit.z,'Original lobby exit to Saffron City','data-guide-silph-exit-door');const walk=referenceWalkBetween(s,1,landing,exit,true,false);if(walk?.length>1)drawReferencePath(walk,'Original 1F elevator-to-exit approach; actual arrival unverified');info.textContent='After selecting 1F, leave through the original lobby exit to Saffron City. '+(walk?.length>1?'Original lobby return approach shown.':'Exact lobby return approach unavailable.');}
     else info.textContent='Original lobby reference only. Preview the selected elevator landing first.';
    }
   }
   const silphPresidentApproachCue=activeGuide&&journey?.kantoSilphPresidentApproach===true&&id===silph11FId&&chainRoom;
   if(silphPresidentApproachCue){guidePresentation(true);const proof=silphPresidentProof;if(proof){for(const [tx,tz] of proof.tiles)draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.25',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Possible original Giovanni encounter position; current position unverified','data-guide-silph-giovanni-return-origin':''});const m=proof.president;draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Silph president; actual Master Ball receipt unverified','data-guide-silph-president':''});if(proof.walk)drawReferencePath(proof.walk.points,'Conditional original boardroom approach from one encounter trigger after marked Giovanni victory and original Rocket departure; actual position unverified');}info.textContent='After defeating Giovanni, approach the Silph president for the separate Master Ball gift. '+(proof?.walk?'Original conditional approach shown.':'Exact original approach unavailable.')+' Confirm actual item receipt before marking done.';}
   const silphGiovanniApproachCue=activeGuide&&journey?.kantoSilphGiovanniApproach===true&&id===silph11FId&&chainRoom&&portalValid;
   if(silphGiovanniApproachCue&&arrivalPortal){
    guidePresentation(true);const boss=kantoSilphGiovanniActor(s,guideTargets.goal),approach=kantoSilph11FGuardApproach(s,guideTargets.guard,arrivalPortal),door=approach&&kantoSilph11FDoorApproach(s,approach),phase=entry?.silphGiovanniPreview;
    if(phase==='door'&&door){for(const [,tx,tz] of door.specs)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.1',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 11F Card Key door; actual lock state unverified','data-guide-silph-11f-door':''});if(door.walk)drawReferencePath(door.walk.points,'Conditional original guard sight to boardroom lock approach; current guard and lock state unverified');info.textContent='After defeating the guarding Rocket, approach the marked boardroom door and use the Card Key in game. '+(door.walk?'Original door approach shown.':'Exact original door approach unavailable.')+' ';if(boss&&door.walk){const preview=el('button','Preview after unlocking boardroom',info);preview.type='button';preview.onclick=()=>void open(silph11FId,false,null,{from:silph7FId,silphGiovanniPreview:'boss'});}
    }else if(phase==='boss'&&door&&boss){for(const [tx,tz] of silphGiovanniTiles)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Giovanni event trigger just inside boardroom; actual encounter state unverified','data-guide-silph-giovanni-trigger':''});draw('ellipse',{cx:boss.x-x+.5,cy:boss.z-z+.68,rx:'.42',ry:'.18',fill:'none',stroke:'#87eac5','stroke-dasharray':'2 2','stroke-width':'1.5','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Giovanni · temporary original encounter reference; current position unverified','data-guide-temporary-story-npc':''});info.textContent='After unlocking the boardroom, the original Giovanni event starts immediately inside the door at the marked tiles. No line is drawn through the lock. Confirm actual victory in game before marking done.';
    }else{draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 11F landing after marked panel; current position unverified','data-guide-silph-giovanni-origin':''});if(approach){for(const [tx,tz] of approach.tiles)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original guarding Rocket sight reference; actual encounter state unverified','data-guide-silph-11f-guard-sight':''});if(approach.walk)drawReferencePath(approach.walk.points,'Original 11F approach to a guard sight tile; current position and battle state unverified');}info.textContent='From the original 11F panel, approach the guarding Rocket. '+(approach?.walk?'Original encounter approach shown.':'Exact original encounter approach unavailable.')+' ';if(door){const preview=el('button','Preview after defeating guard',info);preview.type='button';preview.onclick=()=>void open(silph11FId,false,null,{from:silph7FId,silphGiovanniPreview:'door'});}}
   }
   const silphBoardroomDepartureCue=activeGuide&&journey?.kantoSilphBoardroomDeparture===true;
   if(silphBoardroomDepartureCue){
    if(id===silph7FId){guidePresentation(true);const panel=journey.panel&&root.V5MapNpcCard?.guideWarpMarker?.(journey.panel,nativeMarkers),proof=panel&&kantoSilphBoardroomWalk(s,guideTargets.prior,panel);
     if(silphDepartedGary)for(const [tx,tz] of silphGaryTiles)draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.25',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Possible original Gary encounter position after marked victory; current position unverified','data-guide-silph-gary-return-origin':''});
     if(panel){draw('circle',{cx:panel.x-x+.5,cy:panel.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 11F transfer panel; access unverified','data-guide-silph-boardroom-panel':''});if(proof?.walk)drawReferencePath(proof.walk.points,'Conditional original approach from one Gary encounter position after marked victory and original departure; actual position unverified');info.textContent='After defeating Gary, approach the separate 11F panel. '+(proof?.walk?'Original conditional approach shown.':'Exact original approach unavailable.')+' The optional Lapras gift is separate. Confirm actual transfer before marking done. ';if(journey.panelBack){const preview=el('button','Preview 11F panel exit',info);preview.type='button';preview.onclick=()=>void open(silph11FId,true,null,{from:silph7FId,marker:panel});}}
     else info.textContent='Original Gary encounter reference retained; exact 11F panel connection unavailable.';
    }else if(id===silph11FId){guidePresentation(true);const panel=entry?.from===silph7FId&&journey.panel&&root.V5MapNpcCard?.guideWarpMarker?.(journey.panel,[entry.marker]),back=panel&&journey.panelBack&&root.V5MapNpcCard?.guideWarpMarker?.(journey.panelBack,nativeMarkers);if(back&&warpHitBox(back,s,directory.names,unit)){draw('circle',{cx:back.x-x+.5,cy:back.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 11F arrival; actual transfer unverified','data-guide-silph-11f-panel':''});info.textContent='Original 11F panel arrival preview. Mark done only after actually using the second 7F panel in game.';}else info.textContent='11F reference floor only; no selected panel arrival is verified.';}
   }
   const silphGaryApproachCue=activeGuide&&journey?.kantoSilphGaryApproach===true&&id===silph7FId&&chainRoom&&portalValid;
   if(silphGaryApproachCue&&arrivalPortal){
    guidePresentation(true);const proof=kantoSilphGaryEncounter(s,guideTargets.goal,arrivalPortal);
    draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 7F panel arrival after marked 3F transfer; current position unverified','data-guide-silph-gary-origin':''});
    if(proof){const m=proof.actor;draw('ellipse',{cx:m.x-x+.5,cy:m.z-z+.68,rx:'.42',ry:'.18',fill:'none',stroke:'#87eac5','stroke-dasharray':'2 2','stroke-width':'1.5','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Rival Gary · temporary original encounter reference; current position unverified','data-guide-temporary-story-npc':''});
     for(const [tx,tz] of proof.tiles)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Gary event trigger; actual encounter state unverified','data-guide-silph-gary-trigger':''});
     if(proof.walk)drawReferencePath(proof.walk.points,'Original 7F approach to one Gary event trigger; actual position, movement and battle state unverified');
    }
    info.textContent='From the original 7F panel, approach Rival Gary. '+(proof?.walk?'Original encounter approach shown.':'Exact original encounter approach unavailable.')+' Confirm actual victory in game before marking done.';
   }
   const silphRivalApproachCue=activeGuide&&journey?.kantoSilphRivalApproach===true;
   if(silphRivalApproachCue){
    if(id===silph3FId){guidePresentation(true);const landing=kantoSilphLiftDoor(s,directory,silph3FId),approach=landing&&kantoSilph3FGuardApproach(s,guideTargets.guard,landing),door=approach&&kantoSilph3FDoorApproach(s,approach),panel=journey.panel&&root.V5MapNpcCard?.guideWarpMarker?.(journey.panel,nativeMarkers),phase=entry?.silphRivalPreview;
     if(phase==='door'&&door){for(const [,tx,tz] of door.specs)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.1',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original central Card Key door; actual lock state unverified','data-guide-silph-card-door':''});if(door.walk)drawReferencePath(door.walk.points,'Conditional original approach from guard sight reference to central Card Key door; actual guard position and lock state unverified');info.textContent='After defeating the Rocket guard, approach the marked central door and use the Card Key in game. '+(door.walk?'Original door approach shown.':'Exact original door approach unavailable.')+' ';if(panel&&door.walk){const preview=el('button','Preview after unlocking central door',info);preview.type='button';preview.onclick=()=>void open(silph3FId,false,null,{from:silphLiftId,silphRivalPreview:'panel'});}
     }else if(phase==='panel'&&door&&panel){const walk=kantoSilph3FPanelApproach(s,door,panel);if(walk?.length>1)drawReferencePath(walk,'Original interior-side panel approach after manually previewing an unlocked door; no crossing of the lock is inferred');draw('circle',{cx:panel.x-x+.5,cy:panel.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original central panel, actual access unverified','data-guide-silph-rival-panel':''});info.textContent='After unlocking the central door, proceed to the marked panel from its original interior side. '+(walk?.length>1?'Original panel approach shown.':'Exact original panel walk unavailable.')+' Confirm the actual 7F transfer before marking done. ';if(journey.panelBack){const preview=el('button','Preview 7F panel exit',info);preview.type='button';preview.onclick=()=>void open(silph7FId,true,null,{from:silph3FId,marker:panel});}
     }else if(landing){draw('circle',{cx:landing.x-x+.5,cy:landing.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 3F landing after marked elevator action; current position unverified','data-guide-silph-3f-rival-origin':''});if(approach){for(const [tx,tz] of approach.tiles)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original guard sight reference; actual battle state unverified','data-guide-silph-3f-guard-sight':''});if(approach.walk)drawReferencePath(approach.walk.points,'Original approach to one guard sight tile; current battle and access unverified');}info.textContent='After the marked elevator action, approach the Rocket guard on 3F. '+(approach?.walk?'Original encounter approach shown.':'Exact original guard approach unavailable.')+' ';if(door){const preview=el('button','Preview after defeating guard',info);preview.type='button';preview.onclick=()=>void open(silph3FId,false,null,{from:silphLiftId,silphRivalPreview:'door'});}}
    }else if(id===silph7FId){guidePresentation(true);const panel=entry?.from===silph3FId&&journey.panel&&root.V5MapNpcCard?.guideWarpMarker?.(journey.panel,[entry.marker]),back=panel&&journey.panelBack&&root.V5MapNpcCard?.guideWarpMarker?.(journey.panelBack,nativeMarkers);if(back&&warpHitBox(back,s,directory.names,unit)){draw('circle',{cx:back.x-x+.5,cy:back.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 7F arrival; actual transfer unverified','data-guide-silph-7f-panel':''});info.textContent='Original 7F panel arrival preview. Mark done only after actually using the central panel in game.';}else info.textContent='7F reference floor only; no selected panel arrival is verified.';}
   }
   const silphReturnLiftCue=activeGuide&&journey?.kantoSilphReturnLift===true;
   if(silphReturnLiftCue){
    if(id===silph9FId&&arrivalPortal){guidePresentation(true);draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original reciprocal 9F panel; actual return unverified','data-guide-silph-9f-return':''});info.textContent='Use the same original 9F panel to return to 5F. Confirm actual transfer in game. ';const preview=el('button','Preview 5F return',info);preview.type='button';preview.onclick=()=>void open(silph5FId,true,null,{from:silph9FId,marker:arrivalPortal});
    }else if(id===silph5FId&&arrivalPortal&&entry?.from===silph9FId&&root.V5MapNpcCard?.guideWarpMarker?.(journey.returnFrom,[entry.marker])){
     guidePresentation(true);
     const lift=kantoSilphLiftDoor(s,directory,silph5FId),walk=lift&&journey.liftDoor&&kantoSilphReturnLiftWalk(s,arrivalPortal,lift);
     draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original return panel; current position unverified','data-guide-silph-return-panel':''});
     if(lift&&journey.liftDoor){draw('circle',{cx:lift.x-x+.5,cy:lift.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 5F elevator entrance; access unverified','data-guide-silph-return-lift':''});if(walk?.length>1)drawReferencePath(walk,'Conditional original return-panel approach to the lift after marked Card Key and return; current position and access unverified');info.textContent='After returning to 5F with the Card Key, approach the marked elevator. '+(walk?.length>1?'Original return approach shown.':'Exact original return walk unavailable.')+' Select 3F in game. ';const preview=el('button','Preview Silph elevator',info);preview.type='button';preview.onclick=()=>void open(silphLiftId,true,null,{from:silph5FId,marker:lift});}
     else info.textContent='Original 5F return panel retained; exact elevator doorway unavailable.';
    }else if(id===silphLiftId){guidePresentation(true);const control=kantoSilphLiftControl(s,directory,journey,entry);if(control){draw('circle',{cx:.5-x,cy:2.5-z,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original floor selector; access unverified','data-guide-silph-lift-control':''});info.textContent='Use the marked floor selector in game, choose 3F, then exit. No actual ride or arrival is inferred. ';if(journey.landing){const preview=el('button','Preview 3F landing',info);preview.type='button';preview.onclick=()=>void open('1_49',true,null,{from:silphLiftId,silphFloorSelection:'3F'});}}else info.textContent='Original elevator controls not confirmed from the selected 5F doorway.';
    }else if(id==='1_49'){guidePresentation(true);const landing=entry?.from===silphLiftId&&entry.silphFloorSelection==='3F'&&journey.landing&&kantoSilphLiftDoor(s,directory,'1_49');if(landing){draw('circle',{cx:landing.x-x+.5,cy:landing.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original selected 3F elevator landing; current position unverified','data-guide-silph-3f-landing':''});info.textContent='Original 3F elevator landing preview. Mark done only after actually returning to 5F and using the lift to 3F in game.';}else info.textContent='3F reference floor only. Preview the selected elevator landing first.';
    }
   }
   const silphLobbyLiftCue=activeGuide&&journey?.kantoSilphLobbyLift===true;
   if(silphLobbyLiftCue){
    if(id===silphLobbyId&&arrivalPortal){
     guidePresentation(true);
     const lift=kantoSilphLiftDoor(s,directory,silphLobbyId),walk=lift&&journey.liftDoor&&kantoSilphLobbyWalk(s,arrivalPortal,lift);
     if(lift&&journey.liftDoor){
      draw('circle',{cx:lift.x-x+.5,cy:lift.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Silph elevator entrance; access unverified','data-guide-silph-lift-door':''});
      if(walk?.length>1)drawReferencePath(walk,'Original lobby approach to the elevator; actual access and position unverified');
      info.textContent='Approach the marked Silph Co. elevator. '+(walk?.length>1?'Original lobby approach shown.':'Exact original lobby walk unavailable.')+' Select 5F in game. ';
      const preview=el('button','Preview Silph elevator',info);preview.type='button';preview.onclick=()=>void open(silphLiftId,true,null,{from:silphLobbyId,marker:lift});
     }else info.textContent='Original Silph lobby arrival retained; exact elevator doorway unavailable.';
    }else if(id===silphLiftId){
     guidePresentation(true);
     const control=kantoSilphLiftControl(s,directory,journey,entry);
     if(control){
      draw('circle',{cx:.5-x,cy:2.5-z,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Silph elevator floor selector; access unverified','data-guide-silph-lift-control':''});
      info.textContent='Use the marked floor selector in game, choose 5F, then exit. This dynamic elevator is not a walking connection; actual ride unverified. ';
      if(journey.landing){const preview=el('button','Preview 5F landing',info);preview.type='button';preview.onclick=()=>void open(silph5FId,true,null,{from:silphLiftId,silphFloorSelection:'5F'});}
     }else info.textContent='Original elevator controls not confirmed from the selected lobby door; no floor transfer inferred.';
    }else if(id===silph5FId){
     guidePresentation(true);
     const landing=entry?.from===silphLiftId&&entry.silphFloorSelection==='5F'&&journey.landing&&kantoSilphLiftDoor(s,directory,silph5FId),panel=journey.panel&&root.V5MapNpcCard?.guideWarpMarker?.(journey.panel,nativeMarkers),walk=landing&&panel&&kantoSilph5FPanelWalk(s,landing,panel);
     if(landing){draw('circle',{cx:landing.x-x+.5,cy:landing.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 5F selected elevator landing; current position unverified','data-guide-silph-5f-landing':''});
      if(panel)draw('circle',{cx:panel.x-x+.5,cy:panel.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original southern panel; access unverified','data-guide-silph-5f-panel':''});
      if(walk?.length>1)drawReferencePath(walk,'Original 5F panel approach; current guard battle state and access unverified');
      info.textContent='After exiting on 5F, resolve the guarding Rocket and approach the southern panel. '+(walk?.length>1?'Original panel approach shown.':'Exact original panel approach unavailable.')+' Confirm the actual 9F transfer before marking done. ';
      if(panel&&journey.panelBack){const preview=el('button','Preview 9F panel exit',info);preview.type='button';preview.onclick=()=>void open(silph9FId,true,null,{from:silph5FId,marker:panel});}
     }else info.textContent='5F reference floor only. Preview the landing from the selected elevator first; no arrival or walking line is inferred.';
    }else if(id===silph9FId){
     guidePresentation(true);
     const panel=entry?.from===silph5FId&&journey.panel&&root.V5MapNpcCard?.guideWarpMarker?.(journey.panel,[entry.marker]),back=panel&&journey.panelBack&&root.V5MapNpcCard?.guideWarpMarker?.(journey.panelBack,nativeMarkers);
     if(back&&warpHitBox(back,s,directory.names,unit)){draw('circle',{cx:back.x-x+.5,cy:back.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original 9F panel arrival; actual transfer unverified','data-guide-silph-9f-panel':''});info.textContent='Original 9F panel arrival preview. Mark done only if you actually transferred in game.';}
     else info.textContent='9F reference floor only; no selected panel arrival is verified.';
    }
   }
   const saffronSilphArrivalCue=activeGuide&&journey?.kantoSaffronSilphArrival===true&&portalValid&&chainRoom;
   if(saffronSilphArrivalCue){
    guidePresentation(true);
    if(chainRoom.phase==='city'&&arrivalPortal){
     const walk=departurePortal&&kantoSaffronSilphStreetWalk(s,arrivalPortal,departurePortal);
     draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original east gate; actual arrival unverified','data-guide-saffron-silph-east':''});
     if(walk?.length>1)drawReferencePath(walk,'Original street approach from east gate to Silph; current access and crossing unverified');
     info.textContent=departurePortal?'From the original east gate, approach the marked Silph Co. entrance. '+(walk?.length>1?'Original street approach shown.':'Exact original street approach unavailable.')+' Confirm actual access in game.':'Exact original Silph entrance unavailable.';
    }else if(chainRoom.phase==='lobby'&&arrivalPortal){
     draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Silph lobby arrival; current position unverified','data-guide-silph-lobby-arrival':''});
     info.textContent='Original Silph Co. lobby arrival. Confirm actual entry before opening the next Guide area.';
    }
   }
   const route8TeaDepartureCue=activeGuide&&journey?.kantoRoute8TeaDeparture===true&&portalValid&&chainRoom;
   if(route8TeaDepartureCue){
    guidePresentation(true);
    if(chainRoom.phase==='gate'){
     const walk=departurePortal&&kantoTeaGateWestWalk(s,guideTargets.prior,departurePortal);
     if(walk?.length>1)drawReferencePath(walk,'Conditional original guard-to-city approach after marked Tea delivery; actual gate state unverified');
     info.textContent=departurePortal?'After delivering Tea, approach the marked western doorway to Saffron City. '+(walk?.length>1?'Original gate approach shown.':'Exact original approach unavailable.')+' Confirm actual access in game.':'Exact original western gate doorway unavailable.';
    }else if(chainRoom.phase==='city'&&arrivalPortal){
     draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Saffron east gate arrival; current position unverified','data-guide-saffron-tea-arrival':''});
     info.textContent='Original Saffron east gate arrival. Confirm that you entered the city in game before opening the next Guide area.';
    }
   }
   const route8TeaArrivalCue=activeGuide&&journey?.kantoRoute8TeaArrival===true&&portalValid&&chainRoom;
   if(route8TeaArrivalCue){
    guidePresentation(true);
    if(chainRoom.phase==='road'){
     const bz=journey.boundaryZ,walk=departurePortal&&kantoRoute8TeaRoadWalk(s,bz,departurePortal);
     if(Number.isInteger(bz)&&billBorderClear(s,71,bz))draw('circle',{cx:71-x+.5,cy:bz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible eastern boundary; actual arrival unverified','data-guide-route8-tea-east':''});
     if(walk?.length>1)drawReferencePath(walk,'Original Route 8 gate approach; actual arrival and access unverified');
     info.textContent=departurePortal?'Approach the marked Route 8 west gate. '+(walk?.length>1?'Original road approach shown.':'Exact original road approach unavailable.')+' Confirm actual arrival and access in game.':'Exact original gate doorway unavailable.';
    }else if(chainRoom.phase==='gate'&&arrivalPortal){
     const walk=kantoRoute8TeaGuardWalk(s,guideTargets.goal,arrivalPortal);
     if(walk?.length>1){drawReferencePath(walk,'Original approach to the Tea guard; scripted trigger and actual access unverified');draw('circle',{cx:6-x+.5,cy:3-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original guard approach; actual interaction unverified','data-guide-route8-tea-guard':''});}
     info.textContent='Approach the original gate guard and deliver Tea. '+(walk?.length>1?'Original guard approach shown.':'Exact original guard approach unavailable.')+' Mark done only after actual delivery.';
    }
   }
   const lavenderCoastReturnCue=activeGuide&&journey?.kantoLavenderCoastReturn===true&&portalValid&&chainRoom&&id===lavenderId;
   if(lavenderCoastReturnCue){
    guidePresentation(true);
    const bx=journey.boundaryX,next=kantoLavenderCoastReturnWalk(s,bx,journey.candidates);
    if(Number.isInteger(bx)&&billBorderClear(s,bx,19))draw('circle',{cx:bx-x+.5,cy:19-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible south boundary; actual arrival unverified','data-guide-lavender-return-south':''});
    if(next){drawReferencePath(next.points,'Original town return toward compatible Route 8 boundary; actual crossing unverified');draw('circle',{cx:.5-x,cy:next.z-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible west boundary; actual crossing unverified','data-guide-lavender-return-west':''});}
    info.textContent='Continue from the original Route 12 connection toward Route 8. '+(next?'Original town return shown.':'Exact original return approach unavailable.')+' Confirm actual arrival and access in game.';
   }
   const route12NorthReturnCue=activeGuide&&journey?.kantoRoute12NorthReturn===true&&portalValid&&chainRoom;
   if(route12NorthReturnCue){
    guidePresentation(true);
    if(chainRoom.phase==='south'){
     const bx=journey.boundaryX,walk=departurePortal&&kantoRoute12SouthReturnWalk(s,bx,departurePortal,guideTargets.snorlaxPrior);
     if(Number.isInteger(bx)&&billBorderClear(s,bx,119))draw('circle',{cx:bx-x+.5,cy:119-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible south boundary; actual arrival unverified','data-guide-route12-return-south':''});
     if(walk?.length>1)drawReferencePath(walk,'Conditional original gate approach after marked Snorlax clearance; actual state and crossing unverified');
     info.textContent=departurePortal?'Return north toward the marked Route 12 gate after resolving Snorlax. '+(walk?.length>1?'Original conditional approach shown.':'Exact original approach unavailable.')+' Actual arrival and obstruction state unverified.':'Exact original gate doorway unavailable.';
    }else if(chainRoom.phase==='gate')info.textContent=departurePortal?'Cross the original gate to its northern doorway. '+(chainRoom.walkSupported?'Original gate passage shown.':'Exact indoor walk unavailable.')+' Actual access unverified.':'Original northern gate doorway unavailable.';
    else if(chainRoom.phase==='north'&&arrivalPortal){
     const next=kantoRoute12NorthBoundaryWalk(s,arrivalPortal,journey.candidates);
     if(next){drawReferencePath(next.points,'Original gate exit approach to compatible Lavender boundary; actual crossing unverified');draw('circle',{cx:next.x-x+.5,cy:.5-z,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible north boundary; actual crossing unverified','data-guide-route12-return-north':''});}
     info.textContent='Continue north toward Lavender Town from the original gate exit. '+(next?'Original road approach shown.':'Exact original boundary approach unavailable.')+' Actual crossing unverified.';
    }
   }
   const route13NorthReturnCue=activeGuide&&journey?.kantoRoute13NorthReturn===true&&portalValid&&chainRoom&&id===route13Id;
   if(route13NorthReturnCue){
    guidePresentation(true);
    const bz=journey.boundaryZ,next=kantoRoute13NorthReturnWalk(s,bz,journey.candidates);
    if(Number.isInteger(bz)&&billBorderClear(s,0,bz))draw('circle',{cx:.5-x,cy:bz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible west boundary; actual arrival unverified','data-guide-route13-return-west':''});
    if(next){drawReferencePath(next.points,'Original coastal return to compatible Route 12 boundary; actual crossing unverified');draw('circle',{cx:next.x-x+.5,cy:.5-z,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible north boundary; actual crossing unverified','data-guide-route13-return-north':''});}
    info.textContent='Continue from the original Route 14 connection toward Route 12. '+(next?'Original coastal return shown.':'Exact original return approach unavailable.')+' Confirm actual arrival and access in game.';
   }
   const route14EastReturnCue=activeGuide&&journey?.kantoRoute14EastReturn===true&&portalValid&&chainRoom&&id===route14Id;
   if(route14EastReturnCue){
    guidePresentation(true);
    const bz=journey.boundaryZ,next=kantoRoute14EastReturnWalk(s,bz,journey.candidates);
    if(Number.isInteger(bz)&&billBorderClear(s,0,bz))draw('circle',{cx:.5-x,cy:bz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible west boundary; actual arrival unverified','data-guide-route14-return-west':''});
    if(next){drawReferencePath(next.points,'Original lower road return to compatible Route 13 boundary; actual crossing unverified');draw('circle',{cx:23-x+.5,cy:next.z-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible east boundary; actual crossing unverified','data-guide-route14-return-east':''});}
    info.textContent='Continue from the original Route 15 connection toward Route 13. '+(next?'Original lower road return shown.':'Exact original return approach unavailable.')+' Confirm actual arrival and access in game.';
   }
   const route14WestCue=activeGuide&&journey?.kantoRoute14West===true&&portalValid&&chainRoom&&id===route14Id;
   if(route14WestCue){
    guidePresentation(true);
    const bz=journey.boundaryZ,next=kantoRoute14WestWalk(s,bz,journey.candidates);
    if(Number.isInteger(bz)&&billBorderClear(s,23,bz))draw('circle',{cx:23-x+.5,cy:bz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible east boundary; actual arrival unverified','data-guide-route14-east':''});
    if(next){drawReferencePath(next.points,'Original lower road approach to compatible Route 15 boundary; actual walk and crossing unverified');draw('circle',{cx:.5-x,cy:next.z-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible western boundary; actual crossing unverified','data-guide-route14-west':''});}
    info.textContent='From the original Route 13 east-side connection, continue toward the lower west road to Route 15. '+(next?'Original lower road approach shown.':'Exact original approach unavailable.')+' Confirm actual arrival and access in game.';
   }
   const route13WestCue=activeGuide&&journey?.kantoRoute13West===true&&portalValid&&chainRoom&&id===route13Id;
   if(route13WestCue){
    guidePresentation(true);
    const bx=journey.boundaryX,next=kantoRoute13WestWalk(s,bx,journey.candidates);
    if(Number.isInteger(bx)&&billBorderClear(s,bx,0))draw('circle',{cx:bx-x+.5,cy:.5-z,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible north boundary; actual arrival unverified','data-guide-route13-north':''});
    if(next){drawReferencePath(next.points,'Original coastal approach to compatible Route 14 boundary; actual walk and crossing unverified');draw('circle',{cx:.5-x,cy:next.z-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible western boundary; actual crossing unverified','data-guide-route13-west':''});}
    info.textContent='From the original Route 12 connection, continue across Route 13 toward its west boundary to Route 14. '+(next?'Original coastal boundary approach shown.':'Exact original approach unavailable.')+' Confirm actual arrival and access in game.';
   }
   const route12SouthCue=activeGuide&&journey?.kantoRoute12SouthDeparture===true&&portalValid&&chainRoom&&id===fujiRoute12Id;
   if(route12SouthCue){
    guidePresentation(true);
    if(route12SouthProof)draw('circle',{cx:14-x+.5,cy:69-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original prior Snorlax approach; actual position unverified','data-guide-route12-cleared-origin':''});
    if(route12SouthPath){drawReferencePath(route12SouthPath.points,'Conditional original approach to Route 13 after resolving Snorlax; actual crossing unverified');draw('circle',{cx:route12SouthPath.x-x+.5,cy:119-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible southern boundary; actual crossing unverified','data-guide-route12-south-boundary':''});}
    info.textContent='After resolving the Route 12 Snorlax obstruction, continue south toward Route 13. '+(route12SouthPath?'Original conditional south boundary approach shown.':'Exact original boundary walk unavailable.')+' Confirm your actual crossing; the catch and hidden Leftovers are separate.';
   }
   const route12ApproachCue=activeGuide&&journey?.kantoRoute12Approach===true&&portalValid&&chainRoom;
   if(route12ApproachCue){
    guidePresentation(true);
    if(chainRoom.phase==='north'){
     const bx=journey.boundaryX,walk=departurePortal&&kantoRoute12NorthWalk(s,bx,departurePortal);
     if(Number.isInteger(bx)&&billBorderClear(s,bx,0))draw('circle',{cx:bx-x+.5,cy:.5-z,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible northern boundary; actual arrival unverified','data-guide-route12-north':''});
     if(walk?.length>1)drawReferencePath(walk,'Original northern boundary approach to Route 12 gate; actual walk unverified');
     info.textContent=departurePortal?'From the north, enter the marked Route 12 gate. '+(walk?.length>1?'Original gate approach shown.':'Exact boundary walk unavailable.')+' Actual arrival and access unverified.':'The exact original gate connection is unavailable; no path beyond it is inferred.';
    }else if(chainRoom.phase==='gate'){
     info.textContent=departurePortal?'Cross the original gate to the marked southern doorway. '+(chainRoom.walkSupported?'Original gate passage shown.':'Exact indoor walk unavailable.')+' Actual access unverified.':'Keep the reviewed original gate; southern doorway unavailable.';
    }else if(chainRoom.phase==='south'&&arrivalPortal){
     const walk=kantoRoute12SnorlaxWalk(s,guideTargets.goal,arrivalPortal);
     if(walk?.length>1)drawReferencePath(walk,'Original south gate approach to the north side of Snorlax; actual encounter and position unverified');
     info.textContent='Continue south to the Route 12 Snorlax. '+(walk?.length>1?'Original encounter approach shown.':'Exact original encounter approach unavailable.')+' Resolve this obstruction with the Poké Flute; do not claim a catch or clear the other Snorlax.';
    }
   }
   const fujiSouthCue=activeGuide&&journey?.kantoFujiSouthDeparture===true&&portalValid&&chainRoom;
   if(fujiSouthCue){
    guidePresentation(true);
    if(id===towerFujiHouse){
     const walk=departurePortal&&kantoFujiHouseDepartureWalk(s,guideTargets.prior,departurePortal);
     if(walk?.length>1)drawReferencePath(walk,'Conditional path from original Fuji interaction to house exit; actual current position unverified');
     info.textContent=departurePortal?'After receiving the Poké Flute, leave Mr. Fuji’s house through the marked doorway. '+(walk?.length>1?'Original conditional exit approach shown.':'Exact original walk unavailable.'):'Keep the reviewed house; exact street doorway unavailable.';
    }else if(id===lavenderId&&arrivalPortal){
     const next=kantoFujiSouthWalk(s,arrivalPortal,journey.candidates);
     draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original house street doorway; current arrival unverified','data-guide-fuji-south-entry':''});
     if(next){drawReferencePath(next.points,'Original house street approach to compatible Route 12 boundary; actual crossing unverified');draw('circle',{cx:next.x-x+.5,cy:19-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original compatible southern boundary; actual crossing unverified','data-guide-fuji-south-boundary':''});}
     info.textContent='From the original house street doorway, head south toward Route 12. '+(next?'Original south boundary approach shown.':'Exact compatible boundary walk unavailable.')+' Confirm the crossing in game.';
    }
   }
   const towerGuardContinuationCue=activeGuide&&journey?.kantoTowerGuardContinuation===true&&portalValid&&chainRoom&&id===towerRescueFloor;
   if(towerGuardContinuationCue){
    guidePresentation(true);
    const entry0=portalMarker(journey.originalEntry),proof=kantoTowerGuardContinuationProof(s,guideTargets,entry0,directory,journey.guardIndex);
    if(proof?.tiles)for(const [tx,tz] of proof.tiles)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original next Rocket guard sightline; actual activation unverified','data-guide-tower-guard-sight':''});
    if(proof?.walk?.length>1&&proof.start){
     const [tx,tz]=proof.start;draw('circle',{cx:tx-x+.5,cy:tz-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Prior original Guide encounter approach; actual battle position unverified','data-guide-tower-prior-guard':''});
     drawReferencePath(proof.walk,'Conditional walk from the preceding original Guide encounter approach; actual battle positions and traversal unverified');
    }
    info.textContent='Approach Rocket guard '+(journey.guardIndex+1)+'. '+(proof?.walk?'Original conditional encounter approach shown.':proof?'Original sightline marked; exact approach unavailable.':'Exact original encounter approach unavailable.')+' The preceding battle can end elsewhere; current position unverified.';
   }
   const towerGuardArrivalCue=activeGuide&&journey?.kantoTowerGuardArrival===true&&portalValid&&chainRoom;
   if(towerGuardArrivalCue){
    guidePresentation(true);
    if(id===towerGhostFloor){
     info.textContent=departurePortal?'After resolving the ghost, take the adjacent marked staircase to 7F. No separate walk is needed from either original ghost trigger; actual location and access unverified.':'Keep the reviewed 6F encounter floor. The next exact original staircase is unavailable; no later arrival is inferred.';
    }else if(id===towerRescueFloor&&arrivalPortal){
     const tiles=kantoTowerFirstGuardProof(s,guideTargets.goal,arrivalPortal,directory),walk=tiles&&kantoTowerFirstGuardWalk(s,arrivalPortal,tiles);
     if(tiles)for(const [tx,tz] of tiles)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original first Rocket guard sightline; actual activation unverified','data-guide-tower-guard-sight':''});
     if(walk?.length>1)drawReferencePath(walk,'Original 7F staircase approach to first Rocket guard sightline; actual activation and traversal unverified');
     info.textContent='Approach the first Rocket guard. '+(walk?.length>1?'Original encounter approach shown.':tiles?'Original sightline marked; exact approach unavailable.':'Exact original encounter approach unavailable.')+' The guard can move during the battle; current position unverified.';
    }
   }
   const towerGhostAscentCue=activeGuide&&journey?.kantoTowerGhostAscent===true&&portalValid&&chainRoom;
   if(towerGhostAscentCue){
    guidePresentation(true);
    if(id===tower2Id&&departurePortal){
     const walk=journey.initialWalk?kantoTowerGaryDepartureWalk(s,guideTargets.prior,departurePortal):null;
     if(walk?.length>1)drawReferencePath(walk,'Conditional original path from a rival trigger tile after battle; actual current position and traversal unverified');
     info.textContent='After defeating Gary, take the western stairs to 3F. '+(walk?.length>1?'Original conditional staircase approach shown.':'Exact approach unavailable.')+' Actual position and access unverified.';
    }else if(departurePortal&&arrivalPortal)info.textContent='Take the marked stairs up to '+directory.names[nextRoom]+'. '+(chainRoom.walkSupported?'Original staircase approach shown.':'Exact floor walk unavailable; stairs marked.')+' Actual access unverified.';
    else if(id==='1_93'&&arrivalPortal&&!journey.blockedNext){
     const tiles=kantoTowerGhostProof(s,guideTargets,arrivalPortal,directory),walk=tiles&&kantoTowerGhostWalk(s,arrivalPortal,tiles);
     if(tiles)for(const [tx,tz] of tiles)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Marowak ghost trigger; actual activation unverified','data-guide-tower-ghost-trigger':''});
     if(walk?.length>1)drawReferencePath(walk,'Original approach to Marowak ghost event, not the 7F staircase; actual activation and access unverified');
     info.textContent='Use the Silph Scope to resolve the ghost before going upstairs. '+(walk?.length>1?'Original encounter approach shown.':tiles?'Original encounter positions marked; exact approach unavailable.':'Exact original encounter positions unavailable.')+' No clearance of the 7F stairs is inferred.';
    }else{
     if(arrivalPortal)draw('circle',{cx:arrivalPortal.x-x+.5,cy:arrivalPortal.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Last original ascent reference; current arrival unverified','data-guide-tower-ascent-prefix':''});
     info.textContent='The next exact original staircase is unavailable. Keep this reviewed floor; no later arrival is inferred.';
    }
   }
   const towerGaryEntranceCue=activeGuide&&journey?.kantoTowerGaryArrival===true&&id===tower1Id&&portalValid&&chainRoom;
   if(towerGaryEntranceCue){
    guidePresentation(true);
    info.textContent=departurePortal?'From the original Tower street entrance, take the northeast stairs to 2F. '+(chainRoom.walkSupported?'Original staircase approach shown.':'Exact staircase approach unavailable.')+' Actual arrival and access unverified.':'Original Tower 1F entrance retained; exact next staircase unavailable. Use the written Guide.';
   }
   const hideoutScopeDepartureCue=activeGuide&&journey?.kantoHideoutScopeDeparture===true&&id==='1_45';
   if(hideoutScopeDepartureCue){
    const proof=kantoHideoutScopeDepartureProof(region,release,directory,guideTargets,s),doors=proof&&kantoHideoutB4LiftDoors(s,directory),walk=proof&&journey.initialWalk&&kantoHideoutScopeReturnWalk(s,proof,doors);
    guidePresentation(true);
    if(doors?.length===2&&journey.liftDoorKeys.join(',')==='w1,w2')for(const m of doors)draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original B4F elevator doorway; current access unverified','data-guide-hideout-scope-lift':''});
    if(walk?.length>1)drawReferencePath(walk,'Conditional original return from west of the Scope ball through the open recorded barrier; actual current position, access and traversal unverified');
    info.textContent=doors?.length===2?'After obtaining the Silph Scope, return south to the marked lift and select B1F. '+(walk?.length>1?'Original conditional return approach shown.':'Exact open-barrier approach unavailable.')+' Actual barrier and lift access are unverified.':'The original Scope room is retained. Exact lift doors are unavailable; use the written directions.';
   }
   const hideoutCarControl=activeGuide&&id==='1_46'?kantoHideoutLiftControl(s,directory,journey,entry):null;
   const hideoutSelectedLanding=activeGuide&&id==='1_45'?kantoHideoutLiftLanding(s,directory,journey,entry):null;
   if(hideoutCarControl){
    guidePresentation(true);
    draw('circle',{cx:.5-x,cy:2.5-z,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original elevator floor selector; current access unverified','data-guide-hideout-lift-control':''});
    const floor=journey.kantoHideoutScopeDeparture?'B1F':'B4F';
    info.textContent='Use the marked floor selector in-game, choose '+floor+', then exit. This is a dynamic lift; no ride or walking path is inferred. ';
    const floorPreview=el('button','Preview '+floor+' landing',info);floorPreview.type='button';floorPreview.onclick=()=>void open(floor==='B1F'?'1_42':'1_45',true,null,{from:'1_46',hideoutFloorSelection:floor});
   }
   const hideoutB1Landing=activeGuide&&id==='1_42'?kantoHideoutB1Landing(s,directory,journey,entry):null;
   const hideoutCornerReturn=activeGuide&&journey?.kantoHideoutScopeDeparture===true&&id===celadonCornerId&&entry?.from==='1_42'&&root.V5MapNpcCard?.guideWarpMarker?.(journey.b1Exit,[entry.marker]);
   const hideoutCityReturn=activeGuide&&journey?.kantoHideoutScopeDeparture===true&&id===celadonId&&entry?.from===celadonCornerId&&root.V5MapNpcCard?.guideWarpMarker?.(journey.streetExit,[entry.marker]);
   if(hideoutB1Landing){
    guidePresentation(true);
    draw('circle',{cx:hideoutB1Landing.x-x+.5,cy:hideoutB1Landing.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Manually selected original B1F landing; actual arrival unverified','data-guide-hideout-b1-landing':''});
    const door=portalMarker(journey.b1Exit),walk=door?kantoHideoutB1ExitWalk(s,hideoutB1Landing,door):null;
    if(door)draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Game Corner staircase; actual access unverified','data-guide-hideout-b1-exit':''});
    if(walk?.length>1)drawReferencePath(walk,'Conditional original B1F north-of-lift approach; actual arrival and traversal unverified');
    info.textContent=door?'B1F elevator landing preview. Head to the marked Game Corner stairs. '+(walk?.length>1?'Original approach shown.':'Exact approach unavailable.')+' Actual arrival and access unverified.':'B1F landing preview. Exact return stairs unavailable; use the written directions.';
   }else if(hideoutCornerReturn){
    guidePresentation(true);
    const a=portalMarker(journey.cornerEntry),b=portalMarker(journey.streetExit),walk=a&&b?guideReferenceWalk(s,1,a,b,{portalEndpoints:true}):null;
    if(a&&b)draw('circle',{cx:b.x-x+.5,cy:b.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Celadon street exit; current access unverified','data-guide-hideout-street-exit':''});
    if(walk?.length>1)drawReferencePath(walk,'Original Game Corner staircase to street doorway; actual traversal unverified');
    info.textContent=a&&b?'Leave Game Corner through the marked street door. '+(walk?.length>1?'Original exit approach shown.':'Exact approach unavailable.'): 'Game Corner return reference. Exact street door unavailable; use the written directions.';
   }else if(hideoutCityReturn){
    guidePresentation(true);
    const a=portalMarker(journey.cityEntry);
    if(a)draw('circle',{cx:a.x-x+.5,cy:a.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Celadon street arrival reference; actual arrival unverified','data-guide-hideout-city-arrival':''});
    info.textContent='Original Celadon street arrival reference. Confirm your arrival and open Celadon City in the Guide.';
   }
   const hideoutLiftReturnCue=activeGuide&&journey?.kantoHideoutLiftReturn===true&&portalValid&&chainRoom;
   if(hideoutSelectedLanding){
    guidePresentation(true);
    draw('circle',{cx:hideoutSelectedLanding.x-x+.5,cy:hideoutSelectedLanding.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Manually selected original B4F elevator landing; actual arrival unverified','data-guide-hideout-lift-landing':''});
    const guards=kantoHideoutGuardProof(s,guideTargets);
    if(guards&&entry.hideoutGuardsReviewed===true){
     const approach=kantoHideoutAfterGuardsWalk(s,guards);
     draw('circle',{cx:guards.boss.x-x+.5,cy:guards.boss.z-z+.5,r:'.42',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Giovanni reference; current position unverified','data-guide-hideout-boss':''});
     if(approach?.walk.length>1)drawReferencePath(approach.walk,'Conditional original approach from the '+(approach.guard.x===19?'east':'west')+' guard after both battles and barrier removal; actual clearance and movement unverified');
     info.textContent='After both guards are defeated and the barrier is open, approach Giovanni. '+(approach?'Original conditional route from the '+(approach.guard.x===19?'east':'west')+' guard is shown.':'Exact open-barrier route unavailable; original Giovanni marked.')+' Current access and position are unverified.';
    }else if(guards){
     const approach=kantoHideoutGuardApproach(s,guards,hideoutSelectedLanding);
     for(const m of guards.guards)draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original door guard; current identity and battle state unverified','data-guide-hideout-guard':''});
     if(approach?.walk.length>1)drawReferencePath(approach.walk,'Original southern approach from the lift to a door guard; actual position and guard state unverified');
     info.textContent='B4F elevator landing preview. Defeat both marked original door guards. '+(approach?'Original southern approach to one guard shown.':'Exact guard approach unavailable.')+' Confirm the barrier is open in-game. ';
     const after=el('button','Both guards defeated · preview Giovanni',info);after.type='button';after.onclick=()=>void open('1_45',false,null,{from:'1_46',hideoutFloorSelection:'B4F',hideoutGuardsReviewed:true});
    }else info.textContent='B4F elevator landing preview. After exiting the lift, defeat the two guards to the north and continue to Giovanni. Current arrival, guard state and access are unverified.';
   }else if(hideoutLiftReturnCue){
    guidePresentation(true);
    if(id==='1_45'){
     const proof=kantoHideoutLiftReturnProof(region,release,directory,guideTargets,s);
     const walk=proof&&journey.initialWalk&&departurePortal?kantoHideoutKeyReturnWalk(s,proof,departurePortal):null;
     if(walk?.length>1)drawReferencePath(walk,'Conditional reference from south of original B4F Lift Key ball; actual PokeMMO pickup floor and position unverified');
     info.textContent=departurePortal?'Return via the marked stairs to B3F. '+(walk?.length>1?'Original B4F approach shown only if you are at the original key-ball area.':'Original stairs marked; exact approach unavailable.')+' Published PokeMMO Lift Key floor references differ.':'The original Lift Key room is retained. The next staircase is unverified; use the written guide.';
    }else if(departurePortal&&arrivalPortal){
     info.textContent='Retrace the spinner puzzle to the marked B2F staircase. No exact spinner movement is inferred.';
    }else if(id==='1_43'&&arrivalPortal){
     const lift=kantoHideoutLiftDoors(s,directory);
     if(lift.length===2&&journey.liftDoorKeys.join(',')==='w3,w4'){
      for(const m of lift)draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original elevator doorway; current access unverified','data-guide-hideout-lift-door':''});
      info.textContent='Follow the written spinner instructions to the marked lift doors. Use the Lift Key and select B4F in-game. Exact spinner movement and the dynamic lift transfer are unverified.';
     }else info.textContent='The original B2F stairs are confirmed; exact lift doors are unavailable. Use the written spinner instructions. No elevator ride is inferred.';
    }else info.textContent='The next exact original staircase is unavailable. Keep this reviewed floor; no further walking path is inferred.';
   }
   const hideoutPrefixCue=activeGuide&&journey?.kantoHideoutPoster===true&&journey.blockedNext===true&&portalValid&&chainRoom&&id===journey.to&&!departurePortal;
   if(hideoutPrefixCue){
    guidePresentation(true);
    const m=arrivalPortal||hideoutPosterProof?.poster;
    if(m)draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Last reviewed reference; current arrival and access unverified','data-guide-hideout-prefix-end':''});
    info.textContent='The next exact original staircase is unavailable. Stay on this reviewed floor and use the written puzzle directions; no later walking path or arrival is inferred.';
   }
   if(activeGuide&&journey?.kantoHideoutPoster===true&&portalValid&&chainRoom){
    if(hideoutPosterProof&&departurePortal){
     const walk=journey.initialWalk?kantoHideoutPosterWalk(s,hideoutPosterProof,departurePortal):null;
     guidePresentation(true);
     if(walk?.length>1)drawReferencePath(walk,'Original reference from poster after the switch and guard departure; current position and access unverified');
     info.textContent='After revealing the stairs, go down to Rocket Hideout B1F. '+(walk?.length>1?'Original staircase approach shown.':'Original staircase marked; exact approach unavailable.')+' Actual switch and access unverified.';
    }else if(departurePortal&&arrivalPortal){
     guidePresentation(true);
     info.textContent=id==='1_44'?'Follow the documented spinner puzzle to the marked B4F staircase. Exact movement through the puzzle is unverified.':'Take the marked stairs down to '+directory.names[nextRoom]+'. '+(chainRoom.walkSupported?'Original staircase approach shown.':'Exact approach unavailable.')+' Actual access unverified.';
    }
   }
   if(cornerPosterProof){
    guidePresentation(true);
    if(cornerPosterWalk?.length>1)drawReferencePath(cornerPosterWalk,'Original reference approach after the guard leaves; current position, guard state and traversal unverified');
    info.textContent='After the guard leaves, interact with the poster. '+(cornerPosterWalk?.length>1?'Original one-tile approach shown.':'Original poster marked; exact walk unavailable.')+' Actual guard state and stairs access are unverified.';
   }
   if(activeGuide&&journey?.kantoCornerGrunt===true&&id===celadonCornerId&&portalValid&&arrivalPortal&&storyEntryMarker(goal,cornerGruntSpec)){
    const walk=journey.walkSupported?kantoCornerGruntWalk(s,arrivalPortal,goal):null;
    if(walk?.length>1)drawReferencePath(walk,'Original-map reference approach south of the Rocket guard; face north to interact, actual position and traversal unverified');
    info.textContent='Defeat the Rocket guard beside the poster. '+(walk?.length>1?'Original approach shown; face north to interact.':'Original guard marked; exact approach unavailable.')+' Current event state and traversal unverified.';
   }
   if(activeGuide&&journey?.shipBoardingReference===true&&id==='1_6'&&chainRoom?.destinationUnverified&&portalValid&&orderedSourceValid){
    const tiles=kantoShipRivalTriggerProof(s,guideTargets.goal,arrivalPortal,directory,orderedFinal),walk=tiles&&kantoShipRivalTriggerWalk(s,arrivalPortal,tiles);
    if(tiles){
     if(walk?.length>1)drawReferencePath(walk,'Original-map reference walk to the rival event row; actual position and event activation unverified');
     draw('rect',{x:30-x+.1,y:6-z+.1,width:2.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original rival event row; current event activation unverified','data-guide-ship-rival-trigger':''});
     info.textContent='Face Gary before obtaining Cut. '+(walk?.length>1?'Original rival-event approach shown; actual traversal and event activation unverified.':'Original rival-event area shown; exact approach unavailable.')+' His current position is not inferred.';
    }
   }
   if(activeGuide&&journey?.kantoSurgeDeparture===true&&kantoSurgeDepartureScope(region,release,directory,guideTargets)){
    if(id===vermilionGymId&&departing&&portalValid)info.textContent='After defeating Lt. Surge, leave by the marked Gym doorway. No path through the puzzle is inferred.';
    else if(id===vermilionId&&arriving&&portalValid&&threeTileArrivalEntry(journey,entry,vermilionGymId)){
     guidePresentation(true);const tree=kantoShipGymTree(s),walk=tree?kantoSurgeTreeWalk(s,arrivalPortal,tree):null;
     if(tree)draw('circle',{cx:tree.x-x+.5,cy:tree.z-z+.5,r:'.36',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Cut-tree obstacle; current state unverified','data-guide-surge-return-tree':''});
     if(walk?.length>1)drawReferencePath(walk,'Original-map reference from the Gym doorway to the Cut-tree approach; current traversal and gate state unverified');
     const north=journey.north?.filter(tx=>Number.isInteger(tx)&&tx>=12&&tx<36&&billBorderGrid(s,48,40)&&billBorderClear(s,tx,0));
     if(north?.length){const tx=north[Math.floor(north.length/2)];draw('circle',{cx:tx-x+.5,cy:.5-z,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 6 north boundary reference; exact crossing unverified','data-guide-surge-return-north':''});}
     info.textContent='Use Cut again if the tree is present, then head north toward Route 6 and the Underground Path. '+(walk?.length>1?'Original tree approach shown. ':'')+(north?.length?'Compatible original north boundary marked. ':'')+'No path through the field gate or actual crossing is inferred.';
    }
   }
   if(activeGuide&&journey?.shipGymApproach===true){
    if(id===vermilionId&&portalValid&&departurePortal){
     const dock=root.V5MapNpcCard?.guideWarpMarker?.(journey.dock,nativeMarkers),tree=kantoShipGymTree(s),walk=dock&&warpHitBox(dock,s,directory.names,1)&&tree?kantoShipGymTreeWalk(s,dock,tree):null;
     if(dock&&warpHitBox(dock,s,directory.names,1))draw('circle',{cx:dock.x-x+.5,cy:dock.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original S.S. Anne return doorway; current arrival unverified','data-guide-ship-gym-arrival':''});
     if(tree)draw('circle',{cx:tree.x-x+.5,cy:tree.z-z+.5,r:'.36',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Cut-tree obstacle; current state unverified','data-guide-ship-gym-tree':''});
     if(walk?.length>1)drawReferencePath(walk,'Original-map reference walk from the ship dock to the Cut-tree approach; actual arrival, traversal and tree state unverified');
     info.textContent='Use Cut on the tree blocking the Gym if present, then enter the marked Gym door. '+(walk?.length>1?'Original tree approach shown; actual arrival and access unverified.':'Exact walking approach unavailable.')+' No route through the field gate is inferred.';
    }else if(id===vermilionGymId&&portalValid&&arrivalPortal){
     info.textContent='Solve the Gym’s two-switch trash-can puzzle before facing Lt. Surge. Original actor marker shown; no path through the puzzle is inferred.';
    }
   }
   if(activeGuide&&journey?.cityGymApproach===true){
    const spec=sinnohGymApproachScope(region,release,directory,guideTargets);
    if(spec&&id===spec.source&&journey.manualLift===true&&sinnohGymSourceProof(spec,s,guideTargets.prior,root.V5MapNpcCard.guideObjectiveMarker)){
     guidePresentation(true);view.dataset.guidePreviousRoom='';gymReferenceButton.hidden=false;
     const lift=sinnohGymLiftProof(s);
     if(lift)draw('circle',{cx:lift.x-x*unit+.5,cy:lift.z-z*unit+.5,r:'.42',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Vista Lighthouse elevator entrance; dynamic destination and walk unverified','data-guide-manual-elevator':''});
     info.textContent='After speaking to Volkner, take the elevator downstairs and go to the Gym. The elevator destination is dynamic; no walking line or automatic arrival is inferred. Open the gym reference when reached.';
    }else if(spec&&!spec.manualLift&&id===journey.foyer&&portalValid&&arrivalPortal){
     guidePresentation(true);view.dataset.guideRoomReference='';gymReferenceButton.hidden=false;
     draw('circle',{cx:arrivalPortal.x-x*unit+.5,cy:arrivalPortal.z-z*unit+.5,r:'.35',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Hearthome Gym entrance; current player position unverified','data-guide-navigation-arrival':''});
     info.textContent='Hearthome Gym entrance. Solve the gym puzzle before facing Fantina. Multiple puzzle doors lead to her room; no route through the puzzle is inferred. Open the gym reference when reached.';
    }else if(spec&&!spec.manualLift&&id===spec.source&&departing&&portalValid&&sinnohGymSourceProof(spec,s,guideTargets.prior,root.V5MapNpcCard.guideObjectiveMarker)){
     guidePresentation(true);info.textContent='After speaking to Fantina, leave the Contest Hall by the marked original doorway. Exact interaction position is unverified; no walking line is drawn from her.';
    }
   }
   if(leavingLab&&id===kantoLabId){
    guidePresentation(true);
    info.textContent=departing&&goal&&portalValid?'Leave Professor Oak’s laboratory by the marked doorway, then go north toward Route 1.'+(journey.sourceLeg?' Original reference approach only; actual position and traversal unverified.':' The previous scene does not establish your exact walking start.'): 'Last completed laboratory scene retained. The door connection is unavailable; leave through the actual lab exit before continuing north.';
   }
   if(labDepartureOutdoor){
    guidePresentation(true);
    const approach=kantoLabNorthApproach(s,arrivalPortal,directory);
    if(approach?.walk)drawReferencePath(approach.walk,'Original-map reference walk from the laboratory doorway to the north-grass approach; current position, traversal and crossing unverified');
    if(approach)draw('rect',{x:approach.tiles[0][0]-x+.1,y:approach.tiles[0][1]-z+.1,width:1.8,height:.8,rx:'.12',fill:'#ffdc7525',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original north-grass approach to Route 1; exact boundary crossing unverified','data-guide-north-approach':''});
    info.textContent='Continue north out of Pallet Town to Route 1.'+(approach?.walk?' Original grass approach marked; exact boundary crossing and actual traversal unverified.':approach?' North-grass reference marked; exact walking path and border crossing unavailable.':' Exact north approach and boundary crossing unavailable.');
   }
   if(billDepartureRequested&&id===billCottage&&guideRoomSection(directory,guideTargets.goal)===id){
    guidePresentation(true);
    info.textContent=departing&&goal&&portalValid?'With the S.S. Ticket, leave Bill’s cottage by the marked original doorway. The last interaction does not establish your exact walking start.':'Last completed Bill scene retained. The door connection is unavailable; leave the cottage before returning west.';
   }
   if(billDepartureOutdoor){
    guidePresentation(true);
    const approach=kantoBillWestApproach(s,arrivalPortal,journey.west);
    if(approach){
     drawReferencePath(approach.walk,'Original-map reference walk from the cottage doorway to the west boundary; current traversal and crossing unverified');
     draw('circle',{cx:.5-x,cy:approach.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 24 west boundary approach; current crossing unverified','data-guide-bill-west-approach':''});
    }
    info.textContent='Return west along Route 25 to Route 24.'+(approach?' Original border approach marked; actual crossing and traversal unverified.':' Exact walking path and crossing unavailable.');
   }
   if(activeGuide&&guideTargets?.kantoBillReturn===true&&id===billRoute24&&kantoBillReturnScope(region,release,directory,guideTargets)){
    guidePresentation(true);
    const b=guideTargets.billReturnPlan;
    const arrival=b?.release===release&&b.section===id&&Number.isInteger(b.z)&&b.z>=0&&b.z<20&&billBorderGrid(s,24,40)&&billBorderClear(s,23,b.z)?b:null;
    if(arrival)draw('circle',{cx:23.5-x,cy:arrival.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 25 return reference, actual arrival unverified','data-guide-bill-return-arrival':''});
    const next=arrival?kantoBillSouthApproach(s,arrival.z,arrival.south):null;
    if(next){
     drawReferencePath(next.walk,'Original-map reference walk across Route 24 toward Cerulean; actual traversal and boundary crossing unverified');
     draw('circle',{cx:next.x-x+.5,cy:39.5-z,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Cerulean south boundary approach; actual crossing unverified','data-guide-bill-return-south':''});
    }
    info.textContent='Return south from Route 24 into Cerulean City.'+(next?' Original arrival and south boundary approach shown; actual position, traversal and crossing unverified.':arrival?' Original return-side reference shown; exact south walking path unavailable.':' Exact arrival and walking path unavailable.');
   }
   if(activeGuide&&guideTargets?.kantoBillCerulean===true&&id===billCerulean&&kantoBillCeruleanScope(region,release,directory,guideTargets)){
    guidePresentation(true);
    const c=guideTargets.ceruleanPlan;
    const arrival=c?.release===release&&c.section===id&&Number.isInteger(c.x)&&c.x>=12&&c.x<36&&billBorderGrid(s,48,40)&&billBorderClear(s,c.x,0)?c:null;
    if(arrival)draw('circle',{cx:arrival.x-x+.5,cy:.5-z,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 24 north entrance reference; actual position unverified','data-guide-bill-cerulean-arrival':''});
    const approach=arrival&&journey?.kantoBillCerulean===true&&departing&&portalValid?kantoBillCeruleanGymApproach(s,arrival.x,departurePortal):null;
    if(approach?.length>1)drawReferencePath(approach,'Original-map reference walk from the north boundary toward Cerulean Gym; actual arrival, traversal and access unverified');
    info.textContent='Return into Cerulean City.'+(arrival?' Original north-boundary reference shown; actual arrival unverified.':' Exact original return-side reference unavailable.')+(guideTargets.goal.id===billRocket?' Look for the Rocket encounter; its exact current position and access are not inferred.':approach?.length>1?' Follow the reference toward the original Gym doorway.': ' Exact Gym approach unavailable; use the interactive map.');
   }
   const route7EastArrivalCue=activeGuide&&id===route7Id&&guideTargets?.route7EastPlan?.release===release&&kantoRoute7EastArrivalScope(region,release,directory,guideTargets);
   if(route7EastArrivalCue){
    const plan=guideTargets.route7EastPlan,z0=plan.z,door=portalMarker(plan.door),valid=Number.isInteger(z0)&&z0>=0&&z0<20&&billBorderGrid(s,24,20)&&billBorderClear(s,0,z0),walk=valid&&door?kantoRoute7EastArrivalWalk(s,z0,door):null;
    if(valid){
     guidePresentation(true);
     draw('circle',{cx:.5-x,cy:z0-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 7 west arrival reference; actual arrival unverified','data-guide-route7-east-arrival':''});
     if(door)draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original west Underground Path entrance; current access unverified','data-guide-route7-east-door':''});
     if(walk?.length>1)drawReferencePath(walk,'Original compatible west boundary to Underground Path doorway; actual arrival and traversal unverified');
     info.textContent='From Celadon, approach the southern Underground Path entrance. '+(walk?.length>1?'Original doorway approach shown.':door?'Entrance marked; exact walk unavailable.':'Exact underground entrance unavailable.')+' Actual arrival and access are unverified.';
    }
   }
   const celadonEastReturnCue=activeGuide&&id===celadonId&&guideTargets?.celadonEastPlan?.release===release&&kantoCeladonEastReturnScope(region,release,directory,guideTargets);
   if(celadonEastReturnCue){
    const door=portalMarker(guideTargets.celadonEastPlan.entry),next=door&&kantoCeladonEastReturnWalk(s,door,guideTargets.celadonEastPlan.east);
    if(door){
     guidePresentation(true);
     draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Game Corner street arrival reference; actual arrival unverified','data-guide-celadon-east-entry':''});
     if(next){drawReferencePath(next.walk,'Original Game Corner street to compatible east boundary approach; actual position, access and traversal unverified');draw('circle',{cx:59.5-x,cy:next.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 7 east boundary approach; actual access unverified','data-guide-celadon-east-boundary':''});}
     info.textContent='From the original Game Corner street entrance, head east toward Route 7. '+(next?'Original east boundary approach shown.':'Exact compatible east boundary approach unavailable.')+' Actual arrival and travel are unverified.';
    }
   }
   const celadonCornerCue=activeGuide&&id===celadonId&&kantoCeladonCornerScope(region,release,directory,guideTargets);
   if(celadonCornerCue){
    guidePresentation(true);const p=guideTargets.celadonCornerPlan,arrival=p?.release===release&&Number.isInteger(p.z)&&p.z>=10&&p.z<30&&billBorderGrid(s,60,40)&&billBorderClear(s,59,p.z)?p:null,door=arrival&&p.door&&root.V5MapNpcCard?.guideWarpMarker?.(p.door,nativeMarkers),valid=door&&warpHitBox(door,s,directory.names,1)&&unconditionalGuideDoor(door),walk=valid?kantoCeladonCornerWalk(s,p.z,door):null;
    if(arrival)draw('circle',{cx:59.5-x,cy:arrival.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 7 east arrival reference; actual crossing unverified','data-guide-celadon-corner-arrival':''});
    if(valid)draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original street-level Game Corner door; current access unverified','data-guide-celadon-corner-door':''});
    if(walk?.length>1)drawReferencePath(walk,'Original-map reference walk from Route 7 city boundary to the street-level Game Corner; actual arrival and traversal unverified');
    info.textContent='Enter the street-level Game Corner before the Rocket poster switch.'+(walk?.length>1?' Original door approach shown; actual arrival and traversal unverified.':valid?' Original door marked; exact walking path unavailable.':arrival?' Original eastern arrival marked; exact Game Corner approach unavailable.':' Exact original return reference unavailable.');
   }
   const route7WestCue=activeGuide&&id===route7Id&&kantoRoute7DepartureScope(region,release,directory,guideTargets);
   if(route7WestCue){
    guidePresentation(true);const p=guideTargets.route7WestPlan,entry=p?.release===release?root.V5MapNpcCard?.guideWarpMarker?.(p.entry,nativeMarkers):null,valid=entry&&warpHitBox(entry,s,directory.names,1)&&unconditionalGuideDoor(entry);
    if(valid)draw('circle',{cx:entry.x-x+.5,cy:entry.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original west Underground Path exit; actual arrival unverified','data-guide-route7-west-arrival':''});
    const next=valid?kantoRoute7WestWalk(s,entry,p.west):null;
    if(next){drawReferencePath(next.walk,'Original-map reference walk from the west tunnel exit to Celadon City; actual traversal and border crossing unverified');draw('circle',{cx:.5-x,cy:next.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Celadon west boundary approach; actual crossing unverified','data-guide-route7-west-departure':''});}
    info.textContent='Head west through Route 7 to Celadon City.'+(next?' Original tunnel exit and compatible west boundary approach shown; actual arrival and crossing unverified.':valid?' Original tunnel exit marked; exact west walking path unavailable.':' Exact original exit reference unavailable.');
   }
   const route8EastReturnCue=activeGuide&&id===route8Id&&guideTargets?.route8EastPlan?.release===release&&kantoRoute8EastReturnScope(region,release,directory,guideTargets);
   if(route8EastReturnCue){
    const door=portalMarker(guideTargets.route8EastPlan.entry),next=door&&kantoRoute8EastReturnWalk(s,door,guideTargets.route8EastPlan.east);
    if(door){
     guidePresentation(true);
     draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original east underground exit reference; actual arrival unverified','data-guide-route8-east-return-entry':''});
     if(next){drawReferencePath(next.walk,'Original underground exit to compatible Lavender border approach; actual arrival and traversal unverified');draw('circle',{cx:71.5-x,cy:next.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Lavender east boundary approach; actual access unverified','data-guide-route8-east-return-boundary':''});}
     info.textContent='From the original east Underground Path doorway, head east toward Lavender Town. '+(next?'Original east boundary approach shown.':'Exact compatible east boundary approach unavailable.')+' Actual arrival and crossing are unverified.';
    }
   }
   const route8WestCue=activeGuide&&id===route8Id&&kantoRoute8WestScope(region,release,directory,guideTargets);
   if(route8WestCue){
    guidePresentation(true);const p=guideTargets.route8WestPlan,door=p?.release===release?root.V5MapNpcCard?.guideWarpMarker?.(p.door,nativeMarkers):null,valid=door&&warpHitBox(door,s,directory.names,1)&&unconditionalGuideDoor(door)&&Number.isInteger(p.z)&&p.z>=0&&p.z<20&&billBorderGrid(s,72,20)&&billBorderClear(s,71,p.z),walk=valid?kantoRoute8WestWalk(s,p.z,door):null;
    if(valid){draw('circle',{cx:71.5-x,cy:p.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Lavender east arrival reference; actual crossing unverified','data-guide-route8-east-arrival':''});draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original east Underground Path entrance; current access unverified','data-guide-route8-west-door':''});}
    if(walk?.length>1)drawReferencePath(walk,'Original-map reference walk from east Route 8 to the Underground Path entrance; actual arrival and traversal unverified');
    info.textContent='Head west along Route 8 to the northwest Underground Path stair building, not the Saffron entrance.'+(walk?.length>1?' Original underground entrance approach shown; current arrival and traversal unverified.':valid?' Original underground entrance marked; exact walking approach unavailable.':' Exact original entrance and arrival reference unavailable.');
   }
   const lavenderTowerCue=activeGuide&&id===lavenderId&&guideTargets?.lavenderTowerPlan?.release===release&&kantoLavenderTowerScope(region,release,directory,guideTargets);
   if(lavenderTowerCue){
    const p=guideTargets.lavenderTowerPlan,door=portalMarker(p.door),valid=Number.isInteger(p.z)&&p.z>=0&&p.z<20&&billBorderGrid(s,24,20)&&billBorderClear(s,0,p.z),walk=valid&&door?kantoLavenderTowerWalk(s,p.z,door):null;
    if(valid){
     guidePresentation(true);
     draw('circle',{cx:.5-x,cy:p.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Lavender west boundary reference; actual arrival unverified','data-guide-lavender-tower-arrival':''});
     if(door)draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Pokémon Tower entrance; current access unverified','data-guide-lavender-tower-door':''});
     if(walk?.length>1)drawReferencePath(walk,'Original Lavender west boundary to Tower entrance; actual arrival and traversal unverified');
     info.textContent='From Route 8, approach the original Pokémon Tower entrance. '+(walk?.length>1?'Original doorway approach shown.':door?'Entrance marked; exact walk unavailable.':'Exact Tower entrance unavailable.')+' Actual arrival and access are unverified.';
    }
   }
   const lavenderWestCue=activeGuide&&id===lavenderId&&kantoLavenderWestScope(region,release,directory,guideTargets);
   if(lavenderWestCue){
    guidePresentation(true);const p=guideTargets.lavenderWestPlan,arrival=p?.release===release&&Number.isInteger(p.x)&&p.x>=0&&p.x<24&&billBorderGrid(s,24,20)&&billBorderClear(s,p.x,0)?p:null;
    if(arrival)draw('circle',{cx:arrival.x-x+.5,cy:.5-z,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 10 north arrival reference; actual crossing unverified','data-guide-lavender-north-arrival':''});
    const next=arrival?kantoLavenderWestWalk(s,arrival.x,arrival.west):null;
    if(next){drawReferencePath(next.walk,'Original-map reference walk from Route 10 north boundary toward Route 8; actual arrival, traversal and crossing unverified');draw('circle',{cx:.5-x,cy:next.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 8 west boundary approach; actual crossing unverified','data-guide-lavender-west-departure':''});}
    info.textContent='Head west through Lavender Town toward Route 8 and the Underground Path to Celadon.'+(next?' Original north-to-west approach shown; actual arrival and crossing unverified.':arrival?' Original northern arrival marked; exact west walk unavailable.':' Exact original arrival and west approach unavailable.');
   }
   const route10SouthCue=activeGuide&&id===route10Id&&kantoRoute10SouthScope(region,release,directory,guideTargets);
   if(route10SouthCue){
    guidePresentation(true);const p=guideTargets.route10SouthPlan,entry=p?.release===release?root.V5MapNpcCard?.guideWarpMarker?.(p.entry,nativeMarkers):null,valid=entry&&warpHitBox(entry,s,directory.names,1)&&unconditionalGuideDoor(entry);
    if(valid)draw('circle',{cx:entry.x-x+.5,cy:entry.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original southern Rock Tunnel mouth; current arrival unverified','data-guide-route10-south-arrival':''});
    const next=valid?kantoRoute10SouthWalk(s,entry,p.south):null;
    if(next){drawReferencePath(next.walk,'Original-map reference walk from southern cave mouth to Lavender Town; actual arrival, traversal and crossing unverified');draw('circle',{cx:next.x-x+.5,cy:79.5-z,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Lavender south-boundary approach; actual crossing unverified','data-guide-route10-south-departure':''});}
    info.textContent='Leave the southern Rock Tunnel mouth and head south toward Lavender Town.'+(next?' Original southern exit and compatible south-boundary approach shown; actual crossing unverified.':valid?' Original southern exit marked; exact road approach unavailable.':' Exact original cave exit reference unavailable.');
   }
   const route10NorthCue=activeGuide&&id===route10Id&&kantoRoute10NorthScope(region,release,directory,guideTargets);
   if(route10NorthCue){
    guidePresentation(true);const p=guideTargets.route10NorthPlan,door=p?.release===release?root.V5MapNpcCard?.guideWarpMarker?.(p.door,nativeMarkers):null,valid=door&&warpHitBox(door,s,directory.names,1)&&unconditionalGuideDoor(door)&&Number.isInteger(p.z)&&p.z>=0&&p.z<20&&billBorderGrid(s,24,80)&&billBorderClear(s,0,p.z);
    const walk=valid?kantoRoute10NorthWalk(s,p.z,door):null;
    if(valid){draw('circle',{cx:.5-x,cy:p.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 9 west arrival; actual crossing unverified','data-guide-route10-west-arrival':''});draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original NORTH Rock Tunnel mouth; exact current access unverified','data-guide-route10-north-mouth':''});}
    if(walk?.length>1)drawReferencePath(walk,'Original-map reference walk from west Route 10 to the northern Rock Tunnel mouth; actual arrival and traversal unverified');
    info.textContent='Enter the northern Rock Tunnel mouth near the Pokémon Center, not the southern exit.'+(walk?.length>1?' Original north-mouth approach shown; actual arrival and traversal unverified.':valid?' Original north mouth marked; exact path unavailable.':' Exact original entrance and arrival reference unavailable.');
   }
   const route9CutCue=activeGuide&&id===route9Id&&kantoRoute9CutScope(region,release,directory,guideTargets);
   if(route9CutCue){
    guidePresentation(true);const p=guideTargets.route9CutPlan,arrival=p?.release===release&&Number.isInteger(p.z)&&p.z>=0&&p.z<20&&billBorderGrid(s,72,20)&&billBorderClear(s,0,p.z)?p:null,tree=arrival?kantoRoute9Tree(s):null,walk=tree?kantoRoute9TreeWalk(s,arrival.z,tree):null;
    if(arrival)draw('circle',{cx:.5-x,cy:arrival.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Cerulean west arrival reference; actual crossing unverified','data-guide-route9-cut-arrival':''});
    if(tree)draw('circle',{cx:tree.x-x+.5,cy:tree.z-z+.5,r:'.36',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 9 Cut tree; current state unverified','data-guide-route9-cut-tree':''});
    if(walk?.length>1)drawReferencePath(walk,'Original-map reference walk from the west border to the Cut tree; actual arrival and clearance unverified');
    const east=arrival?.east?.filter(t=>Number.isInteger(t)&&t>=0&&t<20&&billBorderClear(s,71,t));
    if(east?.length){const tz=east[Math.floor(east.length/2)];draw('circle',{cx:71.5-x,cy:tz-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 10 east boundary reference; exact crossing unverified','data-guide-route9-east-boundary':''});}
    info.textContent='Use Cut on the small tree along the west approach if it is present, then head east to Route 10. '+(walk?.length>1?'Original tree approach shown. ':tree?'Original tree marked; exact approach unavailable. ':'Exact tree approach unavailable. ')+(east?.length?'Compatible original east boundary marked separately. ':'')+'No walk past the field gate or crossing is inferred.';
   }
   const ceruleanEastCue=activeGuide&&id===billCerulean&&kantoCeruleanEastScope(region,release,directory,guideTargets);
   if(ceruleanEastCue){
    guidePresentation(true);const p=guideTargets.ceruleanEastPlan,arrival=p?.release===release&&Number.isInteger(p.x)&&p.x>=0&&p.x<48&&billBorderGrid(s,48,40)&&billBorderClear(s,p.x,39)?p:null;
    if(arrival)draw('circle',{cx:arrival.x-x+.5,cy:39.5-z,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 5 south arrival reference; actual crossing unverified','data-guide-cerulean-east-arrival':''});
    const next=arrival?kantoCeruleanEastWalk(s,arrival.x,arrival.east):null;
    if(next){drawReferencePath(next.walk,'Original-map reference walk from Route 5 south boundary toward Route 9; current arrival, traversal and border crossing unverified');draw('circle',{cx:47.5-x,cy:next.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 9 east-boundary approach; actual gate access unverified','data-guide-cerulean-east-departure':''});}
    info.textContent='Head east toward Route 9 and use Cut on the tree along its western approach.'+(next?' Original south-to-east approach shown; actual arrival and crossing unverified.':arrival?' Original south arrival marked; exact eastern walk unavailable.':' Exact original arrival and east approach unavailable.')+' No path through the field gate is inferred.';
   }
   const route5NorthCue=activeGuide&&id===route5Id&&kantoRoute5NorthScope(region,release,directory,guideTargets);
   if(route5NorthCue){
    guidePresentation(true);const p=guideTargets.route5NorthPlan,entry=p?.release===release?root.V5MapNpcCard?.guideWarpMarker?.(p.entry,nativeMarkers):null,valid=entry&&warpHitBox(entry,s,directory.names,1)&&unconditionalGuideDoor(entry);
    if(valid)draw('circle',{cx:entry.x-x+.5,cy:entry.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original north underground exit; actual arrival unverified','data-guide-route5-north-arrival':''});
    const next=valid?kantoRoute5NorthWalk(s,entry,p.north):null;
    if(next){drawReferencePath(next.walk,'Original-map reference walk from the north tunnel exit to Cerulean City; actual traversal and border crossing unverified');draw('circle',{cx:next.x-x+.5,cy:.5-z,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Cerulean northward boundary approach; actual crossing unverified','data-guide-route5-north-departure':''});}
    info.textContent='Head north through Route 5 to Cerulean City.'+(next?' Original tunnel exit and compatible north boundary approach shown; actual arrival and crossing unverified.':valid?' Original tunnel exit marked; exact north walking path unavailable.':' Exact original exit reference unavailable.');
   }
   const route6NorthCue=activeGuide&&id===route6Id&&kantoRoute6NorthScope(region,release,directory,guideTargets);
   if(route6NorthCue){
    guidePresentation(true);const p=guideTargets.route6NorthPlan,door=p?.release===release?root.V5MapNpcCard?.guideWarpMarker?.(p.door,nativeMarkers):null;
    const valid=door&&warpHitBox(door,s,directory.names,1)&&unconditionalGuideDoor(door)&&Number.isInteger(p.x)&&p.x>=0&&p.x<24&&billBorderGrid(s,24,40)&&billBorderClear(s,p.x,39);
    const walk=valid?kantoRoute6NorthWalk(s,p.x,door):null;
    if(valid){draw('circle',{cx:p.x-x+.5,cy:39.5-z,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Vermilion south boundary reference; actual arrival unverified','data-guide-route6-north-arrival':''});draw('circle',{cx:door.x-x+.5,cy:door.z-z+.5,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original south tunnel entrance; actual access unverified','data-guide-route6-north-door':''});}
    if(walk?.length>1)drawReferencePath(walk,'Original-map reference walk from the south Route 6 boundary to the underground entrance; actual arrival and traversal unverified');
    info.textContent='Head north toward the Route 6 underground entrance.'+(walk?.length>1?' Original approach shown; actual arrival and traversal unverified.':valid?' Original entrance and south boundary marked; exact walk unavailable.':' Exact original arrival and approach unavailable.');
   }
   const route6Cue=activeGuide&&id===route6Id&&kantoRoute6Scope(region,release,directory,guideTargets);
   if(route6Cue){
    guidePresentation(true);const plan=guideTargets.route6Plan,entry=plan?.release===release?root.V5MapNpcCard?.guideWarpMarker?.(plan.entry,nativeMarkers):null;
    const arrival=entry&&warpHitBox(entry,s,directory.names,unit)&&unconditionalGuideDoor(entry)?entry:null;
    if(arrival)draw('circle',{cx:arrival.x-x+.5,cy:arrival.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original south tunnel exit reference; actual arrival unverified','data-guide-route6-arrival':''});
    const next=arrival?kantoRoute6SouthWalk(s,arrival,plan.south):null;
    if(next){drawReferencePath(next.walk,'Original-map reference walk toward Vermilion City; actual traversal and border crossing unverified');draw('circle',{cx:next.x-x+.5,cy:39.5-z,r:'.34',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Vermilion south-edge approach; actual crossing unverified','data-guide-route6-south':''});}
    info.textContent='Head south through Route 6 to Vermilion City.'+(next?' Original tunnel exit and south boundary approach shown; actual arrival and crossing unverified.':arrival?' Original tunnel exit shown; exact south walking path unavailable.':' Exact original exit reference unavailable.');
   }
   const vermilionCue=activeGuide&&id===vermilionId&&kantoVermilionScope(region,release,directory,guideTargets);
   if(vermilionCue){
    guidePresentation(true);const plan=guideTargets.vermilionPlan;
    const arrival=plan?.release===release&&Number.isInteger(plan.x)&&plan.x>=12&&plan.x<36&&billBorderGrid(s,48,40)&&billBorderClear(s,plan.x,0)?plan:null;
    if(arrival)draw('circle',{cx:arrival.x-x+.5,cy:.5-z,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Route 6 north arrival reference; actual position unverified','data-guide-vermilion-arrival':''});
    const door=arrival&&plan.door&&root.V5MapNpcCard?.guideWarpMarker?.(plan.door,nativeMarkers),tiles=door&&kantoVermilionTicketProof(s,door,directory);
    const walk=tiles&&kantoVermilionTicketWalk(s,arrival.x,tiles);
    if(walk?.length>1)drawReferencePath(walk,'Original-map reference walk to the ticket-check area; actual traversal and boarding unverified');
    if(tiles)draw('rect',{x:22-x+.1,y:33-z+.1,width:1.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original ship ticket check; current access unverified','data-guide-vermilion-ticket':''});
    info.textContent='Go to the southern docks and show your S.S. Ticket. '+(walk?.length>1?'Original ticket-check approach shown; actual arrival and traversal unverified.':tiles?'Original ticket-check area shown; exact walking path unavailable.':'Exact ticket-check walking reference unavailable.')+' Board only when available; this is not the inter-region ferry.';
   }
   let route5Cue=false;
   if(activeGuide&&(guideTargets?.kantoCeruleanSouth===true||guideTargets?.kantoRoute5Approach===true)&&[billCerulean,route5Id].includes(id)&&kantoRoute5Scope(region,release,directory,guideTargets)){
    const plan=guideTargets.route5Plan,onCity=id===billCerulean,allowed=onCity?guideTargets.kantoCeruleanSouth===true:guideTargets.kantoRoute5Approach===true;
    if(allowed){
     route5Cue=true;guidePresentation(true);
     const row=onCity?39:0,point=plan?.release===release&&Number.isInteger(plan.x)&&plan.x>=0&&plan.x<48&&billBorderGrid(s,48,40)&&billBorderClear(s,plan.x,row)?plan:null;
     if(point)draw('circle',{cx:point.x-x+.5,cy:row-z+.5,r:'.34',fill:'none',stroke:onCity?'#ffdc75':'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':onCity?'Original Route 5 south-edge approach reference; current crossing unverified':'Original Cerulean north-edge arrival reference; actual position unverified','data-guide-route5-boundary':''});
     const verifiedEntry=onCity&&journey?.kantoCeruleanSouth===true&&arriving&&portalValid&&threeTileArrivalEntry(journey,entry,billGym);
     const door=!onCity&&point&&goal&&root.V5MapNpcCard?.guideWarpMarker?.(point.door,[goal])===goal?goal:null;
     const walk=point?(onCity?verifiedEntry?kantoCeruleanSouthWalk(s,point.x,arrivalPortal):null:door?kantoRoute5Walk(s,point.x,door):null):null;
     if(walk?.length>1)drawReferencePath(walk,onCity?'Original-map reference walk to the south road; actual travel and crossing unverified':'Original-map reference walk from the north road toward the underground entrance; current arrival, access and traversal unverified');
     info.textContent=onCity?'Leave Cerulean City south for Route 5.'+(point?' Original compatible border reference shown; actual crossing unverified.':' Exact south-edge reference unavailable.')+(guideTargets.prior?.id===billRocket?' The Rocket encounter can move; its current position is not inferred.':walk?.length>1?' Follow the original approach from the Gym door.':''): 'Enter the Underground Path on Route 5.'+(walk?.length>1?' Original north-edge approach shown; actual position and traversal unverified.':' Exact walking approach unavailable; the original entrance may still be marked.');
    }
   }
   if(openingOutdoor&&activeGuide&&portalValid){
    guidePresentation(true);
    const proof=kantoOpeningTriggerProof(s,guideTargets.goal),walk=kantoOpeningTriggerWalk(s,arrivalPortal,proof);
    if(proof){
     if(walk){
      drawReferencePath(walk,'Original-map reference walk from the home doorway to the north-grass event; current position and traversal unverified');
     }
     draw('rect',{x:proof.tiles[0][0]-x+.1,y:proof.tiles[0][1]-z+.1,width:1.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original north-grass Oak event tiles; current event activation unverified','data-guide-opening-trigger':''});
    }
    if(openingActor){
     const sp=spriteFor(openingActor);
     if(imageUrl(sp?.src)&&[sp.w,sp.h].every(n=>Number.isFinite(n)&&n>0&&n<=128)){
      const img=el('img','',appearanceStrip);img.src=sp.src;img.alt='Professor Oak · original appearance';img.style.cssText='max-width:40px;height:38px;object-fit:contain;image-rendering:pixelated';
     }
     const cue=el('small','Professor Oak · moving story NPC; exact location unverified',appearanceStrip);cue.dataset.guideOpeningAppearance='';
     appearanceStrip.hidden=false;view.dataset.scenePreview='';const top=Math.ceil(view.getBoundingClientRect().top);view.style.height='max(100px,calc(100dvh - '+Math.max(44,top+4)+'px))';
    }
    const labDoor=journey?.scriptedLab?.from===id&&journey.scriptedLab.to===kantoLabId?portalMarker(journey.scriptedLab.door):null;
    if(labDoor&&nativeMarkers.filter(m=>m.type==='warp'&&m.x===labDoor.x&&m.z===labDoor.z).length===1)scriptedLabButton.hidden=false;
    info.textContent='Approach the north grass to meet Oak. He escorts you to the laboratory; choose a starter there.'+(walk?' Original-map walking reference; current position, access and traversal unverified.':proof?' Original event tiles marked; exact walking path unavailable.':' Exact event tiles and walking path unavailable.');
   }
   if(starterLab||rivalLab){
    guidePresentation(true);
    let starterSceneShown=false;
    if(labStarter){
     const figures=root.V5MapNpcCard?.temporaryStoryActorPlacements?.(labStarter.actors,s,regionName,unit)||[];
     if(figures.length===labStarter.actors.length){
      starterSceneShown=true;
      for(const {actor:m,x:cx,y:cy} of figures){
       const g=draw('g',{role:'img','aria-label':m.referenceLabel+' · temporary original starter scene figure; current position unverified','pointer-events':'none','data-guide-temporary-story-npc':''}),sp=spriteFor(m);
       if(imageUrl(sp?.src)&&[sp.w,sp.h].every(n=>Number.isFinite(n)&&n>0&&n<=128))draw('image',{x:cx-sp.w/32,y:cy+.5-sp.h/16,width:sp.w/16,height:sp.h/16,href:sp.src,'pointer-events':'none'},g);
       draw('ellipse',{cx,cy:cy+.18,rx:'.42',ry:'.18',fill:'none',stroke:'#87eac5','stroke-dasharray':'2 2','stroke-width':'1.5','vector-effect':'non-scaling-stroke'},g);
      }
      for(const {actor:m,name} of labStarter.choices)draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.35',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':name+' · original starter choice reference; current availability unverified','data-guide-starter-choice':''});
     }
    }
    if(labRival?.tiles)draw('rect',{x:labRival.tiles[0][0]-x+.1,y:labRival.tiles[0][1]-z+.1,width:2.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original rival-battle trigger row; current activation unverified','data-guide-rival-trigger':''});
    if(labRival){
     const sp=spriteFor(labRival.actor),host=npc?button('',()=>void npc.open('Pallet Town',cardMarker(labRival.actor,sp,'Rival Gary')),appearanceStrip):appearanceStrip;
     if(npc){host.setAttribute('aria-label','Inspect Rival Gary (original appearance)');host.style.cssText='display:flex;align-items:center;gap:5px;min-width:0;padding:2px 4px';}
     if(imageUrl(sp?.src)&&[sp.w,sp.h].every(n=>Number.isFinite(n)&&n>0&&n<=128)){
      const img=el('img','',host);img.src=sp.src;img.alt='Rival Gary · original appearance';img.style.cssText='max-width:40px;height:38px;object-fit:contain;image-rendering:pixelated';
     }
     const cue=el('small','Rival Gary · moving story figure; exact location unverified',host);cue.dataset.guideRivalAppearance='';appearanceStrip.hidden=false;view.dataset.scenePreview='';const top=Math.ceil(view.getBoundingClientRect().top);view.style.height='max(100px,calc(100dvh - '+Math.max(44,top+4)+'px))';
    }
    info.textContent=starterLab?'After Oak escorts you, choose Bulbasaur, Squirtle or Charmander in the lab.'+(starterSceneShown?' Original scene and three choice references; current placement unverified.':' Exact original scene figures unavailable.'):'After choosing a starter, head toward the lab exit to trigger Gary’s first battle.'+(labRival?.tiles?' Original event row marked; current trigger and starting tile unverified.':' Exact original event row unavailable.');
   }
   if(dialogueScene?.active.length&&goal&&!departing&&!exit){
    const figures=root.V5MapNpcCard?.temporaryStoryActorPlacements?.(dialogueScene.active,s,regionName,unit)||[];
    if(figures.length===dialogueScene.active.length){
     for(const {actor:m,x:cx,y:cy} of figures){
      const sp=spriteFor(m),label=m.referenceLabel==='Dawn'?'Professor’s assistant (original Dawn appearance; may be Lucas)':m.referenceLabel;
      // The selected actor already has its native sprite and interaction.
      // All other figures are non-clickable temporary original references.
      const g=draw('g',{role:'img','aria-label':label+' · temporary original scene reference; current position unverified','pointer-events':'none','data-guide-temporary-story-npc':''});
      if(m!==selectedActor&&sp&&imageUrl(sp.src)&&Number.isFinite(sp.w)&&Number.isFinite(sp.h))draw('image',{x:cx-sp.w/32,y:cy+.5-sp.h/16,width:sp.w/16,height:sp.h/16,href:sp.src,'pointer-events':'none'},g);
      draw('ellipse',{cx,cy:cy+.18,rx:'.42',ry:'.18',fill:'none',stroke:'#87eac5','stroke-dasharray':'2 2','stroke-width':'1.5','vector-effect':'non-scaling-stroke'},g);
     }
     const note=el('small',dialogueScene.note,appearanceStrip);note.style.cssText='font-size:11px;line-height:1.2;min-width:0';appearanceStrip.hidden=false;view.dataset.scenePreview='';
     if(doc.body?.classList.contains('guide-embed')){const top=Math.ceil(view.getBoundingClientRect().top);view.style.height='max(100px,calc(100dvh - '+Math.max(44,top+4)+'px))';}
    }
   }
   const retained=guideTargets?.priorDepartureOrigin;
   if(!goal&&!journey&&retained?.release===release&&retained.section===id&&!guideTargets.lookupOnly){
    const proof=regionalDepartureOriginProof(region,release,directory,guideTargets,s);
    if(proof&&proof.section===id&&proof.roomOnly===retained.roomOnly&&
     (proof.roomOnly||proof.marker?.key===retained.key&&proof.marker.x===retained.x&&proof.marker.z===retained.z)){
     guidePresentation(true);view.dataset.guidePreviousRoom='';previousExitMap.hidden=false;
     if(proof.marker){const m=proof.marker;draw('circle',{id:'guideNextMapPin',cx:m.x-x*unit+.5,cy:m.z-z*unit+.5,r:'.35',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Last completed objective original reference; current position and next walking route unverified','data-guide-departure-origin':''});}
     info.textContent='Last completed scene map retained. Use map connections to continue; exact next walking path unavailable. View the exit reference only when reached.';
    }
   }
   if(sceneRoom){
    guidePresentation(true);
    const trigger=root.V5MapNpcCard?.guideRoomTrigger?.(guideTargets.goal,id,nativeMarkers);
    const tx=trigger?.x-x*unit,tz=trigger?.z-z*unit;
    const triggerVisible=!!trigger&&Number.isFinite(tx)&&Number.isFinite(tz)&&tx>=0&&tz>=0&&tx+trigger.width<=w&&tz+trigger.length<=h&&Array.from({length:trigger.width*trigger.length},(_,i)=>[tx+i%trigger.width,tz+Math.floor(i/trigger.width)]).every(([a,b])=>s.cells.some(c=>a>=(c.x-x)*unit&&a<(c.x-x+(c.w||1))*unit&&b>=(c.z-z)*unit&&b<(c.z-z+(c.h||1))*unit));
    if(triggerVisible&&!guideTargets.lookupOnly&&!guideTargets.sceneContinued)draw('rect',{x:tx+.1,y:tz+.1,width:trigger.width-.2,height:trigger.length-.2,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original story trigger area; current event activation and walking path unverified','data-guide-scene-trigger':''});
    const drop=!guideTargets.lookupOnly&&!guideTargets.sceneContinued?guideKantoDropCue(directory,regionName,id,s,guideTargets.goal):null;
    if(drop)draw('rect',{x:drop.x-x*unit+.10,y:drop.z-z*unit+.10,width:drop.width-.20,height:drop.height-.20,rx:'.08',fill:'#ffdc7525',stroke:'#ffdc75','stroke-width':'1.5','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':drop.note,'data-guide-puzzle-drop':'','data-guide-scene-trigger':''});
    const mansionApproach=drop&&guideTargets.mansionDropApproach?.release===release&&guideTargets.mansionDropApproach.section===id&&root.V5MapNpcCard?.guideWarpMarker?.(guideTargets.mansionDropApproach.entry,nativeMarkers),mansionWalk=mansionApproach&&mansionDropApproach(s,mansionApproach,directory,guideTargets.goal);
    if(mansionApproach){draw('circle',{cx:mansionApproach.x-x+.5,cy:mansionApproach.z-z+.5,r:'.34',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none','aria-label':'Original third-floor stair arrival reference','data-guide-mansion-drop-entry':''});if(mansionWalk?.points?.length>1)drawReferencePath(mansionWalk.points,'Conditional original third-floor approach to western drop; statue state unverified');}
    // Fixed original League actors are reference landmarks only. Keep
    // scenery, exact native actor identity and complete cell coverage as
    // independent guards. Never draw a walk through the trainer's tile or
    // infer the current spawn/previous room arrival.
    const lx=sceneActor?.x-x*unit,lz=sceneActor?.z-z*unit;
    const landmark=guideTargets.goal.appearanceLandmark===true&&sceneActor&&
     (sceneActor.nativeRecordedFacing===undefined||sceneActor.nativeRecordedFacing==='south')&&
     Number.isInteger(lx)&&Number.isInteger(lz)&&lx>=0&&lz>=0&&lx<w&&lz<h&&
     s.cells.some(c=>lx>=(c.x-x)*unit&&lx<(c.x-x+(c.w||1))*unit&&lz>=(c.z-z)*unit&&lz<(c.z-z+(c.h||1))*unit);
    if(landmark&&!guideTargets.lookupOnly){
     const px=lx+.5,py=lz+.5,sp=spriteFor(sceneActor);
     if(sp&&imageUrl(sp.src)&&Number.isFinite(sp.w)&&Number.isFinite(sp.h))draw('image',{x:px-sp.w/32,y:py+.5-sp.h/16,width:sp.w/16,height:sp.h/16,href:sp.src,'pointer-events':'none'});
     draw('circle',{cx:px,cy:py,r:'.42',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original trainer reference landmark; current placement and walking path unverified','data-guide-objective-pin':'','data-guide-story-landmark':''});
     if(npc&&finaleCardScope(sceneActor)){
      const button=draw('circle',{cx:px,cy:py,r:'.65',fill:'transparent',stroke:'none',role:'button',tabindex:0,'aria-label':'Inspect '+guideTargets.goal.appearanceName+' (original reference)'});
      button.style.cursor='pointer';const action=()=>openFinaleReferenceCard(sceneActor,sp,guideTargets.goal.appearanceName);
      button.onclick=action;button.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action();}};
     }

    }


    // Story-only original scene figures are temporary illustrations on the
    // active Guide view. Alternate form and already-landmarked actors are
    // not duplicated; unknown/stale or overlapping actors stay in previews.
    let temporaryCount=0;
    const continuedRoom=guideTargets.prior?.kind==='rooms'&&guideTargets.goal.routeId===guideTargets.prior.routeId&&guideTargets.goal.id===guideTargets.prior.id&&guideTargets.goal.section===guideTargets.prior.section;
    if(doc.body?.classList.contains('guide-embed')&&!guideTargets.lookupOnly&&!guideTargets.sceneContinued&&!continuedRoom){
     // Alternate does not always mean another participant: Bill's forms
     // and the rival gender variants are mutually exclusive. Only include
     // both when the canonical scene explicitly documents a joint encounter.
     const jointStory=sceneActor&&sceneAlternate&&(guideTargets.goal.sharedTrigger===true||
      ['sinnoh:veilstone-city|veilstone-dex-grunts-scene','hoenn:mt-chimney|chimney-grunts-scene','johto:team-rocket-hq|hq-ariana-scene'].includes(guideTargets.goal.routeId+'|'+guideTargets.goal.id));
     const selected=[...sceneGroup,...(sceneActor&&!landmark&&!guideTargets.goal.pairTrainerId?[sceneActor]:[]),...(jointStory?[sceneAlternate]:[]),...(pairedScene?.actors||[])];
     for(const {actor:m,x:cx,y:cy} of root.V5MapNpcCard?.temporaryStoryActorPlacements?.(selected,s,regionName,unit)||[]){
      const sp=spriteFor(m);if(!imageUrl(sp?.src)||![sp.w,sp.h].every(n=>Number.isFinite(n)&&n>0&&n<=128))continue;
      const g=draw('g',{'data-guide-temporary-story-npc':'',role:'img','aria-label':(m===sceneActor?guideTargets.goal.appearanceName:m===sceneAlternate?guideTargets.goal.alternateName:m.referenceLabel||'Story NPC')+' · temporary original scene reference; current position unverified','pointer-events':'none'});
      draw('ellipse',{cx,cy:cy+.18,rx:'.42',ry:'.18',fill:'none',stroke:'#87eac5','stroke-dasharray':'2 2','stroke-width':'1.5','vector-effect':'non-scaling-stroke'},g);
      draw('image',{x:cx-sp.w/32,y:cy+.5-sp.h/16,width:sp.w/16,height:sp.h/16,href:sp.src,opacity:'.88'},g);
      temporaryCount++;
     }
    }
    info.replaceChildren();
    // Keep existing named appearance pairs intact; grouped roles only show
    // a few distinct original appearance examples, not an opponent count.
    const previews=[[sceneActor,guideTargets.goal.appearanceName],[sceneAlternate,guideTargets.goal.alternateName]],groupKinds=new Set();let sharedPreview=false,individualPreview=false,pairedPreview=false;
    for(const actor of sceneGroup){
     if(groupKinds.has(actor.graphics)||!imageUrl(spriteFor(actor)?.src))continue;
     groupKinds.add(actor.graphics);previews.push([actor,actor.referenceLabel]);if(groupKinds.size===3)break;
    }
    for(const [actor,name] of previews){
     const appearance=actor?spriteFor(actor):null;
     if(!imageUrl(appearance?.src))continue;
     let previewHost=appearanceStrip;
     // Moving original actors remain off the map's staging tile. Their
     // existing appearance preview may open an exact source-linked card
     // without turning the preview into an arrival/completion cue.
     if(npc&&actor&&!guideTargets.lookupOnly&&(pairedScope(actor)||individualScope(actor)||sharedScope(actor)||actor===sceneActor&&guideTargets.goal.triggerRequiresAppearance===true&&finaleCardScope(actor))){
      previewHost=el('button','',appearanceStrip);previewHost.type='button';previewHost.setAttribute('aria-label','Inspect '+name+' (original appearance)');
      previewHost.style.cssText='background:transparent;border:0;padding:0;display:flex;align-items:center;flex:none;cursor:pointer';previewHost.onclick=()=>pairedScope(actor)?openPairedReferenceCard(actor,appearance,name):individualScope(actor)?openIndividualReferenceCard(actor,appearance,name):sharedScope(actor)?openSharedReferenceCard(actor,appearance,name):openFinaleReferenceCard(actor,appearance,name);
      if(individualScope(actor))individualPreview=true;
      if(sharedScope(actor))sharedPreview=true;
      if(pairedScope(actor))pairedPreview=true;
     }
     const sprite=el('img','',previewHost);sprite.src=appearance.src;sprite.alt=name+' · original map appearance';sprite.dataset.guideSceneAppearance='';
     sprite.style.cssText='object-fit:contain;width:30px;height:38px;flex:none;image-rendering:pixelated';
    }
    const individualWithoutImage=npc&&!guideTargets.lookupOnly&&individualScope(sceneActor)&&!individualPreview;
    if(individualWithoutImage){
     const button=el('button','View trainer card',appearanceStrip);button.type='button';
     button.onclick=()=>openIndividualReferenceCard(sceneActor,null,guideTargets.goal.appearanceName);
    }
    const sharedWithoutImage=npc&&!guideTargets.lookupOnly&&sharedScope(sceneActor)&&!sharedPreview;
    if(sharedWithoutImage){
     const button=el('button','View paired encounter',appearanceStrip);button.type='button';
     button.onclick=()=>openSharedReferenceCard(sceneActor,null,guideTargets.goal.appearanceName);
    }
    const pairedWithoutImage=npc&&!guideTargets.lookupOnly&&pairedScope(sceneActor)&&!pairedPreview;
    if(pairedWithoutImage){
     const button=el('button','View joint trainer card',appearanceStrip);button.type='button';
     button.onclick=()=>openPairedReferenceCard(sceneActor,null,guideTargets.goal.appearanceName);
    }
    if(npc&&visitScene){
     const button=el('button',visitScene.phase?'View early and late rival battles':'View four family battles',appearanceStrip);button.type='button';
     button.dataset.guideTrainerVisitCard='';button.onclick=openVisitReferenceCard;
    }
    if(npc&&roomBattle){
     const button=el('button',roomBattle.trainers.length===1?'View battle reference':'View battle references',appearanceStrip);button.type='button';button.dataset.guideRoomBattleCard='';button.style.flex='none';appearanceStrip.prepend(button);
     button.onclick=()=>void npc.open(roomBattle.cardArea,{type:'guide-room-battle',sectionId:id,room:roomBattle.room,objective:roomBattle.raw});
    }
    if(movingAppearance&&!guideTargets.lookupOnly){
     const sprite=el('img','',appearanceStrip);sprite.src=movingAppearance.src;sprite.alt=movingAppearance.name+' · original map appearance';sprite.dataset.guideSceneAppearance='';sprite.style.cssText='object-fit:contain;width:30px;height:38px;flex:none;image-rendering:pixelated';
    }
    if(appearanceStrip.children.length){
     const text=el('small',movingAppearance?movingAppearance.note:roomBattle?'Source-listed battle context · position unverified':visitScene?'Source-listed encounter context · no walking position':(sharedWithoutImage||individualWithoutImage||pairedWithoutImage)?'Original encounter · appearance unavailable':temporaryCount?'Temporary story NPCs · original scene positions, current position unverified':'Original appearance examples · position unverified',appearanceStrip);text.style.cssText='font-size:11px;line-height:1.2;min-width:0';
     appearanceStrip.hidden=false;view.dataset.scenePreview='';
     // Reserve only the actual visible strip/floor/status space in the
     // embedded Guide, including a short phone viewport. Do not clip it.
     if(doc.body?.classList.contains('guide-embed')){
      const top=Math.ceil(view.getBoundingClientRect().top);
      view.style.height='max(100px,calc(100dvh - '+Math.max(44,top+4)+'px))';
     }
    }
    const refNote=el('span',victoryDropCue?'On 3F, approach the western boulder and clear the switch. '+(journey.proof?.approach?'Original adjacent approach shown. ':'Exact original approach unavailable. ')+'Then use the eastern boulder and opening as described below. No boulder movement is inferred.':route22RivalCue?'Approach the late rival encounter after the eighth badge. '+(journey.proof?'Original trigger approach shown. ':'Exact original trigger approach unavailable. ')+'The actual rival event is not recorded by this preview.':(mansionWalk?'Original stair-to-western-opening reference shown. Confirm statue state before following it. ':guideTargets.sceneContinued?'Continue the same recorded encounter; no second approach tile. ':guideTargets.goal.message+' ')+(guideTargets.goal.roomOnly?' Reference room; current access and exact walking path unverified.':' Moving story scene; exact position and walk unverified.'),info);refNote.dataset.guideRoomReference='';if(guideTargets.lookupOnly)refNote.dataset.wikiLocationRoom='';
   }
   const towerFujiDepartureCue=activeGuide&&journey?.kantoTowerFujiDeparture===true&&portalValid&&chainRoom&&id===towerRescueFloor&&sceneRoom;
   if(towerFujiDepartureCue){
    const entry0=portalMarker(journey.originalEntry),proof=kantoTowerFujiDepartureProof(s,guideTargets,entry0,directory);
    if(proof?.walk?.length>1)drawReferencePath(proof.walk,'Conditional original approach from third Rocket guard sightline to Fuji; actual position and dialogue unverified');
    if(proof)draw('circle',{cx:11-x+.5,cy:5-z+.5,r:'.32',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Fuji interaction approach; current position unverified','data-guide-tower-fuji':''});
    info.textContent='Speak to Mr. Fuji on 7F. '+(proof?.walk?'Original conditional approach shown.':proof?'Original interaction approach marked; exact walk unavailable.':'Exact original approach unavailable.')+' His original dialogue transfers you to the house. Open Lavender only after the actual scene; do not mark the Flute collected yet.';
   }
   const towerFujiHouseCue=activeGuide&&journey?.kantoTowerFujiHouse===true&&portalValid&&chainRoom&&id===towerFujiHouse;
   if(towerFujiHouseCue){
    guidePresentation(true);
    const entry0=portalMarker(journey.originalEntry),walk=entry0&&kantoTowerFujiHouseWalk(s,guideTargets.goal,entry0);
    if(entry0)draw('circle',{cx:4-x+.5,cy:7-z+.5,r:'.32',fill:'none',stroke:'#8cf5df','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original scripted house arrival; current position unverified','data-guide-fuji-house-arrival':''});
    if(walk?.length>1)drawReferencePath(walk,'Original house entrance approach from conditional scripted arrival to Fuji; actual arrival and receipt unverified');
    info.textContent='Receive the Poké Flute from Mr. Fuji in the Volunteer Pokémon House. '+(walk?.length>1?'Original house approach shown.':entry0?'Original scripted arrival marked; exact approach unavailable.':'Exact original arrival unavailable.')+' Only confirm after receiving the item.';
   }
   const towerGarySceneCue=activeGuide&&journey?.kantoTowerGaryArrival===true&&id===tower2Id&&portalValid&&arrivalPortal&&sceneRoom;
   if(towerGarySceneCue){
    const tiles=kantoTowerGaryTriggerProof(s,guideTargets.goal,arrivalPortal,directory),walk=tiles&&kantoTowerGaryTriggerWalk(s,arrivalPortal,tiles);
    if(tiles){
     for(const [tx,tz] of tiles)draw('rect',{x:tx-x+.1,y:tz-z+.1,width:.8,height:.8,rx:'.12',fill:'#ffdc7540',stroke:'#ffdc75','stroke-width':'2','stroke-dasharray':'3 2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original rival event trigger; current event state unverified','data-guide-tower-gary-trigger':''});
     if(walk?.length>1)drawReferencePath(walk,'Original staircase approach to one rival encounter tile; actual activation and traversal unverified');
     info.textContent='Head north toward Gary. '+(walk?.length>1?'Original rival-event approach shown.':'Original rival-event positions marked; exact approach unavailable.')+' The scripted encounter and current position are unverified.';
    }
   }
   if(hideoutScopeProof){
    guidePresentation(true);
    const m=hideoutScopeProof.scope;
    draw('circle',{cx:m.x-x+.5,cy:m.z-z+.5,r:'.42',fill:'none',stroke:'#ffdc75','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none',role:'img','aria-label':'Original Silph Scope item ball after Giovanni; current appearance unverified','data-guide-hideout-scope':'',...(hideoutScopeProof.turn?{'data-guide-same-interaction':''}:{})});
    info.textContent=hideoutScopeProof.turn?'Collect the Silph Scope. If you fought Giovanni from the original square directly south of him, turn east to interact; no separate walking segment. Current position and item appearance are unverified.':'Collect the marked original Silph Scope after Giovanni. Exact interaction approach and item appearance are unverified.';
   }
   const arrival=arrivalPoint(entry,id,s,unit);
   if(orderedSkip){if(chainRoom?.openingUnavailable){guidePresentation(true);info.textContent=chainRoom.storyMessage;}else info.textContent=chainRoom?'The original reference walk is unavailable on this passage.':'Several passages share this floor. Start at the Guide entrance or use a reviewed staircase.';}
   else if(arrival&&!indigoArrivalCue&&!route23NorthCue&&!victoryFinalCue&&!victoryReturnCue&&!victoryDropCue&&!victorySecondCue&&!victoryEntranceCue&&!route23ChecksCue&&!receptionCue&&!route22RivalCue&&!giovanniDepartureCue&&!viridianGymCue&&!route1NorthCue&&!palletNorthCue&&!route21ReturnCue&&!blaineDepartureCue&&!blaineApproachCue&&!mansionReturnCue&&!cinnabarMansionCue&&!seafoamWestCue&&!seafoamDropCue&&!seafoamEastCue&&!sabrinaRoute20Cue&&!sabrinaRoute19Cue&&!sabrinaFuchsiaCue&&!sabrinaRoute12Cue&&!sabrinaLavenderCue&&!sabrinaRoute8Cue&&!sabrinaDepartureCue&&!saffronGymArrivalCue&&!silphExitCue&&!silphPresidentApproachCue&&!silphGiovanniApproachCue&&!silphBoardroomDepartureCue&&!silphGaryApproachCue&&!silphRivalApproachCue&&!silphReturnLiftCue&&!silphLobbyLiftCue&&!saffronSilphArrivalCue&&!route8TeaDepartureCue&&!route8TeaArrivalCue&&!lavenderCoastReturnCue&&!route12NorthReturnCue&&!route13NorthReturnCue&&!route14EastReturnCue&&!route15EastReturnCue&&!wardenEastCue&&!safariWardenCue&&!safariReturnCue&&!safariGoldCue&&!safariDepartureCue&&!coastFuchsiaCue&&!route15ApproachCue&&!route14WestCue&&!route13WestCue&&!route12SouthCue&&!route12ApproachCue&&!fujiSouthCue&&!towerFujiDepartureCue&&!towerFujiHouseCue&&!towerGuardContinuationCue&&!towerGuardArrivalCue&&!towerGhostAscentCue&&!towerGaryEntranceCue&&!towerGarySceneCue&&!lavenderTowerCue&&!route8EastReturnCue&&!route7EastArrivalCue&&!celadonEastReturnCue&&!hideoutCornerReturn&&!hideoutCityReturn&&!hideoutB1Landing&&!hideoutCarControl&&!hideoutSelectedLanding&&!hideoutLiftReturnCue&&!hideoutPrefixCue&&!celadonTeaReturnCue&&!celadonCornerCue&&!route7WestCue&&!route8WestCue&&!lavenderWestCue&&!route10SouthCue&&!route10NorthCue&&!route9CutCue&&!ceruleanEastCue&&!route5NorthCue&&!route6NorthCue&&!journey?.kantoSurgeDeparture&&!vermilionCue&&!route6Cue&&!route5Cue&&!sceneRoom&&!openingOutdoor&&!starterLab&&!rivalLab&&!labDepartureOutdoor&&!billDepartureOutdoor&&!(journey?.cityGymApproach&&view.hasAttribute('data-guide-room-reference'))&&!((departing||arriving)&&goal)){
    info.textContent='Arrival from '+label(entry.from)+' · native connection, access unverified.';
   }
   // Floor browsing is a reference tool, not inferred walkable navigation.
   title.textContent=presentLabel(id)+' · '+id;note.textContent=(s.complete_terrain?'Native terrain reference.':'Some native terrain is incomplete.')+' Movement and access are not certified; full map mode retains advanced route tools.';redraw();
  }
  async function open(id,remember=true,prior=null,entry=null){
   if(closed||!own(directory.names,id)||!validId(id))return;
   if(id!==kantoLabId)scriptedLabSelected=false;
   const serial=++generation;requested=id;controller?.abort();controller=new AbortController();
   const before=selected!==null&&scene?{id:selected,camera:{...scene.camera}}:null;
   // A section takes priority over the rest of a large overview download.
   if(overview){regionCamera={component:overview.component,camera:{...scene.camera}};overview.stream?.dispose()}
   setStatus('Loading '+presentLabel(id)+'…');
   try{
    const moving=doc.body?.classList.contains('guide-embed')&&guideTargets&&!guideTargets.lookupOnly
     ?withDeadline(controller.signal,3500,signal=>regionalMovingStoryAppearance({client,region,release,directory,id,targets:guideTargets,signal})).catch(()=>null):Promise.resolve(null);
    const [p,movingAppearance]=await Promise.all([withDeadline(controller.signal,35000,signal=>client.section(region,id,release,signal)),moving]);
    if(closed||serial!==generation)return;
    render(id,p,prior,entry,movingAppearance);
    if(sightingPreview){view.hidden=false;view.dataset.sightingReady='';}
    if(prior)history.pop();
    else if(remember&&before&&before.id!==id){history.push(before);if(history.length>64)history.shift()}
    selected=id;back.hidden=!history.length;
    setStatus(presentLabel(id)+' · '+regionName);
   }catch(e){
    if(closed||serial!==generation)return;
    if(e.status===409){setStatus('Map update available. Checking for the new release…');onStale();return}
    requested=selected;
    if(sightingPreview&&selected===null){view.hidden=true;floors.hidden=true;info.textContent='Native area preview unavailable. Open the full map to retry.';setStatus('Area map unavailable.');return;}
    if(overview)renderOverview(overview.component,regionCamera);
    else if(selected===null&&overviewData?.components.length)renderOverview();
    if(selected===null&&!overview)toggleSearch(true);
    info.textContent='Could not open '+label(id)+'. Try again or choose another area.';
    setStatus('Area unavailable.');
   }
  }
  host.replaceChildren(panel);
  search.value=initial?.search||'';overviewButton.hidden=true;
  const keepArea=initial?.area&&own(directory.names,initial.area)&&validId(initial.area);
  if(keepArea){
   const component=overviewData?.components.findIndex(c=>c.cells?.some(t=>t.id===initial.area));
   if(component>=0){componentPicker.value=String(component);regionCamera={component}}
   title.textContent=presentLabel(initial.area);void open(initial.area);
  }else if(sightingPreview){
   view.hidden=true;floors.hidden=true;info.textContent='No matching native area map in this release.';setStatus('Area map unavailable.');
  }else{
   if(overviewData?.components.length)renderOverview(overviewData.components[initial?.component]?initial.component:0);
   else setStatus(regionName+' · '+rows.length+' cataloged sections; choose an area.');
   if(!overview||initial?.unresolved){toggleSearch(true);if(initial?.unresolved)info.textContent=picker.options.length?'Choose a matching section or change your search.':'No matching section in this release. Explore the region or search for another area.'}
  }
  return {dispose,open,hasOverview:!!overviewData?.components.length,getState:()=>({area:requested,component:overview?.component,search:search.value})};
 }
 const api={planJohtoBurnedBeasts,planJohtoBurnedReturn,planJohtoMortyApproach,planJohtoTheaterApproach,planJohtoBurnedRivalArrival,planJohtoSudowoodoArrival,planJohtoStoryGateCorridor,planJohtoIlexPuzzleArrival,planJohtoIlexNorthReturn,planJohtoBugsyToSilver,planJohtoSilverToIlex,planJohtoBugsyApproach,planJohtoWellGruntsEntry,planJohtoWellReturn,planJohtoUnionCrossing,planJohtoKurtApproach,planJohtoKurtToWell,planJohtoSproutReturn,planJohtoFalknerApproach,planJohtoElmDeliveryApproach,planJohtoVioletGate,planJohtoVioletTowerArrival,planJohtoEggApproach,planJohtoHouseDeparture,planJohtoMotherReturn,planJohtoStarterOpening,johtoOpeningPair,johtoStarterMachine,planKantoIndigoArrival,kantoIndigoExteriorProof,planKantoRoute23North,kantoRoute23NorthProof,planKantoVictoryFinalApproach,kantoVictoryFinalLadderProof,planKantoVictoryReturnApproach,kantoVictoryLowerDropProof,planKantoVictoryDropApproach,kantoVictoryDropBoulderProof,planKantoVictorySecondApproach,kantoVictorySecondBoulderProof,planKantoVictoryEntrance,kantoVictoryEntranceDoor,kantoVictoryFirstBoulderProof,planKantoRoute23Checks,kantoRoute23CheckProof,planKantoReceptionDeparture,kantoReceptionDoors,kantoReceptionProof,planKantoRoute22LateRival,route22LateRivalProof,planKantoGiovanniDeparture,viridianWestDepartureProof,planKantoViridianGymApproach,kantoViridianGymDoor,viridianGymCityProof,planKantoRoute1NorthReturn,route1NorthReturnProof,planKantoPalletNorthReturn,palletNorthShoreProof,planKantoRoute21Return,route21NorthReturnProof,planKantoBlaineDeparture,blaineReturnLegs,cinnabarNorthShoreProof,planKantoBlaineApproach,kantoBlaineGymDoor,blaineQuizPair,blaineQuizLeg,planKantoMansionReturn,mansionSoutheastExit,mansionReturnPuzzleLeg,mansionBasementStatues,mansionKeyPuzzleLeg,verifyMansionSecretKeyArrival,mansionSecretKeyWalk,mansionBasementLandingWalk,verifyMansionDropApproach,mansionDropApproach,planKantoCinnabarMansionApproach,kantoCinnabarMansionDoor,kantoCinnabarShoreProof,planKantoSeafoamWest,kantoSeafoamWestScope,kantoSeafoamWestDoor,kantoSeafoamWestSurfProof,kantoSeafoamDropReference,planKantoSeafoamEast,kantoSeafoamEastScope,kantoSeafoamBoulderApproach,planKantoSabrinaRoute20Seafoam,kantoSabrinaRoute20Scope,kantoRoute20SeafoamDoor,kantoRoute20SeafoamProof,planKantoSabrinaRoute19Surf,kantoSabrinaRoute19Scope,kantoRoute19SurfProof,planKantoSabrinaFuchsiaSouth,kantoSabrinaFuchsiaScope,kantoFuchsiaSouthCandidates,kantoFuchsiaSouthWalk,planKantoSabrinaCoastForward,kantoSabrinaCoastForwardScope,planKantoSabrinaRoute12South,kantoSabrinaRoute12Scope,kantoSabrinaRoute12SouthWalk,planKantoSabrinaLavenderSouth,kantoSabrinaLavenderScope,kantoSabrinaLavenderSouthWalk,planKantoSabrinaRoute8Return,kantoSabrinaRoute8Scope,kantoRoute8FromTeaGateWalk,planKantoSabrinaDeparture,kantoSabrinaDepartureScope,kantoSaffronReversePuzzle,kantoSaffronGymPuzzle,planKantoSaffronGymArrival,kantoSaffronGymScope,kantoSaffronGymDoor,kantoSaffronGymFirstPad,planKantoSilphExit,kantoSilphExitScope,kantoSilphExitWalk,planKantoSilphPresidentApproach,kantoSilphPresidentScope,kantoSilphPresidentWalk,planKantoSilphGiovanniApproach,kantoSilphGiovanniScope,kantoSilph11FGuardApproach,kantoSilph11FDoorApproach,planKantoSilphBoardroomDeparture,kantoSilphBoardroomDepartureScope,kantoSilphBoardroomWalk,planKantoSilphGaryApproach,kantoSilphGaryApproachScope,kantoSilphGaryEncounter,planKantoSilphRivalApproach,kantoSilphRivalApproachScope,kantoSilph3FGuardApproach,kantoSilph3FDoorApproach,kantoSilph3FPanelApproach,planKantoSilphReturnLift,kantoSilphReturnLiftScope,kantoSilphReturnLiftWalk,planKantoSilphLobbyLift,kantoSilphLobbyLiftScope,kantoSilphLiftDoor,kantoSilphLiftControl,kantoSilphLobbyWalk,kantoSilph5FPanelWalk,planKantoSaffronSilphArrival,kantoSaffronSilphArrivalScope,kantoSaffronSilphStreetWalk,planKantoRoute8TeaDeparture,kantoRoute8TeaDepartureScope,kantoTeaGateWestWalk,planKantoRoute8TeaArrival,kantoRoute8TeaArrivalScope,kantoRoute8TeaRoadWalk,kantoRoute8TeaGuardWalk,planKantoLavenderCoastReturn,kantoLavenderCoastReturnScope,kantoLavenderCoastReturnWalk,planKantoRoute12NorthReturn,kantoRoute12NorthReturnScope,kantoRoute12SouthReturnWalk,kantoRoute12NorthBoundaryWalk,planKantoRoute13NorthReturn,kantoRoute13NorthReturnScope,kantoRoute13NorthReturnWalk,planKantoRoute14EastReturn,kantoRoute14EastReturnScope,kantoRoute14EastReturnWalk,planKantoRoute15EastReturn,kantoRoute15EastReturnScope,kantoRoute15WestEntryWalk,kantoRoute15EastBoundaryWalk,planKantoWardenEastDeparture,kantoWardenEastScope,kantoWardenEastWalk,planKantoSafariWarden,kantoSafariWardenScope,kantoSafariWardenDoor,kantoSafariWardenMarker,planKantoSafariReturn,kantoSafariReturnScope,kantoSafariSurfMarker,kantoSafariHouseDoor,planKantoSafariGoldTeeth,kantoSafariGoldScope,kantoSafariCenterEntry,kantoSafariGoldMarker,planKantoSafariDeparture,kantoSafariDepartureScope,kantoSafariEntranceDoor,kantoSafariFeeProof,kantoSafariFeeWalk,planKantoCoastFuchsiaGym,kantoCoastFuchsiaScope,kantoCoastFuchsiaGymDoor,kantoCoastFuchsiaWalk,planKantoRoute15Approach,kantoRoute15ApproachScope,coastalGatePair,kantoRoute15EastWalk,kantoRoute15WestCandidates,kantoRoute15WestWalk,planKantoRoute14West,kantoRoute14WestScope,kantoRoute14WestCandidates,kantoRoute14WestWalk,planKantoRoute13West,kantoRoute13WestScope,kantoRoute13WestCandidates,kantoRoute13WestWalk,planKantoRoute12SouthDeparture,kantoRoute12SouthScope,kantoRoute12ClearedProof,kantoRoute12SouthCandidates,kantoRoute12SouthWalk,planKantoRoute12Approach,kantoRoute12ApproachScope,route12GatePair,kantoRoute12NorthWalk,kantoRoute12SnorlaxWalk,planKantoFujiSouthDeparture,kantoFujiSouthScope,kantoFujiHouseDepartureWalk,kantoFujiSouthCandidates,kantoFujiSouthWalk,planKantoTowerFujiDeparture,kantoTowerFujiDepartureProof,kantoTowerFujiActor,planKantoTowerFujiHouse,kantoTowerFujiHouseScope,kantoTowerFujiHouseEntry,kantoTowerFujiHouseWalk,planKantoTowerGuardContinuation,kantoTowerGuardContinuationScope,kantoTowerGuardSightProof,kantoTowerGuardContinuationProof,planKantoTowerGuardArrival,kantoTowerGuardScope,kantoTowerFirstGuardProof,kantoTowerFirstGuardWalk,planKantoTowerGhostAscent,kantoTowerGhostAscentScope,kantoTowerGaryDepartureWalk,kantoTowerGhostProof,kantoTowerGhostWalk,planKantoTowerGaryArrival,kantoTowerGaryArrivalScope,kantoTowerGaryTriggerProof,kantoTowerGaryTriggerWalk,planKantoLavenderTowerArrival,kantoLavenderTowerScope,kantoLavenderTowerDoor,kantoLavenderTowerWalk,planKantoRoute8EastReturn,kantoRoute8EastReturnScope,kantoRoute8EastCandidates,kantoRoute8EastReturnWalk,planKantoRoute7EastArrival,kantoRoute7EastArrivalScope,kantoRoute7EastArrivalWalk,planKantoCeladonEastReturn,kantoCeladonEastReturnScope,kantoCeladonEastCandidates,kantoCeladonEastReturnWalk,kantoHideoutB1Landing,kantoHideoutB1ExitPair,kantoHideoutB1ExitWalk,planKantoHideoutScopeDeparture,kantoHideoutScopeDepartureProof,kantoHideoutB4LiftDoors,kantoHideoutScopeReturnWalk,kantoHideoutScopeProof,kantoHideoutGuardProof,kantoHideoutGuardApproach,kantoHideoutAfterGuardsWalk,kantoHideoutLiftControl,kantoHideoutLiftLanding,planKantoHideoutLiftReturn,kantoHideoutLiftReturnProof,kantoHideoutKeyReturnWalk,kantoHideoutLiftDoors,planKantoHideoutPoster,kantoHideoutPosterProof,kantoHideoutPosterWalk,kantoCornerPosterProof,kantoCornerPosterWalk,planKantoCeladonGym,celadonGymDoor,celadonGymLocalWalk,planKantoCeladonTea,celadonTeaDoor,celadonTeaWalk,planKantoCornerGrunt,kantoCornerGruntWalk,planKantoCeladonCorner,kantoCeladonCornerWalk,kantoCeladonCornerDoor,planKantoRoute7Departure,kantoRoute7WestWalk,planKantoRoute8West,kantoRoute8WestWalk,planKantoLavenderWest,kantoLavenderWestWalk,kantoLavenderWestCandidates,planKantoRoute10South,kantoRoute10SouthWalk,planKantoRoute10North,kantoRoute10NorthWalk,planKantoRoute9Cut,kantoRoute9Tree,kantoRoute9TreeWalk,kantoRoute9EastCandidates,planKantoCeruleanEast,kantoCeruleanEastWalk,kantoCeruleanEastCandidates,planKantoRoute5North,kantoRoute5NorthWalk,planKantoRoute6North,kantoRoute6NorthWalk,planKantoSurgeDeparture,kantoSurgeTreeWalk,kantoSurgeNorthCandidates,planKantoShipGym,kantoShipGymTree,kantoShipGymTreeWalk,kantoShipRivalTriggerProof,kantoShipRivalTriggerWalk,planKantoVermilionTicket,kantoVermilionTicketProof,kantoVermilionTicketWalk,planKantoRoute6Departure,kantoRoute6SouthWalk,planKantoRoute5Entrance,kantoRoute5Walk,kantoCeruleanSouthWalk,planKantoBillCerulean,kantoBillCeruleanGymApproach,planKantoBillReturn,kantoBillSouthApproach,kantoBillSouthCandidates,planKantoBillDeparture,kantoBillArrivalEntry,kantoBillWestApproach,kantoBillWestCandidates,planSinnohGymApproach,planKantoLabDeparture,kantoLabDepartureScope,kantoLabNorthApproach,planKantoStarterOpening,kantoOpeningTriggerProof,kantoOpeningTriggerWalk,kantoLabStarterProof,kantoLabRivalProof,kantoRivalScope,regionalDialogueSceneActors,verifyRegionalDepartureOrigin,regionalDepartureOriginProof,guideKantoDropCue,verifyKantoDropArrival,regionalMovingStoryAppearance,codes,createClient,mount,readJson,watchRelease,visibleAreaSections,placeRows,searchPlaces,resolvePlace,markerReferenceArea,johtoFinaleReferenceScope,cameraBox,visibleTiles,tileCache,sectionCache,streamTiles,anchorsFor,referenceGroup,nativeTrainerTitle,markerGroup,arrivalPoint,warpHitBox,elevatorArtwork,guideReferenceWalk,guideJourneyRoom,resolveGuideDirectionalExit,verifyGuideExitTargets,planGuidePortalConnection,planGuideDoorwayApproach,goldenrodLobbyWhitney,goldenrodLobbyActor,goldenrodGuardAppearance,planRegionalNavigationArrival,planGuideEntranceConnection,guideArrivalCandidate,planGuideArrivalConnection,regionalFeatureReferences,centerMoveServiceReference,guideVariantSections,guideRoomSection,johtoFinaleDirectory,sharedSinnohSceneScope,individualStorySceneScope,pairedTrainerSceneScope,trainerVisitSceneScope,reviewedRoomBattleScope};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.V5IncrementalMapViewer=api;
})(typeof globalThis==='object'?globalThis:this);
