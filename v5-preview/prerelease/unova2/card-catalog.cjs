'use strict';
// Isolated, factual reference inventory. It is deliberately not a live card provider.
const {catalog:story}=require('./story-catalog.cjs');
const raw=require('./card-catalog.json');
const must=(ok,msg)=>{if(!ok)throw Error(msg)};
const exact=(o,keys,label)=>{must(o&&Object.getPrototypeOf(o)===Object.prototype,'Invalid '+label);for(const k of Object.keys(o))must(keys.includes(k),'Unexpected '+label+' field '+k)};
const phrase=s=>typeof s==='string'&&s.trim().length>0&&s.length<=180;
const slug=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const count=(x,max)=>Number.isInteger(x)&&x>=1&&x<=max;
// This is a narrow offline extension, not a live region or access registry.
const secondaryAreaSources=Object.freeze({
 'unova2:black-tower':'benga','unova2:white-treehollow':'benga','unova2:nuvema-town':'nuvema-town',
 'unova2:nature-preserve':'nature-preserve','unova2:marvelous-bridge':'marvelous-bridge',
 'unova2:nacrene-city':'nacrene-city','unova2:dreamyard':'dreamyard',
 'unova2:dragonspiral-tower':'dragonspiral-tower','unova2:cave-of-being':'cave-of-being',
 'unova2:route-2':'route-2','unova2:route-3':'route-3','unova2:route-18':'route-18',
 'unova2:pinwheel-forest':'pinwheel-forest','unova2:wellspring-cave':'wellspring-cave',
 'unova2:striaton-city':'striaton-city','unova2:accumula-town':['accumula-town','accumula-trades'],
 'unova2:route-1':'route-1','unova2:route-17':'route-17','unova2:p2-laboratory':'p2-laboratory',
 'unova2:plasma-frigate-p2':'plasma-frigate-p2','unova2:n-castle':['n-castle','n-teams'],
 'unova2:route-8':'route-8','unova2:moor-of-icirrus':'moor-of-icirrus','unova2:icirrus-city':'icirrus-city','unova2:tubeline-bridge':'tubeline-bridge',
 'unova2:route-14':'route-14','unova2:abundant-shrine':'abundant-shrine','unova2:route-15':['route-15','accumula-trades'],'unova2:clay-tunnel':'clay-tunnel',
 'unova2:twist-mountain':'twist-mountain','unova2:abyssal-ruins':'abyssal-ruins'
});
const areaIds=new Set([...story.areas.map(a=>a.id),...Object.keys(secondaryAreaSources)]);
const objectiveIds=new Map(story.steps.map(s=>[s.id,s]));
const extraSources={
 'gym-teams':'https://www.serebii.net/black2white2/gyms.shtml',
 'league-teams':'https://www.serebii.net/black2white2/elitefour.shtml',
 'skyla-reward':'https://bulbapedia.bulbagarden.net/wiki/Skyla',
 'bianca-partner':'https://bulbapedia.bulbagarden.net/wiki/Bianca_(game)',
 'benga':'https://bulbapedia.bulbagarden.net/wiki/Benga',
 'nuvema-town':'https://bulbapedia.bulbagarden.net/wiki/Nuvema_Town',
 'nature-preserve':'https://bulbapedia.bulbagarden.net/wiki/Nature_Preserve',
 'marvelous-bridge':'https://bulbapedia.bulbagarden.net/wiki/Marvelous_Bridge',
 'nacrene-city':'https://bulbapedia.bulbagarden.net/wiki/Nacrene_City',
 'driftveil-city':'https://bulbapedia.bulbagarden.net/wiki/Driftveil_City',
 'dreamyard':'https://bulbapedia.bulbagarden.net/wiki/Dreamyard',
 'dragonspiral-tower':'https://bulbapedia.bulbagarden.net/wiki/Dragonspiral_Tower',
 'cave-of-being':'https://bulbapedia.bulbagarden.net/wiki/Cave_of_Being',
 'strange-house':'https://bulbapedia.bulbagarden.net/wiki/Strange_House',
 'opelucid-city':'https://bulbapedia.bulbagarden.net/wiki/Opelucid_City',
 'humilau-city':'https://bulbapedia.bulbagarden.net/wiki/Humilau_City',
 'marine-tube':'https://bulbapedia.bulbagarden.net/wiki/Marine_Tube',
 'celestial-tower':'https://bulbapedia.bulbagarden.net/wiki/Celestial_Tower',
 'route-2':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_2',
 'route-3':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_3',
 'route-18':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_18',
 'bw2-trades':'https://bulbapedia.bulbagarden.net/wiki/In-game_trade',
 'pinwheel-forest':'https://bulbapedia.bulbagarden.net/wiki/Pinwheel_Forest',
 'wellspring-cave':'https://bulbapedia.bulbagarden.net/wiki/Wellspring_Cave',
 'striaton-city':'https://bulbapedia.bulbagarden.net/wiki/Striaton_City',
 'accumula-town':'https://bulbapedia.bulbagarden.net/wiki/Accumula_Town',
 'accumula-trades':'https://bulbapedia.bulbagarden.net/wiki/List_of_in-game_trade_Pok%C3%A9mon_in_Pok%C3%A9mon_Black_2_and_White_2',
 'route-1':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_1',
 'route-17':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_17',
 'p2-laboratory':'https://bulbapedia.bulbagarden.net/wiki/P2_Laboratory',
 'plasma-frigate-p2':'https://bulbapedia.bulbagarden.net/wiki/Plasma_Frigate',
 'n-castle':'https://bulbapedia.bulbagarden.net/wiki/N%27s_Castle',
 'n-teams':'https://www.serebii.net/black2white2/n.shtml',
 'route-8':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_8',
 'moor-of-icirrus':'https://bulbapedia.bulbagarden.net/wiki/Moor_of_Icirrus',
 'icirrus-city':'https://bulbapedia.bulbagarden.net/wiki/Icirrus_City',
 'tubeline-bridge':'https://bulbapedia.bulbagarden.net/wiki/Tubeline_Bridge',
 'route-14':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_14',
 'abundant-shrine':'https://bulbapedia.bulbagarden.net/wiki/Abundant_Shrine',
 'route-15':'https://bulbapedia.bulbagarden.net/wiki/Unova_Route_15',
 'clay-tunnel':'https://bulbapedia.bulbagarden.net/wiki/Clay_Tunnel',
 'twist-mountain':'https://bulbapedia.bulbagarden.net/wiki/Twist_Mountain',
 'abyssal-ruins':'https://bulbapedia.bulbagarden.net/wiki/Abyssal_Ruins',
 'undella-town':'https://bulbapedia.bulbagarden.net/wiki/Undella_Town',
 'bw2-17':'https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Black_2_and_White_2/Part_17'
};
const starters=['Snivy','Tepig','Oshawott'];
const versions=r=>!Object.hasOwn(r,"versions")||Array.isArray(r.versions)&&r.versions.length>0&&r.versions.length<=2&&new Set(r.versions).size===r.versions.length&&r.versions.every(x=>["B2","W2"].includes(x));
const reqs=r=>!Object.hasOwn(r,'requirements')||Array.isArray(r.requirements)&&r.requirements.length>0&&r.requirements.every(slug)&&new Set(r.requirements).size===r.requirements.length;
function validate(c){
 exact(c,['schemaVersion','region','releaseState','evidence','scope','sources','battles','interactions','services'],'card catalog');
 must(c.schemaVersion===1&&c.region==='unova2'&&c.releaseState==='prerelease'&&c.evidence==='mainline-candidate'&&typeof c.scope==='string','Prelaunch only');
 exact(c.sources,[...Object.keys(story.sources).filter(k=>story.sources[k].kind==='mainline'),...Object.keys(extraSources)],'sources');
 for(const [id,s] of Object.entries(c.sources)){
  exact(s,['kind','url','reviewed'],'source');
  must(s.kind==='mainline'&&s.url===(extraSources[id]||story.sources[id]?.url)&&/^\d{4}-\d{2}-\d{2}$/.test(s.reviewed),'Invalid source');
 }
 const documentedPairs=new Map();
 for(const [a,b,format,mode] of [
  ['nursery-aide-rosalyn','preschooler-ike','multi','potential'],
  ['veteran-rosaline','veteran-sinan','multi','required'],
  ['lass-helia','youngster-henley','double-or-multi','potential']]){
  const prefix='unova2:pinwheel-forest:battle:';
  documentedPairs.set(prefix+a,{other:prefix+b,format,mode});
  documentedPairs.set(prefix+b,{other:prefix+a,format,mode});
 }
 const restaurantIds=['cilan','chili','cress'].map(x=>'unova2:striaton-city:battle:restaurant-'+x);
 const dianaIds=['excadrill','hippowdon'].map(x=>'unova2:accumula-town:battle:diana-'+x);
 const seasons=['spring','summer','autumn','winter'];
 const castleFirst=['b2','w2'].map(x=>'unova2:n-castle:battle:n-first-'+x);
 const castleSeason=seasons.map(x=>'unova2:n-castle:battle:n-rematch-'+x);
 const triadFormats=['single','triple','rotation'];
 const triadIds=triadFormats.map(x=>'unova2:icirrus-city:battle:shadow-triad-'+x);
 const colressId='unova2:plasma-frigate-p2:battle:colress-rematch';
 const seasonalIds=[...castleSeason,...triadIds];
 const ids=new Set(),battles=new Map(),gym=new Map(),elite=new Set(),champions=[],pwt=new Map();
 const identity=(r,category)=>{
  const prefix=r.area+':'+category+':';
  must(areaIds.has(r.area)&&typeof r.id==='string'&&r.id.startsWith(prefix)&&slug(r.id.slice(prefix.length))&&!ids.has(r.id)&&phrase(r.name)&&Object.hasOwn(c.sources,r.source)&&r.evidence==='mainline-candidate'&&reqs(r)&&versions(r),'Invalid/duplicate record');
  if(Object.hasOwn(secondaryAreaSources,r.area))must([secondaryAreaSources[r.area]].flat().includes(r.source)&&r.requirements?.includes(['unova2:route-14','unova2:abundant-shrine'].includes(r.area)?'original-undella-access':'original-hall-of-fame')&&!r.objective,'Secondary area must stay outside story spine');
  if(r.source==='undella-town')must(r.area==='unova2:undella-town'&&category==='interaction'&&['heart-scale','zinzolin-big-pearl'].includes(r.id.split(':').at(-1)),'Wrong original town source');
  if(r.source==='bw2-17')must(['unova2:undella-town:interaction:dive','unova2:undella-town:battle:hugh-postgame','unova2:driftveil-city:battle:hugh-daily','unova2:undella-town:battle:cynthia','unova2:undella-town:service:zinzolin-ruins-clues'].includes(r.id)&&r.requirements?.includes('original-hall-of-fame')&&!r.objective,'Wrong postgame source identity');
  if(r.area==='unova2:twist-mountain'){
   const winter=['worker-ryan','veteran-zach','eject-button','rare-candy','big-nugget'],other=['hiker-hunter','worker-victor','dusk-ball','rare-bone-hidden','full-restore-hidden'];
   const key=r.id.split(':').at(-1);
   if(winter.includes(key)||other.includes(key))must(r.requirements?.includes(winter.includes(key)?'winter':'non-winter')&&!r.requirements.includes(winter.includes(key)?'non-winter':'winter'),'Invalid original winter availability');
  }
  if(r.area==='unova2:abyssal-ruins'){
   const floor=Number(r.id.split(':').at(-1)[0]);
   must(category==='interaction'&&[1,2,3,4].includes(floor)&&r.landmark?.startsWith(floor+'F · ')&&r.kind==='pickup'&&r.quantity===1&&!r.repeat&&['surf','dive','original-ruins-before-500-step-ejection'].every(x=>r.requirements?.includes(x)),'Invalid original ruins pickup');
   const gates=['reach-first-pillar-in-fewer-than-190-steps','flash-at-second-floor-pillar','strength-at-third-floor-pillar'];
   must(gates.every((x,i)=>r.requirements.includes(x)===(floor>=i+2)),'Invalid ruins floor access');
  }
  if(['route-14','abundant-shrine','route-15','clay-tunnel'].includes(r.source))must(r.area==='unova2:'+r.source&&!r.objective,'Wrong southeastern original source');
  // Route 14 and the Shrine can be reached before the original Hall of Fame; the southern gate alone is postgame.
  if(['unova2:route-14','unova2:abundant-shrine'].includes(r.area))must(!r.requirements?.includes('original-hall-of-fame'),'False Hall of Fame lock');
  if(r.area==='unova2:abundant-shrine')must(['surf','waterfall','defeat-black-belt-jay'].every(x=>r.requirements?.includes(x)),'Missing original shrine access');
  if(r.area==='unova2:route-14'&&['black-belt-jay','nugget-visible','nugget-hidden','protein'].includes(r.id.split(':').at(-1)))must(['surf','waterfall'].every(x=>r.requirements?.includes(x)),'Missing waterfall access');
  if(r.area==='unova2:route-14'&&['backpacker-reece','heart-scale'].includes(r.id.split(':').at(-1)))must(r.requirements?.includes('surf'),'Missing original Route 14 Surf access');
  if(r.source==='benga')must(['unova2:black-tower','unova2:white-treehollow','unova2:alder-house'].includes(r.area),'Wrong Benga area');
  if(['driftveil-city','strange-house'].includes(r.source))must(r.area==='unova2:'+r.source,'Wrong source area');
  if(r.area==='unova2:wellspring-cave'&&r.landmark?.startsWith('B1F'))must(r.requirements?.includes('surf'),'Missing original basement Surf access');
  if(r.area==='unova2:route-15'&&['tm26','ultra-ball'].includes(r.id.split(':').at(-1)))must(r.requirements?.includes('strength'),'Missing original Route 15 Strength access');
  if(r.area==='unova2:clay-tunnel'&&['rare-bone','hp-up','nugget'].includes(r.id.split(':').at(-1)))must(r.requirements?.includes('strength'),'Missing original Clay Tunnel Strength access');
  if(r.area==='unova2:clay-tunnel'&&['steel-gem','iron'].includes(r.id.split(':').at(-1)))must(r.requirements?.includes('surf'),'Missing original Clay Tunnel Surf access');
  if(r.source==='opelucid-city')must(['unova2:opelucid-city','unova2:drayden-house'].includes(r.area)&&!r.objective,'Wrong original Opelucid interaction');
  if(['humilau-city','marine-tube','celestial-tower'].includes(r.source))must(r.area==='unova2:'+r.source&&!r.objective,'Wrong original late-town/quest source');
  if(r.source==='celestial-tower')must(r.requirements?.includes('original-hall-of-fame')&&r.requirements.includes('start-wedding-bell-quest'),'Original wedding quest is postgame');
  if(r.source==='route-18')must(r.requirements?.includes('surf')&&r.requirements.filter(x=>['original-route-17-north','original-route-17-south'].includes(x)).length===1,'Ambiguous original Route 18 access');
  if(r.source==='bw2-trades')must(r.area==='unova2:humilau-city'&&r.id==='unova2:humilau-city:interaction:tangrowth-trade'&&category==='interaction','Wrong original trade identity');
  // The existing accumula-trades source is a list of all original BW2 trades, including Lillian.
  if(['pinwheel-forest','wellspring-cave','striaton-city','accumula-town','accumula-trades'].includes(r.source)&&r.id!=='unova2:route-15:interaction:rotom-trade')must(r.area==='unova2:'+(r.source==='accumula-trades'?'accumula-town':r.source)&&r.requirements?.includes('original-hall-of-fame')&&!r.objective,'Wrong eastern original source or postgame access');
  if(['route-1','route-17','p2-laboratory','plasma-frigate-p2','route-8','moor-of-icirrus','icirrus-city','tubeline-bridge'].includes(r.source))must(r.area==='unova2:'+r.source&&r.requirements?.includes('original-hall-of-fame')&&!r.objective,'Wrong postgame area identity');
  if(r.source==='n-castle')must((r.area==='unova2:n-castle'||r.id==='unova2:nimbasa-city:service:n-ferris-wheel'&&category==='service')&&r.requirements?.includes('original-hall-of-fame')&&!r.objective,'Wrong N Castle source scope');
  if(r.source==='n-teams')must(r.area==='unova2:n-castle'&&category==='battle'&&!r.objective,'Wrong original N battle area');
  if(['unova2:route-17','unova2:p2-laboratory','unova2:plasma-frigate-p2'].includes(r.area))must(r.requirements?.includes('surf'),'Missing original coastal access');
  ids.add(r.id);
 };
 must(Array.isArray(c.battles)&&Array.isArray(c.interactions)&&Array.isArray(c.services),'Invalid collections');
 let partyVariants=0,partySlots=0;
 for(const b of c.battles){
  exact(b,['id','area','name','role','source','mode','evidence','teams','objective','badge','specialty','badgeName','reward','rewardSource','attemptGroup','requirements','battleType','landmark','versions','rematch','round','pairedWith','pairMode','participantRole','sequenceGroup','sequenceIndex'],'battle');
  identity(b,'battle');battles.set(b.id,b);
  const roles=['gym-leader','elite-four','champion','rival','trainer','story-opponent','ally','tournament-opponent','facility-boss'];
  must(roles.includes(b.role)&&b.mode===(b.role==='ally'?'story-ally':b.role==='facility-boss'?'original-facility-boss':restaurantIds.includes(b.id)?'original-daily-multi-participant':dianaIds.includes(b.id)?'original-trade-dependent-battle':seasonalIds.includes(b.id)?'original-seasonal-rematch':[colressId,'unova2:driftveil-city:battle:hugh-daily'].includes(b.id)?'original-postgame-rematch':'normal-first-battle')&&(!Object.hasOwn(b,'battleType')||['single','double','multi','rotation','triple','double-or-multi'].includes(b.battleType))&&(!Object.hasOwn(b,'landmark')||phrase(b.landmark))&&(!Object.hasOwn(b,'rematch')||b.id==='unova2:driftveil-city:battle:hugh-daily'&&b.role==='rival'&&b.rematch==='daily-after-first'||b.id==='unova2:undella-town:battle:cynthia'&&b.role==='trainer'&&b.rematch==='spring-daily-after-first'||b.role==='trainer'&&(b.rematch==='on-reentry'||seasonalIds.includes(b.id)&&b.rematch==='seasonal'||b.id===colressId&&b.rematch==='daily-after-first')),'Invalid mode or role');
  if(['unova2:undella-town:battle:hugh-postgame','unova2:driftveil-city:battle:hugh-daily'].includes(b.id)){
   const daily=b.id.endsWith('hugh-daily'),level=daily?65:62,ace=daily?67:64;
   must(b.name==='Hugh'&&b.role==='rival'&&b.source==='bw2-17'&&b.requirements?.includes('original-hall-of-fame')&&(daily?b.rematch==='daily-after-first'&&b.requirements.includes('defeat-undella-postgame-hugh'):!b.rematch),'Invalid original Hugh postgame handoff');
   const variants={Snivy:['Simipour','Emboar'],Tepig:['Simisage','Samurott'],Oshawott:['Simisear','Serperior']};
   for(const [k,[monkey,starter]] of Object.entries(variants))must(b.teams[k]?.map(m=>m.species).join()===['Unfezant',monkey,'Bouffalant','Flygon','Eelektross',starter].join()&&b.teams[k].every((m,i)=>m.level===(i===5?ace:level)),'Invalid original Hugh postgame variant');
  }
  if(b.id==='unova2:undella-town:battle:cynthia')must(b.name==='Cynthia'&&b.role==='trainer'&&b.source==='bw2-17'&&b.rematch==='spring-daily-after-first'&&!b.requirements?.includes('spring')&&b.teams.any?.map(m=>m.species).join()==='Spiritomb,Milotic,Togekiss,Lucario,Glaceon,Garchomp'&&b.teams.any.every((m,i)=>m.level===(i===5?78:76)),'Invalid original Cynthia first battle/rematch');
  if(b.role==='facility-boss'){
   const edition=b.area==='unova2:black-tower'?'B2':b.area==='unova2:white-treehollow'?'W2':null;
   must(edition&&b.source==='benga'&&b.name==='Benga'&&b.versions?.join()===edition&&b.requirements?.includes('defeat-alder')&&b.requirements.includes('reach-area-10')&&!b.objective,'Invalid facility boss');
  }
  const pair=documentedPairs.get(b.id);
  if(pair)must(b.area==='unova2:pinwheel-forest'&&b.role==='trainer'&&b.pairedWith===pair.other&&b.battleType===pair.format&&b.pairMode===pair.mode,'Invalid original forest pair');
  else must(!Object.hasOwn(b,'pairedWith')&&!Object.hasOwn(b,'pairMode'),'Unexpected paired actor');
  if(restaurantIds.includes(b.id))must(b.role==='trainer'&&b.area==='unova2:striaton-city'&&b.name.toLowerCase()===b.id.split('-').at(-1)&&b.participantRole==='selectable-ally-or-opponent'&&b.battleType==='multi'&&b.requirements?.includes('original-restaurant-daily-battle-available')&&b.teams.any?.length===3,'Invalid selectable restaurant participant');
  else must(!Object.hasOwn(b,'participantRole'),'Unexpected selectable participant');
  if(dianaIds.includes(b.id)){
   const kind=b.id.endsWith('excadrill')?'Excadrill':'Hippowdon';
   must(b.role==='trainer'&&b.source==='accumula-trades'&&b.name==='Lass Diana'&&b.requirements?.includes('trade-'+kind.toLowerCase()+'-to-diana')&&b.teams.any?.[0]?.species===kind&&b.teams.any[0].levelRule==='original-traded-level-below-65-then-65-else-plus-5-cap-100'&&b.teams.any.length===(kind==='Excadrill'?1:3),'Invalid original trade-dependent battle');
  }
  if(castleFirst.includes(b.id)){
   const ed=b.id.endsWith('b2')?'B2':'W2';
   must(b.name==='N'&&b.role==='trainer'&&b.source==='n-teams'&&b.versions?.join()===ed&&b.teams.any?.length===1&&b.teams.any[0].species===(ed==='B2'?'Zekrom':'Reshiram')&&b.teams.any[0].level===70&&b.requirements?.includes('follow-victory-road-zoroark')&&!b.rematch,'Invalid first original N battle');
  }
  if(castleSeason.includes(b.id)){
   const season=b.id.split('-').at(-1);
   must(b.name==='N'&&b.role==='trainer'&&b.source==='n-teams'&&b.rematch==='seasonal'&&b.teams.any?.length===6&&b.requirements?.filter(x=>seasons.includes(x)).join()===season&&['n-dragon-caught','kyurem-battled','n-ferris-wheel-ride'].every(x=>b.requirements.includes(x))&&!b.versions,'Invalid original seasonal N battle');
  }
  if(b.id===colressId)must(b.name==='Colress'&&b.role==='trainer'&&b.source==='plasma-frigate-p2'&&b.rematch==='daily-after-first'&&b.teams.any?.length===6&&b.requirements?.includes('original-anchored-frigate')&&b.requirements.includes('original-ghetsis-defeated'),'Invalid anchored original Colress rematch');
  if(triadIds.includes(b.id)){
   const index=triadIds.indexOf(b.id);
   must(b.name==='Shadow Triad'&&b.role==='trainer'&&b.rematch==='seasonal'&&b.battleType===triadFormats[index]&&b.sequenceIndex===index+1&&b.sequenceGroup==='unova2:icirrus-triad-season'&&b.teams.any?.length===3&&b.requirements?.includes('original-icirrus-triad-season-available')&&(index===0||b.requirements.includes('at-least-three-usable-pokemon')&&b.requirements.includes('complete-icirrus-triad-'+triadFormats[index-1])),'Invalid original seasonal Triad sequence');
  }else must(!Object.hasOwn(b,'sequenceGroup')&&!Object.hasOwn(b,'sequenceIndex'),'Unexpected optional sequence');
  if(b.id==='unova2:p2-laboratory:battle:scientist-dudley')must(b.requirements?.includes('show-fateful-encounter-genesect')&&b.teams.any?.length===2,'Invalid original Genesect event');
  if(b.objective)must(objectiveIds.get(b.objective)?.area===b.area,'Wrong area objective');
  exact(b.teams,['any',...starters],'teams');
  const keys=Object.keys(b.teams);
  must(keys.length===1&&keys[0]==='any'||keys.length===3&&starters.every(k=>keys.includes(k)),'Incomplete/mixed starter variants');
  for(const t of Object.values(b.teams)){
   must(Array.isArray(t)&&t.length>=1&&t.length<=6,'Invalid party');
   for(const [i,m] of t.entries()){
    exact(m,['species','level','levelRule'],'team member');
    if(Object.hasOwn(m,'levelRule'))must(dianaIds.includes(b.id)&&i===0&&phrase(m.species)&&!Object.hasOwn(m,'level')&&m.levelRule==='original-traded-level-below-65-then-65-else-plus-5-cap-100','Invalid dynamic level; do not invent a fixed roster level');
    else must(phrase(m.species)&&count(m.level,100),'Invalid species/level');
   }
   partyVariants++;partySlots+=t.length;
  }
  if(b.role==='gym-leader'){
   const step=objectiveIds.get(b.objective);
   must(count(b.badge,8)&&step?.kind==='gym'&&step.badge===b.badge&&!gym.has(b.badge)&&phrase(b.badgeName)&&phrase(b.specialty)&&phrase(b.reward)&&b.source==='gym-teams'&&b.rewardSource===(b.name==='Skyla'?'skyla-reward':step.source)&&Object.hasOwn(c.sources,b.rewardSource),'Invalid gym identity/reward');
   gym.set(b.badge,b);
  }else must(!['badge','badgeName','reward','rewardSource'].some(k=>Object.hasOwn(b,k)),'Non-gym badge/reward');
  if(['elite-four','champion'].includes(b.role)){
   const step=objectiveIds.get(b.objective);
   must(b.area==='unova2:pokemon-league'&&b.source==='league-teams'&&phrase(b.specialty)&&b.attemptGroup==='unova2:league-first-attempt'&&step?.attemptGroup===b.attemptGroup&&step.kind===(b.role==='champion'?'champion':'league-attempt'),'Invalid League identity');
   if(b.role==='champion')champions.push(b.name);
   else{must(!elite.has(b.name),'Duplicate League member');elite.add(b.name);}
  }else if(b.role==='tournament-opponent'){
   must(b.area==='unova2:pokemon-world-tournament'&&b.objective==='unova2:pokemon-world-tournament:objective:first-pwt'&&b.attemptGroup==='unova2:driftveil-pwt-first-attempt'&&count(b.round,3)&&!pwt.has(b.round),'Invalid first PWT attempt');pwt.set(b.round,b.name);
  }else must(!Object.hasOwn(b,'attemptGroup')&&!Object.hasOwn(b,'round'),'Invalid attempt group');
  if(b.role!=='tournament-opponent')must(!Object.hasOwn(b,'round'),'Unexpected PWT round');
  if(['rotation','triple'].includes(b.battleType))must(Object.values(b.teams).every(t=>t.length>=3),'Insufficient party for triple/rotation');
  if(b.name==='Motorcyclist Charles')must(['rotation','triple'].includes(b.battleType)&&b.versions?.length===1&&b.versions[0]===(b.battleType==='rotation'?'B2':'W2'),'Charles format/version mismatch');
  if(b.battleType==='double-or-multi'&&!pair)must(b.area==='unova2:reversal-mountain'&&b.role==='trainer'&&Object.values(b.teams).every(t=>t.length===4),'Invalid paired encounter');
 }
 for(const [id,p] of documentedPairs)must(battles.has(id)&&battles.get(p.other)?.pairedWith===id,'Incomplete reciprocal forest pair');
 for(const id of [...restaurantIds,...dianaIds,...castleFirst,...seasonalIds,colressId])must(battles.has(id),'Missing original optional battle');
 must(gym.size===8&&elite.size===4&&['Shauntal','Grimsley','Caitlin','Marshal'].every(n=>elite.has(n))&&champions.join()==='Iris','Incomplete League/gym roster');
 must(pwt.size===3&&pwt.get(1)==='Hugh'&&pwt.get(2)==='Cheren'&&pwt.get(3)==='Colress','Incomplete first PWT');
 const tmLinks=new Set(),choices=new Map(),quizChoices=new Map(),dailyAlternatives=new Map(),kinds={gift:0,pickup:0,hidden:0,trade:0,choice:0,purchase:0};
 for(const r of c.interactions){
  exact(r,['id','area','name','kind','source','evidence','landmark','quantity','actor','requirements','options','cost','repeat','battle','versions','receivedHeldItem','exclusiveGroup','subject','pokemonLevel','pokemonAbility','shiny','price','guaranteedIV','egg','dailyGroup'],'interaction');
  identity(r,'interaction');
  must(Object.hasOwn(kinds,r.kind)&&phrase(r.landmark)&&count(r.quantity,99),'Invalid acquisition');
  kinds[r.kind]++;
  if(r.dailyGroup){
   const rules={
    'unova2:route-8:weather-rock':{'Damp Rock':'morning','Heat Rock':'daytime','Smooth Rock':'evening','Icy Rock':'night'},
    'unova2:icirrus-city:aha-quiz':{'Antidote':'quiz-correct','Parlyz Heal':'quiz-incorrect'},
    'unova2:twist-mountain:daily-fossil':Object.fromEntries(['Helix Fossil','Dome Fossil','Old Amber','Root Fossil','Claw Fossil','Skull Fossil','Armor Fossil'].map(n=>[n,'random-fossil-award']))
   };
   const key=rules[r.dailyGroup]?.[r.name];
   must(typeof key==='string'&&r.kind==='gift'&&r.repeat==='daily'&&r.requirements?.includes(key)&&r.area===(r.dailyGroup==='unova2:route-8:weather-rock'?'unova2:route-8':r.dailyGroup==='unova2:twist-mountain:daily-fossil'?'unova2:twist-mountain':'unova2:icirrus-city')&&!dailyAlternatives.has(r.dailyGroup+':'+r.name),'Invalid shared daily reward');
   if(r.dailyGroup==='unova2:twist-mountain:daily-fossil')must(r.requirements?.includes('original-national-dex')&&r.actor==='Worker'&&r.quantity===1,'Invalid original random daily fossil');
   dailyAlternatives.set(r.dailyGroup+':'+r.name,r.name);
  }
  if(r.id==='unova2:undella-town:interaction:dive')must(r.source==='bw2-17'&&r.kind==='gift'&&r.actor==='Hugh'&&r.repeat==='once'&&r.requirements?.join()==='original-hall-of-fame','Invalid original Dive gift');
  if(r.id==='unova2:undella-town:interaction:zinzolin-big-pearl')must(r.kind==='gift'&&r.actor==='Zinzolin'&&r.repeat==='once'&&r.requirements?.includes('retrieve-relic-crown'),'Invalid original crown reward');
  if(r.area==='unova2:n-castle'&&['Dark Stone','Light Stone'].includes(r.name))must(r.kind==='gift'&&r.actor==='N'&&r.repeat==='once'&&r.versions?.join()===(r.name==='Dark Stone'?'B2':'W2')&&r.requirements?.includes('n-castle-battle-won'),'Invalid versioned castle stone');
  if(r.area==='unova2:p2-laboratory'&&r.name.endsWith(' Drive')){
   const ed=['Shock Drive','Burn Drive'].includes(r.name)?'B2':['Douse Drive','Chill Drive'].includes(r.name)?'W2':null;
   must(ed&&r.kind==='gift'&&r.actor==='Scientist Dudley'&&r.versions?.join()===ed&&r.requirements?.includes('show-fateful-encounter-genesect')&&r.requirements.includes('defeat-p2-dudley')&&r.repeat==='once','Invalid original Dudley reward');
  }
  if(r.area==='unova2:plasma-frigate-p2')must(r.name==='Master Ball'&&r.kind==='gift'&&r.actor==='Colress'&&r.repeat==='once'&&r.requirements?.includes('defeat-p2-colress-first'),'Invalid original anchored-frigate one-time reward');
  if(r.id==='unova2:route-15:interaction:rotom-trade')must(r.source==='accumula-trades'&&r.kind==='trade'&&r.name==='Rotom'&&r.subject==='pokemon'&&r.actor==='Lillian'&&r.pokemonLevel===60&&r.pokemonAbility==='Levitate'&&r.receivedHeldItem==='Max Elixir'&&r.cost?.name==='Ditto'&&r.cost.quantity===1&&r.repeat==='once','Invalid original Rotom trade');
  if(r.source==='accumula-trades'&&r.id!=='unova2:route-15:interaction:rotom-trade'){
   const first=r.id==='unova2:accumula-town:interaction:ambipom-trade',second=r.id==='unova2:accumula-town:interaction:alakazam-trade';
   must((first||second)&&r.kind==='trade'&&r.subject==='pokemon'&&r.actor==='Diana'&&r.name===(first?'Ambipom':'Alakazam')&&r.pokemonLevel===40&&r.pokemonAbility===(first?'Pickup':'Synchronize')&&r.cost?.name===(first?'Excadrill':'Hippowdon')&&r.cost.quantity===1&&r.receivedHeldItem===(first?'Sitrus Berry':'Lum Berry')&&r.repeat==='once'&&(first||r.requirements?.includes('defeat-diana-excadrill')),'Invalid original Accumula trade');
  }
  if(r.id==='unova2:abundant-shrine:interaction:reveal-glass')must(r.kind==='gift'&&r.actor==='Old man'&&r.requirements?.includes('show-therian-landorus'),'Invalid Reveal Glass gate');
  if(r.area==='unova2:clay-tunnel'&&r.kind==='gift')must(r.name==='Lum Berry'&&['katie','maxwell'].some(x=>r.id==='unova2:clay-tunnel:interaction:lum-berry-'+x&&r.requirements?.includes('defeat-ranger-'+x)),'Unlinked original Clay Tunnel Ranger reward');
  if(r.source==='opelucid-city')must(r.requirements?.includes('original-opelucid-unfrozen'),'Original frozen-city gifts unavailable');
  if(r.source==='bw2-trades')must(r.kind==='trade'&&r.name==='Tangrowth'&&r.subject==='pokemon'&&r.pokemonLevel===45&&r.pokemonAbility==='Chlorophyll'&&r.receivedHeldItem==='Sitrus Berry'&&r.cost?.name==='Mantine'&&r.cost.quantity===1&&r.repeat==='once','Invalid Tangrowth trade');
  if(r.id==='unova2:humilau-city:interaction:revive-wedding')must(r.kind==='gift'&&r.requirements?.includes('original-hall-of-fame')&&r.requirements.includes('start-wedding-bell-quest')&&r.requirements.includes('ring-celestial-tower-wedding-bell'),'Original wedding reward prerequisites');
  if(r.id==='unova2:humilau-city:interaction:heart-scale-luvdisc')must(r.kind==='gift'&&r.quantity===5&&r.requirements?.includes('show-luvdisc'),'Invalid Luvdisc showing reward');
  if(r.id==='unova2:marine-tube:interaction:black-sludge')must(r.kind==='gift'&&r.requirements?.includes('show-pokemon-holding-poison-barb'),'Original Black Sludge showing condition');
  const fromNpc=['gift','choice','trade','purchase'].includes(r.kind);
  must(fromNpc?phrase(r.actor):!Object.hasOwn(r,'actor'),'Invalid actor');
  if(r.kind==='trade'){exact(r.cost,['name','quantity'],'trade cost');must(phrase(r.cost.name)&&count(r.cost.quantity,99)&&['once','daily','unverified','repeatable'].includes(r.repeat),'Invalid trade terms');}
  else must(!Object.hasOwn(r,'cost')&&(!Object.hasOwn(r,'repeat')||(['gift','purchase'].includes(r.kind)&&['once','daily'].includes(r.repeat)||r.kind==='hidden'&&r.repeat==='occasional-unverified')),'Non-trade cost/repeat');
  if(Object.hasOwn(r,'subject'))must(r.subject==='pokemon'&&['choice','gift','trade','purchase'].includes(r.kind),'Invalid acquisition subject');
  if(Object.hasOwn(r,'pokemonLevel'))must(r.subject==='pokemon'&&count(r.pokemonLevel,100),'Invalid gift Pokémon level');
  if(Object.hasOwn(r,'pokemonAbility'))must(r.subject==='pokemon'&&phrase(r.pokemonAbility),'Invalid gift Pokémon ability');
  if(Object.hasOwn(r,'receivedHeldItem'))must((r.kind==='trade'||r.kind==='gift'&&r.source==='benga'&&r.receivedHeldItem==='Exp. Share')&&r.subject==='pokemon'&&phrase(r.receivedHeldItem),'Invalid received held item');
  if(Object.hasOwn(r,'shiny')||r.source==='benga'){
   const v=r.name==='Gible'?'B2':r.name==='Dratini'?'W2':null;
   must(v&&r.area==='unova2:alder-house'&&r.actor==='Benga'&&r.source==='benga'&&r.kind==='gift'&&r.subject==='pokemon'&&r.shiny==='guaranteed'&&r.versions?.join()===v&&r.pokemonLevel===1&&r.receivedHeldItem==='Exp. Share'&&r.repeat==='once'&&r.requirements?.includes('empty-party-slot')&&r.requirements.includes('defeat-benga-'+(v==='B2'?'black-tower':'white-treehollow')),'Invalid original shiny gift');
  }
  if(r.kind==='purchase'){
   exact(r.guaranteedIV,['speed'],'purchase IV');
   must(r.area==='unova2:marvelous-bridge'&&r.source==='marvelous-bridge'&&r.name==='Magikarp'&&r.subject==='pokemon'&&r.price===500&&r.pokemonLevel===5&&r.guaranteedIV.speed===31&&r.repeat==='once','Invalid original purchase');
  }else must(!Object.hasOwn(r,'price')&&!Object.hasOwn(r,'guaranteedIV'),'Price/IV on non-purchase');
  if(Object.hasOwn(r,'egg'))must(r.egg===true&&r.name==='Happiny'&&r.kind==='gift'&&r.subject==='pokemon'&&r.area==='unova2:nacrene-city'&&!Object.hasOwn(r,'pokemonLevel'),'Invalid egg');

  if(r.exclusiveGroup==='unova2:nacrene-city:fossil-choice'){
   must(r.kind==='gift'&&r.source==='nacrene-city'&&r.area==='unova2:nacrene-city'&&r.actor==='Lenora'&&r.repeat==='once'&&(r.name==='Cover Fossil'&&r.requirements?.includes('select-cover-fossil')||r.name==='Plume Fossil'&&r.requirements?.includes('select-plume-fossil')),'Invalid fossil choice');
  }else if(r.exclusiveGroup==='unova2:accumula-town:starter-quiz'){
   const k=r.requirements?.find(x=>x.startsWith('select-'));
   must(r.kind==='gift'&&r.area==='unova2:accumula-town'&&r.source==='accumula-town'&&r.requirements?.includes('answer-starter-size-quiz')&&r.repeat==='once'&&k&&!quizChoices.has(k),'Invalid Accumula quiz alternative');
   quizChoices.set(k,r.name);
  }else if(r.exclusiveGroup){must(r.kind==='gift'&&r.exclusiveGroup==='unova2:castelia-city:starter-item'&&r.area==='unova2:castelia-city'&&r.requirements?.length===1&&r.requirements[0].startsWith('select-'),'Invalid exclusive gift');const k=r.requirements[0];must(!choices.has(k),'Duplicate exclusive gift');choices.set(k,r.name);}
  if(r.kind==='choice')must(r.quantity===1&&Array.isArray(r.options)&&r.options.length===3&&starters.every(s=>r.options.includes(s)),'Invalid starter selection');
  else must(!Object.hasOwn(r,'options'),'Unexpected options');
  if(r.battle){
   const b=battles.get(r.battle);
   must(b?.role==='gym-leader'&&b.area===r.area&&b.name===r.actor&&b.reward===r.name&&b.rewardSource===r.source&&r.requirements?.includes('badge-'+b.badge)&&!tmLinks.has(b.id),'Invalid gym reward reference');
   tmLinks.add(b.id);
  }
 }
 must(c.interactions.filter(r=>r.exclusiveGroup==='unova2:nacrene-city:fossil-choice').map(r=>r.name).sort().join()==='Cover Fossil,Plume Fossil','Incomplete fossil choice');
 must(c.interactions.filter(r=>r.source==='benga').map(r=>r.name).sort().join()==='Dratini,Gible','Incomplete Benga gift pair');
 must(c.battles.filter(r=>r.role==='facility-boss').map(r=>r.area).sort().join()==='unova2:black-tower,unova2:white-treehollow','Incomplete Benga boss pair');
 must(tmLinks.size===8,'Missing gym reward');
 must(dailyAlternatives.size===13,'Incomplete daily alternative inventory');
 must(quizChoices.size===3&&quizChoices.get('select-snivy')==='Grass Gem'&&quizChoices.get('select-tepig')==='Fire Gem'&&quizChoices.get('select-oshawott')==='Water Gem','Incomplete starter quiz choices');
 must(choices.size===3&&choices.get('select-snivy')==='Miracle Seed'&&choices.get('select-tepig')==='Charcoal'&&choices.get('select-oshawott')==='Mystic Water','Missing exclusive starter item');
 for(const r of c.services){
  exact(r,['id','area','name','source','evidence','landmark','actor','action','requirements','cost','repeat','offers'],'service');identity(r,'service');
  must(phrase(r.landmark)&&phrase(r.actor)&&['heal-party','identify-hidden-power','relearn-move','forget-move','teach-ultimate-move','setup-avenue','teach-shard-move','trigger-guardian-dispersal','teach-draco-meteor','daycare-two-pokemon','start-wedding-bell-quest','ring-wedding-bell','select-restaurant-ally','n-ferris-wheel-ride','rate-friendship','answer-truck-quiz','explain-ruins-inscriptions'].includes(r.action),'Invalid service');
  if(r.action==='relearn-move'){exact(r.cost,['name','quantity'],'service cost');must(r.cost.name==='Heart Scale'&&r.cost.quantity===1,'Invalid reminder cost');}else must(!Object.hasOwn(r,'cost'),'Unexpected service cost');
  if(r.action==='trigger-guardian-dispersal')must(r.area==='unova2:cave-of-being'&&r.actor==='Professor Juniper'&&r.requirements?.includes('waterfall'),'Invalid guardian scene');
  if(r.action==='teach-draco-meteor')must(r.area==='unova2:drayden-house'&&r.actor==='Drayden'&&r.requirements?.includes('original-hall-of-fame')&&r.requirements.includes('high-friendship-dragon'),'Invalid Draco Meteor tutor');
  if(r.action==='daycare-two-pokemon')must(r.area==='unova2:route-3'&&r.requirements?.includes('original-hall-of-fame'),'Invalid original Day Care');
  if(r.action==='start-wedding-bell-quest')must(r.area==='unova2:humilau-city'&&r.requirements?.includes('original-hall-of-fame'),'Invalid wedding quest start');
  if(r.action==='ring-wedding-bell')must(r.area==='unova2:celestial-tower'&&r.requirements?.includes('defeat-four-wedding-quest-trainers'),'Invalid wedding bell return');
  if(r.action==='teach-shard-move'){
   const color={'unova2:driftveil-city':'Red Shard','unova2:lentimas-town':'Blue Shard','unova2:humilau-city':'Yellow Shard','unova2:nacrene-city':'Green Shard'}[r.area];
   must(Array.isArray(r.offers)&&r.offers.length>0&&r.offers.length<=40,'Missing tutor offers');const seen=new Set();
   for(const o of r.offers){exact(o,['move','cost'],'tutor offer');exact(o.cost,['name','quantity'],'tutor cost');must(phrase(o.move)&&!seen.has(o.move)&&color&&o.cost.name===color&&[2,4,6,8,10,12].includes(o.cost.quantity),'Invalid tutor cost');seen.add(o.move);}
  }else must(!Object.hasOwn(r,'offers'),'Unexpected service offers');
  if(r.action==='n-ferris-wheel-ride')must(r.area==='unova2:nimbasa-city'&&r.actor==='N'&&['n-dragon-caught','friday'].every(x=>r.requirements?.includes(x)),'Invalid original N Friday meeting');
  if(r.action==='answer-truck-quiz')must(r.area==='unova2:twist-mountain'&&r.actor==='Worker'&&r.requirements?.includes('original-daily-quiz-available'),'Invalid original truck quiz');
  if(r.action==='explain-ruins-inscriptions')must(r.area==='unova2:undella-town'&&r.actor==='Zinzolin'&&['defeat-undella-postgame-hugh','receive-dive'].every(x=>r.requirements?.includes(x)),'Invalid original ruins clue handoff');
  if(r.id==='unova2:twist-mountain:service:nurse-heal')must(r.action==='heal-party'&&r.actor==='Nurse Carol'&&r.requirements?.includes('defeat-nurse-carol'),'Invalid original Nurse Carol healing');
  if(r.action==='rate-friendship')must(r.area==='unova2:icirrus-city','Invalid original Icirrus friendship check');
  if(r.action==='select-restaurant-ally')must(r.area==='unova2:striaton-city'&&r.repeat==='daily','Invalid original restaurant service');
  else must(!Object.hasOwn(r,'repeat'),'Unverified service repeat');
 }
 return Object.freeze({battles:c.battles.length,partyVariants,partySlots,interactions:c.interactions.length,services:c.services.length,kinds:Object.freeze(kinds),gymLeaders:gym.size,leagueMembers:elite.size+champions.length,productionVerified:0});
}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o;}
const counts=validate(raw);
module.exports=Object.freeze({catalog:freeze(raw),counts,validate});
