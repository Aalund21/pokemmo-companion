/* National-name fallback and sourced encounter hints. No private game export redistribution. */
(function(root,factory){const node=typeof module==='object'&&module.exports;const api=factory(node?require('./v5-unova-horde-reference.js'):root.V5UnovaHordeReference,node?require('./v5-kanto-encounter-snapshot.js'):root.V5KantoEncounterSnapshot,node?require('./v5-johto-encounter-snapshot.js'):root.V5JohtoEncounterSnapshot,node?require('./v5-hoenn-encounter-snapshot.js'):root.V5HoennEncounterSnapshot,node?require('./v5-sinnoh-encounter-snapshot.js'):root.V5SinnohEncounterSnapshot,node?require('./v5-starter-encounter-samples.js'):root.V5StarterEncounterSamples);if(node)module.exports=api;else root.V5StarterDex=api})(globalThis,function(unovaHordes,kantoSnapshot,johtoSnapshot,hoennSnapshot,sinnohSnapshot,samples){
'use strict';
if(!samples)throw Error('Starter encounter samples must load before V5StarterDex');
const norm=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/♀/g,'female').replace(/♂/g,'male').replace(/[^a-z0-9]/g,'');
const wiki='https://pokemmo.shoutwiki.com/wiki/Pok%C3%A9dex';
const gen=id=>id<=151?1:id<=251?2:id<=386?3:id<=493?4:5;
function sourceURL(name){return 'https://pokemmo.shoutwiki.com/w/index.php?title=Special%3ASearch&search='+encodeURIComponent(name.replace(/’/g,"'"));}
// Public National identities and uniquely identified imported forms are separate
// namespaces. This lightweight directory does not build encounter hints.
function nationalReferenceDirectory(names,imports){
 if(!Array.isArray(names)||names.length!==649||names.some(n=>typeof n!=='string'||!n.trim()||!norm(n))||new Set(names.map(norm)).size!==649)throw Error('National reference must contain 649 unique identities');
 const byId=new Map(),byName=new Map(),nationalKeys=new Set(names.map(norm));
 for(const p of Array.isArray(imports)?imports:[]){
  const k=norm(p?.name),a=byName.get(k)||[];a.push(p);byName.set(k,a);
  const b=byId.get(p?.id)||[];b.push(p);byId.set(p?.id,b);
 }
 const exact=p=>p&&Number.isSafeInteger(p.id)&&p.id>=0&&typeof p.name==='string'&&norm(p.name)&&byId.get(p.id)?.length===1&&byName.get(norm(p.name))?.length===1;
 const national=names.map((name,i)=>{const p=byName.get(norm(name))?.[0];return {id:i+1,name,imported:exact(p)?p:null};});
 const importedOnly=(Array.isArray(imports)?imports:[]).filter(p=>exact(p)&&!nationalKeys.has(norm(p.name)));
 return {national,importedOnly};
}
function build(names,imports,routes){
 const directory=nationalReferenceDirectory(names,imports),hints=new Map(),index=new Map();
 // Only explicitly named sector records are usable; aggregate row counts are not species evidence.
 for(const r of Array.isArray(routes)?routes:[])for(const sector of r.encounterSectors||[])for(const x of sector.lure||[]){
  if(typeof x.species!=='string'||!x.species.trim())continue;
  const k=norm(x.species),a=hints.get(k)||[];
  a.push({routeId:r.id,region:r.region,area:r.name,sector:sector.name,method:x.method??null,level:x.level??null,condition:'Lure encounter; exact lure type not established',source:r.source?.revision||r.source?.url||null});hints.set(k,a);
 }
 for(const {id,name,imported:p} of directory.national){
  const k=norm(name);
  // The national number is not presumed to be the game's internal form ID.
  index.set(id,{id,name,generation:gen(id),imported:p,sourceURL:sourceURL(name),hints:hints.get(k)||[],locations:Array.isArray(p?.locations)?p.locations:[],obtainable:typeof p?.obtainable==='boolean'?p.obtainable:null});
 }
 return index;
}
// One bounded reference-only lookup; duplicate internal IDs remain ambiguous.
function uniqueEvolutionLookup(species){
 const byId=new Map();
 for(const p of Array.isArray(species)?species:[]){if(!Number.isInteger(p?.id))continue;byId.set(p.id,byId.has(p.id)?null:p);}
 return byId;
}
function evolutionNames(evolutions,byId){
 return [...new Set(evolutions.flatMap(e=>{
  const p=Number.isInteger(e?.id)?byId.get(e.id):null;
  return [p?p.name:e?.name].filter(n=>typeof n==='string'&&n.trim());
 }))];
}
// Reuse the existing reviewed horde reference, without manufacturing rarity or levels.
const unovaAreas={'unova:route-1':'Route 1','unova:celestial-tower':'Celestial Tower','unova:dragonspiral-tower':'Dragonspiral Tower','unova:route-10':'Route 10'};
const unovaHabitat={'surf':'Surf','inside':'Inside','tall-grass':'Tall grass','source-shaking-grass':'Source-labeled shaking grass','low-level-grass-sweet-scent':'Low-level grass Sweet Scent'};
const unovaDisplay=new Map();
for(const e of unovaHordes?.entries||[]){
 const area=unovaAreas[e.areaId],method=unovaHabitat[e.habitat];if(!area||!method||![3,5].includes(e.hordeSize))continue;
 const k=norm(e.species),rows=unovaDisplay.get(k)||[];
 rows.push(Object.freeze({region_name:'Unova',location_name:area,location_name_full:area+(e.subarea?' · '+e.subarea:''),type:method+' horde',...(e.hordeSize===3?{is_horde_3x:true}:{is_horde_5x:true}),season:e.seasons.length===4?'All seasons':e.seasons.map(s=>s[0].toUpperCase()+s.slice(1)).join(' / '),condition_reference:e.note+' Rate and current full pool unverified.',referenceSources:e.sourceUrls}));
 unovaDisplay.set(k,rows);
}
for(const rows of unovaDisplay.values())Object.freeze(rows);
// Dated public snapshot supplements gaps only. Curated values and user exports take precedence.
const kantoSnapshotDisplay=new Map(Object.keys(kantoSnapshot?.byId||{}).map(id=>[Number(id),kantoSnapshot.supplement(Number(id),samples[id]||[])]));
const otherSnapshots=[johtoSnapshot,hoennSnapshot,sinnohSnapshot];
const otherSnapshotDisplay=new Map();
for(const snapshot of otherSnapshots)for(const id of Object.keys(snapshot?.byId||{})){const n=Number(id);otherSnapshotDisplay.set(n,[...(otherSnapshotDisplay.get(n)||[]),...snapshot.supplement(n,samples[n]||[])]);}
// Qualitative historical PokeMMO forum evidence, not numeric rates or a complete pool.
const lostTowerSource='https://forums.pokemmo.com/index.php?/topic/145374-pokemon-encounter-index-for-pokemmo/';
const lostTowerLeads=new Map([
 [41,'Cave','Very Common',false,true],[42,'Cave','Very Rare',false,false],[92,'Cave','Very Common',false,true],
 [198,'Cave','Uncommon',true,true],[200,'Cave','Uncommon',true,true],[355,'Cave','Uncommon',true,true],
 [353,'Building lure',null,false,false]
].map(([id,type,rarity,night,horde])=>[id,Object.freeze({region_name:'Sinnoh',location_name:'Lost Tower',type,
 ...(rarity?{condition_reference_rarity:rarity}:{}),...(night?{condition_time:'Night'}:{}),
 ...(horde?{condition_reference:'Hordes reported; size and separate horde rates unknown.'}:{}),
 ...(id===353?{condition_lure:'Building lure; exact lure type unknown.'}:{}),
 condition_reference_date:'Forum guide last edited 2025-05-21; levels, numerical rates and floor assignments not established.',
 referenceSources:Object.freeze([lostTowerSource])})]));
// Source-listed Unova gaps. These are not live sighting, timing or numeric-rate data.
const p2PhenomenonSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/locations/p2-laboratory','https://mmobreeder.com/locations/unova-p2-laboratory']);
const wellspringPhenomenonSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/locations/wellspring-cave','https://mmobreeder.com/locations/unova-wellspring-cave']);
const unovaSpecialLeads=new Map([
 [529,'Wellspring Cave','Dust Cloud phenomenon',12,15,wellspringPhenomenonSources],
 [531,'P2 Laboratory','Rustling Grass phenomenon',36,38,p2PhenomenonSources],
 [594,'P2 Laboratory','Rippling Water phenomenon (Surf)',10,20,p2PhenomenonSources],
 [570,'Lostlorn Forest','Tall Grass horde',null,null,Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/zorua','https://forums.pokemmo.com/index.php?%2Ftopic%2F199536-changelog-shiny-wars-2026%2F=&comment=2239504&do=findComment'])]
].map(([id,location_name,type,min_level,max_level,referenceSources])=>[id,Object.freeze({region_name:'Unova',location_name,type,referenceSources,
 ...(id===570?{is_horde_3x:true,condition_reference:'Source-listed horde. Exact rate and level range not established.'}:
 {min_level,max_level,condition_phenomenon:'Phenomenon only; encounter requires an active spot. Spawn timing and rate are not established.'})})]));
const marshRotationSources=Object.freeze([
 'https://forums.pokemmo.com/index.php?/topic/199878-what-chatgpt-said/&do=findComment&comment=2238032',
 'https://forums.pokemmo.com/index.php?/topic/184376-sinnoh-great-marsh-rotations/',
 'https://pikammo.fr/Pokemmo/en/locations/great-marsh'
]);
const conditionalAreaLeads=new Map([
 ...[451,453,455].map(id=>[id,Object.freeze({region_name:'Sinnoh',location_name:'Great Marsh',type:'Safari daily rotation',
  condition_rotation:'Rotating Great Marsh encounter. Check the binoculars for today’s pool; no specific zone, day, level or rate is asserted.',
  referenceSources:marshRotationSources})]),
 ...[
  [495,'Pinwheel Forest','Inside',20,'pinwheel-forest','unova-pinwheel-forest',713],
  [498,'Route 3',null,14,'unova-route-3','unova-route-3',781],
  [501,'Route 6',null,29,'unova-route-6','unova-route-6',826],
  [496,'Lostlorn Forest',null,27,'lostlorn-forest','unova-lostlorn-forest'],
  [499,'Route 7',null,32,'unova-route-7','unova-route-7'],
  [502,'Route 18',null,37,'unova-route-18','unova-route-18']
 ].map(([id,location_name,subarea,level,pika,mmo,videoStart])=>[id,Object.freeze({region_name:'Unova',location_name,type:'Tall Grass lure',
  ...(subarea?{location_name_full:location_name+' · '+subarea,condition_subarea:subarea}:{}),
  min_level:level,max_level:level,condition_lure:'Active lure required; exact lure type and encounter rate not established.',
  referenceSources:Object.freeze(['https://pikammo.fr/Pokemmo/en/locations/'+pika,'https://mmobreeder.com/locations/'+mmo,videoStart?'https://www.youtube.com/watch?v=B5rOww1VJHk&t='+videoStart+'s':'https://forums.pokemmo.com/index.php?/topic/145374-pokemon-encounter-index-for-pokemmo/'])})])
]);
// Selected Unova wild alternatives. Conditions are not current sightings or rated encounter pools.
const grassEncounterLeads=new Map();
for(const [ids,location_name,subarea,lo,hi,pika,mmo,lure=false] of [
 [[497],'Abundant Shrine',null,58,58,'abundant-shrine','unova-abundant-shrine',true],
 [[500],'Route 15',null,56,56,'unova-route-15','unova-route-15',true],
 [[503],'Village Bridge',null,56,56,'village-bridge','unova-village-bridge',true],
 [[12,512,514,516,547,549],'Pinwheel Forest','Inside',17,19,'pinwheel-forest','unova-pinwheel-forest'],
 [[512,514,516,547,549],'Lostlorn Forest',null,24,26,'lostlorn-forest','unova-lostlorn-forest'],
 [[547,549],'Abundant Shrine',null,60,65,'abundant-shrine','unova-abundant-shrine']
]){
 const referenceSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/locations/'+pika,'https://mmobreeder.com/locations/'+mmo]);
 for(const id of ids){
  const row=Object.freeze({region_name:'Unova',location_name,type:lure?'Tall Grass lure':'Grass phenomenon',
   ...(subarea?{location_name_full:location_name+' · '+subarea,condition_subarea:subarea}:{}),
   min_level:lo,max_level:hi,referenceSources,
   ...(lure?{condition_lure:'Active lure required; exact lure type and encounter rate not established.'}:
    {condition_phenomenon:'Phenomenon only; requires an active spot. Spawn timing and rate are not established.'})});
  if(!grassEncounterLeads.has(id))grassEncounterLeads.set(id,[]);
  grassEncounterLeads.get(id).push(row);
 }
}
// Independently matched area observations. These named areas locate an active spot, not a constant encounter pool or an exact floor.
const dustAndWaterLeads=new Map();
for(const [ids,location_name,lo,hi,slug,water=false] of [
 [[529],"Chargestone Cave",30,31,"chargestone-cave"],
 [[530],"Chargestone Cave",31,31,"chargestone-cave"],
 [[529,530],"Mistralton Cave",35,40,"mistralton-cave"],
 [[246,529,530],"Twist Mountain",33,34,"twist-mountain"],
 [[447,448,529,530],"Guidance Chamber",36,41,"guidance-chamber"],
 [[530],"Trial Chamber",39,42,"trial-chamber"],
 [[448,530],"Challenger's Cave",60,65,"challenger-s-cave"],
 [[461,473,530],"Giant Chasm",60,65,"giant-chasm"],
 [[594],"Route 1",30,40,"unova-route-1",true],
 [[594],"Route 4",30,40,"unova-route-4",true],
 [[594],"Driftveil City",20,30,"driftveil-city",true],
 [[594],"Route 13",60,65,"unova-route-13",true],
 [[594],"Route 17",30,40,"unova-route-17",true],
 [[594],"Route 18",30,40,"unova-route-18",true],
 [[594],"Undella Town",60,65,"undella-town",true],
 [[594],"Undella Bay",60,65,"undella-bay",true]
]){
 const referenceSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/locations/'+slug,'https://mmobreeder.com/locations/'+(slug.startsWith('unova-')?slug:'unova-'+slug)]);
 for(const id of ids){
  const row=Object.freeze({region_name:'Unova',location_name,type:water?'Rippling Water phenomenon (Surf)':'Dust Cloud phenomenon',
   min_level:lo,max_level:hi,referenceSources,
   condition_phenomenon:'Phenomenon only; requires an active spot. Exact position, spawn timing and rate are not established.'});
  if(!dustAndWaterLeads.has(id))dustAndWaterLeads.set(id,[]);
  dustAndWaterLeads.get(id).push(row);
 }
}
// The cross-check identifies timed phenomena, not ordinary dark grass encounters.
const shadowLeads=new Map();
for(const [id,location_name,subarea,min_level,max_level,slug] of [
 [580,"Pinwheel Forest","Outside",13,15],
 [580,"Chargestone Cave",null,29,30],
 [580,"Cold Storage",null,28,29],
 [580,"Twist Mountain","Outside",33,34],
 [580,"Route 3",null,12,14],
 [580,"Route 6",null,29,30],
 [581,"Abundant Shrine",null,60,65],
 [581,"Village Bridge",null,60,65],
 [581,"Route 11",null,60,65],
 [581,"Route 14",null,60,65],
 [581,"Moor of Icirrus",null,39,40],
 [198,"Celestial Tower",null,32,33,"celestial-tower"],
 [425,"Celestial Tower",null,32,33,"celestial-tower"],
 [426,"Celestial Tower",null,32,33,"celestial-tower"],
 [430,"Celestial Tower",null,32,33,"celestial-tower"],
 [561,"Desert Resort",null,22,24,"desert-resort"],
 [627,"Desert Resort",null,22,24,"desert-resort"],
 [629,"Desert Resort",null,22,24,"desert-resort"],
 [334,"Abundant Shrine",null,60,65,"abundant-shrine"],
 [430,"Abundant Shrine",null,60,65,"abundant-shrine"],
 [334,"Village Bridge",null,60,65,"village-bridge"],
 [279,"Cold Storage",null,28,29,"cold-storage"],
 [333,"Chargestone Cave",null,29,30,"chargestone-cave"]
]){
 const name=id===580?'ducklett':'swanna';
 const referenceSources=Object.freeze(slug?['https://pikammo.fr/Pokemmo/en/locations/'+slug,'https://mmobreeder.com/locations/unova-'+slug]:
  ['https://pikammo.fr/Pokemmo/en/pokedex/'+name,'https://mmobreeder.com/pokemon/'+name]);
 const row=Object.freeze({region_name:'Unova',location_name,type:'Shadow phenomenon',min_level,max_level,referenceSources,
  ...(subarea?{location_name_full:location_name+' · '+subarea,condition_subarea:subarea}:{}),
  condition_phenomenon:'Phenomenon only; requires an active shadow. Exact position, spawn timing and rate are not established.'});
 if(!shadowLeads.has(id))shadowLeads.set(id,[]);
 shadowLeads.get(id).push(row);
}
// Reviewed area references for species with no prior bundled wild rows.
const sourcedWildLeads=new Map();
for(const [id,slug,type,kind,places,region='Unova'] of [
 [329,'vibrava','Shadow','shadow',[['Dragonspiral Tower','Entryway',39,40],['Dragonspiral Tower','Outside',39,40]]],
 [534,'conkeldurr','Cave','lure',[['Twist Mountain','Cold Room',36,36],['Twist Mountain','Tunnel',36,36]]],
 [537,'seismitoad','Surf','water',[['Icirrus City',null,36,40],['Route 8',null,39,40],['Moor of Icirrus',null,39,40]]],
 [537,'seismitoad','Surf lure','lure',[['Route 8',null,37,37]]],
 [587,'emolga','Grass','grass',[['Route 5',null,23,25],['Route 6',null,29,30],['Lostlorn Forest',null,24,26],['Abundant Shrine',null,60,65],['Village Bridge',null,60,65]]],
 [593,'jellicent','Surf','water',[['Route 17',null,40,40],['Route 18',null,40,40],['Driftveil City',null,40,40],['P2 Laboratory',null,40,40],['Route 4',null,40,40],['Route 13',null,60,65]]],
 [598,'ferrothorn','Cave','lure',[["Challenger's Cave",'1F',59,59],["Challenger's Cave",'B1F',59,59],["Challenger's Cave",'B2F',59,59]]],
 [635,'hydreigon','Shadow','shadow',[['Route 15',null,64,65]]],
 [545,'scolipede','Dark Grass','lure',[['Lostlorn Forest',null,39,39]]],
 [576,'gothitelle','Dark Grass','lure',[['Route 9',null,43,43]]],
 [579,'reuniclus','Dark Grass','lure',[['Route 14',null,59,59]]],
 [579,'reuniclus','Tall Grass','lure',[['Route 9',null,41,41]]],
 [589,'escavalier','Dark Grass','lure',[['Route 11',null,58,58]]],
 [589,'escavalier','Grass','grass',[['Route 11',null,60,65],['Route 6',null,29,30]]],
 [603,'eelektrik','Surf','lure',[['Undella Town',null,58,58]]],
 [604,'eelektross','Surf','lure',[['Undella Bay',null,59,59],['Route 13',null,58,58]]],
 [617,'accelgor','Dark Grass','lure',[['Route 6',null,32,32]]],
 [508,'stoutland','Dark Grass','lure',[['Route 1',null,38,38]]],
 [508,'stoutland','Grass','grass',[['Route 10',null,43,44],['Route 10','Gate',36,36]]],
 [518,'musharna','Tall Grass','lure',[['Dreamyard',null,14,14]]],
 [518,'musharna','Grass','grass',[['Dreamyard',null,10,12]]],
 [521,'unfezant','Shadow','shadow',[['Lostlorn Forest',null,32,42],['Route 12',null,60,65]]],
 [521,'unfezant','Dark Grass','lure',[['Route 12',null,60,60],['Route 7',null,35,35]]],
 [521,'unfezant','Grass','grass',[['Route 7',null,32,32]]],
 [528,'swoobat','Cave','lure',[['Wellspring Cave','1F',16,16],['Wellspring Cave','B1F',36,36]]],
 [528,'swoobat','Dust Cloud','dust',[['Wellspring Cave','1F',12,15]]],
 [542,'leavanny','Grass','grass',[['Lostlorn Forest',null,24,26],['Route 6',null,29,30]]],
 [573,'cinccino','Dark Grass','lure',[['Route 5',null,29,29]]],
 [573,'cinccino','Grass','grass',[['Cold Storage',null,28,29],['Route 16',null,23,25],['Route 5',null,23,25],['Route 9',null,41,42]]],
 [40,'wigglytuff','Tall Grass','lure',[['Route 14',null,56,56]]],
 [40,'wigglytuff','Grass','grass',[['Route 14',null,60,65]]],
 [65,'alakazam','Tall Grass','lure',[['Route 215',null,27,27]],'Sinnoh'],
 [192,'sunflora','Tall Grass','lure',[['Route 12',null,58,58]]],
 [192,'sunflora','Grass','grass',[['Route 12',null,60,65]]],
 [306,'aggron','Grass','grass',[['Giant Chasm','Entrance',60,65]]],
 [376,'metagross','Dark Grass','lure',[['Giant Chasm','Entrance',61,61],['Giant Chasm','Forest',62,62]]],
 [416,'vespiquen','Grass','grass',[['Route 12',null,60,65]]]
]){
 // Some databases label the newer dark-grass lure rows “Shaking Grass.”
 // The qualifying Dark Grass habitat is corroborated by the sources below.
 const darkGrassSource=slug==='accelgor'?'https://forums.pokemmo.com/index.php?/topic/145374-pokemon-encounter-index-for-pokemmo/':'https://synergymmo.com/pokemon/'+slug+'/';
 const references=Object.freeze([(type==='Dark Grass'||type==='Shadow'&&slug==='unfezant')?darkGrassSource:'https://pikammo.fr/Pokemmo/en/pokedex/'+slug,'https://mmobreeder.com/pokemon/'+slug]);
 const description={grass:'Requires an active rustling-grass phenomenon.',water:'Requires an active bubbling-water phenomenon while surfing.',shadow:'Requires an active shadow phenomenon.',dust:'Requires an active dust-cloud phenomenon.'}[kind];
 sourcedWildLeads.set(id,Object.freeze([...(sourcedWildLeads.get(id)||[]),...places.map(([location_name,sector,min_level,max_level])=>Object.freeze({
  region_name:region,location_name,type,min_level,max_level,referenceSources:references,
  ...(sector?{location_name_full:location_name+' · '+sector,condition_subarea:sector,floor_name:sector}:{}),
  ...(kind==='lure'?{condition_lure:'Listed lure encounter; exact lure type and rate not verified.'}:{condition_special:'Listed phenomenon; rate and precise spot not verified.',condition_phenomenon:description})
 }))]));
}
// Named floors have consistent seasonal rates across both references; the
// pooled Depths label covers multiple rooms with conflicting rates.
const larvestaRelicCastle=Object.freeze(['B4F','B5F','B6F'].flatMap(floor=>[
 ['Spring, Autumn, Winter','2.5%'],['Summer','5%']
].map(([season,rate])=>Object.freeze({
 region_name:'Unova',location_name:'Relic Castle',location_name_full:'Relic Castle · '+floor,
 condition_subarea:floor,floor_name:floor,type:'Cave',season,min_level:52,max_level:54,
 rarity_morning:rate,rarity_day:rate,rarity_night:rate,
 referenceSources:Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/larvesta','https://mmobreeder.com/pokemon/larvesta'])
}))));
sourcedWildLeads.set(636,larvestaRelicCastle);

// Several PokeMMO references call this pool Shaking Grass. A habitat-specific
// check supports Dark Grass, with matched percentages at all three times.
sourcedWildLeads.set(288,Object.freeze([
 ['Spring','2.5%'],['Summer, Winter','5%'],['Autumn','7.5%']
].map(([season,rate])=>Object.freeze({
 region_name:'Unova',location_name:'Pinwheel Forest',location_name_full:'Pinwheel Forest · Inner',
 condition_subarea:'Inner',type:'Dark Grass',season,min_level:23,max_level:25,
 rarity_morning:rate,rarity_day:rate,rarity_night:rate,
 referenceSources:Object.freeze(['https://synergymmo.com/pokemon/vigoroth/','https://mmobreeder.com/pokemon/vigoroth'])
}))));
const publishedSamples=new Set([...[...sourcedWildLeads.values()].flat(),...[...shadowLeads.values()].flat(),...[...grassEncounterLeads.values()].flat(),...[...dustAndWaterLeads.values()].flat(),...conditionalAreaLeads.values(),...unovaSpecialLeads.values(),...lostTowerLeads.values(),...Object.values(samples).flat(),...[...unovaDisplay.values()].flat(),...[...kantoSnapshotDisplay.values()].flat(),...[...otherSnapshotDisplay.values()].flat()]);
function publicEncounterSources(row){return publishedSamples.has(row)?row.referenceSources:[];}
function displayEncounterRows(x){
 if(x.locations?.length)return x.locations;
 const lead=lostTowerLeads.get(Number(x.id)),known=lead?[...(samples[x.id]||[]),lead]:samples[x.id],hordes=unovaDisplay.get(norm(x.name)),snapshot=[...(kantoSnapshotDisplay.get(Number(x.id))||[]),...(otherSnapshotDisplay.get(Number(x.id))||[])];
 const id=Number(x.id),specials=[unovaSpecialLeads.get(id)||conditionalAreaLeads.get(id),...(grassEncounterLeads.get(id)||[]),...(dustAndWaterLeads.get(id)||[]),...(shadowLeads.get(id)||[]),...(sourcedWildLeads.get(id)||[])].filter(Boolean);
 if(specials.length){
  const rows=[...(known||[]),...(hordes||[]),...snapshot];
  for(const special of specials)if(!rows.some(row=>norm(row.region_name)===norm(special.region_name)&&norm(row.location_name)===norm(special.location_name)&&norm(row.type)===norm(special.type)&&norm(row.condition_subarea??row.floor_name??row.floor)===norm(special.condition_subarea)&&(!special.season||norm(row.season)===norm(special.season))))rows.push(special);
  return Object.freeze(rows);
 }
 // Keep distinct source-backed leads even after another area gains rated samples.
 // Unrated rows remain unrated; imported locations always take precedence.
 if(snapshot?.length)return Object.freeze([...(known||[]),...(hordes||[]),...snapshot]);
 return known&&hordes?Object.freeze([...known,...hordes]):known||hordes||[];
}
// Use exact names to link imports; national numbers are not internal form IDs.
function resultEvolutionLookup(index,importedById,reference){
 const idsByName=new Map([...index.values()].map(x=>[norm(x.name),x.id]));
 const parents=new Map(),byId=new Map();
 for(const x of index.values()){
  const imported=Array.isArray(x.imported?.evolutions),national=reference(x.id);
  const outgoing=imported?evolutionNames(x.imported.evolutions,importedById).map(name=>({name,id:idsByName.get(norm(name))||null})):
   (national?.next||[]).flatMap(id=>index.has(id)?[{name:index.get(id).name,id}]:[]);
  byId.set(x.id,{imported,national,outgoing,unresolved:imported&&x.imported.evolutions.length>0&&!outgoing.length});
  if(imported)for(const e of outgoing)if(e.id&&e.id!==x.id){
   if(!parents.has(e.id))parents.set(e.id,[]);
   parents.get(e.id).push({id:x.id,name:x.name});
  }
 }
 for(const [id,row] of byId){
  if(row.outgoing.length||row.unresolved){row.label='Evolves to';row.forms=row.outgoing;row.fallback=!row.imported&&!!row.national;continue;}
  const verified=parents.get(id),prior=row.national?.previous,previous=index.get(prior);
  const source=byId.get(prior);
  const national=previous&&!source?.imported?[{id:prior,name:previous.name}]:[];
  row.forms=verified||national;
  row.label=row.forms.length?'Evolved from':'Evolution';
  row.fallback=!!(!verified&&national.length);
 }
 return byId;
}
// These are source-listed PokeMMO requirements, not indiscriminate mainline overrides.
const specialEvolutionVideo='https://www.youtube.com/watch?v=0fwm6rdPcn8';
const stoneEvolutionVideo='https://www.youtube.com/watch?v=0Rykd2FMTOI';
const tradeItemStaffReference='https://forums.pokemmo.com/index.php?%2Ftopic%2F177483-trade-evolution%2F=&comment=2093574&do=findComment';
const standardTradeReference='https://pokemmo.wiki/guides/pokemmo-trade-evolutions';
const commonEvolutionMethods=new Map([
 // In PokeMMO these item-assisted trade evolutions use the item directly, unlike mainline save data.
 ...[[61,186,'King’s Rock'],[79,199,'King’s Rock'],[95,208,'Metal Coat'],[123,212,'Metal Coat'],
 [117,230,'Dragon Scale'],[137,233,'Up-Grade'],[233,474,'Dubious Disc'],[356,477,'Reaper Cloth']]
 .map(([from,to,item])=>[from+':'+to,['Use '+item+' directly from your Bag. No trade required.',tradeItemStaffReference]]),
 ...[[64,65],[67,68],[75,76],[93,94],[525,526],[533,534]]
 .map(([from,to])=>[from+':'+to,['Trade with another player.',standardTradeReference]]),
 ...[[39,40,'Moon'],[191,192,'Sun'],[274,275,'Leaf'],[511,512,'Leaf'],[513,514,'Fire'],[515,516,'Water'],
 [517,518,'Moon'],[546,547,'Sun'],[548,549,'Sun'],[572,573,'Shiny'],[603,604,'Thunder'],[608,609,'Dusk']]
 .map(([from,to,stone])=>[from+':'+to,['Use a '+stone+' Stone.',stoneEvolutionVideo]]),
 ...[[108,463,'Rollout'],[114,465,'Ancient Power'],[190,424,'Double Hit'],[193,469,'Ancient Power'],
 [221,473,'Ancient Power'],[438,185,'Mimic'],[439,122,'Mimic']]
 .map(([from,to,move])=>[from+':'+to,['Level up while it knows '+move+'.',specialEvolutionVideo]]),
 ...[[236,106,'Attack is higher than Defense'],[236,107,'Attack is lower than Defense'],[236,237,'Attack equals Defense']]
 .map(([from,to,condition])=>[from+':'+to,['Level up at level 20 or later while '+condition+'.',specialEvolutionVideo]]),
 ...[[412,413,'female',20],[412,414,'male',20],[415,416,'female',21]]
 .map(([from,to,sex,level])=>[from+':'+to,['Level up a '+sex+' at level '+level+' or later.',specialEvolutionVideo]]),
 ...[[447,448,'riolu',' during the day'],[527,528,'woobat',''],[541,542,'swadloon',''],
 [406,315,'budew',' during the day'],[433,358,'chingling',' at night'],[113,242,'chansey','']]
 .map(([from,to,slug,when])=>[from+':'+to,['Level up with high friendship'+when+'.','https://mmobreeder.com/pokemon/'+slug]]),
 ["440:113",["Level up during the day while holding an Oval Stone.","https://mmobreeder.com/pokemon/happiny"]],
 ["207:472",["Level up at night while holding a Razor Fang.",specialEvolutionVideo]],
 ["215:461",["Level up at night while holding a Razor Claw.",specialEvolutionVideo]],
 ["290:291",["Level 20","https://forums.pokemmo.com/index.php?/topic/154105-the-optimal-shedinja-guide-with-all-the-information-related-to-making-a-shedinja/"]],
 ["290:292",["When Nincada evolves into Ninjask at level 20 or later, keep one party slot open and a spare Poké Ball in your Bag. Shedinja appears in that slot.","https://forums.pokemmo.com/index.php?/topic/154105-the-optimal-shedinja-guide-with-all-the-information-related-to-making-a-shedinja/"]],
 ["349:350",["Level up with at least 170 Beauty. Raise Beauty with Blue Pokéblocks.","https://mmobreeder.com/pokemon/feebas"]],
 ["82:462",["Level up in a special magnetic field, such as Chargestone Cave.","https://crescentschaos.github.io/pokemmo-resources/tools/specialareas/"]],
 ["299:476",["Level up in a special magnetic field, such as Chargestone Cave.","https://crescentschaos.github.io/pokemmo-resources/tools/specialareas/"]],
 ["458:226",["Level up with Remoraid in your party.","https://www.youtube.com/watch?v=0fwm6rdPcn8"]],
 ["588:589",["Trade Karrablast for Shelmet.","https://www.youtube.com/watch?v=0fwm6rdPcn8"]],
 ["616:617",["Trade Shelmet for Karrablast.","https://www.youtube.com/watch?v=0fwm6rdPcn8"]],
 ...[[1,2,16],[2,3,32],[4,5,16],[5,6,36],[7,8,16],[8,9,36]].map(([from,to,level])=>[from+':'+to,['Level '+level,'https://forums.pokemmo.com/index.php?/topic/2427-pokemon-evolution-guide-1st-gen-only/']]),
 ...[[16,17,18],[17,18,36]].map(([from,to,level])=>[from+':'+to,['Level '+level,'https://forums.pokemmo.com/index.php?/topic/106910-pokedex-pokemmo-version/']]),
 ...[[134,'Use a Water Stone'],[135,'Use a Thunder Stone'],[136,'Use a Fire Stone'],
 [196,'Level up with high friendship in daytime'],[197,'Level up with high friendship at night'],
 [470,'Level up near a Moss Rock'],[471,'Level up near an Ice Rock']].map(([to,text])=>['133:'+to,[text,'https://pokemmo.fandom.com/wiki/Eevee']])
]);
function evolutionRequirements(from,to,importedById,nationalLevel,describe){
 const fallback=commonEvolutionMethods.get(from.id+':'+to.id);
 if(Array.isArray(from.imported?.evolutions)){
  const rows=from.imported.evolutions.filter(e=>{
   if(!e||Number.isInteger(e.id)&&importedById.get(e.id)===null)return false;
   return evolutionNames([e],importedById).some(name=>norm(name)===norm(to.name));
  });
  // Location/happiness enums omit user-facing details; match both the Eevee edge and enum.
  const eeveeCode=from.id===133?({196:'HAPPINESS_DAY',197:'HAPPINESS_NIGHT',470:'LEVEL_LOCATION_2',471:'LEVEL_LOCATION_3'})[to.id]:null;
  const usesReference=!!(fallback&&eeveeCode&&rows.some(e=>e.type===eeveeCode));
  const methods=rows.map(e=>usesReference&&e.type===eeveeCode?fallback[0]:describe(e)).filter(Boolean);
  if(methods.length)return {methods:[...new Set(methods)],kind:'imported',source:usesReference?fallback[1]:undefined};
  return {methods:[],kind:'unknown'};
 }
 if(fallback)return {methods:[fallback[0]],kind:'pokemmo-reference',source:fallback[1]};
 const level=nationalLevel(from.id,to.id);
 return level==null?{methods:[],kind:'unknown'}:{methods:['Level '+level],kind:'national-reference'};
}
// Show the whole connected family, including siblings of the selected branch.
function evolutionFamily(lookup,id){
 if(!lookup.has(id))return null;
 const next=new Map(),parents=new Map();
 for(const [from,row] of lookup){
  const children=[...new Set(row.outgoing.filter(e=>e.id&&lookup.has(e.id)&&e.id!==from).map(e=>e.id))];
  next.set(from,children);
  for(const to of children){
   if(!parents.has(to))parents.set(to,[]);
   parents.get(to).push(from);
  }
 }
 const family=new Set([id]),queue=[id];
 for(let i=0;i<queue.length;i++){
  for(const neighbor of [...next.get(queue[i]),...(parents.get(queue[i])||[])]){
   if(family.has(neighbor))continue;
   if(family.size>=32)return null; // malformed or ambiguous import
   family.add(neighbor);queue.push(neighbor);
  }
 }
 if(family.size<2)return null;
 const roots=queue.filter(i=>!parents.has(i)).sort((a,b)=>a-b);
 const rendered=new Set();
 function node(i,ancestors){
  if(ancestors.has(i))return null;
  rendered.add(i);
  const path=new Set([...ancestors,i]),children=[];
  for(const child of next.get(i)){
   // A shared descendant after two parents is still shown on both branches.
   if(++steps>64)return null;
   const n=node(child,path);
   if(!n)return null;
   children.push(n);
  }
  return {id:i,children};
 }
 let steps=0;
 const tree=roots.map(i=>node(i,new Set()));
 if(tree.some(n=>!n)||rendered.size!==family.size)return null;
 const reference=queue.some(i=>!lookup.get(i).imported&&next.get(i).length);
 const partial=queue.some(i=>lookup.get(i).unresolved||lookup.get(i).outgoing.some(e=>!e.id||e.id===i));
 return {roots:tree,reference,partial};
}
// Reference-only snapshot for detail panels. Preserve the existing first-ID
// behavior for species names; never cache owned records or completion state.
function createDetailReferenceLookup(build){
 let current=null;
 return (species,items,moves)=>{
  if(!current||current.species!==species||current.items!==items||current.moves!==moves){
   const I=build([],items,moves);
   for(const y of species)if(Number.isInteger(y?.id)&&!I.sp.has(y.id))I.sp.set(y.id,y);
   current={species,items,moves,I};
  }
  return current.I;
 };
}
// Derive reference-only filter options once per current national/import index.
// A new import replaces the index and therefore invalidates the options.
function createSearchReferenceOptions(){
 let current=null;
 return (index,meta)=>{
  if(!current||current.index!==index){
   const coverageCounts=Object.freeze(coverage(index));
   const eggGroups=new Set();
   for(const x of index.values())for(const group of meta(x.id).groups)eggGroups.add(group);
   current={index,options:Object.freeze({coverage:coverageCounts,eggGroups:Object.freeze([...eggGroups].sort((a,b)=>a.localeCompare(b)))})};
  }
  return current.options;
 };
}
// Reuse one current reference map for move metadata or linked species targets.
// Builders preserve each caller's existing ID-resolution behavior.
function createReferenceMapLookup(build){
 let current=null;
 return source=>{
  if(!current||current.source!==source)current={source,map:build(source)};
  return current.map;
 };
}
function search(index,{query='',generation='all',region='',method='',evidence='all',includePublicEncounters=false}={}){
 const q=String(query).trim(),numeric=/^#?\d+$/.test(q),key=norm(q),id=numeric?Number(q.replace(/^#/,'')):null;
 const genFilter=generation==='all'?null:Number(generation),regionKey=region?norm(region):'',methodKey=method?norm(method):'';
 const encounterMatches=(r,m)=>(!region||norm(r)===regionKey)&&(!method||norm(m).includes(methodKey));
 const results=[];
 for(const p of index.values()){
  if(generation!=='all'&&p.generation!==genFilter)continue;
  if(q&&(numeric?p.id!==id:!norm(p.name).includes(key)))continue;
  if(evidence==='imported'&&!p.imported||evidence==='unresolved'&&(p.locations.length||p.hints.length)||evidence==='local'&&!(p.locations.length||p.hints.length))continue;
  if(region||method){
   const locations=includePublicEncounters&&evidence!=='local'?displayEncounterRows(p):p.locations;
   if(!locations.some(l=>encounterMatches(l.region_name,l.type??(includePublicEncounters&&evidence!=='local'?l.method:null)))&&!p.hints.some(l=>encounterMatches(l.region,l.method)))continue;
  }
  results.push(p);
 }
 return results;
}
// Imported directed relationships only. Never infer a national ID, form, or breeding outcome.
function evolutionGraph(all){
 const byId=new Map(),duplicates=new Set(),byName=new Map();
 for(const p of all){if(!Number.isInteger(p?.id)||p.id<=0||typeof p.name!=='string'||!p.name.trim())continue;if(byId.has(p.id))duplicates.add(p.id);else byId.set(p.id,p);const k=norm(p.name);byName.set(k,(byName.get(k)||0)+1);}
 const unique=p=>p&&byId.get(p.id)===p&&!duplicates.has(p.id)&&byName.get(norm(p.name))===1;
 const incoming=new Map();
 for(const p of byId.values())if(unique(p))for(const e of Array.isArray(p.evolutions)?p.evolutions:[]){
  const to=byId.get(e?.id);if(!unique(to)||p.id===to.id||e.name&&norm(e.name)!==norm(to.name))continue;
  const k=JSON.stringify([p.id,to.id]),m=incoming.get(to.id)||new Map(),row=m.get(k)||{from:p.id,to:to.id,fromName:p.name,toName:to.name,methods:[]};
  const method={id:e.id,type:typeof e.type==='string'?e.type:null,val:['string','number'].includes(typeof e.val)?e.val:null,item_name:typeof e.item_name==='string'?e.item_name:null};
  if(!row.methods.some(x=>JSON.stringify(x)===JSON.stringify(method)))row.methods.push(method);
  m.set(k,row);incoming.set(to.id,m);
 }
 return {byId,unique,incoming};
}
function evolutionFromGraph(target,all,owned,dex={},options={},guard=null,graph){
 const result={status:'unresolved',paths:[],roots:[],ownedSnapshot:Array.isArray(owned),truncated:false};
 if(!target||!Array.isArray(all)||all.length>20000)return result;
 const {byId,unique,incoming}=graph;
 if(!unique(target))return result;
 const seen=new Set(),records=Array.isArray(owned)&&owned.length<=100000?owned:[],ids=new Set(),dup=new Set();
 for(const p of records){if(typeof p?.object_id!=='string'||!p.object_id)continue;if(ids.has(p.object_id))dup.add(p.object_id);ids.add(p.object_id);}
 const consumed=new Set(options.consumedIds||[]),reserved=new Set(options.reservedIds||[]),protectedIds=new Set(options.protectedIds||[]),byOwned=new Map();
 for(const p of records){const ref=byId.get(p?.species_id);if(!unique(ref)||typeof p.object_id!=='string'||!p.object_id||dup.has(p.object_id)||consumed.has(p.object_id)||!['party','pc'].includes(p.location)||p.form_id!==0||norm(p.species_name)!==norm(ref.name))continue;
  const protectedRecord=reserved.has(p.object_id)||protectedIds.has(p.object_id)||p.shiny===true||p.secret_shiny===true||p.alpha===true||p.hidden_ability===true||p.location==='party'||p.locations?.includes('party')||p.capture_data?.fateful_encounter===true||p.ribbons?.length>0||p.particles?.length>0;
  const a=byOwned.get(ref.id)||[];a.push({level:Number.isInteger(p.level)?p.level:null,location:p.location,protected:!!protectedRecord});byOwned.set(ref.id,a);
 }
 const guards=guard?.list?.()||[],queue=[{id:target.id,steps:[],visited:[target.id]}],roots=new Set();
 for(let i=0;i<queue.length;i++){
  const node=queue[i],p=byId.get(node.id),edges=[...(incoming.get(node.id)?.values()||[])];
  if(!edges.length)roots.add(node.id);
  if(node.steps.length){
   const key=JSON.stringify(node.steps.map(s=>[s.from,s.to]));if(!seen.has(key)){seen.add(key);const candidates=byOwned.get(p.id)||[],warnings=node.steps.flatMap(s=>guards.filter(g=>norm(g.from)===norm(s.fromName)&&norm(g.to)===norm(s.toName)));
    result.paths.push({id:p.id,name:p.name,steps:node.steps.map(s=>({...s,methods:s.methods.map(m=>({...m}))})),owned:candidates.slice(0,20),ownedCount:candidates.length,protectedCount:candidates.filter(x=>x.protected).length,ot:dex?.[p.id]?.ot===true,locations:Array.isArray(p.locations)?p.locations.filter(l=>l?.location_name_full||l?.location_name).length:0,warnings});}
  }
  for(const e of edges){if(node.visited.includes(e.from)){result.truncated=true;continue;}if(queue.length>=256||node.steps.length>=12){result.truncated=true;continue;}queue.push({id:e.from,steps:[e,...node.steps],visited:[...node.visited,e.from]});}
 }
 result.roots=[...roots].map(id=>{const p=byId.get(id),groups=Array.isArray(p.egg_groups)?p.egg_groups.filter(g=>typeof g==='string'&&g.trim()):[];return {id,name:p.name,groups,review:groups.length&&!groups.some(g=>['cannotbreed','ditto','undiscovered'].includes(norm(g)))?'preview-required':'special-case-or-unknown'};});
 result.paths.sort((a,b)=>Number(b.ownedCount>0)-Number(a.ownedCount>0)||a.steps.length-b.steps.length||a.name.localeCompare(b.name));result.status='reference-only';return result;
}
function evolutionAcquisition(target,all,owned,dex={},options={},guard=null){
 const graph=target&&Array.isArray(all)&&all.length<=20000?evolutionGraph(all):null;
 return evolutionFromGraph(target,all,owned,dex,options,guard,graph);
}
// Cache only reference identity and edges, never character-owned or tracker state.
function createEvolutionAcquisitionLookup(){
 let current=null;
 return (target,all,owned,dex={},options={},guard=null)=>{
  if(!target||!Array.isArray(all)||all.length>20000)return evolutionAcquisition(target,all,owned,dex,options,guard);
  if(!current||current.all!==all)current={all,graph:evolutionGraph(all)};
  return evolutionFromGraph(target,all,owned,dex,options,guard,current.graph);
 };
}
// Completion is a character tracker status, not a claim of availability, capture or ownership.
const acquisitionKey=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase().replace(/’/g,"'"):'';
function completionReference(index,directory){
 const rows=new Map(),byId=new Map(),duplicate=new Set(),incoming=new Map();
 for(const x of index.values())if(Number.isInteger(x.imported?.id)&&x.imported.id>0){const id=x.imported.id;if(byId.has(id))duplicate.add(id);else byId.set(id,x);}
 for(const x of byId.values())if(!duplicate.has(x.imported.id))for(const e of Array.isArray(x.imported.evolutions)?x.imported.evolutions:[]){
  const to=byId.get(e?.id);if(!to||duplicate.has(e.id)||e.id===x.imported.id||e.name&&norm(e.name)!==norm(to.name))continue;
  const a=incoming.get(e.id)||new Set();a.add(x.imported.id);incoming.set(e.id,a);
 }
 for(const x of index.values()){
  const p=x.imported,id=p?.id,identity=Number.isInteger(id)&&id>0&&!duplicate.has(id)&&byId.get(id)===x;
  const methods=new Set(),locations=x.locations.filter(l=>l?.location_name_full||l?.location_name).length+x.hints.length;
  if(locations)methods.add('encounter');
  const entries=directory?.get(acquisitionKey(x.name))||[];
  for(const e of entries)methods.add(e.method);
  const predecessors=identity?[...(incoming.get(id)||[])]:[];
  if(predecessors.length)methods.add('evolution');
  rows.set(x.id,{id:x.id,name:x.name,internalId:identity?id:null,obtainable:x.obtainable,methods:[...methods],locations,predecessors:predecessors.length,entries});
 }
 return rows;
}
function completionFromReference(reference,dex={}){
 const rows=new Map(),counts={total:0,ot:0,seen:0,unmarked:0,unresolved:0,withEvidence:0,noEvidence:0,alternatives:0,notMarkedObtainable:0};
 for(const {internalId,...ref} of reference.values()){
  const d=internalId!==null&&Object.prototype.hasOwnProperty.call(dex||{},internalId)?dex[internalId]:null,status=internalId===null?'unresolved':d?.ot===true?'ot':d?.seen===true?'seen':'unmarked';
  const row={id:ref.id,name:ref.name,status,obtainable:ref.obtainable,methods:[...ref.methods],locations:ref.locations,predecessors:ref.predecessors,entries:ref.entries};
  rows.set(row.id,row);counts.total++;counts[status]++;counts[row.methods.length?'withEvidence':'noEvidence']++;if(row.methods.length>1)counts.alternatives++;if(row.obtainable===false)counts.notMarkedObtainable++;
 }
 return {rows,counts};
}
function completionDirectory(index,directory,dex={}){
 return completionFromReference(completionReference(index,directory),dex);
}
// Only static evidence is retained. Character status and returned rows are fresh.
function createCompletionLookup(){
 let current=null;
 return (index,directory,dex={})=>{
  if(!current||current.index!==index||current.directory!==directory)current={index,directory,reference:completionReference(index,directory)};
  return completionFromReference(current.reference,dex);
 };
}
function completionFilter(row,filter='all'){
 if(!row)return false;
 return filter==='all'||filter==='pending'&&['seen','unmarked'].includes(row.status)&&row.obtainable!==false||filter==='ot'&&row.status==='ot'||filter==='identity'&&row.status==='unresolved'||filter==='no-evidence'&&!row.methods.length||filter==='alternatives'&&row.methods.length>1||filter==='not-marked'&&row.obtainable===false;
}
function acquisitionComparison(row,evolution){
 if(!row)return [];
 const labels={encounter:'Listed encounter',gift:'Gift Pokémon',egg:'Gift egg',starter:'Starter choice',purchase:'NPC purchase',trade:'NPC trade',fossil:'Fossil revival',evolution:'Evolution'};
 const rows=row.methods.map(method=>{
  const refs=row.entries.filter(x=>x.method===method).map(x=>x.record);
  let detail=method==='encounter'?row.locations+' named encounter references':method==='evolution'?row.predecessors+' immediate earlier species':method==='fossil'?refs.map(x=>x.item+' · '+x.stations.length+' listed stations · '+x.pickups.length+' listed pickups').join('; '):refs.length+' source reference(s)';
  if(method==='evolution'&&evolution?.status==='reference-only')detail+=' · '+evolution.paths.filter(x=>x.ownedCount>0).length+' paths with matching owned candidates; '+evolution.paths.filter(x=>x.protectedCount>0||x.warnings.length).length+' paths with protection/build warnings';
  return {method,label:labels[method]||method,detail,status:'review-required'};
 });
 if(evolution?.status==='reference-only'&&evolution.roots.some(x=>x.review==='preview-required'))rows.push({method:'breeding',label:'Conditional breeding route',detail:evolution.roots.filter(x=>x.review==='preview-required').map(x=>x.name).join(' / ')+' · verify offspring preview and any evolution steps',status:'review-required'});
 return rows;
}
// Keep exact imported condition fields; do not derive the in-game clock from wall time.
const conditionPresent=v=>v!==null&&v!==undefined&&v!==false&&v!==0&&!(typeof v==='string'&&['','false','none','unknown','not specified','no','0'].includes(v.trim().toLowerCase()));
function isSafariEncounter(l){
 const area=String(l?.location_name??l?.area??l?.location_name_full??'').trim();
 return /^(?:Safari Zone|Great Marsh)(?:$|\s*[(·:]|\s+(?:Area|Zone)\b)/i.test(area);
}
// Preserve source form IDs, including zero; an ID is not a verified form name.
function encounterFormLabel(record){
 const v=record?.conditions?.find(c=>c.key==='condition_form')?.value;
 if(v===null||v===undefined||v===false)return '';
 const m=String(v).trim().match(/^(?:Source )?form ID (\d+)$/i);
 return m?'Form #'+m[1]:'Form: '+String(v);
}
function encounterConditionRecord(l,hint=false){
 const rarity={morning:l.rarity_morning??null,day:l.rarity_day??null,night:l.rarity_night??null};
 const present=Object.values(rarity).filter(v=>v!=null&&!(typeof v==='string'&&/^(?:--|—|–)?$/.test(v.trim())));
 // Preserve the raw method and rarity. "Special" alone identifies a restricted
 // listing, not which mechanic, horde requirement, or chance applies.
 const allListedAs=label=>present.length>0&&present.every(v=>typeof v==='string'&&v.trim().toLowerCase()===label);
 const taggedSpecial=allListedAs('special'),taggedLure=allListedAs('lure');
 return {method:typeof l.type==='string'?l.type:typeof l.method==='string'?l.method:null,season:l.season??null,
  rarity,
  conditions:hint?[{key:'lure',value:l.condition||'Listed lure encounter; exact lure type not established'}]:Object.entries(l).filter(([k,v])=>/weather|lure|swarm|phenomen|time|require|condition|alpha|event/i.test(k)&&!/^rarity_/.test(k)&&conditionPresent(v)).concat(isSafariEncounter(l)&&!conditionPresent(l.condition_safari)?[['condition_safari','Safari encounter pool; listed spawn percentage is not capture or flee probability. Confirm entry and current special rotation.']]:[]).concat(taggedSpecial&&!conditionPresent(l.condition_special)?[['condition_special','Special reference; exact setup and rate not listed.']]:[]).concat(taggedLure&&l.condition_lure==null?[['condition_lure',true]]:[]).concat(!conditionPresent(l.condition_form)&&Number.isInteger(l.form)&&l.form>=0?[['condition_form','Source form ID '+l.form]]:[]).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>({key,value})),
  hordes:[...(l.is_horde_3x===true?[3]:[]),...(l.is_horde_5x===true?[5]:[])],hint};
}
// A lure condition can coexist with a listed single or horde.
function isLureEncounter(record){
 return /\blure\b/i.test(record.method||'')||record.conditions.some(({key,value})=>/^(?:condition_|is_)?lure$/i.test(key)&&conditionPresent(value));
}
// Restrictive source classification wins over raw horde flags for card filters.
function encounterCardGroupMatches(group,record,row){
 if(!group)return true;
 const special=record.conditions.some(({key})=>key==='condition_special');
 if(special||group==='special')return special&&group==='special';
 if(group==='lure')return isLureEncounter(record);
 if(group==='3'||group==='5')return record.hordes.includes(Number(group));
 if(record.hordes.length||row.is_horde===true||/horde/i.test(record.method||''))return group==='horde';
 if(/double|multi|alpha|swarm|phenomen|event|egg|gift|trade|fossil|static/i.test(record.method||'')||record.conditions.some(({key})=>/horde|alpha|swarm|phenomen|event|condition_rotation/i.test(key)))return false;
 return !!record.method&&group==='single';
}
// An unadorned export value can be an enum. Rank only percentages explicitly marked as such.
const listedEncounterPercent=v=>typeof v==='string'&&/^\s*(?:\d+(?:\.\d+)?|\.\d+)\s*%\s*$/.test(v)&&parseFloat(v)<=100?parseFloat(v):null;
function rankEncounterAreas(locations,region='',condition=encounterConditionRecord){
 const areas=new Map(),clean=v=>typeof v==='string'?v.trim():'',key=v=>v.toLowerCase();
 for(const row of Array.isArray(locations)?locations:[]){
  if(!row||typeof row!=='object')continue;
  const name=clean(row.location_name)||clean(row.location_name_full),where=clean(row.region_name);
  if(!name||(region&&key(where)!==key(clean(region))))continue;
  const id=JSON.stringify([key(where),key(name)]),record=condition(row);
  const rates=Object.entries(record.rarity).flatMap(([time,value])=>{
   const percent=listedEncounterPercent(value);
   return percent===null?[]:[{percent,time}];
  });
  const best=rates.reduce((a,b)=>a===null||b.percent>a.percent?b:a,null);
  const area=areas.get(id)||{region:where,area:name,rows:[],best:null};
  const lead=best?{...best,season:record.season,method:record.method}:null;
  if(lead&&(area.best===null||lead.percent>area.best.percent))area.best=lead;
  area.rows.push({row,best:lead});
  areas.set(id,area);
 }
 const byRate=(a,b)=>(b.best?.percent??-1)-(a.best?.percent??-1);
 return [...areas.values()].map(a=>({...a,rows:a.rows.sort(byRate)})).sort((a,b)=>byRate(a,b)||a.area.localeCompare(b.area)||a.region.localeCompare(b.region));
}
// Reuse one species' source rows and normalized conditions for a single card render.
function encounterCardSnapshot(species){
 const rows=displayEncounterRows(species),records=new Map();
 const condition=row=>{if(!records.has(row))records.set(row,encounterConditionRecord(row));return records.get(row);};
 const methods=[...new Set(rows.map(row=>condition(row).method).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 return {rows,methods,condition,rank:(predicate,region)=>rankEncounterAreas(rows.filter(predicate),region,condition)};
}
// Keep conditional encounter pools separate. A row that advertises a horde is
// not also proof of a single spawn; never multiply a listed rate by horde size.
function resultEncounterAreas(locations){
 const single=[],multi=[];
 for(const row of Array.isArray(locations)?locations:[]){
  if(!row||typeof row!=='object')continue;
  const record=encounterConditionRecord(row),method=String(record.method??'').trim();
  // Dynamic or non-ordinary acquisition must not enter either compact ranking,
  // even when the source advertises a horde or a numeric conditional rate.
  if(/swarm|alpha|phenomen|event|egg|gift|trade|fossil|static/i.test(method)||record.conditions.some(({key})=>/swarm|alpha|phenomen|event|^condition_special$|^condition_rotation$/i.test(key)))continue;
  if(record.hordes.length||row.is_horde===true||/\bhordes?\b/i.test(method))multi.push(row);
  else if(method&&!/horde|double|multi/i.test(method)&&!record.conditions.some(({key})=>/horde/i.test(key)))single.push(row);
 }
 function pick(rows){
  const ranked=rankEncounterAreas(rows);
  for(const g of ranked){
   const hit=g.rows.find(x=>x.best?.percent>0);
   if(hit){const record=encounterConditionRecord(hit.row);return {area:g.area,region:g.region,rate:hit.best,record,hordes:record.hordes}}
  }
  // An unknown rate can be useful as a lead, but is not ranked above another area.
  const unknown=ranked.flatMap(g=>g.rows.some(x=>!x.best)?[{area:g.area,region:g.region,records:g.rows.filter(x=>!x.best).map(x=>x.row)}]:[]);
  if(unknown.length!==1)return null;
  const {area,region,records}=unknown[0],out={area,region,rate:null};
  // Preserve exact condition details for one sourced lead; multiple pools remain separate in the detail.
  if(records.length===1&&publishedSamples.has(records[0])){out.record=encounterConditionRecord(records[0]);out.hordes=out.record.hordes;}
  return out;
 }
 return {single:pick(single),multi:pick(multi),hasMulti:multi.length>0};
}
function encounterWindow(record,context={}){
 const reasons=[],mismatch=[],review=[],season=String(context.season??'').trim().toLowerCase(),time=String(context.time??'').trim().toLowerCase(),validSeasons=['spring','summer','autumn','winter'],times=['morning','day','night'];
 const seasonKey=v=>String(v??'').trim().toLowerCase().replace(/^fall$/,'autumn');
 const label=v=>typeof v==='string'?v:JSON.stringify(v);
 if(!record)return {status:'review',reasons:['Exact condition record unavailable']};
 const s=seasonKey(record.season),allowed=s.split(/\s*[/,;]\s*/).map(seasonKey);
 // Interpret only fully recognized lists; ambiguous prose remains a review requirement.
 if(s&&allowed.every(v=>validSeasons.includes(v))){
  const window=[...new Set(allowed)].join(' / ');
  if(new Set(allowed).size<validSeasons.length){
   if(!validSeasons.includes(season))review.push('Select planned in-game season: '+window);
   else if(!allowed.includes(season))mismatch.push('Listed season '+window+' differs from selected '+season);
   else reasons.push('Listed season matches '+season);
  }
 }else if(s&&!['all','any','none','all seasons','all year','year-round','year round'].includes(s))review.push('Season value needs interpretation: '+label(record.season));
 // Rarity encodings are export-specific. Only explicit percentage strings are interpreted;
 // raw numeric/enum values are preserved and never treated as guaranteed spawn or absence.
 const rarity=record.rarity||{};
 if(times.includes(time)){const v=rarity[time],n=listedEncounterPercent(v);if(n===0)mismatch.push('Explicit 0% for selected '+time);else if(n!==null)reasons.push('Listed '+time+' rarity: '+v);else if(Object.values(rarity).some(v=>v!==null&&v!==undefined))review.push('Selected time rarity encoding or value unresolved');}
 else if(Object.values(rarity).some(v=>v!==null&&v!==undefined))review.push('Select planned in-game time to review rarity');
 const method=String(record.method??'').trim();
 if(!method)review.push('Encounter method unspecified');
 if(record.hint||/lure|swarm|phenomen|alpha|event|weather|honey|headbutt|rock smash|rock_smash/i.test(method))review.push('Special encounter or required setup: '+(method||'lure reference'));
 for(const c of record.conditions||[])review.push(c.key+': '+label(c.value)+' — verify at this exact location');
 return {status:mismatch.length?'mismatch':review.length?'review':'no-listed-conflict',reasons:[...mismatch,...review,...reasons]};
}
// Area-level acquisition targets retain their distinct source method and earlier-form identity.
function acquisitionTravelTargets(x,row,ev,index,targets){
 const result=new Map(),add=(region,area,method,detail,source=null,condition=null)=>{
  if(typeof region!=='string'||!region.trim()||typeof area!=='string'||!area.trim())return;
  const target=targets?.resolve(region,area)||null,key=target?.id||JSON.stringify(['unmatched',region,area]),r=result.get(key)||{key,target,region:target?.region||region,area:target?.area||area,notes:[]};
  if(!r.notes.some(n=>n.method===method&&n.detail===detail&&n.source===source&&JSON.stringify(n.condition??null)===JSON.stringify(condition)))r.notes.push({method,detail,source,condition});result.set(key,r);
 };
 const encounters=(p,label)=>{for(const l of p.locations||[])add(l.region_name,l.location_name_full||l.location_name,label,[l.type,l.season,l.min_level!=null?'Lv '+l.min_level+'–'+(l.max_level??'?'):''].filter(Boolean).join(' · ')||'Method unspecified',null,encounterConditionRecord(l));
  for(const h of p.hints||[])add(h.region,h.area,label,[h.sector,h.method,h.condition].filter(Boolean).join(' · '),h.source,encounterConditionRecord(h,true));};
 encounters(x,'Encounter: '+x.name);
 for(const e of row.entries||[]){const q=e.record;
  if(e.method==='fossil'){for(const p of q.pickups)add(p.region,p.area,'Fossil pickup',q.item+' · '+p.location+(p.choiceGroup?' · Alternative choice':'')+' · Revival separate',p.source);for(const s of q.stations)add(s.region,s.area,'Fossil revival',q.item+' · '+s.location+' · Requires fossil and station access',s.source);}
  else add(q.region,q.area,e.method,e.method==='trade'?(q.input?'Offer '+q.input:'Offer unresolved')+' · '+q.location:q.location,q.source);
 }
 const earlier=new Set((ev?.paths||[]).map(p=>p.id));
 for(const p of index.values())if(p.imported&&earlier.has(p.imported.id))encounters(p,'Earlier form: '+p.name);
 return [...result.values()].sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area));
}
// One exact destination per explicit comparison; travel readiness never implies encounter or gift readiness.
function acquisitionTravelReview(targets,key,context,plan){
 const t=targets.find(x=>x.key===key&&x.target);if(!t)return {status:'unresolved',options:[]};
 if(!context?.from||!context.region)return {status:'choose-start',options:[]};
 if(t.region!==context.region)return {status:'interregional',options:[]};
 if(typeof plan!=='function')return {status:'unresolved',options:[]};
 const q=plan(t.target.id);
 if(!q||!Array.isArray(q.options))return {status:'unresolved',options:[]};
 return {status:q.status,options:q.options.map(o=>({method:o.method,status:o.status,start:o.start?.area,walkingTransitions:o.walkingTransitions,reasons:(o.reasons||[]).map(r=>r.reason)})),guidance:q.guidance};
}
function updateAcquisitionRevisit(rows,entry,targets,remove=false){
 const clean=Array.isArray(rows)?rows.filter(x=>x&&Number.isInteger(x.speciesId)&&typeof x.target==='string'&&typeof x.reason==='string').slice(0,200):[];
 if(!Number.isInteger(entry?.speciesId)||typeof entry.target!=='string')return clean;
 const rest=clean.filter(x=>x.speciesId!==entry.speciesId||x.target!==entry.target);
 if(remove)return rest;
 if(!targets.some(x=>x.key===entry.target&&x.target)||typeof entry.reason!=='string'||!entry.reason.trim()||entry.reason.trim().length>240||rest.length>=200)return clean;
 return [...rest,{speciesId:entry.speciesId,target:entry.target,reason:entry.reason.trim()}];
}
// Greedy coverage groups, not a shortest-path or guaranteed catch itinerary.
// Each tracked missing species is assigned to at most one suggested direct encounter stop.
function regionalCompletionItinerary(index,completion,targets,{region='',origin='',revisits=[],window={}}={}){
 const groups=new Map(),pending=new Set(),review=new Map(),deferred=new Map(),unmatched=new Map(),alternatives=new Map(),conditionReview=new Map();
 const result={region,stops:[],review:[],deferred:[],unmatched:[],alternatives:[],conditionReview:[],counts:{pending:0,assigned:0,stops:0,review:0,deferred:0,unmatched:0,alternatives:0,conditionReview:0}};
 if(typeof region!=='string'||!region.trim()||!targets?.resolve)return result;
 const deferredKeys=new Set((Array.isArray(revisits)?revisits:[]).filter(q=>q&&typeof q.reason==='string'&&q.reason.trim()).map(q=>JSON.stringify([q.speciesId,q.target])));
 const put=(map,x,t,notes)=>{const a=map.get(x.id)||{id:x.id,name:x.name,areas:[]};a.areas.push({key:t.key,region:t.region,area:t.area,target:t.target,notes});map.set(x.id,a);};
 for(const x of index.values()){
  const row=completion.rows.get(x.id);if(!row||row.status==='ot'||row.obtainable===false)continue;
  const local=acquisitionTravelTargets(x,row,null,new Map(),targets).filter(t=>norm(t.region)===norm(region));
  for(const t of local){
   const encounter=t.notes.filter(n=>n.method==='Encounter: '+x.name&&!/^(gift|trade|purchase|egg|fossil|starter|evolution|breed)(\b|_)/i.test(n.detail));
   const other=t.notes.filter(n=>!encounter.includes(n));
   if(other.length)put(alternatives,x,t,other);
   if(!t.target){put(unmatched,x,t,t.notes);continue;}
   if(row.status==='unresolved'||row.obtainable!==true){put(review,x,t,t.notes);continue;}
   if(!encounter.length)continue;
   pending.add(x.id);
   if(deferredKeys.has(JSON.stringify([x.id,t.key]))){put(deferred,x,t,encounter);continue;}
   const checked=encounter.map(n=>({...n,window:encounterWindow(n.condition,window)}));
   const excluded=checked.filter(n=>window.mode==='reviewed-only'?n.window.status!=='no-listed-conflict':window.mode==='exclude-mismatch'?n.window.status==='mismatch':false);
   if(excluded.length)put(conditionReview,x,t,excluded);
   const included=checked.filter(n=>!excluded.includes(n));if(!included.length)continue;
   const group=groups.get(t.key)||{key:t.key,target:t.target,region:t.region,area:t.area,species:new Map()};
   group.species.set(x.id,{id:x.id,name:x.name,notes:included});groups.set(t.key,group);
  }
 }
 const remaining=new Set(pending),selected=new Set(),locationsBySpecies=new Map();
 for(const g of groups.values())for(const id of g.species.keys())locationsBySpecies.set(id,(locationsBySpecies.get(id)||0)+1);
 while(remaining.size){
  const ranked=[...groups.values()].filter(g=>!selected.has(g.key)).map(g=>({g,newSpecies:[...g.species.values()].filter(x=>remaining.has(x.id))})).filter(x=>x.newSpecies.length).sort((a,b)=>b.newSpecies.length-a.newSpecies.length||Number(b.g.key===origin)-Number(a.g.key===origin)||a.g.area.localeCompare(b.g.area)||a.g.key.localeCompare(b.g.key));
  if(!ranked.length)break;
  const {g,newSpecies}=ranked[0];selected.add(g.key);for(const x of newSpecies)remaining.delete(x.id);
  result.stops.push({key:g.key,target:g.target,region:g.region,area:g.area,assigned:newSpecies.map(x=>({...x,otherAreas:(locationsBySpecies.get(x.id)||1)-1})).sort((a,b)=>a.name.localeCompare(b.name)),listed:g.species.size});
 }
 const sort=m=>[...m.values()].sort((a,b)=>a.name.localeCompare(b.name));
 result.review=sort(review);result.deferred=sort(deferred);result.unmatched=sort(unmatched);result.alternatives=sort(alternatives);result.conditionReview=sort(conditionReview);
 result.counts={pending:pending.size,assigned:pending.size-remaining.size,stops:result.stops.length,review:review.size,deferred:deferred.size,unmatched:unmatched.size,alternatives:alternatives.size,conditionReview:conditionReview.size};
 return result;
}
// Planning suggestions from exact method labels, never a claim that a specific item enables a spawn.
function huntSetup(record){
 const method=String(record?.method??'').trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' '),requirements=new Set(),review=new Set();
 if(!method)review.add('Encounter method not specified');
 const rods={'old rod':'Old Rod','good rod':'Good Rod','super rod':'Super Rod'};
 if(Object.hasOwn(rods,method))requirements.add(rods[method]);
 else if(/\b(fish|fishing|rod)\b/.test(method))review.add('Confirm required fishing rod');
 if(['surf','surfing','surf lure','surfing lure'].includes(method))requirements.add('Surf');
 if(['rock smash','rock smashing'].includes(method))requirements.add('Rock Smash');
 if(method==='headbutt')requirements.add('Headbutt');
 if(record?.hint||/\blure\b/.test(method))review.add('Confirm exact lure and stock');
 if(/swarm|phenomen|alpha|event|honey/.test(method))review.add('Verify temporary encounter and special setup in game');
 if(record?.hordes?.length)review.add('Optional Sweet Scent / horde setup; verify method, PP and target safety');
 for(const c of record?.conditions||[]){
  const k=String(c.key).toLowerCase(),v=typeof c.value==='string'?c.value:JSON.stringify(c.value);
  if(/lure/.test(k))review.add('Confirm exact lure and stock');
  else review.add('Verify '+k+': '+v);
 }
 return {requirements:[...requirements],review:[...review]};
}
function itineraryHuntPreparation(stops,region,{fieldStatus=[],hmEntries=[],routes=[],stock=[],items=[]}={}){
 const equipment=new Map(),checks=new Map(),species=new Set(),byStop=[];
 const exact=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.trim().toLowerCase()===b.trim().toLowerCase();
 for(const t of stops||[]){
  if(t.region!==region)continue;
  const group={key:t.key,area:t.area,species:[]};
  for(const s of t.assigned||[]){
   if(species.has(s.id))continue;species.add(s.id);
   const options=(s.notes||[]).map(n=>({detail:n.detail,...huntSetup(n.condition)}));
   if(!options.length)options.push(huntSetup(null));
   const all=new Set(options.flatMap(x=>x.requirements)),common=[...all].filter(x=>options.every(o=>o.requirements.includes(x)));
   for(const name of all){const x=equipment.get(name)||{name,required:new Set(),alternative:new Set()};(common.includes(name)?x.required:x.alternative).add(s.id);equipment.set(name,x);}
   for(const review of new Set(options.flatMap(x=>x.review))){const x=checks.get(review)||new Set();x.add(s.id);checks.set(review,x);}
   group.species.push({id:s.id,name:s.name,options,common});
  }
  if(group.species.length)byStop.push(group);
 }
 const rows=[...equipment.values()].map(x=>{
  const f=fieldStatus.filter(s=>s.region===region&&exact(s.ability,x.name)),h=hmEntries.filter(s=>s.region===region&&exact(s.ability,x.name)),i=items.filter(s=>exact(s.name,x.name)),st=i.length===1?stock.filter(s=>s.id===i[0].id):[];
  const pickups=routes.filter(r=>r.region===region).flatMap(r=>(r.items||[]).filter(y=>y.identityUnknown!==true&&exact(y.name,x.name)).map(y=>({area:r.name,location:y.location,source:r.source?.revision||r.source?.url})));
  const field=['Surf','Rock Smash','Headbutt'].includes(x.name);
  return {name:x.name,required:x.required.size,alternative:x.alternative.size,status:field?(f.length===1?f[0].available===true?'field-recorded':'field-not-confirmed':'field-unknown'):st.length===1&&Number.isInteger(st[0].qty)?st[0].qty>0?'stock-recorded':'stock-zero':'stock-unknown',missing:f.length===1?f[0].missing||[]:[],hm:h.length===1?h[0]:null,pickups};
 });
 return {targets:species.size,equipment:rows.sort((a,b)=>a.name.localeCompare(b.name)),checks:[...checks].map(([label,ids])=>({label,count:ids.size})),stops:byStop};
}
// Deliberate supply budget, no probability or catch success assumption.
function itineraryBallBudget(prep,items,ballId,throws){
 if(!Number.isSafeInteger(prep?.targets)||prep.targets<1||prep.targets>649||!Number.isInteger(ballId)||!Number.isInteger(throws)||throws<1||throws>100)return null;
 const matches=items.filter(x=>x.id===ballId),p=matches[0];
 if(matches.length!==1||!/(?:^|\s)ball$/i.test(p.name)||/master ball/i.test(p.name))return null;
 return {id:p.id,name:p.name,qty:prep.targets*throws,targets:prep.targets,throws};
}
// Read-only capability review, not an optimal team or a claim that a move will succeed.
function catchingTeamReadiness(stops,index,owned,moves,{cap=null,consumedIds=[],reservedIds=[],protectedIds=[]}={}){
 const roleDefs=[{id:'hp',label:'HP reduction',moves:['False Swipe']},{id:'sleep',label:'Sleep',moves:['Spore','Sleep Powder','Hypnosis','Sing','Yawn','Lovely Kiss','Grass Whistle']},{id:'soak',label:'Type-change support',moves:['Soak']},{id:'scent',label:'Horde setup (optional)',moves:['Sweet Scent']},{id:'substitute',label:'Substitute support (situational)',moves:['Substitute']}];
 const roles=roleDefs.map(x=>({...x,party:[],storage:[],review:[]}));
 const result={snapshot:Array.isArray(owned),cap:Number.isInteger(cap)&&cap>=1&&cap<=100?cap:null,roles,targets:[],excluded:{invalid:0,duplicate:0,consumed:0,account:0,form:0,reference:0},reviewCount:0};
 const namesById=new Map(),dupNames=new Set(),speciesById=new Map(),dupSpecies=new Set(),moveById=new Map(),dupMoves=new Set();
 for(const x of index.values()){const p=x.imported;if(!p||!Number.isInteger(p.id)||p.id<=0)continue;if(speciesById.has(p.id))dupSpecies.add(p.id);speciesById.set(p.id,p);const k=norm(p.name);if(namesById.has(k))dupNames.add(k);namesById.set(k,p.id);}
 for(const m of Array.isArray(moves)?moves:[]){if(!Number.isInteger(m?.id)||typeof m.name!=='string'||!m.name.trim())continue;if(moveById.has(m.id))dupMoves.add(m.id);moveById.set(m.id,m);}
 const records=Array.isArray(owned)&&owned.length<=100000?owned:[],seen=new Set(),duplicates=new Set();
 for(const p of records){if(typeof p?.object_id!=='string'||!p.object_id)continue;if(seen.has(p.object_id))duplicates.add(p.object_id);seen.add(p.object_id);}
 const consumed=new Set(consumedIds),reserved=new Set(reservedIds),protectedSet=new Set(protectedIds);
 for(const p of records){
  if(!p||typeof p.object_id!=='string'||!p.object_id||!Number.isInteger(p.level)||p.level<1||p.level>100){result.excluded.invalid++;continue;}
  if(duplicates.has(p.object_id)){result.excluded.duplicate++;continue;}
  if(consumed.has(p.object_id)){result.excluded.consumed++;continue;}
  if(!['party','pc'].includes(p.location)){result.excluded.account++;continue;}
  if(p.form_id!==0){result.excluded.form++;continue;}
  const ref=speciesById.get(p.species_id);if(!ref||dupSpecies.has(p.species_id)||dupNames.has(norm(ref.name))||norm(ref.name)!==norm(p.species_name)){result.excluded.reference++;continue;}
  const known=new Set(),unknown=[];
  for(const m of Array.isArray(p.moves)?p.moves:[]){const v=moveById.get(m?.move_id);if(!v||dupMoves.has(m.move_id)||m.move_name&&norm(m.move_name)!==norm(v.name)){unknown.push(m?.move_name||'Unresolved move');continue;}known.add(norm(v.name));}
  const flags=[...(reserved.has(p.object_id)?['Reserved for breeding']:[]),...(protectedSet.has(p.object_id)||p.shiny===true||p.secret_shiny===true||p.alpha===true||p.hidden_ability===true||p.capture_data?.fateful_encounter===true||p.ribbons?.length||p.particles?.length?['Protected / valuable']:[]),...(result.cap!==null&&p.level>result.cap?['Above recorded level cap']:[]),...(!Array.isArray(p.moves)||unknown.length?['Move data incomplete']:[])];
  const row={name:ref.name,level:p.level,location:p.location,ability:typeof p.ability_name==='string'?p.ability_name:null,flags};
  for(const role of roles){const match=role.moves.filter(m=>known.has(norm(m)));if(match.length)role[flags.length?'review':p.location==='party'?'party':'storage'].push({...row,moves:match});}
 }
 for(const role of roles){for(const k of ['party','storage','review']){role[k].sort((a,b)=>a.name.localeCompare(b.name)||b.level-a.level);role[k+'Count']=role[k].length;role[k]=role[k].slice(0,20);}role.status=role.partyCount?'party-listed':role.storageCount?'storage-listed':role.reviewCount?'review-only':result.snapshot?'not-found':'no-snapshot';}
 const targets=new Set();
 for(const t of stops||[])for(const x of t.assigned||[]){
  if(targets.has(x.id))continue;targets.add(x.id);
  const p=index.get(x.id)?.imported,types=Array.isArray(p?.types)?p.types.filter(v=>typeof v==='string'):[],abilities=Array.isArray(p?.abilities)?p.abilities.map(a=>a?.name).filter(v=>typeof v==='string'):[],warnings=[];
  if(!types.length)warnings.push('Target type unresolved');
  if(types.some(v=>norm(v)==='ghost'))warnings.push('Ghost type listed: review False Swipe immunity and suitable type-change or ability support');
  if(types.some(v=>norm(v)==='grass'))warnings.push('Grass type listed: review powder-move restrictions and alternative status moves');
  const possible=abilities.filter(a=>['insomnia','vitalspirit','sapsipper','soundproof','overcoat','wonderguard','magicbounce','limber'].includes(norm(a)));
  if(possible.length)warnings.push('Possible ability restrictions: '+possible.join(', ')+'; actual encounter ability unknown');
  if(!abilities.length)warnings.push('Target ability reference unresolved');
  if(norm(x.name)==='ditto')warnings.push('Review Transform and Substitute setup before battle');
  if(warnings.length)result.targets.push({id:x.id,name:x.name,types,abilities:possible,warnings});
 }
 result.reviewCount=result.targets.length;
 return result;
}
function createEncounterDestinationLookup(routes,loadDirectory,lookupAlias){
 const key=(region,name)=>JSON.stringify([norm(region),norm(name)]);
 const byKey=(items,predicate)=>items.reduce((m,r)=>{
  if(!r?.id||!norm(r.region)||!norm(r.name)||!predicate(r))return m;
  const k=key(r.region,r.name);m.set(k,m.has(k)?null:r);return m;
 },new Map());
 const maps=byKey(routes,()=>true);let refs=null;
 return (region,name)=>{
  const k=key(region,name);
  // A canonical ambiguity is not permission to route to a different reference.
  if(maps.has(k)){const area=maps.get(k);return area?{kind:'map',area}:null;}
  const alias=lookupAlias?.(region,name);
  if(alias){
   const area=maps.get(key(region,alias.name));
   // A known alias is usable only when its exact canonical ID and name agree in this region.
   return area?.id===alias.id?{kind:'map',area,overview:true}:null;
  }
  if(!refs){
   const directory=loadDirectory?.();
   if(!Array.isArray(directory))return null; // The Area Browser may not have loaded yet.
   refs=byKey(directory,r=>r.referenceOnly===true);
  }
  const area=refs.get(k);return area?{kind:'reference',area}:null;
 };
}
function coverage(index){const rows=[...index.values()];return {national:rows.length,imported:rows.filter(x=>x.imported).length,namedEncounters:rows.filter(x=>x.locations.some(l=>l.location_name_full||l.location_name)||x.hints.length).length,withoutLocalLocations:rows.filter(x=>!x.locations.some(l=>l.location_name_full||l.location_name)&&!x.hints.length).length}}
return {createEncounterDestinationLookup,nationalReferenceDirectory,build,search,uniqueEvolutionLookup,evolutionNames,resultEvolutionLookup,evolutionFamily,evolutionRequirements,displayEncounterRows,encounterCardSnapshot,publicEncounterSources,createDetailReferenceLookup,createReferenceMapLookup,createSearchReferenceOptions,coverage,sourceURL,wiki,norm,evolutionAcquisition,createEvolutionAcquisitionLookup,completionDirectory,createCompletionLookup,completionFilter,acquisitionComparison,acquisitionTravelTargets,acquisitionTravelReview,updateAcquisitionRevisit,regionalCompletionItinerary,encounterConditionRecord,isLureEncounter,encounterCardGroupMatches,encounterFormLabel,isSafariEncounter,rankEncounterAreas,resultEncounterAreas,encounterWindow,huntSetup,itineraryHuntPreparation,itineraryBallBudget,catchingTeamReadiness};
});