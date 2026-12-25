/* NPC cards: hosted references only; no client access or progress mutation. */
(function(root){
'use strict';
// Per-view bounded cache: static references, including known absent areas.
// Aborted, malformed and transient responses never enter the cache.
const mapAreaAliases=Object.freeze({Johto:Object.freeze({'Lighthouse':'Glitter Lighthouse','Radio Tower':'Goldenrod Radio Tower','Dragon’s Den':"Dragon's Den"}),Kanto:Object.freeze({'Rocket Hideout':'Rocket Game Corner','Diglett’s Cave':"Diglett's Cave"}),Hoenn:Object.freeze({'Altering Cave':'Altering Cave (Hoenn)'}),Sinnoh:Object.freeze({'Galactic HQ':'Team Galactic HQ','Ruin Maniac Cave':'Maniac Tunnel','Trainers’ School':'Jubilife City','Contest Hall':'Hearthome City','Vista Lighthouse':'Sunyshore City'})});
function regionalAreaName(region,name){
 const aliases=mapAreaAliases[region];
 return aliases&&Object.hasOwn(aliases,name)?aliases[name]:name;
}
function createReferenceLoader(fetchReference,readJson,limit=32,region='Unova'){
 if(!['Unova','Kanto','Johto','Hoenn','Sinnoh'].includes(region))throw Error('Invalid NPC region');
 const cache=new Map();
 return async function load(name,signal){
  signal?.throwIfAborted();
  if(cache.has(name)){const ref=cache.get(name);cache.delete(name);cache.set(name,ref);return ref}
  const response=await fetchReference(name,signal);
  signal?.throwIfAborted();
  let ref=null;
  if(response.status!==404){
   if(!response.ok)throw Error('NPC references unavailable');
   ref=await readJson(response);
   if(!ref||!['trainers','npcs','gifts','shops','trades','randomRewards'].every(k=>Array.isArray(ref[k])))throw Error('Invalid NPC references');
   if(ref.collectibles!==undefined&&!Array.isArray(ref.collectibles))throw Error('Invalid item references');
   // Current hosted responses echo the exact requested map identity; the canonical area may be an alias.
   if(ref.requestedArea!==name||ref.region!==region||(region!=='Unova'&&ref.area!==name&&!(ref.mapReferenceAlias===true&&ref.area===regionalAreaName(region,name)))||typeof ref.area!=='string'||!ref.area.trim())throw Error('Mismatched NPC reference identity');
  }
  signal?.throwIfAborted();
  cache.delete(name);cache.set(name,ref);
  if(cache.size>limit)cache.delete(cache.keys().next().value);
  return ref;
 };
}
// A regional native name can suggest a roster, never prove the identity
// of an MMO actor. Require the full class and name, in the exact area.
function regionalCandidate(nativeName,ref){
 const key=n=>n.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase().replace(/[\s_]+/g,' ')
  .replace(/^(swimmer|tuber)[♀♂]\s*/,'$1 ')
  .replace(/^(swimmer|tuber) (?:m|f|male|female) /,'$1 ')
  .replace(/\s*&\s*/g,' and ')
  // Explicit native class spellings/abbreviations only, not fuzzy names.
  .replace(/^(?:pkmn|₧₦) (ranger|breeder) /,'pokemon $1 ')
  .replace(/^breeder /,'pokemon breeder ')
  .replace(/^pokemaniac /,'poke maniac ')
  .replace(/^sr\.? and jr\.? /,'sr and jr ')
  .replace(/^cooltrainer(?: 2)? /,'cool trainer ');
 if(typeof nativeName!=='string'||key(nativeName).split(' ').length<2)return null;
 const matches=ref?.trainers?.filter(t=>typeof t?.name==='string'&&key(t.name)===key(nativeName));
 return matches?.length===1?matches[0]:null;
}
// A native item marker is a source candidate, not a confirmed PokeMMO pickup.
// Resolve only an exact item name and visibility kind in the scoped area.
// A floor is used only when both the source and selected section agree.
// Original native field-move identity is based on the matching object role,
// graphics and script, not on an area-wide HM requirement or guessed obstacle.
// PokeMMO field-use reference: https://forums.pokemmo.com/index.php?/topic/56005-updated-all-tm-and-hm-locations-for-all-regions/
const fieldObstacleSpecs=Object.freeze({
 Kanto:[['Cut tree',95,'unresolved','cut'],['Rock Smash rock',96,'unresolved','rock'],['Strength boulder',97,'unresolved','strength']],
 Hoenn:[['Cut tree',82,'unresolved','cut'],['Rock Smash rock',86,'unresolved','rock'],['Strength boulder',87,'unresolved','strength']],
 Johto:[['Cut interaction',86,10000,'cut'],['Rock Smash interaction',85,10001,'rock'],['Strength interaction',84,10002,'strength']],
 Sinnoh:[['Field move interaction',86,10000,'cut'],['Field move interaction',85,10001,'rock'],['Field move interaction',84,10002,'strength']]
});
const fieldObstacleDetails=Object.freeze({
 cut:Object.freeze({name:'Cut tree',move:'Cut',action:'Use Cut to clear the small tree if this obstacle is active in PokeMMO.'}),
 rock:Object.freeze({name:'Rock Smash rock',move:'Rock Smash',action:'Use Rock Smash to break the cracked rock if the obstacle is active.'}),
 strength:Object.freeze({name:'Strength boulder',move:'Strength',action:'Activate Strength and push the boulder along the puzzle’s available tiles. This marker does not establish a puzzle solution.'})
});
function fieldObstacleReference(region,m){
 if(!Object.hasOwn(fieldObstacleSpecs,region)||!m||!(m.type==='object'||m.type==='regional'&&m.nativeMarkerType==='object')||typeof m.key!=='string'||!m.key||!Number.isSafeInteger(m.x)||!Number.isSafeInteger(m.z)||m.referenceCandidate===true||m.referenceTrainer||m.referenceNpc||m.referenceGift||m.referenceTrade||m.referenceShop||m.nativeItemName||m.nativeTrainerName)return null;
 const spec=fieldObstacleSpecs[region].find(([role,graphics,script])=>m.role===role&&m.graphics===graphics&&m.script===script);
 return spec?fieldObstacleDetails[spec[3]]:null;
}
// Original Platinum sign object identities, matched uniquely by event object
// index, coordinates, graphics role and native script. Sign names identify
// landmarks only; original dialogue, access and current MMO text are not inferred.
const nativeSinnohSigns=Object.freeze({"3:o8":[22,91,176,744,"map","Map signpost","Jubilife City","jubilife_city"],"3:o9":[22,91,187,756,"map","Map signpost","Jubilife City","jubilife_city"],"3:o10":[22,91,132,756,"map","Map signpost","Jubilife City","jubilife_city"],"3:o11":[22,91,170,791,"map","Map signpost","Jubilife City","jubilife_city"],"3:o12":[23,93,177,755,"landmark","Jubilife Condominiums sign","Jubilife Condominiums","jubilife_city"],"3:o13":[24,93,141,755,"landmark","Pokétch Company sign","Pokétch Company","jubilife_city"],"3:o14":[26,93,167,755,"landmark","Jubilife TV sign","Jubilife TV","jubilife_city"],"3:o15":[25,93,164,776,"landmark","Trainers’ School sign","Trainers’ School","jubilife_city"],"3:o22":[27,93,147,780,"landmark","Global Terminal sign","Global Terminal","jubilife_city"],"33:o4":[16,93,35,722,"landmark","Canalave Library sign","Canalave Library","canalave_city"],"33:o5":[15,95,36,732,"gym","Canalave City Gym sign","Canalave City Gym","canalave_city"],"33:o6":[18,93,41,752,"landmark","Canalave Dock sign","Canalave Dock","canalave_city"],"33:o7":[14,91,54,754,"map","Map signpost","Canalave City","canalave_city"],"33:o8":[17,93,37,748,"landmark","Sailor Eldritch’s house sign","Sailor Eldritch’s house","canalave_city"],"33:o17":[19,93,56,714,"landmark","Harbor Inn sign","Harbor Inn","canalave_city"],"45:o5":[15,91,260,747,"map","Map signpost","Oreburgh City","oreburgh_city"],"45:o6":[16,95,278,756,"gym","Oreburgh City Gym sign","Oreburgh City Gym","oreburgh_city"],"45:o7":[17,93,301,748,"landmark","Oreburgh Mining Museum sign","Oreburgh Mining Museum","oreburgh_city"],"45:o8":[18,93,301,792,"landmark","Oreburgh Mine sign","Oreburgh Mine","oreburgh_city"],"45:o9":[15,91,300,737,"map","Map signpost","Oreburgh City","oreburgh_city"],"65:o5":[13,95,308,562,"gym","Eterna City Gym sign","Eterna City Gym","eterna_city"],"65:o6":[14,93,307,540,"landmark","Rad Rickshaw’s Cycle Shop sign","Rad Rickshaw’s Cycle Shop","eterna_city"],"65:o7":[12,91,293,530,"map","Map signpost","Eterna City","eterna_city"],"65:o8":[15,93,303,522,"landmark","Team Galactic Eterna Building sign","Team Galactic Eterna Building","eterna_city"],"65:o9":[12,91,344,530,"map","Map signpost","Eterna City","eterna_city"],"65:o26":[16,93,313,530,"landmark","Underground Man’s house sign","Underground Man’s house","eterna_city"],"65:o27":[17,93,313,549,"landmark","Eterna Condominiums sign","Eterna Condominiums","eterna_city"],"86:o11":[26,94,461,724,"direction","Directional sign",null,"hearthome_city"],"86:o12":[27,94,498,725,"direction","Directional sign",null,"hearthome_city"],"86:o13":[28,93,461,687,"landmark","Amity Square West Gate sign","Amity Square West Gate","hearthome_city"],"86:o14":[24,93,476,693,"landmark","Pokémon Contest Hall sign","Pokémon Contest Hall","hearthome_city"],"86:o15":[29,93,498,687,"landmark","Amity Square East Gate sign","Amity Square East Gate","hearthome_city"],"86:o16":[25,93,486,710,"landmark","Pokémon Fan Club sign","Pokémon Fan Club","hearthome_city"],"86:o17":[23,95,495,697,"gym","Hearthome City Gym sign","Hearthome City Gym","hearthome_city"],"86:o18":[22,91,481,723,"map","Map signpost","Hearthome City","hearthome_city"],"86:o30":[30,93,470,711,"landmark","Poffin House sign","Poffin House","hearthome_city"],"120:o4":[13,91,604,828,"map","Map signpost","Pastoria City","pastoria_city"],"120:o5":[14,95,593,827,"gym","Pastoria City Gym sign","Pastoria City Gym","pastoria_city"],"120:o6":[15,93,613,810,"landmark","Great Marsh sign","Great Marsh","pastoria_city"],"120:o8":[16,93,609,841,"landmark","Safari Game sign","Safari Game","pastoria_city"],"132:o8":[17,91,697,612,"map","Map signpost","Veilstone City","veilstone_city"],"132:o9":[19,93,696,594,"landmark","Galactic Warehouse sign","Galactic Warehouse","veilstone_city"],"132:o10":[20,93,719,593,"landmark","Galactic Building sign","Galactic Building","veilstone_city"],"132:o11":[21,93,704,603,"landmark","Department Store sign","Department Store","veilstone_city"],"132:o12":[18,95,688,611,"gym","Veilstone City Gym sign","Veilstone City Gym","veilstone_city"],"132:o13":[22,93,709,623,"landmark","Game Corner sign","Game Corner","veilstone_city"],"132:o14":[23,93,714,623,"landmark","Prize Exchange sign","Prize Exchange","veilstone_city"],"132:o15":[24,93,715,635,"landmark","Lake Valor sign","Lake Valor","veilstone_city"],"150:o4":[13,93,848,763,"landmark","Sunyshore Market sign","Sunyshore Market","sunyshore_city"],"150:o5":[10,91,841,788,"map","Map signpost","Sunyshore City","sunyshore_city"],"150:o6":[11,95,847,748,"gym","Sunyshore City Gym sign","Sunyshore City Gym","sunyshore_city"],"150:o8":[12,93,882,790,"landmark","Vista Lighthouse sign","Vista Lighthouse","sunyshore_city"],"150:o13":[14,93,885,744,"landmark","Julia’s house sign","Julia’s house","sunyshore_city"],"150:o14":[16,93,885,770,"landmark","Pokémon Rock sign","Pokémon Rock","sunyshore_city"],"150:o15":[15,93,858,759,"landmark","Signboard",null,"sunyshore_city"],"165:o1":[10,91,360,240,"map","Map signpost","Snowpoint City","snowpoint_city"],"165:o2":[11,95,363,222,"gym","Snowpoint City Gym sign","Snowpoint City Gym","snowpoint_city"],"172:o0":[2,93,848,598,"landmark","Victory Road sign","Victory Road","pokemon_league"],"172:o1":[1,94,849,580,"direction","Sign to Pokémon League","Pokémon League","pokemon_league"],"188:o0":[9,91,633,433,"map","Map signpost","Fight Area","fight_area"],"188:o1":[11,94,631,430,"direction","Sign to Route 225","Route 225","fight_area"],"188:o2":[10,94,652,426,"direction","Sign to Battle Frontier","Battle Frontier","fight_area"],"200:o1":[5,93,240,659,"landmark","Valley Windworks sign","Valley Windworks","valley_windworks_outside"],"204:o4":[1,93,172,588,"landmark","Fuego Ironworks sign","Fuego Ironworks","fuego_ironworks_outside"],"262:o3":[2,93,748,232,"landmark","Stark Mountain sign","Stark Mountain","stark_mountain_outside"],"334:o0":[4,96,79,846,"tips","Trainer tips sign",null,"verity_lakefront"],"336:o7":[7,93,704,792,"landmark","Seven Stars Restaurant sign","Seven Stars Restaurant","valor_lakefront"],"340:o1":[3,94,309,242,"direction","Sign to Lake Acuity","Lake Acuity","acuity_lakefront"],"342:o3":[6,94,109,856,"direction","Sign to Twinleaf Town","Twinleaf Town","route_201"],"342:o4":[7,94,151,843,"direction","Sign to Sandgem Town","Sandgem Town","route_201"],"342:o10":[8,96,136,851,"tips","Trainer tips sign",null,"route_201"],"343:o4":[3,94,183,825,"direction","Sign to Sandgem Town","Sandgem Town","route_202"],"343:o5":[4,94,176,804,"direction","Sign to Jubilife City","Jubilife City","route_202"],"343:o6":[5,96,174,816,"tips","Trainer tips sign",null,"route_202"],"344:o6":[2,94,200,756,"direction","Sign to Jubilife City","Jubilife City","route_203"],"344:o7":[3,94,244,747,"direction","Sign to Oreburgh City","Oreburgh City","route_203"],"344:o8":[4,96,238,752,"tips","Trainer tips sign",null,"route_203"],"344:o9":[5,96,217,750,"tips","Trainer tips sign",null,"route_203"],"345:o4":[2,94,174,721,"direction","Sign to Jubilife City","Jubilife City","route_204_south"],"345:o5":[3,93,170,706,"landmark","Ravaged Path sign","Ravaged Path","route_204_south"],"346:o5":[3,94,177,681,"direction","Sign to Floaroma Town","Floaroma Town","route_204_north"],"347:o6":[8,94,215,659,"direction","Sign to Floaroma Town","Floaroma Town","route_205_south"],"347:o7":[9,94,209,587,"direction","Sign to Eterna Forest","Eterna Forest","route_205_south"],"347:o9":[10,96,209,623,"tips","Trainer tips sign",null,"route_205_south"],"349:o3":[2,94,262,523,"direction","Sign to Eterna Forest","Eterna Forest","route_205_north"],"349:o4":[3,94,281,532,"direction","Sign to Eterna City","Eterna City","route_205_north"],"350:o8":[5,94,305,700,"direction","Sign to Oreburgh City","Oreburgh City","route_206"],"350:o9":[4,94,302,578,"direction","Sign to Eterna City","Eterna City","route_206"],"353:o6":[6,94,297,726,"direction","Sign to Oreburgh City","Oreburgh City","route_207"],"353:o7":[5,94,340,711,"direction","Sign to Mt. Coronet","Mt. Coronet","route_207"],"353:o8":[7,96,313,711,"tips","Trainer tips sign",null,"route_207"],"354:o10":[2,94,444,724,"direction","Sign to Hearthome City","Hearthome City","route_208"],"354:o11":[3,93,439,716,"landmark","Berry Master’s house sign","Berry Master’s house","route_208"],"354:o12":[1,94,392,723,"direction","Sign to Mt. Coronet","Mt. Coronet","route_208"],"354:o23":[5,96,434,716,"tips","Trainer tips sign",null,"route_208"],"356:o9":[3,94,519,724,"direction","Sign to Hearthome City","Hearthome City","route_209"],"356:o10":[4,94,563,678,"direction","Sign to Solaceon Town","Solaceon Town","route_209"],"356:o31":[9,96,564,709,"tips","Trainer tips sign",null,"route_209"],"362:o10":[5,94,563,631,"direction","Sign to Solaceon Town","Solaceon Town","route_210_south"],"362:o13":[4,93,564,596,"landmark","Cafe Cabin sign","Cafe Cabin","route_210_south"],"363:o11":[2,94,488,529,"direction","Sign to Celestic Town","Celestic Town","route_210_north"],"363:o12":[3,93,562,516,"landmark","Grandma Wilma’s house sign","Grandma Wilma’s house","route_210_north"],"365:o3":[2,94,379,531,"direction","Sign to Mt. Coronet","Mt. Coronet","route_211_west"],"365:o7":[3,94,353,531,"direction","Sign to Eterna City","Eterna City","route_211_west"],"366:o10":[3,96,426,530,"tips","Trainer tips sign",null,"route_211_east"],"366:o11":[2,94,420,526,"direction","Sign to Mt. Coronet","Mt. Coronet","route_211_east"],"366:o20":[4,94,440,526,"direction","Sign to Celestic Town","Celestic Town","route_211_east"],"367:o8":[2,94,455,744,"direction","Sign to Hearthome City","Hearthome City","route_212_north"],"367:o9":[3,93,468,803,"landmark","Pokémon Mansion sign","Pokémon Mansion","route_212_north"],"367:o10":[4,96,459,822,"tips","Trainer tips sign",null,"route_212_north"],"371:o9":[4,94,570,845,"direction","Sign to Pastoria City","Pastoria City","route_212_south"],"371:o10":[5,93,516,847,"landmark","Shards Wanted sign","Shards Wanted","route_212_south"],"371:o41":[8,96,523,850,"tips","Trainer tips sign",null,"route_212_south"],"373:o15":[6,94,651,810,"direction","Sign to Pastoria City","Pastoria City","route_213"],"373:o16":[8,93,665,835,"landmark","Dr. Footstep’s house sign","Dr. Footstep’s house","route_213"],"373:o17":[7,93,704,819,"landmark","Hotel Grand Lake sign","Hotel Grand Lake","route_213"],"380:o11":[1,94,716,656,"direction","Sign to Veilstone City","Veilstone City","route_214"],"380:o12":[2,94,726,717,"direction","Sign to Lake Valor","Lake Valor","route_214"],"382:o8":[3,94,580,596,"direction","Directional sign",null,"route_215"],"382:o9":[4,94,658,596,"direction","Sign to Veilstone City","Veilstone City","route_215"],"382:o27":[8,96,619,585,"tips","Trainer tips sign",null,"route_215"],"383:o9":[2,94,375,402,"direction","Sign to Mt. Coronet","Mt. Coronet","route_216"],"383:o10":[3,93,305,399,"landmark","Snowbound Lodge sign","Snowbound Lodge","route_216"],"385:o9":[2,94,292,270,"direction","Sign to Lake Acuity","Lake Acuity","route_217"],"388:o4":[2,94,119,756,"direction","Sign to Jubilife City","Jubilife City","route_218"],"388:o5":[1,94,72,752,"direction","Sign to Canalave City","Canalave City","route_218"],"391:o2":[1,94,179,866,"direction","Sign to Sandgem Beach","Sandgem Beach","route_219"],"392:o6":[3,93,308,913,"landmark","Pal Park sign","Pal Park","route_221"],"395:o11":[4,94,821,784,"direction","Sign to Sunyshore City","Sunyshore City","route_222"],"395:o12":[3,94,749,787,"direction","Sign to Hotel Grand Lake","Hotel Grand Lake","route_222"],"395:o13":[5,93,793,784,"landmark","Pikachu Fan Club sign","Pikachu Fan Club","route_222"],"395:o14":[6,93,804,784,"landmark","Pokémon size contest sign","Pokémon size contest","route_222"],"400:o0":[1,94,628,410,"direction","Sign to Fight Area","Fight Area","route_225"],"400:o1":[2,94,630,330,"direction","Sign to Survival Area","Survival Area","route_225"],"403:o0":[2,94,755,314,"direction","Sign to Stark Mountain","Stark Mountain","route_227"],"406:o0":[1,94,779,329,"direction","Sign to Route 226","Route 226","route_228"],"406:o1":[2,94,786,406,"direction","Sign to Route 229","Route 229","route_228"],"407:o1":[2,94,800,434,"direction","Sign to Resort Area","Resort Area","route_229"],"411:o4":[7,91,112,878,"map","Map signpost","Twinleaf Town","twinleaf_town"],"418:o5":[9,93,165,843,"landmark","Pokémon Research Lab sign","Pokémon Research Lab","sandgem_town"],"418:o6":[10,93,174,854,"landmark","Rival’s house sign","Rival’s house","sandgem_town"],"418:o7":[8,91,182,854,"map","Map signpost","Sandgem Town","sandgem_town"],"418:o12":[12,93,180,842,"landmark","Pokémon Center sign","Pokémon Center","sandgem_town"],"418:o13":[11,93,185,842,"landmark","Poké Mart sign","Poké Mart","sandgem_town"],"426:o9":[8,91,173,659,"map","Map signpost","Floaroma Town","floaroma_town"],"426:o10":[9,93,177,651,"landmark","Flower Shop sign","Flower Shop","floaroma_town"],"426:o11":[10,93,189,655,"landmark","Floaroma Meadow sign","Floaroma Meadow","floaroma_town"],"433:o4":[7,91,564,667,"map","Map signpost","Solaceon Town","solaceon_town"],"433:o5":[8,93,556,645,"landmark","Pokémon Day Care sign","Pokémon Day Care","solaceon_town"],"433:o6":[9,93,569,656,"landmark","Pokémon News Press sign","Pokémon News Press","solaceon_town"],"442:o5":[10,91,466,537,"map","Map signpost","Celestic Town","celestic_town"],"450:o0":[5,91,646,338,"map","Map signpost","Survival Area","survival_area"],"457:o0":[5,91,805,451,"map","Map signpost","Resort Area","resort_area"],"457:o1":[6,93,813,457,"landmark","Ribbon Syndicate sign","Ribbon Syndicate","resort_area"],"457:o12":[15,93,810,471,"landmark","Villa sign","Villa","resort_area"],"469:o0":[1,94,679,341,"direction","Sign to Survival Area","Survival Area","route_226"],"469:o14":[2,94,760,327,"direction","Sign to Route 227 / Route 228","Route 227 / Route 228","route_226"],"471:o15":[1,94,680,429,"direction","Sign to Fight Area","Fight Area","route_230"],"203:o12":[8,93,29,82,"landmark","Eterna Forest sign","Eterna Forest","eterna_forest"],"203:o13":[9,96,76,72,"tips","Trainer tips sign",null,"eterna_forest"],"504:o2":[1,93,61,46,"landmark","Area 1 sign","Area 1","great_marsh_1"],"505:o1":[2,93,70,46,"landmark","Area 2 sign","Area 2","great_marsh_2"],"506:o1":[2,93,59,86,"landmark","Area 3 sign","Area 3","great_marsh_3"],"507:o2":[2,93,71,86,"landmark","Area 4 sign","Area 4","great_marsh_4"],"508:o1":[2,93,63,113,"landmark","Area 5 sign","Area 5","great_marsh_5"],"509:o1":[2,93,72,113,"landmark","Area 6 sign","Area 6","great_marsh_6"],"559:o0":[27,96,25,32,"tips","Trainer tips sign",null,"battle_frontier"],"559:o1":[26,96,47,19,"tips","Trainer tips sign",null,"battle_frontier"],"559:o24":[28,96,35,57,"tips","Trainer tips sign",null,"battle_frontier"],"559:o25":[29,96,62,57,"tips","Trainer tips sign",null,"battle_frontier"],"559:o26":[30,96,72,32,"tips","Trainer tips sign",null,"battle_frontier"]});
const nativeSignRoles=Object.freeze({91:'Map signpost · native object',93:'Signboard · native object',94:'Directional signpost · native object',95:'Gym signpost · native object',96:'Trainer tips signpost · native object'});
function nativeSignReference(region,section,m){
 if(region!=='Sinnoh'||typeof section!=='string'||!/^\d+$/.test(section)||!m||!(m.type==='object'||m.type==='regional'&&m.nativeMarkerType==='object')||typeof m.key!=='string'||m.referenceCandidate===true||m.referenceTrainer||m.referenceNpc||m.referenceGift||m.referenceTrade||m.referenceShop||m.nativeTrainerName||m.nativeItemName)return null;
 const r=nativeSinnohSigns[section+':'+m.key];
 if(!r)return null;
 const [script,graphics,x,z,kind,name,detail,folder]=r;
 if(m.script!==script||m.graphics!==graphics||m.x!==x||m.z!==z||m.role!==nativeSignRoles[graphics])return null;
 const action=kind==='direction'?(detail?'Original sign points toward '+detail+'. This is not a verified exit or walking path.':'Read the directional sign. Its current destination is not established.'):kind==='tips'?'Read the trainer tip. The current PokeMMO tip text is not established.':kind==='map'?'Read the area map signpost.':detail?'Read the sign identifying '+detail+'.':'Read the signboard. Its current text is not established.';
 return {name,action,source:'https://github.com/pret/pokeplatinum/blob/main/res/field/maps/'+folder+'/events.json'};
}
function itemKind(m){
 if(!m||m.type==='warp'||m.nativeTrainerName)return null;
 const role=typeof m.role==='string'?m.role:'';
 if(/hidden item/i.test(role))return 'hidden';
 if(typeof m.nativeItemName==='string'&&m.nativeItemName.trim()&&(m.type==='object'||(m.type==='actor'&&m.referenceCandidate===true&&m.role==='Item pickup'&&typeof m.itemRefId==='string')))return 'item';
 if(m.type==='object'&&/^(?:visible )?item(?: pickup| ball| object)?$/i.test(role))return 'item';
 return null;
}
function normalizedItemName(n){
 if(typeof n!=='string')return '';
 const key=n.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[\s'’‐–—-]+/g,'');
 // Equivalent spellings only. Never convert original-game TM numbers,
 // different potion strengths, or similar-looking item names.
 const aliases={paralyzeheal:'parlyzheal',paralysisheal:'parlyzheal','guardspec.':'guardspec','xsp.def':'xspdef','xsp.atk':'xspatk'};
 return Object.hasOwn(aliases,key)?aliases[key]:key;
}
function itemFloor(n){
 if(typeof n!=='string')return null;
 const hits=n.toUpperCase().match(/\b(?:B[1-9]\d{0,2}F|[1-9]\d{0,2}F)\b/g)||[];
 return new Set(hits).size===1?hits[0]:null;
}
// Explicitly different tide variants are not equivalent pickup locations.
// Do not infer current tide from the original map; only reject contradictions.
function tideConflict(section,item){
 const variant=value=>{const states=new Set(typeof value==='string'?[...value.matchAll(/\b(high|low)[ -]tide\b/gi)].map(x=>x[1].toLowerCase()):[]);return states.size===1?[...states][0]:null;};
 const native=variant(section),source=variant(item?.note);return !!native&&!!source&&native!==source;
}
function regionalItemCandidate(m,ref){
 const kind=itemKind(m),name=normalizedItemName(m?.nativeItemName);
 if(!kind||!name||!Array.isArray(ref?.collectibles)||(m.referenceArea!==undefined&&m.referenceArea!==ref.area))return null;
 const floor=itemFloor(m.section);
 const matches=ref.collectibles.filter(i=>i?.kind===kind&&normalizedItemName(i.name)===name);
 if(m.itemRefId!==undefined){
  // The server emits these IDs only for exact marker/key/script/anchor matches.
  // An explicitly reviewed native item record may disambiguate same-name
  // pickups, but it cannot override a mismatched source floor or name/kind.
  if(m.referenceCandidate!==true)return null;
  const exact=matches.filter(i=>i.id===m.itemRefId);
  if(exact.length!==1||exact[0].identityUnknown||exact[0].stageUnresolved||exact[0].reportedUnavailable===true||tideConflict(m.section,exact[0]))return null;
  const reviewedFloor=itemFloor(m.referenceFloor),sourceFloor=itemFloor(exact[0].floor);
  if(floor&&m.referenceFloor&&(!reviewedFloor||floor!==reviewedFloor))return null;
  if(sourceFloor&&sourceFloor!==(reviewedFloor||floor))return null;
  return exact[0];
 }
 if(!matches.length||matches.some(i=>i.identityUnknown||i.stageUnresolved||i.reportedUnavailable===true))return null;
 const eligible=matches.filter(i=>{
  const sourceFloor=itemFloor(i.floor);
  return (!sourceFloor||sourceFloor===floor)&&!tideConflict(m.section,i);
 });
 return eligible.length===1&&matches.length===1?eligible[0]:
  eligible.length===1&&floor&&itemFloor(eligible[0].floor)===floor&&matches.every(i=>!!itemFloor(i.floor))?eligible[0]:null;
}
// Source-scoped provisional trainer association must survive only while the
// canonical name, floor, level sequence and listed payout remain unique.
function trainerSignatureMatch(trainers,id,s){
 if(!Array.isArray(trainers)||typeof id!=='string'||!s||typeof s.name!=='string'||!Array.isArray(s.levels)||!s.levels.length||!s.levels.every(Number.isInteger)||!Number.isInteger(s.reward))return false;
 const hits=trainers.filter(t=>t&&typeof t.id==='string'&&t.id.includes('grunt')&&(t.floor??null)===(s.floor??null)&&Array.isArray(t.team)&&t.team.length===s.levels.length&&t.team.every((m,i)=>m?.level===s.levels[i])&&t.listedReward===s.reward);
 return hits.length===1&&hits[0].id===id&&hits[0].name===s.name;
}
function regionalInteractionCandidate(m,ref){
 if(m?.type!=='regional'||m.referenceCandidate!==true||m.referenceKind!=='interaction'||m.referenceArea!==ref?.area||typeof m.key!=='string'||typeof m.sectionId!=='string'||(!Number.isInteger(m.script)&&m.script!=='unresolved'))return null;
 const link=ref?.mapInteractionLinks?.[m.sectionId+':'+m.key];
 if(link?.kind!=='interaction'||link.script!==m.script||!Array.isArray(link.giftIds)||(!link.giftIds.length&&!link.trainerId&&!link.npcId&&!link.tradeId&&!link.shopName)||!Array.isArray(ref.gifts))return null;
 let npc=null,tradeRef=null,shops=[];
 if(link.npcId){
  if(m.referenceNpc!==true||link.trainerId||link.giftIds.length||link.shopName||!Array.isArray(ref.npcs))return null;
  const candidates=ref.npcs.filter(n=>n.id===link.npcId);
  if(candidates.length!==1)return null;const n=candidates[0];
  if(n.name!==link.name||n.source!==link.source||typeof n.role!=='string'||!n.role.trim()||typeof n.location!=='string'||!n.location.trim()||!Array.isArray(n.itemIds)||n.itemIds.length)return null;
  npc=n;
 }
 // GBA native scripts may be unresolved. Only the exact server-reviewed marker
 // kind and its uniquely scoped canonical link can authorize a provisional card.
 if(m.script==='unresolved'&&(link.trainerId?m.referenceTrainer!==true:link.giftIds.length?m.referenceGift!==true:false))return null;
 if(link.tradeId){
  if(m.referenceTrade!==true||!Array.isArray(ref.trades))return null;
  const hits=ref.trades.filter(t=>t.id===link.tradeId);
  if(hits.length!==1||hits[0].source!==link.tradeSource||hits[0].input!==link.tradeInput||hits[0].name!==link.tradeName)return null;
  tradeRef=hits[0];
 }
 if(link.shopName){
  if(m.referenceShop!==true||!Array.isArray(ref.shops))return null;
  shops=ref.shops.filter(t=>t.name===link.shopName&&(t.floor||null)===(link.shopFloor||null));
  if(!shops.length||!shops.every(t=>Array.isArray(t.items)&&t.items.length&&(!Object.hasOwn(t,'badges')||Number.isInteger(t.badges)))||new Set(shops.map(t=>t.badges??null)).size!==shops.length)return null;
 }
 const gifts=link.giftIds.map(id=>ref.gifts.filter(g=>g.id===id));
 const trainers=link.trainerId&&Array.isArray(ref.trainers)?ref.trainers.filter(t=>t.id===link.trainerId):[];
 if(link.trainerId&&trainers.length!==1)return null;
 if(link.trainerSignature&&!trainerSignatureMatch(ref.trainers,link.trainerId,link.trainerSignature))return null;
 const {sourceListedStock,...scopedLink}=link;
 const directStock=m.referenceStock===true?serviceStockData({sourceListedStock}):null;
 return gifts.every(g=>g.length===1)?{...scopedLink,gifts:gifts.map(g=>g[0]),trainer:trainers[0],...(npc?{npc}:{}),...(tradeRef?{trade:tradeRef}:{}),...(shops.length?{shops}:{}),...(directStock?{sourceListedStock:directStock}:{})}:null;
}
// A Guide destination is a canonical objective in one exact area, not a
// fuzzy trainer name or floor hint. Multiple native candidates fail closed.
// Exact original crossing endpoints and their inverse doors from approved
// native metadata. These are reference destinations, not live access claims.
const guideCrossingRefs=Object.freeze({
 "kanto:pokemon-tower|tower-ghost":{"section":"1_93","target":"1_94","area":"Pokémon Tower","region":"Kanto","exitName":"Pokémon Tower · 7F","referenceMapOnly":true,"goal":{"key":"w0","type":"warp","status":"linked","x":11,"z":16,"target":"1_94","arrival":[11,16],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":11,"z":16,"target":"1_93","arrival":[11,16],"strictReciprocal":true}},
 "hoenn:seafloor-cavern|hoenn-seafloor-approach":{"section":"24_35","target":"24_36","area":"Seafloor Cavern","region":"Hoenn","exitName":"Seafloor Cavern · Room 9","referenceMapOnly":true,"goal":{"key":"w0","type":"warp","status":"linked","x":5,"z":2,"target":"24_36","arrival":[5,4],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":4,"target":"24_35","arrival":[5,2],"strictReciprocal":true}},

 "sinnoh:valley-windworks|sinnoh-windworks-door":{"section":"200","target":"201","area":"Valley Windworks","region":"Sinnoh","exitName":"Valley Windworks · Building","referenceMapOnly":true,"goal":{"key":"w0","type":"warp","status":"linked","x":243,"z":654,"target":"201","arrival":[12,16],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":12,"z":16,"target":"200","arrival":[243,654],"strictReciprocal":true}},
 "kanto:viridian-forest|kanto-forest-north":{"section":"1_0","target":"15_3","area":"Viridian Forest","region":"Kanto","exitName":"Route 2","goal":{"key":"w2","type":"warp","status":"linked","x":5,"z":9,"target":"15_3","arrival":[7,10]},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":7,"z":10,"target":"1_0","arrival":[5,9]},"entry":{"key":"w0","type":"warp","status":"linked","x":29,"z":62,"target":"15_0","arrival":[7,1]},"entryReciprocal":{"key":"w3","type":"warp","status":"linked","x":7,"z":1,"target":"1_0","arrival":[29,62]}},
 "kanto:rock-tunnel|kanto-rock-tunnel-cross":{"section":"1_81","target":"3_28","area":"Rock Tunnel","region":"Kanto","exitName":"Route 10","goal":{"key":"w5","type":"warp","status":"linked","x":18,"z":37,"target":"3_28","arrival":[8,57]},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":8,"z":57,"target":"1_81","arrival":[18,37]}},
 "kanto:seafoam-islands|kanto-seafoam-cross":{"section":"1_83","target":"3_38","area":"Seafoam Islands","region":"Kanto","exitName":"Route 20","goal":{"key":"w3","type":"warp","status":"linked","x":6,"z":21,"target":"3_38","arrival":[60,8]},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":60,"z":8,"target":"1_83","arrival":[6,21]}},
 "kanto:victory-road|kanto-victory-road-cross":{"section":"1_40","target":"3_42","area":"Victory Road","region":"Kanto","exitName":"Route 23","goal":{"key":"w6","type":"warp","status":"linked","x":48,"z":12,"target":"3_42","arrival":[18,28]},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":18,"z":28,"target":"1_40","arrival":[48,12]}},
 "hoenn:fiery-path|hoenn-fiery-cross":{"section":"24_14","target":"0_27","area":"Fiery Path","region":"Hoenn","exitName":"Route 112","goal":{"key":"w1","type":"warp","status":"linked","x":26,"z":4,"target":"0_27","arrival":[22,10]},"reciprocal":{"key":"w5","type":"warp","status":"linked","x":22,"z":10,"target":"24_14","arrival":[26,4]},"entry":{"key":"w0","type":"warp","status":"linked","x":26,"z":36,"target":"0_27","arrival":[11,36]},"entryReciprocal":{"key":"w4","type":"warp","status":"linked","x":11,"z":36,"target":"24_14","arrival":[26,36]}},
 "hoenn:victory-road|hoenn-victory-cross":{"section":"24_43","target":"0_8","area":"Victory Road","region":"Hoenn","exitName":"Ever Grande City","goal":{"key":"w1","type":"warp","status":"linked","x":39,"z":5,"target":"0_8","arrival":[18,27]},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":18,"z":27,"target":"24_43","arrival":[39,5]}},
 "sinnoh:ravaged-path|sinnoh-ravaged-cross":{"section":"254","target":"346","area":"Ravaged Path","region":"Sinnoh","exitName":"Route 204","goal":{"key":"w1","type":"warp","status":"linked","x":28,"z":44,"target":346,"arrival":[180,698]},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":180,"z":698,"target":254,"arrival":[28,44]}},
 "sinnoh:eterna-forest|sinnoh-forest-cross":{"section":"203","target":"349","area":"Eterna Forest","region":"Sinnoh","exitName":"Route 205","goal":{"key":"w2","type":"warp","status":"linked","x":86,"z":36,"target":349,"arrival":[259,524]},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":259,"z":524,"target":203,"arrival":[86,36]},"entry":{"key":"w0","type":"warp","status":"linked","x":28,"z":86,"target":347,"arrival":[206,581]},"entryReciprocal":{"key":"w0","type":"warp","status":"linked","x":206,"z":581,"target":203,"arrival":[28,86]}},
 "sinnoh:mt-coronet|sinnoh-north-coronet-cross":{"section":"217","target":"383","area":"Mt. Coronet","region":"Sinnoh","exitName":"Route 216","goal":{"key":"w1","type":"warp","status":"linked","x":2,"z":18,"target":383,"arrival":[375,403]},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":375,"z":403,"target":217,"arrival":[2,18]}},
 "sinnoh:victory-road|sinnoh-victory-cross":{"section":"244","target":"172","area":"Victory Road","region":"Sinnoh","exitName":"Pokémon League","goal":{"key":"w8","type":"warp","status":"linked","x":34,"z":5,"target":172,"arrival":[853,582]},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":853,"z":582,"target":244,"arrival":[34,5]}},
 "johto:route-29|handoff:johto:route-46":{"section":"134","target":"48","area":"Route 29","region":"Johto","exitName":"Route 46","goal":{"key":"w1","type":"warp","status":"linked","x":5,"z":2,"target":48,"arrival":[626,380],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":626,"z":380,"target":134,"arrival":[5,2],"strictReciprocal":true},"directHandoff":true},
 "sinnoh:route-203|handoff:sinnoh:oreburgh-gate":{"section":"344","target":"258","area":"Route 203","region":"Sinnoh","exitName":"Oreburgh Gate","goal":{"key":"w0","type":"warp","status":"linked","x":246,"z":749,"target":258,"arrival":[4,22],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":4,"z":22,"target":344,"arrival":[246,749],"strictReciprocal":true},"directHandoff":true},
 "sinnoh:oreburgh-gate|handoff:sinnoh:route-203":{"section":"258","target":"344","area":"Oreburgh Gate","region":"Sinnoh","exitName":"Route 203","goal":{"key":"w0","type":"warp","status":"linked","x":4,"z":22,"target":344,"arrival":[246,749],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":246,"z":749,"target":258,"arrival":[4,22],"strictReciprocal":true},"directHandoff":true},
 "sinnoh:oreburgh-gate|handoff:sinnoh:oreburgh-city":{"section":"258","target":"45","area":"Oreburgh Gate","region":"Sinnoh","exitName":"Oreburgh City","goal":{"key":"w1","type":"warp","status":"linked","x":27,"z":22,"target":45,"arrival":[258,749],"strictReciprocal":true},"reciprocal":{"key":"w10","type":"warp","status":"linked","x":258,"z":749,"target":258,"arrival":[27,22],"strictReciprocal":true},"directHandoff":true},
 "johto:route-31|handoff:johto:violet-city":{"section":"97","target":"73","area":"Route 31","region":"Johto","exitName":"Violet City","goal":{"key":"w0","type":"warp","status":"linked","x":1,"z":7,"target":73,"arrival":[511,269],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":511,"z":269,"target":97,"arrival":[1,7],"strictReciprocal":true},"directHandoff":true},
 "johto:route-31|handoff:johto:dark-cave":{"section":"35","target":"176","area":"Route 31","region":"Johto","exitName":"Dark Cave","goal":{"key":"w2","type":"warp","status":"linked","x":565,"z":269,"target":176,"arrival":[5,26],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":26,"target":35,"arrival":[565,269],"strictReciprocal":true},"directHandoff":true},
 "sinnoh:oreburgh-city|handoff:sinnoh:oreburgh-gate":{"section":"45","target":"258","area":"Oreburgh City","region":"Sinnoh","exitName":"Oreburgh Gate","goal":{"key":"w10","type":"warp","status":"linked","x":258,"z":749,"target":258,"arrival":[27,22],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":27,"z":22,"target":45,"arrival":[258,749],"strictReciprocal":true},"directHandoff":true},
 "johto:violet-city|handoff:johto:route-31":{"section":"73","target":"97","area":"Violet City","region":"Johto","exitName":"Route 31","goal":{"key":"w0","type":"warp","status":"linked","x":511,"z":269,"target":97,"arrival":[1,7],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":1,"z":7,"target":73,"arrival":[511,269],"strictReciprocal":true},"directHandoff":true},
 "johto:violet-city|handoff:johto:route-36":{"section":"73","target":"149","area":"Violet City","region":"Johto","exitName":"Route 36","goal":{"key":"w3","type":"warp","status":"linked","x":454,"z":246,"target":149,"arrival":[10,7],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":10,"z":7,"target":73,"arrival":[454,246],"strictReciprocal":true},"directHandoff":true},
 "hoenn:rusturf-tunnel|handoff:hoenn:verdanturf-town":{"section":"24_4","target":"0_14","area":"Rusturf Tunnel","region":"Hoenn","exitName":"Verdanturf Town","goal":{"key":"w1","type":"warp","status":"linked","x":29,"z":16,"target":"0_14","arrival":[8,1],"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":8,"z":1,"target":"24_4","arrival":[29,16],"strictReciprocal":true},"directHandoff":true},
 "johto:union-cave|handoff:johto:route-32":{"section":"99","target":"36","area":"Union Cave","region":"Johto","exitName":"Route 32","goal":{"key":"w0","type":"warp","status":"linked","x":27,"z":43,"target":36,"arrival":[462,430],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":462,"z":430,"target":99,"arrival":[27,43],"strictReciprocal":true},"directHandoff":true},
 "johto:union-cave|handoff:johto:route-33":{"section":"99","target":"37","area":"Union Cave","region":"Johto","exitName":"Route 33","goal":{"key":"w2","type":"warp","status":"linked","x":27,"z":93,"target":37,"arrival":[467,461],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":467,"z":461,"target":99,"arrival":[27,93],"strictReciprocal":true},"directHandoff":true},
 "johto:route-33|handoff:johto:union-cave":{"section":"37","target":"99","area":"Route 33","region":"Johto","exitName":"Union Cave","goal":{"key":"w0","type":"warp","status":"linked","x":467,"z":461,"target":99,"arrival":[27,93],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":27,"z":93,"target":37,"arrival":[467,461],"strictReciprocal":true},"directHandoff":true},
 "johto:azalea-town|handoff:johto:ilex-forest":{"section":"100","target":"117","area":"Azalea Town","region":"Johto","exitName":"Ilex Forest","goal":{"key":"w1","type":"warp","status":"linked","x":1,"z":7,"target":117,"arrival":[15,80],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":15,"z":80,"target":100,"arrival":[1,7],"strictReciprocal":true},"directHandoff":true},
 "johto:azalea-town|handoff:johto:slowpoke-well":{"section":"74","target":"114","area":"Azalea Town","region":"Johto","exitName":"Slowpoke Well","goal":{"key":"w7","type":"warp","status":"linked","x":433,"z":454,"target":114,"arrival":[17,5],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":17,"z":5,"target":74,"arrival":[433,454],"strictReciprocal":true},"directHandoff":true},
 "johto:route-32|handoff:johto:ruins-of-alph":{"section":"98","target":"113","area":"Route 32","region":"Johto","exitName":"Ruins of Alph","goal":{"key":"w1","type":"warp","status":"linked","x":1,"z":7,"target":113,"arrival":[447,293],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":447,"z":293,"target":98,"arrival":[1,7],"strictReciprocal":true},"directHandoff":true},
 "johto:route-32|handoff:johto:union-cave":{"section":"36","target":"99","area":"Route 32","region":"Johto","exitName":"Union Cave","goal":{"key":"w2","type":"warp","status":"linked","x":462,"z":430,"target":99,"arrival":[27,43],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":27,"z":43,"target":36,"arrival":[462,430],"strictReciprocal":true},"directHandoff":true},
 "johto:slowpoke-well|handoff:johto:azalea-town":{"section":"114","target":"74","area":"Slowpoke Well","region":"Johto","exitName":"Azalea Town","goal":{"key":"w0","type":"warp","status":"linked","x":17,"z":5,"target":74,"arrival":[433,454],"strictReciprocal":true},"reciprocal":{"key":"w7","type":"warp","status":"linked","x":433,"z":454,"target":114,"arrival":[17,5],"strictReciprocal":true},"directHandoff":true},
 "johto:ilex-forest|handoff:johto:azalea-town":{"section":"117","target":"100","area":"Ilex Forest","region":"Johto","exitName":"Azalea Town","goal":{"key":"w0","type":"warp","status":"linked","x":15,"z":80,"target":100,"arrival":[1,7],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":1,"z":7,"target":117,"arrival":[15,80],"strictReciprocal":true},"directHandoff":true},
 "johto:ilex-forest|handoff:johto:route-34":{"section":"117","target":"171","area":"Ilex Forest","region":"Johto","exitName":"Route 34","goal":{"key":"w2","type":"warp","status":"linked","x":12,"z":18,"target":171,"arrival":[5,12],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":5,"z":12,"target":117,"arrival":[12,18],"strictReciprocal":true},"directHandoff":true},
 "sinnoh:route-208|handoff:sinnoh:mt-coronet":{"section":"354","target":"207","area":"Route 208","region":"Sinnoh","exitName":"Mt. Coronet","goal":{"key":"w3","type":"warp","status":"linked","x":392,"z":724,"target":207,"arrival":[27,20],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":27,"z":20,"target":354,"arrival":[392,724],"strictReciprocal":true},"directHandoff":true},
 "johto:sprout-tower|handoff:johto:violet-city":{"section":"110","target":"73","area":"Sprout Tower","region":"Johto","exitName":"Violet City","goal":{"key":"w0","type":"warp","status":"linked","x":15,"z":28,"target":73,"arrival":[487,228],"strictReciprocal":true},"reciprocal":{"key":"w5","type":"warp","status":"linked","x":487,"z":228,"target":110,"arrival":[15,28],"strictReciprocal":true},"directHandoff":true},
 "johto:burned-tower|handoff:johto:ecruteak-city":{"section":"7","target":"78","area":"Burned Tower","region":"Johto","exitName":"Ecruteak City","goal":{"key":"w0","type":"warp","status":"linked","x":15,"z":26,"target":78,"arrival":[376,149],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":376,"z":149,"target":7,"arrival":[15,26],"strictReciprocal":true},"directHandoff":true},
 "kanto:cinnabar-island|handoff:kanto:pokemon-mansion":{"section":"3_8","target":"1_59","area":"Cinnabar Island","region":"Kanto","exitName":"Pokémon Mansion","goal":{"key":"w0","type":"warp","status":"linked","x":8,"z":3,"target":"1_59","arrival":[8,33],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":8,"z":33,"target":"3_8","arrival":[8,3],"strictReciprocal":true},"directHandoff":true},
 "kanto:lavender-town|handoff:kanto:pokemon-tower":{"section":"3_4","target":"1_88","area":"Lavender Town","region":"Kanto","exitName":"Pokémon Tower","goal":{"key":"w0","type":"warp","status":"linked","x":18,"z":6,"target":"1_88","arrival":[11,18],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":11,"z":18,"target":"3_4","arrival":[18,6],"strictReciprocal":true},"directHandoff":true},
 "hoenn:granite-cave|handoff:hoenn:route-106":{"section":"24_7","target":"0_21","area":"Granite Cave","region":"Hoenn","exitName":"Route 106","goal":{"key":"w0","type":"warp","status":"linked","x":37,"z":12,"target":"0_21","arrival":[48,16],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":48,"z":16,"target":"24_7","arrival":[37,12],"strictReciprocal":true},"directHandoff":true},
 "sinnoh:snowpoint-temple|handoff:sinnoh:snowpoint-city":{"section":"278","target":"165","area":"Snowpoint Temple","region":"Sinnoh","exitName":"Snowpoint City","goal":{"key":"w0","type":"warp","status":"linked","x":8,"z":13,"target":165,"arrival":[366,197],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":366,"z":197,"target":278,"arrival":[8,13],"strictReciprocal":true},"directHandoff":true},
 "hoenn:route-111|handoff:hoenn:trainer-hill":{"section":"0_26","target":"26_60","area":"Route 111","region":"Hoenn","exitName":"Trainer Hill","goal":{"key":"w4","type":"warp","status":"linked","x":31,"z":113,"target":"26_60","arrival":[9,16],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":9,"z":16,"target":"0_26","arrival":[31,113],"strictReciprocal":true},"directHandoff":true},
 "johto:ruins-of-alph|handoff:johto:route-36":{"section":"113","target":"103","area":"Ruins of Alph","region":"Johto","exitName":"Route 36","goal":{"key":"w0","type":"warp","status":"linked","x":430,"z":261,"target":103,"arrival":[5,12],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":5,"z":12,"target":113,"arrival":[430,261],"strictReciprocal":true},"directHandoff":true},
 "johto:ruins-of-alph|handoff:johto:route-32":{"section":"113","target":"98","area":"Ruins of Alph","region":"Johto","exitName":"Route 32","goal":{"key":"w2","type":"warp","status":"linked","x":447,"z":293,"target":98,"arrival":[1,7],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":1,"z":7,"target":113,"arrival":[447,293],"strictReciprocal":true},"directHandoff":true},
 "johto:pokeathlon-dome|handoff:johto:route-35":{"section":"280","target":"102","area":"Pokéathlon Dome","region":"Johto","exitName":"Route 35","goal":{"key":"w0","type":"warp","status":"linked","x":42,"z":54,"target":102,"arrival":[4,2],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":4,"z":2,"target":280,"arrival":[42,54],"strictReciprocal":true},"directHandoff":true},
 "hoenn:trainer-hill|handoff:hoenn:route-111":{"section":"26_60","target":"0_26","area":"Trainer Hill","region":"Hoenn","exitName":"Route 111","goal":{"key":"w0","type":"warp","status":"linked","x":9,"z":16,"target":"0_26","arrival":[31,113],"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":31,"z":113,"target":"26_60","arrival":[9,16],"strictReciprocal":true},"directHandoff":true},
 "johto:frontier-access|handoff:johto:route-40":{"section":"411","target":"366","area":"Frontier Access","region":"Johto","exitName":"Route 40","goal":{"key":"w0","type":"warp","status":"linked","x":14,"z":34,"target":366,"arrival":[5,2],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":5,"z":2,"target":411,"arrival":[14,34],"strictReciprocal":true},"directHandoff":true},
 "sinnoh:mt-coronet|handoff:sinnoh:route-208":{"section":"207","target":"354","area":"Mt. Coronet","region":"Sinnoh","exitName":"Route 208","goal":{"key":"w1","type":"warp","status":"linked","x":27,"z":20,"target":354,"arrival":[392,724],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":392,"z":724,"target":207,"arrival":[27,20],"strictReciprocal":true},"directHandoff":true},
 "kanto:silph-co|handoff:kanto:saffron-city":{"section":"1_47","target":"3_10","area":"Silph Co.","region":"Kanto","exitName":"Saffron City","goal":{"key":"w1","type":"warp","status":"linked","x":8,"z":20,"target":"3_10","arrival":[33,30],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":33,"z":30,"target":"1_47","arrival":[8,20],"strictReciprocal":true},"directHandoff":true},
 "johto:team-rocket-hq|handoff:johto:mahogany-town":{"section":"247","target":"116","area":"Team Rocket HQ","region":"Johto","exitName":"Mahogany Town","goal":{"key":"w0","type":"warp","status":"linked","x":51,"z":4,"target":116,"arrival":[6,3],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":6,"z":3,"target":247,"arrival":[51,4],"strictReciprocal":true},"directHandoff":true},
 "kanto:pokemon-mansion|handoff:kanto:cinnabar-island":{"section":"1_59","target":"3_8","area":"Pokémon Mansion","region":"Kanto","exitName":"Cinnabar Island","goal":{"key":"w1","type":"warp","status":"linked","x":8,"z":33,"target":"3_8","arrival":[8,3],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":8,"z":3,"target":"1_59","arrival":[8,33],"strictReciprocal":true},"directHandoff":true},
 "kanto:s-s-anne|handoff:kanto:vermilion-city":{"section":"1_4","target":"3_5","area":"S.S. Anne","region":"Kanto","exitName":"Vermilion City","goal":{"key":"w1","type":"warp","status":"linked","x":32,"z":5,"target":"3_5","arrival":[23,34],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":23,"z":34,"target":"1_4","arrival":[32,5],"strictReciprocal":true},"directHandoff":true},
 "kanto:pokemon-tower|handoff:kanto:lavender-town":{"section":"1_88","target":"3_4","area":"Pokémon Tower","region":"Kanto","exitName":"Lavender Town","goal":{"key":"w1","type":"warp","status":"linked","x":11,"z":18,"target":"3_4","arrival":[18,6],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":18,"z":6,"target":"1_88","arrival":[11,18],"strictReciprocal":true},"directHandoff":true},
 "kanto:safari-zone|handoff:kanto:fuchsia-city":{"section":"1_63","target":"11_0","area":"Safari Zone","region":"Kanto","exitName":"Fuchsia City","goal":{"key":"w1","type":"warp","status":"linked","x":26,"z":30,"target":"11_0","arrival":[4,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":4,"z":1,"target":"1_63","arrival":[26,30],"strictReciprocal":true},"directHandoff":true}
});
function guideWarpMarker(expected,markers){
 if(!expected||!Array.isArray(markers)||markers.filter(m=>m?.key===expected.key).length!==1)return null;
 const m=markers.find(m=>m.key===expected.key);
 if(expected.strictReciprocal&&(m.reciprocal===false||m.conditional||m.oneWay||m.requires!==undefined&&(!Array.isArray(m.requires)||m.requires.length)||m.footprint!==undefined&&(!Array.isArray(m.footprint)||m.footprint.length!==2||m.footprint[0]!==1||m.footprint[1]!==1)))return null;
 return m.type==='warp'&&m.status==='linked'&&m.x===expected.x&&m.z===expected.z&&String(m.target)===String(expected.target)&&Array.isArray(m.arrival)&&m.arrival.length===2&&m.arrival.every((n,i)=>n===expected.arrival[i])?m:null;
}
function parseGuideObjective(raw){
 if(typeof raw!=='string'||raw.length>500)return null;
 try{const a=JSON.parse(raw);return Array.isArray(a)&&a.length===3&&typeof a[0]==='string'&&a[0].length<=160&&['items','trainers','npcs','exits','rooms'].includes(a[1])&&typeof a[2]==='string'&&a[2].length>0&&a[2].length<=200&&JSON.stringify(a)===raw?a:null}catch{return null}
}
// Original named story scenes with moving/staged actors. Their recorded
// object tiles are NOT the interaction position. Open the reviewed room
// without a destination pin, path, active-state inference or progress credit.
// HGSS D23R0106 (Director) and D44R0103 (Clair); Platinum Lake Verity
// section 311 (opening scene, different from the later Galactic attack).
const guideRoomReferences=Object.freeze({
 // Original factual scene identity: pret/pokefirered data/maps/CeruleanCity/map.json;
 // pret/pokeplatinum res/field/maps/{pokemon_league_north_pokecenter_1f,spear_pillar,veilstone_city}/events.json and scripts.s.
 // PokeMMO storyline corroboration: https://seviichamp.blogspot.com/2019/08/guia-pokemmo-detonado-pokemon-platinum-sinnoh.html
 "kanto:cerulean-city|route24-rival-scene":{"region":"Kanto","area":"Cerulean City","section":"3_3","group":"Cerulean City","label":"Cerulean City","roomOnly":true,"message":"Approach the north bridge from Cerulean City to meet Gary before the Nugget Bridge trainers. His original actor is on the city side of the boundary; current position and encounter trigger are not certified.","appearanceKey":"object7","appearanceScript":"unresolved","appearanceGraphics":72,"appearanceX":22,"appearanceZ":0,"appearanceName":"Rival Gary"},
 "sinnoh:pokemon-league|league-barry-scene":{"region":"Sinnoh","area":"Pokémon League","section":"175","group":"Pokémon League","label":"Pokémon League · North Pokémon Center 1F","roomOnly":true,"message":"Meet Barry in the north Pokémon Center before starting the League attempt. In the original scene he enters from a doorway and moves to the player; the sprite is an appearance reference, not his live position.","appearanceKey":"o5","appearanceScript":0,"appearanceGraphics":148,"appearanceX":11,"appearanceZ":11,"appearanceName":"Rival Barry"},
 "sinnoh:spear-pillar|spear-grunts-scene":{"region":"Sinnoh","area":"Spear Pillar","section":"220","group":"Spear Pillar","label":"Spear Pillar · section 220","roomOnly":true,"message":"The two entrance guards belong to the same documented double battle. These are their original scene appearances; do not infer a separate route or battle for each actor.","appearanceKey":"o0","appearanceScript":6,"appearanceGraphics":125,"appearanceX":30,"appearanceZ":48,"appearanceName":"Galactic Grunt (female)","alternateKey":"o3","alternateScript":6,"alternateGraphics":124,"alternateX":32,"alternateZ":48,"alternateName":"Galactic Grunt (male)"},
 "sinnoh:spear-pillar|spear-commanders-scene":{"region":"Sinnoh","area":"Spear Pillar","section":"220","group":"Spear Pillar","label":"Spear Pillar · section 220","roomOnly":true,"message":"Fight Mars and Jupiter together with Barry before entering the Distortion World. The original commander appearances are not current battle positions.","appearanceKey":"o2","appearanceScript":8,"appearanceGraphics":121,"appearanceX":33,"appearanceZ":32,"appearanceName":"Commander Mars","alternateKey":"o4","alternateScript":7,"alternateGraphics":123,"alternateX":29,"alternateZ":32,"alternateName":"Commander Jupiter"},
 "sinnoh:veilstone-city|veilstone-dex-grunts-scene":{"region":"Sinnoh","area":"Veilstone City","section":"132","group":"Veilstone City","label":"Veilstone City","roomOnly":true,"message":"After Maylene, meet Rowan’s assistant by the northwest warehouse to recover the Pokédex from the two Galactic Grunts in one documented partner battle. Both original scene actors are shown; no individual card-to-tile assignment is implied.","appearanceKey":"o7","appearanceScript":11,"appearanceGraphics":124,"appearanceX":697,"appearanceZ":595,"appearanceName":"Galactic Grunt","alternateKey":"o20","alternateScript":12,"alternateGraphics":124,"alternateX":697,"alternateZ":597,"alternateName":"Galactic Grunt"},

 // Original scene-only references. No live actor position, active phase, or walking path implied.
 // https://github.com/pret/pokefirered/blob/master/data/maps/PokemonTower_2F/map.json
 // https://github.com/pret/pokefirered/blob/master/data/maps/RocketHideout_B4F/map.json
 // https://github.com/pret/pokeemerald/blob/master/data/maps/RustboroCity_DevonCorp_3F/map.json
 // https://github.com/pret/pokeemerald/blob/master/data/maps/LavaridgeTown/scripts.inc
 // https://github.com/pret/pokeemerald/blob/master/data/maps/SootopolisCity/scripts.inc
 // https://github.com/pret/pokeemerald/blob/master/data/maps/MtChimney/map.json
 // https://github.com/pret/pokeheartgold/blob/master/files/fielddata/eventdata/zone_event/234_D35R0103.json
 // PokeMMO story corroboration: https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-hoenn.html
 // https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/

 "kanto:pokemon-tower|tower-gary-scene":{"region":"Kanto","area":"Pokémon Tower","section":"1_89","group":"Pokémon Tower","label":"Pokémon Tower · 2F","roomOnly":true,"message":"Go upstairs to the second floor and defeat your rival before continuing the tower ascent.","appearanceKey":"object0","appearanceScript":"unresolved","appearanceGraphics":72,"appearanceX":16,"appearanceZ":5,"appearanceName":"Rival Gary"},
 "kanto:rocket-game-corner|hideout-lift-key-scene":{"region":"Kanto","area":"Rocket Game Corner","section":"1_45","group":"Rocket Hideout","label":"Rocket Hideout · B4F","roomOnly":true,"message":"Defeat the Rocket Grunt to obtain the Lift Key, then use the elevator. The original key ball appears on B4F after the battle; published PokeMMO floor references differ.","appearanceKey":"object3","appearanceScript":"unresolved","appearanceGraphics":92,"appearanceX":3,"appearanceZ":2,"appearanceName":"Lift Key item ball"},
 "hoenn:rustboro-city|devon-stone-rewards":{"region":"Hoenn","area":"Rustboro City","section":"11_2","group":"Rustboro City","label":"Rustboro City · Devon Corporation 3F","roomOnly":true,"message":"After returning the Devon Goods, speak to Mr. Stone on the third floor for the Letter and PokéNav. Both rewards belong to this conversation; the original two object records are alternate appearances.","appearanceKey":"object0","appearanceScript":"unresolved","appearanceGraphics":48,"appearanceX":17,"appearanceZ":5,"appearanceName":"Mr. Stone","alternateKey":"object2","alternateScript":"unresolved","alternateGraphics":48,"alternateX":15,"alternateZ":5,"alternateName":"Mr. Stone (alternate)"},
 "hoenn:route-119|route119-fly-reward":{"region":"Hoenn","area":"Route 119","section":"0_34","group":"Route 119","label":"Route 119","roomOnly":true,"message":"Receive HM Fly from Brendan or May after the rival battle north of the Weather Institute. There is no need to return to the original battle trigger.","appearanceKey":"object15","appearanceScript":"unresolved","appearanceGraphics":240,"appearanceX":25,"appearanceZ":32,"appearanceName":"Rival Brendan / May","alternateKey":"object24","alternateScript":"unresolved","alternateGraphics":243,"alternateX":17,"alternateZ":33,"alternateName":"Rival on bike"},
 "hoenn:lavaridge-town|lavaridge-go-goggles":{"region":"Hoenn","area":"Lavaridge Town","section":"0_12","group":"Lavaridge Town","label":"Lavaridge Town","roomOnly":true,"message":"After defeating Flannery, leave the Gym and accept the Go-Goggles from your rival. The two original actor positions are scene staging, not separate visits.","appearanceKey":"object7","appearanceScript":"unresolved","appearanceGraphics":240,"appearanceX":12,"appearanceZ":15,"appearanceName":"Rival Brendan / May","alternateKey":"object6","alternateScript":"unresolved","alternateGraphics":243,"alternateX":6,"alternateZ":16,"alternateName":"Rival on bike"},
 "hoenn:sootopolis-city|wallace-waterfall":{"region":"Hoenn","area":"Sootopolis City","section":"0_7","group":"Sootopolis City","label":"Sootopolis City","roomOnly":true,"message":"After Rayquaza resolves the confrontation, speak to Wallace outside the Gym to receive Waterfall. Continue to the Gym afterward.","appearanceKey":"object17","appearanceScript":"unresolved","appearanceGraphics":133,"appearanceX":31,"appearanceZ":18,"appearanceName":"Wallace"},
 "hoenn:mt-chimney|chimney-meteorite":{"region":"Hoenn","area":"Mt. Chimney","section":"24_12","group":"Mt. Chimney","label":"Mt. Chimney · section 24_12","roomOnly":true,"message":"After defeating Maxie, interact with the Meteorite machine at the north end of the summit. Collect the Meteorite only once; then descend Jagged Pass."},
 "hoenn:mt-chimney|chimney-grunts-scene":{"region":"Hoenn","area":"Mt. Chimney","section":"24_12","group":"Mt. Chimney","label":"Mt. Chimney · section 24_12","roomOnly":true,"message":"Defeat the two Magma Grunts on the summit approach. Both original actors are shown as appearance references; their PokeMMO cards have identical reviewed levels and payout, so do not infer which individual card belongs to which original tile.","appearanceKey":"object21","appearanceScript":"unresolved","appearanceGraphics":119,"appearanceX":9,"appearanceZ":16,"appearanceName":"Team Magma Grunt","alternateKey":"object28","alternateScript":"unresolved","alternateGraphics":120,"alternateX":13,"alternateZ":16,"alternateName":"Team Magma Grunt"},
 "johto:team-rocket-hq|hq-ariana-scene":{"region":"Johto","area":"Team Rocket HQ","section":"248","group":"Team Rocket HQ","label":"Team Rocket HQ · section 248","roomOnly":true,"message":"Join Lance for the Ariana and Rocket partner battle before shutting down the signal. The original room is labeled B2F in the source event, while the PokeMMO card says B1F; verify the floor in game.","appearanceKey":"o8","appearanceScript":0,"appearanceGraphics":223,"appearanceX":32,"appearanceZ":30,"appearanceName":"Executive Ariana","alternateKey":"o7","alternateScript":0,"alternateGraphics":222,"alternateX":30,"alternateZ":30,"alternateName":"Rocket partner"},

 "kanto:saffron-city|dojo-choice":{"region":"Kanto","area":"Saffron City","section":"14_2","group":"Saffron City","label":"Saffron City · Fighting Dojo","roomOnly":true,"message":"After defeating Koichi, choose either Hitmonlee or Hitmonchan. The two original reward balls are alternatives, not two collectible rewards."},
 // https://github.com/pret/pokeemerald/blob/master/data/maps/Route119/map.json
 // https://github.com/pret/pokeemerald/blob/master/data/maps/Route119/scripts.inc
 // The original trigger is source-documented, not present as a native catalog marker.
 "hoenn:route-119|route119-rival-scene":{"region":"Hoenn","area":"Route 119","section":"0_34","group":"Route 119","label":"Route 119","roomOnly":true,"sourceTrigger":true,"triggerX":25,"triggerZ":31,"triggerWidth":2,"triggerLength":1,"sourceActorKey":"object15","sourceActorGraphics":240,"sourceActorX":25,"sourceActorZ":32,"sourceBikeKey":"object24","sourceBikeGraphics":243,"sourceBikeX":17,"sourceBikeZ":33,"message":"After the Weather Institute, cross the bridge and head north. Brendan or May approaches on a bike. The highlighted original-game trigger strip is a reference only; current PokeMMO activation is not verified."},
 // Original map identity for mandatory encounters and conditional rewards.
 "kanto:rocket-game-corner|hideout-scope":{"region":"Kanto","area":"Rocket Game Corner","section":"1_45","group":"Rocket Hideout","label":"Rocket Hideout · B4F","appearanceKey":"object1","appearanceScript":"unresolved","appearanceGraphics":92,"appearanceX":20,"appearanceZ":5,"appearanceName":"Silph Scope item ball","message":"After defeating Giovanni, collect the Silph Scope in the northeast part of B4F. The item appears only after the battle in the original game.","roomOnly":true},
 "sinnoh:floaroma-meadow|meadow-works-key":{"region":"Sinnoh","area":"Floaroma Meadow","section":"256","group":"Floaroma Meadow","label":"Floaroma Meadow · section 256","appearanceKey":"o2","appearanceScript":5,"appearanceGraphics":15,"appearanceX":12,"appearanceZ":46,"appearanceName":"Meadow Honey seller","message":"Defeat both Galactic Grunts. Stay with the rescued Honey seller for the Works Key handoff before going back to Valley Windworks; check your bag rather than trying to collect another key.","roomOnly":true},
 "sinnoh:floaroma-meadow|meadow-grunt-first":{"region":"Sinnoh","area":"Floaroma Meadow","section":"256","group":"Floaroma Meadow","label":"Floaroma Meadow · section 256","appearanceKey":"o0","appearanceScript":3,"appearanceGraphics":124,"appearanceX":12,"appearanceZ":47,"appearanceName":"Galactic Grunt (first battle)","message":"Approach the two Galactic Grunts harassing the Honey seller. The original encounter begins when you enter the approach strip.","triggerKey":"c0","triggerScript":2,"triggerVariable":16617,"triggerValue":0,"triggerX":12,"triggerZ":48,"triggerWidth":2,"triggerLength":1},
 "sinnoh:floaroma-meadow|meadow-grunt-second":{"region":"Sinnoh","area":"Floaroma Meadow","section":"256","group":"Floaroma Meadow","label":"Floaroma Meadow · section 256","appearanceKey":"o1","appearanceScript":4,"appearanceGraphics":124,"appearanceX":13,"appearanceZ":47,"appearanceName":"Galactic Grunt (second battle)","message":"Defeat the second Galactic Grunt in the same rescue scene. You do not need to walk to a second independent encounter."},
 "johto:ecruteak-city|ecruteak-rocket-scene":{"region":"Johto","area":"Ecruteak City","section":"86","group":"Ecruteak City","label":"Ecruteak City · section 86","appearanceKey":"o9","appearanceScript":4,"appearanceGraphics":222,"appearanceX":7,"appearanceZ":6,"appearanceName":"Team Rocket Grunt","message":"Enter the Dance Theater and confront the Rocket Grunt on the stage. This is before the Surf reward, not the later Kimono Girls sequence."},
 "hoenn:slateport-city|slateport-aqua-first":{"region":"Hoenn","area":"Slateport City","section":"9_8","group":"Slateport City","label":"Slateport City · Oceanic Museum 2F","appearanceKey":"object3","appearanceScript":"unresolved","appearanceGraphics":117,"appearanceX":6,"appearanceZ":1,"appearanceName":"First Team Aqua Grunt","message":"On the museum’s second floor, speak to Captain Stern to trigger the first Team Aqua battle. The grunt approaches you during the cutscene.","alternateKey":"object0","alternateScript":"unresolved","alternateGraphics":46,"alternateX":13,"alternateZ":6,"alternateName":"Captain Stern"},
 "hoenn:slateport-city|slateport-aqua-second":{"region":"Hoenn","area":"Slateport City","section":"9_8","group":"Slateport City","label":"Slateport City · Oceanic Museum 2F","appearanceKey":"object2","appearanceScript":"unresolved","appearanceGraphics":117,"appearanceX":6,"appearanceZ":1,"appearanceName":"Second Team Aqua Grunt","message":"Continue the same Devon Goods scene and defeat the second Team Aqua Grunt. No separate walk to the original staging tile is required."},
 "hoenn:seafloor-cavern|seafloor-archie-scene":{"region":"Hoenn","area":"Seafloor Cavern","section":"24_36","group":"Seafloor Cavern","label":"Seafloor Cavern · Room 9","appearanceKey":"object1","appearanceScript":"unresolved","appearanceGraphics":195,"appearanceX":9,"appearanceZ":42,"appearanceName":"Archie","message":"Enter the deepest chamber containing Kyogre and resolve the Archie battle. The original Archie actor moves during this story scene."},
 // Exact original scene references, not current actor or platform positions.
 "johto:cherrygrove-city|johto-route29-rival":{"region":"Johto","area":"Cherrygrove City","section":"67","group":"Cherrygrove City","label":"Cherrygrove City","appearanceKey":"o4","appearanceScript":0,"appearanceGraphics":148,"appearanceX":575,"appearanceZ":384,"appearanceName":"Rival Silver","triggerKey":"c1","triggerScript":4,"triggerVariable":16499,"triggerValue":3,"triggerX":575,"triggerZ":398,"triggerWidth":1,"triggerLength":4,"message":"On the return from Mr. Pokémon, leave Cherrygrove east for Route 29. Silver approaches near the boundary; defeat him before continuing to Elm."},
 "sinnoh:mt-coronet|sinnoh-coronet-summit":{"region":"Sinnoh","area":"Mt. Coronet","section":"207","group":"Mt. Coronet","label":"Mt. Coronet · 1F south","roomOnly":true,"message":"Start at the south 1F entrance from Route 207. Follow the summit cave sequence through the snowy exterior and upper floors; the entrance view is not a completed summit route."},
 "sinnoh:distortion-world|sinnoh-distortion-puzzle":{"region":"Sinnoh","area":"Distortion World","section":"580","group":"Distortion World","label":"Distortion World · B6F","roomOnly":true,"message":"Use the moving platforms from the entrance and lower the three boulders. This B6F reference is the final puzzle floor. Move the boulders into the holes indicated by the lake guardians, speak to Cynthia, then descend."},
 "sinnoh:distortion-world|distortion-cyrus":{"region":"Sinnoh","area":"Distortion World","section":"581","group":"Distortion World","label":"Distortion World · B7F","roomOnly":true,"message":"After completing the boulder puzzle and speaking to Cynthia, descend to the lower platform and defeat Cyrus."},
 "sinnoh:distortion-world|distortion-giratina":{"region":"Sinnoh","area":"Distortion World","section":"582","group":"Distortion World","label":"Distortion World · Giratina room","roomOnly":true,"message":"After defeating Cyrus, continue along the platforms to Giratina. Win the story encounter, then use the story portal to Sendoff Spring; do not mark Giratina as permanently caught."},
 'sinnoh:twinleaf-town|sinnoh-parcel':{"region":"Sinnoh","area":"Twinleaf Town","section":"414","group":"Twinleaf Town","label":"Twinleaf Town · Player’s house 1F","appearanceKey":"o1","appearanceScript":6,"appearanceGraphics":16,"appearanceX":6,"appearanceZ":10,"appearanceName":"Barry’s mother","message":"Return home after receiving the Pokédex in Sandgem. Talk to your mother; Barry’s mother arrives and gives the Parcel. Her recorded doorway position is only the original scene staging tile."},
 'kanto:route-25|bill-ticket':{"region":"Kanto","area":"Route 25","section":"30_0","group":"Route 25","label":"Route 25 · section 30_0","appearanceKey":"object1","appearanceScript":"unresolved","appearanceGraphics":113,"appearanceX":10,"appearanceZ":6,"appearanceName":"Bill (Clefairy form)","alternateKey":"object0","alternateScript":"unresolved","alternateGraphics":73,"alternateX":7,"alternateZ":5,"alternateName":"Bill (human)","message":"Speak to transformed Bill, use the computer when asked, then speak to restored Bill for the S.S. Ticket."},
 'johto:goldenrod-radio-tower|johto-rainbow-wing':{region:'Johto',area:'Goldenrod Radio Tower',section:'190',group:'Radio Tower',label:'Radio Tower · observation deck',appearanceKey:'o1',appearanceScript:0,appearanceGraphics:341,appearanceX:25,appearanceZ:1,appearanceName:'Director',message:'After Archer, the Director enters the scene and gives the Rainbow Wing.'},
 'johto:dragon-s-den|johto-rising-badge':{region:'Johto',area:"Dragon's Den",section:'288',group:'Dragon’s Den',label:'Dragon’s Den · Shrine',appearanceKey:'o3',appearanceScript:0,appearanceGraphics:359,appearanceX:1,appearanceZ:1,appearanceName:'Clair',message:'After the shrine quiz, Clair appears and gives the Rising Badge.'},
 'sinnoh:lake-verity|sinnoh-lake-intro':{region:'Sinnoh',area:'Lake Verity',section:'311',group:'Lake Verity',label:'Lake Verity · section 311',appearanceKey:'o0',appearanceScript:4,appearanceGraphics:99,appearanceX:48,appearanceZ:43,appearanceName:'Cyrus',message:'Follow Barry into the lake area to witness Cyrus’s conversation.'}
});
function guideRoomReference(ref,goal){
 if(!ref||!goal||goal[1]!=='rooms'||goal[0]!==ref.routeId)return null;
 const key=goal[0]+'|'+goal[2],spec=Object.hasOwn(guideRoomReferences,key)&&guideRoomReferences[key];
 return spec&&ref.region===spec.region&&ref.area===spec.area?{...spec,kind:'rooms',id:goal[2],routeId:goal[0]}:null;
}
function guideRoomMatch(d){
 if(d?.kind!=='rooms')return null;
 const r=guideRoomReference(d,[d.routeId,d.kind,d.id]);
 return r&&Object.keys(r).length===Object.keys(d).length&&Object.keys(r).every(k=>r[k]===d[k])?r:null;
}
// A verified original actor identity can supply an appearance preview only.
 // Its staging coordinate is never exposed as the objective position.
function guideRoomAppearance(descriptor,section,markers){
 const r=guideRoomMatch(descriptor);
 if(!r?.appearanceKey||String(section)!==r.section||!Array.isArray(markers))return null;
 const hits=markers.filter(m=>m?.key===r.appearanceKey);
 if(hits.length!==1)return null;
 const m=hits[0];
 return m.type==='object'&&m.script===r.appearanceScript&&m.graphics===r.appearanceGraphics&&m.x===r.appearanceX&&m.z===r.appearanceZ?m:null;
}
// The original Cherrygrove script starts the first rival battle when the
// player crosses this event strip. Validate the complete trigger identity;
// this is neither a currently active event nor a walkable destination.
function guideRoomTrigger(descriptor,section,markers){
 const r=guideRoomMatch(descriptor);
 if(!r||String(section)!==r.section||!Array.isArray(markers))return null;
 if(r.sourceTrigger===true){
  // Only this documented two-tile strip; original script actors must still
  // match their exact identities, and complete terrain is checked by viewer.
  const actor=(key,gfx,x,z)=>{const hits=markers.filter(m=>m?.key===key),m=hits[0];return hits.length===1&&m.type==='object'&&m.role==='Dynamic native object'&&m.script==='unresolved'&&m.graphics===gfx&&m.x===x&&m.z===z;};
  return actor(r.sourceActorKey,r.sourceActorGraphics,r.sourceActorX,r.sourceActorZ)&&actor(r.sourceBikeKey,r.sourceBikeGraphics,r.sourceBikeX,r.sourceBikeZ)?{type:'coordinate',x:r.triggerX,z:r.triggerZ,width:r.triggerWidth,length:r.triggerLength,sourceReviewedOnly:true}:null;
 }
 if(!r.triggerKey)return null;
 const hits=markers.filter(m=>m?.key===r.triggerKey);
 if(hits.length!==1)return null;
 const m=hits[0];
 return m.type==='coordinate'&&m.script===r.triggerScript&&m.variable===r.triggerVariable&&m.value===r.triggerValue&&m.x===r.triggerX&&m.z===r.triggerZ&&m.width===r.triggerWidth&&m.length===r.triggerLength?m:null;
}
// Bill has two mutually exclusive original scene appearances. A stale
// alternate marker is never hidden or substituted for the primary preview.
function guideRoomAlternateAppearance(descriptor,section,markers){
 const r=guideRoomMatch(descriptor);
 if(!r?.alternateKey||String(section)!==r.section||!Array.isArray(markers))return null;
 const hits=markers.filter(m=>m?.key===r.alternateKey);
 if(hits.length!==1)return null;
 const m=hits[0];
 return m.type==='object'&&m.script===r.alternateScript&&m.graphics===r.alternateGraphics&&m.x===r.alternateX&&m.z===r.alternateZ?m:null;
}
// Source-reviewed alternate native sections for the SAME canonical pickup.
// Never infer which version is active, or use a cross-variant walking path.
const guideVariantRefs=Object.freeze({"johto:national-park|dig":{"area":"National Park","region":"Johto","members":[["96","o0",7064,"item",24,58],["487","o0",7064,"item",24,58]]},"johto:national-park|soothe-bell":{"area":"National Park","region":"Johto","members":[["96","o1",7063,"item",77,33],["487","o1",7063,"item",77,33]]},"johto:national-park|shiny-stone":{"area":"National Park","region":"Johto","members":[["96","o25",7065,"item",81,16],["487","o12",7065,"item",81,16]]},"sinnoh:lake-verity|tm-fire-blast-area":{"area":"Lake Verity","region":"Sinnoh","members":[["311","o6",7239,"item",25,54],["312","o4",7239,"item",25,54]]},"sinnoh:lake-valor|tm-thunder":{"area":"Lake Valor","region":"Sinnoh","members":[["314","o29",7240,"item",53,46],["315","o0",7240,"item",53,46]]},"sinnoh:lake-acuity|tm-blizzard":{"area":"Lake Acuity","region":"Sinnoh","members":[["317","o1",7241,"item",38,8],["318","o0",7241,"item",38,8]]},"sinnoh:maniac-tunnel|tm-horn-drill":{"area":"Maniac Tunnel","region":"Sinnoh","members":[["286","o0",7116,"item",4,3],["512","o1",7116,"item",58,3],["513","o1",7116,"item",90,3]]},"johto:national-park|full-heal-fountain":{"area":"National Park","region":"Johto","members":[["96","b3",8034,"hidden",41,62],["487","b3",8034,"hidden",41,62]]},"johto:national-park|full-heal-flowers":{"area":"National Park","region":"Johto","members":[["96","b4",8035,"hidden",53,78],["487","b4",8035,"hidden",53,78]]},"sinnoh:mt-coronet|snowy-exterior-star-piece-2":{"area":"Mt. Coronet","region":"Sinnoh","members":[["210","b0",8084,"hidden",41,44],["211","b0",8084,"hidden",41,7]]},"sinnoh:mt-coronet|snowy-exterior-star-piece-1":{"area":"Mt. Coronet","region":"Sinnoh","members":[["210","b1",8092,"hidden",44,47],["211","b1",8092,"hidden",44,10]]},"hoenn:littleroot-town|mom-shoes":{"area":"Littleroot Town","region":"Hoenn","members":[["1_0","object0","unresolved","interaction",2,6,215],["1_2","object0","unresolved","interaction",8,6,215]]}});
function guideVariantMatch(expected,hits,id){
 return !!expected&&Array.isArray(hits)&&hits.length===expected.members.length&&expected.members.every(([section,key,script,kind])=>hits.filter(h=>h?.section===section&&h.key===key&&h.script===script&&h.expected===kind&&h.id===id&&h.kind==='items'&&h.area===expected.area&&h.region===expected.region&&!h.sharedGuideTarget).length===1);
}

// Specifically reviewed source scenes that share ONE canonical objective.
// Same-floor groups must match every distinct original object. Alternate
// rooms are a reference selector only; the game determines the active room.
const guideRegionalSceneRefs=Object.freeze({"hoenn:littleroot-town|interaction:hoenn:littleroot-town:opening-wall-clock":{"area":"Littleroot Town","region":"Hoenn","mode":"alternate","members":[["1_1","background2","unresolved",5,1,null,"background"],["1_3","background2","unresolved",3,1,null,"background"]]},"hoenn:littleroot-town|interaction:hoenn:littleroot-town:opening-rival-ball":{"area":"Littleroot Town","region":"Hoenn","mode":"alternate","members":[["1_1","object14","unresolved",3,4,59,"object"],["1_3","object15","unresolved",5,4,59,"object"]]},"johto:burned-tower|interaction:johto:burned-tower:beasts-scene":{"area":"Burned Tower","region":"Johto","mode":"same","members":[["217","o0",0,15,16,1039,"object"],["217","o1",0,16,14,1038,"object"],["217","o2",0,14,14,1037,"object"]]},"johto:team-rocket-hq|interaction:johto:team-rocket-hq:electrode-signal":{"area":"Team Rocket HQ","region":"Johto","mode":"same","members":[["248","o11",7,21,16,1019,"object"],["248","o10",6,21,14,1019,"object"],["248","o9",5,21,12,1019,"object"]]},"johto:team-rocket-hq|interaction:johto:team-rocket-hq:password-grunts":{"area":"Team Rocket HQ","region":"Johto","mode":"same","members":[["249","o4",3403,38,15,221,"object"],["249","o3",3221,15,25,222,"object"]]},"hoenn:mt-pyre|interaction:hoenn:mt-pyre:aqua-summit-approach":{"area":"Mt. Pyre","region":"Hoenn","mode":"same","members":[["24_22","object4","unresolved",25,18,117,"object"],["24_22","object3","unresolved",21,15,117,"object"],["24_22","object5","unresolved",21,11,117,"object"],["24_22","object6","unresolved",25,11,118,"object"]]}});
function guideRegionalSceneMatch(spec,hits,id){
 return !!spec&&Array.isArray(hits)&&hits.length===spec.members.length&&spec.members.every(([section,key,script])=>hits.filter(h=>h?.section===section&&h.key===key&&h.script===script&&h.expected==='interaction'&&h.id===id&&h.kind==='npcs'&&h.area===spec.area&&h.region===spec.region&&!h.sharedGuideTarget).length===1);
}
function guideRegionalSceneMarker(spec,member,section,markers,hits){
 const [sec,key,script,x,z,gfx,type]=member;
 if(sec!==String(section))return null;
 const d=hits.find(h=>h.section===sec&&h.key===key&&h.script===script);
 const m=guideObjectiveMarker(d,section,markers);
 return m&&m.type===type&&m.referenceNpc===true&&m.referenceMapOnly===true&&(m.graphics??null)===gfx&&m.x===x&&m.z===z?m:null;
}

// These are named scene landmarks, not trainer positions. Exact reciprocal
// original doors or both original scene actors must still match the catalog.
// https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html
// https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/
const unovaStoryLandmarks=Object.freeze({"unova:nacrene-city|npc:unova:nacrene-city:n":{"routeId":"unova:nacrene-city","area":"Nacrene City","name":"N","type":"door","view":{"zone":16,"matrix":"0","w":2,"h":1,"kind":"native"},"reverseView":{"zone":17,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"16:11","x":1.140625,"y":0.171875,"arrivalKey":"17:0","destination":{"name":"Nacrene City","zone":17,"arrival":[0.359375,0.890625]},"footprint":[1,1]},"back":{"key":"17:0","x":0.359375,"y":0.890625,"arrivalKey":"16:11","destination":{"name":"Nacrene City","zone":16,"matrix":"0","arrival":[1.140625,0.171875]},"footprint":[3,1]},"note":"N approaches outside the Museum/Gym entrance. The dot marks the original doorway, not N’s exact battle tile. Defeat N before entering."},"unova:castelia-city|npc:unova:castelia-city:team-plasma-grunt":{"routeId":"unova:castelia-city","area":"Castelia City","name":"Team Plasma Grunt","type":"door","view":{"zone":31,"matrix":null,"w":1,"h":2,"kind":"native"},"reverseView":{"zone":56,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"31:3","x":0.203125,"y":1.015625,"arrivalKey":"56:0","destination":{"name":"Castelia City","zone":56,"arrival":[0.203125,0.390625]},"footprint":[1,3]},"back":{"key":"56:0","x":0.203125,"y":0.390625,"arrivalKey":"31:3","destination":{"name":"Castelia City","zone":31,"arrival":[0.203125,1.015625]},"footprint":[3,1]},"note":"Approach the building opposite Castelia Gym and battle the Plasma Grunt outside. The dot marks the original doorway, not the grunt’s exact battle tile."},"unova:dreamyard|npc:unova:dreamyard:grunt-1":{"routeId":"unova:dreamyard","area":"Dreamyard","name":"Team Plasma Grunt","type":"group","view":{"zone":152,"matrix":null,"w":2,"h":2,"kind":"native"},"actors":[["152:actor:11",0.671875,0.203125,2000],["152:actor:3",0.703125,0.203125,2000]],"note":"After clearing the Cut tree, approach the two Grunts near Munna. This marks the original rescue scene, not the individual battle tile or battle order."},"unova:dreamyard|npc:unova:dreamyard:grunt-2":{"routeId":"unova:dreamyard","area":"Dreamyard","name":"Team Plasma Grunt","type":"group","view":{"zone":152,"matrix":null,"w":2,"h":2,"kind":"native"},"actors":[["152:actor:11",0.671875,0.203125,2000],["152:actor:3",0.703125,0.203125,2000]],"note":"Defeat the second Plasma Grunt in the same Munna rescue scene. The dot marks the original scene, not a separate walking destination."}});
function storyLandmarkSpec(d){
 if(d?.region!=='Unova'||d.kind!=='trainers'||d.expected!=='unova-story-landmark')return null;
 const k=d.routeId+'|'+d.id,r=Object.hasOwn(unovaStoryLandmarks,k)&&unovaStoryLandmarks[k];
 return r&&d.area===r.area&&d.section===String(r.view.zone)&&d.key===(r.door?.key??null)?r:null;
}
function guideStoryLandmarkView(d,v,reverse=false){
 const r=storyLandmarkSpec(d),q=reverse?r?.reverseView:r?.view;
 return !!q&&v?.kind===q.kind&&v.zone===q.zone&&(v.matrix??null)===(q.matrix??null)&&v.w===q.w&&v.h===q.h;
}
function exactStoryDoor(m,spec){
 const d=m?.destination,q=spec.destination,f=m?.footprint??[1,1];
 return m?.type==='warp'&&m.key===spec.key&&m.conditional===false&&!m.oneWay&&m.x===spec.x&&m.y===spec.y&&m.arrivalKey===spec.arrivalKey&&Array.isArray(f)&&f.length===2&&f.every((n,i)=>n===spec.footprint[i])&&d?.name===q.name&&d.zone===q.zone&&(d.matrix??null)===(q.matrix??null)&&Array.isArray(d.arrival)&&d.arrival.length===2&&d.arrival.every((n,i)=>n===q.arrival[i]);
}
function storyDoorMarker(markers,spec){
 if(!Array.isArray(markers))return null;
 const hits=markers.filter(m=>m?.key===spec.key);
 return hits.length===1&&exactStoryDoor(hits[0],spec)?hits[0]:null;
}
function guideStoryLandmarkBack(d,section,markers){
 const r=storyLandmarkSpec(d);
 return r?.type==='door'&&String(section)===String(r.reverseView.zone)?storyDoorMarker(markers,r.back):null;
}
function unovaStoryLandmark(d,section,markers){
 const r=storyLandmarkSpec(d);if(!r||String(section)!==d.section||!Array.isArray(markers))return null;
 if(r.type==='door'){
  const m=storyDoorMarker(markers,r.door);
  return m?{...m,referenceMapOnly:true,guideStoryLandmark:r.note,guideStoryLandmarkDoor:true}:null;
 }
 const hits=r.actors.map(([key,x,y,script])=>{
  const list=markers.filter(m=>m?.key===key);
  const m=list[0];return list.length===1&&m.type==='actor'&&m.conditional===true&&m.referenceCandidate===true&&m.referenceKind==='interaction'&&m.referenceMapOnly===true&&m.script===script&&m.x===x&&m.y===y?m:null;
 });
 return hits.every(Boolean)?{x:(hits[0].x+hits[1].x)/2,y:(hits[0].y+hits[1].y)/2,referenceMapOnly:true,guideStoryLandmark:r.note}:null;
}
function guideObjectiveDescriptor(ref,raw){
 const goal=parseGuideObjective(raw);
 if(!goal||goal[0]!==ref?.routeId)return null;
 const [,kind,id]=goal,unova=ref.region==='Unova';
 const storyKey=ref.routeId+'|'+id,landmark=unova&&kind==='trainers'&&Object.hasOwn(unovaStoryLandmarks,storyKey)&&unovaStoryLandmarks[storyKey];
 if(landmark){const matches=Array.isArray(ref.trainers)?ref.trainers.filter(t=>t.id===id):[];return ref.area===landmark.area&&matches.length===1&&matches[0].name===landmark.name&&!matches[0].identityUnknown&&!matches[0].stageUnresolved?{kind,id,region:'Unova',area:ref.area,routeId:ref.routeId,section:String(landmark.view.zone),key:landmark.door?.key??null,expected:'unova-story-landmark'}:null;}

 if(kind==='rooms')return guideRoomReference(ref,goal);
 if(kind==='exits'){
  const exit=guideCrossingRefs[ref.routeId+'|'+id];
  return exit&&exit.area===ref.area&&exit.region===ref.region?{...exit,kind,id,key:exit.goal.key,expected:'warp'}:null;
 }
 if(kind==='items'&&(!Array.isArray(ref.collectibles)||!Array.isArray(ref.gifts))||ref.mapObjectiveItemLinks!==undefined&&!Array.isArray(ref.mapObjectiveItemLinks))return null;
 const rows=kind==='trainers'?ref.trainers:kind==='npcs'?ref.npcs:[...ref.collectibles,...ref.gifts];
 if(!Array.isArray(rows)||rows.filter(r=>r?.id===id).length!==1||!rows.some(r=>r?.id===id&&!r.identityUnknown&&!r.stageUnresolved&&r.reportedUnavailable!==true))return null;
 const hits=[];
 function push(section,key,script,expected,sharedGuideTarget,giftNpcAlias){
  if(typeof section!=='string'||!/^\d+(?:_\d+)?$/.test(section)||typeof key!=='string'||!key.length||key.length>100||!(Number.isSafeInteger(script)||script==='unresolved'))return;
  hits.push({section,key,script,expected,id,kind,area:ref.area,region:ref.region,...(sharedGuideTarget?{sharedGuideTarget}:{}),...(giftNpcAlias?{giftNpcAlias:true}:{})});
 }
 if(kind==='items')for(const r of ref.mapObjectiveItemLinks||[])if(r.id===id&&['item','hidden'].includes(r.kind))push(r.section,r.key,r.script,r.kind);
 for(const [key,link] of Object.entries(ref.mapInteractionLinks||{})){
  if(!link||!['gift','interaction'].includes(link.kind))continue;
  const alias=kind==='npcs'&&!unova&&link.kind==='interaction'&&link.giftNpcAliasId===id&&!link.npcId&&!link.trainerId&&!link.tradeId&&!link.shopName&&Array.isArray(link.giftIds)&&link.giftIds.length>0&&new Set(link.giftIds).size===link.giftIds.length&&rows.some(n=>n.id===id&&n.name===link.name&&n.source===link.giftNpcAliasSource&&Array.isArray(n.itemIds)&&n.itemIds.length===link.giftIds.length&&new Set(n.itemIds).size===link.giftIds.length&&n.itemIds.every(id=>link.giftIds.includes(id)&&ref.gifts?.filter(g=>g.id===id&&!g.identityUnknown&&!g.stageUnresolved&&g.reportedUnavailable!==true).length===1));
  const belongs=kind==='trainers'?link.trainerId===id:kind==='npcs'?link.kind==='interaction'&&(unova?link.id===id:link.npcId===id||alias):unova?
   link.kind==='gift'&&link.id===id||link.kind==='interaction'&&(ref.npcs||[]).filter(n=>n.id===link.id).length===1&&(ref.npcs||[]).some(n=>n.id===link.id&&n.itemIds?.includes(id)):
   Array.isArray(link.giftIds)&&link.giftIds.includes(id);
  if(!belongs)continue;
  if(link.trainerSignature&&!trainerSignatureMatch(ref.trainers,link.trainerId,link.trainerSignature))return null;
  const sep=key.indexOf(':');if(sep<=0)continue;
  push(key.slice(0,sep),unova?key:key.slice(sep+1),link.script,unova?link.kind:'interaction',link.sharedGuideTarget,alias);
 }
 if(unova&&kind==='trainers')for(const [script,trainer] of Object.entries(ref.scriptLinks||{}))if(trainer===id&&/^\d+$/.test(script)&&Number.isSafeInteger(Number(script))){
  // A reviewed healing role can enrich an already linked native trainer.
  // Retain one exact marker; no generic script/role ambiguity is relaxed.
  const alias=hits.length===1&&hits[0].script===Number(script)&&hits[0].expected==='interaction'&&ref.mapInteractionLinks?.[hits[0].key]?.nativeScriptAlias===true&&ref.mapInteractionLinks[hits[0].key].trainerId===id;
  if(!alias)hits.push({section:null,key:null,script:Number(script),expected:'native-trainer',id,kind,area:ref.area,region:ref.region});
 }
 // The four original Psyduck share one interaction. Verify the complete
 // group before selecting its southern representative; this is not a walk.
 if(ref.routeId==='sinnoh:route-210'&&ref.region==='Sinnoh'&&ref.area==='Route 210'&&kind==='npcs'&&id==='interaction:sinnoh:route-210:psyduck-roadblock'){
  const keys=['o19','o26','o27','o28'];
  return hits.length===4&&keys.every(key=>hits.filter(h=>h.section==='362'&&h.key===key&&h.script===1&&h.expected==='interaction'&&!h.sharedGuideTarget).length===1)?{...hits[0],key:null,script:null,sharedMembers:hits,regionalScene:'sinnoh-route210-psyduck'}:null;
 }
 const sceneKey=ref.routeId+'|'+id,scene=kind==='npcs'&&Object.hasOwn(guideRegionalSceneRefs,sceneKey)&&guideRegionalSceneRefs[sceneKey];
 if(scene){
  if(ref.area!==scene.area||ref.region!==scene.region||!guideRegionalSceneMatch(scene,hits,id))return null;
  return scene.mode==='alternate'?{...hits[0],section:null,key:null,script:null,variantRef:sceneKey,variantMembers:hits,regionalScene:sceneKey}:{...hits[0],key:null,script:null,regionalScene:sceneKey,sharedMembers:hits};
 }
 const variant=kind==='items'&&guideVariantRefs[ref.routeId+'|'+id];
 if(variant)return guideVariantMatch(variant,hits,id)?{...hits[0],section:null,key:null,script:null,variantRef:ref.routeId+'|'+id,variantMembers:hits}:null;
 // Only the specifically source-reviewed conditional Striaton actors may
 // share a target. A missing variant or different tile still fails closed.
 if(unova&&ref.routeId==='unova:striaton-city'&&kind==='trainers'&&id==='npc:unova:striaton-city:gym-leader-conditional'&&hits.length===3&&hits.every(h=>h.section==='7'&&h.sharedGuideTarget==='striaton-one-corresponding-leader'&&h.expected==='interaction')&&new Set(hits.map(h=>h.key)).size===3&&['7:actor:1','7:actor:2','7:actor:3'].every(key=>hits.some(h=>h.key===key)))return {...hits[0],key:null,script:null,sharedMembers:hits};
 // The reviewed original standing/bike rival actors share the source-listed
 // Route 110 Itemfinder scene. Location only; never choose a moving sprite.
 if(ref.routeId==='hoenn:route-110'&&kind==='items'&&id==='itemfinder'){
  const variants=[['object27','Rival (standing)'],['object28','Rival (bike appearance)']];
  if(hits.length!==2||!hits.every(h=>h.section==='0_25'&&h.expected==='interaction'&&h.script==='unresolved'&&!h.sharedGuideTarget)||!variants.every(([key,name])=>hits.filter(h=>h.key===key).length===1&&ref.mapInteractionLinks['0_25:'+key]?.name===name))return null;
  return {...hits[0],key:null,script:null,regionalScene:'hoenn-route110-rival',sharedMembers:hits};
 }
 // The two original Fighting Dojo alternatives are also listed on Koichi's
 // card. Select the exact original ball only when both scoped links agree.
 if(kind==='items'&&ref.routeId==='kanto:saffron-city'&&ref.region==='Kanto'&&ref.area==='Saffron City'&&['dojo-hitmonlee','dojo-hitmonchan'].includes(id)){
  const ball=id==='dojo-hitmonlee'?'object5':'object6',other=id==='dojo-hitmonlee'?'dojo-hitmonchan':'dojo-hitmonlee',otherBall=ball==='object5'?'object6':'object5';
  const b=ref.mapInteractionLinks?.['14_2:'+ball],a=ref.mapInteractionLinks?.['14_2:object4'],o=ref.mapInteractionLinks?.['14_2:'+otherBall];
  if(hits.length!==2||!hits.every(h=>h.section==='14_2'&&h.expected==='interaction'&&h.script==='unresolved'&&!h.sharedGuideTarget)||hits.filter(h=>h.key==='object4').length!==1||hits.filter(h=>h.key===ball).length!==1||!b||!a||!o||b.kind!=='interaction'||a.kind!=='interaction'||o.kind!=='interaction'||a.trainerId!=='npc:kanto:saffron-city:dojo-koichi'||b.trainerId||o.trainerId||b.giftIds?.length!==1||b.giftIds[0]!==id||o.giftIds?.length!==1||o.giftIds[0]!==other||a.giftIds?.length!==2||!a.giftIds.includes(id)||!a.giftIds.includes(other)||rows.filter(g=>[id,other].includes(g.id)&&g.choiceGroup==='saffron-dojo-gift').length!==2)return null;
  return hits.find(h=>h.key===ball);
 }
 return hits.length===1&&!hits[0].sharedGuideTarget?hits[0]:null;
}
// Two distinct objectives can refer to the same unique original NPC (for
// example a battle and its reward). This describes the shared reference only,
// never an inferred player tile, current NPC position or a zero-length route.
function guideSameInteraction(prior,goal,section,markers){
 if(!prior||!goal||prior.section===null||goal.section===null||prior.section!==String(section)||goal.section!==String(section)||prior.region!==goal.region||prior.area!==goal.area||prior.expected!=='interaction'||goal.expected!=='interaction'||prior.key!==goal.key||!prior.key||prior.script!==goal.script||prior.variantMembers||goal.variantMembers||prior.sharedMembers||goal.sharedMembers||prior.referenceMapOnly||goal.referenceMapOnly)return false;
 const a=guideObjectiveMarker(prior,section,markers),g=guideObjectiveMarker(goal,section,markers);
 return !!a&&a===g&&a.referenceCandidate===true&&a.referenceKind==='interaction'&&a.referenceMapOnly!==true&&a.referenceSharedTilePhase!==true&&a.sharedGuideTarget===undefined&&(a.type==='actor'||a.type==='object')&&(a.referenceNpc===true||a.referenceTrainer===true||a.referenceGift===true);
}
function guideObjectiveMarker(descriptor,section,markers){
 if(!descriptor||descriptor.kind==='rooms'||!Array.isArray(markers)||descriptor.section!==null&&String(section)!==descriptor.section)return null;
 if(descriptor.expected==='unova-story-landmark')return unovaStoryLandmark(descriptor,section,markers);
 if(descriptor.kind==='exits'){const m=guideWarpMarker(descriptor.goal,markers);return m&&descriptor.referenceMapOnly===true?{...m,referenceMapOnly:true}:m;}
 if(descriptor.variantMembers){
  const scene=Object.hasOwn(guideRegionalSceneRefs,descriptor.variantRef)&&guideRegionalSceneRefs[descriptor.variantRef];
  if(scene){
   if(descriptor.section!==null||descriptor.kind!=='npcs'||descriptor.regionalScene!==descriptor.variantRef||scene.mode!=='alternate'||scene.area!==descriptor.area||scene.region!==descriptor.region||!guideRegionalSceneMatch(scene,descriptor.variantMembers,descriptor.id)||!descriptor.variantRef.endsWith('|'+descriptor.id))return null;
   const member=scene.members.find(m=>m[0]===String(section));
   const m=member&&guideRegionalSceneMarker(scene,member,section,markers,descriptor.variantMembers);
   return m?{...m,referenceMapOnly:true,guideVariantReference:true}:null;
  }
  const expected=guideVariantRefs[descriptor.variantRef];
  if(descriptor.section!==null||descriptor.kind!=='items'||!expected||expected.area!==descriptor.area||expected.region!==descriptor.region||!guideVariantMatch(expected,descriptor.variantMembers,descriptor.id))return null;
  const variant=expected.members.find(m=>m[0]===String(section));if(!variant)return null;
  const item=descriptor.variantMembers.find(m=>m.section===variant[0]&&m.key===variant[1]);
  const marker=guideObjectiveMarker(item,section,markers);
  return marker&&marker.x===variant[4]&&marker.z===variant[5]&&(variant[3]!=='interaction'||marker.type==='object'&&marker.referenceGift===true&&marker.graphics===variant[6]&&marker.referenceLabel==='Mother')?{...marker,referenceMapOnly:true,guideVariantReference:true}:null;
 }
 if(descriptor.sharedMembers){
  const members=descriptor.sharedMembers;
  const scene=Object.hasOwn(guideRegionalSceneRefs,descriptor.regionalScene)&&guideRegionalSceneRefs[descriptor.regionalScene];
  if(scene){
   if(descriptor.kind!=='npcs'||scene.mode!=='same'||scene.area!==descriptor.area||scene.region!==descriptor.region||!descriptor.regionalScene.endsWith('|'+descriptor.id)||descriptor.section!==scene.members[0][0]||!guideRegionalSceneMatch(scene,members,descriptor.id))return null;
   const hits=scene.members.map(m=>guideRegionalSceneMarker(scene,m,section,markers,members));
   return hits.every(Boolean)?hits[0]:null;
  }
  if(descriptor.regionalScene==='sinnoh-route210-psyduck'){
   if(descriptor.region!=='Sinnoh'||descriptor.area!=='Route 210'||descriptor.id!=='interaction:sinnoh:route-210:psyduck-roadblock'||descriptor.kind!=='npcs'||descriptor.section!=='362'||!Array.isArray(members)||members.length!==4)return null;
   const expected=[['o19',561,587],['o26',560,587],['o27',561,585],['o28',560,586]];
   const hits=expected.map(([key,x,z])=>{
    const q=members.filter(h=>h.key===key&&h.section==='362'&&h.script===1&&h.expected==='interaction'&&h.kind===descriptor.kind&&h.id===descriptor.id&&h.area===descriptor.area&&h.region===descriptor.region&&!h.sharedGuideTarget);
    const m=q.length===1&&guideObjectiveMarker(q[0],section,markers);
    return m&&m.type==='object'&&m.referenceNpc===true&&m.referenceMapOnly===true&&m.graphics===74&&m.x===x&&m.z===z?m:null;
   });
   return hits.every(Boolean)?hits[0]:null;
  }
  if(descriptor.regionalScene==='hoenn-route110-rival'){
   if(descriptor.region!=='Hoenn'||descriptor.area!=='Route 110'||descriptor.id!=='itemfinder'||descriptor.kind!=='items'||descriptor.section!=='0_25'||!Array.isArray(members)||members.length!==2)return null;
   const expected=[['object27',240],['object28',243]],hits=expected.map(([key,graphics])=>{
    const q=members.filter(h=>h.key===key&&h.section==='0_25'&&h.script==='unresolved'&&h.expected==='interaction'&&h.kind==='items'&&h.id==='itemfinder'&&h.area==='Route 110'&&h.region==='Hoenn');
    const m=q.length===1&&guideObjectiveMarker({...q[0],sharedMembers:undefined},section,markers);
    return m&&m.type==='object'&&m.referenceGift===true&&m.role==='Dynamic native object'&&m.graphics===graphics&&m.x===34&&m.z===54?m:null;
   });
   return hits.every(Boolean)?{x:34,z:54,referenceMapOnly:true,sharedGuideTarget:'hoenn-route110-rival'}:null;
  }
  if(!Array.isArray(members)||members.length!==3||new Set(members.map(m=>m.key)).size!==3)return null;
  const hits=members.map(member=>guideObjectiveMarker({...member,sharedMembers:undefined},section,markers));
  if(hits.some(m=>!m||m.sharedGuideTarget!==descriptor.sharedGuideTarget||m.type!=='actor'||!Number.isFinite(m.x)||!Number.isFinite(m.y)||m.x!==hits[0].x||m.y!==hits[0].y))return null;
  // Location only, deliberately not an arbitrary member's sprite.
  return {x:hits[0].x,y:hits[0].y,sharedGuideTarget:descriptor.sharedGuideTarget};
 }
 if(descriptor.key!==null&&markers.filter(m=>m?.key===descriptor.key).length!==1)return null;
 const hits=markers.filter(m=>{
  if(m.script!==descriptor.script)return false;
  if(descriptor.expected==='native-trainer')return m.type==='actor';
  if(m.key!==descriptor.key||m.referenceCandidate!==true||m.referenceArea!==undefined&&m.referenceArea!==descriptor.area||descriptor.region!=='Unova'&&m.referenceArea!==descriptor.area)return false;
  if(['item','hidden'].includes(descriptor.expected))return m.itemRefId===descriptor.id&&itemKind(m)===descriptor.expected;
  return m.referenceKind===descriptor.expected&&(descriptor.kind!=='trainers'||m.referenceTrainer===true)&&(descriptor.kind!=='npcs'||descriptor.region==='Unova'||(descriptor.giftNpcAlias===true?m.referenceGift===true&&m.referenceGiftNpcAliasId===descriptor.id:m.referenceNpc===true))&&(m.type==='actor'||m.type==='object'||m.type==='interactable'||m.type==='background');
 });
 return hits.length===1?(descriptor.giftNpcAlias===true?{...hits[0],referenceMapOnly:true}:hits[0]):null;
}
// Reusable farming references are scoped to named locations only. A native
// berry-tree actor is not proof of the current PokeMMO plot or crop; do not
// create plot IDs, coordinates, timers or character-access claims here.
const farmingAreaFacts=Object.freeze({"Unova":{"Mistralton City":["Community route and owner-reviewed layout report 72 plots near the airport; PikaMMO reports 77.","Community counts conflict; use the existing reviewed patch layout for tracking."],"Abundant Shrine":["Community planting route reports 84 plots; PikaMMO reports 36.","Count and exact layout remain disputed."]},"Hoenn":{"Route 104":["Community route reports two beds totaling 11 west of the bridge and north of the house; PikaMMO lists 9.","Exact current count disputed."],"Route 120":["Community route reports 10 near the eastern end before the path turns south; PikaMMO reports 12.","Exact current count disputed."],"Route 123":["Both community references report 12 near the fenced Berry Master house.","Community count agrees; current plot identity/access not independently checked."]},"Sinnoh":{"Floaroma Town":["The community route reports 2 near the wall north of the Pokémon Center; PikaMMO lists 4.","Exact current count disputed."],"Route 205":["The community route reports beds near the Floaroma approach, the river and the Eterna-side path. PikaMMO reports 12 in the area.","Individual beds and exact area boundary counts not independently checked."],"Fuego Ironworks":["Community route reports 4 plots north of the end of the river approach, near the Ironworks.","Area-level report only."],"Route 207":["Community route reports a bed of 4 west of the honey tree on the northward approach from Oreburgh.","Area-level report only; additional nearby plots may belong to Route 206."],"Route 206":["Community route reports two small beds in the approach under Cycling Road; PikaMMO groups routes rather than separating individual counts.","Exact current count and boundary assignment unverified."],"Route 211":["Community route reports 4 plots west of Celestic Town.","Area-level report only."],"Route 210":["Community route reports 4 on the northern approach near the bald trainer and 4 north of Solaceon; PikaMMO reports 8.","Community count agrees; exact plot identity unverified."],"Fight Area":["Both community references report 4 plots next to the Pokémon Center.","Community count agrees."],"Route 230":["Community route reports 4 plots near the water, partly obscured by trees.","Area-level report only."],"Route 225":["Community route reports 4 west of Survival Area, near the tree line.","Area-level report only."],"Route 229":["Community route reports 4 accessible plots beyond the trees north of Resort Area.","Do not count the separate reported unreachable Resort Area bed."],"Route 228":["Community route reports 4 after passing under the bridge and using the ramp and stairs.","Area-level report only."],"Route 222":["Community route includes the northern approach west of Sunyshore; PikaMMO groups this route with others.","No independent per-route count established."],"Route 215":["Community route reports two groups of 2; the second uses Cut.","Area-level report only."],"Route 214":["Community route reports 4 east of the first trainer south of Veilstone.","Area-level report only."],"Route 208":["Community route reports 4 near the house; PikaMMO lists 8.","Exact current count disputed."],"Route 212":["Community route reports 2 near the wealthy trainers, 2 beyond the water and 4 on the southern approach; PikaMMO lists 8.","Reported count agrees; exact geometry not verified."],"Route 209":["Community route reports two beds of 2, near the bridge and before the bicycle ramp.","Area-level report only."],"Solaceon Town":["Both community references list 4 near the Pokémon Center.","Community count agrees."],"Pastoria City":["Both community sources report 4 in the southern part of town.","Community count agrees."],"Route 213":["Community route reports 4 immediately east of Pastoria.","Area-level report only."],"Resort Area":["PikaMMO reports 2 plots; the other route guide reports the bed by the steps as unreachable.","Do not treat these as usable farm capacity."]}});
const farmingAreaSources=Object.freeze([
 'https://forums.pokemmo.com/index.php?%2Fprofile%2F444282-farbarbalu%2F=&%2Fprofile%2F444282-farbarbalu%2Fcontent%2F=&type=forums_topic_post',
 'https://www.pikammo.fr/Pokemmo/en/money/berries'
]);
function berryPlotReference(region,area){
 if(typeof region!=='string'||typeof area!=='string'||!Object.hasOwn(farmingAreaFacts,region)||!Object.hasOwn(farmingAreaFacts[region],area))return null;
 const [fact,certainty]=farmingAreaFacts[region][area];
 return {id:'farm-area-'+region.toLowerCase()+'-'+area.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:'Berry plots · source reports',kind:'Farming reference',note:fact+' '+certainty+' Current plot occupancy, exact tiles and crop state are unverified; use the Farming tracker for observed plots.',sources:[...farmingAreaSources],historical:false,scope:'Reported reusable berry farming area; not fixed item pickups or verified plot positions.'};
}
function berryMarkerReference(region,m,ref){
 if(m?.type!=='regional'||m.referenceCandidate===true||!ref||ref.region!==region||typeof ref.area!=='string'||typeof m.key!=='string'||typeof m.sectionId!=='string')return null;
 if(!(region==='Hoenn'&&m.role==='Berry tree'&&m.script==='unresolved'||region==='Sinnoh'&&m.role==='Berry interaction'&&m.script===2800))return null;
 const site=berryPlotReference(region,ref.area);
 return {siteListed:!!site,sources:site?.sources||[]};
}
function serviceStockData(npc){
 const v=npc?.sourceListedStock;
 if(typeof v?.source!=='string'||!/^https:\/\/pokemmo\.shoutwiki\.com\/w\/index\.php\?title=Pok%C3%A9mon_MART&oldid=\d+$/.test(v.source)||typeof v.sourceDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.sourceDate))return null;
 if(typeof v.category==='string'&&['Vanity','TM','Crafting'].includes(v.category)&&v.tiers===undefined)return v;
 if(!Array.isArray(v.tiers)||!v.tiers.length||v.category!==undefined)return null;
 const ids=new Set(),items=new Set();
 if(!v.tiers.every(t=>Number.isInteger(t.badges)&&t.badges>=0&&t.badges<=8&&!ids.has(t.badges)&&ids.add(t.badges)&&Array.isArray(t.items)&&t.items.length&&t.items.every(i=>typeof i==='string'&&i.trim()&&!items.has(i)&&items.add(i))))return null;
 return v;
}
function mount(parent,readJson,imageUrl=id=>'/api/unova-map/v122/image/'+id,onImageError=()=>{},region='Unova'){
 const el=(tag,t,p)=>{const n=document.createElement(tag);if(t)n.textContent=t;if(p)p.append(n);return n};
 const dialog=el('dialog','',parent);dialog.id='hostedNpcCard';dialog.setAttribute('aria-label','NPC card');dialog.style.cssText='width:min(460px,calc(100% - 24px));max-height:78dvh;border:1px solid #486473;border-radius:14px;padding:12px;background:#101f2a;color:#edf5f8;overflow:auto;overscroll-behavior:contain';
 const head=el('div','',dialog);head.style.cssText='display:flex;align-items:center;gap:10px;position:sticky;top:0;background:#101f2a;z-index:1;padding:5px 0';
 const portrait=el('img','',head);portrait.alt='';portrait.style.cssText='width:44px;height:44px;object-fit:contain;image-rendering:pixelated';
 const title=el('h2','NPC',head);title.style.cssText='font-size:19px;flex:1;margin:0';
 const close=el('button','×',head);close.setAttribute('aria-label','Close NPC card');close.onclick=()=>dialog.close();
 const body=el('div','',dialog);let seq=0,controller=null;
 // A queued close event from a previous opening must not cancel a reopened card.
 dialog.addEventListener('close',()=>{if(!dialog.open){seq++;controller?.abort();controller=null}});
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
 const referenceUrl=name=>region==='Unova'?'/api/unova-map/v122/npc-references?area='+encodeURIComponent(name):'/api/map-npc-references?'+new URLSearchParams({region,area:name});
 const loadReference=createReferenceLoader((name,signal)=>fetch(referenceUrl(name),{credentials:'same-origin',redirect:'error',signal}),readJson,32,region);
 function val(v){if(v==null)return 'Unknown';if(Array.isArray(v))return v.map(val).join(' · ');if(typeof v==='object')return Object.entries(v).map(([k,x])=>k+': '+val(x)).join(' · ');return String(v)}
 function note(p,t){if(t){const n=el('p',val(t),p);n.className='muted';return n}}
 function fact(p,k,v){if(v==null||v===''||Array.isArray(v)&&!v.length)return;const n=el('p','',p);el('strong',k+': ',n);n.append(val(v))}
 function source(p,s){const url=typeof s==='string'?s:s?.url;if(typeof url!=='string'||!/^https:\/\/[^\s]+$/i.test(url))return;const a=el('a','Source reference',p);a.href=url;a.target='_blank';a.rel='noopener noreferrer'}
 function roster(p,team){if(!Array.isArray(team)||!team.length){note(p,'Roster not established.');return}const grid=el('div','',p);grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px';for(const mon of team){const b=el('div','',grid);b.style.cssText='border:1px solid #334b59;border-radius:7px;padding:7px;min-width:0;overflow-wrap:anywhere';el('strong',mon.species||'Unknown Pokémon',b);note(b,mon.level!=null?'Lv '+mon.level:mon.levelRange?'Lv '+mon.levelRange.min+'–'+mon.levelRange.max:'Level unknown');fact(b,'Moves',mon.moves);fact(b,'Ability',mon.ability);fact(b,'Held item',mon.heldItem);fact(b,'Hidden Power',mon.hiddenPowerType)}}
 function reward(n){return Number.isInteger(n)?'¥'+n.toLocaleString('en-US'):'Unknown'}
 function trainer(p,t,ref){
  el('h3','Battle',p);fact(p,'Location',t.location||t.floor);fact(p,'Requirements',t.requires);fact(p,'Listed reward',reward(t.listedReward));fact(p,'Rematch',t.rematchListed===true?'Listed':t.rematchListed===false?'Not listed':'Unknown');note(p,t.teamStatus);note(p,t.rewardStatus);note(p,t.note||t.notes);
  const stages=[{...t,stage:'Initial / listed battle'},...(t.teamVariants||[]).map(v=>({...v,stage:'Starter: '+(v.starter||'unknown')+(v.opponent?' · '+v.opponent:'')})),...(t.conditionalStoryRosters||[]).map(v=>({...v,stage:v.stage||v.condition||v.label||'Conditional story roster'})),...(t.rematchStages||[])];
  const select=el('select','',p);select.setAttribute('aria-label','NPC battle stage');select.style.cssText='font:inherit;width:100%;max-width:100%;padding:7px;margin:4px 0';stages.forEach((st,i)=>{const o=el('option',val(st.stage||'Listed battle '+(i+1)),select);o.value=String(i)});select.hidden=stages.length===1;
  const stageBody=el('div','',p);const render=()=>{const st=stages[Number(select.value)||0];stageBody.replaceChildren();fact(stageBody,'Format',st.format);fact(stageBody,'Scaling',st.scaling||'Exact scaling not established');fact(stageBody,'Condition',st.condition||st.requirements||st.requires);if(st!==stages[0])fact(stageBody,'Listed reward',reward(st.listedReward));fact(stageBody,'Trainer items',st.trainerItems);note(stageBody,st.rotation);roster(stageBody,st.team);source(stageBody,st.source||t.source||ref.source)};select.onchange=render;render();
  if(t.historicalRosterReference){const d=el('details','',p);el('summary','Historical roster evidence',d);fact(d,'Listed species',t.historicalRosterReference.species);note(d,t.historicalRosterReference.verification);source(d,t.historicalRosterReference.source)}
 }
 function gift(p,g,ref){el('h3',(g.name||'Gift')+(g.quantity!=null?' × '+g.quantity:''),p);fact(p,'How to receive',g.location);fact(p,'Requirements',g.requires?.length?g.requires:g.requirementsUnknown?'Not established':null);fact(p,'Repeat',g.repeat);if(g.choiceGroup)note(p,'Choosing this reward excludes the other alternatives.');note(p,g.note);note(p,g.availabilityNote);source(p,g.source||ref.source)}
 function shop(p,s,showTitle=true){if(showTitle)el('h3',s.name||'Shop',p);fact(p,'Floor',s.floor);fact(p,'Badges required',s.badges);note(p,s.note);const grid=el('div','',p);grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;font-size:14px';for(const i of s.items||[]){const row=el('div',val(i),grid);row.style.cssText='padding:5px;border-bottom:1px solid #334b59'}if(showTitle)note(p,'Prices are shown only when present in reviewed data.')}
 function serviceStock(p,npc){
  const stock=serviceStockData(npc);if(!stock)return;
  el('h3','Source-listed shop reference',p);
  note(p,'PokeMMO Wiki · '+stock.sourceDate+'. Current inventory, exact counter and prices are not independently verified.');
  if(stock.category)fact(p,'Second vendor listed',stock.category);
  else for(const t of stock.tiers)shop(p,{name:'Poké Mart',badges:t.badges||undefined,items:t.items,note:t.badges?'Additional items at this badge tier.':'Base items listed.'},false);
  source(p,stock.source);
 }
 function trade(p,t,showSource=true){el('h3',t.name||'Trade',p);fact(p,'NPC',t.npc);fact(p,'Give',t.input);fact(p,'Required gender',t.gender);fact(p,'Receive',Array.isArray(t.outputs)&&t.outputs.length?t.outputs.map(o=>o.name+(o.quantity!=null?' × '+o.quantity:'')):(t.output||t.name||'Unknown')+(Number.isInteger(t.outputMinimumSourceListed)?' × '+t.outputMinimumSourceListed:''));fact(p,'Held item',t.held);fact(p,'Location',t.location);if(t.repeatable===true)fact(p,'Repeat','Source-listed repeatable');note(p,t.note);note(p,t.verifiedInGame?'Reviewed in game':'Current availability not independently verified.');if(showSource)source(p,t.source)}
 function item(p,i,ref){
  fact(p,'Location',i.location);fact(p,'Floor',i.floor);fact(p,'Quantity',i.quantity);fact(p,'Requirements',i.requires?.length?i.requires:i.requirementsUnknown?'Not established':null);fact(p,'Repeat',i.repeat);note(p,i.note);source(p,i.source||ref.source);
 }
 function paint(name,m,ref){
  body.replaceChildren();
  const kind=itemKind(m);
  if(kind){
   const match=regionalItemCandidate(m,ref);
   title.textContent=match?.name||m.nativeItemName||(kind==='hidden'?'Hidden item':'Item');
   note(body,kind==='hidden'?'Hidden item':/apricorn tree/i.test(m.role||'')?'Apricorn tree':'Visible pickup');
   if(match){note(body,'PokeMMO item reference matches the original map marker. Current tile placement is unverified.');item(body,match,ref);if(m.referenceCandidate){note(body,m.referenceEvidence);source(body,m.referenceSource)}}
   else note(body,'No exact PokeMMO item reference is linked to this marker yet.');
   return;
  }
  const berry=berryMarkerReference(region,m,ref);
  if(berry){
   title.textContent='Berry interaction';
   note(body,'Original map berry-tree reference. Exact current plot, crop and accessibility are unverified.');
   if(berry.siteListed){
    note(body,'This area is listed for reusable berry farming. If this is an active plot in PokeMMO, interact to plant in empty soil, water a growing plant, or harvest a mature crop. Record observed plots and crop state in the Farming tracker.');
    for(const url of berry.sources)source(body,url);
   }else note(body,'A reusable PokeMMO plot at this original marker has not been established.');
   return;
  }
  if(region!=='Unova'){
   const match=regionalCandidate(m.nativeTrainerName,ref),interaction=regionalInteractionCandidate(m,ref);
   title.textContent=interaction?.name||match?.name||'Interaction';
   if(interaction){
    note(body,'Interaction reference matched to this native marker. Current placement and behavior are unverified.');
    note(body,interaction.evidence);source(body,interaction.source);
    if(interaction.trainer)trainer(body,interaction.trainer,ref);
    for(const g of interaction.gifts)gift(body,g,ref);
    serviceStock(body,interaction);
    if(interaction.trade)trade(body,interaction.trade,interaction.trade.source!==interaction.source);
    (interaction.shops||[]).forEach((s,i)=>shop(body,s,i===0));
    if(interaction.npc&&!interaction.trade){fact(body,'Interaction',interaction.npc.role);fact(body,'Location',interaction.npc.location);note(body,interaction.npc.verification);serviceStock(body,interaction.npc);}
   }else if(match){
    note(body,'Trainer reference matched by name. Current placement and roster are unverified.');
    trainer(body,match,ref);
   }else note(body,'What happens here hasn’t been verified yet.');
   return;
  }
  const link=m.type==='actor'&&Number.isInteger(m.script)?ref?.scriptLinks?.[String(m.script)]:null;
  const explicit=m.type==='actor'&&m.referenceCandidate===true&&ref?.mapInteractionLinks?.[m.key]?.kind===m.referenceKind?ref.mapInteractionLinks[m.key]:null;
  const candidate=m.type==='actor'?(explicit||ref?.roleLinks?.[m.key]):null,role=candidate&&candidate.script===m.script?candidate:null;
  const roleTrainer=role===explicit&&m.referenceTrainer===true?role?.trainerId:null;
  const trainerId=link&&roleTrainer&&link!==roleTrainer?null:link||roleTrainer;
  const trainerHits=trainerId?(ref?.trainers||[]).filter(t=>t.id===trainerId):[],t=trainerHits.length===1?trainerHits[0]:null;
  const g=role?.kind==='gift'?ref.gifts.find(g=>g.id===role.id):null;
  const tr=role?.kind==='trade'?ref.trades.find(t=>t.id===role.id):null;
  const interaction=role?.kind==='interaction'?ref.npcs.find(n=>n.id===role.id):null;
  // A floor listing is not a contract with a particular counter.
  const shops=role?.kind==='shop'&&role.shopName?ref.shops.filter(s=>s.floor===role.floor&&s.name===role.shopName):[];
  const s=shops.length===1?shops[0]:null;
  title.textContent=t?.name||((g||tr||s||interaction)&&role.name)||(m.type==='actor'?'NPC':'Interaction');
  if(t||g||tr||s||interaction){
   note(body,t?'Trainer reference matched to this marker. Current placement and roster are unverified.':'Interaction reference matched to this native marker. Current placement and behavior are unverified.');
   if(role&&ref.mapInteractionLinks?.[m.key]===candidate){note(body,role.evidence);source(body,role.source)}
   if(t)trainer(body,t,ref);
   if(g)gift(body,g,ref);
   if(tr)trade(body,tr);
   if(s)shop(body,s);
   if(interaction){
    fact(body,'Interaction',interaction.role);fact(body,'Location',interaction.location);source(body,interaction.source||ref.source);serviceStock(body,interaction);
    for(const id of interaction.itemIds||[]){const gifts=ref.gifts.filter(g=>g.id===id);if(gifts.length===1)gift(body,gifts[0],ref)}
   }
  }else note(body,'What happens here hasn’t been verified yet.');
 }
 async function open(name,m){
  controller?.abort();const request=new AbortController();controller=request;
  const current=++seq;title.textContent=m.type==='actor'?'NPC':'Interaction';body.replaceChildren();note(body,'Loading interaction reference…');
  const src=region==='Unova'?(Number.isInteger(m.sprite)&&m.sprite>=0&&m.sprite<3000?imageUrl(m.sprite):null):
   (typeof m.portrait==='string'&&/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(m.portrait)?m.portrait:null);
  portrait.onerror=onImageError;portrait.hidden=!src;if(src)portrait.src=src;else portrait.removeAttribute('src');
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
  // No area reference lookup is needed for a native obstacle. Keep its popup
  // limited to the actual interaction; don't load unrelated town records.
  const field=fieldObstacleReference(region,m);
  if(field){
   title.textContent=field.name;body.replaceChildren();note(body,field.action);
   fact(body,'Field move',field.move);note(body,'Original map reference. The current PokeMMO tile, local unlock, restrictions and puzzle state are not verified.');
   controller=null;return;
  }
  const sign=nativeSignReference(region,m.sectionId,m);
  if(sign){
   title.textContent=sign.name;body.replaceChildren();note(body,sign.action);
   note(body,'Original map sign reference. Current PokeMMO wording, location and landmark availability are unverified.');source(body,sign.source);
   controller=null;return;
  }
  try{
   // Some visual subareas share a generic name (e.g. Bridge Gate). An exact
   // server-annotated actor may point to its canonical area, but never let a
   // generic gate name or an unrelated role identify a different character.
   const linkedArea=m.referenceCandidate===true&&typeof m.referenceArea==='string'&&((region==='Unova'&&m.type==='actor'&&m.referenceKind==='interaction')||(region!=='Unova'&&(m.type==='regional'||itemKind(m))))?m.referenceArea:null;
   let ref=await loadReference(linkedArea||name,request.signal);
   if(region==='Unova'&&linkedArea&&linkedArea!==name){
    const role=ref?.mapInteractionLinks?.[m.key];
    ref=role?.kind===m.referenceKind&&role.script===m.script?{...ref,scriptLinks:{},roleLinks:{}}:null;
   }
   if(current===seq&&dialog.open)paint(name,m,ref);
  }catch(e){if(!request.signal.aborted&&current===seq&&dialog.open){paint(name,m,null);note(body,'Reference data unavailable. Close and tap again to retry.')}}
  finally{if(controller===request)controller=null}
 }
 // A visible ball and hidden pickup can share one native tile. Keep both
 // choices in this existing modal instead of offsetting or hiding a marker.
 function choose(name,markers){
  const options=markers.filter(m=>m.referenceCandidate===true&&(itemKind(m)&&typeof m.nativeItemName==='string'||m.referenceSharedTilePhase===true&&m.referenceMapOnly===true&&(m.referenceNpc===true||m.referenceTrainer===true)&&m.referenceKind==='interaction'&&typeof m.label==='string'));
  if(options.length<2){if(options.length)void open(name,options[0]);return}
  ++seq;controller?.abort();controller=null;portrait.hidden=true;portrait.removeAttribute('src');
  title.textContent=options.some(m=>m.referenceSharedTilePhase===true)?'Interactions at this tile':'Items at this tile';body.replaceChildren();
  for(const m of options){
   const b=el('button',m.referenceSharedTilePhase===true?'Story encounter · '+m.label:(itemKind(m)==='hidden'?'Hidden item · ':'Visible pickup · ')+m.nativeItemName,body);
   b.style.cssText='display:block;width:100%;text-align:left;margin:6px 0;padding:9px';b.onclick=()=>void open(name,m);
  }
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 }
 return {open,choose,close:()=>{seq++;controller?.abort();controller=null;if(dialog.open)dialog.close()}};
}
if(typeof module==='object'&&module.exports)module.exports={createReferenceLoader,regionalCandidate,itemKind,fieldObstacleReference,nativeSignReference,regionalItemCandidate,regionalAreaName,regionalInteractionCandidate,serviceStockData,berryPlotReference,berryMarkerReference,parseGuideObjective,guideObjectiveDescriptor,guideObjectiveMarker,guideWarpMarker,guideRoomMatch,guideRoomAppearance,guideRoomAlternateAppearance,guideRoomTrigger,guideStoryLandmarkView,guideStoryLandmarkBack,trainerSignatureMatch,guideSameInteraction};
else root.V5MapNpcCard={mount,itemKind,fieldObstacleReference,nativeSignReference,regionalAreaName,berryPlotReference,berryMarkerReference,parseGuideObjective,guideObjectiveDescriptor,guideObjectiveMarker,guideWarpMarker,guideRoomMatch,guideRoomAppearance,guideRoomAlternateAppearance,guideRoomTrigger,guideStoryLandmarkView,guideStoryLandmarkBack,trainerSignatureMatch,guideSameInteraction};
})(globalThis);
