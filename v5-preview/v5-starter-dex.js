/* National-name fallback and sourced encounter hints. No private game export redistribution. */
(function(root,factory){const node=typeof module==='object'&&module.exports;const api=factory(node?require('./v5-unova-horde-reference.js'):root.V5UnovaHordeReference);if(node)module.exports=api;else root.V5StarterDex=api})(globalThis,function(unovaHordes){
'use strict';
const norm=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/♀/g,'female').replace(/♂/g,'male').replace(/[^a-z0-9]/g,'');
const wiki='https://pokemmo.shoutwiki.com/wiki/Pok%C3%A9dex';
const gen=id=>id<=151?1:id<=251?2:id<=386?3:id<=493?4:5;
function sourceURL(name){return 'https://pokemmo.shoutwiki.com/w/index.php?title=Special%3ASearch&search='+encodeURIComponent(name.replace(/’/g,"'"));}
function build(names,imports,routes){
 if(!Array.isArray(names)||names.length!==649||names.some(n=>typeof n!=='string'||!n.trim())||new Set(names.map(norm)).size!==649)throw Error('National reference must contain 649 unique identities');
 const byId=new Map(),byName=new Map(),hints=new Map(),index=new Map();
 for(const p of Array.isArray(imports)?imports:[]){const k=norm(p?.name),a=byName.get(k)||[];a.push(p);byName.set(k,a);const b=byId.get(p?.id)||[];b.push(p);byId.set(p?.id,b)}
 // Only explicitly named sector records are usable; aggregate row counts are not species evidence.
 for(const r of Array.isArray(routes)?routes:[])for(const sector of r.encounterSectors||[])for(const x of sector.lure||[]){
  if(typeof x.species!=='string'||!x.species.trim())continue;
  const k=norm(x.species),a=hints.get(k)||[];
  a.push({routeId:r.id,region:r.region,area:r.name,sector:sector.name,method:x.method??null,level:x.level??null,condition:'Lure encounter; exact lure type not established',source:r.source?.revision||r.source?.url||null});hints.set(k,a);
 }
 for(const [i,name] of names.entries()){
  const id=i+1,k=norm(name),matches=byName.get(k)||[],p=matches.length===1&&byId.get(matches[0].id)?.length===1?matches[0]:null;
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
// Reviewed public PokeMMO samples. Do not feed these partial readings into routing,
// challenge coverage, or official import state. Rates are per listed encounter pool.
const sampleRoute1=['https://www.pikammo.fr/Pokemmo/en/locations/kanto-route-1','https://mmobreeder.com/locations/kanto-route-1'];
const sampleBerryForest=['https://pikammo.fr/Pokemmo/en/locations/berry-forest','https://mmobreeder.com/locations/kanto-berry-forest'];
const summerHordes='https://forums.pokemmo.com/index.php?%2Ftopic%2F200701-the-ultimate-2026-all-hordes-kanto-summer-edition%2F=&comment=2244350&do=findComment';
const sample=(area,season,min,max,rarity,horde,sources,region='Kanto',method=horde===3?'Sweet Scent horde':horde===5?'Grass horde':'Grass',subarea=null)=>Object.freeze({region_name:region,location_name:area,...(subarea?{location_name_full:area+' · '+subarea,condition_subarea:subarea}:{}),season,min_level:min,max_level:max,
 type:method,is_horde_3x:horde===3,is_horde_5x:horde===5,rarity_morning:rarity[0],rarity_day:rarity[1],rarity_night:rarity[2],referenceSources:Object.freeze(sources)});
const hoenn101=['https://www.pikammo.fr/Pokemmo/en/locations/hoenn-route-101','https://mmobreeder.com/locations/hoenn-route-101'];
const hoenn102=['https://pikammo.fr/Pokemmo/en/locations/hoenn-route-102','https://mmobreeder.com/locations/hoenn-route-102'];
const johto29=['https://pikammo.fr/Pokemmo/en/locations/johto-route-29','https://mmobreeder.com/locations/johto-route-29'];
const sinnoh201=['https://www.pikammo.fr/Pokemmo/en/locations/sinnoh-route-201','https://mmobreeder.com/locations/sinnoh-route-201'];
const unova2=['https://www.pikammo.fr/Pokemmo/en/locations/unova-route-2','https://mmobreeder.com/locations/unova-route-2'];
const unova3=['https://www.pikammo.fr/Pokemmo/en/locations/unova-route-3','https://mmobreeder.com/locations/unova-route-3'];
const pinwheel=['https://pikammo.fr/Pokemmo/en/locations/pinwheel-forest','https://mmobreeder.com/locations/unova-pinwheel-forest'];
const desert=['https://pikammo.fr/Pokemmo/en/locations/desert-resort','https://mmobreeder.com/locations/unova-desert-resort'];
const chargestone=['https://pikammo.fr/Pokemmo/en/locations/chargestone-cave','https://mmobreeder.com/locations/unova-chargestone-cave'];
const mistralton=['https://www.pikammo.fr/Pokemmo/en/locations/mistralton-cave','https://mmobreeder.com/locations/unova-mistralton-cave'];
const unova6=['https://www.pikammo.fr/Pokemmo/en/locations/unova-route-6','https://mmobreeder.com/locations/unova-route-6'];
const unova9=['https://pikammo.fr/Pokemmo/en/locations/unova-route-9','https://mmobreeder.com/locations/unova-route-9'];
const victory=['https://pikammo.fr/Pokemmo/en/locations/victory-road','https://mmobreeder.com/locations/unova-victory-road'];
const chasm=['https://pikammo.fr/Pokemmo/en/locations/giant-chasm','https://mmobreeder.com/locations/unova-giant-chasm'];
const dragonspiral=['https://pikammo.fr/Pokemmo/en/locations/dragonspiral-tower','https://mmobreeder.com/locations/unova-dragonspiral-tower'];
const viridian=['https://pikammo.fr/Pokemmo/en/locations/viridian-forest','https://mmobreeder.com/locations/kanto-viridian-forest'];
const mtmoon=['https://pikammo.fr/Pokemmo/en/locations/mt-moon','https://mmobreeder.com/locations/kanto-mt-moon'];
const rockTunnel=['https://pikammo.fr/Pokemmo/en/locations/rock-tunnel','https://mmobreeder.com/locations/kanto-rock-tunnel'];
const powerPlant=['https://www.pikammo.fr/Pokemmo/en/locations/power-plant','https://mmobreeder.com/locations/kanto-kanto-power-plant'];
const pokemonTower=['https://www.pikammo.fr/Pokemmo/en/locations/pok-emon-tower','https://mmobreeder.com/locations/kanto-pokemon-tower'];
const mansion=['https://www.pikammo.fr/Pokemmo/en/locations/pok-emon-mansion','https://mmobreeder.com/locations/kanto-pokemon-mansion'];
const seafoam=['https://www.pikammo.fr/Pokemmo/en/locations/seafoam-islands','https://mmobreeder.com/locations/kanto-seafoam-islands'];
const sproutRefs=['https://www.pikammo.fr/Pokemmo/en/locations/sprout-tower','https://mmobreeder.com/locations/johto-sprout-tower'];
const wobbRefs=['https://www.pikammo.fr/Pokemmo/en/pokedex/wobbuffet','https://mmobreeder.com/locations/johto-dark-cave'];
const teddiRefs=['https://www.pikammo.fr/Pokemmo/en/pokedex/teddiursa','https://mmobreeder.com/locations/johto-dark-cave'];
const wooperRefs=['https://www.pikammo.fr/Pokemmo/en/pokedex/wooper','https://mmobreeder.com/locations/johto-union-cave'];
const quagRefs=['https://www.pikammo.fr/Pokemmo/en/pokedex/quagsire','https://mmobreeder.com/locations/johto-union-cave'];
const aipomIlex=['https://www.pikammo.fr/Pokemmo/en/pokedex/aipom','https://mmobreeder.com/locations/johto-ilex-forest'];
const butterfreeIlex=['https://www.pikammo.fr/Pokemmo/en/pokedex/butterfree','https://mmobreeder.com/locations/johto-ilex-forest'];
const burnedTower=['https://www.pikammo.fr/Pokemmo/en/locations/burned-tower','https://mmobreeder.com/locations/johto-burned-tower'];
const natuPark=['https://www.pikammo.fr/Pokemmo/en/pokedex/natu','https://mmobreeder.com/locations/johto-national-park'];
const mortarRefs=['https://pikammo.fr/Pokemmo/en/locations/mt-mortar','https://mmobreeder.com/locations/johto-mt-mortar'];
const swinubIce=['https://www.pikammo.fr/Pokemmo/en/pokedex/swinub','https://mmobreeder.com/locations/johto-ice-path'];
const jynxIce=['https://www.pikammo.fr/Pokemmo/en/pokedex/jynx','https://mmobreeder.com/locations/johto-ice-path'];
const karpRage=['https://www.pikammo.fr/Pokemmo/en/pokedex/magikarp','https://mmobreeder.com/locations/johto-lake-of-rage'];
const gyaraRage=['https://www.pikammo.fr/Pokemmo/en/pokedex/gyarados','https://mmobreeder.com/locations/johto-lake-of-rage'];
const murkrowRage=['https://www.pikammo.fr/Pokemmo/en/pokedex/murkrow','https://mmobreeder.com/locations/johto-lake-of-rage'];
const den147=['https://pikammo.fr/Pokemmo/en/pokedex/dratini','https://mmobreeder.com/locations/johto-dragon-s-den'];
const den116=['https://pikammo.fr/Pokemmo/en/pokedex/horsea','https://mmobreeder.com/locations/johto-dragon-s-den'];
const den148=['https://pikammo.fr/Pokemmo/en/pokedex/dragonair','https://mmobreeder.com/locations/johto-dragon-s-den'];
const den117=['https://pikammo.fr/Pokemmo/en/pokedex/seadra','https://mmobreeder.com/locations/johto-dragon-s-den'];
const silverRefs=['https://www.pikammo.fr/Pokemmo/en/locations/mt-silver-cave','https://mmobreeder.com/locations/johto-mt-silver-cave','https://forums.pokemmo.com/index.php?%2Ftopic%2F159797-pokemmo-heartgoldsoulsilver-12082023%2F=&comment=2025042&do=findComment'];
const silverSample=(season,min,max,rarity,horde,subarea)=>Object.freeze({...sample('Mt. Silver Cave',season,min,max,rarity,horde,silverRefs,'Johto',horde?'Cave horde':'Cave',subarea),condition_access:'Endgame only: defeat every regional Elite Four and complete the required National OT Dex'});
const woods=['https://www.pikammo.fr/Pokemmo/en/locations/petalburg-woods','https://mmobreeder.com/locations/hoenn-petalburg-woods'];
const granite=['https://www.pikammo.fr/Pokemmo/en/locations/granite-cave','https://mmobreeder.com/locations/hoenn-granite-cave'];
const bagonFalls=['https://pikammo.fr/Pokemmo/en/pokedex/bagon','https://mmobreeder.com/locations/hoenn-meteor-falls'];
const numelFiery=['https://pikammo.fr/Pokemmo/en/pokedex/numel','https://mmobreeder.com/locations/hoenn-fiery-path'];
const numelJagged=['https://pikammo.fr/Pokemmo/en/pokedex/numel','https://mmobreeder.com/locations/hoenn-jagged-pass'];
const torkoalFiery=['https://pikammo.fr/Pokemmo/en/pokedex/torkoal','https://mmobreeder.com/locations/hoenn-fiery-path'];
const spoinkJagged=['https://pikammo.fr/Pokemmo/en/pokedex/spoink','https://mmobreeder.com/locations/hoenn-jagged-pass'];
const slugmaFiery=['https://pikammo.fr/Pokemmo/en/pokedex/slugma','https://mmobreeder.com/locations/hoenn-fiery-path'];
const pyreRefs=['https://www.pikammo.fr/Pokemmo/en/locations/mt-pyre','https://mmobreeder.com/locations/hoenn-mt-pyre'];
const mauvilleRefs=['https://www.pikammo.fr/Pokemmo/en/locations/new-mauville','https://mmobreeder.com/locations/hoenn-new-mauville'];
const shoalRefs=['https://pikammo.fr/Pokemmo/en/locations/shoal-cave','https://mmobreeder.com/locations/hoenn-shoal-cave'];
const skyRefs=['https://www.pikammo.fr/Pokemmo/en/locations/sky-pillar','https://mmobreeder.com/locations/hoenn-sky-pillar'];
const hoennVictory=['https://www.pikammo.fr/Pokemmo/en/locations/victory-road-hoenn','https://mmobreeder.com/locations/hoenn-victory-road'];
const sinnohMine=['https://pikammo.fr/Pokemmo/en/locations/mine-charbourg','https://mmobreeder.com/locations/sinnoh-oreburgh-mine'];
const sinnohRavaged=['https://pikammo.fr/Pokemmo/en/locations/chemin-rocheux','https://mmobreeder.com/locations/sinnoh-ravaged-path'];
const eternaRefs=['https://www.pikammo.fr/Pokemmo/en/locations/for-et-vestigion','https://mmobreeder.com/locations/sinnoh-eterna-forest'];
const chateauRefs=['https://www.pikammo.fr/Pokemmo/en/locations/vieux-ch-ateau','https://mmobreeder.com/locations/sinnoh-old-chateau'];
const waywardRefs=['https://www.pikammo.fr/Pokemmo/en/locations/wayward-cave','https://mmobreeder.com/locations/sinnoh-wayward-cave'];
const coronetRefs=['https://www.pikammo.fr/Pokemmo/en/locations/mont-couronn-e','https://mmobreeder.com/locations/sinnoh-mt-coronet'];
const samples=Object.freeze({
 307:Object.freeze([sample('Mt. Coronet','All year',15,17,["20%","20%","10%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','Summer',12,13,["5%","5%","5%"],3,coronetRefs,'Sinnoh','Cave horde','1F East'),sample('Mt. Coronet','Winter',12,13,["2.5%","2.5%","2.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F East'),sample('Mt. Coronet','All year',34,36,["20%","20%","10%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','Autumn / Winter',32,33,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','1F North'),sample('Mt. Coronet','All year',17,20,["20%","20%","10%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Spring',15,16,["2.5%","2.5%","2.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F West'),sample('Mt. Coronet','Autumn',15,16,["1.5%","1.5%","1.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F West'),sample('Mt. Coronet','All year',34,36,["20%","20%","10%"],0,coronetRefs,'Sinnoh','Cave','B1F'),sample('Mt. Coronet','Spring',32,33,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','B1F')]),
 476:Object.freeze([sample('Mt. Coronet','All year',44,45,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Rock Smash','4F South')]),
 437:Object.freeze([sample('Mt. Coronet','Spring / Summer / Autumn',38,40,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','Winter',38,40,["25%","25%","25%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','Autumn',35,36,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','2F'),sample('Mt. Coronet','Spring / Summer / Autumn',38,40,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','Winter',38,40,["25%","25%","25%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','Spring / Summer',35,36,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','3F'),sample('Mt. Coronet','Winter',35,36,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Cave horde','3F'),sample('Mt. Coronet','Spring / Summer / Autumn',40,42,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','Winter',40,42,["25%","25%","25%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','Spring / Summer / Autumn',39,41,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Winter',39,41,["25%","25%","25%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Spring / Summer / Autumn',40,42,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','Winter',40,42,["25%","25%","25%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','Spring',37,38,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Cave horde','5F'),sample('Mt. Coronet','Winter',37,38,["5%","5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','5F'),sample('Mt. Coronet','Spring / Summer / Autumn',40,42,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Winter',40,42,["25%","25%","25%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Spring',37,38,["2%","2%","2%"],5,coronetRefs,'Sinnoh','Cave horde','6F'),sample('Mt. Coronet','Summer',37,38,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Cave horde','6F')]),
 358:Object.freeze([sample('Mt. Coronet','All year',38,40,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','All year',38,40,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','All year',40,42,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','All year',39,41,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Spring',36,37,["1%","1%","1%"],5,coronetRefs,'Sinnoh','Cave horde','4F South'),sample('Mt. Coronet','All year',40,42,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','All year',40,42,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Spring',37,38,["1%","1%","1%"],5,coronetRefs,'Sinnoh','Cave horde','6F'),sample('Mt. Coronet','All year',14,15,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','All year',35,36,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','All year',17,19,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','All year',35,36,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','B1F')]),
 443:Object.freeze([sample('Wayward Cave','Spring / Autumn',17,20,["20%","20%","20%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Summer',17,20,["30%","30%","30%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Winter',17,20,["10%","10%","10%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Spring / Summer',15,16,["1.5%","1.5%","1.5%"],3,waywardRefs,'Sinnoh','Cave horde','B1F')]),
 436:Object.freeze([sample('Wayward Cave','Spring / Summer / Autumn',18,20,["30%","30%","30%"],0,waywardRefs,'Sinnoh','Cave','1F'),sample('Wayward Cave','Winter',18,20,["35%","35%","35%"],0,waywardRefs,'Sinnoh','Cave','1F'),sample('Wayward Cave','Autumn / Winter',15,16,["2.5%","2.5%","2.5%"],3,waywardRefs,'Sinnoh','Cave horde','1F'),sample('Wayward Cave','Spring / Summer / Autumn',18,20,["20%","20%","20%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Winter',18,20,["30%","30%","30%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Spring',15,16,["3.5%","3.5%","3.5%"],3,waywardRefs,'Sinnoh','Cave horde','B1F'),sample('Mt. Coronet','All year',37,39,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','All year',37,39,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','Spring / Summer / Winter',14,17,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','Autumn',14,17,["20%","20%","15%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','Spring / Winter',12,13,["2.5%","2.5%","2.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F East'),sample('Mt. Coronet','All year',34,36,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','Spring / Summer',32,33,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','1F North'),sample('Mt. Coronet','All year',17,20,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Summer',15,16,["1.5%","1.5%","1.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F West'),sample('Mt. Coronet','All year',34,36,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','B1F'),sample('Mt. Coronet','Winter',32,33,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Cave horde','B1F'),sample('Mt. Coronet','Autumn',32,33,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','B1F')]),
 427:Object.freeze([sample('Eterna Forest','Spring / Summer',14,15,["15%","15%","10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',14,15,["25%","25%","10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Winter',14,15,["35%","35%","25%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Spring / Winter',11,12,["2.5%","2.5%","2.5%"],3,eternaRefs,'Sinnoh','Tall Grass horde')]),
 269:Object.freeze([sample('Eterna Forest','Spring / Autumn',14,15,[null,null,"5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer',14,15,[null,null,"10%"],0,eternaRefs,'Sinnoh','Tall Grass')]),
 267:Object.freeze([sample('Eterna Forest','Spring / Autumn',14,15,["5%","5%",null],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer',14,15,["10%","10%",null],0,eternaRefs,'Sinnoh','Tall Grass')]),
 340:Object.freeze([sample('Victory Road','All year',30,40,["20%","20%","20%"],0,hoennVictory,'Hoenn','Super Rod','B2F'),sample('Ravaged Path','All year',30,40,["45%","45%","45%"],0,sinnohRavaged,'Sinnoh','Super Rod'),sample('Mt. Coronet','Spring / Summer / Autumn',30,40,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Super Rod','4F South'),sample('Mt. Coronet','Winter',30,40,["30%","30%","30%"],0,coronetRefs,'Sinnoh','Super Rod','4F South'),sample('Mt. Coronet','All year',30,40,["45%","45%","45%"],0,coronetRefs,'Sinnoh','Super Rod','1F West'),sample('Mt. Coronet','All year',30,40,["45%","45%","45%"],0,coronetRefs,'Sinnoh','Super Rod','B1F')]),
 339:Object.freeze([sample('Victory Road','All year',20,30,["20%","20%","20%"],0,hoennVictory,'Hoenn','Good Rod','B2F'),sample('Victory Road','All year',30,40,["80%","80%","80%"],0,hoennVictory,'Hoenn','Super Rod','B2F'),sample('Ravaged Path','All year',20,30,["45%","45%","45%"],0,sinnohRavaged,'Sinnoh','Good Rod'),sample('Mt. Coronet','All year',20,30,["45%","45%","45%"],0,coronetRefs,'Sinnoh','Good Rod','4F South'),sample('Mt. Coronet','All year',20,30,["45%","45%","45%"],0,coronetRefs,'Sinnoh','Good Rod','1F West'),sample('Mt. Coronet','All year',20,30,["45%","45%","45%"],0,coronetRefs,'Sinnoh','Good Rod','B1F')]),
 76:Object.freeze([sample('Victory Road','All year',48,49,["10%","10%","10%"],0,hoennVictory,'Hoenn','Rock Smash','B1F')]),
 // Hoenn Victory Road: matched RDC/1F, Ss1/B1F and Ss2/B2F seasonal rows; ordinary cave horde rates.
 294:Object.freeze([sample('Victory Road','Spring / Summer / Autumn',42,43,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','1F'),sample('Victory Road','Winter',42,43,["25%","25%","25%"],0,hoennVictory,'Hoenn','Cave','1F'),sample('Victory Road','Spring',40,41,["5%","5%","5%"],5,hoennVictory,'Hoenn','Cave horde','1F'),sample('Victory Road','Summer / Winter',40,41,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','1F'),sample('Victory Road','All year',43,44,["5%","5%","5%"],0,hoennVictory,'Hoenn','Cave','B1F')]),
 297:Object.freeze([sample('Victory Road','All year',42,44,["30%","30%","30%"],0,hoennVictory,'Hoenn','Cave','1F'),sample('Victory Road','Summer / Winter',40,41,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','1F'),sample('Victory Road','Autumn',40,41,["5%","5%","5%"],5,hoennVictory,'Hoenn','Cave horde','1F'),sample('Victory Road','All year',43,45,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Spring',41,42,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B1F')]),
 305:Object.freeze([sample('Victory Road','Spring / Summer / Autumn',42,43,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','1F'),sample('Victory Road','Winter',42,43,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','1F'),sample('Victory Road','All year',43,44,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Autumn / Winter',41,42,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B1F'),sample('Victory Road','All year',44,45,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Spring / Summer',42,43,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B2F')]),
 308:Object.freeze([sample('Victory Road','Spring / Summer / Winter',43,45,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Autumn',43,45,["10%","10%","10%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Spring',41,42,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B1F'),sample('Victory Road','Summer',41,42,["5%","5%","5%"],5,hoennVictory,'Hoenn','Cave horde','B1F'),sample('Victory Road','Spring / Summer / Winter',44,46,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Autumn',44,46,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Autumn / Winter',42,43,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B2F'),sample('Mt. Coronet','All year',38,40,["15%","15%","5%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','All year',38,40,["20%","20%","10%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','Summer',37,37,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','3F'),sample('Mt. Coronet','All year',40,42,["20%","20%","10%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','Summer',37,38,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','4F North'),sample('Mt. Coronet','All year',39,41,["20%","20%","10%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Autumn',37,37,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Cave horde','4F South'),sample('Mt. Coronet','All year',40,42,["20%","20%","10%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','Summer',37,38,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Cave horde','5F'),sample('Mt. Coronet','All year',40,42,["20%","20%","10%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Spring',37,38,["2%","2%","2%"],5,coronetRefs,'Sinnoh','Cave horde','6F'),sample('Mt. Coronet','Autumn',37,38,["5%","5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','6F')]),
 // Sky Pillar 2F: independently re-read both published tables on Dec 8; additional matched pools, not complete worldwide coverage.
 168:Object.freeze([sample('Sky Pillar','Spring / Autumn',38,40,[null,null,"10%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Summer',38,40,[null,null,"20%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Winter',38,40,[null,null,"5%"],0,skyRefs,'Hoenn','Cave','2F')]),
 344:Object.freeze([sample('Sky Pillar','Spring',38,40,["20%","20%","15%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Summer',38,40,["20%","20%","10%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Autumn',38,40,["15%","15%","10%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Winter',38,40,["25%","25%","20%"],0,skyRefs,'Hoenn','Cave','2F')]),
 // Retrieved and compared Dec 8: Shoal Cave Ss2/B2F; Sky Pillar 1er/2F (matched horde pools). Tide access not established by encounter tables.
 361:Object.freeze([sample('Shoal Cave','Spring / Autumn',35,36,["5%","5%","20%"],0,shoalRefs,'Hoenn','Cave','B2F'),sample('Shoal Cave','Summer',35,36,[null,null,"10%"],0,shoalRefs,'Hoenn','Cave','B2F'),sample('Shoal Cave','Winter',35,36,["10%","10%","25%"],0,shoalRefs,'Hoenn','Cave','B2F'),sample('Shoal Cave','Winter',33,34,["5%","5%","5%"],5,shoalRefs,'Hoenn','Cave horde','B2F'),sample('Shoal Cave','Spring / Summer / Autumn',33,34,[null,null,"2.5%"],5,shoalRefs,'Hoenn','Cave horde','B2F')]),
 362:Object.freeze([sample('Shoal Cave','Winter',42,42,["5%","5%","5%"],0,shoalRefs,'Hoenn','Cave','B2F')]),
 363:Object.freeze([sample('Shoal Cave','Spring / Autumn',35,36,["15%","15%","15%"],0,shoalRefs,'Hoenn','Cave','B2F'),sample('Shoal Cave','Summer',35,36,["10%","10%","10%"],0,shoalRefs,'Hoenn','Cave','B2F'),sample('Shoal Cave','Winter',35,36,["25%","25%","20%"],0,shoalRefs,'Hoenn','Cave','B2F'),sample('Shoal Cave','Autumn',33,34,["5%","5%","2.5%"],5,shoalRefs,'Hoenn','Cave horde','B2F')]),
 364:Object.freeze([sample('Shoal Cave','Spring / Autumn',36,37,["30%","30%","25%"],0,shoalRefs,'Hoenn','Cave','B2F'),sample('Shoal Cave','Summer',36,37,["20%","20%","20%"],0,shoalRefs,'Hoenn','Cave','B2F'),sample('Shoal Cave','Winter',36,37,["30%","30%","30%"],0,shoalRefs,'Hoenn','Cave','B2F'),sample('Shoal Cave','Spring',33,34,["5%","5%","2.5%"],5,shoalRefs,'Hoenn','Cave horde','B2F')]),
 354:Object.freeze([sample('Sky Pillar','Spring / Summer / Winter',38,40,["10%","10%","15%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Autumn',38,40,["15%","15%","20%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Winter',37,37,["2.5%","2.5%","2.5%"],5,skyRefs,'Hoenn','Cave horde','2F')]),
 356:Object.freeze([sample('Sky Pillar','Spring / Summer / Winter',38,39,["10%","10%","15%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Autumn',38,39,["15%","15%","20%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Winter',37,37,["2.5%","2.5%","2.5%"],5,skyRefs,'Hoenn','Cave horde','2F')]),
 // Mt. Pyre interior: RDC = 1F, 1er–5em = 2F–6F by matching pools. New Mauville entrance/interior matched by levels, rates and seasons.
 353:Object.freeze([sample('Mt. Pyre','All year',31,33,["60%","60%","60%"],0,pyreRefs,'Hoenn','Inside','1F'),sample('Mt. Pyre','Summer / Winter',29,30,["5%","5%","5%"],5,pyreRefs,'Hoenn','Inside horde','1F'),sample('Mt. Pyre','All year',31,33,["60%","60%","60%"],0,pyreRefs,'Hoenn','Inside','2F'),sample('Mt. Pyre','Spring / Autumn',29,30,["1%","1%","1%"],5,pyreRefs,'Hoenn','Inside horde','2F'),sample('Mt. Pyre','Summer / Winter',29,30,["4%","4%","4%"],5,pyreRefs,'Hoenn','Inside horde','2F'),sample('Mt. Pyre','All year',31,33,["60%","60%","60%"],0,pyreRefs,'Hoenn','Inside','3F'),sample('Mt. Pyre','Spring / Autumn',29,30,["2%","2%","2%"],5,pyreRefs,'Hoenn','Inside horde','3F'),sample('Mt. Pyre','Summer / Winter',29,30,["3%","3%","3%"],5,pyreRefs,'Hoenn','Inside horde','3F'),sample('Mt. Pyre','All year',31,33,["60%","60%","60%"],0,pyreRefs,'Hoenn','Inside','4F'),sample('Mt. Pyre','Spring / Autumn',29,30,["3%","3%","3%"],5,pyreRefs,'Hoenn','Inside horde','4F'),sample('Mt. Pyre','Summer / Winter',29,30,["2%","2%","2%"],5,pyreRefs,'Hoenn','Inside horde','4F'),sample('Mt. Pyre','All year',31,33,["60%","60%","60%"],0,pyreRefs,'Hoenn','Inside','5F'),sample('Mt. Pyre','Spring / Autumn',29,30,["4%","4%","4%"],5,pyreRefs,'Hoenn','Inside horde','5F'),sample('Mt. Pyre','Summer / Winter',29,30,["1%","1%","1%"],5,pyreRefs,'Hoenn','Inside horde','5F'),sample('Mt. Pyre','All year',31,33,["60%","60%","60%"],0,pyreRefs,'Hoenn','Inside','6F'),sample('Mt. Pyre','Spring / Autumn',29,30,["5%","5%","5%"],5,pyreRefs,'Hoenn','Inside horde','6F'),sample('Eterna Forest','Autumn',14,15,[null,null,"5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Old Chateau','Autumn',17,18,["20%","20%","20%"],0,chateauRefs,'Sinnoh','Inside','RDC'),sample('Old Chateau','Autumn',17,18,["20%","20%","20%"],0,chateauRefs,'Sinnoh','Inside','1er'),sample('Old Chateau','Autumn',14,15,["5%","5%","5%"],3,chateauRefs,'Sinnoh','Inside horde','1er'),sample('Old Chateau','Autumn',17,18,["20%","20%","20%"],0,chateauRefs,'Sinnoh','Inside','Salle à Manger'),sample('Old Chateau','Autumn',14,15,["2.5%","2.5%","2.5%"],3,chateauRefs,'Sinnoh','Inside horde','Salle à Manger')]),
 355:Object.freeze([sample('Mt. Pyre','All year',31,33,["35%","35%","35%"],0,pyreRefs,'Hoenn','Inside','1F'),sample('Mt. Pyre','Spring / Autumn',29,30,["5%","5%","5%"],5,pyreRefs,'Hoenn','Inside horde','1F'),sample('Mt. Pyre','All year',31,33,["35%","35%","35%"],0,pyreRefs,'Hoenn','Inside','2F'),sample('Mt. Pyre','Spring / Autumn',29,30,["4%","4%","4%"],5,pyreRefs,'Hoenn','Inside horde','2F'),sample('Mt. Pyre','Summer / Winter',29,30,["1%","1%","1%"],5,pyreRefs,'Hoenn','Inside horde','2F'),sample('Mt. Pyre','All year',31,33,["35%","35%","35%"],0,pyreRefs,'Hoenn','Inside','3F'),sample('Mt. Pyre','Spring / Autumn',29,30,["3%","3%","3%"],5,pyreRefs,'Hoenn','Inside horde','3F'),sample('Mt. Pyre','Summer / Winter',29,30,["2%","2%","2%"],5,pyreRefs,'Hoenn','Inside horde','3F'),sample('Mt. Pyre','All year',31,33,["35%","35%","35%"],0,pyreRefs,'Hoenn','Inside','4F'),sample('Mt. Pyre','Spring / Autumn',29,30,["2%","2%","2%"],5,pyreRefs,'Hoenn','Inside horde','4F'),sample('Mt. Pyre','Summer / Winter',29,30,["3%","3%","3%"],5,pyreRefs,'Hoenn','Inside horde','4F'),sample('Mt. Pyre','All year',31,33,["35%","35%","35%"],0,pyreRefs,'Hoenn','Inside','5F'),sample('Mt. Pyre','Spring / Autumn',29,30,["1%","1%","1%"],5,pyreRefs,'Hoenn','Inside horde','5F'),sample('Mt. Pyre','Summer / Winter',29,30,["4%","4%","4%"],5,pyreRefs,'Hoenn','Inside horde','5F'),sample('Mt. Pyre','All year',31,33,["35%","35%","35%"],0,pyreRefs,'Hoenn','Inside','6F'),sample('Mt. Pyre','Summer / Winter',29,30,["5%","5%","5%"],5,pyreRefs,'Hoenn','Inside horde','6F')]),
 // Matched named species pages and location tables; ordinary horde rates are not conditional Sweet Scent pool percentages.
 371:Object.freeze([sample('Meteor Falls','Spring / Autumn',42,43,["25%","25%","25%"],0,bagonFalls,'Hoenn','Cave','Back Room'),sample('Meteor Falls','Summer',42,43,["35%","35%","35%"],0,bagonFalls,'Hoenn','Cave','Back Room'),sample('Meteor Falls','Winter',42,43,["15%","15%","15%"],0,bagonFalls,'Hoenn','Cave','Back Room')]),
 322:Object.freeze([sample('Fiery Path','Spring / Summer / Autumn',20,21,["35%","35%","35%"],0,numelFiery,'Hoenn','Cave'),sample('Fiery Path','Winter',20,21,["20%","20%","20%"],0,numelFiery,'Hoenn','Cave'),sample('Fiery Path','Winter',18,19,["2.5%","2.5%","2.5%"],3,numelFiery,'Hoenn','Cave horde'),sample('Jagged Pass','Spring / Autumn',23,24,["50%","50%","50%"],0,numelJagged,'Hoenn','Tall Grass'),sample('Jagged Pass','Summer',23,24,["60%","60%","60%"],0,numelJagged,'Hoenn','Tall Grass'),sample('Jagged Pass','Winter',23,24,["30%","30%","30%"],0,numelJagged,'Hoenn','Tall Grass'),sample('Jagged Pass','Summer / Autumn',20,22,["2.5%","2.5%","2.5%"],5,numelJagged,'Hoenn','Tall Grass horde')]),
 324:Object.freeze([sample('Fiery Path','Spring / Autumn',20,21,["15%","15%","15%"],0,torkoalFiery,'Hoenn','Cave'),sample('Fiery Path','Summer',20,21,["20%","20%","20%"],0,torkoalFiery,'Hoenn','Cave'),sample('Fiery Path','Winter',20,21,["10%","10%","10%"],0,torkoalFiery,'Hoenn','Cave'),sample('Fiery Path','Summer / Autumn',18,19,["2.5%","2.5%","2.5%"],3,torkoalFiery,'Hoenn','Cave horde')]),
 325:Object.freeze([sample('Jagged Pass','Spring / Autumn',23,24,["20%","20%","20%"],0,spoinkJagged,'Hoenn','Tall Grass'),sample('Jagged Pass','Summer',23,24,["15%","15%","15%"],0,spoinkJagged,'Hoenn','Tall Grass'),sample('Jagged Pass','Winter',23,24,["30%","30%","30%"],0,spoinkJagged,'Hoenn','Tall Grass'),sample('Jagged Pass','Spring',20,22,["5%","5%","5%"],5,spoinkJagged,'Hoenn','Tall Grass horde'),sample('Jagged Pass','Summer / Winter',20,22,["2.5%","2.5%","2.5%"],5,spoinkJagged,'Hoenn','Tall Grass horde')]),
 // Selected matching Petalburg Woods and Granite Cave rows. RDC corresponds to 1F, Ss1 to B1F.
 285:Object.freeze([sample('Petalburg Woods','Spring',6,8,["15%","15%","15%"],0,woods,'Hoenn','Tall Grass'),sample('Petalburg Woods','Summer',6,8,["10%","10%","10%"],0,woods,'Hoenn','Tall Grass'),sample('Petalburg Woods','Autumn / Winter',6,8,["5%","5%","5%"],0,woods,'Hoenn','Tall Grass')]),
 266:Object.freeze([sample('Petalburg Woods','Summer',7,8,["10%","20%",null],0,woods,'Hoenn','Tall Grass'),sample('Petalburg Woods','Spring / Autumn / Winter',7,8,["5%","10%",null],0,woods,'Hoenn','Tall Grass'),sample('Petalburg Woods','Spring',4,5,["50%","100%",null],3,woods,'Hoenn','Sweet Scent horde'),sample('Eterna Forest','Spring / Autumn',13,15,["10%","10%",null],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer',13,15,["15%","15%",null],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Winter',13,15,["5%","5%",null],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer',11,12,["2.5%","2.5%",null],3,eternaRefs,'Sinnoh','Tall Grass horde')]),
 268:Object.freeze([sample('Petalburg Woods','Summer',7,8,["10%",null,"20%"],0,woods,'Hoenn','Tall Grass'),sample('Petalburg Woods','Spring / Autumn / Winter',7,8,["5%",null,"10%"],0,woods,'Hoenn','Tall Grass'),sample('Petalburg Woods','Spring',4,5,["50%",null,"100%"],3,woods,'Hoenn','Sweet Scent horde'),sample('Eterna Forest','Spring / Autumn',13,15,[null,null,"10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer',13,15,[null,null,"15%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Winter',13,15,[null,null,"5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer',11,12,[null,null,"2.5%"],3,eternaRefs,'Sinnoh','Tall Grass horde')]),
 276:Object.freeze([sample('Petalburg Woods','All year',6,8,["5%","5%",null],0,woods,'Hoenn','Tall Grass')]),
 296:Object.freeze([sample('Granite Cave','Spring / Summer / Autumn',11,13,["35%","35%","35%"],0,granite,'Hoenn','Cave','1F'),sample('Granite Cave','Winter',11,13,["45%","45%","45%"],0,granite,'Hoenn','Cave','1F'),sample('Granite Cave','Summer',8,10,["2.5%","2.5%","2.5%"],3,granite,'Hoenn','Cave horde','1F'),sample('Granite Cave','Autumn',8,10,["5%","5%","5%"],3,granite,'Hoenn','Cave horde','1F')]),
 63:Object.freeze([sample('Granite Cave','All year',11,13,["15%","15%","15%"],0,granite,'Hoenn','Cave','1F'),sample('Granite Cave','Winter',8,10,["2.5%","2.5%","2.5%"],3,granite,'Hoenn','Cave horde','1F')]),
 303:Object.freeze([sample('Granite Cave','All year',12,13,["10%","10%","10%"],0,granite,'Hoenn','Cave','B1F'),sample('Granite Cave','Autumn / Winter',9,11,["2.5%","2.5%","2.5%"],3,granite,'Hoenn','Cave horde','B1F'),sample('Sky Pillar','Spring / Winter',37,40,["20%","20%","15%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Summer',37,40,["20%","20%","10%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Autumn',37,40,["15%","15%","10%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Spring / Summer',35,37,["2.5%","2.5%","2.5%"],5,skyRefs,'Hoenn','Cave horde','2F'),sample('Victory Road','Spring / Summer / Autumn',43,45,["10%","10%","10%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Winter',43,45,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Winter',41,42,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B1F'),sample('Victory Road','Spring / Summer / Autumn',44,46,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Winter',44,46,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Autumn',42,43,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B2F')]),
 // Selected matching 3F (PikaMMO 2em) and North Room (Pièce Nord) records; not a full pool.
 246:Object.freeze([silverSample('Spring / Autumn',68,70,["10%","10%","5%"],0,'3F'),silverSample('Summer',68,70,["15%","15%","10%"],0,'3F'),silverSample('Winter',68,70,["5%","5%","5%"],0,'3F'),silverSample('All year',60,64,["1%","1%","1%"],5,'North Room'),silverSample('Summer',65,67,["10%","10%","10%"],0,'North Room')]),
 247:Object.freeze([silverSample('Spring / Autumn',68,70,["10%","10%","5%"],0,'3F'),silverSample('Summer',68,70,["15%","15%","10%"],0,'3F'),silverSample('Winter',68,70,["5%","5%","5%"],0,'3F'),silverSample('All year',63,67,["1%","1%","1%"],5,'3F')]),
 232:Object.freeze([silverSample('Spring / Summer',68,70,["15%","15%","10%"],0,'3F'),silverSample('Autumn',68,70,["15%","15%","5%"],0,'3F'),silverSample('Winter',68,70,["20%","20%","5%"],0,'3F'),silverSample('Autumn',63,67,["2%","2%","2%"],5,'3F'),silverSample('Winter',65,67,["30%","30%","20%"],0,'North Room'),silverSample('Winter',60,64,["2%","2%","2%"],5,'North Room')]),
 217:Object.freeze([silverSample('Spring / Summer',68,70,["15%","15%","10%"],0,'3F'),silverSample('Autumn',68,70,["15%","15%","5%"],0,'3F'),silverSample('Winter',68,70,["5%","5%","5%"],0,'3F'),silverSample('Summer',63,67,["2%","2%","2%"],5,'3F')]),
 // Dragon's Den B1F (PikaMMO Ss1): matching ordinary encounter windows; no lure-only rates.
 147:Object.freeze([sample("Dragon's Den",'Spring / Autumn',37,39,["10%","10%","10%"],0,den147,'Johto','Surf','B1F'),sample("Dragon's Den",'Summer',37,39,["20%","20%","20%"],0,den147,'Johto','Surf','B1F'),sample("Dragon's Den",'Winter',37,39,["5%","5%","5%"],0,den147,'Johto','Surf','B1F'),sample("Dragon's Den",'Spring / Summer / Autumn',33,36,["1%","1%","1%"],5,den147,'Johto','Surf horde','B1F'),sample("Dragon's Den",'Spring / Autumn',20,30,["10%","10%","10%"],0,den147,'Johto','Good Rod','B1F'),sample("Dragon's Den",'Summer',20,30,["15%","15%","15%"],0,den147,'Johto','Good Rod','B1F'),sample("Dragon's Den",'Winter',20,30,["5%","5%","5%"],0,den147,'Johto','Good Rod','B1F'),sample("Dragon's Den",'Spring / Autumn',30,40,["30%","30%","30%"],0,den147,'Johto','Super Rod','B1F'),sample("Dragon's Den",'Summer',30,40,["35%","35%","35%"],0,den147,'Johto','Super Rod','B1F'),sample("Dragon's Den",'Winter',30,40,["15%","15%","15%"],0,den147,'Johto','Super Rod','B1F'),sample('Mt. Coronet','Spring / Summer / Autumn',30,40,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Super Rod','4F South'),sample('Mt. Coronet','Winter',30,40,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Super Rod','4F South')]),
 116:Object.freeze([sample("Dragon's Den",'Spring / Autumn',37,39,["20%","20%","20%"],0,den116,'Johto','Surf','B1F'),sample("Dragon's Den",'Summer',37,39,["30%","30%","30%"],0,den116,'Johto','Surf','B1F'),sample("Dragon's Den",'Winter',37,39,["10%","10%","10%"],0,den116,'Johto','Surf','B1F'),sample("Dragon's Den",'Summer',33,36,["2%","2%","2%"],5,den116,'Johto','Surf horde','B1F'),sample("Dragon's Den",'Autumn',33,36,["4%","4%","4%"],5,den116,'Johto','Surf horde','B1F'),sample("Dragon's Den",'Spring / Autumn',20,30,["10%","10%","10%"],0,den116,'Johto','Good Rod','B1F'),sample("Dragon's Den",'Summer',20,30,["20%","20%","20%"],0,den116,'Johto','Good Rod','B1F'),sample("Dragon's Den",'Winter',20,30,["5%","5%","5%"],0,den116,'Johto','Good Rod','B1F'),sample("Dragon's Den",'Spring / Autumn',30,40,["15%","15%","15%"],0,den116,'Johto','Super Rod','B1F'),sample("Dragon's Den",'Summer',30,40,["20%","20%","20%"],0,den116,'Johto','Super Rod','B1F'),sample("Dragon's Den",'Winter',30,40,["10%","10%","10%"],0,den116,'Johto','Super Rod','B1F')]),
 148:Object.freeze([sample("Dragon's Den",'Spring / Autumn / Winter',30,40,["5%","5%","5%"],0,den148,'Johto','Super Rod','B1F'),sample("Dragon's Den",'Summer',30,40,["10%","10%","10%"],0,den148,'Johto','Super Rod','B1F'),sample('Mt. Coronet','All year',30,40,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Super Rod','4F South')]),
 117:Object.freeze([sample("Dragon's Den",'Spring / Autumn / Winter',32,40,["5%","5%","5%"],0,den117,'Johto','Super Rod','B1F'),sample("Dragon's Den",'Summer',32,40,["10%","10%","10%"],0,den117,'Johto','Super Rod','B1F')]),
 // Selected matching source rows, checked Dec 8. Ice Path RDC = 1F; French labels Route de Glace and Lac Colère.
 220:Object.freeze([sample('Ice Path','Spring / Autumn',31,33,["30%","30%","30%"],0,swinubIce,'Johto','Cave','1F'),sample('Ice Path','Summer',31,33,["25%","25%","25%"],0,swinubIce,'Johto','Cave','1F'),sample('Ice Path','Winter',31,33,["35%","35%","35%"],0,swinubIce,'Johto','Cave','1F'),sample('Ice Path','Spring / Autumn',28,30,["2.5%","2.5%","2.5%"],5,swinubIce,'Johto','Cave horde','1F'),sample('Ice Path','Winter',28,30,["5%","5%","5%"],5,swinubIce,'Johto','Cave horde','1F')]),
 198:Object.freeze([sample('Lake of Rage','Spring / Summer',26,28,["15%","15%","5%"],0,murkrowRage,'Johto','Headbutt'),sample('Lake of Rage','Autumn',26,28,["25%","25%","15%"],0,murkrowRage,'Johto','Headbutt'),sample('Lake of Rage','Winter',26,28,["10%","10%","5%"],0,murkrowRage,'Johto','Headbutt'),sample('Eterna Forest','Spring / Summer',13,13,[null,null,"10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',13,13,[null,null,"15%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Winter',13,13,[null,null,"5%"],0,eternaRefs,'Sinnoh','Tall Grass')]),
 // Compared public reference tables: PikaMMO Mt. Mortar 1er matches MMOBreeder 2F by method, level and encounter rates. Selected windows only.
 177:Object.freeze([sample('National Park','Spring / Autumn',16,18,["10%","10%","30%"],0,natuPark,'Johto','Headbutt'),sample('National Park','Summer',16,18,["10%","10%","25%"],0,natuPark,'Johto','Headbutt')]),
 67:Object.freeze([sample('Mt. Mortar','All year',33,36,["20%","20%","20%"],0,mortarRefs,'Johto','Cave','2F'),sample('Mt. Mortar','Summer',31,32,["5%","5%","5%"],5,mortarRefs,'Johto','Cave horde','2F'),sample('Mt. Mortar','Winter',31,32,["2.5%","2.5%","2.5%"],5,mortarRefs,'Johto','Cave horde','2F'),sample('Mt. Coronet','All year',38,39,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','Spring / Winter',35,36,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','2F'),sample('Mt. Coronet','All year',38,39,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','Spring / Autumn',35,36,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','3F'),sample('Mt. Coronet','All year',40,41,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','Spring',37,38,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','4F North'),sample('Mt. Coronet','All year',39,40,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Summer',36,37,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Cave horde','4F South'),sample('Mt. Coronet','Winter',36,37,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','4F South'),sample('Mt. Coronet','All year',40,41,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','Autumn',37,38,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','5F'),sample('Mt. Coronet','All year',40,41,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Winter',35,36,["20%","20%","15%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','Spring / Summer / Autumn',35,36,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','Autumn',32,33,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','1F North'),sample('Mt. Coronet','Winter',35,36,["20%","20%","15%"],0,coronetRefs,'Sinnoh','Cave','B1F'),sample('Mt. Coronet','Spring / Summer / Autumn',35,36,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','B1F'),sample('Mt. Coronet','Spring / Summer',32,33,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','B1F')]),
 200:Object.freeze([sample('Mt. Mortar','Autumn',33,36,[null,null,"10%"],0,mortarRefs,'Johto','Cave','2F'),sample('Eterna Forest','Spring / Summer / Winter',13,13,[null,null,"10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',13,13,[null,null,"15%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',11,12,[null,null,"2.5%"],3,eternaRefs,'Sinnoh','Tall Grass horde')]),
 129:Object.freeze([sample('Mt. Mortar','Spring / Summer / Winter',5,10,["85%","85%","85%"],0,mortarRefs,'Johto','Old Rod','2F'),sample('Mt. Mortar','Autumn',5,10,["70%","70%","70%"],0,mortarRefs,'Johto','Old Rod','2F'),sample('Lake of Rage','All year',5,10,["100%","100%","100%"],0,karpRage,'Johto','Old Rod'),sample('Lake of Rage','All year',20,30,["90%","90%","90%"],0,karpRage,'Johto','Good Rod'),sample('Lake of Rage','All year',30,40,["70%","70%","70%"],0,karpRage,'Johto','Super Rod'),sample('Lake of Rage','All year',25,28,["85%","85%","85%"],0,karpRage,'Johto','Surf'),sample('Victory Road','Spring / Summer / Winter',5,10,["65%","65%","65%"],0,hoennVictory,'Hoenn','Old Rod','B2F'),sample('Victory Road','Autumn',5,10,["50%","50%","50%"],0,hoennVictory,'Hoenn','Old Rod','B2F'),sample('Victory Road','Spring / Summer / Winter',20,30,["60%","60%","60%"],0,hoennVictory,'Hoenn','Good Rod','B2F'),sample('Victory Road','Autumn',20,30,["50%","50%","50%"],0,hoennVictory,'Hoenn','Good Rod','B2F'),sample('Ravaged Path','All year',5,10,["100%","100%","100%"],0,sinnohRavaged,'Sinnoh','Old Rod'),sample('Ravaged Path','All year',20,30,["55%","55%","55%"],0,sinnohRavaged,'Sinnoh','Good Rod'),sample('Mt. Coronet','All year',5,10,["100%","100%","100%"],0,coronetRefs,'Sinnoh','Old Rod','4F South'),sample('Mt. Coronet','All year',20,30,["55%","55%","55%"],0,coronetRefs,'Sinnoh','Good Rod','4F South'),sample('Mt. Coronet','All year',5,10,["100%","100%","100%"],0,coronetRefs,'Sinnoh','Old Rod','1F West'),sample('Mt. Coronet','All year',20,30,["55%","55%","55%"],0,coronetRefs,'Sinnoh','Good Rod','1F West'),sample('Mt. Coronet','All year',5,10,["100%","100%","100%"],0,coronetRefs,'Sinnoh','Old Rod','B1F'),sample('Mt. Coronet','All year',20,30,["55%","55%","55%"],0,coronetRefs,'Sinnoh','Good Rod','B1F')]),
 130:Object.freeze([sample('Mt. Mortar','All year',30,40,["5%","5%","5%"],0,mortarRefs,'Johto','Super Rod','2F'),sample('Lake of Rage','All year',20,30,["10%","10%","10%"],0,gyaraRage,'Johto','Good Rod'),sample('Lake of Rage','All year',30,40,["30%","30%","30%"],0,gyaraRage,'Johto','Super Rod'),sample('Lake of Rage','All year',26,28,["10%","10%","10%"],0,gyaraRage,'Johto','Surf'),sample('Lake of Rage','All year',21,24,["5%","5%","5%"],5,gyaraRage,'Johto','Surf horde'),sample('Ravaged Path','All year',30,40,["55%","55%","55%"],0,sinnohRavaged,'Sinnoh','Super Rod'),sample('Mt. Coronet','All year',30,40,["55%","55%","55%"],0,coronetRefs,'Sinnoh','Super Rod','4F South'),sample('Mt. Coronet','All year',30,40,["55%","55%","55%"],0,coronetRefs,'Sinnoh','Super Rod','1F West'),sample('Mt. Coronet','All year',30,40,["55%","55%","55%"],0,coronetRefs,'Sinnoh','Super Rod','B1F')]),
 119:Object.freeze([sample('Mt. Mortar','Spring / Summer / Winter',34,37,["10%","10%","10%"],0,mortarRefs,'Johto','Surf','2F'),sample('Mt. Mortar','Autumn',34,37,["15%","15%","15%"],0,mortarRefs,'Johto','Surf','2F'),sample('Mt. Mortar','Autumn',33,33,["2.5%","2.5%","2.5%"],5,mortarRefs,'Johto','Surf horde','2F'),sample('Mt. Mortar','Spring / Summer / Winter',33,40,["10%","10%","10%"],0,mortarRefs,'Johto','Super Rod','2F'),sample('Mt. Mortar','Autumn',33,40,["15%","15%","15%"],0,mortarRefs,'Johto','Super Rod','2F')]),
 // Selected source-matched Johto Headbutt, Rock Smash and cave pools. Retain shared source floor labels RDC/Ss1.
 190:Object.freeze([sample('Ilex Forest','Spring',12,14,["30%","30%","30%"],0,aipomIlex,'Johto','Headbutt'),sample('Ilex Forest','Summer',12,14,["20%","20%","20%"],0,aipomIlex,'Johto','Headbutt'),sample('Ilex Forest','Autumn',12,14,["25%","25%","25%"],0,aipomIlex,'Johto','Headbutt'),sample('Ilex Forest','Winter',12,14,["40%","40%","35%"],0,aipomIlex,'Johto','Headbutt')]),
 12:Object.freeze([sample('Ilex Forest','Spring',12,14,["10%","10%","20%"],0,butterfreeIlex,'Johto','Headbutt'),sample('Ilex Forest','Summer',12,14,["15%","15%","25%"],0,butterfreeIlex,'Johto','Headbutt'),sample('Ilex Forest','Autumn',12,14,["10%","10%","20%"],0,butterfreeIlex,'Johto','Headbutt'),sample('Ilex Forest','Winter',12,14,["5%","5%","15%"],0,butterfreeIlex,'Johto','Headbutt')]),
 218:Object.freeze([sample('Burned Tower','Spring',21,22,["10%","10%","10%"],0,burnedTower,'Johto','Rock Smash','RDC'),sample('Burned Tower','Summer',21,22,["20%","20%","20%"],0,burnedTower,'Johto','Rock Smash','RDC'),sample('Burned Tower','Autumn',21,22,["10%","10%","10%"],0,burnedTower,'Johto','Rock Smash','RDC'),sample('Burned Tower','Winter',21,22,["5%","5%","5%"],0,burnedTower,'Johto','Rock Smash','RDC'),sample('Burned Tower','Spring',21,22,["20%","20%","20%"],0,burnedTower,'Johto','Rock Smash','Ss1'),sample('Burned Tower','Summer',21,22,["40%","40%","40%"],0,burnedTower,'Johto','Rock Smash','Ss1'),sample('Burned Tower','Autumn',21,22,["20%","20%","20%"],0,burnedTower,'Johto','Rock Smash','Ss1'),sample('Burned Tower','Winter',21,22,["10%","10%","10%"],0,burnedTower,'Johto','Rock Smash','Ss1'),sample('Fiery Path','Spring / Autumn',19,21,["10%","10%","10%"],0,slugmaFiery,'Hoenn','Cave'),sample('Fiery Path','Summer',19,21,["15%","15%","15%"],0,slugmaFiery,'Hoenn','Cave'),sample('Fiery Path','Winter',19,21,["5%","5%","5%"],0,slugmaFiery,'Hoenn','Cave'),sample('Fiery Path','Spring / Summer',18,19,["2.5%","2.5%","2.5%"],3,slugmaFiery,'Hoenn','Cave horde')]),
 240:Object.freeze([sample('Burned Tower','Spring',18,20,["10%","10%","10%"],0,burnedTower,'Johto','Cave','Ss1'),sample('Burned Tower','Summer',18,20,["20%","20%","20%"],0,burnedTower,'Johto','Cave','Ss1'),sample('Burned Tower','Autumn',18,20,["10%","10%","10%"],0,burnedTower,'Johto','Cave','Ss1'),sample('Burned Tower','Winter',18,20,["5%","5%","5%"],0,burnedTower,'Johto','Cave','Ss1'),sample('Burned Tower','Summer',16,17,["2.5%","2.5%","2.5%"],5,burnedTower,'Johto','Cave horde','Ss1')]),
 // Matched Johto reference records. Preserve the shared Sprout source floor labels pending in-game floor confirmation.
 202:Object.freeze([sample('Dark Cave','Spring',23,25,["15%","15%","15%"],0,wobbRefs,'Johto','Cave','North'),sample('Dark Cave','Summer',23,25,["15%","15%","15%"],0,wobbRefs,'Johto','Cave','North'),sample('Dark Cave','Autumn',23,25,["15%","15%","15%"],0,wobbRefs,'Johto','Cave','North'),sample('Dark Cave','Winter',23,25,["20%","20%","20%"],0,wobbRefs,'Johto','Cave','North'),sample('Dark Cave','All year',20,21,["5%","5%","5%"],5,wobbRefs,'Johto','Cave horde','North')]),
 216:Object.freeze([sample('Dark Cave','All year',23,25,["5%","5%","5%"],0,teddiRefs,'Johto','Cave','North'),sample('Dark Cave','All year',4,5,["5%","5%","5%"],0,teddiRefs,'Johto','Cave','South')]),
 194:Object.freeze([sample('Union Cave','Spring',9,10,[null,null,"10%"],0,wooperRefs,'Johto','Cave','1F'),sample('Union Cave','Spring',23,25,[null,null,"40%"],0,wooperRefs,'Johto','Surf','1F'),sample('Union Cave','Summer',9,10,[null,null,"10%"],0,wooperRefs,'Johto','Cave','1F'),sample('Union Cave','Summer',23,25,[null,null,"40%"],0,wooperRefs,'Johto','Surf','1F'),sample('Union Cave','Autumn',9,10,[null,null,"5%"],0,wooperRefs,'Johto','Cave','1F'),sample('Union Cave','Autumn',23,25,[null,null,"20%"],0,wooperRefs,'Johto','Surf','1F'),sample('Union Cave','Winter',9,10,[null,null,"5%"],0,wooperRefs,'Johto','Cave','1F'),sample('Union Cave','Winter',23,25,[null,null,"20%"],0,wooperRefs,'Johto','Surf','1F'),sample('Union Cave','Spring',20,22,[null,null,"2.5%"],5,wooperRefs,'Johto','Surf horde','1F')]),
 195:Object.freeze([sample('Union Cave','Spring',23,25,[null,null,"25%"],0,quagRefs,'Johto','Surf','1F'),sample('Union Cave','Summer',23,25,[null,null,"25%"],0,quagRefs,'Johto','Surf','1F'),sample('Union Cave','Autumn',23,25,[null,null,"15%"],0,quagRefs,'Johto','Surf','1F'),sample('Union Cave','Winter',23,25,[null,null,"15%"],0,quagRefs,'Johto','Surf','1F'),sample('Union Cave','Summer',20,22,[null,null,"2.5%"],5,quagRefs,'Johto','Surf horde','1F')]),
 // Selected source-matched Mansion and Seafoam rows; omit mismatched or lure-only pools. Not a full encounter inventory.
 37:Object.freeze([sample('Pokémon Mansion','Summer',36,38,[null,null,"30%"],0,mansion,'Kanto','Inside','1F'),sample('Pokémon Mansion','Spring',36,38,[null,null,"20%"],0,mansion,'Kanto','Inside','1F'),sample('Pokémon Mansion','Winter',36,38,[null,null,"10%"],0,mansion,'Kanto','Inside','1F'),sample('Pokémon Mansion','Spring',36,38,[null,null,"25%"],0,mansion,'Kanto','Inside','2F')]),
 58:Object.freeze([sample('Pokémon Mansion','Summer',36,38,["30%","30%",null],0,mansion,'Kanto','Inside','1F'),sample('Pokémon Mansion','Spring',36,38,["20%","20%",null],0,mansion,'Kanto','Inside','1F'),sample('Pokémon Mansion','Winter',36,38,["10%","10%",null],0,mansion,'Kanto','Inside','1F'),sample('Pokémon Mansion','Summer',34,36,["2.5%","2.5%",null],5,mansion,'Kanto','Inside horde','1F')]),
 126:Object.freeze([sample('Pokémon Mansion','Summer',37,38,["10%","10%","10%"],0,mansion,'Kanto','Inside','1F'),sample('Pokémon Mansion','Winter',37,38,["5%","5%","5%"],0,mansion,'Kanto','Inside','1F'),sample('Pokémon Mansion','Summer',34,36,["2.5%","2.5%","2.5%"],5,mansion,'Kanto','Inside horde','3F')]),
 20:Object.freeze([sample('Pokémon Mansion','Winter',37,38,["15%","15%","20%"],0,mansion,'Kanto','Inside','1F'),sample('Pokémon Mansion','Summer',34,36,["2.5%","2.5%","5%"],5,mansion,'Kanto','Inside horde','1F'),sample('Pokémon Mansion','Winter',34,36,["2.5%","2.5%","2.5%"],5,mansion,'Kanto','Inside horde','1F')]),
 54:Object.freeze([sample('Seafoam Islands','Summer',35,38,["10%","10%","15%"],0,seafoam,'Kanto','Cave','1F'),sample('Seafoam Islands','Spring',35,38,["5%","5%","15%"],0,seafoam,'Kanto','Cave','1F'),sample('Seafoam Islands','Summer',33,35,["2.5%","2.5%","2.5%"],5,seafoam,'Kanto','Cave horde','1F'),sample('Ravaged Path','All year',5,6,["30%","30%","40%"],0,sinnohRavaged,'Sinnoh','Cave'),sample('Ravaged Path','Spring / Summer / Autumn',31,33,["40%","40%","50%"],0,sinnohRavaged,'Sinnoh','Surf'),sample('Ravaged Path','Winter',31,33,["60%","60%","65%"],0,sinnohRavaged,'Sinnoh','Surf'),sample('Ravaged Path','Spring / Summer',29,30,["2.5%","2.5%","3%"],5,sinnohRavaged,'Sinnoh','Surf horde'),sample('Ravaged Path','Autumn / Winter',29,30,["5%","5%","5%"],5,sinnohRavaged,'Sinnoh','Surf horde'),sample('Ravaged Path','Spring / Winter',3,4,["50%","50%","50%"],3,sinnohRavaged,'Sinnoh','Sweet Scent horde'),sample('Ravaged Path','Summer',3,4,["100%","100%","100%"],3,sinnohRavaged,'Sinnoh','Sweet Scent horde')]),
 55:Object.freeze([sample('Seafoam Islands','Spring',36,38,["15%","15%","20%"],0,seafoam,'Kanto','Cave','1F'),sample('Seafoam Islands','Winter',36,38,["10%","10%","15%"],0,seafoam,'Kanto','Cave','1F'),sample('Seafoam Islands','Autumn',33,35,["2.5%","2.5%","3%"],5,seafoam,'Kanto','Cave horde','1F'),sample('Seafoam Islands','Winter',33,35,["2%","2%","3%"],5,seafoam,'Kanto','Cave horde','1F'),sample('Ravaged Path','Spring / Summer / Autumn',33,33,["5%","5%","10%"],0,sinnohRavaged,'Sinnoh','Surf'),sample('Ravaged Path','Winter',33,33,["10%","10%","15%"],0,sinnohRavaged,'Sinnoh','Surf')]),
 86:Object.freeze([sample('Seafoam Islands','Winter',35,37,["15%","15%","10%"],0,seafoam,'Kanto','Cave','1F'),sample('Seafoam Islands','Spring',35,37,["10%","10%","5%"],0,seafoam,'Kanto','Cave','1F'),sample('Seafoam Islands','Winter',33,35,["3%","3%","2%"],5,seafoam,'Kanto','Cave horde','1F')]),
 87:Object.freeze([sample('Seafoam Islands','Winter',36,38,["10%","10%","10%"],0,seafoam,'Kanto','Cave','1F'),sample('Seafoam Islands','Winter',34,35,["2.5%","2.5%","2.5%"],5,seafoam,'Kanto','Cave horde','B1F')]),
 79:Object.freeze([sample('Seafoam Islands','All year',35,38,["10%","10%","5%"],0,seafoam,'Kanto','Cave','1F')]),
 80:Object.freeze([sample('Seafoam Islands','All year',37,38,["10%","10%","10%"],0,seafoam,'Kanto','Cave','1F')]),
 98:Object.freeze([sample('Seafoam Islands','All year',35,37,["10%","10%","10%"],0,seafoam,'Kanto','Cave','1F'),sample('Seafoam Islands','Autumn',33,35,["2.5%","2.5%","2%"],5,seafoam,'Kanto','Cave horde','1F')]),
 99:Object.freeze([sample('Seafoam Islands','All year',36,38,["5%","5%","5%"],0,seafoam,'Kanto','Cave','1F'),sample('Seafoam Islands','Spring',33,35,["2.5%","2.5%","2.5%"],5,seafoam,'Kanto','Cave horde','1F')]),
 // Cross-checked ordinary Power Plant and Pokémon Tower windows. PikaMMO 2em–6em match MMOBreeder 3F–7F by pool.
 // Lure-only Electivire and Gengar are not ordinary encounter rates.
 81:Object.freeze([sample('Power Plant','All year',35,37,["15%","15%","15%"],0,powerPlant,'Kanto','Inside'),sample('Power Plant','Winter',33,35,["2%","2%","2%"],5,powerPlant,'Kanto','Inside horde'),sample('New Mauville','All year',27,28,["45%","45%","45%"],0,mauvilleRefs,'Hoenn','Cave','Entrance'),sample('New Mauville','Spring',24,26,["5%","5%","5%"],5,mauvilleRefs,'Hoenn','Cave horde','Entrance'),sample('New Mauville','Summer / Winter',24,26,["2.5%","2.5%","2.5%"],5,mauvilleRefs,'Hoenn','Cave horde','Entrance'),sample('New Mauville','All year',27,28,["50%","50%","50%"],0,mauvilleRefs,'Hoenn','Cave','Inside'),sample('New Mauville','Winter',24,26,["5%","5%","5%"],5,mauvilleRefs,'Hoenn','Cave horde','Inside'),sample('New Mauville','Spring / Autumn',24,26,["2.5%","2.5%","2.5%"],5,mauvilleRefs,'Hoenn','Cave horde','Inside')]),
 82:Object.freeze([sample('Power Plant','All year',36,38,["5%","5%","5%"],0,powerPlant,'Kanto','Inside')]),
 100:Object.freeze([sample('Power Plant','All year',35,37,["15%","15%","15%"],0,powerPlant,'Kanto','Inside'),sample('Power Plant','Spring',33,35,["2%","2%","2%"],5,powerPlant,'Kanto','Inside horde'),sample('Power Plant','Autumn',33,35,["2%","2%","2%"],5,powerPlant,'Kanto','Inside horde'),sample('New Mauville','All year',27,28,["50%","50%","50%"],0,mauvilleRefs,'Hoenn','Cave','Entrance'),sample('New Mauville','Autumn',24,26,["5%","5%","5%"],5,mauvilleRefs,'Hoenn','Cave horde','Entrance'),sample('New Mauville','Summer / Winter',24,26,["2.5%","2.5%","2.5%"],5,mauvilleRefs,'Hoenn','Cave horde','Entrance'),sample('New Mauville','All year',27,28,["45%","45%","45%"],0,mauvilleRefs,'Hoenn','Cave','Inside'),sample('New Mauville','Summer',24,26,["5%","5%","5%"],5,mauvilleRefs,'Hoenn','Cave horde','Inside'),sample('New Mauville','Spring / Autumn',24,26,["2.5%","2.5%","2.5%"],5,mauvilleRefs,'Hoenn','Cave horde','Inside')]),
 101:Object.freeze([sample('Power Plant','All year',37,38,["5%","5%","5%"],0,powerPlant,'Kanto','Inside')]),
 109:Object.freeze([sample('Power Plant','All year',35,37,["10%","10%","10%"],0,powerPlant,'Kanto','Inside'),sample('Power Plant','Autumn',33,35,["2%","2%","2%"],5,powerPlant,'Kanto','Inside horde'),sample('Power Plant','Winter',33,35,["2%","2%","2%"],5,powerPlant,'Kanto','Inside horde')]),
 110:Object.freeze([sample('Power Plant','All year',37,38,["5%","5%","5%"],0,powerPlant,'Kanto','Inside')]),
 125:Object.freeze([sample('Power Plant','All year',36,38,["5%","5%","5%"],0,powerPlant,'Kanto','Inside'),sample('Power Plant','All year',33,35,["1%","1%","1%"],5,powerPlant,'Kanto','Inside horde')]),
 92:Object.freeze([sample('Pokémon Tower','Spring',23,24,["75%","75%","75%"],0,pokemonTower,'Kanto','Inside','3F'),sample('Pokémon Tower','Summer',23,24,["75%","75%","75%"],0,pokemonTower,'Kanto','Inside','3F'),sample('Pokémon Tower','Autumn',23,24,["70%","70%","70%"],0,pokemonTower,'Kanto','Inside','3F'),sample('Pokémon Tower','Winter',23,24,["75%","75%","75%"],0,pokemonTower,'Kanto','Inside','3F'),sample('Pokémon Tower','All year',21,22,["5%","5%","5%"],3,pokemonTower,'Kanto','Inside horde','3F'),sample('Pokémon Tower','Spring',23,24,["75%","75%","70%"],0,pokemonTower,'Kanto','Inside','4F'),sample('Pokémon Tower','All year',21,22,["4%","4%","4%"],3,pokemonTower,'Kanto','Inside horde','4F'),sample('Pokémon Tower','Winter',23,24,["70%","70%","75%"],0,pokemonTower,'Kanto','Inside','5F'),sample('Sprout Tower','Spring',5,6,[null,null,"45%"],0,sproutRefs,'Johto','Cave','1er (source floor)'),sample('Sprout Tower','Spring',3,4,[null,null,"2.5%"],3,sproutRefs,'Johto','Cave horde','1er (source floor)'),sample('Sprout Tower','Summer',5,6,[null,null,"45%"],0,sproutRefs,'Johto','Cave','1er (source floor)'),sample('Sprout Tower','Summer',3,4,[null,null,"2.5%"],3,sproutRefs,'Johto','Cave horde','1er (source floor)'),sample('Sprout Tower','Autumn',5,6,[null,null,"65%"],0,sproutRefs,'Johto','Cave','1er (source floor)'),sample('Sprout Tower','Autumn',3,4,[null,null,"3%"],3,sproutRefs,'Johto','Cave horde','1er (source floor)'),sample('Sprout Tower','Winter',5,6,[null,null,"45%"],0,sproutRefs,'Johto','Cave','1er (source floor)'),sample('Sprout Tower','Winter',3,4,[null,null,"2.5%"],3,sproutRefs,'Johto','Cave horde','1er (source floor)'),sample('Sprout Tower','Spring',5,6,[null,null,"45%"],0,sproutRefs,'Johto','Cave','2em (source floor)'),sample('Sprout Tower','Spring',3,4,[null,null,"2.5%"],3,sproutRefs,'Johto','Cave horde','2em (source floor)'),sample('Sprout Tower','Summer',5,6,[null,null,"45%"],0,sproutRefs,'Johto','Cave','2em (source floor)'),sample('Sprout Tower','Summer',3,4,[null,null,"2.5%"],3,sproutRefs,'Johto','Cave horde','2em (source floor)'),sample('Sprout Tower','Autumn',5,6,[null,null,"65%"],0,sproutRefs,'Johto','Cave','2em (source floor)'),sample('Sprout Tower','Autumn',3,4,[null,null,"3%"],3,sproutRefs,'Johto','Cave horde','2em (source floor)'),sample('Sprout Tower','Winter',5,6,[null,null,"45%"],0,sproutRefs,'Johto','Cave','2em (source floor)'),sample('Sprout Tower','Winter',3,4,[null,null,"2.5%"],3,sproutRefs,'Johto','Cave horde','2em (source floor)'),sample('Eterna Forest','Spring',13,14,["5%","5%","10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer',13,14,["5%","5%","5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',13,14,["5%","5%","15%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Winter',13,14,["10%","10%","10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',11,12,["3%","3%","2.5%"],3,eternaRefs,'Sinnoh','Tall Grass horde'),sample('Eterna Forest','Winter',11,12,["2.5%","2.5%","2.5%"],3,eternaRefs,'Sinnoh','Tall Grass horde'),sample('Old Chateau','Spring / Summer / Winter',17,18,["95%","95%","95%"],0,chateauRefs,'Sinnoh','Inside','RDC'),sample('Old Chateau','Autumn',17,18,["75%","75%","75%"],0,chateauRefs,'Sinnoh','Inside','RDC'),sample('Old Chateau','All year',14,15,["5%","5%","5%"],3,chateauRefs,'Sinnoh','Inside horde','RDC'),sample('Old Chateau','Spring / Summer / Winter',17,18,["95%","95%","95%"],0,chateauRefs,'Sinnoh','Inside','1er'),sample('Old Chateau','Autumn',17,18,["75%","75%","75%"],0,chateauRefs,'Sinnoh','Inside','1er'),sample('Old Chateau','Spring / Summer / Winter',14,15,["5%","5%","5%"],3,chateauRefs,'Sinnoh','Inside horde','1er'),sample('Old Chateau','Spring / Summer / Winter',17,18,["95%","95%","95%"],0,chateauRefs,'Sinnoh','Inside','Salle à Manger'),sample('Old Chateau','Autumn',17,18,["75%","75%","75%"],0,chateauRefs,'Sinnoh','Inside','Salle à Manger'),sample('Old Chateau','Spring / Summer / Winter',14,15,["5%","5%","5%"],3,chateauRefs,'Sinnoh','Inside horde','Salle à Manger'),sample('Old Chateau','Autumn',14,15,["2.5%","2.5%","2.5%"],3,chateauRefs,'Sinnoh','Inside horde','Salle à Manger')]),
 93:Object.freeze([sample('Pokémon Tower','Autumn',25,25,["10%","10%","10%"],0,pokemonTower,'Kanto','Inside','3F'),sample('Pokémon Tower','Spring',25,25,["5%","5%","5%"],0,pokemonTower,'Kanto','Inside','3F'),sample('Pokémon Tower','Autumn',25,25,["15%","15%","15%"],0,pokemonTower,'Kanto','Inside','7F'),sample('Pokémon Tower','Autumn',25,25,["2%","2%","2%"],3,pokemonTower,'Kanto','Inside horde','7F'),sample('Pokémon Tower','Spring',25,25,["1%","1%","1%"],3,pokemonTower,'Kanto','Inside horde','7F')]),
 42:Object.freeze([sample('Pokémon Tower','All year',23,24,["5%","5%","5%"],0,pokemonTower,'Kanto','Inside','3F'),sample('Pokémon Tower','Spring',23,24,["5%","5%","10%"],0,pokemonTower,'Kanto','Inside','6F'),sample('Pokémon Tower','All year',22,22,["1%","1%","1%"],3,pokemonTower,'Kanto','Inside horde','6F'),sample('Pokémon Tower','Summer',23,24,["5%","5%","10%"],0,pokemonTower,'Kanto','Inside','7F'),sample('Victory Road','Spring / Summer / Autumn',42,43,["30%","30%","30%"],0,hoennVictory,'Hoenn','Cave','1F'),sample('Victory Road','Winter',42,43,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','1F'),sample('Victory Road','Spring / Summer',43,44,["25%","25%","25%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Autumn',43,44,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Winter',43,44,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Spring / Summer',44,45,["25%","25%","25%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Autumn',44,45,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Winter',44,45,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Summer / Winter',42,43,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B2F'),sample('Victory Road','All year',44,46,["95%","95%","95%"],0,hoennVictory,'Hoenn','Surf','B2F'),sample('Victory Road','All year',42,43,["5%","5%","5%"],5,hoennVictory,'Hoenn','Surf horde','B2F'),sample('Ravaged Path','Spring / Summer / Autumn',32,33,["10%","10%","5%"],0,sinnohRavaged,'Sinnoh','Surf'),sample('Ravaged Path','Winter',32,33,["5%","5%","5%"],0,sinnohRavaged,'Sinnoh','Surf'),sample('Ravaged Path','Summer',29,30,["2.5%","2.5%","2%"],5,sinnohRavaged,'Sinnoh','Surf horde'),sample('Mt. Coronet','Spring / Summer',38,39,["15%","15%","20%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','Autumn',38,39,["15%","15%","15%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','Winter',38,39,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','Spring / Summer / Winter',35,36,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','2F'),sample('Mt. Coronet','Spring / Summer',38,39,["10%","10%","15%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','Autumn',38,39,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','Winter',38,39,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','Autumn',35,36,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','3F'),sample('Mt. Coronet','Spring / Summer',40,41,["10%","10%","15%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','Autumn',40,41,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','Winter',40,41,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','Summer',37,38,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','4F North'),sample('Mt. Coronet','Autumn',37,38,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Cave horde','4F North'),sample('Mt. Coronet','Spring / Summer',39,40,["10%","10%","15%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Autumn',39,40,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Winter',39,40,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Spring',36,37,["2%","2%","2%"],5,coronetRefs,'Sinnoh','Cave horde','4F South'),sample('Mt. Coronet','All year',39,40,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Surf','4F South'),sample('Mt. Coronet','All year',36,37,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Surf horde','4F South'),sample('Mt. Coronet','Spring / Summer',40,41,["10%","10%","15%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','Autumn',40,41,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','Winter',40,41,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','Spring / Summer',40,41,["10%","10%","15%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Autumn',40,41,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Winter',40,41,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Winter',37,38,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','6F'),sample('Mt. Coronet','Spring / Summer / Autumn',35,36,["10%","10%","15%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','Winter',35,36,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','Summer',32,33,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','1F North'),sample('Mt. Coronet','All year',32,33,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Surf','1F West'),sample('Mt. Coronet','Autumn',29,30,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Surf horde','1F West'),sample('Mt. Coronet','Summer / Winter',29,30,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Surf horde','1F West'),sample('Mt. Coronet','Spring / Summer / Autumn',35,36,["10%","10%","15%"],0,coronetRefs,'Sinnoh','Cave','B1F'),sample('Mt. Coronet','Winter',35,36,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','B1F'),sample('Mt. Coronet','All year',35,36,["10%","10%","10%"],0,coronetRefs,'Sinnoh','Surf','B1F'),sample('Mt. Coronet','All year',32,33,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Surf horde','B1F')]),
 // Selected matching Rock Tunnel rows: RDC=1F, Ss1=B1F. Ordinary cave hordes differ from conditional Sweet Scent pools.
 56:Object.freeze([sample('Rock Tunnel','Winter',22,23,["20%","20%","20%"],0,rockTunnel,'Kanto','Cave','1F'),sample('Rock Tunnel','Summer',22,23,["15%","15%","15%"],0,rockTunnel,'Kanto','Cave','1F'),sample('Rock Tunnel','Summer',20,21,["2.5%","2.5%","2.5%"],3,rockTunnel,'Kanto','Cave horde','1F'),sample('Rock Tunnel','Autumn',20,21,["2.5%","2.5%","2.5%"],3,rockTunnel,'Kanto','Cave horde','B1F')]),
 66:Object.freeze([sample('Rock Tunnel','All year',22,23,["15%","15%","15%"],0,rockTunnel,'Kanto','Cave','1F'),sample('Rock Tunnel','Spring',20,21,["2.5%","2.5%","2.5%"],3,rockTunnel,'Kanto','Cave horde','1F'),sample('Rock Tunnel','All year',22,23,["10%","10%","10%"],0,rockTunnel,'Kanto','Cave','B1F'),sample('Rock Tunnel','Winter',20,21,["2.5%","2.5%","2%"],3,rockTunnel,'Kanto','Cave horde','B1F'),sample('Mt. Coronet','Spring / Summer / Autumn',15,17,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','Winter',15,17,["15%","15%","15%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','Autumn',12,13,["2.5%","2.5%","2.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F East'),sample('Mt. Coronet','Spring / Summer / Autumn',17,20,["15%","15%","10%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Winter',17,20,["15%","15%","15%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Winter',15,16,["2.5%","2.5%","2.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F West'),sample('Mt. Coronet','Summer',15,16,["1.5%","1.5%","1.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F West')]),
 104:Object.freeze([sample('Rock Tunnel','All year',22,23,["5%","5%","5%"],0,rockTunnel,'Kanto','Cave','1F'),sample('Rock Tunnel','All year',22,23,["10%","10%","5%"],0,rockTunnel,'Kanto','Cave','B1F'),sample('Rock Tunnel','Spring',20,21,["2.5%","2.5%","2%"],3,rockTunnel,'Kanto','Cave horde','B1F')]),
 111:Object.freeze([sample('Rock Tunnel','All year',22,23,["10%","10%","10%"],0,rockTunnel,'Kanto','Cave','1F'),sample('Rock Tunnel','Winter',20,21,["5%","5%","5%"],3,rockTunnel,'Kanto','Cave horde','1F'),sample('Rock Tunnel','Autumn',20,21,["2.5%","2.5%","2.5%"],3,rockTunnel,'Kanto','Cave horde','1F'),sample('Rock Tunnel','Summer',20,21,["2.5%","2.5%","2.5%"],3,rockTunnel,'Kanto','Cave horde','B1F')]),
 75:Object.freeze([sample('Rock Tunnel','All year',44,45,["10%","10%","10%"],0,rockTunnel,'Kanto','Rock Smash','B1F'),sample('Victory Road','All year',47,48,["90%","90%","90%"],0,hoennVictory,'Hoenn','Rock Smash','B1F'),sample('Mt. Coronet','All year',38,39,["15%","15%","15%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','Summer / Autumn',35,36,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','2F'),sample('Mt. Coronet','All year',38,39,["15%","15%","15%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','All year',40,41,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','Spring',37,38,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','4F North'),sample('Mt. Coronet','Winter',37,38,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Cave horde','4F North'),sample('Mt. Coronet','All year',39,40,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Spring',36,37,["2%","2%","2%"],5,coronetRefs,'Sinnoh','Cave horde','4F South'),sample('Mt. Coronet','Winter',36,37,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','4F South'),sample('Mt. Coronet','All year',43,44,["75%","75%","75%"],0,coronetRefs,'Sinnoh','Rock Smash','4F South'),sample('Mt. Coronet','All year',40,41,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','Autumn',37,38,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','5F'),sample('Mt. Coronet','All year',40,41,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Winter',37,38,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','6F'),sample('Mt. Coronet','Spring / Summer / Winter',35,36,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','Autumn',35,36,["20%","20%","15%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','Spring / Winter',32,33,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','1F North'),sample('Mt. Coronet','Spring / Summer / Winter',35,36,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','B1F'),sample('Mt. Coronet','Autumn',35,36,["20%","20%","15%"],0,coronetRefs,'Sinnoh','Cave','B1F'),sample('Mt. Coronet','Summer / Autumn',32,33,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Cave horde','B1F'),sample('Mt. Coronet','All year',38,39,["35%","35%","35%"],0,coronetRefs,'Sinnoh','Rock Smash','B1F')]),
 // Selected matching Mt. Moon ordinary windows; RDC/Ss1/Ss2 = 1F/B1F/B2F. Clefable lure-only excluded.
 41:Object.freeze([sample('Mt. Moon','Spring',8,10,["40%","40%","35%"],0,mtmoon,'Kanto','Cave','1F'),sample('Mt. Moon','Summer',6,7,["2.5%","2.5%","3%"],3,mtmoon,'Kanto','Cave horde','1F'),sample('Mt. Moon','Autumn',9,11,["10%","10%","10%"],0,mtmoon,'Kanto','Cave','B1F'),sample('Mt. Moon','Autumn',10,12,["35%","35%","35%"],0,mtmoon,'Kanto','Cave','B2F'),sample('Mt. Moon','Spring',8,9,["2.5%","2.5%","2%"],3,mtmoon,'Kanto','Cave horde','B2F'),sample('Oreburgh Mine','Spring / Summer / Autumn',7,9,["20%","20%","20%"],0,sinnohMine,'Sinnoh','Cave','RDC'),sample('Oreburgh Mine','Winter',7,9,["10%","10%","10%"],0,sinnohMine,'Sinnoh','Cave','RDC'),sample('Oreburgh Mine','Summer',5,6,["100%","100%","100%"],3,sinnohMine,'Sinnoh','Sweet Scent horde','RDC'),sample('Oreburgh Mine','Autumn / Winter',5,6,["50%","50%","50%"],3,sinnohMine,'Sinnoh','Sweet Scent horde','RDC'),sample('Oreburgh Mine','Spring / Summer / Autumn',8,10,["25%","25%","25%"],0,sinnohMine,'Sinnoh','Cave','Ss1'),sample('Oreburgh Mine','Winter',8,10,["15%","15%","15%"],0,sinnohMine,'Sinnoh','Cave','Ss1'),sample('Oreburgh Mine','Spring',6,7,["50%","50%","50%"],3,sinnohMine,'Sinnoh','Sweet Scent horde','Ss1'),sample('Ravaged Path','Spring / Summer / Autumn',5,6,["50%","50%","45%"],0,sinnohRavaged,'Sinnoh','Cave'),sample('Ravaged Path','Winter',5,6,["30%","30%","25%"],0,sinnohRavaged,'Sinnoh','Cave'),sample('Ravaged Path','Spring / Summer / Autumn',31,32,["40%","40%","30%"],0,sinnohRavaged,'Sinnoh','Surf'),sample('Ravaged Path','Winter',31,32,["20%","20%","10%"],0,sinnohRavaged,'Sinnoh','Surf'),sample('Ravaged Path','Spring',29,30,["2.5%","2.5%","2%"],5,sinnohRavaged,'Sinnoh','Surf horde'),sample('Ravaged Path','Spring / Autumn',3,4,["50%","50%","50%"],3,sinnohRavaged,'Sinnoh','Sweet Scent horde'),sample('Wayward Cave','Spring / Summer / Autumn',17,19,["25%","25%","25%"],0,waywardRefs,'Sinnoh','Cave','1F'),sample('Wayward Cave','Winter',17,19,["15%","15%","15%"],0,waywardRefs,'Sinnoh','Cave','1F'),sample('Wayward Cave','Spring / Summer',15,16,["2.5%","2.5%","2.5%"],3,waywardRefs,'Sinnoh','Cave horde','1F'),sample('Wayward Cave','Spring / Autumn',17,19,["20%","20%","20%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Summer',17,19,["15%","15%","15%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Winter',17,19,["10%","10%","10%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Autumn',15,16,["5%","5%","5%"],3,waywardRefs,'Sinnoh','Cave horde','B1F'),sample('Mt. Coronet','All year',38,40,["85%","85%","85%"],0,coronetRefs,'Sinnoh','Surf','4F South'),sample('Mt. Coronet','Spring / Summer / Autumn',14,17,["10%","10%","15%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','Winter',14,17,["10%","10%","5%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','Spring',12,13,["2.5%","2.5%","2.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F East'),sample('Mt. Coronet','Spring / Summer / Autumn',17,20,["10%","10%","15%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Winter',17,20,["10%","10%","5%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Autumn',15,16,["1.5%","1.5%","1.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F West'),sample('Mt. Coronet','All year',31,32,["85%","85%","85%"],0,coronetRefs,'Sinnoh','Surf','1F West'),sample('Mt. Coronet','Spring',29,30,["5%","5%","5%"],5,coronetRefs,'Sinnoh','Surf horde','1F West'),sample('Mt. Coronet','Summer / Winter',29,30,["2.5%","2.5%","2.5%"],5,coronetRefs,'Sinnoh','Surf horde','1F West'),sample('Mt. Coronet','All year',34,36,["85%","85%","85%"],0,coronetRefs,'Sinnoh','Surf','B1F')]),
 46:Object.freeze([sample('Mt. Moon','Spring',8,10,["10%","10%","10%"],0,mtmoon,'Kanto','Cave','1F'),sample('Mt. Moon','Spring',9,11,["80%","80%","80%"],0,mtmoon,'Kanto','Cave','B1F'),sample('Mt. Moon','Summer',9,11,["80%","80%","80%"],0,mtmoon,'Kanto','Cave','B1F'),sample('Mt. Moon','Autumn',9,11,["70%","70%","65%"],0,mtmoon,'Kanto','Cave','B1F'),sample('Mt. Moon','Spring',7,8,["5%","5%","5%"],3,mtmoon,'Kanto','Cave horde','B1F'),sample('Mt. Moon','Summer',7,8,["5%","5%","5%"],3,mtmoon,'Kanto','Cave horde','B1F'),sample('Mt. Moon','Winter',7,8,["3%","3%","3%"],3,mtmoon,'Kanto','Cave horde','B1F'),sample('Mt. Moon','Spring',10,12,["20%","20%","20%"],0,mtmoon,'Kanto','Cave','B2F')]),
 74:Object.freeze([sample('Mt. Moon','Winter',8,10,["45%","45%","40%"],0,mtmoon,'Kanto','Cave','1F'),sample('Mt. Moon','Winter',6,7,["2.5%","2.5%","3%"],3,mtmoon,'Kanto','Cave horde','1F'),sample('Mt. Moon','Winter',9,11,["15%","15%","15%"],0,mtmoon,'Kanto','Cave','B1F'),sample('Mt. Moon','Winter',10,12,["40%","40%","40%"],0,mtmoon,'Kanto','Cave','B2F'),sample('Mt. Moon','Winter',8,9,["2.5%","2.5%","2%"],3,mtmoon,'Kanto','Cave horde','B2F'),sample('Oreburgh Mine','Spring / Summer / Autumn',7,9,["70%","70%","70%"],0,sinnohMine,'Sinnoh','Cave','RDC'),sample('Oreburgh Mine','Winter',7,9,["75%","75%","75%"],0,sinnohMine,'Sinnoh','Cave','RDC'),sample('Oreburgh Mine','Spring',5,6,["100%","100%","100%"],3,sinnohMine,'Sinnoh','Sweet Scent horde','RDC'),sample('Oreburgh Mine','Winter',5,6,["50%","50%","50%"],3,sinnohMine,'Sinnoh','Sweet Scent horde','RDC'),sample('Oreburgh Mine','Spring / Summer / Autumn',8,10,["65%","65%","65%"],0,sinnohMine,'Sinnoh','Cave','Ss1'),sample('Oreburgh Mine','Winter',8,10,["70%","70%","70%"],0,sinnohMine,'Sinnoh','Cave','Ss1'),sample('Oreburgh Mine','All year',12,13,["100%","100%","100%"],0,sinnohMine,'Sinnoh','Rock Smash','Ss1'),sample('Oreburgh Mine','Summer / Autumn',6,7,["50%","50%","50%"],3,sinnohMine,'Sinnoh','Sweet Scent horde','Ss1'),sample('Ravaged Path','Spring / Summer / Autumn',5,6,["20%","20%","15%"],0,sinnohRavaged,'Sinnoh','Cave'),sample('Ravaged Path','Winter',5,6,["40%","40%","35%"],0,sinnohRavaged,'Sinnoh','Cave'),sample('Ravaged Path','All year',12,13,["100%","100%","100%"],0,sinnohRavaged,'Sinnoh','Rock Smash'),sample('Ravaged Path','Autumn / Winter',3,4,["50%","50%","50%"],3,sinnohRavaged,'Sinnoh','Sweet Scent horde'),sample('Wayward Cave','Spring / Summer / Autumn',17,20,["25%","25%","25%"],0,waywardRefs,'Sinnoh','Cave','1F'),sample('Wayward Cave','Winter',17,20,["30%","30%","30%"],0,waywardRefs,'Sinnoh','Cave','1F'),sample('Wayward Cave','Spring / Winter',15,16,["2.5%","2.5%","2.5%"],3,waywardRefs,'Sinnoh','Cave horde','1F'),sample('Wayward Cave','All year',21,22,["100%","100%","100%"],0,waywardRefs,'Sinnoh','Rock Smash','1F'),sample('Wayward Cave','Spring / Autumn',18,20,["20%","20%","20%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Summer',18,20,["15%","15%","15%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Winter',18,20,["25%","25%","25%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Summer',15,16,["3.5%","3.5%","3.5%"],3,waywardRefs,'Sinnoh','Cave horde','B1F'),sample('Mt. Coronet','All year',14,17,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','Autumn',12,13,["2.5%","2.5%","2.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F East'),sample('Mt. Coronet','All year',18,19,["75%","75%","75%"],0,coronetRefs,'Sinnoh','Rock Smash','1F East'),sample('Mt. Coronet','Spring / Summer / Winter',17,20,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Autumn',17,20,["20%","20%","15%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Spring / Winter',15,16,["2.5%","2.5%","2.5%"],3,coronetRefs,'Sinnoh','Cave horde','1F West'),sample('Mt. Coronet','All year',21,22,["75%","75%","75%"],0,coronetRefs,'Sinnoh','Rock Smash','1F West'),sample('Mt. Coronet','All year',37,38,["40%","40%","40%"],0,coronetRefs,'Sinnoh','Rock Smash','B1F')]),
 // Matched Viridian Forest seasonal windows, reviewed 2026-12-08; no lure-only Bulbasaur rate inferred.
 10:Object.freeze([sample('Viridian Forest','Summer',5,7,["20%","30%","15%"],0,viridian,'Kanto','Tall Grass'),sample('Viridian Forest','Summer',3,5,["33.33%","50%","33.33%"],3,viridian,'Kanto','Sweet Scent horde'),sample('Viridian Forest','Autumn',3,5,["50%","50%","33.33%"],3,viridian,'Kanto','Sweet Scent horde')]),
 11:Object.freeze([sample('Viridian Forest','Summer',7,7,["10%","10%","10%"],0,viridian,'Kanto','Tall Grass'),sample('Viridian Forest','Winter',7,7,["10%","10%","5%"],0,viridian,'Kanto','Tall Grass')]),
 13:Object.freeze([sample('Viridian Forest','Summer',5,7,["20%","30%","15%"],0,viridian,'Kanto','Tall Grass'),sample('Viridian Forest','Summer',3,5,["33.33%","50%","33.33%"],3,viridian,'Kanto','Sweet Scent horde'),sample('Viridian Forest','Autumn',3,5,["50%","50%","33.33%"],3,viridian,'Kanto','Sweet Scent horde')]),
 14:Object.freeze([sample('Viridian Forest','Summer',7,7,["10%","10%","10%"],0,viridian,'Kanto','Tall Grass'),sample('Viridian Forest','Winter',7,7,["10%","10%","5%"],0,viridian,'Kanto','Tall Grass')]),
 165:Object.freeze([sample('Viridian Forest','Summer',5,7,["20%",null,null],0,viridian,'Kanto','Tall Grass'),sample('Viridian Forest','Spring',3,5,["50%",null,null],3,viridian,'Kanto','Sweet Scent horde')]),
 167:Object.freeze([sample('Viridian Forest','Summer',5,7,["5%",null,"20%"],0,viridian,'Kanto','Tall Grass'),sample('Viridian Forest','Summer',3,5,[null,null,"33.33%"],3,viridian,'Kanto','Sweet Scent horde')]),
 // Selected corroborated Giant Chasm and Dragonspiral Tower windows, 2026-12-08.
 // Match Golett 95%/5% pool by levels and rates: PikaMMO 1er = MMOBreeder 2F.
 132:Object.freeze([sample('Giant Chasm','Summer',54,56,["35%","35%","25%"],0,chasm,'Unova','Tall Grass','Forest'),sample('Giant Chasm','Spring',54,56,["2.5%","2.5%","2.5%"],5,chasm,'Unova','Tall Grass horde','Forest'),sample('Giant Chasm','Autumn',57,59,["5%","5%","5%"],5,chasm,'Unova','Shaking Grass horde','Forest')]),
 337:Object.freeze([sample('Giant Chasm','Summer',55,56,[null,null,"35%"],0,chasm,'Unova','Tall Grass','Forest'),sample('Giant Chasm','Autumn',54,56,[null,null,"5%"],5,chasm,'Unova','Tall Grass horde','Forest')]),
 338:Object.freeze([sample('Giant Chasm','Summer',55,56,["35%","35%",null],0,chasm,'Unova','Tall Grass','Forest'),sample('Giant Chasm','Autumn',54,56,["5%","5%",null],5,chasm,'Unova','Tall Grass horde','Forest')]),
 221:Object.freeze([sample('Giant Chasm','Winter',54,56,["42.5%","42.5%","42.5%"],0,chasm,'Unova','Tall Grass','Forest'),sample('Giant Chasm','Summer',54,56,["5%","5%","5%"],5,chasm,'Unova','Tall Grass horde','Forest'),sample('Giant Chasm','Winter',54,56,["25%","25%","20%"],0,chasm,'Unova','Cave','Cave')]),
 215:Object.freeze([sample('Giant Chasm','Autumn',55,56,[null,null,"20%"],0,chasm,'Unova','Cave','Cave'),sample('Giant Chasm','Autumn',52,53,[null,null,"1%"],5,chasm,'Unova','Cave horde','Cave'),sample('Mt. Coronet','Autumn / Winter',38,39,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','Autumn / Winter',38,39,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','Autumn / Winter',40,41,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','Autumn / Winter',39,40,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','Autumn / Winter',40,41,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','Winter',37,38,[null,null,"2.5%"],5,coronetRefs,'Sinnoh','Cave horde','5F'),sample('Mt. Coronet','Autumn / Winter',40,41,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','Autumn',37,38,[null,null,"2.5%"],5,coronetRefs,'Sinnoh','Cave horde','6F'),sample('Mt. Coronet','Autumn / Winter',14,15,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','Autumn / Winter',35,36,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','Autumn / Winter',17,19,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Autumn / Winter',35,36,[null,null,"5%"],0,coronetRefs,'Sinnoh','Cave','B1F')]),
 225:Object.freeze([sample('Giant Chasm','Winter',54,56,["20%","20%","15%"],0,chasm,'Unova','Tall Grass','Forest'),sample('Giant Chasm','Winter',54,56,["1%","1%","1%"],5,chasm,'Unova','Tall Grass horde','Forest')]),
 375:Object.freeze([sample('Giant Chasm','All year',54,56,["2.5%","2.5%","2.5%"],0,chasm,'Unova','Tall Grass','Forest'),sample('Giant Chasm','All year',57,59,["2.5%","2.5%","2.5%"],0,chasm,'Unova','Shaking Grass','Forest')]),
 35:Object.freeze([sample('Giant Chasm','All year',54,56,[null,null,"10%"],0,chasm,'Unova','Tall Grass','Forest'),sample('Mt. Moon','All year',9,11,[null,null,"10%"],0,mtmoon,'Kanto','Cave','1F'),sample('Mt. Moon','Winter',10,12,[null,null,"5%"],0,mtmoon,'Kanto','Cave','B1F'),sample('Mt. Moon','All year',11,13,[null,null,"10%"],0,mtmoon,'Kanto','Cave','B2F'),sample('Mt. Moon','All year',8,9,[null,null,"1%"],3,mtmoon,'Kanto','Cave horde','B2F'),sample('Mt. Coronet','All year',37,39,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','All year',37,39,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','All year',39,41,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','All year',38,40,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','All year',39,41,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','All year',39,41,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','All year',14,16,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','All year',34,36,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','All year',18,20,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','All year',34,36,[null,null,"10%"],0,coronetRefs,'Sinnoh','Cave','B1F')]),
 583:Object.freeze([sample('Giant Chasm','Winter',54,56,["20%","20%","15%"],0,chasm,'Unova','Cave','Cave'),sample('Giant Chasm','Spring',52,53,["2.5%","2.5%","2.5%"],5,chasm,'Unova','Cave horde','Cave')]),
 124:Object.freeze([sample('Giant Chasm','Spring',54,56,["5%","5%","5%"],0,chasm,'Unova','Cave','Cave'),sample('Ice Path','Spring / Autumn',31,33,["10%","10%","10%"],0,jynxIce,'Johto','Cave','1F'),sample('Ice Path','Summer',31,33,["5%","5%","5%"],0,jynxIce,'Johto','Cave','1F'),sample('Ice Path','Winter',31,33,["15%","15%","15%"],0,jynxIce,'Johto','Cave','1F')]),
 622:Object.freeze([sample('Dragonspiral Tower','All year',34,36,["95%","95%","95%"],0,dragonspiral,'Unova','Inside','2F'),sample('Dragonspiral Tower','All year',32,33,["5%","5%","5%"],5,dragonspiral,'Unova','Inside horde','2F')]),
 614:Object.freeze([sample('Dragonspiral Tower','Winter',37,38,["10%","10%","10%"],0,dragonspiral,'Unova','Shaking Grass','Entrance'),sample('Dragonspiral Tower','Winter',37,37,["2.5%","2.5%","2.5%"],5,dragonspiral,'Unova','Shaking Grass horde','Entrance')]),
 586:Object.freeze([sample('Dragonspiral Tower','All year',36,38,["30%","30%","40%"],0,dragonspiral,'Unova','Shaking Grass','Entrance'),sample('Dragonspiral Tower','Spring',34,35,["2.5%","2.5%","5%"],5,dragonspiral,'Unova','Shaking Grass horde','Entrance')]),
 // Selected matching Victory Road windows, 2026-12-08. RDC maps to 1F; outside pool explicitly separate.
 // Both sites collapse some differently labeled cave pools; use only matching rows, never sum duplicates.
 611:Object.freeze([sample('Victory Road','Summer',42,44,["20%","20%","20%"],0,victory,'Unova','Tall Grass','Outside'),sample('Victory Road','Spring',40,41,["2%","2%","2%"],5,victory,'Unova','Tall Grass horde','Outside'),sample('Victory Road','Autumn',42,44,["10%","10%","15%"],0,victory,'Unova','Tall Grass','Outside')]),
 631:Object.freeze([sample('Victory Road','Summer',42,44,["40%","40%","50%"],0,victory,'Unova','Tall Grass','Outside'),sample('Victory Road','Summer',40,41,["3%","3%","3%"],5,victory,'Unova','Tall Grass horde','Outside')]),
 619:Object.freeze([sample('Victory Road','Winter',42,44,["35%","35%","45%"],0,victory,'Unova','Tall Grass','Outside'),sample('Victory Road','Winter',40,41,["5%","5%","5%"],5,victory,'Unova','Tall Grass horde','Outside'),sample('Victory Road','Spring',40,41,["3%","3%","3%"],5,victory,'Unova','Tall Grass horde','Outside')]),
 629:Object.freeze([sample('Victory Road','Autumn',42,44,["30%","30%","25%"],0,victory,'Unova','Tall Grass','Outside'),sample('Victory Road','Autumn',40,41,["3%","3%","3%"],5,victory,'Unova','Tall Grass horde','Outside')]),
 627:Object.freeze([sample('Victory Road','Spring',42,44,["20%","20%",null],0,victory,'Unova','Tall Grass','Outside'),sample('Victory Road','Winter',42,44,["15%","15%",null],0,victory,'Unova','Tall Grass','Outside')]),
 633:Object.freeze([sample('Victory Road','Summer',43,45,["25%","25%","25%"],0,victory,'Unova','Cave','1F'),sample('Victory Road','Summer',41,42,["1.5%","1.5%","1.5%"],5,victory,'Unova','Cave horde','1F'),sample('Victory Road','Winter',43,45,["10%","10%","10%"],0,victory,'Unova','Cave','1F')]),
 632:Object.freeze([sample('Victory Road','Spring',43,45,["20%","20%","20%"],0,victory,'Unova','Cave','1F'),sample('Victory Road','Spring',41,42,["2.5%","2.5%","2.5%"],5,victory,'Unova','Cave horde','1F')]),
 621:Object.freeze([sample('Victory Road','Summer',43,45,["10%","10%","10%"],0,victory,'Unova','Cave','1F'),sample('Victory Road','Summer',41,42,["2.5%","2.5%","2.5%"],5,victory,'Unova','Cave horde','1F')]),
 95:Object.freeze([sample('Victory Road','Winter',43,45,["15%","15%","15%"],0,victory,'Unova','Cave','1F'),sample('Victory Road','Winter',41,42,["2.5%","2.5%","2.5%"],5,victory,'Unova','Cave horde','1F'),sample('Mt. Moon','All year',8,9,["5%","5%","5%"],0,mtmoon,'Kanto','Cave','1F'),sample('Mt. Moon','Spring',9,10,["5%","5%","2.5%"],0,mtmoon,'Kanto','Cave','B1F'),sample('Mt. Moon','All year',10,11,["5%","5%","5%"],0,mtmoon,'Kanto','Cave','B2F'),sample('Mt. Moon','Autumn',8,9,["2.5%","2.5%","2%"],3,mtmoon,'Kanto','Cave horde','B2F'),sample('Oreburgh Mine','Spring / Summer / Autumn',8,8,["10%","10%","10%"],0,sinnohMine,'Sinnoh','Cave','RDC'),sample('Oreburgh Mine','Winter',8,8,["15%","15%","15%"],0,sinnohMine,'Sinnoh','Cave','RDC'),sample('Oreburgh Mine','Autumn',5,6,["50%","50%","50%"],3,sinnohMine,'Sinnoh','Sweet Scent horde','RDC'),sample('Oreburgh Mine','Spring / Summer / Autumn',9,9,["10%","10%","10%"],0,sinnohMine,'Sinnoh','Cave','Ss1'),sample('Oreburgh Mine','Winter',9,9,["15%","15%","15%"],0,sinnohMine,'Sinnoh','Cave','Ss1'),sample('Oreburgh Mine','Spring / Summer / Autumn',6,7,["50%","50%","50%"],3,sinnohMine,'Sinnoh','Sweet Scent horde','Ss1'),sample('Oreburgh Mine','Winter',6,7,["100%","100%","100%"],3,sinnohMine,'Sinnoh','Sweet Scent horde','Ss1'),sample('Wayward Cave','All year',18,20,["15%","15%","15%"],0,waywardRefs,'Sinnoh','Cave','1F'),sample('Wayward Cave','Summer / Autumn',15,16,["2.5%","2.5%","2.5%"],3,waywardRefs,'Sinnoh','Cave horde','1F'),sample('Wayward Cave','Spring / Summer / Autumn',18,20,["15%","15%","15%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Winter',18,20,["20%","20%","20%"],0,waywardRefs,'Sinnoh','Cave','B1F'),sample('Wayward Cave','Winter',15,16,["5%","5%","5%"],3,waywardRefs,'Sinnoh','Cave horde','B1F')]),
 526:Object.freeze([sample('Victory Road','All year',45,47,["15%","15%","15%"],0,victory,'Unova','Rock Smash','Outside')]),
 // Selected matching Route 9 ordinary windows, 2026-12-08. Shaking Grass is the source habitat label, not a verified Phenomenon trigger.
 578:Object.freeze([sample('Route 9','Spring',35,37,["20%","20%","10%"],0,unova9,'Unova','Tall Grass'),sample('Route 9','Spring',38,40,["20%","20%","10%"],0,unova9,'Unova','Shaking Grass'),sample('Route 9','Spring',36,37,["5%","5%","2%"],5,unova9,'Unova','Shaking Grass horde'),sample('Route 9','Winter',33,34,["5%","5%","5%"],5,unova9,'Unova','Tall Grass horde')]),
 569:Object.freeze([sample('Route 9','Spring',36,37,["10%","10%","10%"],0,unova9,'Unova','Tall Grass'),sample('Route 9','Autumn',36,37,["2%","2%","2%"],5,unova9,'Unova','Shaking Grass horde')]),
 575:Object.freeze([sample('Route 9','Summer',35,37,["15%","15%","20%"],0,unova9,'Unova','Tall Grass'),sample('Route 9','Summer',33,34,["2%","2%","3%"],5,unova9,'Unova','Tall Grass horde'),sample('Route 9','Autumn',33,34,["5%","5%","5%"],5,unova9,'Unova','Tall Grass horde')]),
 510:Object.freeze([sample('Route 9','All year',35,37,[null,null,"15%"],0,unova9,'Unova','Tall Grass'),sample('Route 9','Spring',36,37,[null,null,"3%"],5,unova9,'Unova','Shaking Grass horde'),sample('Route 9','Winter',36,37,[null,null,"2.5%"],5,unova9,'Unova','Shaking Grass horde')]),
 572:Object.freeze([sample('Route 9','Winter',35,37,["25%","25%","10%"],0,unova9,'Unova','Tall Grass'),sample('Route 9','Winter',36,37,["5%","5%","2.5%"],5,unova9,'Unova','Shaking Grass horde'),sample('Route 9','Summer',36,37,["3%","3%","3%"],5,unova9,'Unova','Shaking Grass horde')]),
 89:Object.freeze([sample('Route 9','Summer',38,40,["10%","10%","10%"],0,unova9,'Unova','Shaking Grass'),sample('Route 9','Summer',38,38,["2%","2%","2%"],5,unova9,'Unova','Shaking Grass horde')]),
 624:Object.freeze([sample('Route 9','Autumn',35,37,["20%","20%","25%"],0,unova9,'Unova','Tall Grass'),sample('Route 9','Autumn',38,40,["20%","20%","25%"],0,unova9,'Unova','Shaking Grass')]),
 302:Object.freeze([sample('Route 9','Autumn',35,37,["10%","10%","10%"],0,unova9,'Unova','Tall Grass'),sample('Route 9','Autumn',36,37,["3%","3%","3%"],5,unova9,'Unova','Shaking Grass horde'),sample('Sky Pillar','Spring / Summer / Winter',37,40,["20%","20%","15%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Autumn',37,40,["25%","25%","20%"],0,skyRefs,'Hoenn','Cave','2F'),sample('Sky Pillar','Summer',35,37,["2.5%","2.5%","2.5%"],5,skyRefs,'Hoenn','Cave horde','2F'),sample('Sky Pillar','Autumn',35,37,["5%","5%","5%"],5,skyRefs,'Hoenn','Cave horde','2F'),sample('Victory Road','Spring / Summer',43,45,["10%","10%","10%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Autumn',43,45,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Winter',43,45,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B1F'),sample('Victory Road','Autumn',41,42,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B1F'),sample('Victory Road','Spring / Summer',44,46,["15%","15%","15%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Autumn',44,46,["25%","25%","25%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Winter',44,46,["20%","20%","20%"],0,hoennVictory,'Hoenn','Cave','B2F'),sample('Victory Road','Spring',42,43,["2.5%","2.5%","2.5%"],5,hoennVictory,'Hoenn','Cave horde','B2F')]),
 88:Object.freeze([sample('Route 9','Spring',35,37,["10%","10%","10%"],0,unova9,'Unova','Tall Grass'),sample('Route 9','Spring',33,34,["5%","5%","5%"],5,unova9,'Unova','Tall Grass horde')]),
 // Selected paired Route 6 source windows, 2026-12-08; not complete pools or independent in-game confirmation.
 585:Object.freeze([sample('Route 6','All year',24,26,["20%","20%","30%"],0,unova6,'Unova','Tall Grass'),sample('Route 6','All year',25,26,["5%","5%","5%"],5,unova6,'Unova','Shaking Grass horde')]),
 588:Object.freeze([sample('Route 6','Autumn',24,25,["25%","25%","20%"],0,unova6,'Unova','Tall Grass'),sample('Route 6','Summer',22,23,["2.5%","2.5%","2.5%"],5,unova6,'Unova','Tall Grass horde')]),
 590:Object.freeze([sample('Route 6','Spring',24,25,["15%","15%","20%"],0,unova6,'Unova','Tall Grass'),sample('Route 6','Autumn',22,23,["2%","2%","3%"],5,unova6,'Unova','Tall Grass horde')]),
 616:Object.freeze([sample('Route 6','Summer',24,25,["15%","15%","15%"],0,unova6,'Unova','Tall Grass'),sample('Route 6','Summer',22,23,["2.5%","2.5%","2.5%"],5,unova6,'Unova','Tall Grass horde')]),
 541:Object.freeze([sample('Route 6','Summer',24,26,["15%","15%","5%"],0,unova6,'Unova','Tall Grass'),sample('Route 6','Spring',22,23,["5%","5%","5%"],5,unova6,'Unova','Tall Grass horde'),sample('Route 6','Autumn',22,23,["3%","3%","2%"],5,unova6,'Unova','Tall Grass horde')]),
 520:Object.freeze([sample('Route 6','Autumn',24,26,["15%","15%",null],0,unova6,'Unova','Tall Grass')]),
 582:Object.freeze([sample('Route 6','Winter',24,26,["15%","15%","15%"],0,unova6,'Unova','Tall Grass')]),
 191:Object.freeze([sample('Route 6','Spring',24,25,["10%","10%",null],0,unova6,'Unova','Tall Grass')]),
 77:Object.freeze([sample('Route 6','Summer',24,25,["5%","5%","5%"],0,unova6,'Unova','Tall Grass')]),
 60:Object.freeze([sample('Route 6','Spring',30,40,["30%","30%","50%"],0,unova6,'Unova','Super Rod')]),
 61:Object.freeze([sample('Route 6','Spring',30,40,["10%","10%","20%"],0,unova6,'Unova','Super Rod')]),
 // Mistralton Cave: PikaMMO RDC/1er correspond to MMOBreeder 1F/2F by matching pools.
 // Selected ordinary windows checked 2026-12-08; no lure, rocks or dust-cloud rates inferred.
 304:Object.freeze([sample('Mistralton Cave','Winter',32,34,["20%","20%","20%"],0,mistralton,'Unova','Cave','1F'),sample('Mistralton Cave','Winter',30,31,["2.5%","2.5%","2%"],5,mistralton,'Unova','Cave horde','1F'),sample('Mistralton Cave','Autumn',30,31,["5%","5%","5%"],5,mistralton,'Unova','Cave horde','2F')]),
 527:Object.freeze([sample('Mistralton Cave','Spring',32,33,["30%","30%","40%"],0,mistralton,'Unova','Cave','1F'),sample('Mistralton Cave','Spring',30,31,["2.5%","2.5%","3%"],5,mistralton,'Unova','Cave horde','1F'),sample('Mistralton Cave','Summer',30,31,["2.5%","2.5%","3%"],5,mistralton,'Unova','Cave horde','2F')]),
 610:Object.freeze([sample('Mistralton Cave','Summer',32,34,["30%","30%","30%"],0,mistralton,'Unova','Cave','1F'),sample('Mistralton Cave','Summer',32,34,["30%","30%","30%"],0,mistralton,'Unova','Cave','2F'),sample('Mistralton Cave','Winter',32,34,["10%","10%","10%"],0,mistralton,'Unova','Cave','2F')]),
 // Selected cross-checked cave windows, 2026-12-08. Rock Smash, lure and phenomena excluded here.
 595:Object.freeze([sample('Chargestone Cave','Summer',27,29,["42.5%","42.5%","42.5%"],0,chargestone,'Unova','Cave','1F'),sample('Chargestone Cave','Summer',25,26,["5%","5%","5%"],5,chargestone,'Unova','Cave horde','1F'),sample('Chargestone Cave','Summer',27,29,["40%","40%","40%"],0,chargestone,'Unova','Cave','B1F'),sample('Chargestone Cave','Spring',25,26,["2.5%","2.5%","2.5%"],5,chargestone,'Unova','Cave horde','B1F'),sample('Chargestone Cave','Summer',27,29,["35%","35%","35%"],0,chargestone,'Unova','Cave','B2F'),sample('Chargestone Cave','Summer',25,26,["3%","3%","3%"],5,chargestone,'Unova','Cave horde','B2F')]),
 597:Object.freeze([sample('Chargestone Cave','Spring',27,29,["25%","25%","25%"],0,chargestone,'Unova','Cave','1F'),sample('Chargestone Cave','Spring',25,26,["5%","5%","5%"],5,chargestone,'Unova','Cave horde','1F'),sample('Chargestone Cave','Spring',25,26,["3%","3%","3%"],5,chargestone,'Unova','Cave horde','B2F')]),
 599:Object.freeze([sample('Chargestone Cave','Winter',27,29,["25%","25%","25%"],0,chargestone,'Unova','Cave','1F'),sample('Chargestone Cave','Winter',25,26,["2.5%","2.5%","2.5%"],5,chargestone,'Unova','Cave horde','1F'),sample('Chargestone Cave','Winter',25,26,["5%","5%","5%"],5,chargestone,'Unova','Cave horde','B1F'),sample('Chargestone Cave','Winter',25,26,["3%","3%","3%"],5,chargestone,'Unova','Cave horde','B2F')]),
 525:Object.freeze([sample('Chargestone Cave','Winter',27,29,["15%","15%","15%"],0,chargestone,'Unova','Cave','1F'),sample('Chargestone Cave','Winter',25,26,["2.5%","2.5%","2.5%"],5,chargestone,'Unova','Cave horde','1F'),sample('Chargestone Cave','Autumn',25,26,["3%","3%","3%"],5,chargestone,'Unova','Cave horde','B2F')]),
 299:Object.freeze([sample('Chargestone Cave','Winter',27,29,["15%","15%","15%"],0,chargestone,'Unova','Cave','1F'),sample('Chargestone Cave','Winter',27,29,["15%","15%","15%"],0,chargestone,'Unova','Cave','B1F'),sample('Chargestone Cave','Winter',27,29,["15%","15%","15%"],0,chargestone,'Unova','Cave','B2F'),sample('Mt. Coronet','All year',37,39,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','2F'),sample('Mt. Coronet','All year',37,39,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','3F'),sample('Mt. Coronet','All year',39,41,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','4F North'),sample('Mt. Coronet','All year',38,40,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','4F South'),sample('Mt. Coronet','All year',42,43,["20%","20%","20%"],0,coronetRefs,'Sinnoh','Rock Smash','4F South'),sample('Mt. Coronet','All year',39,41,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','5F'),sample('Mt. Coronet','All year',39,41,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','6F'),sample('Mt. Coronet','All year',14,16,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','1F East'),sample('Mt. Coronet','All year',18,19,["25%","25%","25%"],0,coronetRefs,'Sinnoh','Rock Smash','1F East'),sample('Mt. Coronet','All year',35,36,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','1F North'),sample('Mt. Coronet','All year',18,19,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','1F West'),sample('Mt. Coronet','Summer / Autumn',15,16,["2%","2%","2%"],3,coronetRefs,'Sinnoh','Cave horde','1F West'),sample('Mt. Coronet','All year',21,22,["25%","25%","25%"],0,coronetRefs,'Sinnoh','Rock Smash','1F West'),sample('Mt. Coronet','All year',35,36,["5%","5%","5%"],0,coronetRefs,'Sinnoh','Cave','B1F'),sample('Mt. Coronet','All year',37,38,["25%","25%","25%"],0,coronetRefs,'Sinnoh','Rock Smash','B1F')]),
 602:Object.freeze([sample('Chargestone Cave','All year',28,29,["2.5%","2.5%","2.5%"],0,chargestone,'Unova','Cave','1F'),sample('Chargestone Cave','All year',28,29,["5%","5%","5%"],0,chargestone,'Unova','Cave','B1F'),sample('Chargestone Cave','All year',28,29,["10%","10%","10%"],0,chargestone,'Unova','Cave','B2F'),sample('Chargestone Cave','All year',25,26,["2%","2%","2%"],5,chargestone,'Unova','Cave horde','B2F')]),
 // Selected matching Desert Resort ordinary encounter rows, checked 2026-12-08.
 // Lure and Phenomenon entries are not ordinary encounter samples.
 551:Object.freeze([sample('Desert Resort','Autumn',19,22,["40%","40%","15%"],0,desert,'Unova','Tall Grass','Outside'),sample('Desert Resort','Autumn',17,18,["2.5%","2.5%",null],3,desert,'Unova','Tall Grass horde','Outside'),sample('Desert Resort','Autumn',20,22,["35%","35%","15%"],0,desert,'Unova','Tall Grass','Inside')]),
 554:Object.freeze([sample('Desert Resort','Summer',19,22,["25%","25%","30%"],0,desert,'Unova','Tall Grass','Outside'),sample('Desert Resort','Summer',17,18,["5%","5%","5%"],3,desert,'Unova','Tall Grass horde','Outside'),sample('Desert Resort','Spring',20,22,["20%","20%","25%"],0,desert,'Unova','Tall Grass','Inside')]),
 557:Object.freeze([sample('Desert Resort','All year',20,22,["10%","10%","15%"],0,desert,'Unova','Tall Grass','Outside'),sample('Desert Resort','Winter',17,18,["2.5%","2.5%","5%"],3,desert,'Unova','Tall Grass horde','Outside'),sample('Desert Resort','All year',21,22,["10%","10%","15%"],0,desert,'Unova','Tall Grass','Inside'),sample('Desert Resort','Summer',18,19,["2.5%","2.5%","2.5%"],3,desert,'Unova','Tall Grass horde','Inside')]),
 556:Object.freeze([sample('Desert Resort','Spring',20,22,["15%","15%","20%"],0,desert,'Unova','Tall Grass','Outside'),sample('Desert Resort','Spring',17,18,["2.5%","2.5%","3%"],3,desert,'Unova','Tall Grass horde','Outside'),sample('Desert Resort','Spring',22,23,["15%","15%","20%"],0,desert,'Unova','Tall Grass','Inside'),sample('Desert Resort','Spring',18,19,["2.5%","2.5%","3%"],3,desert,'Unova','Tall Grass horde','Inside')]),
 559:Object.freeze([sample('Desert Resort','Autumn',19,21,["10%","10%","30%"],0,desert,'Unova','Tall Grass','Outside'),sample('Desert Resort','Autumn',17,18,["2.5%","2.5%","5%"],3,desert,'Unova','Tall Grass horde','Outside')]),
 27:Object.freeze([sample('Desert Resort','All year',21,22,["15%","15%","10%"],0,desert,'Unova','Tall Grass','Inside'),sample('Desert Resort','Spring',18,19,["2.5%","2.5%","2%"],3,desert,'Unova','Tall Grass horde','Inside'),sample('Desert Resort','All year',20,22,["10%","10%","5%"],0,desert,'Unova','Tall Grass','Outside'),sample('Mt. Moon','Summer',8,10,["20%","20%","10%"],0,mtmoon,'Kanto','Cave','1F'),sample('Mt. Moon','Summer',6,7,["2.5%","2.5%","2%"],3,mtmoon,'Kanto','Cave horde','1F'),sample('Mt. Moon','Winter',10,12,["20%","20%","10%"],0,mtmoon,'Kanto','Cave','B2F'),sample('Mt. Moon','Autumn',8,9,["2.5%","2.5%","2%"],3,mtmoon,'Kanto','Cave horde','B2F')]),
 328:Object.freeze([sample('Desert Resort','Summer',22,23,["10%","10%","10%"],0,desert,'Unova','Tall Grass','Inside'),sample('Desert Resort','Summer',18,19,["2.5%","2.5%","2.5%"],3,desert,'Unova','Tall Grass horde','Inside')]),
 561:Object.freeze([sample('Desert Resort','Autumn',21,22,["10%","10%","10%"],0,desert,'Unova','Tall Grass','Inside'),sample('Desert Resort','Autumn',18,19,["2.5%","2.5%","3%"],3,desert,'Unova','Tall Grass horde','Inside')]),
 // Selected corroborated Pinwheel Forest windows; source habitat labels, not verified triggers.
 543:Object.freeze([sample('Pinwheel Forest','Autumn',16,17,["20%","20%","50%"],0,pinwheel,'Unova','Tall Grass','Inside'),sample('Pinwheel Forest','Autumn',13,14,["5%","5%","5%"],3,pinwheel,'Unova','Tall Grass horde','Inside')]),
 540:Object.freeze([sample('Pinwheel Forest','Summer',15,16,["30%","30%","15%"],0,pinwheel,'Unova','Tall Grass','Inside'),sample('Pinwheel Forest','Summer',13,14,["3%","3%","2%"],3,pinwheel,'Unova','Tall Grass horde','Inside')]),
 546:Object.freeze([sample('Pinwheel Forest','Spring',15,16,["20%","20%","20%"],0,pinwheel,'Unova','Tall Grass','Inside'),sample('Pinwheel Forest','Spring',13,14,["2.5%","2.5%","3%"],3,pinwheel,'Unova','Tall Grass horde','Inside')]),
 548:Object.freeze([sample('Pinwheel Forest','Spring',15,16,["20%","20%","10%"],0,pinwheel,'Unova','Tall Grass','Inside'),sample('Pinwheel Forest','Spring',13,14,["2.5%","2.5%","2%"],3,pinwheel,'Unova','Tall Grass horde','Inside')]),
 532:Object.freeze([sample('Pinwheel Forest','Autumn',13,14,["30%","30%","50%"],0,pinwheel,'Unova','Tall Grass','Outside'),sample('Pinwheel Forest','Autumn',10,11,["2.5%","2.5%","5%"],3,pinwheel,'Unova','Tall Grass horde','Outside')]),
 535:Object.freeze([sample('Pinwheel Forest','Spring',12,15,["20%","20%","35%"],0,pinwheel,'Unova','Tall Grass','Outside'),sample('Pinwheel Forest','Spring',12,13,["2.5%","2.5%","5%"],3,pinwheel,'Unova','Shaking Grass horde','Outside')]),
 453:Object.freeze([sample('Pinwheel Forest','Spring',13,15,["10%","10%","15%"],0,pinwheel,'Unova','Tall Grass','Outside')]),
 538:Object.freeze([sample('Pinwheel Forest','Winter',11,12,["10%","10%","10%"],0,pinwheel,'Unova','Tall Grass','Outside')]),
 287:Object.freeze([sample('Pinwheel Forest','Autumn',15,17,["7.5%","7.5%","7.5%"],0,pinwheel,'Unova','Tall Grass','Inside')]),
 511:Object.freeze([sample('Pinwheel Forest','Spring',15,17,["7.5%","7.5%","7.5%"],0,pinwheel,'Unova','Tall Grass','Inside')]),
 513:Object.freeze([sample('Pinwheel Forest','Summer',15,17,["7.5%","7.5%","7.5%"],0,pinwheel,'Unova','Tall Grass','Inside')]),
 515:Object.freeze([sample('Pinwheel Forest','Winter',15,17,["7.5%","7.5%","7.5%"],0,pinwheel,'Unova','Tall Grass','Inside')]),
 // Selected matching Route 2 and Route 3 source windows, reviewed 2026-12-08.
 // Shaking Grass is the source habitat label, not a verified Phenomenon trigger.
 39:Object.freeze([sample('Route 2','All year',4,6,["10%","10%","10%"],0,unova2,'Unova','Tall Grass'),sample('Route 2','Winter',2,3,["50%","50%","50%"],3,unova2,'Unova','Sweet Scent horde')]),
 108:Object.freeze([sample('Route 2','All year',4,4,["5%","5%","5%"],0,unova2,'Unova','Tall Grass')]),
 504:Object.freeze([sample('Route 2','Spring',4,6,["35%","35%","25%"],0,unova2,'Unova','Tall Grass'),sample('Route 2','Spring',2,3,["100%","100%","100%"],3,unova2,'Unova','Sweet Scent horde')]),
 506:Object.freeze([sample('Route 2','Summer',4,6,["40%","40%","30%"],0,unova2,'Unova','Tall Grass'),sample('Route 2','Summer',2,3,["100%","100%","50%"],3,unova2,'Unova','Sweet Scent horde')]),
 509:Object.freeze([sample('Route 2','Autumn',4,6,["10%","10%","40%"],0,unova2,'Unova','Tall Grass'),sample('Route 2','Autumn',2,3,[null,null,"50%"],3,unova2,'Unova','Sweet Scent horde')]),
 522:Object.freeze([sample('Route 3','Spring',10,13,["20%","20%","25%"],0,unova3,'Unova','Shaking Grass'),sample('Route 3','Spring',8,9,["2.5%","2.5%","5%"],3,unova3,'Unova','Shaking Grass horde')]),
 406:Object.freeze([sample('Route 3','Spring',10,13,["10%","10%",null],0,unova3,'Unova','Shaking Grass'),sample('Route 3','Spring',8,9,["2.5%","2.5%",null],3,unova3,'Unova','Shaking Grass horde'),sample('Eterna Forest','Spring',13,14,["25%","25%",null],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer / Autumn / Winter',13,14,["15%","15%",null],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',11,12,["2%","2%",null],3,eternaRefs,'Sinnoh','Tall Grass horde')]),
 193:Object.freeze([sample('Route 3','Summer',9,12,["15%","15%",null],0,unova3,'Unova','Shaking Grass'),sample('Route 3','Summer',8,9,["2.5%","2.5%",null],3,unova3,'Unova','Shaking Grass horde')]),
 519:Object.freeze([sample('Route 3','Autumn',10,13,["25%","25%","10%"],0,unova3,'Unova','Shaking Grass'),sample('Route 3','Summer',8,9,["2.5%","2.5%",null],3,unova3,'Unova','Shaking Grass horde')]),
 // Johto and Sinnoh selected windows corroborated by paired public references, 2026-12-08.
 21:Object.freeze([sample('Route 29','Autumn',2,4,["10%","10%","15%"],0,johto29,'Johto','Headbutt')]),
 187:Object.freeze([sample('Route 29','Spring',3,3,["10%","10%",null],0,johto29,'Johto','Tall Grass'),sample('Route 29','Spring',2,2,["50%","100%",null],3,johto29,'Johto','Sweet Scent horde')]),
 204:Object.freeze([sample('Route 29','Summer',2,4,["40%","40%","40%"],0,johto29,'Johto','Headbutt')]),
 396:Object.freeze([sample('Route 201','Spring',2,3,["50%","50%","10%"],0,sinnoh201,'Sinnoh','Tall Grass'),sample('Route 201','Spring',2,2,["50%","50%",null],3,sinnoh201,'Sinnoh','Sweet Scent horde')]),
 399:Object.freeze([sample('Route 201','Winter',2,4,["75%","75%","75%"],0,sinnoh201,'Sinnoh','Tall Grass'),sample('Route 201','Winter',2,2,["100%","100%","100%"],3,sinnoh201,'Sinnoh','Sweet Scent horde'),sample('Eterna Forest','Spring / Summer',13,14,["5%","10%","5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',13,14,["10%","10%","5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Winter',13,14,["20%","20%","15%"],0,eternaRefs,'Sinnoh','Tall Grass')]),
 401:Object.freeze([sample('Route 201','Summer',3,3,["15%",null,"50%"],0,sinnoh201,'Sinnoh','Tall Grass'),sample('Route 201','Summer',2,2,["33.33%",null,"50%"],3,sinnoh201,'Sinnoh','Sweet Scent horde'),sample('Eterna Forest','Spring / Summer',14,15,["5%",null,"10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',14,15,["5%",null,"5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Winter',14,15,[null,null,"10%"],0,eternaRefs,'Sinnoh','Tall Grass')]),
 // Hoenn paired community reference examples reviewed 2026-12-08; selected windows only.
 261:Object.freeze([sample('Route 101','Autumn',2,3,["40%","40%","50%"],0,hoenn101,'Hoenn','Grass'),sample('Route 101','Autumn',2,2,["100%","100%","100%"],3,hoenn101,'Hoenn','Sweet Scent horde')]),
 263:Object.freeze([sample('Route 101','Winter',2,3,["40%","40%","45%"],0,hoenn101,'Hoenn','Grass'),sample('Route 101','Winter',2,2,["100%","100%","100%"],3,hoenn101,'Hoenn','Sweet Scent horde')]),
 265:Object.freeze([sample('Route 101','Summer',2,3,["50%","50%","30%"],0,hoenn101,'Hoenn','Grass'),sample('Route 101','Spring',2,2,["100%","100%","100%"],3,hoenn101,'Hoenn','Sweet Scent horde'),sample('Eterna Forest','Spring',13,14,["15%","15%","5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer',13,14,["25%","25%","15%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Autumn',13,14,["20%","25%","5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Winter',13,14,["10%","10%","5%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer',11,12,["2.5%","2.5%","2.5%"],3,eternaRefs,'Sinnoh','Tall Grass horde')]),
 270:Object.freeze([sample('Route 102','Spring',3,4,["15%","15%","20%"],0,hoenn102,'Hoenn','Grass'),sample('Route 102','Spring',2,2,["33.33%","33.33%","50%"],3,hoenn102,'Hoenn','Sweet Scent horde')]),
 273:Object.freeze([sample('Route 102','Spring',3,4,["20%","20%","15%"],0,hoenn102,'Hoenn','Grass'),sample('Route 102','Spring',2,2,["33.33%","33.33%","50%"],3,hoenn102,'Hoenn','Sweet Scent horde')]),
 280:Object.freeze([sample('Route 102','All year',4,4,["5%","5%","5%"],0,hoenn102,'Hoenn','Grass'),sample('Route 102','Spring',2,2,["33.33%","33.33%",null],3,hoenn102,'Hoenn','Sweet Scent horde')]),
 283:Object.freeze([sample('Route 102','Summer',27,28,[null,null,"20%"],0,hoenn102,'Hoenn','Surf'),sample('Route 102','Summer',24,26,[null,null,"2.5%"],5,hoenn102,'Hoenn','Surf horde')]),
 183:Object.freeze([sample('Route 102','Winter',27,28,["45%","45%","30%"],0,hoenn102,'Hoenn','Surf'),sample('Route 102','Winter',24,26,["5%","5%","5%"],5,hoenn102,'Hoenn','Surf horde')]),
 118:Object.freeze([sample('Route 102','Autumn',27,28,["25%","25%","25%"],0,hoenn102,'Hoenn','Surf'),sample('Route 102','Autumn',24,26,["5%","5%","5%"],5,hoenn102,'Hoenn','Surf horde'),sample('Victory Road','Spring / Summer / Winter',5,10,["35%","35%","35%"],0,hoennVictory,'Hoenn','Old Rod','B2F'),sample('Victory Road','Autumn',5,10,["50%","50%","50%"],0,hoennVictory,'Hoenn','Old Rod','B2F'),sample('Victory Road','Spring / Summer / Winter',20,30,["20%","20%","20%"],0,hoennVictory,'Hoenn','Good Rod','B2F'),sample('Victory Road','Autumn',20,30,["30%","30%","30%"],0,hoennVictory,'Hoenn','Good Rod','B2F')]),
 16:Object.freeze([sample('Route 1','Summer',2,5,['40%','50%','10%'],0,sampleRoute1),sample('Route 1','Autumn',2,3,['100%','100%',null],3,sampleRoute1)]),
 17:Object.freeze([sample('Berry Forest','Autumn',43,45,['35%','40%',null],0,sampleBerryForest),sample('Berry Forest','Summer',41,43,['5%','5%',null],5,sampleBerryForest)]),
 19:Object.freeze([sample('Route 1','Winter',2,4,['50%','50%','55%'],0,sampleRoute1),sample('Route 1','Summer',2,3,['50%','50%','100%'],3,[...sampleRoute1,summerHordes]),sample('Sprout Tower','Spring',5,7,["95%","95%","50%"],0,sproutRefs,'Johto','Cave','1er (source floor)'),sample('Sprout Tower','Spring',3,4,["5%","5%","2.5%"],3,sproutRefs,'Johto','Cave horde','1er (source floor)'),sample('Sprout Tower','Summer',5,7,["95%","95%","50%"],0,sproutRefs,'Johto','Cave','1er (source floor)'),sample('Sprout Tower','Summer',3,4,["5%","5%","2.5%"],3,sproutRefs,'Johto','Cave horde','1er (source floor)'),sample('Sprout Tower','Autumn',5,7,["95%","95%","30%"],0,sproutRefs,'Johto','Cave','1er (source floor)'),sample('Sprout Tower','Autumn',3,4,["5%","5%","2%"],3,sproutRefs,'Johto','Cave horde','1er (source floor)'),sample('Sprout Tower','Winter',5,7,["95%","95%","50%"],0,sproutRefs,'Johto','Cave','1er (source floor)'),sample('Sprout Tower','Winter',3,4,["5%","5%","2.5%"],3,sproutRefs,'Johto','Cave horde','1er (source floor)'),sample('Sprout Tower','Spring',6,7,["95%","95%","50%"],0,sproutRefs,'Johto','Cave','2em (source floor)'),sample('Sprout Tower','Spring',3,4,["5%","5%","2.5%"],3,sproutRefs,'Johto','Cave horde','2em (source floor)'),sample('Sprout Tower','Summer',6,7,["95%","95%","50%"],0,sproutRefs,'Johto','Cave','2em (source floor)'),sample('Sprout Tower','Summer',3,4,["5%","5%","2.5%"],3,sproutRefs,'Johto','Cave horde','2em (source floor)'),sample('Sprout Tower','Autumn',6,7,["95%","95%","30%"],0,sproutRefs,'Johto','Cave','2em (source floor)'),sample('Sprout Tower','Autumn',3,4,["5%","5%","2%"],3,sproutRefs,'Johto','Cave horde','2em (source floor)'),sample('Sprout Tower','Winter',6,7,["95%","95%","50%"],0,sproutRefs,'Johto','Cave','2em (source floor)'),sample('Sprout Tower','Winter',3,4,["5%","5%","2.5%"],3,sproutRefs,'Johto','Cave horde','2em (source floor)')]),
 // Additional paired community reference samples reviewed 2026-12-08. Partial pools only.
 25:Object.freeze([sample('Route 1','All year',2,2,["5%","5%","5%"],0,sampleRoute1),sample('Viridian Forest','Winter',5,7,["15%","15%","15%"],0,viridian,'Kanto','Tall Grass'),sample('Viridian Forest','Winter',3,5,["100%","100%","50%"],3,viridian,'Kanto','Sweet Scent horde')]),
 43:Object.freeze([sample('Berry Forest','All year',42,44,[null,null,"5%"],0,sampleBerryForest),sample('Viridian Forest','Spring',4,6,[null,null,"25%"],0,viridian,'Kanto','Tall Grass'),sample('Viridian Forest','Spring',3,5,[null,null,"50%"],3,viridian,'Kanto','Sweet Scent horde'),sample('Eterna Forest','Spring',14,15,[null,null,"10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Spring',11,12,[null,null,"2.5%"],3,eternaRefs,'Sinnoh','Tall Grass horde')]),
 44:Object.freeze([sample('Berry Forest','Spring',43,45,[null,null,"30%"],0,sampleBerryForest)]),
 48:Object.freeze([sample('Berry Forest','Summer',42,44,["5%",null,"15%"],0,sampleBerryForest)]),
 49:Object.freeze([sample('Berry Forest','Summer',44,45,[null,null,"15%"],0,sampleBerryForest),sample('Berry Forest','Summer',41,43,[null,null,"2.5%"],5,sampleBerryForest)]),
 69:Object.freeze([sample('Berry Forest','All year',42,44,["5%","5%",null],0,sampleBerryForest),sample('Eterna Forest','Spring',14,15,["10%","10%",null],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Spring',11,12,["2.5%","2.5%",null],3,eternaRefs,'Sinnoh','Tall Grass horde')]),
 70:Object.freeze([sample('Berry Forest','Spring',43,45,["30%","30%",null],0,sampleBerryForest),sample('Berry Forest','Spring',41,43,["2%","2%",null],5,sampleBerryForest)]),
 96:Object.freeze([sample('Berry Forest','Winter',42,44,[null,null,"10%"],0,sampleBerryForest)]),
 97:Object.freeze([sample('Berry Forest','Autumn',44,45,[null,null,"15%"],0,sampleBerryForest),sample('Berry Forest','Autumn',41,43,[null,null,"2.5%"],5,sampleBerryForest)]),
 102:Object.freeze([sample('Berry Forest','Spring',43,45,["15%","15%","15%"],0,sampleBerryForest),sample('Berry Forest','Spring',41,43,["1%","1%","1%"],5,sampleBerryForest)]),
 161:Object.freeze([sample('Route 1','All year',2,4,["15%","5%",null],0,sampleRoute1),sample('Route 1','Spring',2,3,["33.33%",null,null],3,sampleRoute1)]),
 163:Object.freeze([sample('Route 1','All year',2,5,[null,null,"35%"],0,sampleRoute1),sample('Route 1','Autumn',2,3,[null,null,"100%"],3,sampleRoute1),sample('Eterna Forest','Spring / Winter',14,15,[null,null,"10%"],0,eternaRefs,'Sinnoh','Tall Grass'),sample('Eterna Forest','Summer / Autumn',14,15,[null,null,"5%"],0,eternaRefs,'Sinnoh','Tall Grass')])
});
// Reuse the existing reviewed horde reference, without manufacturing rarity or levels.
const unovaAreas={'unova:route-1':'Route 1','unova:celestial-tower':'Celestial Tower','unova:dragonspiral-tower':'Dragonspiral Tower','unova:route-10':'Route 10'};
const unovaHabitat={'surf':'Surf','inside':'Inside','tall-grass':'Tall grass','source-shaking-grass':'Source-labeled shaking grass'};
const unovaDisplay=new Map();
for(const e of unovaHordes?.entries||[]){
 const area=unovaAreas[e.areaId],method=unovaHabitat[e.habitat];if(!area||!method||e.hordeSize!==5)continue;
 const k=norm(e.species),rows=unovaDisplay.get(k)||[];
 rows.push(Object.freeze({region_name:'Unova',location_name:area,location_name_full:area+(e.subarea?' · '+e.subarea:''),type:method+' horde',is_horde_5x:true,season:e.seasons.length===4?'All seasons':e.seasons.map(s=>s[0].toUpperCase()+s.slice(1)).join(' / '),condition_reference:e.note+' Rate and current full pool unverified.',referenceSources:e.sourceUrls}));
 unovaDisplay.set(k,rows);
}
for(const rows of unovaDisplay.values())Object.freeze(rows);
const publishedSamples=new Set([...Object.values(samples).flat(),...[...unovaDisplay.values()].flat()]);
function publicEncounterSources(row){return publishedSamples.has(row)?row.referenceSources:[];}
function displayEncounterRows(x){
 if(x.locations?.length)return x.locations;
 const known=samples[x.id],hordes=unovaDisplay.get(norm(x.name));
 // Keep distinct source-backed leads even after another area gains rated samples.
 // Unrated rows remain unrated; imported locations always take precedence.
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
function search(index,{query='',generation='all',region='',method='',evidence='all'}={}){
 const q=String(query).trim(),numeric=/^#?\d+$/.test(q),key=norm(q),id=numeric?Number(q.replace(/^#/,'')):null;
 const genFilter=generation==='all'?null:Number(generation),regionKey=region?norm(region):'',methodKey=method?norm(method):'';
 const encounterMatches=(r,m)=>(!region||norm(r)===regionKey)&&(!method||norm(m).includes(methodKey));
 const results=[];
 for(const p of index.values()){
  if(generation!=='all'&&p.generation!==genFilter)continue;
  if(q&&(numeric?p.id!==id:!norm(p.name).includes(key)))continue;
  if(evidence==='imported'&&!p.imported||evidence==='unresolved'&&(p.locations.length||p.hints.length)||evidence==='local'&&!(p.locations.length||p.hints.length))continue;
  if((region||method)&&!p.locations.some(l=>encounterMatches(l.region_name,l.type))&&!p.hints.some(l=>encounterMatches(l.region,l.method)))continue;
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
function encounterConditionRecord(l,hint=false){
 return {method:typeof l.type==='string'?l.type:typeof l.method==='string'?l.method:null,season:l.season??null,
  rarity:{morning:l.rarity_morning??null,day:l.rarity_day??null,night:l.rarity_night??null},
  conditions:hint?[{key:'lure',value:l.condition||'Listed lure encounter; exact lure type not established'}]:Object.entries(l).filter(([k,v])=>/weather|lure|swarm|phenomen|time|require|condition|alpha|event/i.test(k)&&!/^rarity_/.test(k)&&conditionPresent(v)).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>({key,value})),
  hordes:[...(l.is_horde_3x===true?[3]:[]),...(l.is_horde_5x===true?[5]:[])],hint};
}
// An unadorned export value can be an enum. Rank only percentages explicitly marked as such.
const listedEncounterPercent=v=>typeof v==='string'&&/^\s*(?:\d+(?:\.\d+)?|\.\d+)\s*%\s*$/.test(v)&&parseFloat(v)<=100?parseFloat(v):null;
function rankEncounterAreas(locations,region=''){
 const areas=new Map(),clean=v=>typeof v==='string'?v.trim():'',key=v=>v.toLowerCase();
 for(const row of Array.isArray(locations)?locations:[]){
  if(!row||typeof row!=='object')continue;
  const name=clean(row.location_name)||clean(row.location_name_full),where=clean(row.region_name);
  if(!name||(region&&key(where)!==key(clean(region))))continue;
  const id=JSON.stringify([key(where),key(name)]),record=encounterConditionRecord(row);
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
// Keep conditional encounter pools separate. A row that advertises a horde is
// not also proof of a single spawn; never multiply a listed rate by horde size.
function resultEncounterAreas(locations){
 const single=[],multi=[];
 for(const row of Array.isArray(locations)?locations:[]){
  if(!row||typeof row!=='object')continue;
  const record=encounterConditionRecord(row),method=String(record.method??'').trim();
  if(record.hordes.length||row.is_horde===true||/\bhordes?\b/i.test(method))multi.push(row);
  else if(method&&!/horde|double|multi|swarm|alpha|phenomen|event|egg|gift|trade|fossil|static/i.test(method)&&!record.conditions.some(({key})=>/horde|swarm|alpha|phenomen|event/i.test(key)))single.push(row);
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
 if(['surf','surfing'].includes(method))requirements.add('Surf');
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
function coverage(index){const rows=[...index.values()];return {national:rows.length,imported:rows.filter(x=>x.imported).length,namedEncounters:rows.filter(x=>x.locations.some(l=>l.location_name_full||l.location_name)||x.hints.length).length,withoutLocalLocations:rows.filter(x=>!x.locations.some(l=>l.location_name_full||l.location_name)&&!x.hints.length).length}}
return {build,search,uniqueEvolutionLookup,evolutionNames,resultEvolutionLookup,displayEncounterRows,publicEncounterSources,createDetailReferenceLookup,createReferenceMapLookup,createSearchReferenceOptions,coverage,sourceURL,wiki,norm,evolutionAcquisition,createEvolutionAcquisitionLookup,completionDirectory,createCompletionLookup,completionFilter,acquisitionComparison,acquisitionTravelTargets,acquisitionTravelReview,updateAcquisitionRevisit,regionalCompletionItinerary,encounterConditionRecord,rankEncounterAreas,resultEncounterAreas,encounterWindow,huntSetup,itineraryHuntPreparation,itineraryBallBudget,catchingTeamReadiness};
});