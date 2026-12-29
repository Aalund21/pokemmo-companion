'use strict';
// Offline original-game reference; intentionally never imported by live code.
const {catalog:story}=require('./story-catalog.cjs');
const raw=require('./encounter-catalog.json');
const must=(ok,msg)=>{if(!ok)throw Error(msg)};
const exact=(o,keys,label)=>{must(o&&Object.getPrototypeOf(o)===Object.prototype,'Invalid '+label);for(const k of Object.keys(o))must(keys.includes(k),'Unexpected '+label+' field '+k)};
const slug=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const phrase=s=>typeof s==='string'&&s.trim().length>0&&s.length<=240;
const integer=(x,max)=>Number.isInteger(x)&&x>=1&&x<=max;
const rate=x=>Number.isFinite(x)&&x>0&&x<=100&&Number.isInteger(x*100);
const editions=['B2','W2'],seasons=['spring','summer','autumn','winter'];
const areaSources={"route-1":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_1","route-14":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_14","route-15":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_15","route-17":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_17","p2-laboratory":"https://bulbapedia.bulbagarden.net/wiki/P2_Laboratory","route-19":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_19","aspertia-city":"https://bulbapedia.bulbagarden.net/wiki/Aspertia_City","route-20":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_20","floccesy-ranch":"https://bulbapedia.bulbagarden.net/wiki/Floccesy_Ranch","virbank-city":"https://bulbapedia.bulbagarden.net/wiki/Virbank_City","virbank-complex":"https://bulbapedia.bulbagarden.net/wiki/Virbank_Complex","route-4":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_4","castelia-sewers":"https://bulbapedia.bulbagarden.net/wiki/Castelia_Sewers","lostlorn-forest":"https://bulbapedia.bulbagarden.net/wiki/Lostlorn_Forest","relic-passage":"https://bulbapedia.bulbagarden.net/wiki/Relic_Passage","undella-town":"https://bulbapedia.bulbagarden.net/wiki/Undella_Town","humilau-city":"https://bulbapedia.bulbagarden.net/wiki/Humilau_City","seaside-cave":"https://bulbapedia.bulbagarden.net/wiki/Seaside_Cave","undella-bay":"https://bulbapedia.bulbagarden.net/wiki/Undella_Bay","village-bridge":"https://bulbapedia.bulbagarden.net/wiki/Village_Bridge","route-11":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_11","route-22":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_22","route-21":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_21","giant-chasm":"https://bulbapedia.bulbagarden.net/wiki/Giant_Chasm","route-23":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_23","victory-road":"https://bulbapedia.bulbagarden.net/wiki/Victory_Road_(Black_2_and_White_2)","strange-house":"https://bulbapedia.bulbagarden.net/wiki/Strange_House","driftveil-drawbridge":"https://bulbapedia.bulbagarden.net/wiki/Driftveil_Drawbridge","marvelous-bridge":"https://bulbapedia.bulbagarden.net/wiki/Marvelous_Bridge","route-2":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_2","route-3":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_3","route-18":"https://bulbapedia.bulbagarden.net/wiki/Unova_Route_18","abundant-shrine":"https://bulbapedia.bulbagarden.net/wiki/Abundant_Shrine","pinwheel-forest":"https://bulbapedia.bulbagarden.net/wiki/Pinwheel_Forest","nature-preserve":"https://bulbapedia.bulbagarden.net/wiki/Nature_Preserve","dreamyard":"https://bulbapedia.bulbagarden.net/wiki/Dreamyard","nacrene-city":"https://bulbapedia.bulbagarden.net/wiki/Nacrene_City","underground-ruins":"https://bulbapedia.bulbagarden.net/wiki/Underground_Ruins","twist-mountain":"https://bulbapedia.bulbagarden.net/wiki/Twist_Mountain","dragonspiral-tower":"https://bulbapedia.bulbagarden.net/wiki/Dragonspiral_Tower","reversal-mountain":"https://bulbapedia.bulbagarden.net/wiki/Reversal_Mountain","clay-tunnel":"https://bulbapedia.bulbagarden.net/wiki/Clay_Tunnel","cave-of-being":"https://bulbapedia.bulbagarden.net/wiki/Cave_Of_Being"};
const sourceUrls={...areaSources,permit:'https://bulbapedia.bulbagarden.net/wiki/Nature_Preserve','nuvema-rod':'https://bulbapedia.bulbagarden.net/wiki/Nuvema_Town','super-rod':'https://bulbapedia.bulbagarden.net/wiki/Super_Rod','route-6':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_6',phenomenon:'https://bulbapedia.bulbagarden.net/wiki/Phenomenon',grotto:'https://bulbapedia.bulbagarden.net/wiki/Hidden_Grotto','event-pokemon':'https://bulbapedia.bulbagarden.net/wiki/List_of_in-game_event_Pok%C3%A9mon_in_Pok%C3%A9mon_Black_2_and_White_2','route-13':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_13'};
const externalAreas={"unova2:route-1":"route-1","unova2:route-14":"route-14","unova2:route-15":"route-15","unova2:route-17":"route-17","unova2:p2-laboratory":"p2-laboratory","unova2:route-2":"grotto","unova2:route-3":"grotto","unova2:route-18":"grotto","unova2:abundant-shrine":"grotto","unova2:pinwheel-forest":"grotto","unova2:marvelous-bridge":"marvelous-bridge","unova2:nature-preserve":"nature-preserve","unova2:dreamyard":"dreamyard","unova2:nacrene-city":"nacrene-city","unova2:underground-ruins":"underground-ruins","unova2:twist-mountain":"twist-mountain","unova2:dragonspiral-tower":"dragonspiral-tower","unova2:clay-tunnel":"clay-tunnel","unova2:cave-of-being":"cave-of-being"};
const versions=r=>!Object.hasOwn(r,'versions')||Array.isArray(r.versions)&&r.versions.length===1&&editions.includes(r.versions[0]);
const requirements=r=>!Object.hasOwn(r,'requirements')||Array.isArray(r.requirements)&&r.requirements.length>0&&r.requirements.every(slug)&&new Set(r.requirements).size===r.requirements.length;
const sameLevelReturn={"Cresselia":"marvelous-bridge","Haxorus":"nature-preserve","Heatran":"reversal-mountain","Latios":"dreamyard","Latias":"dreamyard","Uxie":"nacrene-city","Regirock":"underground-ruins","Regice":"underground-ruins","Registeel":"underground-ruins","Regigigas":"twist-mountain","Reshiram":"dragonspiral-tower","Zekrom":"dragonspiral-tower"};
function validate(c){
 exact(c,['schemaVersion','region','releaseState','evidence','scope','sources','extraAreas','wildPools','grottos','grottoRules','grottoItems','staticEncounters','bridgeShadowRules','originalKeyRules'],'encounter catalog');
 must(c.schemaVersion===1&&c.region==='unova2'&&c.releaseState==='prerelease'&&c.evidence==='mainline-candidate'&&phrase(c.scope),'Prelaunch only');
 exact(c.sources,[...Object.keys(sourceUrls),...Object.keys(story.sources).filter(k=>story.sources[k].kind==='mainline')],'sources');
 for(const [id,s] of Object.entries(c.sources)){
  exact(s,['kind','url','reviewed'],'source');must(s.kind==='mainline'&&s.url===(sourceUrls[id]||story.sources[id]?.url)&&/^\d{4}-\d{2}-\d{2}$/.test(s.reviewed),'Invalid source');
 }
 const areas=new Set(story.areas.map(a=>a.id)),ids=new Set();
 must(Array.isArray(c.extraAreas),'Extra areas');
 for(const a of c.extraAreas){exact(a,['id','label','source','access'],'extra area');must(Object.hasOwn(externalAreas,a.id)&&!areas.has(a.id)&&phrase(a.label)&&a.source===externalAreas[a.id]&&Object.hasOwn(c.sources,a.source)&&a.access==='outside-story-spine-unverified','Invalid external area');areas.add(a.id)}
 must(c.extraAreas.length===Object.keys(externalAreas).length,'Incomplete reviewed secondary areas');
 const identity=(r,kind)=>{const prefix=r.area+':'+kind+':';must(areas.has(r.area)&&typeof r.id==='string'&&r.id.startsWith(prefix)&&slug(r.id.slice(prefix.length))&&!ids.has(r.id)&&Object.hasOwn(c.sources,r.source)&&requirements(r),'Invalid/duplicate identity');ids.add(r.id)};
 const validatePool=(p,expected)=>{
  must(Array.isArray(p.entries)&&p.entries.length>0,'Missing entries');
  for(const r of p.entries){
   exact(r,['species','levels','rate','versions','form','discreteLevels','levelBands'],'pool entry');
   must(phrase(r.species)&&versions(r)&&Array.isArray(r.levels)&&r.levels.length===2&&r.levels.every(l=>integer(l,100))&&r.levels[0]<=r.levels[1]&&(!Object.hasOwn(r,'form')||phrase(r.form)),'Invalid levels/species/edition');
   if(Object.hasOwn(r,'discreteLevels'))must(Array.isArray(r.discreteLevels)&&r.discreteLevels.length>=2&&r.discreteLevels.every(l=>integer(l,100)&&l>=r.levels[0]&&l<=r.levels[1])&&new Set(r.discreteLevels).size===r.discreteLevels.length&&Math.min(...r.discreteLevels)===r.levels[0]&&Math.max(...r.discreteLevels)===r.levels[1],'Invalid discrete levels');
   if(typeof r.rate==='number')must(rate(r.rate),'Invalid rate');
   else{must(expected===100,'Grotto rates cannot be season-conditional');exact(r.rate,seasons,'season rate');must(Object.keys(r.rate).length===4&&seasons.every(s=>r.rate[s]===0||rate(r.rate[s]))&&seasons.some(s=>r.rate[s]>0),'Incomplete seasonal rate')}
   if(Object.hasOwn(r,'levelBands')){
    must(expected===100&&!Object.hasOwn(r,'discreteLevels')&&Array.isArray(r.levelBands)&&r.levelBands.length>=2,'Invalid level bands');
    for(const b of r.levelBands){exact(b,['levels','rate'],'level band');must(Array.isArray(b.levels)&&b.levels.length===2&&b.levels.every(l=>integer(l,100))&&b.levels[0]<=b.levels[1],'Band levels');if(typeof b.rate==='number')must(rate(b.rate),'Band rate');else{exact(b.rate,seasons,'band rate');must(Object.keys(b.rate).length===4&&seasons.every(s=>b.rate[s]===0||rate(b.rate[s]))&&seasons.some(s=>b.rate[s]>0),'Band seasonal rate')}}
    must(Math.min(...r.levelBands.map(b=>b.levels[0]))===r.levels[0]&&Math.max(...r.levelBands.map(b=>b.levels[1]))===r.levels[1],'Band bounds mismatch');
    for(const s of seasons)must(Math.abs(r.levelBands.reduce((n,b)=>n+(typeof b.rate==='number'?b.rate:b.rate[s]),0)-(typeof r.rate==='number'?r.rate:r.rate[s]))<1e-7,'Band rate sum mismatch')
   }
  }
  for(const v of editions)for(const s of seasons){
   const rows=p.entries.filter(r=>!r.versions||r.versions.includes(v)),species=new Set();
   let sum=0;for(const r of rows){const key=r.species+'|'+(r.form||'');must(!species.has(key),'Duplicate species per edition');species.add(key);sum+=typeof r.rate==='number'?r.rate:r.rate[s]}
   must(Math.abs(sum-(p.availableSeasons&&!p.availableSeasons.includes(s)?0:expected))<1e-7,'Incorrect pool rate '+p.id+' '+v+' '+s+': '+sum);
  }
 };
 must(Array.isArray(c.wildPools)&&Array.isArray(c.grottos)&&Array.isArray(c.staticEncounters),'Invalid collections');
 for(const p of c.wildPools){exact(p,['id','area','method','source','rateBasis','entries','availableSeasons','requirements'],'wild pool');identity(p,'pool');must(['grass','dark-grass','rustling-grass','walking','deep-sand','surf','rippling-surf','fishing','rippling-fishing','dust-cloud','bridge-shadow'].includes(p.method)&&p.rateBasis==='conditional-on-method'&&(p.source.startsWith('bw2-')||((Object.hasOwn(areaSources,p.source)||p.source==='route-6'||p.source==='route-13')&&p.area==='unova2:'+p.source)),'Invalid wild method');if(p.availableSeasons)must((p.area==='unova2:castelia-sewers'&&['surf','rippling-surf','fishing','rippling-fishing'].includes(p.method)&&JSON.stringify(p.availableSeasons)===JSON.stringify(['spring','summer'])||p.id==='unova2:dragonspiral-tower:pool:entrance-dark'&&p.method==='dark-grass'&&JSON.stringify(p.availableSeasons)===JSON.stringify(['winter'])),'Invalid seasonal water availability');
 if(p.method.includes('fishing'))must(JSON.stringify(p.requirements)===JSON.stringify(['original-hall-of-fame','original-super-rod'])&&Object.hasOwn(c.sources,'super-rod')&&Object.hasOwn(c.sources,'nuvema-rod'),'Original rod requirement');
 else if(['unova2:route-1','unova2:route-15','unova2:route-17','unova2:p2-laboratory'].includes(p.area)){
   const need=['original-hall-of-fame'];if(['unova2:route-17','unova2:p2-laboratory'].includes(p.area)||p.area==='unova2:route-1'&&['dark-grass','surf','rippling-surf'].includes(p.method))need.push('surf');
   if(p.area==='unova2:route-15'&&p.method==='dark-grass')need.push('strength');
   must(JSON.stringify(p.requirements)===JSON.stringify(need),'Original coastal/postgame access');
  }
 else if(p.area==='unova2:marvelous-bridge')must(JSON.stringify(p.requirements)===JSON.stringify(['original-hall-of-fame']),'Original bridge requirement');
 else must(!p.requirements,'Unexpected pool requirements');
 validatePool(p,100);for(const r of p.entries.filter(e=>e.species==='Basculin')){must(p.method.includes('surf')||p.method.includes('fishing'),'Basculin water method');must(Object.hasOwn(c.sources,'phenomenon')&&r.versions?.length===1&&r.form===((r.versions[0]==='B2')!==p.method.startsWith('rippling')?'Red-Striped':'Blue-Striped'),'Basculin edition/form mismatch')}}
 exact(c.bridgeShadowRules,['source','pokemonRate','itemRate','prettyWingGivenItemRate','otherWingOptions','scope'],'bridge shadow rules');
 const shadow=c.bridgeShadowRules;must(shadow.source==='phenomenon'&&shadow.pokemonRate===20&&shadow.itemRate===80&&shadow.prettyWingGivenItemRate===10&&JSON.stringify(shadow.otherWingOptions)===JSON.stringify(['Health Wing','Muscle Wing','Resist Wing','Genius Wing','Clever Wing','Swift Wing'])&&shadow.scope==='original-baseline','Invalid shadow outcome rates');
 const bridges=c.wildPools.filter(p=>p.method==='bridge-shadow');must(bridges.length===2&&bridges.some(p=>p.area==='unova2:driftveil-drawbridge'&&p.entries.length===1&&p.entries[0].species==='Ducklett')&&bridges.some(p=>p.area==='unova2:marvelous-bridge'&&p.entries.length===1&&p.entries[0].species==='Swanna'),'Invalid shadow pools');
 exact(c.grottoRules,['source','emptySteps','regenerationChance','outcomeRates','hiddenAbility','scope','ptsFeatureRef','ptsConfirmed'],'grotto rules');
 const g=c.grottoRules;exact(g.outcomeRates,['pokemon','visible','hidden'],'outcomes');
 must(g.source==='grotto'&&g.emptySteps===256&&g.regenerationChance===5&&g.outcomeRates.pokemon===20&&g.outcomeRates.visible===40&&g.outcomeRates.hidden===40&&g.hiddenAbility===true&&g.scope==='original-baseline-no-pass-power'&&g.ptsConfirmed==='repeatable-grottos-only'&&story.ptsMilestones.some(m=>m.id===g.ptsFeatureRef&&m.evidence==='pts-feature-only'&&m.source==='pts-1'),'Original/PTS mechanics mixed');
 const items=c.grottoItems;exact(items,['source','rateBasis','visible','hidden','stoneGroups'],'grotto items');
 must(items.source==='grotto'&&items.rateBasis==='baseline-regeneration-outcome','Wrong item basis');
 const itemSum=rows=>{must(Array.isArray(rows)&&rows.length>0,'Missing items');const set=new Set();return rows.reduce((sum,r)=>{exact(r,['name','rate'],'item');must(phrase(r.name)&&rate(r.rate)&&!set.has(r.name),'Invalid grotto item');set.add(r.name);return sum+r.rate},0)};
 must(itemSum(items.visible)===39&&itemSum(items.hidden)===40,'Incorrect shared loot rates');
 exact(items.stoneGroups,['elemental','other','dawn'],'stone groups');
 must(Object.keys(items.stoneGroups).length===3&&Object.values(items.stoneGroups).every(r=>itemSum(r)===1),'Incorrect stone rate');
 for(const p of c.grottos){
  exact(p,['id','area','landmark','source','rateBasis','stoneGroup','entries','requirements','guideArea','landmarkSource','levelNote'],'grotto');
  identity(p,'grotto');must(p.source==='grotto'&&phrase(p.landmark)&&p.rateBasis==='baseline-regeneration-outcome'&&Object.hasOwn(items.stoneGroups,p.stoneGroup)&&(!Object.hasOwn(p,'guideArea')||p.area==='unova2:route-5'&&p.guideArea==='unova2:route-5-hidden-grotto')&&(!Object.hasOwn(p,'landmarkSource')||p.area==='unova2:route-13'&&p.landmarkSource==='route-13')&&(!Object.hasOwn(p,'levelNote')||phrase(p.levelNote)),'Invalid grotto');validatePool(p,20);
 }
 must(c.grottos.length===20&&new Set(c.grottos.map(p=>p.area)).size===15,'Incomplete grotto locations');
 for(const r of c.staticEncounters){
  exact(r,['id','area','species','level','kind','source','catchable','ability','heldItem','repeat','returnLevel','requirements','objective','form','versions','day','gender','hiddenAbility','quantity','shiny','keyUnlock'],'static encounter');
  identity(r,'static');must(phrase(r.species)&&integer(r.level,100)&&versions(r)&&['static','gate','forced-battle','weekly','fake-item'].includes(r.kind)&&r.catchable===(r.kind!=='forced-battle'),'Invalid encounter');
  for(const k of ['ability','heldItem','form'])must(!Object.hasOwn(r,k)||phrase(r[k]),'Invalid optional text');
  if(r.kind==='forced-battle')must(r.species==='Kyurem'&&r.level===55&&r.versions?.length===1&&r.form===(r.versions[0]==='B2'?'Black':'White')&&r.objective==='unova2:giant-chasm:objective:kyurem-battle','Invalid forced encounter');
  if(r.species==='Kyurem'&&r.kind==='static')must(r.level===70&&r.form==='Normal'&&r.area==='unova2:giant-chasm'&&!r.versions&&JSON.stringify(r.requirements)===JSON.stringify(['original-hall-of-fame','n-dragon-caught']),'Invalid catchable Kyurem');
  if(Object.hasOwn(r,'shiny'))must(r.kind==='static'&&(r.shiny==='guaranteed'&&r.species==='Haxorus'&&r.area==='unova2:nature-preserve'||r.shiny==='locked'&&['Reshiram','Zekrom'].includes(r.species)&&r.area==='unova2:dragonspiral-tower'),'Invalid original shiny state');
  if(r.species==='Haxorus')must(r.shiny==='guaranteed'&&r.level===60&&JSON.stringify(r.requirements)===JSON.stringify(['original-permit','original-mistralton-flight']),'Haxorus permit');
  if(['Regice','Registeel'].includes(r.species)){exact(r.keyUnlock,['earnedIn','transferTo','requires'],'Regi key');const ice=r.species==='Regice';must(r.area==='unova2:underground-ruins'&&!r.versions&&r.keyUnlock.earnedIn===(ice?'W2':'B2')&&r.keyUnlock.transferTo===(ice?'B2':'W2')&&r.keyUnlock.requires==='regirock-caught'&&r.requirements.includes(ice?'iceberg-key-selected':'iron-key-selected'),'Invalid transferable key');}
  else must(!r.keyUnlock,'Unexpected key');
  if(['Latios','Latias','Reshiram','Zekrom'].includes(r.species))must(r.versions?.[0]===(['Latios','Zekrom'].includes(r.species)?'B2':'W2')&&r.versions.length===1,'Wrong edition legendary');
  if(r.species==='Zekrom')must(r.ability==='Teravolt','Wrong Zekrom ability');
  if(r.objective)must(story.steps.some(s=>s.id===r.objective&&s.area===r.area),'Invalid encounter objective');
  if(r.kind==='weekly')must(r.versions?.length===1&&['monday','thursday'].includes(r.day)&&['male','female'].includes(r.gender)&&r.hiddenAbility===true&&phrase(r.ability),'Invalid weekly encounter');
  else must(!['day','gender','hiddenAbility'].some(k=>Object.hasOwn(r,k)),'Unexpected weekly fields');
  if(r.kind==='fake-item')must(integer(r.quantity,9),'Invalid grouped fake item encounters');else must(!Object.hasOwn(r,'quantity'),'Unexpected quantity');
  if(r.repeat)must(r.kind==='static'&&integer(r.returnLevel,100)&&(r.repeat==='after-defeat-and-champion'&&r.returnLevel>r.level||r.repeat==='after-flee-or-defeat-and-champion'&&Object.hasOwn(sameLevelReturn,r.species)&&r.area==='unova2:'+sameLevelReturn[r.species]&&r.source===sameLevelReturn[r.species]&&r.returnLevel===r.level),'Invalid return encounter');else must(!Object.hasOwn(r,'returnLevel'),'Unexpected return level');
 }
 exact(c.originalKeyRules,['permit','regiKeys'],'original keys');
 const keys=c.originalKeyRules;exact(keys.permit,['source','required','exceptions','travel'],'Permit rule');must(keys.permit.source==='permit'&&Object.hasOwn(c.sources,'permit')&&keys.permit.required==='seen-original-unova-pokedex'&&JSON.stringify(keys.permit.exceptions)===JSON.stringify(['Victini','Keldeo','Meloetta','Genesect'])&&keys.permit.travel==='original-mistralton-flight','Invalid Permit rule');
 exact(keys.regiKeys,['source','defaultChamber','activation','oppositeKeyTransfer'],'Regi key rule');must(keys.regiKeys.source==='underground-ruins'&&keys.regiKeys.defaultChamber==='rock-peak'&&keys.regiKeys.activation==='original-unova-link-key-system'&&keys.regiKeys.oppositeKeyTransfer===true,'Invalid Regi key rules');
 return Object.freeze({wildPools:c.wildPools.length,wildRows:c.wildPools.reduce((s,p)=>s+p.entries.length,0),wildAreas:new Set(c.wildPools.map(p=>p.area)).size,grottos:c.grottos.length,grottoRows:c.grottos.reduce((s,p)=>s+p.entries.length,0),grottoItemRows:items.visible.length+items.hidden.length+Object.values(items.stoneGroups).reduce((s,p)=>s+p.length,0),staticEncounters:c.staticEncounters.length,productionVerified:0})
}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
const counts=validate(raw);const catalog=freeze(raw);module.exports=Object.freeze({catalog,counts,validate});
