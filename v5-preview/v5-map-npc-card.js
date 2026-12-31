/* NPC cards: hosted references only; no client access or progress mutation. */
(function(root){
'use strict';
// Per-view bounded cache: static references, including known absent areas.
// Aborted, malformed and transient responses never enter the cache.
const mapAreaAliases=Object.freeze({Johto:Object.freeze({'Lighthouse':'Glitter Lighthouse','Radio Tower':'Goldenrod Radio Tower','Dragon’s Den':"Dragon's Den"}),Kanto:Object.freeze({'Rocket Hideout':'Rocket Game Corner','Diglett’s Cave':"Diglett's Cave"}),Hoenn:Object.freeze({'Altering Cave':'Altering Cave (Hoenn)'}),Sinnoh:Object.freeze({'Galactic HQ':'Team Galactic HQ','T.G. Eterna Building':'Eterna City','Ruin Maniac Cave':'Maniac Tunnel','Trainers’ School':'Jubilife City','Contest Hall':'Hearthome City','Vista Lighthouse':'Sunyshore City'})});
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
// Static sign and service identities live in a separate reviewed data module.
// Original landmark references are not current MMO dialogue or access proof.
const emptyLandmarks=Object.freeze({});
const landmarkData=typeof module==='object'&&module.exports?require('./v5-native-map-landmark-data.js'):(root.V5NativeMapLandmarkData||emptyLandmarks);
const {nativeSinnohSigns=emptyLandmarks,nativeSignRoles=emptyLandmarks,nativeGbaSigns=emptyLandmarks,nativeGbaServices=emptyLandmarks,nativeJohtoSigns=emptyLandmarks}=landmarkData;

function exactGbaBackground(records,region,section,m){
 if(!Object.hasOwn(records,region)||typeof section!=='string'||!/^\d+_\d+$/.test(section)||!m||!(m.type==='background'||m.type==='regional'&&m.nativeMarkerType==='background')||typeof m.key!=='string'||m.referenceCandidate===true||m.referenceTrainer||m.referenceNpc||m.referenceGift||m.referenceTrade||m.referenceShop||m.nativeTrainerName||m.nativeItemName||m.script!=='unresolved'||m.role!=='Background interaction — role unverified')return null;
 const r=records[region][section+':'+m.key];if(!r)return null;
 if(m.kind!==r[0]||m.x!==r[1]||m.z!==r[2])return null;
 return r;
}
function gbaSignReference(region,section,m){
 const r=exactGbaBackground(nativeGbaSigns,region,section,m);if(!r)return null;
 const [,,,kind,name,folder]=r;
 const action=kind==='tips'?'Read the trainer tip. The current PokeMMO tip text is not established.':kind==='direction'?'Read the original route sign. Its current directions are unverified; this is not a verified exit or walking path.':'Read the original '+name.toLowerCase()+'. Current wording and availability are unverified.';
 return {name,action,source:'https://github.com/pret/'+(region==='Kanto'?'pokefirered':'pokeemerald')+'/blob/master/data/maps/'+folder+'/map.json'};
}
function nativeServiceReference(region,section,m){
 const r=exactGbaBackground(nativeGbaServices,region,section,m);if(!r)return null;
 const [,,,kind,folder]=r;
 const source='https://github.com/pret/'+(region==='Kanto'?'pokefirered':'pokeemerald')+'/blob/master/data/maps/'+folder+'/map.json';
 const guide='https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/';
 if(kind==='vending')return {name:'Vending machine',action:region==='Kanto'?'Interact to buy drinks. Fresh Water, Soda Pop and Lemonade have been documented here; check the current menu for availability and price.':'Interact to buy drinks. Soda Pop and Lemonade have been reported here; check the current menu for availability and price.',source,gameSource:region==='Kanto'?guide:'https://forums.pokemmo.com/index.php?%2Fprofile%2F180079-reenby%2F=&%2Fprofile%2F180079-reenby%2Fcontent%2F=&type=forums_topic_post'};
 return {name:'Elevator controls',action:kind==='rocket'?'Use the floor selector after obtaining the Lift Key. Choose an available floor in the game.':'Use the floor selector to choose an available floor in the game.',source,gameSource:kind==='rocket'?'https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/':guide};
}
function johtoSignReference(section,m){
 if(typeof section!=='string'||!/^\d+$/.test(section)||!m||!(m.type==='background'||m.type==='regional'&&m.nativeMarkerType==='background')||typeof m.key!=='string'||m.referenceCandidate===true||m.referenceTrainer||m.referenceNpc||m.referenceGift||m.referenceTrade||m.referenceShop||m.nativeTrainerName||m.nativeItemName||m.role!=='Background interaction — role unverified')return null;
 const r=nativeJohtoSigns[section+':'+m.key];if(!r)return null;
 const [script,nativeType,x,z,kind,eventPath,scriptPath]=r;
 if(m.script!==script||m.native_type!==nativeType||m.x!==x||m.z!==z)return null;
 const name=kind==='direction'?'Directional signpost':kind==='tips'?'Trainer tips sign':kind==='map'?'Map signpost':'Landmark signboard';
 const action=kind==='direction'?'Read the original directional sign. Its current directions are unverified; this is not a verified exit or walking path.':kind==='tips'?'Read the original trainer tip. The current PokeMMO tip text is not established.':kind==='map'?'Read the original area map signpost.':'Read the original landmark signboard. Its current text is not established.';
 const base='https://github.com/pret/pokeheartgold/blob/master/';
 return {name,action,source:base+eventPath,scriptSource:base+scriptPath};
}
function nativeSignReference(region,section,m){
 if(region==='Johto')return johtoSignReference(section,m);
 if(region==='Kanto'||region==='Hoenn')return gbaSignReference(region,section,m);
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
 if(role==='Tidal collectible'&&m.referenceTideSite&&m.referenceCandidate===true&&m.referenceMapOnly===true&&m.referenceArea==='Shoal Cave'&&typeof m.nativeItemName==='string'&&['object','background'].includes(m.type))return 'item';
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
// Deliberately opt-in name/floor identity for individually reviewed source variants.
function reviewedTrainerIdentityMatch(trainers,id,identity){
 if(!Array.isArray(trainers)||typeof id!=='string'||typeof identity?.name!=='string'||!identity.name.trim()||!(identity.floor===null||typeof identity.floor==='string'))return false;
 const hits=trainers.filter(t=>t?.name===identity.name&&(t.floor??null)===identity.floor);
 return hits.length===1&&hits[0].id===id&&!hits[0].identityUnknown&&!hits[0].stageUnresolved&&trainers.filter(t=>t?.id===id).length===1;
}
// The same reviewed trainer actor may have a separately source-listed story
// dialogue. Preserve the trainer card and add only that exact role, not a new
// NPC marker, reward event, or area-wide context. No fuzzy name joins.
const trainerStoryAliases=Object.freeze({
 'hoenn:mauville-city|0_2:object5':['Hoenn','Mauville City','unresolved','npc:hoenn:mauville-city:wally-first','Wally','https://pokemmo.shoutwiki.com/w/index.php?title=Mauville_City&oldid=65225','interaction:hoenn:mauville-city:wally-gym-dialogue','Wally (Mauville Gym approach)','Story battle','https://www.youtube.com/watch?v=vc60oSpqryw&t=1197s'],
 'johto:goldenrod-radio-tower|189:o2':['Johto','Goldenrod Radio Tower',3,'npc:johto:goldenrod-radio-tower:executive-petrel-area','Executive Petrel','https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945','interaction:johto:goldenrod-radio-tower:petrel-basement-key','Petrel (Basement Key)','Story dialogue','https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945'],
 'johto:blackthorn-city|141:o0':['Johto','Blackthorn City',1,'npc:johto:blackthorn-city:gym-leader-clair','Gym Leader Clair','https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/','interaction:johto:blackthorn-city:clair-rising-badge-handoff','Clair (Rising Badge handoff)','Story dialogue','https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945']
});
function trainerStoryRole(m,ref,link,trainer){
 const key=ref.routeId+'|'+m.sectionId+':'+m.key;
 const spec=Object.hasOwn(trainerStoryAliases,key)?trainerStoryAliases[key]:null;
 if(!spec||m.referenceTrainer!==true||!trainer||link.npcId||link.giftIds.length||link.tradeId||link.shopName||!Array.isArray(ref.npcs))return null;
 const [region,area,script,trainerId,name,trainerSource,id,roleName,roleKind,roleSource]=spec;
 if(ref.region!==region||ref.area!==area||m.script!==script||link.trainerId!==trainerId||link.name!==name||link.source!==trainerSource||trainer.id!==trainerId||trainer.name!==name)return null;
 const rows=ref.npcs.filter(n=>n.id===id);
 if(rows.length!==1)return null;const n=rows[0];
 return n.name===roleName&&n.kind===roleKind&&n.source===roleSource&&typeof n.role==='string'&&n.role.trim()&&typeof n.location==='string'&&n.location.trim()&&Array.isArray(n.itemIds)&&n.itemIds.length===0?n:null;
}
// A single actor may start a documented uninterrupted battle sequence.
// Do not assign separate tile positions or infer a sequence from nearby trainers.
function reviewedTrainerSequence(m,ref,link){
 if(link.trainerSequenceId!=='hoenn-winstrate-family'||ref.routeId!=='hoenn:route-111'||ref.region!=='Hoenn'||ref.area!=='Route 111'||m.sectionId!=='0_26'||m.key!=='object0'||m.referenceTrainer!==true||m.script!=='unresolved'||link.name!=='Winstrate Victor'||link.trainerId!=='npc:hoenn:route-111:winstrate-victor'||!Array.isArray(ref.trainers))return null;
 const src='https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_111&oldid=69699';
 const names=['Victor','Victoria','Vivi','Vicky'];const rows=[];
 for(const name of names){
  const id='npc:hoenn:route-111:winstrate-'+name.toLowerCase(),identity={name:'Winstrate '+name,floor:'Winstrate House'};
  if(!reviewedTrainerIdentityMatch(ref.trainers,id,identity))return null;
  const row=ref.trainers.find(t=>t.id===id);
  if(row.source!==src)return null;
  rows.push(row);
 }
 return rows;
}
// Original Route 22 uses the same conditional actor for two distinct visits.
// The early and late encounters are alternatives in time, never a consecutive battle sequence.
function reviewedTrainerPhases(m,ref,link){
 if(link.trainerPhaseId!=='kanto-route22-rival'||ref.routeId!=='kanto:route-22'||ref.region!=='Kanto'||ref.area!=='Route 22'||m.sectionId!=='3_41'||m.key!=='object0'||m.referenceTrainer!==true||m.referenceMapOnly!==true||m.script!=='unresolved'||link.name!=='Rival Gary (Route 22)'||link.trainerId!=='npc:kanto:route-22:gary-early'||!Array.isArray(ref.trainers))return null;
 const rows=[];
 for(const [phase,name] of [['early','Rival Gary (optional)'],['late','Rival Gary (required)']]){
  const id='npc:kanto:route-22:gary-'+phase;
  if(!reviewedTrainerIdentityMatch(ref.trainers,id,{name,floor:null}))return null;
  const row=ref.trainers.find(t=>t.id===id);
  if(row.variantSource!=='https://pokemmo.shoutwiki.com/wiki/Gary'||!Array.isArray(row.teamVariants)||row.teamVariants.length!==3||new Set(row.teamVariants.map(v=>v.starter)).size!==3||!['Squirtle','Bulbasaur','Charmander'].every(starter=>row.teamVariants.some(v=>v.starter===starter)))return null;
  rows.push(row);
 }
 return rows;
}
function regionalInteractionCandidate(m,ref){
 if(m?.type!=='regional'||m.referenceCandidate!==true||m.referenceKind!=='interaction'||m.referenceArea!==ref?.area||typeof m.key!=='string'||typeof m.sectionId!=='string'||(!Number.isInteger(m.script)&&m.script!=='unresolved'))return null;
 const link=ref?.mapInteractionLinks?.[m.sectionId+':'+m.key];
 if(link?.kind!=='interaction'||link.script!==m.script||!Array.isArray(link.giftIds)||(!link.giftIds.length&&!link.trainerId&&!link.npcId&&!link.tradeId&&!link.shopName)||!Array.isArray(ref.gifts))return null;
 // Johto's shared League room identity must be carried from the verified
 // directory and exact native actor, not inferred by a generic trainer name
 // or by falling back to an area with the same display name.
 if(link.johtoFinaleReference===true||m.referenceJohtoFinale===true||johtoFinaleCardSlot(ref.region,m.sectionId,m.key)){
  const exact=johtoFinaleMapReference(ref.region,m.sectionId,m),trainer=johtoFinaleTrainerIdentity(ref,link.trainerId);
  if(!exact||trainer!==exact||m.johtoFinaleScope!==true||link.johtoFinaleReference!==true||link.name!==exact.name||link.source!==exact.source||link.giftIds.length||link.npcId||link.tradeId||link.shopName)return null;
 }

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
  if(link.reviewedTrainerIdentity&&!reviewedTrainerIdentityMatch(ref.trainers,link.trainerId,link.reviewedTrainerIdentity))return null;
 const storyRole=trainerStoryRole(m,ref,link,trainers[0]);
 const sequence=reviewedTrainerSequence(m,ref,link);
 const phases=reviewedTrainerPhases(m,ref,link);
 const {sourceListedStock,...scopedLink}=link;
 const directStock=m.referenceStock===true?serviceStockData({sourceListedStock}):null;
 return gifts.every(g=>g.length===1)?{...scopedLink,gifts:gifts.map(g=>g[0]),trainer:trainers[0],...(sequence?{trainerSequence:sequence}:{}),...(phases?{trainerPhases:phases}:{}),...(storyRole?{storyRole}:{}),...(npc?{npc}:{}),...(tradeRef?{trade:tradeRef}:{}),...(shops.length?{shops}:{}),...(directStock?{sourceListedStock:directStock}:{})}:null;
}
// Only explicitly reviewed native object groups may share one visual label.
function referenceObjectGroupKey(m){
 if(m?.type==='actor'&&m.referenceCandidate===true&&m.referenceTrainer===true&&m.referenceMapOnly===true&&m.referenceKind==='interaction'&&typeof m.referenceActorAliasGroup==='string'&&/^[a-z0-9-]{1,80}$/.test(m.referenceActorAliasGroup)&&Number.isInteger(m.sprite)&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&typeof m.label==='string'&&m.label.trim()&&typeof m.referenceSource==='string'&&m.referenceSource.trim())return JSON.stringify([m.referenceActorAliasGroup,m.referenceKind,m.label,m.referenceSource,m.sprite,m.x,m.y]);
 return m?.type==='interactable'&&m.referenceCandidate===true&&m.referenceMapOnly===true&&['gift','interaction'].includes(m.referenceKind)&&typeof m.referenceObjectGroup==='string'&&/^[a-z0-9-]{1,80}$/.test(m.referenceObjectGroup)&&Number.isInteger(m.script)&&typeof m.label==='string'&&m.label.trim()?JSON.stringify([m.referenceObjectGroup,m.referenceKind,m.script,m.label]):null;
}
// A Guide destination is a canonical objective in one exact area, not a
// fuzzy trainer name or floor hint. Multiple native candidates fail closed.
// Exact original crossing endpoints and their inverse doors from approved
// native metadata. These are reference destinations, not live access claims.
const guideCrossingRefs=Object.freeze({
 "johto:violet-city|handoff:johto:sprout-tower":{"section":"73","target":"110","area":"Violet City","region":"Johto","exitName":"Sprout Tower","goal":{"key":"w5","type":"warp","status":"linked","x":487,"z":228,"target":110,"arrival":[15,28],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":15,"z":28,"target":73,"arrival":[487,228],"target_warp":5,"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Violet City","targetLabel":"Sprout Tower · 1F","routeId":"johto:violet-city","sourceGroup":"Violet City","targetGroup":"Sprout Tower"},
 "johto:ecruteak-city|handoff:johto:burned-tower":{"section":"78","target":"7","area":"Ecruteak City","region":"Johto","exitName":"Burned Tower","goal":{"key":"w0","type":"warp","status":"linked","x":376,"z":149,"target":7,"arrival":[15,26],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":15,"z":26,"target":78,"arrival":[376,149],"target_warp":0,"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Ecruteak City","targetLabel":"Burned Tower · 1F","routeId":"johto:ecruteak-city","sourceGroup":"Ecruteak City","targetGroup":"Burned Tower"},
 "johto:goldenrod-city|handoff:johto:goldenrod-radio-tower":{"section":"76","target":"112","area":"Goldenrod City","region":"Johto","exitName":"Goldenrod Radio Tower","goal":{"key":"w7","type":"warp","status":"linked","x":342,"z":349,"target":112,"arrival":[2,14],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":2,"z":14,"target":76,"arrival":[342,349],"target_warp":7,"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Goldenrod City","targetLabel":"Radio Tower · 1F","routeId":"johto:goldenrod-city","sourceGroup":"Goldenrod City","targetGroup":"Radio Tower"},
 "hoenn:route-106|handoff:hoenn:granite-cave":{"section":"0_21","target":"24_7","area":"Route 106","region":"Hoenn","exitName":"Granite Cave","goal":{"key":"w0","type":"warp","status":"linked","x":48,"z":16,"target":"24_7","arrival":[37,12],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":37,"z":12,"target":"0_21","arrival":[48,16],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Route 106","targetLabel":"Granite Cave · 1F","routeId":"hoenn:route-106","sourceGroup":"Route 106","targetGroup":"Granite Cave"},
 "hoenn:sootopolis-city|handoff:hoenn:cave-of-origin":{"section":"0_7","target":"24_37","area":"Sootopolis City","region":"Hoenn","exitName":"Cave of Origin","goal":{"key":"w3","type":"warp","status":"linked","x":31,"z":16,"target":"24_37","arrival":[9,20],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":9,"z":20,"target":"0_7","arrival":[31,16],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Sootopolis City","targetLabel":"Cave of Origin · Entrance","routeId":"hoenn:sootopolis-city","sourceGroup":"Sootopolis City","targetGroup":"Cave of Origin"},
 "hoenn:cave-of-origin|handoff:hoenn:sootopolis-city":{"section":"24_37","target":"0_7","area":"Cave of Origin","region":"Hoenn","exitName":"Sootopolis City","goal":{"key":"w0","type":"warp","status":"linked","x":9,"z":20,"target":"0_7","arrival":[31,16],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":31,"z":16,"target":"24_37","arrival":[9,20],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Cave of Origin · Entrance","targetLabel":"Sootopolis City","routeId":"hoenn:cave-of-origin","sourceGroup":"Cave of Origin","targetGroup":"Sootopolis City"},
 "hoenn:lilycove-city|handoff:hoenn:aqua-hideout":{"section":"0_5","target":"24_23","area":"Lilycove City","region":"Hoenn","exitName":"Aqua Hideout","goal":{"key":"w6","type":"warp","status":"linked","x":70,"z":5,"target":"24_23","arrival":[13,27],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":13,"z":27,"target":"0_5","arrival":[70,5],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Lilycove City","targetLabel":"Aqua Hideout · 1F","routeId":"hoenn:lilycove-city","sourceGroup":"Lilycove City","targetGroup":"Aqua Hideout"},
 "hoenn:aqua-hideout|handoff:hoenn:lilycove-city":{"section":"24_23","target":"0_5","area":"Aqua Hideout","region":"Hoenn","exitName":"Lilycove City","goal":{"key":"w0","type":"warp","status":"linked","x":13,"z":27,"target":"0_5","arrival":[70,5],"strictReciprocal":true},"reciprocal":{"key":"w6","type":"warp","status":"linked","x":70,"z":5,"target":"24_23","arrival":[13,27],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Aqua Hideout · 1F","targetLabel":"Lilycove City","routeId":"hoenn:aqua-hideout","sourceGroup":"Aqua Hideout","targetGroup":"Lilycove City"},
 "johto:goldenrod-radio-tower|johto-radio-first-up-1":{"section":"112","target":"186","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 1F"},
 "johto:goldenrod-radio-tower|johto-radio-first-up-2":{"section":"186","target":"187","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":187,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":186,"arrival":[3,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 2F","priorExitId":"johto-radio-first-up-1","priorExit":{"section":"112","target":"186","sourceName":"Radio Tower · 1F","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1}}},
 "johto:goldenrod-radio-tower|johto-radio-first-up-3":{"section":"187","target":"188","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 4F","goal":{"key":"w1","type":"warp","status":"linked","x":12,"z":5,"target":188,"arrival":[12,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":12,"z":5,"target":187,"arrival":[12,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 3F","priorExitId":"johto-radio-first-up-2","priorExit":{"section":"186","target":"187","sourceName":"Radio Tower · 2F","exitName":"Radio Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":187,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":186,"arrival":[3,5],"strictReciprocal":true,"target_warp":1}}},
 "johto:goldenrod-radio-tower|johto-radio-first-up-4":{"section":"188","target":"189","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 5F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":189,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":188,"arrival":[3,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 4F","priorExitId":"johto-radio-first-up-3","priorExit":{"section":"187","target":"188","sourceName":"Radio Tower · 3F","exitName":"Radio Tower · 4F","goal":{"key":"w1","type":"warp","status":"linked","x":12,"z":5,"target":188,"arrival":[12,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":12,"z":5,"target":187,"arrival":[12,5],"strictReciprocal":true,"target_warp":1}}},
 "johto:goldenrod-tunnel|johto-tunnel-basement-stairs":{"section":"118","target":"201","area":"Goldenrod Tunnel","region":"Johto","exitName":"Goldenrod City · section 201","goal":{"key":"w5","type":"warp","status":"linked","x":25,"z":3,"target":201,"arrival":[27,4],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":27,"z":4,"target":118,"arrival":[25,3],"strictReciprocal":true,"target_warp":5},"referenceMapOnly":true,"routeId":"johto:goldenrod-tunnel","johtoTunnelPassage":true,"sourceName":"Goldenrod Tunnel 1F"},
 "johto:goldenrod-tunnel|johto-tunnel-warehouse-door":{"section":"201","target":"202","area":"Goldenrod Tunnel","region":"Johto","exitName":"Goldenrod City · Tunnel warehouse","goal":{"key":"w1","type":"warp","status":"linked","x":26,"z":14,"target":202,"arrival":[3,18],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":18,"target":201,"arrival":[26,14],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":true,"routeId":"johto:goldenrod-tunnel","johtoTunnelPassage":true,"sourceName":"Goldenrod City · section 201"},
 "johto:goldenrod-radio-tower|johto-radio-return-up-1":{"section":"112","target":"186","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 1F"},
 "johto:goldenrod-radio-tower|johto-radio-return-up-2":{"section":"186","target":"187","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":187,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":186,"arrival":[3,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 2F","priorExitId":"johto-radio-return-up-1","priorExit":{"section":"112","target":"186","sourceName":"Radio Tower · 1F","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1}}},
 "johto:goldenrod-radio-tower|johto-radio-return-east":{"section":"187","target":"188","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 4F","goal":{"key":"w2","type":"warp","status":"linked","x":19,"z":5,"target":188,"arrival":[19,5],"strictReciprocal":true,"target_warp":2},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":19,"z":5,"target":187,"arrival":[19,5],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 3F"},
 "johto:goldenrod-radio-tower|johto-radio-east-up-5":{"section":"188","target":"189","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 5F","goal":{"key":"w3","type":"warp","status":"linked","x":23,"z":5,"target":189,"arrival":[19,5],"strictReciprocal":true,"target_warp":2},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":19,"z":5,"target":188,"arrival":[23,5],"strictReciprocal":true,"target_warp":3},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 4F"},
 "johto:ice-path|johto-ice-first-ladder":{"section":"120","target":"237","area":"Ice Path","region":"Johto","exitName":"Ice Path · B1F","goal":{"key":"w2","type":"warp","status":"linked","x":55,"z":7,"target":237,"arrival":[6,21],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":6,"z":21,"target":120,"arrival":[55,7],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · 1F"},
 "johto:ice-path|johto-ice-boulder-ladder":{"section":"237","target":"238","area":"Ice Path","region":"Johto","exitName":"Ice Path · B2F","goal":{"key":"w2","type":"warp","status":"linked","x":25,"z":8,"target":238,"arrival":[26,11],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":26,"z":11,"target":237,"arrival":[25,8],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B1F"},
 "johto:ice-path|johto-ice-center-ladder":{"section":"238","target":"239","area":"Ice Path","region":"Johto","exitName":"Ice Path · B3F","goal":{"key":"w2","type":"warp","status":"linked","x":16,"z":17,"target":239,"arrival":[5,11],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":11,"target":238,"arrival":[16,17],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B2F"},
 "johto:ice-path|johto-ice-east-ladder":{"section":"239","target":"238","area":"Ice Path","region":"Johto","exitName":"Ice Path · B2F","goal":{"key":"w2","type":"warp","status":"linked","x":24,"z":12,"target":238,"arrival":[50,5],"strictReciprocal":true,"target_warp":3},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":50,"z":5,"target":239,"arrival":[24,12],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":false,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B3F","priorExitId":"johto-ice-center-ladder","priorExit":{"section":"238","target":"239","sourceName":"Ice Path · B2F","exitName":"Ice Path · B3F","goal":{"key":"w2","type":"warp","status":"linked","x":16,"z":17,"target":239,"arrival":[5,11],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":11,"target":238,"arrival":[16,17],"strictReciprocal":true,"target_warp":2}}},
 "johto:ice-path|johto-ice-return-b1":{"section":"238","target":"237","area":"Ice Path","region":"Johto","exitName":"Ice Path · B1F","goal":{"key":"w4","type":"warp","status":"linked","x":43,"z":22,"target":237,"arrival":[27,40],"strictReciprocal":true,"target_warp":3},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":27,"z":40,"target":238,"arrival":[43,22],"strictReciprocal":true,"target_warp":4},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B2F"},
 "johto:ice-path|johto-ice-final-ladder":{"section":"237","target":"120","area":"Ice Path","region":"Johto","exitName":"Ice Path · 1F","goal":{"key":"w4","type":"warp","status":"linked","x":6,"z":42,"target":120,"arrival":[55,20],"strictReciprocal":true,"target_warp":3},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":55,"z":20,"target":237,"arrival":[6,42],"strictReciprocal":true,"target_warp":4},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B1F"},
 "hoenn:victory-road|hoenn-vr-first-ladder":{"section":"24_43","target":"24_44","area":"Victory Road","region":"Hoenn","exitName":"Victory Road · B1F","goal":{"key":"w4","type":"warp","status":"linked","x":9,"z":14,"target":"24_44","arrival":[8,3],"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":8,"z":3,"target":"24_43","arrival":[9,14],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:victory-road","hoennVictoryPassage":true,"sourceName":"Victory Road · 1F"},
 "hoenn:victory-road|hoenn-vr-second-ladder":{"section":"24_44","target":"24_45","area":"Victory Road","region":"Hoenn","exitName":"Victory Road · B2F","goal":{"key":"w0","type":"warp","status":"linked","x":30,"z":25,"target":"24_45","arrival":[30,25],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":30,"z":25,"target":"24_44","arrival":[30,25],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:victory-road","hoennVictoryPassage":true,"sourceName":"Victory Road · B1F"},
 "hoenn:victory-road|hoenn-vr-final-ladder":{"section":"24_44","target":"24_43","area":"Victory Road","region":"Hoenn","exitName":"Victory Road · 1F","goal":{"key":"w5","type":"warp","status":"linked","x":20,"z":21,"target":"24_43","arrival":[21,32],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":21,"z":32,"target":"24_44","arrival":[20,21],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:victory-road","hoennVictoryPassage":true,"sourceName":"Victory Road · B1F"},
 "sinnoh:victory-road|sinnoh-vr-first-stairs":{"section":"244","target":"245","area":"Victory Road","region":"Sinnoh","exitName":"Victory Road · 2F","goal":{"key":"w0","type":"warp","status":"linked","x":4,"z":37,"target":245,"arrival":[20,16],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":20,"z":16,"target":244,"arrival":[4,37],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:victory-road","sinnohVictoryPassage":true,"sourceName":"Victory Road · 1F"},
 "sinnoh:victory-road|sinnoh-vr-boulder-stairs":{"section":"245","target":"244","area":"Victory Road","region":"Sinnoh","exitName":"Victory Road · 1F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":26,"target":244,"arrival":[7,47],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":7,"z":47,"target":245,"arrival":[23,26],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:victory-road","sinnohVictoryPassage":true,"sourceName":"Victory Road · 2F"},
 "sinnoh:victory-road|sinnoh-vr-waterfall-stairs":{"section":"246","target":"244","area":"Victory Road","region":"Sinnoh","exitName":"Victory Road · 1F","goal":{"key":"w2","type":"warp","status":"linked","x":3,"z":22,"target":244,"arrival":[41,24],"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":41,"z":24,"target":246,"arrival":[3,22],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:victory-road","sinnohVictoryPassage":true,"sourceName":"Victory Road · B1F"},

 "kanto:pokemon-mansion|mansion-main-stairs":{"section":"1_59","target":"1_60","area":"Pokémon Mansion","region":"Kanto","exitName":"Pokémon Mansion · 2F","goal":{"key":"w3","type":"warp","status":"linked","x":10,"z":13,"target":"1_60","arrival":[6,14],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":6,"z":14,"target":"1_59","arrival":[10,13],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"kanto:pokemon-mansion","mansionPassage":true,"sourceName":"Pokémon Mansion · 1F","entry":{"key":"w1","type":"warp","status":"linked","x":8,"z":33,"target":"3_8","arrival":[8,3],"strictReciprocal":true},"entryReciprocal":{"key":"w0","type":"warp","status":"linked","x":8,"z":3,"target":"1_59","arrival":[8,33],"strictReciprocal":true}},
 "kanto:pokemon-mansion|mansion-north-stairs":{"section":"1_60","target":"1_61","area":"Pokémon Mansion","region":"Kanto","exitName":"Pokémon Mansion · 3F","goal":{"key":"w0","type":"warp","status":"linked","x":9,"z":3,"target":"1_61","arrival":[8,3],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":8,"z":3,"target":"1_60","arrival":[9,3],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"kanto:pokemon-mansion","mansionPassage":true,"sourceName":"Pokémon Mansion · 2F","priorExitId":"mansion-main-stairs","priorExit":{"section":"1_59","target":"1_60","sourceName":"Pokémon Mansion · 1F","exitName":"Pokémon Mansion · 2F","goal":{"key":"w3","type":"warp","status":"linked","x":10,"z":13,"target":"1_60","arrival":[6,14],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":6,"z":14,"target":"1_59","arrival":[10,13],"strictReciprocal":true}}},
 "kanto:pokemon-mansion|mansion-basement-stairs":{"section":"1_59","target":"1_62","area":"Pokémon Mansion","region":"Kanto","exitName":"Pokémon Mansion · B1F","goal":{"key":"w4","type":"warp","status":"linked","x":25,"z":27,"target":"1_62","arrival":[34,29],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":34,"z":29,"target":"1_59","arrival":[25,27],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:pokemon-mansion","mansionPassage":true,"sourceName":"Pokémon Mansion · 1F"},
 "kanto:victory-road|victory-road-first-ladder":{"section":"1_39","target":"1_40","area":"Victory Road","region":"Kanto","exitName":"Victory Road · 2F","goal":{"key":"w0","type":"warp","status":"linked","x":3,"z":2,"target":"1_40","arrival":[1,9],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":1,"z":9,"target":"1_39","arrival":[3,2],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:victory-road","kantoVictoryPassage":true,"sourceName":"Victory Road · 1F"},
 "kanto:victory-road|victory-road-second-ladder":{"section":"1_40","target":"1_41","area":"Victory Road","region":"Kanto","exitName":"Victory Road · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":3,"target":"1_41","arrival":[5,2],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":2,"target":"1_40","arrival":[3,3],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:victory-road","kantoVictoryPassage":true,"sourceName":"Victory Road · 2F"},
 "kanto:victory-road|victory-road-return-ladder":{"section":"1_40","target":"1_41","area":"Victory Road","region":"Kanto","exitName":"Victory Road · 3F","goal":{"key":"w2","type":"warp","status":"linked","x":34,"z":9,"target":"1_41","arrival":[34,9],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":34,"z":9,"target":"1_40","arrival":[34,9],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:victory-road","kantoVictoryPassage":true,"sourceName":"Victory Road · 2F"},
 "kanto:victory-road|victory-road-final-ladder":{"section":"1_41","target":"1_40","area":"Victory Road","region":"Kanto","exitName":"Victory Road · 2F","goal":{"key":"w2","type":"warp","status":"linked","x":37,"z":10,"target":"1_40","arrival":[38,9],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":38,"z":9,"target":"1_41","arrival":[37,10],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:victory-road","kantoVictoryPassage":true,"sourceName":"Victory Road · 3F"},
 "kanto:silph-co|silph-card-panel-out":{"section":"1_51","target":"1_55","area":"Silph Co.","region":"Kanto","exitName":"Silph Co. · 9F","goal":{"key":"w3","type":"warp","status":"linked","x":10,"z":20,"target":"1_55","arrival":[22,18],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":22,"z":18,"target":"1_51","arrival":[10,20],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:silph-co","silphPassage":true,"sourceName":"Silph Co. · 5F"},
 "kanto:silph-co|silph-card-panel-back":{"section":"1_55","target":"1_51","area":"Silph Co.","region":"Kanto","exitName":"Silph Co. · 5F","goal":{"key":"w1","type":"warp","status":"linked","x":22,"z":18,"target":"1_51","arrival":[10,20],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":10,"z":20,"target":"1_55","arrival":[22,18],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:silph-co","silphPassage":true,"sourceName":"Silph Co. · 9F"},
 "kanto:silph-co|silph-card-exit-panel":{"section":"1_51","target":"1_55","area":"Silph Co.","region":"Kanto","exitName":"Silph Co. · 9F","goal":{"key":"w3","type":"warp","status":"linked","x":10,"z":20,"target":"1_55","arrival":[22,18],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":22,"z":18,"target":"1_51","arrival":[10,20],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"kanto:silph-co","silphPassage":true,"sourceName":"Silph Co. · 5F"},
 "kanto:silph-co|silph-card-return-panel":{"section":"1_55","target":"1_51","area":"Silph Co.","region":"Kanto","exitName":"Silph Co. · 5F","goal":{"key":"w1","type":"warp","status":"linked","x":22,"z":18,"target":"1_51","arrival":[10,20],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":10,"z":20,"target":"1_55","arrival":[22,18],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:silph-co","silphPassage":true,"sourceName":"Silph Co. · 9F"},
 "kanto:silph-co|silph-rival-panel":{"section":"1_49","target":"1_53","area":"Silph Co.","region":"Kanto","exitName":"Silph Co. · 7F","goal":{"key":"w2","type":"warp","status":"linked","x":13,"z":14,"target":"1_53","arrival":[5,4],"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":5,"z":4,"target":"1_49","arrival":[13,14],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:silph-co","silphPassage":true,"sourceName":"Silph Co. · 3F"},
 "kanto:silph-co|silph-boardroom-panel":{"section":"1_53","target":"1_57","area":"Silph Co.","region":"Kanto","exitName":"Silph Co. · 11F","goal":{"key":"w1","type":"warp","status":"linked","x":5,"z":8,"target":"1_57","arrival":[2,5],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":2,"z":5,"target":"1_53","arrival":[5,8],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"kanto:silph-co","silphPassage":true,"sourceName":"Silph Co. · 7F"},
 "hoenn:magma-hideout|magma-hideout-first-door":{"section":"24_86","target":"24_87","area":"Magma Hideout","region":"Hoenn","exitName":"Magma Hideout · 2F room 1","goal":{"key":"w1","type":"warp","status":"linked","x":25,"z":34,"target":"24_87","arrival":[8,2],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":8,"z":2,"target":"24_86","arrival":[25,34],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:magma-hideout","magmaHideoutPassage":true,"sourceName":"Magma Hideout · 1F"},
 "hoenn:magma-hideout|magma-hideout-second-door":{"section":"24_87","target":"24_89","area":"Magma Hideout","region":"Hoenn","exitName":"Magma Hideout · 3F room 1","goal":{"key":"w2","type":"warp","status":"linked","x":17,"z":33,"target":"24_89","arrival":[23,3],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":23,"z":3,"target":"24_87","arrival":[17,33],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:magma-hideout","magmaHideoutPassage":true,"sourceName":"Magma Hideout · 2F room 1"},
 "hoenn:magma-hideout|magma-hideout-maxie-door":{"section":"24_89","target":"24_91","area":"Magma Hideout","region":"Hoenn","exitName":"Magma Hideout · 4F","goal":{"key":"w0","type":"warp","status":"linked","x":7,"z":21,"target":"24_91","arrival":[46,7],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":46,"z":7,"target":"24_89","arrival":[7,21],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:magma-hideout","magmaHideoutPassage":true,"sourceName":"Magma Hideout · 3F room 1"},
 "sinnoh:galactic-warehouse|warehouse-east-stairs":{"section":"310","target":"309","area":"Galactic Warehouse","region":"Sinnoh","exitName":"Galactic HQ · B1F","goal":{"key":"w1","type":"warp","status":"linked","x":81,"z":3,"target":"309","arrival":[3,7],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":3,"z":7,"target":"310","arrival":[81,3],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:galactic-warehouse","galacticHqPassage":true,"sourceName":"Galactic HQ · B2F"},
 "sinnoh:galactic-warehouse|warehouse-up-b1f":{"section":"309","target":"305","area":"Galactic Warehouse","region":"Sinnoh","exitName":"Galactic HQ · 1F","goal":{"key":"w0","type":"warp","status":"linked","x":11,"z":3,"target":"305","arrival":[46,3],"strictReciprocal":true},"reciprocal":{"key":"w7","type":"warp","status":"linked","x":46,"z":3,"target":"309","arrival":[11,3],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"sinnoh:galactic-warehouse","galacticHqPassage":true,"sourceName":"Galactic HQ · B1F","priorExitId":"warehouse-east-stairs","priorExit":{"section":"310","target":"309","sourceName":"Galactic HQ · B2F","exitName":"Galactic HQ · B1F","goal":{"key":"w1","type":"warp","status":"linked","x":81,"z":3,"target":"309","arrival":[3,7],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":3,"z":7,"target":"310","arrival":[81,3],"strictReciprocal":true}}},
 "sinnoh:galactic-warehouse|warehouse-west-panel":{"section":"305","target":"305","area":"Galactic Warehouse","region":"Sinnoh","exitName":"Galactic HQ · 1F","goal":{"key":"w10","type":"warp","status":"linked","x":39,"z":3,"target":"305","arrival":[32,3],"strictReciprocal":true},"reciprocal":{"key":"w11","type":"warp","status":"linked","x":32,"z":3,"target":"305","arrival":[39,3],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"sinnoh:galactic-warehouse","galacticHqPassage":true,"sourceName":"Galactic HQ · 1F","priorExitId":"warehouse-up-b1f","priorExit":{"section":"309","target":"305","sourceName":"Galactic HQ · B1F","exitName":"Galactic HQ · 1F","goal":{"key":"w0","type":"warp","status":"linked","x":11,"z":3,"target":"305","arrival":[46,3],"strictReciprocal":true},"reciprocal":{"key":"w7","type":"warp","status":"linked","x":46,"z":3,"target":"309","arrival":[11,3],"strictReciprocal":true}}},
 "sinnoh:galactic-warehouse|warehouse-next-panel":{"section":"305","target":"305","area":"Galactic Warehouse","region":"Sinnoh","exitName":"Galactic HQ · 1F","goal":{"key":"w12","type":"warp","status":"linked","x":36,"z":8,"target":"305","arrival":[1,8],"strictReciprocal":true},"reciprocal":{"key":"w13","type":"warp","status":"linked","x":1,"z":8,"target":"305","arrival":[36,8],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"sinnoh:galactic-warehouse","galacticHqPassage":true,"sourceName":"Galactic HQ · 1F","priorExitId":"warehouse-west-panel","priorExit":{"section":"305","target":"305","sourceName":"Galactic HQ · 1F","exitName":"Galactic HQ · 1F","goal":{"key":"w10","type":"warp","status":"linked","x":39,"z":3,"target":"305","arrival":[32,3],"strictReciprocal":true},"reciprocal":{"key":"w11","type":"warp","status":"linked","x":32,"z":3,"target":"305","arrival":[39,3],"strictReciprocal":true}}},
 "sinnoh:galactic-warehouse|warehouse-up-1f":{"section":"305","target":"306","area":"Galactic Warehouse","region":"Sinnoh","exitName":"Galactic HQ · 2F","goal":{"key":"w3","type":"warp","status":"linked","x":4,"z":3,"target":"306","arrival":[7,3],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":7,"z":3,"target":"305","arrival":[4,3],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"sinnoh:galactic-warehouse","galacticHqPassage":true,"sourceName":"Galactic HQ · 1F","priorExitId":"warehouse-next-panel","priorExit":{"section":"305","target":"305","sourceName":"Galactic HQ · 1F","exitName":"Galactic HQ · 1F","goal":{"key":"w12","type":"warp","status":"linked","x":36,"z":8,"target":"305","arrival":[1,8],"strictReciprocal":true},"reciprocal":{"key":"w13","type":"warp","status":"linked","x":1,"z":8,"target":"305","arrival":[36,8],"strictReciprocal":true}}},
 "sinnoh:galactic-warehouse|warehouse-2f-west-panel":{"section":"306","target":"306","area":"Galactic Warehouse","region":"Sinnoh","exitName":"Galactic HQ · 2F","goal":{"key":"w5","type":"warp","status":"linked","x":1,"z":3,"target":"306","arrival":[17,5],"strictReciprocal":true},"reciprocal":{"key":"w6","type":"warp","status":"linked","x":17,"z":5,"target":"306","arrival":[1,3],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"sinnoh:galactic-warehouse","galacticHqPassage":true,"sourceName":"Galactic HQ · 2F","priorExitId":"warehouse-up-1f","priorExit":{"section":"305","target":"306","sourceName":"Galactic HQ · 1F","exitName":"Galactic HQ · 2F","goal":{"key":"w3","type":"warp","status":"linked","x":4,"z":3,"target":"306","arrival":[7,3],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":7,"z":3,"target":"305","arrival":[4,3],"strictReciprocal":true}}},
 "sinnoh:galactic-warehouse|warehouse-down-2f":{"section":"306","target":"305","area":"Galactic Warehouse","region":"Sinnoh","exitName":"Galactic HQ · 1F","goal":{"key":"w1","type":"warp","status":"linked","x":24,"z":3,"target":"305","arrival":[27,3],"strictReciprocal":true},"reciprocal":{"key":"w5","type":"warp","status":"linked","x":27,"z":3,"target":"306","arrival":[24,3],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"sinnoh:galactic-warehouse","galacticHqPassage":true,"sourceName":"Galactic HQ · 2F","priorExitId":"warehouse-2f-west-panel","priorExit":{"section":"306","target":"306","sourceName":"Galactic HQ · 2F","exitName":"Galactic HQ · 2F","goal":{"key":"w5","type":"warp","status":"linked","x":1,"z":3,"target":"306","arrival":[17,5],"strictReciprocal":true},"reciprocal":{"key":"w6","type":"warp","status":"linked","x":17,"z":5,"target":"306","arrival":[1,3],"strictReciprocal":true}}},
 "sinnoh:galactic-warehouse|warehouse-down-to-key":{"section":"305","target":"310","area":"Galactic Warehouse","region":"Sinnoh","exitName":"Galactic HQ · B2F","goal":{"key":"w6","type":"warp","status":"linked","x":11,"z":3,"target":"310","arrival":[50,3],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":50,"z":3,"target":"305","arrival":[11,3],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"sinnoh:galactic-warehouse","galacticHqPassage":true,"sourceName":"Galactic HQ · 1F","priorExitId":"warehouse-down-2f","priorExit":{"section":"306","target":"305","sourceName":"Galactic HQ · 2F","exitName":"Galactic HQ · 1F","goal":{"key":"w1","type":"warp","status":"linked","x":24,"z":3,"target":"305","arrival":[27,3],"strictReciprocal":true},"reciprocal":{"key":"w5","type":"warp","status":"linked","x":27,"z":3,"target":"306","arrival":[24,3],"strictReciprocal":true}}},
 "sinnoh:team-galactic-hq|hq-enter-2f":{"section":"305","target":"306","area":"Team Galactic HQ","region":"Sinnoh","exitName":"Galactic HQ · 2F","goal":{"key":"w4","type":"warp","status":"linked","x":19,"z":14,"target":"306","arrival":[10,11],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":10,"z":11,"target":"305","arrival":[19,14],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:team-galactic-hq","galacticHqPassage":true,"sourceName":"Galactic HQ · 1F"},
 "sinnoh:team-galactic-hq|hq-meeting-panel":{"section":"306","target":"569","area":"Team Galactic HQ","region":"Sinnoh","exitName":"Galactic HQ · Hall","goal":{"key":"w10","type":"warp","status":"linked","x":29,"z":13,"target":"569","arrival":[24,6],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":24,"z":6,"target":"306","arrival":[29,13],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:team-galactic-hq","galacticHqPassage":true,"sourceName":"Galactic HQ · 2F"},
 "sinnoh:team-galactic-hq|hq-hall-west-panel":{"section":"569","target":"306","area":"Team Galactic HQ","region":"Sinnoh","exitName":"Galactic HQ · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":1,"z":12,"target":"306","arrival":[52,6],"strictReciprocal":true},"reciprocal":{"key":"w9","type":"warp","status":"linked","x":52,"z":6,"target":"569","arrival":[1,12],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:team-galactic-hq","galacticHqPassage":true,"sourceName":"Galactic HQ · Hall"},
 "sinnoh:team-galactic-hq|hq-rest-room-stairs":{"section":"306","target":"307","area":"Team Galactic HQ","region":"Sinnoh","exitName":"Galactic HQ · 3F","goal":{"key":"w4","type":"warp","status":"linked","x":50,"z":3,"target":"307","arrival":[47,3],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":47,"z":3,"target":"306","arrival":[50,3],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"sinnoh:team-galactic-hq","galacticHqPassage":true,"sourceName":"Galactic HQ · 2F","priorExitId":"hq-hall-west-panel","priorExit":{"section":"569","target":"306","sourceName":"Galactic HQ · Hall","exitName":"Galactic HQ · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":1,"z":12,"target":"306","arrival":[52,6],"strictReciprocal":true},"reciprocal":{"key":"w9","type":"warp","status":"linked","x":52,"z":6,"target":"569","arrival":[1,12],"strictReciprocal":true}}},
 "sinnoh:team-galactic-hq|hq-3f-west-panel":{"section":"307","target":"307","area":"Team Galactic HQ","region":"Sinnoh","exitName":"Galactic HQ · 3F","goal":{"key":"w4","type":"warp","status":"linked","x":15,"z":13,"target":"307","arrival":[6,14],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":6,"z":14,"target":"307","arrival":[15,13],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:team-galactic-hq","galacticHqPassage":true,"sourceName":"Galactic HQ · 3F"},
 "sinnoh:team-galactic-hq|hq-cyrus-stairs":{"section":"307","target":"308","area":"Team Galactic HQ","region":"Sinnoh","exitName":"Galactic HQ · 4F","goal":{"key":"w2","type":"warp","status":"linked","x":10,"z":11,"target":"308","arrival":[3,15],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":15,"target":"307","arrival":[10,11],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"sinnoh:team-galactic-hq","galacticHqPassage":true,"sourceName":"Galactic HQ · 3F","priorExitId":"hq-3f-west-panel","priorExit":{"section":"307","target":"307","sourceName":"Galactic HQ · 3F","exitName":"Galactic HQ · 3F","goal":{"key":"w4","type":"warp","status":"linked","x":15,"z":13,"target":"307","arrival":[6,14],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":6,"z":14,"target":"307","arrival":[15,13],"strictReciprocal":true}}},
 "sinnoh:team-galactic-hq|hq-lab-panel":{"section":"308","target":"497","area":"Team Galactic HQ","region":"Sinnoh","exitName":"Galactic HQ · laboratory","goal":{"key":"w1","type":"warp","status":"linked","x":22,"z":3,"target":"497","arrival":[1,11],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":1,"z":11,"target":"308","arrival":[22,3],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:team-galactic-hq","galacticHqPassage":true,"sourceName":"Galactic HQ · 4F"},
 "sinnoh:team-galactic-hq|hq-control-room-door":{"section":"497","target":"494","area":"Team Galactic HQ","region":"Sinnoh","exitName":"Galactic HQ · Control room","goal":{"key":"w1","type":"warp","status":"linked","x":36,"z":2,"target":"494","arrival":[8,13],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":8,"z":13,"target":"497","arrival":[36,2],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:team-galactic-hq","galacticHqPassage":true,"sourceName":"Galactic HQ · laboratory"},
 "johto:bell-tower|bell-tower-up-1f":{"section":"111","target":"332","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":9,"z":8,"target":332,"arrival":[9,8],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":9,"z":8,"target":111,"arrival":[9,8],"target_warp":1,"strictReciprocal":true},"referenceMapOnly":true,"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 1F"},
 "johto:bell-tower|bell-tower-up-2f":{"section":"332","target":"333","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":15,"z":25,"target":333,"arrival":[15,25],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":15,"z":25,"target":332,"arrival":[15,25],"target_warp":1,"strictReciprocal":true},"priorExitId":"bell-tower-up-1f","priorExit":{"section":"111","target":"332","exitName":"Bell Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":9,"z":8,"target":332,"arrival":[9,8],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":9,"z":8,"target":111,"arrival":[9,8],"target_warp":1,"strictReciprocal":true},"sourceName":"Bell Tower · 1F"},"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 2F"},
 "johto:bell-tower|bell-tower-up-3f":{"section":"333","target":"334","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 4F","goal":{"key":"w1","type":"warp","status":"linked","x":24,"z":8,"target":334,"arrival":[24,8],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":24,"z":8,"target":333,"arrival":[24,8],"target_warp":1,"strictReciprocal":true},"referenceMapOnly":true,"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 3F"},
 "johto:bell-tower|bell-tower-up-4f":{"section":"334","target":"335","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 5F","goal":{"key":"w1","type":"warp","status":"linked","x":6,"z":8,"target":335,"arrival":[6,8],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":6,"z":8,"target":334,"arrival":[6,8],"target_warp":1,"strictReciprocal":true},"referenceMapOnly":true,"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 4F"},
 "johto:bell-tower|bell-tower-up-5f":{"section":"335","target":"336","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 6F","goal":{"key":"w3","type":"warp","status":"linked","x":13,"z":25,"target":336,"arrival":[13,25],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":13,"z":25,"target":335,"arrival":[13,25],"target_warp":3,"strictReciprocal":true},"referenceMapOnly":true,"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 5F"},
 "johto:bell-tower|bell-tower-up-6f":{"section":"336","target":"337","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 7F","goal":{"key":"w1","type":"warp","status":"linked","x":6,"z":19,"target":337,"arrival":[6,19],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":6,"z":19,"target":336,"arrival":[6,19],"target_warp":1,"strictReciprocal":true},"referenceMapOnly":true,"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 6F"},
 "johto:bell-tower|bell-tower-up-7f":{"section":"337","target":"338","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 8F","goal":{"key":"w1","type":"warp","status":"linked","x":15,"z":26,"target":338,"arrival":[7,12],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":7,"z":12,"target":337,"arrival":[15,26],"target_warp":1,"strictReciprocal":true},"referenceMapOnly":true,"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 7F"},
 "johto:bell-tower|bell-tower-8f-south-panel":{"section":"338","target":"339","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 9F","goal":{"key":"w1","type":"warp","status":"linked","x":7,"z":20,"target":339,"arrival":[20,7],"target_warp":1,"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":20,"z":7,"target":338,"arrival":[7,20],"target_warp":1,"strictReciprocal":true},"referenceMapOnly":true,"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 8F"},
 "johto:bell-tower|bell-tower-9f-west-panel":{"section":"339","target":"338","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 8F","goal":{"key":"w0","type":"warp","status":"linked","x":6,"z":12,"target":338,"arrival":[23,17],"target_warp":4,"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":23,"z":17,"target":339,"arrival":[6,12],"target_warp":0,"strictReciprocal":true},"priorExitId":"bell-tower-8f-south-panel","priorExit":{"section":"338","target":"339","exitName":"Bell Tower · 9F","goal":{"key":"w1","type":"warp","status":"linked","x":7,"z":20,"target":339,"arrival":[20,7],"target_warp":1,"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":20,"z":7,"target":338,"arrival":[7,20],"target_warp":1,"strictReciprocal":true},"sourceName":"Bell Tower · 8F"},"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 9F"},
 "johto:bell-tower|bell-tower-8f-central-panel":{"section":"338","target":"339","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 9F","goal":{"key":"w2","type":"warp","status":"linked","x":16,"z":9,"target":339,"arrival":[18,15],"target_warp":2,"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":18,"z":15,"target":338,"arrival":[16,9],"target_warp":2,"strictReciprocal":true},"referenceMapOnly":true,"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 8F"},
 "johto:bell-tower|bell-tower-up-9f":{"section":"339","target":"341","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · 10F","goal":{"key":"w6","type":"warp","status":"linked","x":12,"z":17,"target":341,"arrival":[11,17],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":11,"z":17,"target":339,"arrival":[12,17],"target_warp":6,"strictReciprocal":true},"priorExitId":"bell-tower-8f-central-panel","priorExit":{"section":"338","target":"339","exitName":"Bell Tower · 9F","goal":{"key":"w2","type":"warp","status":"linked","x":16,"z":9,"target":339,"arrival":[18,15],"target_warp":2,"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":18,"z":15,"target":338,"arrival":[16,9],"target_warp":2,"strictReciprocal":true},"sourceName":"Bell Tower · 8F"},"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 9F"},
 "johto:bell-tower|bell-tower-up-10f":{"section":"341","target":"340","area":"Bell Tower","region":"Johto","exitName":"Bell Tower · Roof","goal":{"key":"w1","type":"warp","status":"linked","x":15,"z":25,"target":340,"arrival":[15,24],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":15,"z":24,"target":341,"arrival":[15,25],"target_warp":1,"strictReciprocal":true},"priorExitId":"bell-tower-up-9f","priorExit":{"section":"339","target":"341","exitName":"Bell Tower · 10F","goal":{"key":"w6","type":"warp","status":"linked","x":12,"z":17,"target":341,"arrival":[11,17],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":11,"z":17,"target":339,"arrival":[12,17],"target_warp":6,"strictReciprocal":true},"sourceName":"Bell Tower · 9F"},"routeId":"johto:bell-tower","bellTowerPassage":true,"sourceName":"Bell Tower · 10F"},
 "kanto:underground-route-5-6|handoff:kanto:route-5":{"section":"1_30","target":"3_23","area":"Underground Route 5-6","region":"Kanto","exitName":"Route 5","goal":{"key":"w1","type":"warp","status":"linked","x":6,"z":8,"target":"3_23","arrival":[31,31],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":31,"z":31,"target":"1_30","arrival":[6,8],"strictReciprocal":true}},
 "kanto:underground-route-5-6|handoff:kanto:route-6":{"section":"1_32","target":"3_24","area":"Underground Route 5-6","region":"Kanto","exitName":"Route 6","goal":{"key":"w1","type":"warp","status":"linked","x":6,"z":8,"target":"3_24","arrival":[19,13],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":19,"z":13,"target":"1_32","arrival":[6,8],"strictReciprocal":true}},
 "kanto:underground-route-7-8|handoff:kanto:route-7":{"section":"1_33","target":"3_25","area":"Underground Route 7-8","region":"Kanto","exitName":"Route 7","goal":{"key":"w1","type":"warp","status":"linked","x":6,"z":8,"target":"3_25","arrival":[7,14],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":7,"z":14,"target":"1_33","arrival":[6,8],"strictReciprocal":true}},
 "kanto:underground-route-7-8|handoff:kanto:route-8":{"section":"1_35","target":"3_26","area":"Underground Route 7-8","region":"Kanto","exitName":"Route 8","goal":{"key":"w1","type":"warp","status":"linked","x":6,"z":8,"target":"3_26","arrival":[13,4],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":13,"z":4,"target":"1_35","arrival":[6,8],"strictReciprocal":true}},

 "kanto:pokemon-tower|tower-ghost":{"section":"1_93","target":"1_94","area":"Pokémon Tower","region":"Kanto","exitName":"Pokémon Tower · 7F","referenceMapOnly":true,"goal":{"key":"w0","type":"warp","status":"linked","x":11,"z":16,"target":"1_94","arrival":[11,16],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":11,"z":16,"target":"1_93","arrival":[11,16],"strictReciprocal":true}},
 "hoenn:aqua-hideout|aqua-hideout-down-1f":{"section":"24_23","target":"24_24","area":"Aqua Hideout","region":"Hoenn","exitName":"Aqua Hideout · B1F","goal":{"key":"w2","type":"warp","status":"linked","x":22,"z":1,"target":"24_24","arrival":[29,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":29,"z":1,"target":"24_23","arrival":[22,1],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:aqua-hideout","aquaHideoutPassage":true,"sourceName":"Aqua Hideout · 1F"},
 "hoenn:aqua-hideout|aqua-hideout-left-panel":{"section":"24_24","target":"24_24","area":"Aqua Hideout","region":"Hoenn","exitName":"Aqua Hideout · B1F","goal":{"key":"w5","type":"warp","status":"linked","x":27,"z":4,"target":"24_24","arrival":[3,15],"strictReciprocal":true},"reciprocal":{"key":"w8","type":"warp","status":"linked","x":3,"z":15,"target":"24_24","arrival":[27,4],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:aqua-hideout","aquaHideoutPassage":true,"sourceName":"Aqua Hideout · B1F","priorExitId":"aqua-hideout-down-1f","priorExit":{"section":"24_23","target":"24_24","sourceName":"Aqua Hideout · 1F","exitName":"Aqua Hideout · B1F","goal":{"key":"w2","type":"warp","status":"linked","x":22,"z":1,"target":"24_24","arrival":[29,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":29,"z":1,"target":"24_23","arrival":[22,1],"strictReciprocal":true}}},
 "hoenn:aqua-hideout|aqua-hideout-southeast-panel":{"section":"24_24","target":"24_24","area":"Aqua Hideout","region":"Hoenn","exitName":"Aqua Hideout · B1F","goal":{"key":"w10","type":"warp","status":"linked","x":32,"z":19,"target":"24_24","arrival":[20,4],"strictReciprocal":true},"reciprocal":{"key":"w6","type":"warp","status":"linked","x":20,"z":4,"target":"24_24","arrival":[32,19],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:aqua-hideout","aquaHideoutPassage":true,"sourceName":"Aqua Hideout · B1F","priorExitId":"aqua-hideout-left-panel","priorExit":{"section":"24_24","target":"24_24","sourceName":"Aqua Hideout · B1F","exitName":"Aqua Hideout · B1F","goal":{"key":"w5","type":"warp","status":"linked","x":27,"z":4,"target":"24_24","arrival":[3,15],"strictReciprocal":true},"reciprocal":{"key":"w8","type":"warp","status":"linked","x":3,"z":15,"target":"24_24","arrival":[27,4],"strictReciprocal":true}}},
 "hoenn:aqua-hideout|aqua-hideout-down-central":{"section":"24_24","target":"24_25","area":"Aqua Hideout","region":"Hoenn","exitName":"Aqua Hideout · B2F","goal":{"key":"w1","type":"warp","status":"linked","x":18,"z":1,"target":"24_25","arrival":[18,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":18,"z":1,"target":"24_24","arrival":[18,1],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:aqua-hideout","aquaHideoutPassage":true,"sourceName":"Aqua Hideout · B1F","priorExitId":"aqua-hideout-southeast-panel","priorExit":{"section":"24_24","target":"24_24","sourceName":"Aqua Hideout · B1F","exitName":"Aqua Hideout · B1F","goal":{"key":"w10","type":"warp","status":"linked","x":32,"z":19,"target":"24_24","arrival":[20,4],"strictReciprocal":true},"reciprocal":{"key":"w6","type":"warp","status":"linked","x":20,"z":4,"target":"24_24","arrival":[32,19],"strictReciprocal":true}}},
 "hoenn:aqua-hideout|aqua-hideout-northeast-panel":{"section":"24_25","target":"24_25","area":"Aqua Hideout","region":"Hoenn","exitName":"Aqua Hideout · B2F","goal":{"key":"w3","type":"warp","status":"linked","x":31,"z":8,"target":"24_25","arrival":[5,8],"strictReciprocal":true},"reciprocal":{"key":"w5","type":"warp","status":"linked","x":5,"z":8,"target":"24_25","arrival":[31,8],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:aqua-hideout","aquaHideoutPassage":true,"sourceName":"Aqua Hideout · B2F","priorExitId":"aqua-hideout-down-central","priorExit":{"section":"24_24","target":"24_25","sourceName":"Aqua Hideout · B1F","exitName":"Aqua Hideout · B2F","goal":{"key":"w1","type":"warp","status":"linked","x":18,"z":1,"target":"24_25","arrival":[18,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":18,"z":1,"target":"24_24","arrival":[18,1],"strictReciprocal":true}}},
 "hoenn:aqua-hideout|aqua-hideout-up-west":{"section":"24_25","target":"24_24","area":"Aqua Hideout","region":"Hoenn","exitName":"Aqua Hideout · B1F","goal":{"key":"w2","type":"warp","status":"linked","x":3,"z":3,"target":"24_24","arrival":[3,3],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":3,"z":3,"target":"24_25","arrival":[3,3],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:aqua-hideout","aquaHideoutPassage":true,"sourceName":"Aqua Hideout · B2F","priorExitId":"aqua-hideout-northeast-panel","priorExit":{"section":"24_25","target":"24_25","sourceName":"Aqua Hideout · B2F","exitName":"Aqua Hideout · B2F","goal":{"key":"w3","type":"warp","status":"linked","x":31,"z":8,"target":"24_25","arrival":[5,8],"strictReciprocal":true},"reciprocal":{"key":"w5","type":"warp","status":"linked","x":5,"z":8,"target":"24_25","arrival":[31,8],"strictReciprocal":true}}},
 "hoenn:aqua-hideout|aqua-hideout-down-west":{"section":"24_24","target":"24_25","area":"Aqua Hideout","region":"Hoenn","exitName":"Aqua Hideout · B2F","goal":{"key":"w2","type":"warp","status":"linked","x":12,"z":1,"target":"24_25","arrival":[12,1],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":12,"z":1,"target":"24_24","arrival":[12,1],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:aqua-hideout","aquaHideoutPassage":true,"sourceName":"Aqua Hideout · B1F","priorExitId":"aqua-hideout-up-west","priorExit":{"section":"24_25","target":"24_24","sourceName":"Aqua Hideout · B2F","exitName":"Aqua Hideout · B1F","goal":{"key":"w2","type":"warp","status":"linked","x":3,"z":3,"target":"24_24","arrival":[3,3],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":3,"z":3,"target":"24_25","arrival":[3,3],"strictReciprocal":true}}},
 "hoenn:aqua-hideout|aqua-hideout-dock-panel":{"section":"24_25","target":"24_25","area":"Aqua Hideout","region":"Hoenn","exitName":"Aqua Hideout · B2F","goal":{"key":"w4","type":"warp","status":"linked","x":8,"z":8,"target":"24_25","arrival":[31,17],"strictReciprocal":true},"reciprocal":{"key":"w8","type":"warp","status":"linked","x":31,"z":17,"target":"24_25","arrival":[8,8],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:aqua-hideout","aquaHideoutPassage":true,"sourceName":"Aqua Hideout · B2F","priorExitId":"aqua-hideout-down-west","priorExit":{"section":"24_24","target":"24_25","sourceName":"Aqua Hideout · B1F","exitName":"Aqua Hideout · B2F","goal":{"key":"w2","type":"warp","status":"linked","x":12,"z":1,"target":"24_25","arrival":[12,1],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":12,"z":1,"target":"24_24","arrival":[12,1],"strictReciprocal":true}}},
 "hoenn:sky-pillar|sky-pillar-exit-cave":{"section":"24_77","target":"24_78","area":"Sky Pillar","region":"Hoenn","exitName":"Sky Pillar · Outside","goal":{"key":"w1","type":"warp","status":"linked","x":14,"z":4,"target":"24_78","arrival":[17,13],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":17,"z":13,"target":"24_77","arrival":[14,4],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:sky-pillar","skyPillarPassage":true,"sourceName":"Sky Pillar · Entrance"},
 "hoenn:sky-pillar|sky-pillar-enter-tower":{"section":"24_78","target":"24_79","area":"Sky Pillar","region":"Hoenn","exitName":"Sky Pillar · 1F","goal":{"key":"w1","type":"warp","status":"linked","x":14,"z":5,"target":"24_79","arrival":[6,13],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":6,"z":13,"target":"24_78","arrival":[14,5],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:sky-pillar","skyPillarPassage":true,"sourceName":"Sky Pillar · Outside","priorExitId":"sky-pillar-exit-cave","priorExit":{"section":"24_77","target":"24_78","sourceName":"Sky Pillar · Entrance","exitName":"Sky Pillar · Outside","goal":{"key":"w1","type":"warp","status":"linked","x":14,"z":4,"target":"24_78","arrival":[17,13],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":17,"z":13,"target":"24_77","arrival":[14,4],"strictReciprocal":true}}},
 "hoenn:sky-pillar|sky-pillar-up-1f":{"section":"24_79","target":"24_80","area":"Sky Pillar","region":"Hoenn","exitName":"Sky Pillar · 2F","goal":{"key":"w2","type":"warp","status":"linked","x":10,"z":1,"target":"24_80","arrival":[10,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":10,"z":1,"target":"24_79","arrival":[10,1],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:sky-pillar","skyPillarPassage":true,"sourceName":"Sky Pillar · 1F","priorExitId":"sky-pillar-enter-tower","priorExit":{"section":"24_78","target":"24_79","sourceName":"Sky Pillar · Outside","exitName":"Sky Pillar · 1F","goal":{"key":"w1","type":"warp","status":"linked","x":14,"z":5,"target":"24_79","arrival":[6,13],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":6,"z":13,"target":"24_78","arrival":[14,5],"strictReciprocal":true}}},
 "hoenn:sky-pillar|sky-pillar-up-2f":{"section":"24_80","target":"24_81","area":"Sky Pillar","region":"Hoenn","exitName":"Sky Pillar · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":1,"target":"24_81","arrival":[3,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":1,"target":"24_80","arrival":[3,1],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:sky-pillar","skyPillarPassage":true,"sourceName":"Sky Pillar · 2F"},
 "hoenn:sky-pillar|sky-pillar-first-up-3f":{"section":"24_81","target":"24_82","area":"Sky Pillar","region":"Hoenn","exitName":"Sky Pillar · 4F","goal":{"key":"w1","type":"warp","status":"linked","x":11,"z":1,"target":"24_82","arrival":[11,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":11,"z":1,"target":"24_81","arrival":[11,1],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:sky-pillar","skyPillarPassage":true,"sourceName":"Sky Pillar · 3F","priorExitId":"sky-pillar-up-2f","priorExit":{"section":"24_80","target":"24_81","sourceName":"Sky Pillar · 2F","exitName":"Sky Pillar · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":1,"target":"24_81","arrival":[3,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":1,"target":"24_80","arrival":[3,1],"strictReciprocal":true}}},
 "hoenn:sky-pillar|sky-pillar-second-up-3f":{"section":"24_81","target":"24_82","area":"Sky Pillar","region":"Hoenn","exitName":"Sky Pillar · 4F","goal":{"key":"w2","type":"warp","status":"linked","x":7,"z":1,"target":"24_82","arrival":[7,1],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":7,"z":1,"target":"24_81","arrival":[7,1],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:sky-pillar","skyPillarPassage":true,"sourceName":"Sky Pillar · 3F"},
 "hoenn:sky-pillar|sky-pillar-up-4f":{"section":"24_82","target":"24_84","area":"Sky Pillar","region":"Hoenn","exitName":"Sky Pillar · 5F","goal":{"key":"w2","type":"warp","status":"linked","x":3,"z":1,"target":"24_84","arrival":[3,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":1,"target":"24_82","arrival":[3,1],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:sky-pillar","skyPillarPassage":true,"sourceName":"Sky Pillar · 4F","priorExitId":"sky-pillar-second-up-3f","priorExit":{"section":"24_81","target":"24_82","sourceName":"Sky Pillar · 3F","exitName":"Sky Pillar · 4F","goal":{"key":"w2","type":"warp","status":"linked","x":7,"z":1,"target":"24_82","arrival":[7,1],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":7,"z":1,"target":"24_81","arrival":[7,1],"strictReciprocal":true}}},
 "hoenn:sky-pillar|sky-pillar-up-5f":{"section":"24_84","target":"24_85","area":"Sky Pillar","region":"Hoenn","exitName":"Sky Pillar · Top","goal":{"key":"w1","type":"warp","status":"linked","x":10,"z":1,"target":"24_85","arrival":[16,14],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":16,"z":14,"target":"24_84","arrival":[10,1],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:sky-pillar","skyPillarPassage":true,"sourceName":"Sky Pillar · 5F","priorExitId":"sky-pillar-up-4f","priorExit":{"section":"24_82","target":"24_84","sourceName":"Sky Pillar · 4F","exitName":"Sky Pillar · 5F","goal":{"key":"w2","type":"warp","status":"linked","x":3,"z":1,"target":"24_84","arrival":[3,1],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":1,"target":"24_82","arrival":[3,1],"strictReciprocal":true}}},
 "hoenn:seafloor-cavern|seafloor-enter-room1":{"section":"24_27","target":"24_28","area":"Seafloor Cavern","region":"Hoenn","exitName":"Seafloor Cavern · Room 1","goal":{"key":"w1","type":"warp","status":"linked","x":10,"z":1,"target":"24_28","arrival":[5,18],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":18,"target":"24_27","arrival":[10,1],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:seafloor-cavern","seafloorPassage":true,"sourceName":"Seafloor Cavern · Entrance"},
 "hoenn:seafloor-cavern|seafloor-rock-smash-room1":{"section":"24_28","target":"24_29","area":"Seafloor Cavern","region":"Hoenn","exitName":"Seafloor Cavern · Room 2","goal":{"key":"w2","type":"warp","status":"linked","x":6,"z":2,"target":"24_29","arrival":[10,7],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":10,"z":7,"target":"24_28","arrival":[6,2],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:seafloor-cavern","seafloorPassage":true,"sourceName":"Seafloor Cavern · Room 1"},
 "hoenn:seafloor-cavern|seafloor-strength-room2":{"section":"24_29","target":"24_33","area":"Seafloor Cavern","region":"Hoenn","exitName":"Seafloor Cavern · Room 6","goal":{"key":"w2","type":"warp","status":"linked","x":6,"z":1,"target":"24_33","arrival":[11,21],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":11,"z":21,"target":"24_29","arrival":[6,1],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:seafloor-cavern","seafloorPassage":true,"sourceName":"Seafloor Cavern · Room 2"},
 "hoenn:seafloor-cavern|seafloor-current-room6":{"section":"24_33","target":"24_30","area":"Seafloor Cavern","region":"Hoenn","exitName":"Seafloor Cavern · Room 3","goal":{"key":"w1","type":"warp","status":"linked","x":4,"z":1,"target":"24_30","arrival":[4,15],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":4,"z":15,"target":"24_33","arrival":[4,1],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:seafloor-cavern","seafloorPassage":true,"sourceName":"Seafloor Cavern · Room 6"},
 "hoenn:seafloor-cavern|seafloor-north-room3":{"section":"24_30","target":"24_35","area":"Seafloor Cavern","region":"Hoenn","exitName":"Seafloor Cavern · Room 8","goal":{"key":"w0","type":"warp","status":"linked","x":8,"z":1,"target":"24_35","arrival":[5,12],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":5,"z":12,"target":"24_30","arrival":[8,1],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"hoenn:seafloor-cavern","seafloorPassage":true,"sourceName":"Seafloor Cavern · Room 3","priorExitId":"seafloor-current-room6","priorExit":{"section":"24_33","target":"24_30","sourceName":"Seafloor Cavern · Room 6","exitName":"Seafloor Cavern · Room 3","goal":{"key":"w1","type":"warp","status":"linked","x":4,"z":1,"target":"24_30","arrival":[4,15],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":4,"z":15,"target":"24_33","arrival":[4,1],"strictReciprocal":true}}},
 "hoenn:seafloor-cavern|hoenn-seafloor-approach":{"section":"24_35","target":"24_36","area":"Seafloor Cavern","region":"Hoenn","exitName":"Seafloor Cavern · Room 9","goal":{"key":"w0","type":"warp","status":"linked","x":5,"z":2,"target":"24_36","arrival":[5,4],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":4,"target":"24_35","arrival":[5,2],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:seafloor-cavern","seafloorPassage":true,"sourceName":"Seafloor Cavern · Room 8"},

 "sinnoh:valley-windworks|sinnoh-windworks-door":{"section":"200","target":"201","area":"Valley Windworks","region":"Sinnoh","exitName":"Valley Windworks · Building","referenceMapOnly":true,"goal":{"key":"w0","type":"warp","status":"linked","x":243,"z":654,"target":"201","arrival":[12,16],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":12,"z":16,"target":"200","arrival":[243,654],"strictReciprocal":true}},
 "kanto:viridian-forest|kanto-forest-north":{"section":"1_0","target":"15_3","area":"Viridian Forest","region":"Kanto","exitName":"Route 2","goal":{"key":"w2","type":"warp","status":"linked","x":5,"z":9,"target":"15_3","arrival":[7,10]},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":7,"z":10,"target":"1_0","arrival":[5,9]},"entry":{"key":"w0","type":"warp","status":"linked","x":29,"z":62,"target":"15_0","arrival":[7,1]},"entryReciprocal":{"key":"w3","type":"warp","status":"linked","x":7,"z":1,"target":"1_0","arrival":[29,62]}},
 "kanto:rock-tunnel|kanto-rock-tunnel-cross":{"section":"1_81","target":"3_28","area":"Rock Tunnel","region":"Kanto","exitName":"Route 10","goal":{"key":"w5","type":"warp","status":"linked","x":18,"z":37,"target":"3_28","arrival":[8,57]},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":8,"z":57,"target":"1_81","arrival":[18,37]}},
 "kanto:seafoam-islands|kanto-seafoam-cross":{"section":"1_83","target":"3_38","area":"Seafoam Islands","region":"Kanto","exitName":"Route 20","goal":{"key":"w3","type":"warp","status":"linked","x":6,"z":21,"target":"3_38","arrival":[60,8]},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":60,"z":8,"target":"1_83","arrival":[6,21]}},
 "kanto:victory-road|kanto-victory-road-cross":{"section":"1_40","target":"3_42","area":"Victory Road","region":"Kanto","exitName":"Route 23","goal":{"key":"w6","type":"warp","status":"linked","x":48,"z":12,"target":"3_42","arrival":[18,28],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":18,"z":28,"target":"1_40","arrival":[48,12],"strictReciprocal":true},"referenceMapOnly":false,"routeId":"kanto:victory-road","kantoVictoryPassage":true,"sourceName":"Victory Road · 2F","priorExitId":"victory-road-final-ladder","priorExit":{"section":"1_41","target":"1_40","sourceName":"Victory Road · 3F","exitName":"Victory Road · 2F","goal":{"key":"w2","type":"warp","status":"linked","x":37,"z":10,"target":"1_40","arrival":[38,9],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":38,"z":9,"target":"1_41","arrival":[37,10],"strictReciprocal":true}}},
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
 const expectedWide=Array.isArray(expected.footprint)&&expected.footprint.length===2&&expected.footprint[0]===3&&expected.footprint[1]===1;
 const exactFootprint=expectedWide?Array.isArray(m.footprint)&&m.footprint.length===2&&m.footprint[0]===3&&m.footprint[1]===1:
  expected.footprint===undefined&&(m.footprint===undefined||Array.isArray(m.footprint)&&m.footprint.length===2&&m.footprint[0]===1&&m.footprint[1]===1);
 if(expected.strictReciprocal&&(m.reciprocal===false||m.conditional||m.oneWay||m.requires!==undefined&&(!Array.isArray(m.requires)||m.requires.length)||!exactFootprint))return null;
 return m.type==='warp'&&m.status==='linked'&&m.x===expected.x&&m.z===expected.z&&String(m.target)===String(expected.target)&&(expected.target_warp===undefined||m.target_warp===expected.target_warp)&&Array.isArray(m.arrival)&&m.arrival.length===2&&m.arrival.every((n,i)=>n===expected.arrival[i])?m:null;
}
function parseGuideObjective(raw){
 if(typeof raw!=='string'||raw.length>500)return null;
 try{const a=JSON.parse(raw);return Array.isArray(a)&&a.length===3&&typeof a[0]==='string'&&a[0].length<=160&&['items','trainers','npcs','exits','rooms'].includes(a[1])&&typeof a[2]==='string'&&a[2].length>0&&a[2].length<=200&&JSON.stringify(a)===raw?a:null}catch{return null}
}
// Guidance Chamber has a distinct native map name but its five pickups
// retain the exact canonical Mistralton Cave keys (not duplicate objectives).
const guidanceChamberSpecs=Object.freeze({revive:['335:actor:3',7102,'item','Revive'],dusk:['335:actor:4',7101,'item','Dusk Stone'],rare:['335:actor:5',7103,'item','Rare Candy'],carbos:['335:interactable:0',8155,'hidden','Carbos'],'great-guidance':['335:interactable:1',8059,'hidden','Great Ball']});
function guidanceChamberRow(item,id){
 const spec=Object.hasOwn(guidanceChamberSpecs,id)&&guidanceChamberSpecs[id];
 return !!spec&&!!item&&item.id===id&&item.floor==='Guidance Chamber'&&item.kind===spec[2]&&item.name===spec[3]&&!item.repeat&&!item.choiceGroup&&!item.identityUnknown&&!item.stageUnresolved&&!item.reportedUnavailable&&!item.derived;
}
// Strict identity lookup for a Wiki-selected trainer, item or NPC, including when
// no native map is available. Never use name/floor fuzzy matching.
function wikiMapRecord(ref,raw,region,area){
 const goal=parseGuideObjective(raw);
 if(!goal||!['items','trainers','npcs'].includes(goal[1])||ref?.region!==region||(ref.routeId||ref.id)!==goal[0])return null;
 const chamber=region==='Unova'&&area==='Guidance Chamber'&&ref.requestedArea===area&&(ref.area||ref.name)==='Mistralton Cave'&&goal[0]==='unova:mistralton-cave'&&goal[1]==='items';
 if(!chamber&&(ref.area||ref.name)!==area)return null;
 if(ref.requestedArea&&ref.requestedArea!==area)return null;
 const rows=goal[1]==='trainers'?ref.trainers:goal[1]==='npcs'?ref.npcs:(Array.isArray(ref.items)?ref.items:[...(ref.collectibles||[]),...(ref.gifts||[])]);
 const hits=Array.isArray(rows)?rows.filter(x=>x?.id===goal[2]):[];
 if(hits.length!==1||typeof hits[0].name!=='string')return null;
 const r=hits[0];
 if(chamber&&!guidanceChamberRow(r,goal[2]))return null;
 if(goal[1]==='items'&&(r.identityUnknown||r.reportedUnavailable===true||r.stageUnresolved||r.derived===true||!r.name.trim()||[...(ref.trainers||[]),...(ref.npcs||[])].some(x=>x?.id===goal[2])))return null;
 if(goal[1]==='npcs'&&(r.derived===true||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable===true||!r.name.trim()||typeof r.source!=='string'||!r.source.startsWith('https://')||[...(ref.items||[]),...(ref.collectibles||[]),...(ref.gifts||[]),...(ref.trainers||[])].some(x=>x?.id===goal[2])))return null;
 return {name:r.name,floor:typeof r.floor==='string'?r.floor:'',location:typeof r.location==='string'?r.location:''};
}
function wikiMapDescriptor(ref,raw,region,area){
 if(!wikiMapRecord(ref,raw,region,area))return null;
 const d=guideObjectiveDescriptor(ref,raw);
 return d&&!(parseGuideObjective(raw)[1]==='npcs'&&(d.sharedMembers||d.sharedGuideTarget))?d:null;
}
// Original named story scenes with moving/staged actors. Their recorded
// object tiles are NOT the interaction position. Open the reviewed room
// without a destination pin, path, active-state inference or progress credit.
// HGSS D23R0106 (Director) and D44R0103 (Clair); Platinum Lake Verity
// section 311 (opening scene, different from the later Galactic attack).
const regionalGroupedTrainerRooms=Object.freeze({"kanto:mt-moon":{"region":"Kanto","area":"Mt. Moon","room":"rocket-moon-b2f-room","floor":"B2F","trainerIds":["npc:kanto:mt-moon:grunt-3","npc:kanto:mt-moon:grunt-4"],"roleKeys":["1_3:object3","1_3:object4"],"roleIds":["map-battle-role:bpre:1_3:object3","map-battle-role:bpre:1_3:object4"],"roleSource":"https://pokemmo.shoutwiki.com/w/index.php?title=Mt._Moon&oldid=66620"},"johto:slowpoke-well":{"region":"Johto","area":"Slowpoke Well","room":"rocket-well-b1f-room","trainerSource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","trainerIds":["npc:johto:slowpoke-well:grunt-1","npc:johto:slowpoke-well:grunt-2","npc:johto:slowpoke-well:grunt-3"],"roleKeys":["177:o1","177:o2","177:o3"],"roleIds":["map-battle-role:ipke:177:o1","map-battle-role:ipke:177:o2","map-battle-role:ipke:177:o3"],"roleSource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/"}});
const emptyStoryRooms=Object.freeze([]),emptyStoryIndex=Object.freeze({});
const storyReferenceData=typeof module==='object'&&module.exports?require('./v5-map-story-reference-data.js'):(root.V5MapStoryReferenceData||emptyStoryIndex);
const {plasmaTrainerRooms=emptyStoryIndex,reviewedTrainerGroupScenes=emptyStoryRooms,reviewedRegionalCollectionRooms=emptyStoryRooms,reviewedMmoTrainerAreas=emptyStoryRooms,reviewedUnovaCollectibleAreas=emptyStoryRooms,pairedTrainerRooms=emptyStoryIndex,unovaCollectionRooms=emptyStoryRooms,unovaStoryLandmarks=emptyStoryIndex}=storyReferenceData;
// Held rewards are obtained with the traded/loaned Pokémon, not from
// a separate pickup. Keep the exact recorded item and trade identities.
const heldRewardRooms=Object.freeze({
 'johto:violet-city':{area:'Violet City',item:'trade-persim',name:'Persim Berry',location:'Held by Onix received for Bellsprout',room:'onix-trade-room',actor:'162:o1',script:2,actorName:'Onix trader',input:'Bellsprout',output:'Onix',gender:null,source:'https://pokemmo.shoutwiki.com/w/index.php?title=Violet_City&oldid=65775'},
 'johto:olivine-city':{area:'Olivine City',item:'cheri',name:'Cheri Berry',location:'Held by NPC trade Voltorb; Krabby exchange',room:'voltorb-trade-room',actor:'228:o0',script:1,actorName:'Voltorb trader',input:'Krabby',output:'Voltorb',gender:null,source:'https://pokemmo.shoutwiki.com/w/index.php?title=Olivine_City&oldid=64723'},
 'johto:blackthorn-city':{area:'Blackthorn City',item:'smoke-ball',name:'Smoke Ball',location:'Trade a female Dragonair for Dodrio in northeast house',room:'dodrio-trade-room',actor:'290:o0',script:1,actorName:'Dodrio trader',input:'Dragonair',output:'Dodrio',gender:'female',source:'https://pokemmo.shoutwiki.com/w/index.php?title=Blackthorn_City&oldid=66137'},
 'johto:cianwood-city':{area:'Cianwood City',item:'berry-juice',name:'Berry Juice',location:'Held by Shuckle received from Kirk; not a separate direct item gift',room:'shuckie-loan-room',actor:'232:o0',script:1,actorName:'Kirk (Shuckie)',npcId:'interaction:johto:cianwood-city:kirk-shuckie',source:'https://pikammo.fr/Pokemmo/en/locations/cianwood-city'}
});
const orbScene=Object.freeze({id:'interaction:unova:marvelous-bridge:shadow-triad',items:['adamant-orb','lustrous-orb','griseous-orb'],names:['Adamant Orb','Lustrous Orb','Griseous Orb'],keys:['263:actor:0','263:actor:1','263:actor:2'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1506905'});
// Source-listed anonymous battles grouped by reviewed original rooms.
// Each group retains independent canonical trainer IDs; no actor, roster,
// reward, order or walking destination is assigned to an individual card.
const reviewedFloorGroups=Object.freeze([
 {"routeId":"johto:goldenrod-tunnel","region":"Johto","area":"Goldenrod Tunnel","section":"201","group":"Goldenrod City","label":"Goldenrod City · section 201","room":"reviewed-battles-201","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Tunnel","trainers":[{"id":"npc:johto:goldenrod-tunnel:team-rocket-grunt-5","name":"Team Rocket Grunt","floor":"B2F","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Goldenrod_Tunnel&oldid=54854"},{"id":"npc:johto:goldenrod-tunnel:team-rocket-grunt-6","name":"Team Rocket Grunt","floor":"B2F","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Goldenrod_Tunnel&oldid=54854"},{"id":"npc:johto:goldenrod-tunnel:team-rocket-grunt-9","name":"Team Rocket Grunt","floor":"B2F","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Goldenrod_Tunnel&oldid=54854"},{"id":"npc:johto:goldenrod-tunnel:team-rocket-grunt-10","name":"Team Rocket Grunt","floor":"B2F","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Goldenrod_Tunnel&oldid=54854"}],"roles":[{"key":"201:o0","script":3192,"npcId":"map-battle-role:ipke:201:o0","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Tunnel","roleKind":"Battle reference","location":"Goldenrod Tunnel · B2F"},{"key":"201:o1","script":3227,"npcId":"map-battle-role:ipke:201:o1","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Tunnel","roleKind":"Battle reference","location":"Goldenrod Tunnel · B2F"},{"key":"201:o2","script":3194,"npcId":"map-battle-role:ipke:201:o2","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Tunnel","roleKind":"Battle reference","location":"Goldenrod Tunnel · B2F"},{"key":"201:o3","script":3198,"npcId":"map-battle-role:ipke:201:o3","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Tunnel","roleKind":"Battle reference","location":"Goldenrod Tunnel · B2F"}],"itemAnchors":[{"id":"full-heal-1","section":"201","key":"o35","name":"Full Heal","floor":"B2F"},{"id":"smoke-ball-2","section":"201","key":"o36","name":"Smoke Ball","floor":"B2F"}],"note":"The basement battle room is anchored by the exact Full Heal and Smoke Ball; not the underground shopping area."},
 {"routeId":"johto:goldenrod-tunnel","region":"Johto","area":"Goldenrod Tunnel","section":"202","group":"Goldenrod City","label":"Goldenrod City · Tunnel warehouse","room":"reviewed-battles-202","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Tunnel","trainers":[{"id":"npc:johto:goldenrod-tunnel:team-rocket-grunt-11","name":"Team Rocket Grunt","floor":"Warehouse","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Goldenrod_Tunnel&oldid=54854"},{"id":"npc:johto:goldenrod-tunnel:team-rocket-grunt-12","name":"Team Rocket Grunt","floor":"Warehouse","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Goldenrod_Tunnel&oldid=54854"},{"id":"npc:johto:goldenrod-tunnel:team-rocket-grunt-13","name":"Team Rocket Grunt","floor":"Warehouse","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Goldenrod_Tunnel&oldid=54854"}],"roles":[{"key":"202:o0","script":3195,"npcId":"map-battle-role:ipke:202:o0","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Tunnel","roleKind":"Battle reference","location":"Goldenrod Tunnel · Warehouse"},{"key":"202:o1","script":3196,"npcId":"map-battle-role:ipke:202:o1","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Tunnel","roleKind":"Battle reference","location":"Goldenrod Tunnel · Warehouse"},{"key":"202:o2","script":3226,"npcId":"map-battle-role:ipke:202:o2","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Tunnel","roleKind":"Battle reference","location":"Goldenrod Tunnel · Warehouse"}],"itemAnchors":[{"id":"ultra-ball-3","section":"202","key":"o6","name":"Ultra Ball","floor":"Warehouse"},{"id":"max-ether-4","section":"202","key":"o5","name":"Max Ether","floor":"Warehouse"},{"id":"card-key-8","section":"202","key":"o3","name":"Card Key","floor":"Warehouse"}],"note":"These are warehouse battles, not the switch-puzzle room."},
 {"routeId":"hoenn:mt-pyre","region":"Hoenn","area":"Mt. Pyre","section":"24_22","group":"Mt. Pyre","label":"Mt. Pyre · Summit","room":"reviewed-battles-24-22","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Pyre","trainers":[{"id":"npc:hoenn:mt-pyre:team-aqua-grunt-a","name":"Team Aqua Grunt A","floor":"Summit","source":null},{"id":"npc:hoenn:mt-pyre:team-aqua-grunt-b","name":"Team Aqua Grunt B","floor":"Summit","source":null},{"id":"npc:hoenn:mt-pyre:team-aqua-grunt-c","name":"Team Aqua Grunt C","floor":"Summit","source":null},{"id":"npc:hoenn:mt-pyre:team-aqua-grunt-d","name":"Team Aqua Grunt D","floor":"Summit","source":null}],"roles":[{"key":"24_22:object4","script":"unresolved","npcId":"interaction:hoenn:mt-pyre:aqua-summit-approach","name":"Team Aqua Grunt (summit approach)","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","roleKind":"Story interaction","location":"Mt. Pyre summit, outside the tower"},{"key":"24_22:object3","script":"unresolved","npcId":"interaction:hoenn:mt-pyre:aqua-summit-approach","name":"Team Aqua Grunt (summit approach)","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","roleKind":"Story interaction","location":"Mt. Pyre summit, outside the tower"},{"key":"24_22:object5","script":"unresolved","npcId":"interaction:hoenn:mt-pyre:aqua-summit-approach","name":"Team Aqua Grunt (summit approach)","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","roleKind":"Story interaction","location":"Mt. Pyre summit, outside the tower"},{"key":"24_22:object6","script":"unresolved","npcId":"interaction:hoenn:mt-pyre:aqua-summit-approach","name":"Team Aqua Grunt (summit approach)","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","roleKind":"Story interaction","location":"Mt. Pyre summit, outside the tower"}],"itemAnchors":[{"id":"summit-rare-candy-4","section":"24_22","key":"background1","name":"Rare Candy","floor":"Summit"},{"id":"summit-super-potion-5","section":"24_22","key":"background0","name":"Super Potion","floor":"Summit"}],"note":"The source places this group on the exterior summit before the Magma Emblem. No individual actor is assigned."},
 {"routeId":"kanto:rocket-warehouse","region":"Kanto","area":"Rocket Warehouse","section":"1_114","group":"Rocket Warehouse","label":"Rocket Warehouse · Rocket Warehouse","room":"reviewed-battles-1-114","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Warehouse","trainers":[{"id":"npc:kanto:rocket-warehouse:team-rocket-grunt-1","name":"Team Rocket Grunt","source":null},{"id":"npc:kanto:rocket-warehouse:team-rocket-grunt-3","name":"Team Rocket Grunt","source":null},{"id":"npc:kanto:rocket-warehouse:team-rocket-admin-4","name":"Team Rocket Admin","source":null},{"id":"npc:kanto:rocket-warehouse:team-rocket-admin-5","name":"Team Rocket Admin","source":null}],"roles":[{"key":"1_114:object1","script":"unresolved","npcId":"map-battle-role:bpre:1_114:object1","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Warehouse","roleKind":"Battle reference","location":"Rocket Warehouse · Rocket Warehouse"},{"key":"1_114:object4","script":"unresolved","npcId":"map-battle-role:bpre:1_114:object4","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Warehouse","roleKind":"Battle reference","location":"Rocket Warehouse · Rocket Warehouse"},{"key":"1_114:object2","script":"unresolved","npcId":"map-battle-role:bpre:1_114:object2","name":"Team Rocket Admin (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/10855-storyline-guide-sevii-island-walkthrough/&do=findComment&comment=336207","roleKind":"Battle reference","location":"Rocket Warehouse · Rocket Warehouse"},{"key":"1_114:object3","script":"unresolved","npcId":"map-battle-role:bpre:1_114:object3","name":"Team Rocket Admin (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/10855-storyline-guide-sevii-island-walkthrough/&do=findComment&comment=336207","roleKind":"Battle reference","location":"Rocket Warehouse · Rocket Warehouse"}],"itemAnchors":[{"id":"hyper-potion-3","section":"1_114","key":"object9","name":"Hyper Potion","floor":null},{"id":"tm-toxic-spikes-5","section":"1_114","key":"object7","name":"TM - Toxic Spikes","floor":null}],"note":"The warehouse is a single original interior. The two Grunts and two admins remain separate battles; the moving floor puzzle is not plotted."},
 {"routeId":"sinnoh:lake-verity","region":"Sinnoh","area":"Lake Verity","section":"312","group":"Lake Verity","label":"Lake Verity · section 312","room":"reviewed-battles-312","source":"https://pokemmo.shoutwiki.com/wiki/Lake_Verity","trainers":[{"id":"npc:sinnoh:lake-verity:galactic-grunt-1-area","name":"Galactic Grunt 1","source":null},{"id":"npc:sinnoh:lake-verity:galactic-grunt-4-area","name":"Galactic Grunt 4","source":null}],"roles":[{"key":"312:o2","script":3425,"npcId":"map-battle-role:cpue:312:o2","name":"Galactic Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Lake_Verity","roleKind":"Battle reference","location":"Lake Verity · section 312"},{"key":"312:o3","script":3426,"npcId":"map-battle-role:cpue:312:o3","name":"Galactic Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Lake_Verity","roleKind":"Battle reference","location":"Lake Verity · section 312"}],"itemAnchors":[],"note":"This is the low-water story scene with Commander Mars, not the normal lake or first visit."},
 {"routeId":"kanto:silph-co","region":"Kanto","area":"Silph Co.","section":"1_51","group":"Silph Co.","label":"Silph Co. · 5F","room":"reviewed-battles-1-51","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","trainers":[{"id":"npc:kanto:silph-co:5f-team-rocket-grunt-a","name":"Team Rocket Grunt A","floor":"5F","source":null},{"id":"npc:kanto:silph-co:5f-team-rocket-grunt-b","name":"Team Rocket Grunt B","floor":"5F","source":null}],"roles":[{"key":"1_51:object0","script":"unresolved","npcId":"map-battle-role:bpre:1_51:object0","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","roleKind":"Battle reference","location":"Silph Co. · 5F"},{"key":"1_51:object4","script":"unresolved","npcId":"map-battle-role:bpre:1_51:object4","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","roleKind":"Battle reference","location":"Silph Co. · 5F"}],"itemAnchors":[],"note":""},
 {"routeId":"kanto:silph-co","region":"Kanto","area":"Silph Co.","section":"1_53","group":"Silph Co.","label":"Silph Co. · 7F","room":"reviewed-battles-1-53","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","trainers":[{"id":"npc:kanto:silph-co:7f-team-rocket-grunt-a","name":"Team Rocket Grunt A","floor":"7F","source":null},{"id":"npc:kanto:silph-co:7f-team-rocket-grunt-c","name":"Team Rocket Grunt C","floor":"7F","source":null}],"roles":[{"key":"1_53:object2","script":"unresolved","npcId":"map-battle-role:bpre:1_53:object2","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","roleKind":"Battle reference","location":"Silph Co. · 7F"},{"key":"1_53:object3","script":"unresolved","npcId":"map-battle-role:bpre:1_53:object3","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","roleKind":"Battle reference","location":"Silph Co. · 7F"}],"itemAnchors":[],"note":""},
 {"routeId":"kanto:silph-co","region":"Kanto","area":"Silph Co.","section":"1_55","group":"Silph Co.","label":"Silph Co. · 9F","room":"reviewed-battles-1-55","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","trainers":[{"id":"npc:kanto:silph-co:9f-team-rocket-grunt-a","name":"Team Rocket Grunt A","floor":"9F","source":null},{"id":"npc:kanto:silph-co:9f-team-rocket-grunt-b","name":"Team Rocket Grunt B","floor":"9F","source":null}],"roles":[{"key":"1_55:object1","script":"unresolved","npcId":"map-battle-role:bpre:1_55:object1","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","roleKind":"Battle reference","location":"Silph Co. · 9F"},{"key":"1_55:object3","script":"unresolved","npcId":"map-battle-role:bpre:1_55:object3","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Silph_Co.","roleKind":"Battle reference","location":"Silph Co. · 9F"}],"itemAnchors":[],"note":""},
 {"routeId":"kanto:rocket-game-corner","region":"Kanto","area":"Rocket Game Corner","section":"1_42","group":"Rocket Hideout","label":"Rocket Hideout · B1F","room":"reviewed-battles-1-42","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner","trainers":[{"id":"npc:kanto:rocket-game-corner:team-rocket-grunt-2","name":"Team Rocket Grunt","floor":"B1F","source":null},{"id":"npc:kanto:rocket-game-corner:team-rocket-grunt-3","name":"Team Rocket Grunt","floor":"B1F","source":null}],"roles":[{"key":"1_42:object0","script":"unresolved","npcId":"map-battle-role:bpre:1_42:object0","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner","roleKind":"Battle reference","location":"Rocket Hideout · B1F"},{"key":"1_42:object1","script":"unresolved","npcId":"map-battle-role:bpre:1_42:object1","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner","roleKind":"Battle reference","location":"Rocket Hideout · B1F"}],"itemAnchors":[],"note":""},
 {"routeId":"kanto:rocket-game-corner","region":"Kanto","area":"Rocket Game Corner","section":"1_45","group":"Rocket Hideout","label":"Rocket Hideout · B4F","room":"reviewed-battles-1-45","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner","trainers":[{"id":"npc:kanto:rocket-game-corner:team-rocket-grunt-12","name":"Team Rocket Grunt","floor":"B4F","source":null},{"id":"npc:kanto:rocket-game-corner:team-rocket-grunt-13","name":"Team Rocket Grunt","floor":"B4F","source":null}],"roles":[{"key":"1_45:object4","script":"unresolved","npcId":"map-battle-role:bpre:1_45:object4","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner","roleKind":"Battle reference","location":"Rocket Hideout · B4F"},{"key":"1_45:object5","script":"unresolved","npcId":"map-battle-role:bpre:1_45:object5","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner","roleKind":"Battle reference","location":"Rocket Hideout · B4F"}],"itemAnchors":[],"note":""},
 {"routeId":"johto:goldenrod-radio-tower","region":"Johto","area":"Goldenrod Radio Tower","section":"186","group":"Radio Tower","label":"Radio Tower · 2F","room":"reviewed-battles-186","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","trainers":[{"id":"npc:johto:goldenrod-radio-tower:team-rocket-grunt-3-2f","name":"Team Rocket Grunt 3","floor":"2F","source":null},{"id":"npc:johto:goldenrod-radio-tower:team-rocket-grunt-4-2f","name":"Team Rocket Grunt 4","floor":"2F","source":null}],"roles":[{"key":"186:o5","script":3197,"npcId":"map-battle-role:ipke:186:o5","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","roleKind":"Battle reference","location":"Radio Tower · 2F"},{"key":"186:o7","script":3185,"npcId":"map-battle-role:ipke:186:o7","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","roleKind":"Battle reference","location":"Radio Tower · 2F"}],"itemAnchors":[],"note":""},
 {"routeId":"johto:goldenrod-radio-tower","region":"Johto","area":"Goldenrod Radio Tower","section":"187","group":"Radio Tower","label":"Radio Tower · 3F","room":"reviewed-battles-187","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","trainers":[{"id":"npc:johto:goldenrod-radio-tower:team-rocket-grunt-2-3f","name":"Team Rocket Grunt 2","floor":"3F","source":null}],"roles":[{"key":"187:o1","script":3189,"npcId":"map-battle-role:ipke:187:o1","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","roleKind":"Battle reference","location":"Radio Tower · 3F"}],"itemAnchors":[],"note":""},
 {"routeId":"johto:goldenrod-radio-tower","region":"Johto","area":"Goldenrod Radio Tower","section":"188","group":"Radio Tower","label":"Radio Tower · 4F","room":"reviewed-battles-188","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","trainers":[{"id":"npc:johto:goldenrod-radio-tower:team-rocket-grunt-1-4f","name":"Team Rocket Grunt 1","floor":"4F","source":null},{"id":"npc:johto:goldenrod-radio-tower:team-rocket-grunt-2-4f","name":"Team Rocket Grunt 2","floor":"4F","source":null}],"roles":[{"key":"188:o1","script":3191,"npcId":"map-battle-role:ipke:188:o1","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","roleKind":"Battle reference","location":"Radio Tower · 4F"}],"itemAnchors":[],"note":"The source lists two battles here; only one original battle-role marker is available. No individual assignment."},
 {"routeId":"sinnoh:mt-coronet","region":"Sinnoh","area":"Mt. Coronet","section":"209","group":"Mt. Coronet","label":"Mt. Coronet · 3F","room":"reviewed-battles-209","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","trainers":[{"id":"npc:sinnoh:mt-coronet:galactic-grunt-3f-a","name":"Galactic Grunt 3F A","floor":"3F","source":null},{"id":"npc:sinnoh:mt-coronet:galactic-grunt-3f-b","name":"Galactic Grunt 3F B","floor":"3F","source":null}],"roles":[{"key":"209:o0","script":3522,"npcId":"map-battle-role:cpue:209:o0","name":"Galactic Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","roleKind":"Battle reference","location":"Mt. Coronet · 3F"},{"key":"209:o1","script":3514,"npcId":"map-battle-role:cpue:209:o1","name":"Galactic Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","roleKind":"Battle reference","location":"Mt. Coronet · 3F"}],"itemAnchors":[],"note":""},
 {"routeId":"sinnoh:mt-coronet","region":"Sinnoh","area":"Mt. Coronet","section":"216","group":"Mt. Coronet","label":"Mt. Coronet · 1F tunnel room","room":"reviewed-battles-216","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","trainers":[{"id":"npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-a","name":"Galactic Grunt 1F summit tunnel A","floor":"1F summit tunnel","source":null},{"id":"npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-b","name":"Galactic Grunt 1F summit tunnel B","floor":"1F summit tunnel","source":null},{"id":"npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-c","name":"Galactic Grunt 1F summit tunnel C","floor":"1F summit tunnel","source":null}],"roles":[{"key":"216:o13","script":3517,"npcId":"map-battle-role:cpue:216:o13","name":"Galactic Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","roleKind":"Battle reference","location":"Mt. Coronet · 1F summit tunnel"},{"key":"216:o14","script":3518,"npcId":"map-battle-role:cpue:216:o14","name":"Galactic Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","roleKind":"Battle reference","location":"Mt. Coronet · 1F summit tunnel"},{"key":"216:o15","script":3523,"npcId":"map-battle-role:cpue:216:o15","name":"Galactic Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","roleKind":"Battle reference","location":"Mt. Coronet · 1F summit tunnel"}],"itemAnchors":[],"note":""},
 {"routeId":"johto:team-rocket-hq","region":"Johto","area":"Team Rocket HQ","section":"247","group":"Team Rocket HQ","label":"Team Rocket HQ · section 247","room":"reviewed-battles-247","source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","trainers":[{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-a","name":"Team Rocket Grunt A","floor":"B1F","source":null},{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-b","name":"Team Rocket Grunt B","floor":"B1F","source":null},{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-c","name":"Team Rocket Grunt C","floor":"B1F","source":null},{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-d","name":"Team Rocket Grunt D","floor":"B1F","source":null},{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-e","name":"Team Rocket Grunt E","floor":"B1F","source":null},{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-f","name":"Team Rocket Grunt F","floor":"B1F","source":null},{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-g","name":"Team Rocket Grunt G","floor":"B1F","source":null},{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-h","name":"Team Rocket Grunt H","floor":"B1F","source":null},{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-i","name":"Team Rocket Grunt I","floor":"B1F","source":null},{"id":"npc:johto:team-rocket-hq:b1f-team-rocket-grunt-j","name":"Team Rocket Grunt J","floor":"B1F","source":null}],"roles":[{"key":"247:o6","script":3215,"npcId":"map-battle-role:ipke:247:o6","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","roleKind":"Battle reference","location":"Team Rocket HQ · B1F"}],"itemAnchors":[{"id":"b1f-up-grade","section":"247","key":"o9","name":"Up-Grade","floor":"B1F"},{"id":"b1f-nugget","section":"247","key":"o10","name":"Nugget","floor":"B1F"}],"note":"The B1F source lists room battles including conditional camera encounters; only the room is mapped, not ten original actors."},
 {"routeId":"johto:team-rocket-hq","region":"Johto","area":"Team Rocket HQ","section":"248","group":"Team Rocket HQ","label":"Team Rocket HQ · section 248","room":"reviewed-battles-248","source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","trainers":[{"id":"npc:johto:team-rocket-hq:b2f-team-rocket-grunt-a","name":"Team Rocket Grunt A","floor":"B2F","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Team_Rocket_HQ&oldid=65900"},{"id":"npc:johto:team-rocket-hq:b2f-team-rocket-grunt-b","name":"Team Rocket Grunt B","floor":"B2F","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Team_Rocket_HQ&oldid=65900"},{"id":"npc:johto:team-rocket-hq:b2f-team-rocket-grunt-c","name":"Team Rocket Grunt C","floor":"B2F","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Team_Rocket_HQ&oldid=65900"}],"roles":[{"key":"248:o2","script":3219,"npcId":"map-battle-role:ipke:248:o2","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","roleKind":"Battle reference","location":"Team Rocket HQ · B2F"},{"key":"248:o3","script":3217,"npcId":"map-battle-role:ipke:248:o3","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","roleKind":"Battle reference","location":"Team Rocket HQ · B2F"},{"key":"248:o4","script":3218,"npcId":"map-battle-role:ipke:248:o4","name":"Team Rocket Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","roleKind":"Battle reference","location":"Team Rocket HQ · B2F"}],"itemAnchors":[{"id":"b2f-full-heal","section":"248","key":"b6","name":"Full Heal","floor":"B2F"},{"id":"b2f-tm-gunk-shot","section":"248","key":"o15","name":"TM - Gunk Shot","floor":"B2F"}],"note":""},
 {"routeId":"johto:team-rocket-hq","region":"Johto","area":"Team Rocket HQ","section":"249","group":"Team Rocket HQ","label":"Team Rocket HQ · section 249","room":"reviewed-battles-249","source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","trainers":[{"id":"npc:johto:team-rocket-hq:b3f-team-rocket-grunt-a","name":"Team Rocket Grunt A","floor":"B3F","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Team_Rocket_HQ&oldid=65900"},{"id":"npc:johto:team-rocket-hq:b3f-team-rocket-grunt-b","name":"Team Rocket Grunt B","floor":"B3F","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Team_Rocket_HQ&oldid=65900"}],"roles":[{"key":"249:o3","script":3221,"npcId":"interaction:johto:team-rocket-hq:password-grunts","name":"Password Grunt (Rocket HQ)","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","roleKind":"Story interaction","location":"B3F; female in northeast room and male in southwest room"},{"key":"249:o4","script":3403,"npcId":"interaction:johto:team-rocket-hq:password-grunts","name":"Password Grunt (Rocket HQ)","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","roleKind":"Story interaction","location":"B3F; female in northeast room and male in southwest room"}],"itemAnchors":[{"id":"b3f-x-special","section":"249","key":"o13","name":"X Special","floor":"B3F"},{"id":"b3f-full-heal","section":"249","key":"o15","name":"Full Heal","floor":"B3F"}],"note":"The password-grunt original markers are shared story references; neither receives a specific anonymous roster."},
 {"routeId":"hoenn:aqua-hideout","region":"Hoenn","area":"Aqua Hideout","section":"24_23","group":"Aqua Hideout","label":"Aqua Hideout · 1F","room":"reviewed-battles-24-23","source":"https://pokemmo.shoutwiki.com/wiki/Aqua_Hideout","trainers":[{"id":"npc:hoenn:aqua-hideout:team-aqua-grunt-1","name":"Team Aqua Grunt","floor":"Entrance","source":null}],"roles":[{"key":"24_23:object2","script":"unresolved","npcId":"map-battle-role:bpee:24_23:object2","name":"Team Aqua Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Aqua Hideout · 1F"}],"itemAnchors":[],"note":""},
 {"routeId":"hoenn:aqua-hideout","region":"Hoenn","area":"Aqua Hideout","section":"24_24","group":"Aqua Hideout","label":"Aqua Hideout · B1F","room":"reviewed-battles-24-24","source":"https://pokemmo.shoutwiki.com/wiki/Aqua_Hideout","trainers":[{"id":"npc:hoenn:aqua-hideout:team-aqua-grunt-2","name":"Team Aqua Grunt","floor":"B1F","source":null},{"id":"npc:hoenn:aqua-hideout:team-aqua-grunt-3","name":"Team Aqua Grunt","floor":"B1F","source":null},{"id":"npc:hoenn:aqua-hideout:team-aqua-grunt-4","name":"Team Aqua Grunt","floor":"B1F","source":null},{"id":"npc:hoenn:aqua-hideout:team-aqua-grunt-6","name":"Team Aqua Grunt","floor":"B1F NW","source":null}],"roles":[{"key":"24_24:object0","script":"unresolved","npcId":"map-battle-role:bpee:24_24:object0","name":"Team Aqua Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Aqua_Hideout","roleKind":"Battle reference","location":"Aqua Hideout · B1F"},{"key":"24_24:object1","script":"unresolved","npcId":"map-battle-role:bpee:24_24:object1","name":"Team Aqua Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Aqua_Hideout","roleKind":"Battle reference","location":"Aqua Hideout · B1F"},{"key":"24_24:object3","script":"unresolved","npcId":"map-battle-role:bpee:24_24:object3","name":"Team Aqua Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Aqua_Hideout","roleKind":"Battle reference","location":"Aqua Hideout · B1F"},{"key":"24_24:object8","script":"unresolved","npcId":"map-battle-role:bpee:24_24:object8","name":"Team Aqua Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Aqua_Hideout","roleKind":"Battle reference","location":"Aqua Hideout · B1F"}],"itemAnchors":[{"id":"master-ball-1","section":"24_24","key":"object4","name":"Master Ball","floor":"B1F"},{"id":"muscle-band-2","section":"24_24","key":"object2","name":"Muscle Band","floor":"B1F"}],"note":""},
 {"routeId":"hoenn:aqua-hideout","region":"Hoenn","area":"Aqua Hideout","section":"24_25","group":"Aqua Hideout","label":"Aqua Hideout · B2F","room":"reviewed-battles-24-25","source":"https://pokemmo.shoutwiki.com/wiki/Aqua_Hideout","trainers":[{"id":"npc:hoenn:aqua-hideout:team-aqua-grunt-5","name":"Team Aqua Grunt","floor":"Submarine Room","source":null},{"id":"npc:hoenn:aqua-hideout:team-aqua-grunt-7","name":"Team Aqua Grunt","floor":"Submarine Room NW","source":null},{"id":"npc:hoenn:aqua-hideout:team-aqua-grunt-8","name":"Team Aqua Grunt","floor":"Submarine Room NW","source":null}],"roles":[{"key":"24_25:object1","script":"unresolved","npcId":"map-battle-role:bpee:24_25:object1","name":"Team Aqua Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Aqua Hideout · B2F"},{"key":"24_25:object4","script":"unresolved","npcId":"map-battle-role:bpee:24_25:object4","name":"Team Aqua Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Aqua Hideout · B2F"},{"key":"24_25:object5","script":"unresolved","npcId":"map-battle-role:bpee:24_25:object5","name":"Team Aqua Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Aqua Hideout · B2F"}],"itemAnchors":[{"id":"nest-ball-3","section":"24_25","key":"object2","name":"Nest Ball","floor":"Submarine Room"}],"note":"Source names the submarine room; original map calls it B2F."},
 {"routeId":"hoenn:magma-hideout","region":"Hoenn","area":"Magma Hideout","section":"24_86","group":"Magma Hideout","label":"Magma Hideout · 1F","room":"reviewed-battles-24-86","source":"https://pokemmo.shoutwiki.com/wiki/Magma_Hideout","trainers":[{"id":"npc:hoenn:magma-hideout:team-magma-grunt-1","name":"Team Magma Grunt","floor":"Entrance","source":null},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-6","name":"Team Magma Grunt","floor":"Entrance elevated","source":null}],"roles":[{"key":"24_86:object0","script":"unresolved","npcId":"map-battle-role:bpee:24_86:object0","name":"Team Magma Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Magma_Hideout","roleKind":"Battle reference","location":"Magma Hideout · 1F"},{"key":"24_86:object2","script":"unresolved","npcId":"map-battle-role:bpee:24_86:object2","name":"Team Magma Grunt (original battle reference)","source":"https://pokemmo.shoutwiki.com/wiki/Magma_Hideout","roleKind":"Battle reference","location":"Magma Hideout · 1F"}],"itemAnchors":[{"id":"rare-candy-6","section":"24_86","key":"object1","name":"Rare Candy","floor":"Entrance"}],"note":"Source calls this the entrance; the original map labels it 1F."},
 {"routeId":"hoenn:magma-hideout","region":"Hoenn","area":"Magma Hideout","section":"24_88","group":"Magma Hideout","label":"Magma Hideout · 2F room 2","room":"reviewed-battles-24-88","source":"https://pokemmo.shoutwiki.com/wiki/Magma_Hideout","trainers":[{"id":"npc:hoenn:magma-hideout:team-magma-grunt-7","name":"Team Magma Grunt","floor":"B1F","source":null},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-8","name":"Team Magma Grunt","floor":"B1F","source":null},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-9","name":"Team Magma Grunt","floor":"B1F","source":null},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-10","name":"Team Magma Grunt","floor":"B1F","source":null}],"roles":[{"key":"24_88:object0","script":"unresolved","npcId":"map-battle-role:bpee:24_88:object0","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 2F room 2"},{"key":"24_88:object1","script":"unresolved","npcId":"map-battle-role:bpee:24_88:object1","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 2F room 2"},{"key":"24_88:object3","script":"unresolved","npcId":"map-battle-role:bpee:24_88:object3","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 2F room 2"},{"key":"24_88:object4","script":"unresolved","npcId":"map-battle-role:bpee:24_88:object4","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 2F room 2"}],"itemAnchors":[{"id":"elixir-1","section":"24_88","key":"object2","name":"Elixir","floor":"B1F"},{"id":"full-restore-3","section":"24_88","key":"object5","name":"Full Restore","floor":"B1F"}],"note":"Source labels this B1F; two exact existing item anchors identify original 2F room 2."},
 {"routeId":"hoenn:magma-hideout","region":"Hoenn","area":"Magma Hideout","section":"24_89","group":"Magma Hideout","label":"Magma Hideout · 3F room 1","room":"reviewed-battles-24-89","source":"https://pokemmo.shoutwiki.com/wiki/Magma_Hideout","trainers":[{"id":"npc:hoenn:magma-hideout:team-magma-grunt-11","name":"Team Magma Grunt","floor":"B2F","source":null},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-12","name":"Team Magma Grunt","floor":"B2F","source":null}],"roles":[{"key":"24_89:object0","script":"unresolved","npcId":"map-battle-role:bpee:24_89:object0","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 3F room 1"},{"key":"24_89:object1","script":"unresolved","npcId":"map-battle-role:bpee:24_89:object1","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 3F room 1"}],"itemAnchors":[{"id":"nugget-4","section":"24_89","key":"object2","name":"Nugget","floor":"B2F"}],"note":"Source labels this B2F; the existing Nugget identifies original 3F room 1."},
 {"routeId":"hoenn:magma-hideout","region":"Hoenn","area":"Magma Hideout","section":"24_90","group":"Magma Hideout","label":"Magma Hideout · 3F room 2","room":"reviewed-battles-24-90","source":"https://pokemmo.shoutwiki.com/wiki/Magma_Hideout","trainers":[{"id":"npc:hoenn:magma-hideout:team-magma-grunt-13","name":"Team Magma Grunt","floor":"B3F","source":null}],"roles":[{"key":"24_90:object0","script":"unresolved","npcId":"map-battle-role:bpee:24_90:object0","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 3F room 2"}],"itemAnchors":[{"id":"pp-max-5","section":"24_90","key":"object1","name":"PP Max","floor":"B3F"}],"note":"Source labels this B3F; the existing PP Max identifies original 3F room 2."},
 {"routeId":"hoenn:magma-hideout","region":"Hoenn","area":"Magma Hideout","section":"24_91","group":"Magma Hideout","label":"Magma Hideout · 4F","room":"reviewed-battles-24-91","source":"https://pokemmo.shoutwiki.com/wiki/Magma_Hideout","trainers":[{"id":"npc:hoenn:magma-hideout:team-magma-grunt-14","name":"Team Magma Grunt","floor":"B4F","source":null},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-15","name":"Team Magma Grunt","floor":"B4F","source":null},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-16","name":"Team Magma Grunt","floor":"B4F","source":null}],"roles":[{"key":"24_91:object1","script":"unresolved","npcId":"map-battle-role:bpee:24_91:object1","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 4F"},{"key":"24_91:object2","script":"unresolved","npcId":"map-battle-role:bpee:24_91:object2","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 4F"},{"key":"24_91:object3","script":"unresolved","npcId":"map-battle-role:bpee:24_91:object3","name":"Team Magma Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","roleKind":"Battle reference","location":"Magma Hideout · 4F"}],"itemAnchors":[{"id":"revive-7","section":"24_91","key":"object7","name":"Revive","floor":"B4F"}],"note":"Source labels this B4F; the Revive beside Tabitha identifies original 4F."},
 {"routeId":"hoenn:seafloor-cavern","region":"Hoenn","area":"Seafloor Cavern","section":"24_28","group":"Seafloor Cavern","label":"Seafloor Cavern · Room 1","room":"reviewed-battles-24-28","source":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern","trainers":[{"id":"npc:hoenn:seafloor-cavern:team-aqua-grunt-1","name":"Team Aqua Grunt","floor":"Room 1","source":null},{"id":"npc:hoenn:seafloor-cavern:team-aqua-grunt-2","name":"Team Aqua Grunt","floor":"Room 1","source":null}],"roles":[{"key":"24_28:object3","script":"unresolved","npcId":"map-battle-role:bpee:24_28:object3","name":"Team Aqua Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","roleKind":"Battle reference","location":"Seafloor Cavern · Room 1"},{"key":"24_28:object4","script":"unresolved","npcId":"map-battle-role:bpee:24_28:object4","name":"Team Aqua Grunt (original battle reference)","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","roleKind":"Battle reference","location":"Seafloor Cavern · Room 1"}],"itemAnchors":[],"note":""}
]);
const sharedStoryTrainerScenes=Object.freeze([{"routeId":"sinnoh:jubilife-city","region":"Sinnoh","area":"Jubilife City","source":"https://pokemmo.shoutwiki.com/wiki/Jubilife_City","room":"jubilife-galactic-scene","section":"3","trainers":[{"id":"npc:sinnoh:jubilife:grunt-1","name":"Galactic Grunt","location":"North city","notes":"Coal Badge story event"},{"id":"npc:sinnoh:jubilife:grunt-2","name":"Galactic Grunt","location":"North city","notes":"Coal Badge story event"}]},{"routeId":"sinnoh:veilstone-city","region":"Sinnoh","area":"Veilstone City","source":"https://pokemmo.shoutwiki.com/wiki/Veilstone_City","room":"veilstone-dex-grunts-scene","section":"132","trainers":[{"id":"npc:sinnoh:veilstone-city:galactic-grunt-1","name":"Team Galactic Grunt"},{"id":"npc:sinnoh:veilstone-city:galactic-grunt-2","name":"Team Galactic Grunt"}]},{"routeId":"hoenn:mt-chimney","region":"Hoenn","area":"Mt. Chimney","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Chimney","room":"chimney-grunts-scene","section":"24_12","trainers":[{"id":"npc:hoenn:mt-chimney:team-magma-grunt-a","name":"Team Magma Grunt A","floor":"First visit"},{"id":"npc:hoenn:mt-chimney:team-magma-grunt-b","name":"Team Magma Grunt B","floor":"First visit"}]},{"routeId":"sinnoh:spear-pillar","region":"Sinnoh","area":"Spear Pillar","source":"https://pokemmo.shoutwiki.com/wiki/Spear_Pillar","room":"spear-grunts-scene","section":"220","trainers":[{"id":"npc:sinnoh:spear-pillar:galactic-grunt-1","name":"Galactic Grunt 1"},{"id":"npc:sinnoh:spear-pillar:galactic-grunt-2","name":"Galactic Grunt 2"}]}]);
const sharedStoryTrainerIndex=new Map(sharedStoryTrainerScenes.filter(s=>s.routeId!=="sinnoh:jubilife-city").flatMap(s=>s.trainers.map(t=>[s.routeId+"|"+t.id,s])));
const reviewedFloorRoomIndex=new Map(),reviewedFloorTrainerIndex=new Map();
for(const s of reviewedFloorGroups){
 const key=s.routeId+'|'+s.room;
 reviewedFloorRoomIndex.set(key,s);
 for(const t of s.trainers)reviewedFloorTrainerIndex.set(s.routeId+'|'+t.id,s);
}
function reviewedFloorRoom(s){
 const floors=[...new Set(s.trainers.map(t=>t.floor).filter(Boolean))],where=floors.length?floors.join(' / '):s.label;
 return {region:s.region,area:s.area,section:s.section,group:s.group,label:s.label,roomOnly:true,message:'The source lists this battle in '+where+'. '+(s.note?s.note+' ':'')+'Select the original room; each battle still needs its own confirmation.'};
}
function reviewedFloorGroup(ref,s){
 if(ref.region!==s.region||ref.area!==s.area||ref.routeId!==s.routeId||ref.source?.url!==s.source||!Array.isArray(ref.trainers)||!Array.isArray(ref.npcs))return false;
 if(!s.trainers.every(t=>{const rows=ref.trainers.filter(x=>x.id===t.id),r=rows[0];return rows.length===1&&r.name===t.name&&r.floor===t.floor&&(r.source||null)===t.source&&!r.identityUnknown&&!r.stageUnresolved&&!r.repeat;}))return false;
 if(!s.roles.every(t=>{const l=ref.mapInteractionLinks?.[t.key],rows=ref.npcs.filter(n=>n.id===t.npcId),r=rows[0];return l?.kind==='interaction'&&l.script===t.script&&l.npcId===t.npcId&&l.name===t.name&&l.source===t.source&&!l.trainerId&&Array.isArray(l.giftIds)&&l.giftIds.length===0&&rows.length===1&&r.kind===t.roleKind&&r.name===t.name&&r.location===t.location&&r.source===t.source&&r.itemIds?.length===0;}))return false;
 // If PokeMMO and original floor names differ, the existing source-reviewed
 // collectibles independently identify the original room. Never guess the
 // correspondence from floor numbers or the number of Grunts.
 return s.itemAnchors.every(a=>{const key=JSON.stringify([s.routeId,'items',a.id]),d=guideObjectiveDescriptor(ref,key),rows=[...(ref.collectibles||[]),...(ref.gifts||[])].filter(i=>i.id===a.id);return rows.length===1&&rows[0].name===a.name&&(rows[0].floor||null)===a.floor&&d?.section===a.section&&d.key===a.key;});
}




const reviewedUnovaSummaryRooms=Object.freeze([{"region":"Unova","area":"Victory Road","routeId":"unova:victory-road","section":"228","group":"Victory Road","label":"Section 228","room":"unova-vr-ascent-reference","message":"This is the last reviewed interior reached by the final staircase. Continue toward the upper exit to the Pokémon League; the exterior transition and walking path are not verified. Confirm the ascent only after reaching the upper exit.","source":"https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Unova)","view":{"zone":228,"matrix":null,"w":1,"h":1,"cells":[{"x":0,"y":0,"size":1}],"anchors":[]},"anchors":[{"key":"228:2","type":"warp","arrivalKey":"227:1","destination":{"name":"Victory Road","zone":227}}]},{"region":"Unova","area":"Castelia City","mapArea":"Castelia Gate","routeId":"unova:castelia-city","section":"51","group":"Castelia Gate","label":"Section 51","room":"castelia-bianca-gate","message":"After receiving the Insect Badge, head north through Castelia toward Route 4 and battle Bianca in the gate scene. The original Castelia Gate connects the city and Route 4; no current Bianca tile or walking path is asserted.","source":"https://pokemmo.shoutwiki.com/wiki/Castelia_City","communitySource":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","trainer":{"id":"npc:unova:castelia-city:rival-bianca","name":"Rival Bianca","note":"After Insect Badge","rematchListed":false,"variantSource":"https://pokemmo.shoutwiki.com/wiki/Castelia_City"},"view":{"zone":51,"matrix":null,"w":1,"h":1,"cells":[{"x":0,"y":0,"size":1}],"anchors":[]},"anchors":[{"key":"51:0","type":"warp","conditional":false,"arrivalKey":"32:0","destination":{"name":"Castelia City","zone":32}},{"key":"51:1","type":"warp","conditional":false,"arrivalKey":"326:1","destination":{"name":"Route 4","zone":326}}]}]);
const guideRoomReferences=Object.freeze({
 "sinnoh:eterna-city|eterna-jupiter-entrance-reference":{"region":"Sinnoh","area":"Eterna City","section":"72","group":"T.G. Eterna Building","label":"T.G. Eterna Building · 1F","message":"Enter the Team Galactic Eterna Building after Gardenia and field Cut. This is the complete original entrance floor only; the upper floors lack complete artwork. Continue upstairs to Commander Jupiter to free the Cycle Shop owner. No exact battle tile or walking route is available.","roomOnly":true},
 "unova:castelia-city|castelia-bianca-gate":{"region":"Unova","area":"Castelia City","section":"51","group":"Castelia Gate","label":"Section 51","message":"After receiving the Insect Badge, head north through Castelia toward Route 4 and battle Bianca in the gate scene. The original Castelia Gate connects the city and Route 4; no current Bianca tile or walking path is asserted.","roomOnly":true},
 "unova:victory-road|unova-vr-ascent-reference":{"region":"Unova","area":"Victory Road","section":"228","group":"Victory Road","label":"Section 228","message":"This is the last reviewed interior reached by the final staircase. Continue toward the upper exit to the Pokémon League; the exterior transition and walking path are not verified. Confirm the ascent only after reaching the upper exit.","roomOnly":true},
 "kanto:berry-forest|mmo-item-1_109-full-heal":{"region":"Kanto","area":"Berry Forest","section":"1_109","group":"Berry Forest","label":"Berry Forest · section 1_109","message":"Look along the northern edge of the north pond. The PokeMMO source describes a hidden item, while the original record is an object, so no individual pickup pin is shown.","roomOnly":true},
 "kanto:berry-forest|mmo-item-1_109-ether":{"region":"Kanto","area":"Berry Forest","section":"1_109","group":"Berry Forest","label":"Berry Forest · section 1_109","message":"Look east of the northwestern corner for a hidden Max Ether. The original visible object is not used as a hidden-item pin.","roomOnly":true},
 "kanto:treasure-beach|mmo-item-3_46-stardust-se":{"region":"Kanto","area":"Treasure Beach","section":"3_46","group":"Treasure Beach","label":"Treasure Beach","message":"A PokeMMO item list reports a separate southeast Stardust. The original beach is shown; exact pickup position and repeatability remain unconfirmed.","roomOnly":true},
 "johto:route-35|mmo-item-39-payback":{"region":"Johto","area":"Route 35","section":"39","group":"Route 35","label":"Route 35","message":"Look in the southern part of the grass patch on Route 35. The original outdoor area is shown; the current pickup tile and walk are unverified.","roomOnly":true},
 "johto:route-42|mmo-item-44-max-west":{"region":"Johto","area":"Route 42","section":"44","group":"Route 42","label":"Route 42","message":"Look in the recess by the western entrance of Mt. Mortar. This is separate from the hidden Max Potion near the eastern pond. Exact tile and walking route are unverified.","roomOnly":true},
 "johto:lake-of-rage|mmo-item-88-razor-claw":{"region":"Johto","area":"Lake of Rage","section":"88","group":"Lake of Rage","label":"Lake of Rage","message":"Surf north of the red Gyarados location. The original Lake of Rage exterior is shown; exact item tile, story state and walking or surfing route are not verified.","roomOnly":true},
 "kanto:rocket-game-corner|mmo-floor-1_43":{"region":"Kanto","area":"Rocket Game Corner","section":"1_43","group":"Rocket Hideout","label":"Rocket Hideout · B2F","message":"The historical PokeMMO table places this encounter on B2F. The original Rocket Hideout basement is shown. The source lists two encounters on this floor but only one original trainer actor is present; no individual battle tile or walking path is inferred.","roomOnly":true},
 "johto:goldenrod-radio-tower|mmo-floor-112":{"region":"Johto","area":"Goldenrod Radio Tower","section":"112","group":"Radio Tower","label":"Radio Tower · 1F","message":"The PokeMMO community table lists this encounter on the Radio Tower ground floor during the takeover. The original floor is shown; the exact actor, current story state and walking path remain unconfirmed.","roomOnly":true},
 "hoenn:magma-hideout|mmo-floor-24_87":{"region":"Hoenn","area":"Magma Hideout","section":"24_87","group":"Magma Hideout","label":"Magma Hideout · 2F room 1","message":"The historical PokeMMO table calls this the 1F group after the entrance; the original map directory calls the matching four-trainer chamber 2F room 1. The room is a provisional reference only, not an individual trainer position, battle order or walking path.","roomOnly":true},
 "unova:route-2|mmo-unova-gift-319-mom-shoes":{"region":"Unova","area":"Route 2","section":"319","group":"Route 2","label":"Outdoor map","message":"Meet Mom just after leaving the Accumula gate for the Running Shoes. The original outdoor route is shown; exact interaction tile and walking route remain unverified.","roomOnly":true},
 "unova:driftveil-city|mmo-unova-gift-96-fly":{"region":"Unova","area":"Driftveil City","section":"96","group":"Driftveil City","label":"Outdoor map","message":"After the northwest Driftveil battle, receive HM Fly from Bianca before leaving west for Route 6. This is the same encounter, not a new destination. Exact gift tile is unverified.","roomOnly":true},
 "unova:route-8|mmo-unova-gift-345-restore":{"region":"Unova","area":"Route 8","section":"345","group":"Route 8","label":"Outdoor map","message":"After the Route 8 rival battle, Bianca gives the listed Full Restore. The regular-season original route is shown; exact gift tile is unverified. This is not the separate hidden pickup.","roomOnly":true},
 "unova:chargestone-cave|mmo-unova-gift-196-nugget":{"region":"Unova","area":"Chargestone Cave","section":"196","group":"Chargestone Cave","label":"Section 196","message":"Speak to both Nugget Brothers on B1F for the two Nuggets. Both original actor references form one grouped gift record; the reviewed available basement artwork is shown, not exact current-game pickup tiles.","roomOnly":true},
 "unova:chargestone-cave|mmo-unova-gift-196-thunder":{"region":"Unova","area":"Chargestone Cave","section":"196","group":"Chargestone Cave","label":"Section 196","message":"Look west of the Team Plasma group on B1F for the Thunder Stone. The reviewed available basement artwork may be incomplete; no precise pickup tile or route is asserted.","roomOnly":true},
 "unova:opelucid-city|mmo-unova-gift-120-master":{"region":"Unova","area":"Opelucid City","section":"120","group":"Opelucid City","label":"Outdoor map","message":"After the Legend Badge, speak to Professor Juniper outside the gym for the Master Ball. The regular-season original town is shown; no exact gift tile is asserted.","roomOnly":true},
 "unova:nimbasa-city|mmo-unova-gift-62-recorder":{"region":"Unova","area":"Nimbasa City","section":"62","group":"Nimbasa City","label":"Outdoor map","message":"Approach Gear Station in Nimbasa City and receive the Vs. Recorder from the trainer exiting the subway. The reviewed original outdoor station entrance is shown. Interior terrain is incomplete; exact giver tile and passage are not verified.","roomOnly":true},
 "unova:route-2|mmo-unova-319":{"region":"Unova","area":"Route 2","section":"319","group":"Route 2","label":"Outdoor map","message":"Bianca challenges you near the north end of Route 2 before Striaton City. The reviewed original outdoor map is shown; exact battle tile and walking path are unverified.","roomOnly":true},
 "unova:route-3|mmo-unova-321":{"region":"Unova","area":"Route 3","section":"321","group":"Route 3","label":"Outdoor map","message":"Cheren battles you west of the preschool twins before the Wellspring Cave rescue. This is the earlier battle, not the later cave entrance conversation. Exact battle tile and walking path are unverified.","roomOnly":true},
 "unova:route-5|mmo-unova-329":{"region":"Unova","area":"Route 5","section":"329","group":"Route 5","label":"Outdoor map","message":"The Route 5 story guide places the children after the Cheren battle. This is the shared original outdoor area, not a separate tile or battle order for each trainer.","roomOnly":true},
 "unova:driftveil-city|mmo-unova-96":{"region":"Unova","area":"Driftveil City","section":"96","group":"Driftveil City","label":"Outdoor map","message":"After Clay, look for Bianca in northwest Driftveil near the Route 6 approach. The reviewed regular-season town is shown; exact battle tile and walking route are unverified.","roomOnly":true},
 "unova:route-8|mmo-unova-345":{"region":"Unova","area":"Route 8","section":"345","group":"Route 8","label":"Outdoor map","message":"After the Dark Stone story, Bianca is listed on the approach to Tubeline Bridge. The regular-season original Route 8 layout is shown; exact battle tile and walking route are unverified.","roomOnly":true},
 "unova:icirrus-city|mmo-unova-114":{"region":"Unova","area":"Icirrus City","section":"114","group":"Icirrus City","label":"Section 114","message":"Brycen’s gym is shown. This is a gym room reference for the battle card, not a separate marker or assertion about the current rematch roster or readiness.","roomOnly":true},
 "unova:chargestone-cave|mmo-unova-196":{"region":"Unova","area":"Chargestone Cave","section":"196","group":"Chargestone Cave","label":"Section 196","message":"These source-listed story encounters occur on B1F. The reviewed available basement artwork is shown; some terrain may be missing. No individual Grunt tile, battle order, extra encounter or walking route is asserted.","roomOnly":true},
 "johto:mt-mortar|mortar-magmarizer-back-cave":{"region":"Johto","area":"Mt. Mortar","section":"250","group":"Mt. Mortar","label":"Mt. Mortar · section 250","message":"Find Super Nerd Markus in the back cave, then follow the lower Rock Climb route east. Strength and Rock Climb are needed. The original floor is shown; the exact current pickup tile and route are unverified.","roomOnly":true},
 "johto:mt-mortar|mortar-pp-up-basement":{"region":"Johto","area":"Mt. Mortar","section":"252","group":"Mt. Mortar","label":"Mt. Mortar · section 252","message":"Look along the left side after entering the basement from the entrance cave. Surf is needed. The original basement layout is shown; the exact current pickup tile and route are unverified.","roomOnly":true},
 "hoenn:seafloor-cavern|mmo-seafloor-24_30":{"region":"Hoenn","area":"Seafloor Cavern","section":"24_30","group":"Seafloor Cavern","label":"Seafloor Cavern · Room 3","message":"The community PokeMMO trainer table places this encounter in Seafloor Cavern Room 3. The reviewed original room layout is shown. Individual battle tile, activation and walking route remain unverified.","roomOnly":true},
 "hoenn:seafloor-cavern|mmo-seafloor-24_34":{"region":"Hoenn","area":"Seafloor Cavern","section":"24_34","group":"Seafloor Cavern","label":"Seafloor Cavern · Room 7","message":"The community PokeMMO trainer table places this encounter in Seafloor Cavern Room 7. The reviewed original room layout is shown. Individual battle tile, activation and walking route remain unverified.","roomOnly":true},
 "johto:union-cave|mmo-trainer-area-154":{"region":"Johto","area":"Union Cave","section":"154","group":"Union Cave","label":"Union Cave · B2F","message":"The PokeMMO trainer reference lists Union Cave B2F south. The original B2F layout is shown; the exact trainer tile and current access are not confirmed.","roomOnly":true},
 "johto:route-33|mmo-trainer-area-37":{"region":"Johto","area":"Route 33","section":"37","group":"Route 33","label":"Route 33","message":"The PokeMMO trainer reference places this encounter on Route 33. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:ilex-forest|mmo-trainer-area-117":{"region":"Johto","area":"Ilex Forest","section":"117","group":"Ilex Forest","label":"Ilex Forest · section 117","message":"The PokeMMO trainer reference places this encounter on Ilex Forest. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:route-34|mmo-trainer-area-38":{"region":"Johto","area":"Route 34","section":"38","group":"Route 34","label":"Route 34","message":"The PokeMMO trainer reference places this encounter on Route 34. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:route-35|mmo-trainer-area-39":{"region":"Johto","area":"Route 35","section":"39","group":"Route 35","label":"Route 35","message":"The PokeMMO trainer reference places this encounter on Route 35. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:route-36|mmo-trainer-area-40":{"region":"Johto","area":"Route 36","section":"40","group":"Route 36","label":"Route 36","message":"The PokeMMO trainer reference places this encounter on Route 36. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:route-38|mmo-trainer-area-42":{"region":"Johto","area":"Route 38","section":"42","group":"Route 38","label":"Route 38","message":"The PokeMMO trainer reference places this encounter on Route 38. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:route-39|mmo-trainer-area-43":{"region":"Johto","area":"Route 39","section":"43","group":"Route 39","label":"Route 39","message":"The PokeMMO trainer reference places this encounter on Route 39. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:route-44|mmo-trainer-area-46":{"region":"Johto","area":"Route 44","section":"46","group":"Route 44","label":"Route 44","message":"The PokeMMO trainer reference places this encounter on Route 44. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:route-45|mmo-trainer-area-47":{"region":"Johto","area":"Route 45","section":"47","group":"Route 45","label":"Route 45","message":"The PokeMMO trainer reference places this encounter on Route 45. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:route-47|mmo-trainer-area-151":{"region":"Johto","area":"Route 47","section":"151","group":"Route 47","label":"Route 47","message":"The PokeMMO trainer reference places this encounter on Route 47. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "johto:route-48|mmo-trainer-area-152":{"region":"Johto","area":"Route 48","section":"152","group":"Route 48","label":"Route 48","message":"The PokeMMO trainer reference places this encounter on Route 48. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","roomOnly":true},
 "kanto:rock-tunnel|rock-slide-b1f-room":{"region":"Kanto","area":"Rock Tunnel","section":"1_82","group":"Rock Tunnel","label":"Rock Tunnel · B1F","message":"Look for the source-listed Rock Slide TM on the path south of Sofia on B1F. The original basement is shown; the exact PokeMMO pickup tile and method are not verified.","roomOnly":true},
 "johto:team-rocket-hq|rocket-hq-protein-room":{"region":"Johto","area":"Team Rocket HQ","section":"249","group":"Team Rocket HQ","label":"Team Rocket HQ · section 249","message":"On B3F, search west of the X Special. The original room and X Special reference are reviewed; the Protein is hidden and its exact tile is not located.","roomOnly":true},
 "johto:whirl-islands|whirl-islands-kings-rock-room":{"region":"Johto","area":"Whirl Islands","section":"242","group":"Whirl Islands","label":"Whirl Islands · B1F","message":"On B1F, take the western branch and look southwest of the ladder. Surf and Whirlpool are needed to reach the island; exact item tile and route are unverified.","roomOnly":true},
 "hoenn:shoal-cave|high-tide-rare-candy":{"region":"Hoenn","area":"Shoal Cave","section":"24_51","group":"Shoal Cave","label":"Shoal Cave · High tide inner room","message":"At high tide, enter the inner room and look for the Rare Candy on the dry eastern ledge beyond the left staircase. Exact item tile is not reviewed.","roomOnly":true},
 "hoenn:shoal-cave|high-tide-shells":{"region":"Hoenn","area":"Shoal Cave","section":"24_51","group":"Shoal Cave","label":"Shoal Cave · High tide inner room","message":"At high tide, enter the inner room. The four documented shell pickups are in this room; collect each separately before confirming all four. Exact sites and reset behavior are unverified.","roomOnly":true},
 "hoenn:shoal-cave|high-tide-stardust":{"region":"Hoenn","area":"Shoal Cave","section":"24_50","group":"Shoal Cave","label":"Shoal Cave · High tide entrance","message":"At high tide, return from the inner room to the entrance-room ledge for Stardust. The original high-tide entrance is shown, not a verified item tile or route.","roomOnly":true},
 "sinnoh:stark-mountain|stark-commanders-scene":{"region":"Sinnoh","area":"Stark Mountain","section":"263","group":"Stark Mountain","label":"Stark Mountain · Room 1","message":"The supplied PokeMMO reference locates both post-story Commander battles in Interior 1. The original entrance chamber is shown. Current activation and exact battle tiles are unverified; confirm each battle only after it actually occurs.","roomOnly":true},
 "unova:undella-town|riches-villa-scene":{"region":"Unova","area":"Undella Town","section":"414","group":"Undella Town","label":"Section 414","message":"The reviewed family-battle references belong inside the Riches villa, not Cynthia’s villa. PokeMMO players have reported the next-day sequence not unlocking; current availability and individual battle positions are unverified. Do not mark any member unless actually battled.","roomOnly":true},
 "hoenn:route-111|winstrate-family-scene":{"region":"Hoenn","area":"Route 111","section":"0_26","group":"Route 111","label":"Route 111","message":"Start the consecutive Winstrate family encounter by speaking to Victor outside their house. Each battle retains its own completion record. The later members have no separate reviewed map positions; the indoor gift interaction is separate.","roomOnly":true},
 "kanto:icefall-cave|icefall-lorelei-scene":{"region":"Kanto","area":"Icefall Cave","section":"1_113","group":"Icefall Cave","label":"Icefall Cave · Back chamber","message":"Use Waterfall to reach the back chamber and meet Lorelei confronting Team Rocket. Select the listed battle only after the encounter is actually available; the group’s individual sprite and exact battle tile are unverified.","roomOnly":true},
 "kanto:mt-ember|mt-ember-ruby-guards":{"region":"Kanto","area":"Mt. Ember","section":"1_97","group":"Mt. Ember","label":"Mt. Ember · section 1_97","message":"After speaking with Celio about the Ruby, approach the Team Rocket guards at the eastern cave entrance. They are two independent battles; the original scene does not establish which card belongs to either individual sprite or guarantee present access.","roomOnly":true},
 "unova:dragonspiral-tower|shiny-stone-3f-room":{"region":"Unova","area":"Dragonspiral Tower","section":"209","group":"Dragonspiral Tower","label":"Section 209","roomOnly":true,"message":"The Shiny Stone was recorded on 3F. The reviewed original jumping-platform room is shown; exact item tile and current availability are not verified."},
 "unova:dragonspiral-tower|stardust-5f-first-room":{"region":"Unova","area":"Dragonspiral Tower","section":"211","group":"Dragonspiral Tower","label":"Section 211","roomOnly":true,"message":"One of two independent Stardust pickups recorded on 5F. Exact item order, ring identity and tile are unverified; collect this only after finding the actual first pickup."},
 "unova:dragonspiral-tower|revive-5f-room":{"region":"Unova","area":"Dragonspiral Tower","section":"211","group":"Dragonspiral Tower","label":"Section 211","roomOnly":true,"message":"The Revive was recorded on 5F. The reviewed original ring-shaped room is shown; exact pickup tile and ring identity are unverified."},
 "unova:dragonspiral-tower|stardust-5f-second-room":{"region":"Unova","area":"Dragonspiral Tower","section":"211","group":"Dragonspiral Tower","label":"Section 211","roomOnly":true,"message":"The second independent Stardust pickup was recorded on 5F. Earlier guide sources disagree over its ring or item name; do not mark it until you actually collect a separate Stardust."},
 "unova:nimbasa-city|theater-prop-case-room":{"region":"Unova","area":"Nimbasa City","section":"77","group":"Musical Theater","label":"Section 77","roomOnly":true,"message":"Enter the main Musical Theater room for the first visit with Bianca. The source-listed Prop Case gift is separate from performances; the exact giver tile is not confirmed."},
 "unova:nimbasa-city|theater-echoed-voice-room":{"region":"Unova","area":"Nimbasa City","section":"77","group":"Musical Theater","label":"Section 77","roomOnly":true,"message":"Look for the employee northeast of the desk inside the Musical Theater. The source-listed TM gift is not an exact actor pin."},
 "unova:dragonspiral-tower|dragonspiral-jump-room":{"region":"Unova","area":"Dragonspiral Tower","section":"209","group":"Dragonspiral Tower","label":"Section 209","roomOnly":true,"message":"Use the southern jumping platforms to reach the staircase toward the first Plasma group. Confirm after clearing the chamber; exact platform sequence and portal endpoints are not mapped. Original-map reference only; exact walking tiles and current access unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower"},
 "unova:dragonspiral-tower|dragonspiral-ring-room":{"region":"Unova","area":"Dragonspiral Tower","section":"211","group":"Dragonspiral Tower","label":"Section 211","roomOnly":true,"message":"After the first Plasma group, follow the connected ring walkways inward toward the next stair. Confirm after clearing this room; no jumping trajectory is inferred. Original-map reference only; exact walking tiles and current access unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower"},
 "hoenn:victory-road|hoenn-vr-waterfall-room":{"region":"Hoenn","area":"Victory Road","section":"24_45","group":"Victory Road","label":"Victory Road · B2F","roomOnly":true,"message":"On B2F, Surf through the pool, follow the route north to the waterfall, travel west and down the western waterfall, then turn east to the return ladder to B1F. Confirm after reaching B1F. Exact water route and return ladder coordinates remain unverified; the original B2F room is shown."},
 "sinnoh:victory-road|sinnoh-vr-basement-room":{"region":"Sinnoh","area":"Victory Road","section":"244","group":"Victory Road","label":"Victory Road · 1F","roomOnly":true,"message":"After returning to 1F, cross the bridge, go down using Rock Climb, follow the course north and east toward the stairs to B1F. Confirm after entering the water level. The two nearby original descent stairs cannot yet be distinguished from current evidence; room reference only."},

 'johto:violet-city|onix-trade-room':{region:'Johto',area:'Violet City',section:'162',group:'Violet City',label:'Violet City · Bellsprout–Onix trade house',roomOnly:true,message:'Trade Bellsprout for Onix. The source lists Persim Berry held by Onix; it is not a separate item pickup. Confirm the actual trade and held item.'},
 'johto:olivine-city|voltorb-trade-room':{region:'Johto',area:'Olivine City',section:'228',group:'Olivine City',label:'Olivine City · North house',roomOnly:true,message:'Trade Krabby for Voltorb. The source lists Cheri Berry held by Voltorb; it is not a separate item pickup. Confirm the actual trade and held item.'},
 'johto:blackthorn-city|dodrio-trade-room':{region:'Johto',area:'Blackthorn City',section:'290',group:'Blackthorn City',label:'Blackthorn City · East house',roomOnly:true,message:'Trade a female Dragonair for Dodrio. The source lists Smoke Ball held by Dodrio; it is not a separate item pickup. Confirm the actual trade and held item.'},
 'johto:cianwood-city|shuckie-loan-room':{region:'Johto',area:'Cianwood City',section:'232',group:'Cianwood City',label:'Cianwood City · Kirk’s house',roomOnly:true,message:'Speak to Kirk about taking care of Shuckie. Berry Juice is reported held by the loaned Shuckle, not a direct gift. Current handoff and return conditions remain unverified.'},
 'unova:marvelous-bridge|shadow-triad-orbs':{region:'Unova',area:'Marvelous Bridge',section:'263',group:'Marvelous Bridge',label:'Section 263',roomOnly:true,message:'The first post-finale crossing from Route 16 toward Route 15 has a reported Shadow Triad encounter for all three Orbs. Current activation and reward availability are unverified; no individual actor or walking tile is assigned.'},
 "unova:wellspring-cave|plasma-wellspring-room":{"region":"Unova","area":"Wellspring Cave","section":"324","group":"Wellspring Cave","label":"Section 324","roomOnly":true,"message":"Follow Cheren into the entrance floor and resolve the Team Plasma rescue. The three battle cards share this room; individual opponent positions and exact walking paths are unverified."},
 "unova:pinwheel-forest|plasma-pinwheel-room":{"region":"Unova","area":"Pinwheel Forest","section":"155","group":"Pinwheel Forest","label":"Section 155","roomOnly":true,"message":"Chase the four Team Plasma encounters through the interior forest. The final Dragon Skull return is a separate interaction; no exact individual trainer position or walking route is inferred."},
 "kanto:mt-moon|rocket-moon-b2f-room":{"region":"Kanto","area":"Mt. Moon","section":"1_3","group":"Mt. Moon","label":"Mt. Moon · B2F","roomOnly":true,"message":"Find the Team Rocket Grunts in the B2F story cavern before the fossil choice. These two battle cards share a floor only; neither is assigned an exact native actor or a current battle order."},
 "johto:slowpoke-well|rocket-well-b1f-room":{"region":"Johto","area":"Slowpoke Well","section":"177","group":"Slowpoke Well","label":"Slowpoke Well · B1F","roomOnly":true,"message":"After speaking with Kurt, defeat the Team Rocket group in the well before Proton. These three battle cards share the original B1F room; exact opponent identity, position and battle order are unverified."},
 "kanto:pokemon-mansion|mansion-west-drop":{"region":"Kanto","area":"Pokémon Mansion","section":"1_61","group":"Pokémon Mansion","label":"Pokémon Mansion · 3F","roomOnly":true,"message":"On 3F, operate the statue switch to open the route. Use the western opening to reach the separate 1F passage toward the basement; the eastern drop leads to 2F instead."},
 "kanto:victory-road|victory-road-boulder-drop":{"region":"Kanto","area":"Victory Road","section":"1_41","group":"Victory Road","label":"Victory Road · 3F","roomOnly":true,"message":"Push the boulder west onto its switch. Follow the newly opened route to the eastern boulder, push it through the floor opening, then drop through the same opening yourself."},
 "hoenn:sky-pillar|sky-pillar-drop-4f":{"region":"Hoenn","area":"Sky Pillar","section":"24_82","group":"Sky Pillar","label":"Sky Pillar · 4F","roomOnly":true,"message":"Use one of the connecting cracked floor tiles to reach the isolated third-floor section. Exact drop and arrival tiles are not verified."},
 "unova:dragonspiral-tower|plasma-4f-room":{"region":"Unova","area":"Dragonspiral Tower","section":"210","group":"Dragonspiral Tower","label":"Section 210","roomOnly":true,"message":"Defeat the first group of Plasma Grunts after the jumping platforms; continue toward the ring passage. Individual trainer positions and exact walking paths are unverified."},
 "unova:dragonspiral-tower|plasma-6f-room":{"region":"Unova","area":"Dragonspiral Tower","section":"212","group":"Dragonspiral Tower","label":"Section 212","roomOnly":true,"message":"Defeat the upper group of Plasma Grunts before continuing to the rooftop conversation with N. Individual trainer positions and exact walking paths are unverified."},
 "unova:relic-castle|plasma-b1f-room":{"region":"Unova","area":"Relic Castle","section":"161","group":"Relic Castle","label":"Section 161","roomOnly":true,"message":"During the story return after Dragonspiral Tower, defeat the Grunt before descending through quicksand. Individual trainer positions and exact walking paths are unverified."},
 "unova:relic-castle|plasma-b2f-room":{"region":"Unova","area":"Relic Castle","section":"162","group":"Relic Castle","label":"Section 162","roomOnly":true,"message":"During the later story descent, defeat the Grunts on this floor before taking the southern quicksand. Individual trainer positions and exact walking paths are unverified."},
 "unova:relic-castle|plasma-b3f-room":{"region":"Unova","area":"Relic Castle","section":"163","group":"Relic Castle","label":"Section 163","roomOnly":true,"message":"During the later story descent, defeat the Grunts before dropping toward B4F. Individual trainer positions and exact walking paths are unverified."},
 "unova:relic-castle|plasma-b4f-room":{"region":"Unova","area":"Relic Castle","section":"164","group":"Relic Castle","label":"Section 164","roomOnly":true,"message":"Defeat the Grunts during the later story descent before continuing to the Ghetsis scene. Individual trainer positions and exact walking paths are unverified."},
 "unova:cold-storage|plasma-container-room":{"region":"Unova","area":"Cold Storage","section":"193","group":"Cold Storage","label":"Section 193","roomOnly":true,"message":"Find Cheren and defeat the four Plasma Grunts inside the shipping container before returning to Driftveil Gym. Individual trainer positions and exact walking paths are unverified."},
 // Source-listed gifts tied to an exact room, not a guessed current actor or trigger.
 "hoenn:lilycove-city|contest-ribbon-room":{"region":"Hoenn","area":"Lilycove City","section":"13_5","group":"Lilycove City","label":"Lilycove City · Contest Hall","roomOnly":true,"message":"Enter the Contest Hall through its lobby and win the matching category and rank with the Pokémon receiving the ribbon. This is a competition award, not a physical pickup or a separate gift NPC."},
 "sinnoh:oreburgh-city|pal-pad-room":{"region":"Sinnoh","area":"Oreburgh City","section":"476","group":"Oreburgh City","label":"Oreburgh City · Pokémon Center B1F","roomOnly":true,"message":"Enter the Pokémon Center and go downstairs for the Pal Pad. The PokeMMO walkthrough lists the basement gift; its exact activation tile and current availability are unverified."},
 "kanto:sevault-canyon|lucky-punch-room":{"region":"Kanto","area":"Sevault Canyon","section":"42_0","group":"Sevault Canyon","label":"Sevault Canyon · section 42_0","roomOnly":true,"message":"Enter the small southern house for Lucky Punch. PokeMMO walkthroughs place the item inside; the original item ball and resident are separate, so no exact interaction or walking path is inferred."},
 "kanto:pokemon-tower|official-defog-room":{"region":"Kanto","area":"Pokémon Tower","section":"1_88","group":"Pokémon Tower","label":"Pokémon Tower · 1F","roomOnly":true,"message":"Collect HM Defog in the 1F main hall. The November 19 production update and gameplay demonstration identify this room; the exact pickup tile and walking route are not calibrated."},
 "hoenn:rusturf-tunnel|official-defog-room":{"region":"Hoenn","area":"Rusturf Tunnel","section":"24_4","group":"Rusturf Tunnel","label":"Rusturf Tunnel · section 24_4","roomOnly":true,"message":"The Defog pickup is on the Rustboro-side portion of Rusturf Tunnel. The exact pickup tile and current access requirements are not calibrated."},
 "unova:nuvema-town|looker-downstairs-room":{"region":"Unova","area":"Nuvema Town","section":"390","group":"Nuvema Town","label":"Section 390","roomOnly":true,"message":"After the finale, go downstairs from the bedroom. Looker starts the required dialogue automatically and gives you the Super Rod. His exact trigger tile is unverified; no additional battle is required."},
 "unova:celestial-tower|official-defog-room":{"region":"Unova","area":"Celestial Tower","section":"342","group":"Celestial Tower","label":"Section 342","roomOnly":true,"message":"Collect HM Defog on the rooftop near the bell. The exact pickup tile and walking route are unverified."},

 // Source-reviewed original scene appearances; current event tile is not implied.
 // https://github.com/pret/pokeplatinum/blob/main/res/field/maps/jubilife_city/events.json
 // https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/
 "kanto:route-22|late-rival-scene":{"region":"Kanto","area":"Route 22","section":"3_41","group":"Route 22","label":"Route 22","roomOnly":true,"appearanceKey":"object0","appearanceScript":"unresolved","appearanceGraphics":72,"appearanceX":25,"appearanceZ":4,"appearanceName":"Rival Gary","appearanceMovement":10,"appearanceFlag":79,"message":"After the eighth badge, meet Gary in the northwest of Route 22. The earlier optional battle is separate; current trigger and walking tiles are unverified."},
 // Original trigger identities from pinned public factual event/script metadata:
 // https://github.com/pret/pokeplatinum/blob/e57ce1b02786345c7f8f21adde44befb5820a96d/res/field/maps/jubilife_city/events.json
 // https://github.com/pret/pokeplatinum/blob/e57ce1b02786345c7f8f21adde44befb5820a96d/res/field/maps/spear_pillar/events.json
 // ScriptEntry IDs (1-based) and map-state variables from generated/vars_flags.txt.
 "sinnoh:jubilife-city|jubilife-galactic-scene":{"region":"Sinnoh","area":"Jubilife City","section":"3","group":"Jubilife City","label":"Jubilife City","roomOnly":true,"appearanceKey":"o17","appearanceScript":0,"appearanceGraphics":124,"appearanceX":174,"appearanceZ":739,"appearanceMovement":17,"appearanceFlag":412,"appearanceName":"Galactic Grunt","alternateKey":"o18","alternateScript":0,"alternateGraphics":124,"alternateX":174,"alternateZ":740,"alternateName":"Galactic Grunt","message":"After the Coal Badge, go to the north of Jubilife City for the Galactic encounter. The two original actor appearances identify the group. The documented original approach strip starts the partner encounter; current activation and placement are unverified.","sharedTrigger":true,"triggerKey":"c1","triggerScript":4,"triggerVariable":16503,"triggerValue":3,"triggerX":173,"triggerZ":743,"triggerWidth":3,"triggerLength":1},

 // Ho-Oh's original rooftop actor is not the PokeMMO interaction trigger.
 "johto:bell-tower|ho-oh-roof-scene":{"region":"Johto","area":"Bell Tower","section":"340","group":"Bell Tower","label":"Bell Tower · Roof","roomOnly":true,"appearanceKey":"o0","appearanceScript":2,"appearanceGraphics":232,"appearanceX":15,"appearanceZ":18,"appearanceMovement":0,"appearanceFlag":580,"appearanceName":"Kimono Girl","message":"On the roof, speak to the Kimono Girls to start the Ho-Oh story boss scene. Exact current activation and walking tiles are not confirmed."},

 // Jubilife quiz appearance references: original movement_types.txt, original metadata,
 // https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html
 "sinnoh:jubilife-city|jubilife-coupon-1":{"region":"Sinnoh","area":"Jubilife City","section":"3","group":"Jubilife City","label":"Jubilife City","roomOnly":true,"appearanceKey":"o24","appearanceScript":14,"appearanceGraphics":43,"appearanceX":183,"appearanceZ":769,"appearanceName":"Clown near Mart and Pokémon Center","appearanceMovement":3,"appearanceFlag":501,"appearanceGiftId":"coupon-1","appearanceGiftName":"Coupon 1","appearanceNpcId":"interaction:sinnoh:jubilife-city:clown-1","message":"Look east of the Poké Mart near the Pokémon Center. Answer the clown’s quiz to receive Coupon 1."},
 "sinnoh:jubilife-city|jubilife-coupon-2":{"region":"Sinnoh","area":"Jubilife City","section":"3","group":"Jubilife City","label":"Jubilife City","roomOnly":true,"appearanceKey":"o25","appearanceScript":15,"appearanceGraphics":43,"appearanceX":143,"appearanceZ":754,"appearanceName":"Clown at Pokétch headquarters","appearanceMovement":3,"appearanceFlag":501,"appearanceGiftId":"coupon-2","appearanceGiftName":"Coupon 2","appearanceNpcId":"interaction:sinnoh:jubilife-city:clown-2","message":"Find the clown outside Pokétch Company. Answer the quiz to receive Coupon 2."},
 "sinnoh:jubilife-city|jubilife-coupon-3":{"region":"Sinnoh","area":"Jubilife City","section":"3","group":"Jubilife City","label":"Jubilife City","roomOnly":true,"appearanceKey":"o27","appearanceScript":16,"appearanceGraphics":43,"appearanceX":164,"appearanceZ":752,"appearanceName":"Clown at TV station","appearanceMovement":9,"appearanceFlag":568,"appearanceGiftId":"coupon-3","appearanceGiftName":"Coupon 3","appearanceNpcId":"interaction:sinnoh:jubilife-city:clown-3","message":"Find the clown near the TV station and answer the quiz for Coupon 3."},
 "sinnoh:jubilife-city|jubilife-poketch-president":{"region":"Sinnoh","area":"Jubilife City","section":"3","group":"Jubilife City","label":"Jubilife City","roomOnly":true,"appearanceKey":"o23","appearanceScript":18,"appearanceGraphics":82,"appearanceX":174,"appearanceZ":771,"appearanceName":"Pokétch company president","appearanceMovement":13,"appearanceFlag":502,"appearanceGiftId":"president-poketch","appearanceGiftName":"Pokétch","appearanceNpcId":"interaction:sinnoh:jubilife-city:president","message":"After obtaining all three coupons, look for the company president southwest of the Poké Mart. Speak to him to receive the Pokétch."},
 // Original factual scene identity: pret/pokefirered data/maps/CeruleanCity/map.json;
 // pret/pokeplatinum res/field/maps/{pokemon_league_north_pokecenter_1f,spear_pillar,veilstone_city}/events.json and scripts.s.
 // PokeMMO storyline corroboration: https://seviichamp.blogspot.com/2019/08/guia-pokemmo-detonado-pokemon-platinum-sinnoh.html
 "kanto:cerulean-city|route24-rival-scene":{"region":"Kanto","area":"Cerulean City","section":"3_3","group":"Cerulean City","label":"Cerulean City","roomOnly":true,"message":"Approach the north bridge from Cerulean City to meet Gary before the Nugget Bridge trainers. His original actor is on the city side of the boundary; current position and encounter trigger are not certified.","appearanceKey":"object7","appearanceScript":"unresolved","appearanceGraphics":72,"appearanceX":22,"appearanceZ":0,"appearanceName":"Rival Gary"},
 "sinnoh:pokemon-league|league-barry-scene":{"region":"Sinnoh","area":"Pokémon League","section":"175","group":"Pokémon League","label":"Pokémon League · North Pokémon Center 1F","roomOnly":true,"message":"Meet Barry in the north Pokémon Center before starting the League attempt. In the original scene he enters from a doorway and moves to the player; the sprite is an appearance reference, not his live position.","appearanceKey":"o5","appearanceScript":0,"appearanceGraphics":148,"appearanceX":11,"appearanceZ":11,"appearanceName":"Rival Barry"},
 "sinnoh:spear-pillar|spear-grunts-scene":{"region":"Sinnoh","area":"Spear Pillar","section":"220","group":"Spear Pillar","label":"Spear Pillar · section 220","roomOnly":true,"message":"The two entrance guards belong to the same documented double battle. The original approach tile starts the pair encounter; do not infer a separate route or battle for each actor.","appearanceKey":"o0","appearanceScript":6,"appearanceGraphics":125,"appearanceX":30,"appearanceZ":48,"appearanceName":"Galactic Grunt (female)","alternateKey":"o3","alternateScript":6,"alternateGraphics":124,"alternateX":32,"alternateZ":48,"alternateName":"Galactic Grunt (male)","sharedTrigger":true,"triggerKey":"c0","triggerScript":3,"triggerVariable":16536,"triggerValue":0,"triggerX":31,"triggerZ":48,"triggerWidth":1,"triggerLength":1},
 "sinnoh:spear-pillar|spear-commanders-scene":{"region":"Sinnoh","area":"Spear Pillar","section":"220","group":"Spear Pillar","label":"Spear Pillar · section 220","roomOnly":true,"message":"Fight Mars and Jupiter together with Barry before entering the Distortion World. The original approach strip starts the partner encounter. The commander appearances are not current battle positions.","appearanceKey":"o2","appearanceScript":8,"appearanceGraphics":121,"appearanceX":33,"appearanceZ":32,"appearanceName":"Commander Mars","alternateKey":"o4","alternateScript":7,"alternateGraphics":123,"alternateX":29,"alternateZ":32,"alternateName":"Commander Jupiter","sharedTrigger":true,"triggerKey":"c1","triggerScript":5,"triggerVariable":16536,"triggerValue":1,"triggerX":30,"triggerZ":32,"triggerWidth":3,"triggerLength":1},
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
// Exact paired native trainer groups, already mapped to one source-listed trainer identity.
// Do not choose one participant or infer a path through either actor.

function pairedTrainerRoom(ref,id,kind){
 const key=ref.routeId+'|'+id, r=Object.hasOwn(pairedTrainerRooms,key)&&pairedTrainerRooms[key];
 if(!r||kind!=='trainers'||ref.region!==r.region||ref.area!==r.area)return null;
 const hit=ref.trainers?.filter(t=>t.id===id)||[];
 if(hit.length!==1||hit[0].name!==r.pairTrainerName||hit[0].identityUnknown||hit[0].stageUnresolved)return null;
 const links=Object.entries(ref.mapInteractionLinks||{}).filter(([,m])=>m?.trainerId===id);
 if(links.length!==2||![[r.appearanceKey,r.appearanceScript],[r.alternateKey,r.alternateScript]].every(([k,script])=>links.filter(([key,m])=>key===r.section+':'+k&&m.kind==='interaction'&&m.script===script&&m.name===r.pairTrainerName).length===1))return null;
 return {...r,kind:'rooms',id,routeId:ref.routeId};
}
// Exact original-game reference identities, not current PokeMMO state.
// https://github.com/pret/pokeheartgold/blob/8b64f1e27998b3fd16611f1b8a2c31e0fc5796fa/include/constants/maps.h
// The first object in the six source event tables provides the appearance.
// Will–Karen are fixed-facing scripted interactions. Lance/Silver instead
// have a coordinate event that begins the original battle, not a stand tile.
// See the pinned event and script references in the Johto finale source review.
const johtoFinaleRooms=Object.freeze([
 ['indigo-plateau','elite-four-will-1','Elite Four Will','301','Will','https://pokemmo.shoutwiki.com/wiki/Indigo_Plateau_(Johto)',true,360,2,6,10,15,0,true,null,'272_T10R0201'],
 ['indigo-plateau','elite-four-koga-2','Elite Four Koga','302','Koga','https://pokemmo.shoutwiki.com/wiki/Indigo_Plateau_(Johto)',true,361,2,6,11,15,0,true,null,'273_T10R0301'],
 ['indigo-plateau','elite-four-bruno-3','Elite Four Bruno','303','Bruno','https://pokemmo.shoutwiki.com/wiki/Indigo_Plateau_(Johto)',true,362,2,6,10,15,0,true,null,'274_T10R0401'],
 ['indigo-plateau','elite-four-karen-4','Elite Four Karen','304','Karen','https://pokemmo.shoutwiki.com/wiki/Indigo_Plateau_(Johto)',true,363,2,6,10,15,0,true,null,'275_T10R0501'],
 ['indigo-plateau','champion-lance-5','Champion Lance','305','Lance','https://pokemmo.shoutwiki.com/wiki/Indigo_Plateau_(Johto)',true,364,0,6,6,15,0,false,[16583,5,10],'276_T10R0601'],
 ['victory-road','rival-silver','Rival Silver','179','3F','https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Johto)',false,148,2,33,29,0,522,false,[16581,37,21],'172_D43R0103']
].map(([areaId,trainer,name,section,room,source,rematchListed,graphics,script,x,z,movement,flag,landmark,trigger,eventFile])=>{
 const area=areaId==='indigo-plateau'?'Indigo Plateau':'Victory Road',routeId='johto:'+areaId;
 const appearance={appearanceKey:'o0',appearanceScript:script,appearanceGraphics:graphics,appearanceX:x,appearanceZ:z,appearanceMovement:movement,appearanceFlag:flag,appearanceName:name};
 const cue=landmark?{appearanceLandmark:true}:trigger?{triggerRequiresAppearance:true,triggerKey:'c0',triggerScript:1,triggerVariable:trigger[0],triggerValue:0,triggerX:trigger[1],triggerZ:trigger[2],triggerWidth:3,triggerLength:1}:{};
 return Object.freeze({routeId,trainerId:'npc:'+routeId+':'+trainer,name,section,room,source,rematchListed,area,region:'Johto',roomId:'johto-finale-'+trainer,...appearance,...cue,originalSceneSource:'https://github.com/pret/pokeheartgold/blob/8b64f1e27998b3fd16611f1b8a2c31e0fc5796fa/files/fielddata/eventdata/zone_event/'+eventFile+'.json'});
}));
// Derive native map-card associations from the same reviewed Guide metadata.
// These map-only records are not new trainers, live encounter positions or
// pathfinding stops. No copied coordinate/identity table on the server.
const johtoFinaleActorRole='Native object — role unverified';
function johtoFinaleActorRecords(){
 return johtoFinaleRooms.map(r=>({code:'IPKE',section:r.section,area:r.area,key:r.appearanceKey,type:'object',role:johtoFinaleActorRole,script:r.appearanceScript,graphics:r.appearanceGraphics,x:r.appearanceX,z:r.appearanceZ,movement:r.appearanceMovement,flag:r.appearanceFlag,name:r.name,kind:'interaction',giftIds:[],trainerId:r.trainerId,source:r.source,originalRoleSource:r.originalSceneSource,mapOnly:true,johtoFinaleReference:true,evidence:'Original source-linked trainer reference only. Exact current placement, battle activation and walking route are unverified.'}));
}
function johtoFinaleCardSlot(region,section,key){
 return region==='Johto'?johtoFinaleRooms.find(r=>r.section===String(section)&&r.appearanceKey===key)||null:null;
}
function johtoFinaleMapReference(region,section,m){
 const r=johtoFinaleCardSlot(region,section,m?.key);
 const type=m?.type==='regional'?m.nativeMarkerType:m?.type;
 return r&&m.referenceJohtoFinale===true&&m.referenceCandidate===true&&m.referenceTrainer===true&&m.referenceMapOnly===true&&m.referenceKind==='interaction'&&m.referenceArea===r.area&&m.referenceSource===r.source&&(m.referenceLabel??m.label)===r.name&&
  type==='object'&&m.role===johtoFinaleActorRole&&m.script===r.appearanceScript&&m.graphics===r.appearanceGraphics&&m.x===r.appearanceX&&m.z===r.appearanceZ&&m.movement===r.appearanceMovement&&m.flag===r.appearanceFlag&&!m.nativeTrainerName&&!m.nativeItemName?r:null;
}
function johtoFinaleTrainerIdentity(ref,id){
 const r=johtoFinaleRooms.find(x=>x.trainerId===id);
 const rows=Array.isArray(ref?.trainers)?ref.trainers.filter(t=>t.id===id):[],t=rows[0];
 return r&&ref?.region===r.region&&(ref.routeId??ref.id)===r.routeId&&(ref.area??ref.name)===r.area&&(ref.requestedArea===undefined||ref.requestedArea===r.area)&&ref.source?.url===r.source&&rows.length===1&&t.name===r.name&&t.rematchListed===r.rematchListed&&!t.identityUnknown&&!t.stageUnresolved&&!t.reportedUnavailable?r:null;
}
function johtoFinaleRoomSpec(spec){
 const league=spec.area==='Indigo Plateau';
 const {appearanceKey,appearanceScript,appearanceGraphics,appearanceX,appearanceZ,appearanceMovement,appearanceFlag,appearanceName,originalSceneSource}=spec;
 const cue=spec.appearanceLandmark?{appearanceLandmark:true}:spec.triggerRequiresAppearance?{triggerRequiresAppearance:true,triggerKey:spec.triggerKey,triggerScript:spec.triggerScript,triggerVariable:spec.triggerVariable,triggerValue:spec.triggerValue,triggerX:spec.triggerX,triggerZ:spec.triggerZ,triggerWidth:spec.triggerWidth,triggerLength:spec.triggerLength}:{};
 return {region:'Johto',area:spec.area,section:spec.section,group:spec.area,label:spec.area+' · '+(league?spec.room+'’s room':spec.room),roomOnly:true,johtoFinaleRoom:true,
  appearanceKey,appearanceScript,appearanceGraphics,appearanceX,appearanceZ,appearanceMovement,appearanceFlag,appearanceName,originalSceneSource,...cue,
  message:league?'Enter '+spec.name+'’s original reference room. '+(spec.appearanceLandmark?'Look for the original trainer reference. ':'The original approach strip begins the champion encounter. ')+'Confirm the actual victory in the current League attempt.':'Look for Rival Silver near the League-side exit on the original third floor. The original approach strip begins the rival encounter. Confirm the actual battle before proceeding.',kind:'rooms',id:spec.roomId,routeId:spec.routeId};
}
function guideRoomReference(ref,goal){
 if(!ref||!goal||goal[1]!=='rooms'||goal[0]!==ref.routeId)return null;
 const finale=johtoFinaleRooms.find(r=>r.routeId===goal[0]&&r.roomId===goal[2]);
 if(finale)return ref.region===finale.region&&ref.area===finale.area?johtoFinaleRoomSpec(finale):null;
 const key=goal[0]+'|'+goal[2],floor=reviewedFloorRoomIndex.get(key),spec=Object.hasOwn(guideRoomReferences,key)?guideRoomReferences[key]:Object.hasOwn(pairedTrainerRooms,key)?pairedTrainerRooms[key]:floor?reviewedFloorRoom(floor):null;
 return spec&&ref.region===spec.region&&ref.area===spec.area&&(!['unova:dragonspiral-tower|dragonspiral-jump-room','unova:dragonspiral-tower|dragonspiral-ring-room'].includes(key)||ref.source?.url===spec.source||(ref.kind==='rooms'&&ref.source===spec.source))?{...spec,kind:'rooms',id:goal[2],routeId:goal[0]}:null;
}
function guideRoomMatch(d){
 if(d?.kind!=='rooms')return null;
 const r=guideRoomReference(d,[d.routeId,d.kind,d.id]);
 return r&&Object.keys(r).length===Object.keys(d).length&&Object.keys(r).every(k=>r[k]===d[k])?r:null;
}
// The approved original rooms each have one native, non-regional cell.
// This is solely a floor selection; no coordinate or destination pin is implied.

function unovaGuideRoomIndex(d,views,version){
 const r=guideRoomMatch(d);
 if(version!=='v122'||r?.region!=='Unova'||!r.roomOnly||!Array.isArray(views))return null;
 // Exact original view shape for source-listed trainer area/floor references.
 // This is map selection only; never create a destination pin or route.
 const area=reviewedMmoTrainerAreas.find(s=>s.region==='Unova'&&s.routeId===r.routeId&&s.room===r.id&&s.view)||reviewedUnovaCollectibleAreas.find(s=>s.routeId===r.routeId&&s.room===r.id)||reviewedUnovaSummaryRooms.find(s=>s.routeId===r.routeId&&s.room===r.id);
 if(area){
  const spec=area.view||reviewedMmoTrainerAreas.find(s=>s.room===area.viewRoom&&s.routeId===area.routeId)?.view;if(!spec||r.section!==String(spec.zone))return null;
  const matches=views.flatMap((v,i)=>v?.zone===spec.zone&&(v.matrix===spec.matrix||spec.matrix===null&&v.matrix==null)?[{v,i}]:[]);
  if(matches.length!==1)return null;const {v,i}=matches[0];
  if(v.kind!=='native'||v.label!==area.label||v.w!==spec.w||v.h!==spec.h||!Array.isArray(v.cells)||v.cells.length!==spec.cells.length)return null;
  const cells=v.cells.map(c=>({x:c.x,y:c.y,size:c.size})).sort((a,b)=>a.x-b.x||a.y-b.y);
  if(!cells.every((c,j)=>c.x===spec.cells[j].x&&c.y===spec.cells[j].y&&c.size===spec.cells[j].size))return null;
  if(![...spec.anchors,...(area.anchors||[])].every(a=>{const hits=(v.markers||[]).filter(m=>m.key===a.key);return hits.length===1&&Object.keys(a).every(k=>k==='destination'?hits[0].destination?.name===a.destination.name&&hits[0].destination?.zone===a.destination.zone:hits[0][k]===a[k]);}))return null;
  return i;
 }
 const scoped=Object.hasOwn(plasmaTrainerRooms,r.routeId)?plasmaTrainerRooms[r.routeId].filter(x=>x.room===r.id):[];
 const orbs=r.routeId==='unova:marvelous-bridge'&&r.id==='shadow-triad-orbs';
 const collection=unovaCollectionRooms.filter(s=>s.routeId===r.routeId&&s.room===r.id);
 const villa=r.routeId==='unova:undella-town'&&r.id==='riches-villa-scene';
 const zone=villa?414:collection.length===1?collection[0].zone:r.routeId==='unova:dragonspiral-tower'&&r.id==='dragonspiral-jump-room'?209:r.routeId==='unova:dragonspiral-tower'&&r.id==='dragonspiral-ring-room'?211:orbs?263:r.routeId==='unova:celestial-tower'&&r.id==='official-defog-room'?342:r.routeId==='unova:nuvema-town'&&r.id==='looker-downstairs-room'?390:scoped.length===1?scoped[0].zone:null;
 if(zone===null||r.section!==String(zone))return null;
 const matches=views.flatMap((v,i)=>v?.zone===zone?[{v,i}]:[]);
 if(matches.length!==1)return null;
 const {v,i}=matches[0],c=v.cells?.[0];
 const spec=scoped.length===1?scoped[0]:null;
 if(collection.length===1&&collection[0].mapArea==='Musical Theater'){
  const exits=(v.markers||[]).filter(m=>m?.key==='77:0'),m=exits[0];
  if(exits.length!==1||m.type!=='warp'||m.conditional!==false||m.oneWay||m.arrivalKey!=='62:6'||m.destination?.name!=='Nimbasa City'||m.destination.zone!==62||m.destination.matrix!=='0')return null;
 }

 if(villa){
  const pick=key=>(v.markers||[]).filter(m=>m?.key===key);
  const doors=pick('414:0'),door=doors[0],buyers=pick('414:actor:0'),buyer=buyers[0],dracos=pick('414:actor:1'),draco=dracos[0];
  if(doors.length!==1||door.type!=='warp'||door.conditional!==false||door.oneWay||door.arrivalKey!=='412:1'||door.destination?.name!=='Undella Town'||door.destination.zone!==412||door.destination.matrix!=='0'||buyers.length!==1||buyer.type!=='actor'||buyer.script!==10472||buyer.label!=='Relic item buyer'||dracos.length!==1||draco.type!=='actor'||draco.script!==3||draco.label!=='Draco (Villa of the Riches)'||draco.conditional!==true)return null;
 }
 if(orbs){
  const cells=v.cells,w=6,h=2;
  return v.kind==='native'&&v.matrix==null&&v.label===r.label&&v.w===w&&v.h===h&&Array.isArray(cells)&&cells.length===w*h&&cells.every(c=>Number.isSafeInteger(c.x)&&Number.isSafeInteger(c.y)&&c.x>=0&&c.x<w&&c.y>=0&&c.y<h&&c.size===1)&&new Set(cells.map(c=>c.x+','+c.y)).size===w*h&&Array.isArray(v.markers)&&orbScene.keys.every(k=>{const hits=v.markers.filter(m=>m.key===k);return hits.length===1&&hits[0].type==='actor'&&hits[0].script===2000&&hits[0].conditional===true&&hits[0].referenceMapOnly===true&&hits[0].referenceKind==='interaction'&&hits[0].referenceSource===orbScene.source})?i:null;
 }
 if(spec?.requireActors){
  // The forest chase spans a complete reviewed 4×3 interior, while the
  // rescue is a single native cell. Require exact occupied cell coverage
  // and the recorded group actor keys, not merely the zone number.
  const w=spec.viewWidth,h=spec.viewHeight,cells=v.cells;
  return v.kind==='native'&&v.matrix==null&&v.label===r.label&&v.w===w&&v.h===h&&Array.isArray(cells)&&cells.length===w*h&&cells.every(c=>Number.isSafeInteger(c.x)&&Number.isSafeInteger(c.y)&&c.x>=0&&c.x<w&&c.y>=0&&c.y<h&&c.size===1)&&new Set(cells.map(c=>c.x+','+c.y)).size===w*h&&Array.isArray(v.markers)&&spec.actorKeys.every(k=>{const hits=v.markers.filter(m=>m.key===k);return hits.length===1&&hits[0].type==='actor'&&hits[0].referenceMapOnly===true&&hits[0].referenceKind==='interaction'})?i:null;
 }
 return v.kind==='native'&&v.matrix==null&&v.label===r.label&&v.w===1&&v.h===1&&Array.isArray(v.cells)&&v.cells.length===1&&c?.x===0&&c.y===0&&c.size===1?i:null;
}
// The hosted original-map annotations are source-linked only when their
// original key, script, sprite and anchor all agree (beta-map-content-links).
// Match the selected *group room*, never assign a battle card to one Grunt.
function unovaAppearanceGroup(d){
 if(!d||d.region!=='Unova'||d.kind!=='rooms'||!guideRoomMatch(d))return null;
 const groups=Object.hasOwn(plasmaTrainerRooms,d.routeId)?plasmaTrainerRooms[d.routeId]:[];
 const group=groups.find(s=>s.room===d.id&&String(s.zone)===d.section);
 if(group)return {id:group.groupId,keys:group.actorKeys,source:group.source};
 const gift=reviewedUnovaCollectibleAreas.find(s=>s.routeId===d.routeId&&s.room===d.id&&s.section===d.section&&s.groupLinks?.length);
 if(gift?.role&&gift.groupLinks.every(a=>a.id===gift.role.id&&a.source===gift.groupLinks[0].source))return {id:gift.role.id,keys:gift.groupLinks.map(a=>a.key),source:gift.groupLinks[0].source};
 if(d.routeId==='unova:marvelous-bridge'&&d.id==='shadow-triad-orbs'&&d.section==='263')return {id:orbScene.id,keys:orbScene.keys,source:orbScene.source};
 // The available Chargestone basement image is partial. These are the
 // existing reviewed group-link identities, not invented battle positions.
 if(d.routeId==='unova:chargestone-cave'&&d.id==='mmo-unova-196'&&d.section==='196'){
  const s=reviewedMmoTrainerAreas.find(x=>x.routeId===d.routeId&&x.room===d.id);
  const source=s?.view?.anchors?.find(a=>a.key==='196:actor:4')?.referenceSource;
  return source?{id:'interaction:unova:chargestone-cave:plasma-b1f-story',keys:[3,4,5,6,7,10,11].map(n=>'196:actor:'+n),source}:null;
 }
 return null;
}
function unovaRoomAppearanceRefs(ref,d){
 const group=unovaAppearanceGroup(d);
 if(!group||ref?.region!==d.region||ref.routeId!==d.routeId||ref.area!==d.area||ref.requestedArea&&ref.requestedArea!==ref.area)return null;
 // Recheck the canonical room from the source record so absent, stale or
 // ambiguous battle/gift records cannot introduce an appearance by themselves.
 const canonical=guideObjectiveDescriptor(ref,JSON.stringify([d.routeId,'rooms',d.id]));
 if(!canonical||!guideRoomMatch(canonical)||canonical.id!==d.id||canonical.section!==d.section)return null;
 const roles=Array.isArray(ref.npcs)?ref.npcs.filter(n=>n?.id===group.id):[],role=roles[0];
 if(roles.length!==1||role.source!==group.source||typeof role.name!=='string'||role.identityUnknown||role.stageUnresolved||role.reportedUnavailable)return null;
 const links=Object.entries(ref.mapInteractionLinks||{}).filter(([,r])=>r?.id===group.id);
 if(links.length!==group.keys.length||!group.keys.every(key=>links.filter(([k,r])=>k===key&&r.kind==='interaction'&&r.source===group.source&&r.name===role.name&&Number.isSafeInteger(r.script)&&!r.trainerId).length===1))return null;
 return Object.freeze({routeId:d.routeId,room:d.id,section:d.section,groupId:group.id,source:group.source,label:role.name,actors:Object.freeze(group.keys.map(key=>Object.freeze({key,script:ref.mapInteractionLinks[key].script})))});
}
function unovaRoomAppearanceActors(d,proof,views,view,version){
 const group=unovaAppearanceGroup(d);
 if(!group||!proof||proof.routeId!==d.routeId||proof.room!==d.id||proof.section!==d.section||proof.groupId!==group.id||proof.source!==group.source||typeof proof.label!=='string'||!Array.isArray(proof.actors)||proof.actors.length!==group.keys.length||!group.keys.every(k=>proof.actors.filter(a=>a?.key===k&&Number.isSafeInteger(a.script)).length===1))return [];
 const index=unovaGuideRoomIndex(d,views,version);
 if(!Number.isInteger(index)||views[index]!==view||!Array.isArray(view.markers))return [];
 const matches=[];
 for(const expected of proof.actors){
  const hits=view.markers.filter(m=>m?.key===expected.key);
  // Some reviewed artwork omits a chunk. Missing actors remain unknown;
  // any competing or inconsistent *present* actor fails the group closed.
  if(!hits.length)continue;
  if(hits.length!==1)return [];
  const m=hits[0];
  if(m.type!=='actor'||m.script!==expected.script||m.label!==proof.label||m.referenceSource!==group.source||m.referenceCandidate!==true||m.referenceKind!=='interaction'||m.referenceMapOnly!==true||!Number.isFinite(m.x)||!Number.isFinite(m.y)||!view.cells.some(c=>m.x>=c.x&&m.y>=c.y&&m.x<c.x+c.size&&m.y<c.y+c.size))return [];
  matches.push(m);
 }
 return matches;
}
// Source-listed moving story scenes with a validated original room.
 // Reuse only the exact source-linked identity, never its old coordinates.
const movingStoryScenes=Object.freeze({
 'unova:driftveil-city|mmo-unova-96':['Driftveil City','Bianca','Look for Bianca near the northwest Route 6 approach'],
 'unova:driftveil-city|mmo-unova-gift-96-fly':['Driftveil City','Bianca','Receive HM Fly from Bianca in the same encounter'],
 'unova:castelia-city|castelia-bianca-gate':['Castelia Gate','Bianca','Look for Bianca in the gate toward Route 4'],
 'unova:route-2|mmo-unova-319':['Route 2','Bianca','Look for Bianca near the north end before Striaton City'],
 'unova:route-8|mmo-unova-345':['Route 8','Bianca','Look for Bianca on the approach to Tubeline Bridge'],
 'unova:route-8|mmo-unova-gift-345-restore':['Route 8','Bianca','Receive the Full Restore from Bianca after the battle'],
 'unova:route-3|mmo-unova-321':['Route 3','Cheren','Look for Cheren west of the preschool twins'],
 'unova:route-2|mmo-unova-gift-319-mom-shoes':['Route 2','Mom','Look for Mom just after the Accumula gate'],
 'unova:opelucid-city|mmo-unova-gift-120-master':['Opelucid City','Professor Juniper','Look for Professor Juniper outside the gym after the Legend Badge']
});
const movingStoryIdentity=Object.freeze({
 Bianca:[391,'391:actor:1',8,134,9,2,'Rival Bianca','interaction',true,'https://pokemmo.shoutwiki.com/w/index.php?title=Nuvema_Town&oldid=65402'],
 Cheren:[391,'391:actor:0',7,7,6,5,'Rival Cheren','interaction',true,'https://pokemmo.shoutwiki.com/w/index.php?title=Nuvema_Town&oldid=65402'],
 Mom:[390,'390:actor:0',2,147,6,5,'Mom','gift',false,'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'],
 'Professor Juniper':[396,'396:actor:0',2,105,4,5,'Professor Juniper','interaction',false,'https://www.pikammo.fr/Pokemmo/en/locations/nuvema-town']
});
function movingStoryAppearance(d,area,view,catalog){
 const room=guideRoomMatch(d),scene=room&&movingStoryScenes[room.routeId+'|'+room.id];
 if(!scene||area?.name!==scene[0]||!Array.isArray(area.views)||catalog?.version!=='v122'||!Array.isArray(catalog.areas)||!catalog.areas.includes(area)||catalog.areas.filter(a=>a.name===area.name).length!==1||unovaGuideRoomIndex(d,area.views,catalog.version)!==area.views.indexOf(view)||!area.views.includes(view))return null;
 const [zone,key,script,sprite,x,y,label,kind,trainer,source]=movingStoryIdentity[scene[1]];
 const matches=catalog.areas.filter(a=>a.name==='Nuvema Town');if(matches.length!==1||!Array.isArray(matches[0].views))return null;
 const rooms=matches[0].views.filter(v=>v.zone===zone&&v.matrix==null);
 if(rooms.length!==1)return null;const bedroom=rooms[0],cell=bedroom.cells?.[0];
 if(bedroom.kind!=='native'||bedroom.w!==1||bedroom.h!==1||bedroom.cells?.length!==1||cell.x!==0||cell.y!==0||cell.size!==1||!Array.isArray(bedroom.markers))return null;
 const hits=bedroom.markers.filter(m=>m?.key===key),m=hits[0];
 if(hits.length!==1||m.type!=='actor'||m.script!==script||m.sprite!==sprite||m.x!==(x+.5)/32||m.y!==(y+.5)/32||m.label!==label||m.referenceCandidate!==true||m.referenceKind!==kind||(m.referenceTrainer===true)!==trainer||m.referenceSource!==source)return null;
 return {sprite:m.sprite,label:scene[1],source:m.referenceSource,note:scene[2]+' · exact position unverified'};
}
// Four-region generic battle rooms. Reuse the existing source-listed role
// keys: they identify original actor appearances, not individual MMO battles.
function regionalAppearanceRoles(d){
 if(!d||!['Kanto','Johto','Hoenn','Sinnoh'].includes(d.region)||d.kind!=='rooms'||!guideRoomMatch(d))return null;
 const floor=reviewedFloorRoomIndex.get(d.routeId+'|'+d.id);
 if(floor&&floor.region===d.region&&floor.section===d.section)return floor.roles;
 const group=Object.hasOwn(regionalGroupedTrainerRooms,d.routeId)?regionalGroupedTrainerRooms[d.routeId]:null;
 if(group&&group.region===d.region&&group.room===d.id&&group.roleKeys.every(k=>k.startsWith(d.section+':')))return group.roleKeys.map((key,i)=>({key,npcId:group.roleIds[i],source:group.roleSource}));
 // Four source-linked generic Grunts in Magma Hideout's reviewed original
 // chamber. Do not infer the historical table's individual battle mapping.
 if(d.routeId==='hoenn:magma-hideout'&&d.id==='mmo-floor-24_87'&&d.section==='24_87'){
  return [0,1,2,3].map(n=>({key:'24_87:object'+n,npcId:'map-battle-role:bpee:24_87:object'+n,source:'https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/'}));
 }
 return null;
}
function regionalRoomAppearanceRefs(ref,d){
 const roles=regionalAppearanceRoles(d);
 if(!roles?.length||ref?.region!==d.region||ref.routeId!==d.routeId||ref.area!==d.area||ref.requestedArea&&ref.requestedArea!==ref.area||!Array.isArray(ref.npcs))return null;
 // The complete original room source (including source anchor items, where
 // applicable) must still validate before its generic roles can be shown.
 const canonical=guideObjectiveDescriptor(ref,JSON.stringify([d.routeId,'rooms',d.id]));
 if(!canonical||!guideRoomMatch(canonical)||canonical.id!==d.id||canonical.section!==d.section)return null;
 const actors=[];
 for(const role of roles){
  const l=ref.mapInteractionLinks?.[role.key],matches=ref.npcs.filter(n=>n?.id===role.npcId),n=matches[0];
  if(!l||l.kind!=='interaction'||l.npcId!==role.npcId||l.source!==role.source||l.trainerId||!Array.isArray(l.giftIds)||l.giftIds.length||typeof l.name!=='string'||!(l.script==='unresolved'||Number.isSafeInteger(l.script))||(role.script!==undefined&&l.script!==role.script)||(role.name!==undefined&&l.name!==role.name)||matches.length!==1||n.kind!==(role.roleKind||'Battle reference')||n.source!==role.source||n.name!==l.name||n.itemIds?.length!==0||n.identityUnknown||n.stageUnresolved||n.reportedUnavailable)return null;
  actors.push(Object.freeze({key:role.key.slice(d.section.length+1),npcId:role.npcId,script:l.script,source:role.source,label:l.name}));
 }
 return Object.freeze({routeId:d.routeId,room:d.id,section:d.section,actors:Object.freeze(actors)});
}
function regionalRoomAppearanceActors(d,proof,sectionId,s,unit){
 const roles=regionalAppearanceRoles(d);
 if(!roles?.length||!proof||proof.routeId!==d.routeId||proof.room!==d.id||proof.section!==d.section||String(sectionId)!==d.section||s?.complete_terrain!==true||![1,32].includes(unit)||!Array.isArray(s.markers)||!Array.isArray(s.cells)||!Array.isArray(s.bounds)||s.bounds.length!==4||!s.bounds.every(Number.isFinite)||!Array.isArray(proof.actors)||proof.actors.length!==roles.length||!roles.every(r=>proof.actors.filter(a=>a?.key===r.key.slice(d.section.length+1)&&a.npcId===r.npcId&&a.source===r.source&&(r.script===undefined||a.script===r.script)&&(r.name===undefined||a.label===r.name)).length===1))return [];
 const [x,z,x1,z1]=s.bounds,matches=[];
 for(const expected of proof.actors){
  const hits=s.markers.filter(m=>m?.key===expected.key);if(!hits.length)continue;
  if(hits.length!==1)return [];
  const m=hits[0];
  // Older generic-role annotations need not include referenceMapOnly, but
  // must identify an exact source NPC role, never a linked trainer or gift.
  if(m.type!=='object'||m.role!=='Trainer encounter'||m.script!==expected.script||m.referenceCandidate!==true||m.referenceKind!=='interaction'||m.referenceNpc!==true||m.referenceTrainer===true||m.referenceGift===true||m.referenceArea!==d.area||m.referenceLabel!==expected.label||m.referenceSource!==expected.source||!Number.isSafeInteger(m.graphics)||typeof m.nativeTrainerName!=='string'||!m.nativeTrainerName||typeof m.nativeTrainerClass!=='string'||!m.nativeTrainerClass||!Number.isSafeInteger(m.x)||!Number.isSafeInteger(m.z)||m.x<x*unit||m.z<z*unit||m.x>=x1*unit||m.z>=z1*unit||!s.cells.some(c=>m.x>=c.x*unit&&m.z>=c.z*unit&&m.x<(c.x+(c.w||1))*unit&&m.z<(c.z+(c.h||1))*unit))return [];
  matches.push(m);
 }
 return matches;
}
// Temporary Guide story sprites use only the selected, already-validated
// original scene actors. Do not place a ghost on a competing source tile,
// uncovered artwork, or an alternate actor's staging position. The caller
// still owns the scene's current objective and must not use these as path
// targets, completion evidence or a live player/NPC location.
function temporaryStoryActorPlacements(actors,view,region,unit=32){
 if(!Array.isArray(actors)||actors.length>100||!Array.isArray(view?.markers)||!Array.isArray(view.cells))return [];
 const unova=region==='Unova';
 if(unova?view.kind!=='native':view.complete_terrain!==true||![1,32].includes(unit)||!Array.isArray(view.bounds)||view.bounds.length!==4||!view.bounds.every(Number.isFinite))return [];
 const [ox,oz,x1,z1]=unova?[0,0,view.w,view.h]:view.bounds;
 if(![ox,oz,x1,z1].every(Number.isFinite)||x1<=ox||z1<=oz)return [];
 const xy=m=>unova?[m?.x,m?.y]:[m?.x,m?.z];
 const onTile=(n,a,b)=>{const [x,y]=xy(n);return x===a&&y===b;};
 const out=[];
 for(const m of [...new Set(actors)]){
  if(!m||!view.markers.includes(m)||m.type!==(unova?'actor':'object')||typeof m.key!=='string'||view.markers.filter(n=>n?.key===m.key).length!==1)continue;
  const [a,b]=xy(m);
  if(![a,b].every(Number.isFinite)||(unova?!(a*32%1===.5&&b*32%1===.5):![a,b].every(Number.isSafeInteger)))continue;
  const x=unova?a*32:a-ox*unit+.5,y=unova?b*32:b-oz*unit+.5;
  const areaWidth=(x1-ox)*(unova?32:unit),areaHeight=(z1-oz)*(unova?32:unit);
  if(x<0||y<0||x>=areaWidth||y>=areaHeight||!view.cells.some(c=>unova?a>=c.x&&b>=c.y&&a<c.x+c.size&&b<c.y+c.size:a>=c.x*unit&&b>=c.z*unit&&a<(c.x+(c.w||1))*unit&&b<(c.z+(c.h||1))*unit))continue;
  if(view.markers.some(n=>n!==m&&['actor','object','interactable','warp'].includes(n.type)&&onTile(n,a,b)))continue;
  if(unova&&(!Number.isInteger(m.sprite)||m.sprite<0||m.sprite>=3000||![m.sw,m.sh].every(n=>Number.isFinite(n)&&n>0&&n<=128))||!unova&&(!Number.isSafeInteger(m.graphics)||m.graphics<0))continue;
  out.push({actor:m,x,y});
 }
 return out;
}
function roomAppearanceRefs(ref,d){return d?.region==='Unova'?unovaRoomAppearanceRefs(ref,d):regionalRoomAppearanceRefs(ref,d);}
// A verified original actor identity can supply an appearance preview only.
 // Its staging coordinate is never exposed as the objective position.
function guideRoomAppearance(descriptor,section,markers){
 const r=guideRoomMatch(descriptor);
 if(!r?.appearanceKey||String(section)!==r.section||!Array.isArray(markers))return null;
 const hits=markers.filter(m=>m?.key===r.appearanceKey);
 if(hits.length!==1)return null;
 const m=hits[0];
 return m.type==='object'&&m.script===r.appearanceScript&&m.graphics===r.appearanceGraphics&&m.x===r.appearanceX&&m.z===r.appearanceZ&&(r.appearanceMovement===undefined||m.movement===r.appearanceMovement)&&(r.appearanceFlag===undefined||m.flag===r.appearanceFlag)&&(r.appearanceNativeTrainerName===undefined||m.nativeTrainerName===r.appearanceNativeTrainerName&&m.nativeTrainerClass===r.appearanceNativeTrainerClass)?m:null;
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
 // Shared script scenes require both exact original actors as well as the
 // coordinate event. A partial or conflicting native payload is not enough.
 if(r.sharedTrigger&&(!guideRoomAppearance(descriptor,section,markers)||!guideRoomAlternateAppearance(descriptor,section,markers)))return null;
 if(r.triggerRequiresAppearance&&!guideRoomAppearance(descriptor,section,markers))return null;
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
 return m.type==='object'&&m.script===r.alternateScript&&m.graphics===r.alternateGraphics&&m.x===r.alternateX&&m.z===r.alternateZ&&(r.alternateNativeTrainerName===undefined||m.nativeTrainerName===r.alternateNativeTrainerName&&m.nativeTrainerClass===r.alternateNativeTrainerClass)?m:null;
}
// These source-reviewed actors are specifically documented in a transient
// story scene. Their original staging tiles are not ordinary present-day NPC
// locations. In Guide, omit the raw staging marker unless it is the selected
// target; the existing scene overlay can show the exact reviewed appearance.
// Do not apply broadly to every conditional original marker, moving trainer,
// permanent gift giver, or alternate form (e.g. restored Bill).
const guideTransientStoryRoles=Object.freeze([
 ['kanto:route-22','late-rival-scene'],['kanto:cerulean-city','route24-rival-scene'],
 ['kanto:pokemon-tower','tower-gary-scene'],['kanto:route-25','bill-ticket'],
 ['johto:cherrygrove-city','johto-route29-rival'],['johto:ecruteak-city','ecruteak-rocket-scene'],
 ['johto:goldenrod-radio-tower','johto-rainbow-wing'],['johto:dragon-s-den','johto-rising-badge'],
 ['johto:team-rocket-hq','hq-ariana-scene',true],
 ['hoenn:route-119','route119-fly-reward',true],['hoenn:lavaridge-town','lavaridge-go-goggles',true],
 ['hoenn:sootopolis-city','wallace-waterfall'],['hoenn:slateport-city','slateport-aqua-first'],
 ['hoenn:slateport-city','slateport-aqua-second'],['hoenn:seafloor-cavern','seafloor-archie-scene'],
 ['sinnoh:jubilife-city','jubilife-galactic-scene',true],['sinnoh:spear-pillar','spear-grunts-scene',true],
 ['sinnoh:spear-pillar','spear-commanders-scene',true],['sinnoh:veilstone-city','veilstone-dex-grunts-scene',true],
 ['sinnoh:pokemon-league','league-barry-scene'],['sinnoh:twinleaf-town','sinnoh-parcel'],
 ['sinnoh:lake-verity','sinnoh-lake-intro'],['sinnoh:floaroma-meadow','meadow-grunt-first'],
 ['sinnoh:floaroma-meadow','meadow-grunt-second']
]);
function guideStoryStagingActors(region,section,markers){
 if(!['Kanto','Johto','Hoenn','Sinnoh'].includes(region)||!Array.isArray(markers))return [];
 const out=new Set();
 for(const [routeId,id,alternate] of guideTransientStoryRoles){
  const spec=guideRoomReferences[routeId+'|'+id];
  if(spec?.region!==region||spec.section!==String(section))continue;
  const d={...spec,kind:'rooms',id,routeId};
  const primary=guideRoomAppearance(d,section,markers);
  if(primary)out.add(primary);
  if(alternate){const other=guideRoomAlternateAppearance(d,section,markers);if(other)out.add(other);}
 }
 return [...out];
}
// Two original appearances of one canonical joint battle. Reuse the normal
// map interaction candidate and exact canonical links; a partial or mixed
// pair never authorizes a Guide card, and neither actor becomes a walk pin.
// Context cards for separate visits and consecutive battles, not joint
// trainers. Match the sole reviewed original actor; never place later members.
// Reviewed room-only battle objectives carry identity, not actor placement.
// Anonymous role groups are room references only. Reuse the canonical
// objective and appearance-role validators instead of assigning trainers
// to any original actor. The source URL is the reviewed area's own listing.
function anonymousRoomBattleContext(room,key,raw,ref){
 if(!room||!key||key[0]!==room.routeId||ref?.routeId!==room.routeId||ref.region!==room.region||ref.area!==room.area||ref.requestedArea!==room.area||
  !Array.isArray(ref.trainers)||!Array.isArray(ref.npcs)||!ref.mapInteractionLinks||typeof ref.mapInteractionLinks!=='object'||Array.isArray(ref.mapInteractionLinks))return null;
 const plasma=room.region==='Unova'&&(plasmaTrainerRooms[room.routeId]||[]).find(s=>s.room===room.id);
 const regional=Object.hasOwn(regionalGroupedTrainerRooms,room.routeId)?regionalGroupedTrainerRooms[room.routeId]:null;
 const spec=plasma||regional?.room===room.id&&regional;
 if(!spec||ref.source?.url!=='https://pokemmo.shoutwiki.com/wiki/'+spec.area.replaceAll(' ','_'))return null;
 const ids=spec.trainerIds;
 if(!(key[1]==='rooms'&&key[2]===room.id||key[1]==='trainers'&&ids.includes(key[2])))return null;
 if(ref.trainers.some(t=>!t||typeof t!=='object')||ref.npcs.some(n=>!n||typeof n!=='object')||Object.values(ref.mapInteractionLinks).some(l=>!l||typeof l!=='object'||ids.includes(l.trainerId)))return null;
 const rows=ids.map(id=>{
  const matches=ref.trainers.filter(t=>t.id===id),t=matches[0];
  if(matches.length!==1||t.identityUnknown||t.stageUnresolved||t.reportedUnavailable||t.availabilityDisputed||t.repeat||
   (t.additionalSources!==undefined&&!Array.isArray(t.additionalSources)))return null;
  const d=guideObjectiveDescriptor(ref,JSON.stringify([room.routeId,'trainers',id]));
  return guideRoomMatch(d)&&d.id===room.id&&d.section===room.section?t:null;
 });
 if(rows.some(t=>!t))return null;
 const canonical=guideObjectiveDescriptor(ref,raw);
 if(!guideRoomMatch(canonical)||canonical.id!==room.id||canonical.section!==room.section||!roomAppearanceRefs(ref,room))return null;
 return {room,raw,cardArea:room.area,trainers:key[1]==='trainers'?[rows[ids.indexOf(key[2])]]:rows,requiresGroupActors:true};
}
// Bell Tower's original rooftop actor is not the story activation tile.
 // Expose the independently listed boss card as room context; preserve both
 // phases, not a single combined roster or a card attached to a Kimono Girl.
function roofBossRoomContext(room,key,raw,ref){
 const id='npc:johto:bell-tower:roof-ho-oh-boss-encounter',source='https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/';
 if(room?.routeId!=='johto:bell-tower'||room.id!=='ho-oh-roof-scene'||!key||key[0]!==room.routeId||!(key[1]==='trainers'&&key[2]===id||key[1]==='rooms'&&key[2]===room.id)||ref?.region!=='Johto'||ref.routeId!==room.routeId||ref.area!=='Bell Tower'||ref.requestedArea!==room.area||ref.source?.url!=='https://pokemmo.shoutwiki.com/wiki/Bell_Tower'||!Array.isArray(ref.trainers)||!ref.mapInteractionLinks||typeof ref.mapInteractionLinks!=='object'||Array.isArray(ref.mapInteractionLinks))return null;
 const links=Object.entries(ref.mapInteractionLinks).filter(([,l])=>l?.trainerId===id),link=ref.mapInteractionLinks['340:o5'];
 if(links.length!==1||links[0][0]!=='340:o5'||link.kind!=='interaction'||link.script!==1||link.source!==source||link.name!=='Ho-Oh boss encounter'||link.npcId||!Array.isArray(link.giftIds)||link.giftIds.length)return null;
 const rows=ref.trainers.filter(t=>t?.id===id),t=rows[0],d=guideObjectiveDescriptor(ref,JSON.stringify([room.routeId,'trainers',id]));
 if(rows.length!==1||!guideRoomMatch(d)||d.id!==room.id||d.section!==room.section||t.reportedUnavailable||t.availabilityDisputed||t.repeat||t.rematchListed!==false||!Array.isArray(t.battlePhases)||t.battlePhases.length!==2||!['First Phase','Second Phase'].every((name,i)=>t.battlePhases[i]?.name===name&&Array.isArray(t.battlePhases[i].team)&&t.battlePhases[i].team.length>0))return null;
 return {room,raw,cardArea:room.area,trainers:[t],requiresSceneActor:true};
}
function reviewedRoomBattleContext(goal,raw,ref){
 const room=guideRoomMatch(goal),key=parseGuideObjective(raw);
 const group=room&&reviewedTrainerGroupScenes.find(s=>s.room===room.id&&s.routeId===room.routeId&&s.room!=='winstrate-family-scene');
 const mmo=room&&reviewedMmoTrainerAreas.find(s=>s.room===room.id&&s.routeId===room.routeId);
 const floor=room&&reviewedFloorRoomIndex.get(room.routeId+'|'+room.id);
 const spec=group||mmo||floor;
 if(!spec)return roofBossRoomContext(room,key,raw,ref)||anonymousRoomBattleContext(room,key,raw,ref);
 if(!key||key[0]!==spec.routeId)return null;
 const expected=group?group.ids.map((id,i)=>({id,name:group.names[i],floor:group.floor,source:group.trainerSource,rematchListed:false})):spec.trainers;
 const ids=expected.map(t=>t.id),cardArea=spec.mapArea||spec.area;
 if(!(key[1]==='rooms'&&key[2]===spec.room||key[1]==='trainers'&&ids.includes(key[2]))||
  ref?.region!==spec.region||ref.area!==spec.area||ref.requestedArea!==cardArea||ref.routeId!==spec.routeId||ref.source?.url!==spec.source||!Array.isArray(ref.trainers)||!ref.mapInteractionLinks||typeof ref.mapInteractionLinks!=='object'||Array.isArray(ref.mapInteractionLinks))return null;
 if(floor&&!reviewedFloorGroup(ref,floor))return null;
 const canonical=guideObjectiveDescriptor(ref,raw);
 if(!canonical||!guideRoomMatch(canonical)||canonical.id!==room.id||canonical.routeId!==room.routeId)return null;
 // Any new individual map binding takes precedence over a room-only card.
 if(Object.values(ref.mapInteractionLinks).some(l=>ids.includes(l?.trainerId)))return null;
 const rows=expected.map(e=>{
  const matches=ref.trainers.filter(t=>t?.id===e.id),t=matches[0];
  if(matches.length!==1||t.name!==e.name||(!floor&&(t.rematchListed??null)!==(e.rematchListed??null))||t.identityUnknown||t.stageUnresolved||t.reportedUnavailable||t.availabilityDisputed||t.repeat||(t.floor??null)!==(e.floor??null)||(t.source??null)!==(e.source??null))return null;
  const d=guideObjectiveDescriptor(ref,JSON.stringify([spec.routeId,'trainers',e.id]));
  return guideRoomMatch(d)&&d.id===spec.room?t:null;
 });
 if(rows.some(t=>!t))return null;
 return {room,raw,cardArea,trainers:key[1]==='trainers'?[rows[ids.indexOf(key[2])]]:rows};
}
function reviewedRoomBattleCandidate(m,ref,region){
 if(m?.type!=='guide-room-battle'||m.sectionId!==m.room?.section||m.room?.region!==region)return null;
 return reviewedRoomBattleContext(m.room,m.objective,ref);
}
function trainerVisitScene(region,section,markers,goal,ref){
 const room=guideRoomMatch(goal);
 const phase=room?.id==='late-rival-scene'&&room.routeId==='kanto:route-22',sequence=room?.id==='winstrate-family-scene'&&room.routeId==='hoenn:route-111';
 if(!(phase||sequence)||room.region!==region||room.section!==String(section)||ref?.region!==region||ref?.routeId!==room.routeId||ref?.area!==room.area||ref?.requestedArea!==room.area||!Array.isArray(markers))return null;
 const source=phase?'https://pokemmo.shoutwiki.com/wiki/Gary':'https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_111';
 if(ref.source?.url!==(phase?'https://pokemmo.shoutwiki.com/wiki/Kanto_Route_22':source)||!guideRoomMatch(guideObjectiveDescriptor(ref,JSON.stringify([room.routeId,'rooms',room.id]))))return null;
 const hits=markers.filter(m=>m?.key==='object0'),m=hits[0],link=ref.mapInteractionLinks?.[room.section+':object0'];
 if(hits.length!==1||!link||m.type!=='object'||m.role!=='Native object — role unverified'||m.script!=='unresolved'||m.graphics!==(phase?72:19)||m.x!==(phase?25:13)||m.z!==(phase?4:114)||phase&&guideRoomAppearance(room,section,markers)!==m||m.referenceCandidate!==true||m.referenceTrainer!==true||m.referenceKind!=='interaction'||m.referenceArea!==room.area||m.referenceLabel!==(phase?'Rival Gary (Route 22)':'Winstrate Victor')||m.referenceSource!==source||link.source!==source||m.referenceEvidence!==link.evidence||typeof link.evidence!=='string'||!link.evidence.trim()||m.nativeItemName||m.referenceNpc||m.referenceGift||m.referenceTrade||m.referenceShop||m.referenceSharedTilePhase||link.npcId||link.tradeId||link.shopName||link.giftIds?.length)return null;
 if(phase?(m.referenceMapOnly!==true||link.trainerPhaseId!=='kanto-route22-rival'||link.trainerSequenceId):(m.referenceMapOnly===true||link.trainerSequenceId!=='hoenn-winstrate-family'||link.trainerPhaseId))return null;
 const interaction=regionalInteractionCandidate({...m,type:'regional',sectionId:room.section},ref),rows=phase?interaction?.trainerPhases:interaction?.trainerSequence;
 if(!rows||rows.length!==(phase?2:4)||interaction.gifts.length||rows.some(t=>t.identityUnknown||t.stageUnresolved||t.reportedUnavailable||t.repeat))return null;
 // One source link starts the encounter; later members cannot silently
 // acquire another independent map location from an outdated catalogue.
 const scoped=Object.entries(ref.mapInteractionLinks||{}).filter(([,l])=>rows.some(t=>t.id===l.trainerId)||l.trainerPhaseId===link.trainerPhaseId&&!!link.trainerPhaseId||l.trainerSequenceId===link.trainerSequenceId&&!!link.trainerSequenceId);
 if(scoped.length!==1||scoped[0][0]!==room.section+':object0')return null;
 return {room,actor:m,interaction,phase:!!phase};
}
function trainerVisitSceneCandidate(m,ref){
 if(m?.visitGuideScope!==true||m.type!=='regional'||m.nativeMarkerType!=='object')return null;
 const hit=trainerVisitScene(ref?.region,m.sectionId,m.visitGuideActors,m.visitGuideRoom,ref);
 if(!hit||!['key','role','script','graphics','x','z','movement','flag','referenceArea','referenceLabel','referenceSource','referenceEvidence','referenceCandidate','referenceTrainer','referenceKind','referenceMapOnly','referenceGift','referenceNpc','referenceShop','referenceTrade','referenceSharedTilePhase'].every(k=>hit.actor[k]===m[k])||m.nativeItemName)return null;
 return hit.interaction;
}
function pairedTrainerScene(region,section,markers,goal,ref){
 const room=guideRoomMatch(goal);
 if(!room?.pairTrainerId||room.region!==region||String(section)!==room.section||ref?.requestedArea!==room.area||ref?.area!==room.area||ref?.region!==region||ref?.routeId!==room.routeId||!pairedTrainerRoom(ref,room.pairTrainerId,'trainers'))return null;
 const actors=[guideRoomAppearance(room,section,markers),guideRoomAlternateAppearance(room,section,markers)];
 if(!actors.every(Boolean)||actors[0]===actors[1])return null;
 const interactions=actors.map(m=>{
  const link=ref.mapInteractionLinks[room.section+':'+m.key];
  if(m.role!=='Trainer encounter'||m.referenceCandidate!==true||m.referenceTrainer!==true||m.referenceKind!=='interaction'||m.referenceArea!==room.area||m.referenceLabel!==room.pairTrainerName||m.referenceSource!==link.source||typeof link.source!=='string'||!link.source||m.referenceEvidence!==link.evidence||typeof link.evidence!=='string'||!link.evidence||m.nativeItemName||m.referenceNpc||m.referenceGift||m.referenceShop||m.referenceTrade||m.referenceSharedTilePhase||link.npcId||link.tradeId||link.shopName)return null;
  const match=regionalInteractionCandidate({...m,type:'regional',sectionId:room.section},ref);
  return match?.trainer?.id===room.pairTrainerId&&!match.trainer.identityUnknown&&!match.trainer.stageUnresolved&&!match.trainer.reportedUnavailable&&!match.trainerSequence&&!match.trainerPhases?match:null;
 });
 if(interactions.some(x=>!x)||interactions[0].trainer!==interactions[1].trainer||JSON.stringify(interactions[0].giftIds)!==JSON.stringify(interactions[1].giftIds))return null;
 return {room,actors,interactions};
}
function pairedTrainerSceneCandidate(m,ref){
 if(m?.pairedGuideScope!==true||m.type!=='regional'||m.nativeMarkerType!=='object')return null;
 const hit=pairedTrainerScene(ref?.region,m.sectionId,m.pairedGuideActors,m.pairedGuideRoom,ref);
 if(!hit)return null;
 const index=hit.actors.findIndex(a=>a.key===m.key);
 if(index<0)return null;
 const a=hit.actors[index];
 if(!['role','script','graphics','x','z','referenceArea','referenceLabel','referenceSource','referenceEvidence','referenceCandidate','referenceTrainer','referenceKind','referenceMapOnly','referenceGift','referenceNpc','referenceShop','referenceTrade','referenceSharedTilePhase'].every(k=>a[k]===m[k])||m.nativeItemName)return null;
 return hit.interactions[index];
}
// A paired encounter is one shared reference, not a sprite-to-roster binding.
 // Reuse the original room evidence; keep the trainer identities in the
 // existing source catalog. No individual trainer map link is created.
function sharedSinnohScene(region,section,markers){
 if(region!=='Sinnoh'||!Array.isArray(markers))return null;
 const scene=sharedStoryTrainerScenes.find(s=>s.region===region&&s.section===String(section));
 if(!scene)return null;
 const room=guideRoomReference(scene,[scene.routeId,'rooms',scene.room]);
 if(!room)return null;
 const actors=[guideRoomAppearance(room,section,markers),guideRoomAlternateAppearance(room,section,markers)];
 if(!actors.every(m=>m&&!m.nativeTrainerName&&!m.nativeItemName&&!m.referenceCandidate&&!m.referenceTrainer&&!m.referenceNpc&&!m.referenceGift&&!m.referenceShop&&!m.referenceTrade))return null;
 return {room,actors};
}
function sharedSinnohSceneCandidate(m,ref){
 if(m?.type!=='regional'||m.nativeMarkerType!=='object'||m.sharedSceneScope!==true)return null;
 const hit=sharedSinnohScene(ref?.region,m.sectionId,m.sharedSceneActors);
 if(!hit||hit.room.id!==m.sharedSceneRoom||ref.area!==hit.room.area||ref.requestedArea!==ref.area||ref.routeId!==hit.room.routeId)return null;
 const actor=hit.actors.find(a=>a.key===m.key);
 if(!actor||!['script','graphics','x','z','movement','flag'].every(k=>actor[k]===m[k])||m.referenceCandidate||m.nativeTrainerName||m.nativeItemName)return null;
 const spec=sharedStoryTrainerScenes.find(s=>s.routeId===ref.routeId&&s.room===hit.room.id);
 if(!spec||ref.source?.url!==spec.source||!Array.isArray(ref.trainers))return null;
 const trainers=spec.trainers.map(t=>{
  const rows=ref.trainers.filter(r=>r.id===t.id),r=rows[0];
  return rows.length===1&&r.name===t.name&&r.floor===t.floor&&r.location===t.location&&r.notes===t.notes&&
   !r.identityUnknown&&!r.stageUnresolved&&!r.reportedUnavailable&&!r.repeat&&r.rematchListed===false&&
   (!r.source||r.source===spec.source)&&!Object.values(ref.mapInteractionLinks||{}).some(l=>l.trainerId===r.id)?r:null;
 });
 return trainers.every(Boolean)?{name:'Galactic Grunts · shared encounter',trainers,source:spec.source}:null;
}
// Source-reviewed moving trainer previews. Room geometry is owned by
// guideRoomReferences; existing map links and canonical rosters remain
// authoritative. Cerulean is the one explicit cross-area display binding.
const sceneTrainerRefs=Object.freeze({
 'kanto:cerulean-city|route24-rival-scene':{cardArea:'Route 24',cardRoute:'kanto:route-24',trainerId:'npc:kanto:route-24:rival-gary',name:'Rival Gary',source:'https://pokemmo.shoutwiki.com/wiki/Kanto_Route_24',variantSource:'https://pokemmo.shoutwiki.com/wiki/Gary',starters:['Squirtle','Bulbasaur','Charmander'],crossArea:true,movement:8,flag:60},
 'kanto:pokemon-tower|tower-gary-scene':{trainerId:'npc:kanto:pokemon-tower:rival-gary-area',name:'Rival Gary',source:'https://pokemmo.shoutwiki.com/wiki/Pokémon_Tower',linkSource:'https://pokemmo.shoutwiki.com/wiki/Gary',variantSource:'https://pokemmo.shoutwiki.com/wiki/Gary',starters:['Squirtle','Bulbasaur','Charmander']},
 'sinnoh:pokemon-league|league-barry-scene':{trainerId:'npc:sinnoh:pokemon-league:rival-barry',name:'Rival Barry',source:'https://pokemmo.shoutwiki.com/wiki/Sinnoh_Pok%C3%A9mon_League',linkSource:'https://pokemmo.shoutwiki.com/wiki/Sinnoh_Pok%C3%A9mon_League',variantSource:'https://pokemmo.shoutwiki.com/wiki/Sinnoh_Pok%C3%A9mon_League',starters:['Piplup','Turtwig','Chimchar']},
 'sinnoh:floaroma-meadow|meadow-grunt-first':{trainerId:'npc:sinnoh:floaroma-meadow:galactic-grunt-a',name:'Galactic Grunt A',source:'https://pokemmo.shoutwiki.com/wiki/Floaroma_Meadow',linkSource:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html',trainerSource:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'},
 'sinnoh:floaroma-meadow|meadow-grunt-second':{trainerId:'npc:sinnoh:floaroma-meadow:galactic-grunt-b',name:'Galactic Grunt B',source:'https://pokemmo.shoutwiki.com/wiki/Floaroma_Meadow',linkSource:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html',trainerSource:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'},
 'johto:ecruteak-city|ecruteak-rocket-scene':{trainerId:'npc:johto:ecruteak-city:rocket-grunt',name:'Rocket Grunt',source:'https://pokemmo.shoutwiki.com/wiki/Ecruteak_City',linkSource:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726',trainerSource:'https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945'},
 'hoenn:slateport-city|slateport-aqua-first':{trainerId:'npc:hoenn:slateport-city:grunt-1',name:'Team Aqua Grunt',linkName:'Team Aqua Grunt · first museum battle',source:'https://pokemmo.shoutwiki.com/wiki/Slateport_City',linkSource:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-hoenn.html',trainerSource:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'},
 'hoenn:slateport-city|slateport-aqua-second':{trainerId:'npc:hoenn:slateport-city:grunt-2',name:'Team Aqua Grunt',linkName:'Team Aqua Grunt · second museum battle',source:'https://pokemmo.shoutwiki.com/wiki/Slateport_City',linkSource:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-hoenn.html',trainerSource:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'},
 'hoenn:seafloor-cavern|seafloor-archie-scene':{trainerId:'npc:hoenn:seafloor-cavern:aqua-admin-archie-deepest-room',name:'Aqua Admin Archie',source:'https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern',linkSource:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-hoenn.html'}
});
const ceruleanRivalScene='kanto:cerulean-city|route24-rival-scene';
function sceneTrainerRoom(key){
 const spec=Object.hasOwn(sceneTrainerRefs,key)?sceneTrainerRefs[key]:null;
 const r=spec&&guideRoomReferences[key];
 if(!r)return null;
 const [routeId,id]=key.split('|'),room=guideRoomReference({...r,routeId},[routeId,'rooms',id]);
 return room?{room,spec,cardArea:spec.cardArea||room.area,cardRoute:spec.cardRoute||room.routeId,key}:null;
}
function sceneTrainerActor(hit,section,markers){
 const {room,spec}=hit,actor=guideRoomAppearance(room,section,markers);
 if(!actor||actor.role!=='Native object — role unverified'||actor.nativeTrainerName||actor.nativeItemName)return null;
 if(spec.crossArea){
  // Original named LOCALID_CERULEAN_RIVAL: movement 8 and hide flag 0x03C.
  // Unresolved native script plus exact original metadata is the only bind.
  if(actor.movement!==spec.movement||actor.flag!==spec.flag||actor.referenceCandidate||actor.referenceTrainer||actor.referenceGift||actor.referenceNpc||actor.referenceTrade||actor.referenceShop||actor.referenceMapOnly)return null;
 }else if(actor.referenceCandidate!==true||actor.referenceTrainer!==true||actor.referenceMapOnly!==true||actor.referenceKind!=='interaction'||actor.referenceArea!==room.area||actor.referenceLabel!==(spec.linkName||spec.name)||actor.referenceSource!==spec.linkSource||actor.referenceGift||actor.referenceNpc||actor.referenceTrade||actor.referenceShop)return null;
 return actor;
}
function individualStoryScene(region,section,markers,goal=null){
 // Only the city-side Gary association is new in ordinary Map. All other
 // entries are already mapped and gain a preview only for the exact goal.
 const key=goal?goal.routeId+'|'+goal.id:ceruleanRivalScene,hit=sceneTrainerRoom(key);
 if(!hit||hit.room.region!==region||String(section)!==hit.room.section||goal&&!guideRoomMatch(goal))return null;
 const actor=sceneTrainerActor(hit,section,markers);
 return actor?{...hit,actor}:null;
}
function individualStorySceneReference(region,m){
 if(m?.type!=='regional'||m.nativeMarkerType!=='object'||m.sceneTrainerScope!==true)return null;
 const hit=sceneTrainerRoom(m.sceneTrainerKey);
 if(!hit||hit.room.region!==region||m.sectionId!==hit.room.section)return null;
 return sceneTrainerActor(hit,m.sectionId,[{...m,type:m.nativeMarkerType}])?hit:null;
}
function individualStorySceneCandidate(m,ref){
 const hit=individualStorySceneReference(ref?.region,m);
 if(!hit||ref.area!==hit.cardArea||ref.requestedArea!==hit.cardArea||ref.routeId!==hit.cardRoute||ref.source?.url!==hit.spec.source||!Array.isArray(ref.trainers))return null;
 const {spec}=hit,rows=ref.trainers.filter(t=>t.id===spec.trainerId),t=rows[0];
 if(rows.length!==1||t.name!==spec.name||t.identityUnknown||t.stageUnresolved||t.reportedUnavailable||t.repeat||t.rematchListed!==false||(t.source||null)!==(spec.trainerSource||null))return null;
 if(spec.variantSource&&(t.variantSource!==spec.variantSource||!Array.isArray(t.teamVariants)||t.teamVariants.length!==spec.starters.length||!spec.starters.every(starter=>t.teamVariants.filter(v=>v.starter===starter&&Array.isArray(v.team)&&v.team.length&&v.team.every(p=>typeof p.species==='string'&&p.species&&Number.isInteger(p.level))).length===1)))return null;
 if(spec.crossArea){
  if(Object.values(ref.mapInteractionLinks||{}).some(l=>l.trainerId===spec.trainerId))return null;
 }else{
  const linked=regionalInteractionCandidate(m,ref);
  if(!linked||linked.trainerId!==spec.trainerId||linked.trainer!==t||linked.source!==spec.linkSource||linked.name!==(spec.linkName||spec.name)||linked.gifts.length||linked.trainerSequence||linked.trainerPhases||linked.npc||linked.trade||linked.shopName)return null;
 }
 return {...hit,trainer:t};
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

function storyLandmarkSpec(d){
 if(d?.region!=='Unova'||d.expected!=='unova-story-landmark')return null;
 const k=d.routeId+'|'+d.id,r=Object.hasOwn(unovaStoryLandmarks,k)&&unovaStoryLandmarks[k];
 return r&&d.kind===(r.kind||'trainers')&&d.area===r.area&&d.section===String(r.view.zone)&&d.key===(r.door?.key??null)?r:null;
}
function guideStoryLandmarkView(d,v,reverse=false){
 const r=storyLandmarkSpec(d),q=reverse?r?.reverseView:r?.view;
 if(!q||v?.kind!==q.kind||v.zone!==q.zone||(v.matrix??null)!==(q.matrix??null)||v.w!==q.w||v.h!==q.h)return false;
 // The new Victory Road stairs refer only to occupied, complete native
 // interior views. Incomplete outdoor surfaces and arbitrary cells fail closed.
 return (r.routeId!=='unova:victory-road'&&!r.source)||Array.isArray(v.cells)&&v.cells.length===v.w*v.h&&v.cells.every(c=>Number.isSafeInteger(c.x)&&Number.isSafeInteger(c.y)&&c.x>=0&&c.x<v.w&&c.y>=0&&c.y<v.h&&c.size===1)&&new Set(v.cells.map(c=>c.x+','+c.y)).size===v.w*v.h;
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
// Nimbasa's original south-entrance rescue scene has two conditional
// Plasma actors and the Day-Care Man. They describe one required battle
// and a distinct reward; do not turn the old positions into battle tiles.
function nimbasaRescueSceneActors(d,area,view,catalogVersion){
 if(d?.region!=='Unova'||d.area!=='Nimbasa City'||area?.name!=='Nimbasa City'||catalogVersion!=='v122'||!Array.isArray(area.views)||!area.views.includes(view)||area.views.filter(v=>v.zone===62&&v.matrix==='0').length!==1||view.kind!=='native'||view.zone!==62||view.matrix!=='0'||view.w!==2||view.h!==2||!Array.isArray(view.cells)||view.cells.length!==4||!view.cells.every(c=>Number.isInteger(c.x)&&Number.isInteger(c.y)&&c.x>=0&&c.x<2&&c.y>=0&&c.y<2&&c.size===1)||new Set(view.cells.map(c=>c.x+','+c.y)).size!==4||!Array.isArray(view.markers))return null;
 const plasma='https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/';
 const specs=[['62:actor:8',1+15.5/32,1+17.5/32,98,'Team Plasma (Day-Care rescue)',plasma],['62:actor:9',1+16.5/32,1+18.5/32,98,'Team Plasma (Day-Care rescue)',plasma],['62:actor:10',1+12.5/32,1+18.5/32,28,'Day-Care Man (Bicycle)','https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city']];
 const actors=specs.map(([key,x,y,sprite,label,source])=>{const hits=view.markers.filter(m=>m?.key===key),m=hits[0];return hits.length===1&&m.type==='actor'&&m.script===2000&&m.conditional===true&&m.referenceCandidate===true&&m.referenceKind==='interaction'&&m.referenceMapOnly===true&&m.sprite===sprite&&m.x===x&&m.y===y&&m.label===label&&m.referenceSource===source&&[m.sw,m.sh].every(n=>Number.isFinite(n)&&n>0&&n<=128)?m:null;});
 if(!actors.every(Boolean))return null;
 const battle=d.kind==='trainers'&&d.id==='npc:unova:nimbasa-city:team-plasma-grunt'&&d.routeId==='unova:nimbasa-city'&&d.section==='62'&&d.key===null&&d.expected==='unova-story-landmark';
 const gift=d.kind==='items'&&d.id==='bike'&&d.section==='62'&&d.key==='62:actor:10'&&d.script===2000&&d.expected==='interaction';
 return {all:actors,active:battle?actors:gift?[actors[2]]:[],note:battle?'Original rescue scene: one required Grunt battle; current positions unverified':gift?'Original Day-Care Man after the battle; current position unverified':''};
}
// In the original Cold Storage container, Cheren and the Plasma group
// precede Clay's custody scene. PokeMMO's guide records four required trainer
// battles, not eight individual original actors. Show only the active phase;
// the old positions are illustrative and never battle or walking tiles.
function originalUnovaStoryActors(d,area,view,version,name,zone,specs){
 if(d?.region!=='Unova'||d.area!==name||area?.name!==name||version!=='v122'||!Array.isArray(area.views)||!area.views.includes(view)||area.views.filter(v=>v.zone===zone&&v.matrix==null).length!==1||view.kind!=='native'||view.zone!==zone||view.matrix!=null||view.label!=='Section '+zone||view.w!==1||view.h!==1||!Array.isArray(view.cells)||view.cells.length!==1||view.cells[0].x!==0||view.cells[0].y!==0||view.cells[0].size!==1||!Array.isArray(view.markers))return null;
 const source='https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132';
 const all=specs.map(([id,script,sprite,x,y,label])=>{
  const hits=view.markers.filter(m=>m?.key===zone+':actor:'+id),m=hits[0];
  return hits.length===1&&m.type==='actor'&&m.script===script&&m.sprite===sprite&&m.x===(x+.5)/32&&m.y===(y+.5)/32&&m.label===label&&m.referenceSource===source&&m.referenceCandidate===true&&m.referenceKind==='interaction'&&m.referenceMapOnly===true&&[m.sw,m.sh].every(n=>Number.isFinite(n)&&n>0&&n<=128)?m:null;
 });
 return all.every(Boolean)&&temporaryStoryActorPlacements(all,view,'Unova').length===all.length?all:null;
}
function coldStorageSceneActors(d,area,view,catalogVersion){
 const group='Team Plasma (Cold Storage container)';
 const all=originalUnovaStoryActors(d,area,view,catalogVersion,'Cold Storage',193,[
  [3,3,7,3,17,'Cheren (container scene)'],[14,2000,89,5,17,'Clay (container rescue scene)'],
  [0,4,98,3,7,group],[1,5,98,4,7,group],[5,6,98,5,7,group],[6,7,99,3,8,group],
  [7,8,99,5,8,group],[8,9,98,3,9,group],[9,10,98,4,9,group],[10,11,99,5,9,group]
 ]);
 if(!all)return null;
 const cheren=d.section==='193'&&d.kind==='npcs'&&d.id==='interaction:unova:cold-storage:cheren-container'&&d.key==='193:actor:3'&&d.script===3&&d.expected==='interaction';
 const clay=d.section==='193'&&d.kind==='npcs'&&d.id==='interaction:unova:cold-storage:clay-container'&&d.key==='193:actor:14'&&d.script===2000&&d.expected==='interaction';
 const battle=d.kind==='rooms'&&d.id==='plasma-container-room'&&d.routeId==='unova:cold-storage'&&d.section==='193'&&guideRoomMatch(d);
 return {all,active:cheren||battle?[all[0],...all.slice(2)]:clay?[all[1]]:[],note:cheren||battle?'Original Cheren and Plasma scene: four required Grunt battles; Clay arrives afterward. Current positions unverified':clay?'Original Clay custody scene after the battles; current position unverified':''};
}
// The lower Relic Castle confrontation is a three-person scripted scene,
// not the later Ryoku encounter or the final Ghetsis battle.
function relicCastleSceneActors(d,area,view,catalogVersion){
 const all=originalUnovaStoryActors(d,area,view,catalogVersion,'Relic Castle',165,[
  [0,2000,100,17,19,'Ghetsis (Relic Castle story scene)'],
  [1,2000,97,14,18,'Alder (Relic Castle story scene)'],
  [2,2000,7,26,7,'Cheren (Relic Castle story scene)']
 ]);
 if(!all)return null;
 const ids=['ghetsis-story-clue','alder-castle-scene','cheren-castle-scene'];
 const active=d.section==='165'&&d.kind==='npcs'&&d.script===2000&&d.expected==='interaction'&&ids.some((id,i)=>d.id==='interaction:unova:relic-castle:'+id&&d.key==='165:actor:'+i);
 return {all,active:active?all:[],note:active?'Original Ghetsis, Alder and Cheren dialogue scene; no battle here. Current positions unverified':''};
}
function guideObjectiveDescriptor(ref,raw){
 const goal=parseGuideObjective(raw);
 if(!goal||goal[0]!==ref?.routeId)return null;
 const [,kind,id]=goal,unova=ref.region==='Unova';
 const finale=johtoFinaleRooms.find(r=>r.routeId===ref.routeId&&(kind==='trainers'&&r.trainerId===id||kind==='rooms'&&r.roomId===id));
 if(finale){
  const hits=(ref.trainers||[]).filter(t=>t?.id===finale.trainerId),t=hits[0];
  return ref.region===finale.region&&ref.area===finale.area&&ref.requestedArea===finale.area&&ref.source?.url===finale.source&&hits.length===1&&t.name===finale.name&&t.rematchListed===finale.rematchListed&&!t.identityUnknown&&!t.stageUnresolved&&!t.reportedUnavailable?johtoFinaleRoomSpec(finale):null;
 }
 // The source-listed crossing has two Route 27 mouths. Resolve their exact
 // identities in the pinned native release, not from guessed coordinates.
 if(kind==='exits'&&id==='johto-tohjo-east-exit'){
  return ref.region==='Johto'&&ref.routeId==='johto:tohjo-falls'&&ref.area==='Tohjo Falls'&&ref.requestedArea===ref.area&&ref.source?.url==='https://pokemmo.shoutwiki.com/wiki/Tohjo_Falls'?{kind,id,area:ref.area,region:ref.region,routeId:ref.routeId,section:null,directionalExit:'east-route27',referenceMapOnly:true}:null;
 }
 // The chamber has its own map name, but markers retain the canonical cave
 // reference area. Require the exact five reviewed records on this alias.
 if(unova&&ref.routeId==='unova:mistralton-cave'&&kind==='items'){
  const specs=guidanceChamberSpecs;
  if(Object.hasOwn(specs,id)){
   const [key,script,expected]=specs[id],rows=(ref.collectibles||[]).filter(i=>i?.id===id),hits=(ref.mapObjectiveItemLinks||[]).filter(r=>r?.id===id),item=rows[0],link=hits[0];
   return ref.area==='Mistralton Cave'&&ref.requestedArea==='Guidance Chamber'&&rows.length===1&&guidanceChamberRow(item,id)&&hits.length===1&&link.section==='335'&&link.key===key&&link.script===script&&link.kind===expected?{section:'335',key,script,expected,id,kind,area:ref.area,region:ref.region}:null;
  }
  if(ref.requestedArea==='Guidance Chamber')return null;
 }
 const summaryRoom=unova&&reviewedUnovaSummaryRooms.find(s=>s.routeId===ref.routeId&&(kind==='rooms'&&s.room===id||kind==='trainers'&&s.trainer?.id===id));
 if(summaryRoom){
  const s=summaryRoom;
  if(ref.area!==s.area||ref.source?.url!==s.source||(s.mapArea?ref.requestedArea!==s.mapArea:ref.requestedArea&&ref.requestedArea!==s.area))return null;
  if(s.trainer){const hits=(ref.trainers||[]).filter(t=>t.id===s.trainer.id),t=hits[0];if(hits.length!==1||!Object.keys(s.trainer).every(k=>t[k]===s.trainer[k])||t.identityUnknown||t.stageUnresolved||t.reportedUnavailable||t.availabilityDisputed)return null;}
  return guideRoomReference(ref,[s.routeId,'rooms',s.room]);
 }
 if(ref.requestedArea==='Castelia Gate')return null;
 // Gifts or collectibles with a reviewed area/floor only. Keep distinct
 // pickup IDs even when a story scene or two neighboring actors share a view.
 const collectible=unova&&reviewedUnovaCollectibleAreas.find(s=>s.routeId===ref.routeId&&(kind==='items'&&id===s.item.id||kind==='npcs'&&id===s.role?.id||kind==='rooms'&&id===s.room));
 if(collectible){
  const s=collectible,field=s.item.kind==='gift'?'gifts':'collectibles',hits=(ref[field]||[]).filter(x=>x.id===s.item.id),item=hits[0];
  const links=Object.entries(ref.mapInteractionLinks||{}).filter(([,l])=>s.role&&l.id===s.role.id||l.kind==='gift'&&l.id===s.item.id);
  // A later single exact actor or pickup association takes precedence.
  if(!s.groupLinks&&(links.length||ref.mapObjectiveItemLinks?.some(l=>l.id===s.item.id))){/* use the existing exact-marker logic below */}
  else{
   if(ref.area!==s.area||ref.requestedArea&&ref.requestedArea!==s.area||ref.source?.url!==s.source||(ref.source?.revision??null)!==s.revision||hits.length!==1||!Object.keys(s.item).every(k=>(item[k]??null)===s.item[k])||item.identityUnknown||item.stageUnresolved||item.reportedUnavailable||item.repeat||item.choiceGroup)return null;
   if(s.role){const roles=(ref.npcs||[]).filter(n=>n.id===s.role.id),n=roles[0];if(roles.length!==1||!Object.keys(s.role).every(k=>(n[k]??null)===s.role[k])||n.itemIds?.length!==1||n.itemIds[0]!==s.item.id||n.identityUnknown||n.stageUnresolved||n.reportedUnavailable)return null;}
   if(s.groupLinks&&(links.length!==s.groupLinks.length||!s.groupLinks.every(a=>links.some(([k,l])=>k===a.key&&Object.keys(a).filter(k=>k!=='key').every(k=>l[k]===a[k])))))return null;
   return guideRoomReference(ref,[s.routeId,'rooms',s.room]);
  }
 }
 const collection=unova&&unovaCollectionRooms.filter(s=>s.routeId===ref.routeId&&(kind==='items'&&s.id===id||kind==='rooms'&&s.room===id||kind==='npcs'&&s.npcId===id));
 if(collection&&collection.length===1){
  const s=collection[0];
  if(ref.area!==s.area||ref.source?.url!==s.source||ref.source?.revision!==s.revision||s.mapArea&&(ref.requestedArea!==s.mapArea))return null;
  const items=(s.kind==='gift'?ref.gifts:ref.collectibles)||[],hits=items.filter(x=>x.id===s.id),a=hits[0];
  if(hits.length!==1||a.name!==s.name||a.kind!==s.kind||a.location!==s.location||a.floor!==s.floor||a.quantity!==s.quantity||a.identityUnknown||a.stageUnresolved||a.repeat||a.reportedUnavailable||a.choiceGroup)return null;
  if(s.npcId){
   const roles=(ref.npcs||[]).filter(n=>n.id===s.npcId),n=roles[0];
   if(roles.length!==1||n.name!==s.npcName||n.source!==s.npcSource||n.itemIds?.length!==1||n.itemIds[0]!==s.id||n.identityUnknown||n.stageUnresolved||n.reportedUnavailable)return null;
  }
  return guideRoomReference(ref,[s.routeId,'rooms',s.room]);
 }
 if(ref.requestedArea==='Musical Theater')return null;

 if(unova&&ref.routeId==='unova:cold-storage'&&kind==='exits'&&id==='cold-storage-container-door'){
  // A separate landmark for crossing the ice, not a path through the puzzle.
  // Require the existing source-scoped group and validate both reciprocal
  // doorway identities at render time; neither mark grants battle credit.
  if(!guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'rooms','plasma-container-room'])))return null;
  const r=unovaStoryLandmarks[ref.routeId+'|'+id];
  return {kind,id,region:'Unova',area:ref.area,routeId:ref.routeId,section:String(r.view.zone),key:r.door.key,expected:'unova-story-landmark'};
 }

 // Validate the exact held reward, interaction and exchange record.
 // The returned reference selects a house, never a pickup or walking tile.
 const held=ref.region==='Johto'&&Object.hasOwn(heldRewardRooms,ref.routeId)&&heldRewardRooms[ref.routeId];
 if(held&&(kind==='items'&&id===held.item||kind==='rooms'&&id===held.room)){
  const gifts=(ref.gifts||[]).filter(g=>g?.id===held.item),g=gifts[0],link=ref.mapInteractionLinks?.[held.actor];
  if(ref.area!==held.area||gifts.length!==1||g.kind!=='gift'||g.name!==held.name||g.location!==held.location||g.quantity!==1||g.identityUnknown||g.stageUnresolved||g.reportedUnavailable||link?.kind!=='interaction'||link.name!==held.actorName||link.script!==held.script||!Array.isArray(link.giftIds)||link.giftIds.length)return null;
  if(held.npcId){
   const roles=(ref.npcs||[]).filter(n=>n.id===held.npcId),n=roles[0];
   if(roles.length!==1||n.kind!=='Pokémon loan'||n.name!==held.actorName||n.source!==held.source||n.itemIds?.length!==0||link.npcId!==held.npcId||link.source!==held.source||g.source!==held.source)return null;
  }else{
   const tradeId='item:'+held.item,trades=(ref.trades||[]).filter(t=>t.id===tradeId),t=trades[0];
   if(trades.length!==1||t.itemKey!==JSON.stringify([ref.routeId,'items',held.item])||t.input!==held.input||t.output!==held.output||t.held!==held.name||t.gender!==held.gender||t.source!==held.source||t.status!=='source-listed'||link.tradeId!==tradeId||link.tradeSource!==held.source||link.tradeInput!==held.input||link.tradeName!==held.output)return null;
  }
  return guideRoomReference(ref,[ref.routeId,'rooms',held.room]);
 }
 if(unova&&ref.routeId==='unova:marvelous-bridge'&&(kind==='items'&&orbScene.items.includes(id)||kind==='npcs'&&id===orbScene.id||kind==='rooms'&&id==='shadow-triad-orbs')){
  const gifts=ref.gifts||[],roles=(ref.npcs||[]).filter(n=>n.id===orbScene.id),n=roles[0],links=Object.entries(ref.mapInteractionLinks||{}).filter(([,l])=>l.id===orbScene.id);
  const valid=ref.area==='Marvelous Bridge'&&orbScene.items.every((k,i)=>{const hits=gifts.filter(g=>g.id===k),g=hits[0];return hits.length===1&&g.name===orbScene.names[i]&&g.kind==='gift'&&g.location==='Shadow Triad on first crossing'&&!g.identityUnknown&&!g.stageUnresolved&&!g.reportedUnavailable&&!g.repeat})&&roles.length===1&&n.kind==='Story gift'&&n.name==='Shadow Triad (three Orbs)'&&n.source===orbScene.source&&n.itemIds?.length===3&&orbScene.items.every(k=>n.itemIds.includes(k))&&links.length===3&&orbScene.keys.every(k=>links.some(([key,l])=>key===k&&l.kind==='interaction'&&l.script===2000&&l.source===orbScene.source));
  return valid?guideRoomReference(ref,[ref.routeId,'rooms','shadow-triad-orbs']):null;
 }

 // Source-reviewed regional collection room references. A current map item link takes
 // precedence; selecting the reference never implies the current tide.
 const roomItems=reviewedRegionalCollectionRooms.filter(s=>s.routeId===ref.routeId&&(kind==='items'&&s.id===id||kind==='rooms'&&s.room===id));
 if(roomItems.length===1){
  const s=roomItems[0],rows=(ref.collectibles||[]).filter(i=>i.id===s.id),a=rows[0];
  const mapped=(ref.mapObjectiveItemLinks||[]).some(i=>i.id===s.id);
  if(!mapped){
   if(ref.region!==s.region||ref.area!==s.area||ref.source?.url!==s.source||rows.length!==1||a.kind!==s.kind||a.name!==s.name||a.location!==s.location||a.quantity!==s.quantity||(a.note??null)!==(s.note??null)||(a.floor??null)!==(s.floor??null)||(s.requires&&JSON.stringify(a.requires)!==JSON.stringify(s.requires))||s.exactRecord&&(JSON.stringify(a.requires??null)!==JSON.stringify(s.requires??null)||(a.source??null)!==(s.itemSource??null)||(a.requirementsUnknown??null)!==(s.requirementsUnknown??null))||a.identityUnknown||a.stageUnresolved||a.reportedUnavailable||a.availabilityDisputed||a.choiceGroup||a.repeat)return null;
   return guideRoomReference(ref,[s.routeId,'rooms',s.room]);
  }
 }
 // Independently source-listed PokeMMO trainer areas, including additions
 // that cannot be matched to an original actor. Preserve exact IDs and
 // let a later reviewed individual actor association take precedence.
 const mmoArea=reviewedMmoTrainerAreas.filter(s=>s.routeId===ref.routeId&&(kind==='trainers'&&s.trainers.some(t=>t.id===id)||kind==='rooms'&&s.room===id));
 if(mmoArea.length===1){
  const s=mmoArea[0],targets=kind==='trainers'?s.trainers.filter(t=>t.id===id):s.trainers;
  if(!targets.some(t=>Object.values(ref.mapInteractionLinks||{}).some(l=>l.trainerId===t.id))){
   if(ref.region!==s.region||ref.area!==s.area||ref.source?.url!==s.source||s.view&&ref.requestedArea&&ref.requestedArea!==s.area||s.mapArea&&ref.requestedArea!==s.mapArea||!targets.length||!targets.every(t=>{const rows=(ref.trainers||[]).filter(r=>r.id===t.id),r=rows[0];return rows.length===1&&r.name===t.name&&(r.source??null)===(t.source??null)&&(r.floor??null)===(t.floor??null)&&(!s.view||((r.rematchListed??null)===(t.rematchListed??null)&&(r.location??null)===(t.location??null)))&&(!s.exactRecord||((r.location??null)===(t.location??null)&&(r.listedReward??null)===(t.reward??null)))&&(!t.levels||r.rematchListed===t.rematchListed&&Array.isArray(r.team)&&r.team.length===t.levels.length&&r.team.every((p,i)=>p.level===t.levels[i]))&&!r.identityUnknown&&!r.stageUnresolved&&!r.reportedUnavailable&&!r.availabilityDisputed&&!r.repeat;}))return null;
   return guideRoomReference(ref,[s.routeId,'rooms',s.room]);
  }
 }
 // These encounters are linked to an original scene, not to an individual
 // NPC. The exact source-listed trainers and existing Victor sequence must
 // remain present. Any later individual map link takes precedence.
 const groupScene=reviewedTrainerGroupScenes.find(s=>s.routeId===ref.routeId&&(kind==='trainers'&&s.ids.includes(id)||kind==='rooms'&&s.room===id));
 if(groupScene&&!(kind==='trainers'&&Object.values(ref.mapInteractionLinks||{}).some(l=>l.trainerId===id))){
  const s=groupScene;
  if(ref.region!==s.region||ref.area!==s.area||ref.source?.url!==s.source||!s.ids.every((tid,i)=>{
   const hits=(ref.trainers||[]).filter(t=>t.id===tid),t=hits[0];
   return hits.length===1&&t.name===s.names[i]&&(!s.floor||t.floor===s.floor)&&(!s.trainerSource||t.source===s.trainerSource)&&!t.identityUnknown&&!t.stageUnresolved&&!t.repeat;
  }))return null;
  if(s.room==='winstrate-family-scene'){
   const link=ref.mapInteractionLinks?.['0_26:object0'];
   if(!link||link.kind!=='interaction'||link.source!==s.source||!reviewedTrainerSequence({sectionId:'0_26',key:'object0',referenceTrainer:true,script:link.script},ref,link))return null;
  }else if(!s.ids.every(tid=>(ref.trainers||[]).find(t=>t.id===tid)?.rematchListed===false))return null;
  return guideRoomReference(ref,[s.routeId,'rooms',s.room]);
 }
 // Existing Guide scenes already identify the shared encounter. Allow the
 // same reviewed scene to open directly from either source-listed card.
 const shared=kind==='trainers'&&sharedStoryTrainerIndex.get(ref.routeId+'|'+id);
 if(shared&&!Object.values(ref.mapInteractionLinks||{}).some(l=>l.trainerId===id)){
  const valid=ref.region===shared.region&&ref.area===shared.area&&ref.source?.url===shared.source&&shared.trainers.every(t=>{const rows=(ref.trainers||[]).filter(r=>r.id===t.id),r=rows[0];return rows.length===1&&r.name===t.name&&r.floor===t.floor&&!r.identityUnknown&&!r.stageUnresolved&&!r.repeat&&!r.rematchListed;});
  return valid?guideRoomReference(ref,[ref.routeId,'rooms',shared.room]):null;
 }

 // Reviewed anonymous trainer floor references never override a later
 // exact actor association. The original group is not a completion event.
 const floor=kind==='trainers'?reviewedFloorTrainerIndex.get(ref.routeId+'|'+id):kind==='rooms'?reviewedFloorRoomIndex.get(ref.routeId+'|'+id):null;
 if(floor&&!(kind==='trainers'&&Object.values(ref.mapInteractionLinks||{}).some(l=>l.trainerId===id)))return reviewedFloorGroup(ref,floor)?guideRoomReference(ref,[ref.routeId,'rooms',floor.room]):null;

 // Independently reviewed reciprocal stairs on the documented Victory Road
 // route. Do not pin the incomplete outdoor cliffside or optional branches.
 if(unova&&kind==='exits'&&Object.hasOwn(unovaStoryLandmarks,ref.routeId+'|'+id)){
  const r=unovaStoryLandmarks[ref.routeId+'|'+id];
  return ref.area===r.area&&ref.source?.url===(r.source||'https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Unova)')&&r.kind==='exits'?{kind,id,region:ref.region,area:ref.area,routeId:ref.routeId,section:String(r.view.zone),key:r.door.key,expected:'unova-story-landmark'}:null;
 }
 // Source-listed anonymous battles share a floor, not an individual native
 // actor. Keep every roster and completion key separate; open the reviewed
 // original room without inferring the current opponent's position.
 const plasma=unova&&Object.hasOwn(plasmaTrainerRooms,ref.routeId)&&plasmaTrainerRooms[ref.routeId].filter(x=>kind==='trainers'&&x.trainerIds.includes(id)||kind==='rooms'&&x.room===id||kind==='npcs'&&x.groupId===id);
 if(plasma&&plasma.length===1){
  const s=plasma[0],rows=(ref.trainers||[]).filter(t=>s.trainerIds.includes(t.id)),groups=(ref.npcs||[]).filter(n=>n.id===s.groupId),links=Object.entries(ref.mapInteractionLinks||{}).filter(([,r])=>r.id===s.groupId);
  const valid=ref.area===s.area&&rows.length===s.trainerIds.length&&s.trainerIds.every(k=>rows.filter(t=>t.id===k).length===1)&&rows.every(t=>t.floor===s.floor&&t.name===(t.id==='npc:unova:cold-storage:grunt-4'?'Team Plasma Grunt (additional container battle)':'Team Plasma Grunt')&&!t.identityUnknown&&!t.stageUnresolved&&(t.source===s.trainerSource||t.additionalSources?.includes(s.trainerSource)))&&groups.length===1&&groups[0].kind===(s.kind||'Story battle')&&groups[0].source===s.source&&groups[0].itemIds?.length===0&&links.length===s.actorKeys.length&&s.actorKeys.every(k=>links.some(([key,l])=>key===k&&l.kind==='interaction'&&l.source===s.source));
  return valid?guideRoomReference(ref,[ref.routeId,'rooms',s.room]):null;
 }

 // Source-listed anonymous Rocket battles may share a reviewed original
 // floor, but never inherit an arbitrary actor, roster or completion key.
 const regionalGroup=!unova&&Object.hasOwn(regionalGroupedTrainerRooms,ref.routeId)&&regionalGroupedTrainerRooms[ref.routeId];
 if(regionalGroup&&(kind==='trainers'&&regionalGroup.trainerIds.includes(id)||kind==='rooms'&&regionalGroup.room===id)){
  const s=regionalGroup,trainers=(ref.trainers||[]).filter(t=>s.trainerIds.includes(t.id)),roles=(ref.npcs||[]).filter(n=>s.roleIds.includes(n.id)),links=ref.mapInteractionLinks||{};
  const valid=ref.region===s.region&&ref.area===s.area&&trainers.length===s.trainerIds.length&&s.trainerIds.every(k=>trainers.filter(t=>t.id===k).length===1)&&trainers.every(t=>t.name==='Team Rocket Grunt'&&!t.identityUnknown&&!t.stageUnresolved&&(s.floor===undefined||t.floor===s.floor)&&(s.trainerSource===undefined||t.source===s.trainerSource))&&roles.length===s.roleIds.length&&s.roleIds.every(k=>roles.filter(n=>n.id===k&&n.kind==='Battle reference'&&n.source===s.roleSource).length===1)&&s.roleKeys.every((k,i)=>links[k]?.kind==='interaction'&&links[k].npcId===s.roleIds[i]&&links[k].source===s.roleSource&&!links[k].trainerId);
  return valid?guideRoomReference(ref,[ref.routeId,'rooms',s.room]):null;
 }

 // PokeMMO's ribbon guide identifies five contest categories and four ranks
 // in one shared Contest Hall. Validate the exact canonical reward identity;
 // no per-rank actor or physical pickup location is inferred.
 if(ref.routeId==='hoenn:lilycove-city'&&ref.area==='Lilycove City'&&ref.region==='Hoenn'&&(kind==='items'||kind==='rooms'&&id==='contest-ribbon-room')){
  const match=kind==='items'&&/^ribbon-(beauty|cool|cute|smart|tough)-(normal|super|hyper|master)$/.exec(id);
  const title=x=>x[0].toUpperCase()+x.slice(1),gifts=Array.isArray(ref.gifts)?ref.gifts:[];
  const valid=(category,rank)=>{const list=gifts.filter(g=>g?.id==='ribbon-'+category+'-'+rank),g=list[0];return list.length===1&&g.name===title(category)+' Ribbon'+(rank==='normal'?'':' '+title(rank))&&g.kind==='gift'&&g.location==='Contest Hall; '+title(rank)+' rank'&&g.quantity===1&&!g.identityUnknown&&!g.stageUnresolved&&!g.reportedUnavailable&&g.source==='https://forums.pokemmo.com/index.php?/topic/131739-ribbon-guide-and-how-to-access-the-ribbon-syndicate/';};
  if(match)return valid(match[1],match[2])?guideRoomReference(ref,[ref.routeId,'rooms','contest-ribbon-room']):null;
  if(kind==='rooms')return ['beauty','cool','cute','smart','tough'].every(c=>['normal','super','hyper','master'].every(r=>valid(c,r)))?guideRoomReference(ref,[ref.routeId,'rooms','contest-ribbon-room']):null;
 }
 // The original B1F and southern house are exact source-backed room references.
 // Only the existing canonical gift may select the room. Never choose a clerk
 // or turn the original Lucky Punch item-ball appearance into a gift pin.
 const giftRoom=ref.routeId==='sinnoh:oreburgh-city'&&ref.region==='Sinnoh'&&ref.area==='Oreburgh City'?{
  id:'center-pal',room:'pal-pad-room',name:'Pal Pad',location:'Pokémon Center basement',revision:'https://pokemmo.shoutwiki.com/w/index.php?title=Oreburgh_City&oldid=64987'
 }:ref.routeId==='kanto:sevault-canyon'&&ref.region==='Kanto'&&ref.area==='Sevault Canyon'?{
  id:'lucky-punch',room:'lucky-punch-room',name:'Lucky Punch',location:'Speak to resident inside the southern house',source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'
 }:null;
 if(giftRoom&&(kind==='items'&&id===giftRoom.id||kind==='rooms'&&id===giftRoom.room)){
  const gifts=Array.isArray(ref.gifts)?ref.gifts.filter(g=>g?.id===giftRoom.id):[],g=gifts[0];
  return gifts.length===1&&g.kind==='gift'&&g.name===giftRoom.name&&g.location===giftRoom.location&&g.quantity===1&&!g.identityUnknown&&!g.stageUnresolved&&!g.reportedUnavailable&&(!giftRoom.revision||ref.source?.revision===giftRoom.revision)&&(!giftRoom.source||g.source===giftRoom.source)?guideRoomReference(ref,[ref.routeId,'rooms',giftRoom.room]):null;
 }
 // The post-finale dialogue takes place downstairs, but no reviewed Looker
 // actor or exact activating tile exists. Select the room, not a fake pin.
 if(ref.routeId==='unova:nuvema-town'&&(kind==='items'&&id==='super-rod'||kind==='npcs'&&id==='interaction:unova:nuvema-town:looker'||kind==='rooms'&&id==='looker-downstairs-room')){
  const gifts=Array.isArray(ref.gifts)?ref.gifts.filter(g=>g?.id==='super-rod'):[],npcs=Array.isArray(ref.npcs)?ref.npcs.filter(n=>n?.id==='interaction:unova:nuvema-town:looker'):[],g=gifts[0],n=npcs[0];
  if(gifts.length!==1||g.kind!=='gift'||g.name!=='Super Rod'||g.location!=='Looker after Ghetsis'||g.identityUnknown||g.stageUnresolved||g.reportedUnavailable||npcs.length!==1||n.name!=='Looker'||n.location!=='Player’s house, downstairs after returning from the finale'||n.kind!=='Post-finale dialogue / gift'||n.identityUnknown||n.stageUnresolved||n.reportedUnavailable||!Array.isArray(n.itemIds)||n.itemIds.length!==1||n.itemIds[0]!=='super-rod'||n.source!=='https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1506905')return null;
  return guideRoomReference(ref,[ref.routeId,'rooms','looker-downstairs-room']);
 }
 if(ref.routeId==='unova:celestial-tower'&&(kind==='items'&&id==='hm-defog'||kind==='rooms'&&id==='official-defog-room')){
  const rows=Array.isArray(ref.collectibles)?ref.collectibles.filter(i=>i.id==='hm-defog'):[],r=rows[0];
  if(rows.length!==1||r.name!=='HM - Defog'||r.kind!=='item'||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.quantity!==1||r.floor!=='Rooftop'||r.source!=='https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706'||r.videoSource!=='https://www.youtube.com/watch?v=vIynwLNIUoo&t=135s')return null;
  return guideRoomReference(ref,[ref.routeId,'rooms','official-defog-room']);
 }
 if(kind==='items'&&id==='hm-defog'&&['kanto:pokemon-tower','hoenn:rusturf-tunnel'].includes(ref.routeId)){
  const rows=Array.isArray(ref.collectibles)?ref.collectibles.filter(i=>i.id===id):[];
  const r=rows[0],kanto=ref.routeId==='kanto:pokemon-tower';
  if(rows.length!==1||r.name!=='HM - Defog'||r.kind!=='item'||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.quantity!==1||(r.floor||null)!==(kanto?'1F':null)||r.source!=='https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706'||r.videoSource!=='https://www.youtube.com/watch?v=vIynwLNIUoo&t='+(kanto?'57':'86')+'s')return null;
  return guideRoomReference(ref,[ref.routeId,'rooms','official-defog-room']);
 }

 const storyKey=ref.routeId+'|'+id,landmark=unova&&kind==='trainers'&&Object.hasOwn(unovaStoryLandmarks,storyKey)&&unovaStoryLandmarks[storyKey];
 if(landmark){const matches=Array.isArray(ref.trainers)?ref.trainers.filter(t=>t.id===id):[];return ref.area===landmark.area&&matches.length===1&&matches[0].name===landmark.name&&!matches[0].identityUnknown&&!matches[0].stageUnresolved?{kind,id,region:'Unova',area:ref.area,routeId:ref.routeId,section:String(landmark.view.zone),key:landmark.door?.key??null,expected:'unova-story-landmark'}:null;}

 if(kind==='trainers'&&ref.routeId==='kanto:route-22'&&id==='npc:kanto:route-22:gary-late'){
  const link=ref.mapInteractionLinks?.['3_41:object0'];
  if(link?.trainerPhaseId!=='kanto-route22-rival'||link.trainerId!=='npc:kanto:route-22:gary-early'||link.script!=='unresolved'||link.name!=='Rival Gary (Route 22)')return null;
  const rows=['early','late'].map(phase=>{const key='npc:kanto:route-22:gary-'+phase;return reviewedTrainerIdentityMatch(ref.trainers,key,{name:'Rival Gary ('+(phase==='early'?'optional':'required')+')',floor:null})?ref.trainers.find(t=>t.id===key):null;});
  return rows.every(row=>row?.variantSource==='https://pokemmo.shoutwiki.com/wiki/Gary'&&Array.isArray(row.teamVariants)&&row.teamVariants.length===3&&['Squirtle','Bulbasaur','Charmander'].every(starter=>row.teamVariants.filter(v=>v.starter===starter).length===1))?guideRoomReference(ref,[ref.routeId,'rooms','late-rival-scene']):null;
 }
 if(kind==='trainers'&&ref.routeId==='sinnoh:jubilife-city'&&['npc:sinnoh:jubilife:grunt-1','npc:sinnoh:jubilife:grunt-2'].includes(id)){
  const ids=sharedStoryTrainerScenes.find(s=>s.routeId===ref.routeId).trainers.map(t=>t.id),rows=(ref.trainers||[]).filter(t=>ids.includes(t.id));
  return rows.length===2&&ids.every(k=>rows.filter(t=>t.id===k).length===1)&&rows.every(t=>t.name==='Galactic Grunt'&&t.location==='North city'&&t.notes==='Coal Badge story event'&&!t.identityUnknown&&!t.stageUnresolved)?guideRoomReference(ref,[ref.routeId,'rooms','jubilife-galactic-scene']):null;
 }
 if(kind==='trainers'&&ref.routeId==='johto:bell-tower'&&id==='npc:johto:bell-tower:roof-ho-oh-boss-encounter'){
  const link=ref.mapInteractionLinks?.['340:o5'];
  return reviewedTrainerIdentityMatch(ref.trainers,id,{name:'Ho-Oh boss encounter',floor:'Roof'})&&link?.trainerId===id&&link.script===1&&link.name==='Ho-Oh boss encounter'?guideRoomReference(ref,[ref.routeId,'rooms','ho-oh-roof-scene']):null;
 }
 if(kind==='trainers'&&Object.hasOwn(pairedTrainerRooms,ref.routeId+'|'+id))return pairedTrainerRoom(ref,id,kind);
 if(kind==='rooms'){
  const r=guideRoomReference(ref,goal);
  if(r?.pairTrainerId)return pairedTrainerRoom(ref,r.pairTrainerId,'trainers');
  if(!r?.appearanceGiftId)return r;
  // Only select a quiz scene for one exact canonical gift, role and native link.
  const gifts=Array.isArray(ref.gifts)?ref.gifts.filter(g=>g.id===r.appearanceGiftId):[];
  const npcs=Array.isArray(ref.npcs)?ref.npcs.filter(n=>n.id===r.appearanceNpcId):[];
  const role=npcs[0],link=ref.mapInteractionLinks?.[r.section+':'+r.appearanceKey];
  return gifts.length===1&&gifts[0].name===r.appearanceGiftName&&gifts[0].kind==='gift'&&!gifts[0].identityUnknown&&!gifts[0].stageUnresolved&&npcs.length===1&&role.name===r.appearanceName&&role.kind==='Gift / reward reference'&&role.itemIds?.length===1&&role.itemIds[0]===r.appearanceGiftId&&link?.kind==='interaction'&&link.script===r.appearanceScript&&link.name===r.appearanceName&&link.giftNpcAliasId===r.appearanceNpcId&&link.giftNpcAliasSource===role.source&&link.giftIds?.length===1&&link.giftIds[0]===r.appearanceGiftId?r:null;
 }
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
  if(link.reviewedTrainerIdentity&&!reviewedTrainerIdentityMatch(ref.trainers,link.trainerId,link.reviewedTrainerIdentity))return null;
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
  if(scene)return guideRegionalSceneGroupMarkers(descriptor,section,markers)[0]||null;
  if(descriptor.regionalScene==='sinnoh-route210-psyduck')return guidePsyduckGroupMarkers(descriptor,section,markers)[0]||null;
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
// Existing same-scene groups expose all reviewed participants (not an
// arbitrary primary actor). Alternate player/rival variants are excluded.
function guideRegionalSceneGroupMarkers(descriptor,section,markers){
 const members=descriptor?.sharedMembers,scene=descriptor&&Object.hasOwn(guideRegionalSceneRefs,descriptor.regionalScene)&&guideRegionalSceneRefs[descriptor.regionalScene];
 if(!scene||!Array.isArray(markers)||descriptor.kind!=='npcs'||scene.mode!=='same'||scene.area!==descriptor.area||scene.region!==descriptor.region||!descriptor.regionalScene.endsWith('|'+descriptor.id)||descriptor.section!==scene.members[0][0]||!guideRegionalSceneMatch(scene,members,descriptor.id))return [];
 const hits=scene.members.map(m=>guideRegionalSceneMarker(scene,m,section,markers,members));
 return hits.every(Boolean)?hits:[];
}
// Keep all four original obstruction actors together. The southern
// representative remains the existing objective marker; no walk into the
// obstruction, extra completion event or separate catch is inferred.
function guidePsyduckGroupMarkers(descriptor,section,markers){
 const members=descriptor?.sharedMembers;
 if(descriptor?.regionalScene!=='sinnoh-route210-psyduck'||descriptor.region!=='Sinnoh'||descriptor.area!=='Route 210'||descriptor.id!=='interaction:sinnoh:route-210:psyduck-roadblock'||descriptor.kind!=='npcs'||descriptor.section!=='362'||String(section)!=='362'||!Array.isArray(markers)||!Array.isArray(members)||members.length!==4)return [];
 const expected=[['o19',561,587],['o26',560,587],['o27',561,585],['o28',560,586]];
 const hits=expected.map(([key,x,z])=>{
  const q=members.filter(h=>h.key===key&&h.section==='362'&&h.script===1&&h.expected==='interaction'&&h.kind===descriptor.kind&&h.id===descriptor.id&&h.area===descriptor.area&&h.region===descriptor.region&&!h.sharedGuideTarget);
  const m=q.length===1&&guideObjectiveMarker(q[0],section,markers);
  return m&&m.type==='object'&&m.referenceNpc===true&&m.referenceMapOnly===true&&m.graphics===74&&m.x===x&&m.z===z?m:null;
 });
 return hits.every(Boolean)?hits:[];
}
// The reviewed Old Charm actor is a separate story phase after using
// SecretPotion, not an additional obstacle or a permanent Cynthia location.
function guidePsyduckCynthiaMarker(region,section,markers){
 if(region!=='Sinnoh'||String(section)!=='362'||!Array.isArray(markers))return null;
 const hit=guideObjectiveMarker({section:'362',key:'o20',script:0,expected:'interaction',id:'charm',kind:'items',area:'Route 210',region:'Sinnoh'},section,markers);
 return hit&&hit.type==='object'&&hit.referenceGift===true&&hit.referenceLabel==='Cynthia'&&hit.referenceSource==='https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_210'&&hit.graphics===138&&hit.x===561&&hit.z===580?hit:null;
}
// After the exact N landmark, the source-listed first-visit Gym route
// begins at the already reviewed Museum entrance. The library puzzle and
// basement staircase are reference landmarks only, never a state unlock.
// The middle door has no stored native key: require one reciprocal current
// original pair in the source-described north direction and exact room
// role anchors. No proximity-based door matching or invented tile corridor.
function nacreneGymDoors(catalog,goal,prior,roles){
 const name='Nacrene City',routeId='unova:nacrene-city';
 if(catalog?.version!=='v122'||goal?.area!==name||goal.region!=='Unova'||goal.kind!=='trainers'||goal.id!=='npc:unova:nacrene-city:gym-leader-lenora'||goal.section!=='19'||goal.key!=='19:actor:0'||goal.script!==2||goal.expected!=='interaction'||prior?.routeId!==routeId||prior.id!=='npc:unova:nacrene-city:n'||!storyLandmarkSpec(prior))return null;
 const areas=(catalog.areas||[]).filter(a=>a.name===name);if(areas.length!==1)return null;
 const area=areas[0],view=(zone,matrix)=>{const hits=area.views.filter(v=>v.zone===zone&&(v.matrix??null)===matrix&&v.kind==='native');return hits.length===1?hits[0]:null;};
 const outside=view(16,'0'),museum=view(17,null),library=view(18,null),basement=view(19,null);
 if(!outside||!museum||!basement||!guideStoryLandmarkView(prior,outside)||!guideStoryLandmarkView(prior,museum,true))return null;
 const covered=(v,m)=>{
  const width=m?.footprint?.[0]??1,height=m?.footprint?.[1]??1;
  if(!m||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>32||height>32||
   ![m.x,m.y].every(n=>Number.isFinite(n)&&n*32%1===.5)||m.x<0||m.y<0||m.x+(width-.5)/32>v.w||m.y+(height-.5)/32>v.h)return false;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(v.cells?.filter(c=>c.size===1&&m.x+x/32>=c.x&&m.x+x/32<c.x+1&&m.y+y/32>=c.y&&m.y+y/32<c.y+1).length!==1)return false;
  return true;
 };
 const actor=(d,v,key,script,x,y)=>{const m=v&&guideObjectiveMarker(d,v.zone,v.markers||[]);return m?.key===key&&m.script===script&&m.type==='actor'&&m.x===x/32&&m.y===y/32&&m.referenceMapOnly!==true&&m.conditional!==true&&covered(v,m)?m:null;};
 const leader=actor(goal,basement,'19:actor:0',2,5.5,10.5);if(!leader)return null;
 const f=guideObjectiveMarker(prior,outside.zone,outside.markers||[]),b=guideStoryLandmarkBack(prior,museum.zone,museum.markers||[]);
 const to=(v,t)=>(v.markers||[]).filter(m=>m.type==='warp'&&m.destination?.name===name&&m.destination.zone===t.zone&&(m.destination.matrix??null)===(t.matrix??null));
 if(!f||!b||!covered(outside,f)||!covered(museum,b)||to(outside,museum).length!==1||to(museum,outside).length!==1)return null;
 const entry={view:outside,marker:f,stage:'museum',note:'Museum entrance reference. Enter after defeating N; your position and actual access are unverified.'};
 const result={entry,library:null,stairs:null,basement:{view:basement,marker:leader,back:null}};
 const museumActor=actor(roles?.museum,museum,'17:actor:10',10280,15.5,25.5),guideActor=actor(roles?.library,library,'18:actor:1',4,11.5,26.5);
 if(!library||!museumActor||!guideActor)return result;
 const unit=m=>!m.footprint||Array.isArray(m.footprint)&&m.footprint.length===2&&m.footprint[0]===1&&m.footprint[1]===1;
 const pair=(a,z,keys)=>{
  const left=to(a,z),right=to(z,a);
  if(left.length!==1||right.length!==1)return null;
  const [m]=left,[n]=right;
  const valid=(v,p,t,q)=>p.conditional===false&&!p.oneWay&&unit(p)&&typeof p.key==='string'&&p.key.startsWith(v.zone+':')&&/^\d+:\d+$/.test(p.key)&&v.markers.filter(o=>o.key===p.key).length===1&&p.arrivalKey===q.key&&Array.isArray(p.destination.arrival)&&p.destination.arrival.length===2&&p.destination.arrival[0]===q.x&&p.destination.arrival[1]===q.y&&covered(v,p);
  return (!keys||m.key===keys[0]&&n.key===keys[1])&&valid(a,m,z,n)&&valid(z,n,a,m)?[m,n]:null;
 };
 const north=pair(museum,library,null);
 if(north&&north[0].y<b.y)result.library={view:museum,marker:north[0],stage:'library',note:'North door to the Gym library. Solve the bookshelf clues before descending.'};
 const stair=pair(library,basement,['18:1','19:0']);
 if(stair){
  result.stairs={view:library,marker:stair[0],stage:'stairs',note:'Original basement stairs reference. Use only after the bookshelf puzzle reveals the stairs; actual activation and walking tiles are unverified.'};
  result.basement.back=stair[1];
 }
 return result;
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
 function pickupVideo(p,i){const url=i?.videoSource;if(typeof url!=='string'||!/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}&t=[0-9]{1,5}s$/.test(url))return;const a=el('a','Gameplay reference',p);a.href=url;a.target='_blank';a.rel='noopener noreferrer'}

 function roster(p,team){if(!Array.isArray(team)||!team.length){note(p,'Roster not established.');return}const grid=el('div','',p);grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px';for(const mon of team){const b=el('div','',grid);b.style.cssText='border:1px solid #334b59;border-radius:7px;padding:7px;min-width:0;overflow-wrap:anywhere';el('strong',mon.species||'Unknown Pokémon',b);note(b,mon.level!=null?'Lv '+mon.level:mon.levelRange?'Lv '+mon.levelRange.min+'–'+mon.levelRange.max:'Level unknown');fact(b,'Moves',mon.moves);fact(b,'Ability',mon.ability);fact(b,'Held item',mon.heldItem);fact(b,'Hidden Power',mon.hiddenPowerType)}}
 function reward(n){return Number.isInteger(n)?'¥'+n.toLocaleString('en-US'):'Unknown'}
 function trainer(p,t,ref,heading='Battle',preferHistorical=false){
  el('h3',heading,p);fact(p,'Location',t.location||t.floor);fact(p,'Requirements',t.requires);fact(p,'Listed reward',reward(t.listedReward));fact(p,'Rematch',t.rematchListed===true?'Listed':t.rematchListed===false?'Not listed':'Unknown');note(p,t.teamStatus);if(t.stageUnresolved)note(p,'Source-listed roster; initial versus rematch stage is unverified.');note(p,t.rewardStatus);note(p,t.note||t.notes);
  if(Array.isArray(t.battlePhases)&&t.battlePhases.length){
   note(p,'Source-listed phases of one encounter; not separate battles or catches.');
   for(const [i,phase] of t.battlePhases.entries()){
    el('h4',phase?.name||'Phase '+(i+1),p);roster(p,phase?.team);source(p,phase?.source||t.source||ref.source);
   }
   return;
  }
  const stages=[{...t,stage:t.stageUnresolved?'Source-listed roster · stage unverified':'Initial / listed battle'},...(t.teamVariants||[]).map(v=>({...v,stage:'Starter: '+(v.starter||'unknown')+(v.opponent?' · '+v.opponent:'')})),...(t.conditionalStoryRosters||[]).map(v=>({...v,stage:v.stage||v.condition||v.label||'Conditional story roster'})),...(t.rematchStages||[])];
  const select=el('select','',p);select.setAttribute('aria-label','NPC battle stage');select.style.cssText='font:inherit;width:100%;max-width:100%;padding:7px;margin:4px 0';stages.forEach((st,i)=>{const o=el('option',val(st.stage||'Listed battle '+(i+1)),select);o.value=String(i)});select.hidden=stages.length===1;
  const stageBody=el('div','',p);const render=()=>{const st=stages[Number(select.value)||0];stageBody.replaceChildren();fact(stageBody,'Format',st.format);fact(stageBody,'Scaling',st.scaling||'Exact scaling not established');fact(stageBody,'Condition',st.condition||st.requirements||st.requires);if(st!==stages[0])fact(stageBody,'Listed reward',reward(st.listedReward));fact(stageBody,'Trainer items',st.trainerItems);note(stageBody,st.rotation);roster(stageBody,st.team);if(Array.isArray(st.partnerTeam)&&st.partnerTeam.length){el('h4','Paired opponent · source-listed team',stageBody);roster(stageBody,st.partnerTeam)}source(stageBody,st.source||t.source||ref.source)};select.onchange=render;if(preferHistorical&&(!Array.isArray(t.team)||!t.team.length)&&stages.length===2&&stages[1].source===t.source)select.value='1';render();
  const leads=ref?.trainerRematchRewards;
  if(leads&&Object.hasOwn(leads,t.id)&&Array.isArray(leads[t.id])){
   const rows=leads[t.id].filter(r=>r?.stage==='rematch-unverified'&&typeof r.name==='string'&&r.name.trim()&&typeof r.note==='string'&&r.note.trim()&&typeof r.source==='string'&&r.source.trim());
   if(rows.length){el('h3','Reported rematch reward',p);for(const r of rows){fact(p,'Item',r.name);note(p,r.note);source(p,r.source)}}
  }
  if(t.historicalRosterReference){const d=el('details','',p);el('summary','Historical roster evidence',d);fact(d,'Listed species',t.historicalRosterReference.species);note(d,t.historicalRosterReference.verification);source(d,t.historicalRosterReference.source)}
 }
 function gift(p,g,ref){el('h3',(g.name||'Gift')+(g.quantity!=null?' × '+g.quantity:''),p);fact(p,'How to receive',g.location);fact(p,'Requirements',g.requires?.length?g.requires:g.requirementsUnknown?'Not established':null);fact(p,'Repeat',g.repeat);if(g.choiceGroup)note(p,'Choosing this reward excludes the other alternatives.');note(p,g.note);note(p,g.availabilityNote);source(p,g.source||ref.source);pickupVideo(p,g)}
 function shop(p,s,showTitle=true){if(showTitle)el('h3',s.name||'Shop',p);fact(p,'Floor',s.floor);fact(p,'Badges required',s.badges);note(p,s.note);const grid=el('div','',p);grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;font-size:14px';for(const i of s.items||[]){const row=el('div',val(i),grid);row.style.cssText='padding:5px;border-bottom:1px solid #334b59'}if(showTitle)note(p,'Prices are shown only when present in reviewed data.')}
 function serviceNotes(p,npc){
  if(typeof npc?.serviceNote!=='string'||!npc.serviceNote.trim())return;
  note(p,npc.serviceNote);for(const url of Array.isArray(npc.serviceNoteSources)?npc.serviceNoteSources:[])source(p,url);
 }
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
  fact(p,'Location',i.location);fact(p,'Floor',i.floor);fact(p,'Quantity',i.quantity);fact(p,'Requirements',i.requires?.length?i.requires:i.requirementsUnknown?'Not established':null);fact(p,'Repeat',i.repeat);if(i.choiceGroup)note(p,'Choosing this pickup excludes the other alternatives in this group.');note(p,i.note);source(p,i.source||ref.source);pickupVideo(p,i);
 }
 function paint(name,m,ref){
  body.replaceChildren();
  if(m.type==='guide-room-battle'){
   const match=reviewedRoomBattleCandidate(m,ref,region);
   title.textContent=match?.trainers.length===1?match.trainers[0].name:match?'Listed battles':'Interaction';
   if(!match){note(body,'What happens here hasn’t been verified yet.');return;}
   note(body,'Source-listed battle context. Current availability, individual position and walking path are unverified.');
   note(body,match.room.message);
   for(const [i,t] of match.trainers.entries()){
    const heading=match.trainers.length===1?'Battle reference':'Listed reference '+(i+1)+' · '+t.name;
    trainer(body,t,ref,heading,match.room.id==='stark-commanders-scene');
   }
   return;
  }
  if(m.sceneTrainerScope===true){
   const match=individualStorySceneCandidate(m,ref);
   title.textContent=match?(match.spec.linkName||match.trainer.name):'Interaction';
   if(!match){note(body,'What happens here hasn’t been verified yet.');return;}
   note(body,'Original story encounter reference. Current placement, roster and battle state are unverified.');
   if(match.spec.crossArea)note(body,'This original appearance is on the Cerulean City side. The source-listed battle and progress remain in Route 24.');
   trainer(body,match.trainer,ref);return;
  }
  if(m.sharedSceneScope===true){
   const shared=sharedSinnohSceneCandidate(m,ref);
   title.textContent=shared?.name||'Interaction';
   if(!shared){note(body,'What happens here hasn’t been verified yet.');return;}
   note(body,'Two source-listed opponents in one documented encounter. Neither original map actor identifies an individual opponent. Current placement, roster and battle state are unverified.');
   for(const [i,t] of shared.trainers.entries())trainer(body,t,ref,'Listed opponent '+(i+1)+' · '+t.name);
   return;
  }
  const kind=itemKind(m);
  if(kind){
   const match=regionalItemCandidate(m,ref);
   title.textContent=match?.name||m.nativeItemName||(kind==='hidden'?'Hidden item':'Item');
   note(body,kind==='hidden'?'Hidden item':/apricorn tree/i.test(m.role||'')?'Apricorn tree':'Visible pickup');
   if(match){
    const tide=m.referenceTideSite;
    note(body,'PokeMMO item reference matches the original map marker. Current tile placement is unverified.');
    if(tide&&m.referenceMapOnly===true&&m.referenceArea==='Shoal Cave'&&['High','Low'].includes(tide.tide)&&Number.isInteger(tide.index)&&Number.isInteger(tide.total)&&tide.index>=1&&tide.index<=tide.total&&tide.total===match.quantity){
     fact(body,'Tide',tide.tide+' tide');if(tide.total>1)fact(body,'Original site',tide.index+' of '+tide.total+' (one source-listed group)');
     item(body,{...match,quantity:tide.total>1?undefined:match.quantity},ref);source(body,tide.source);source(body,tide.scriptSource);
    }else item(body,match,ref);
    if(m.referenceCandidate){note(body,m.referenceEvidence);source(body,m.referenceSource)}
   }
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
   const paired=m.pairedGuideScope===true,visit=m.visitGuideScope===true,match=paired||visit||johtoFinaleCardSlot(region,m.sectionId,m.key)||m.referenceJohtoFinale===true?null:regionalCandidate(m.nativeTrainerName,ref),interaction=visit?trainerVisitSceneCandidate(m,ref):paired?pairedTrainerSceneCandidate(m,ref):regionalInteractionCandidate(m,ref);
   title.textContent=interaction?.name||match?.name||'Interaction';
   if(interaction){
    note(body,visit?(interaction.trainerPhases?'Guide context: the required late visit follows eight badges. The optional early visit is a separate battle.':'Guide context: speak to Victor to start the family sequence; later members have no separate reviewed map position.'):paired?'One source-listed joint encounter. Both original appearances open this same battle card. Current placement, roster and battle state are unverified.':'Interaction reference matched to this native marker. Current placement and behavior are unverified.');
    note(body,interaction.evidence);source(body,interaction.source);
    if(interaction.storyRole){fact(body,'Story interaction',interaction.storyRole.role);note(body,interaction.storyRole.verification);if(interaction.storyRole.source!==interaction.source)source(body,interaction.storyRole.source);}
    if(interaction.trainerSequence){
     note(body,'Four consecutive family battles. No healing break between the listed battles.');
     for(const [i,t] of interaction.trainerSequence.entries())trainer(body,t,ref,(i+1)+'. '+t.name);
    }else if(interaction.trainerPhases){
     note(body,'Two separate visits. The first is optional; the second is required after eight badges.');
     for(const t of interaction.trainerPhases)trainer(body,t,ref,t.name);
    }else if(interaction.trainer)trainer(body,interaction.trainer,ref);
    for(const g of interaction.gifts)gift(body,g,ref);
    serviceStock(body,interaction);
    if(interaction.trade)trade(body,interaction.trade,interaction.trade.source!==interaction.source);
    (interaction.shops||[]).forEach((s,i)=>shop(body,s,i===0));
    if(interaction.npc&&!interaction.trade){fact(body,'Interaction',interaction.npc.role);fact(body,'Location',interaction.npc.location);note(body,interaction.npc.verification);serviceNotes(body,interaction.npc);serviceStock(body,interaction.npc);}
   }else if(match){
    note(body,'Trainer reference matched by name. Current placement and roster are unverified.');
    trainer(body,match,ref);
   }else note(body,'What happens here hasn’t been verified yet.');
   return;
  }
  const link=m.type==='actor'&&Number.isInteger(m.script)?ref?.scriptLinks?.[String(m.script)]:null;
  const explicit=(m.type==='actor'||m.type==='interactable'&&['gift','interaction'].includes(m.referenceKind))&&m.referenceCandidate===true&&ref?.mapInteractionLinks?.[m.key]?.kind===m.referenceKind?ref.mapInteractionLinks[m.key]:null;
  const candidate=m.type==='actor'?(explicit||ref?.roleLinks?.[m.key]):m.type==='interactable'?explicit:null,role=candidate&&candidate.script===m.script?candidate:null;
  const roleTrainer=role===explicit&&m.referenceTrainer===true?role?.trainerId:null;
  const trainerId=link&&roleTrainer&&link!==roleTrainer?null:link||roleTrainer;
  const trainerHits=trainerId?(ref?.trainers||[]).filter(t=>t.id===trainerId):[],t=trainerHits.length===1?trainerHits[0]:null;
  const giftHits=role?.kind==='gift'?ref.gifts.filter(g=>g.id===role.id&&!g.identityUnknown&&!g.stageUnresolved&&g.reportedUnavailable!==true):[],g=giftHits.length===1?giftHits[0]:null;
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
    fact(body,'Interaction',interaction.role);fact(body,'Location',interaction.location);source(body,interaction.source||ref.source);serviceNotes(body,interaction);serviceStock(body,interaction);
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
  const service=nativeServiceReference(region,m.sectionId,m);
  if(service){
   title.textContent=service.name;body.replaceChildren();note(body,service.action);
   note(body,'Original map service reference. Current PokeMMO exact tile, access and menu are unverified.');source(body,service.source);source(body,service.gameSource);
   controller=null;return;
  }
  const sign=nativeSignReference(region,m.sectionId,m);
  if(sign){
   title.textContent=sign.name;body.replaceChildren();note(body,sign.action);
   note(body,'Original map sign reference. Current PokeMMO wording, location and landmark availability are unverified.');source(body,sign.source);if(sign.scriptSource)source(body,sign.scriptSource);
   controller=null;return;
  }
  try{
   // Some visual subareas share a generic name (e.g. Bridge Gate). An exact
   // server-annotated actor may point to its canonical area, but never let a
   // generic gate name or an unrelated role identify a different character.
   const linkedArea=m.referenceCandidate===true&&typeof m.referenceArea==='string'&&((region==='Unova'&&m.type==='actor'&&m.referenceKind==='interaction')||(region!=='Unova'&&(m.type==='regional'||itemKind(m))))?m.referenceArea:null;
   const scene=individualStorySceneReference(region,m);
   // The exact room binding above, never a raw area parameter, permits the
   // city-side Route 24 card request. Invalid scope cannot fetch another area.
   let ref=await loadReference(scene?.cardArea||linkedArea||name,request.signal);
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
if(typeof module==='object'&&module.exports)module.exports={createReferenceLoader,regionalCandidate,itemKind,fieldObstacleReference,nativeSignReference,nativeServiceReference,regionalItemCandidate,regionalAreaName,regionalInteractionCandidate,serviceStockData,referenceObjectGroupKey,berryPlotReference,berryMarkerReference,parseGuideObjective,wikiMapRecord,wikiMapDescriptor,guideObjectiveDescriptor,guideObjectiveMarker,guideWarpMarker,guideRoomMatch,unovaGuideRoomIndex,unovaRoomAppearanceRefs,unovaRoomAppearanceActors,movingStoryAppearance,regionalRoomAppearanceRefs,regionalRoomAppearanceActors,temporaryStoryActorPlacements,roomAppearanceRefs,guideRoomAppearance,guideRoomAlternateAppearance,guideStoryStagingActors,guidePsyduckGroupMarkers,guideRegionalSceneGroupMarkers,guidePsyduckCynthiaMarker,guideRoomTrigger,guideStoryLandmarkView,guideStoryLandmarkBack,nimbasaRescueSceneActors,coldStorageSceneActors,relicCastleSceneActors,nacreneGymDoors,trainerSignatureMatch,reviewedTrainerIdentityMatch,guideSameInteraction,johtoFinaleActorRecords,johtoFinaleMapReference,johtoFinaleTrainerIdentity,johtoFinaleCardSlot,sharedSinnohScene,sharedSinnohSceneCandidate,individualStoryScene,individualStorySceneReference,individualStorySceneCandidate,pairedTrainerScene,pairedTrainerSceneCandidate,trainerVisitScene,trainerVisitSceneCandidate,reviewedRoomBattleContext,reviewedRoomBattleCandidate};
else root.V5MapNpcCard={mount,itemKind,referenceObjectGroupKey,fieldObstacleReference,nativeSignReference,nativeServiceReference,regionalAreaName,berryPlotReference,berryMarkerReference,parseGuideObjective,wikiMapRecord,wikiMapDescriptor,guideObjectiveDescriptor,guideObjectiveMarker,guideWarpMarker,guideRoomMatch,unovaGuideRoomIndex,unovaRoomAppearanceRefs,unovaRoomAppearanceActors,movingStoryAppearance,regionalRoomAppearanceRefs,regionalRoomAppearanceActors,temporaryStoryActorPlacements,roomAppearanceRefs,guideRoomAppearance,guideRoomAlternateAppearance,guideStoryStagingActors,guidePsyduckGroupMarkers,guideRegionalSceneGroupMarkers,guidePsyduckCynthiaMarker,guideRoomTrigger,guideStoryLandmarkView,guideStoryLandmarkBack,nimbasaRescueSceneActors,coldStorageSceneActors,relicCastleSceneActors,nacreneGymDoors,trainerSignatureMatch,guideSameInteraction,johtoFinaleMapReference,johtoFinaleCardSlot,sharedSinnohScene,individualStoryScene,pairedTrainerScene,trainerVisitScene,reviewedRoomBattleContext};
})(globalThis);
