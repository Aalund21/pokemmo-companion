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
 'unova2:striaton-city':'striaton-city','unova2:accumula-town':['accumula-town','accumula-trades']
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
 'accumula-trades':'https://bulbapedia.bulbagarden.net/wiki/List_of_in-game_trade_Pok%C3%A9mon_in_Pok%C3%A9mon_Black_2_and_White_2'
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
 const ids=new Set(),battles=new Map(),gym=new Map(),elite=new Set(),champions=[],pwt=new Map();
 const identity=(r,category)=>{
  const prefix=r.area+':'+category+':';
  must(areaIds.has(r.area)&&typeof r.id==='string'&&r.id.startsWith(prefix)&&slug(r.id.slice(prefix.length))&&!ids.has(r.id)&&phrase(r.name)&&Object.hasOwn(c.sources,r.source)&&r.evidence==='mainline-candidate'&&reqs(r)&&versions(r),'Invalid/duplicate record');
  if(Object.hasOwn(secondaryAreaSources,r.area))must([secondaryAreaSources[r.area]].flat().includes(r.source)&&r.requirements?.includes('original-hall-of-fame')&&!r.objective,'Secondary area must stay outside story spine');
  if(r.source==='benga')must(['unova2:black-tower','unova2:white-treehollow','unova2:alder-house'].includes(r.area),'Wrong Benga area');
  if(['driftveil-city','strange-house'].includes(r.source))must(r.area==='unova2:'+r.source,'Wrong source area');
  if(r.area==='unova2:wellspring-cave'&&r.landmark?.startsWith('B1F'))must(r.requirements?.includes('surf'),'Missing original basement Surf access');
  if(r.source==='opelucid-city')must(['unova2:opelucid-city','unova2:drayden-house'].includes(r.area)&&!r.objective,'Wrong original Opelucid interaction');
  if(['humilau-city','marine-tube','celestial-tower'].includes(r.source))must(r.area==='unova2:'+r.source&&!r.objective,'Wrong original late-town/quest source');
  if(r.source==='celestial-tower')must(r.requirements?.includes('original-hall-of-fame')&&r.requirements.includes('start-wedding-bell-quest'),'Original wedding quest is postgame');
  if(r.source==='route-18')must(r.requirements?.includes('surf')&&r.requirements.filter(x=>['original-route-17-north','original-route-17-south'].includes(x)).length===1,'Ambiguous original Route 18 access');
  if(r.source==='bw2-trades')must(r.area==='unova2:humilau-city'&&r.id==='unova2:humilau-city:interaction:tangrowth-trade'&&category==='interaction','Wrong original trade identity');
  if(['pinwheel-forest','wellspring-cave','striaton-city','accumula-town','accumula-trades'].includes(r.source))must(r.area==='unova2:'+(r.source==='accumula-trades'?'accumula-town':r.source)&&r.requirements?.includes('original-hall-of-fame')&&!r.objective,'Wrong eastern original source or postgame access');
  ids.add(r.id);
 };
 must(Array.isArray(c.battles)&&Array.isArray(c.interactions)&&Array.isArray(c.services),'Invalid collections');
 let partyVariants=0,partySlots=0;
 for(const b of c.battles){
  exact(b,['id','area','name','role','source','mode','evidence','teams','objective','badge','specialty','badgeName','reward','rewardSource','attemptGroup','requirements','battleType','landmark','versions','rematch','round','pairedWith','pairMode','participantRole'],'battle');
  identity(b,'battle');battles.set(b.id,b);
  const roles=['gym-leader','elite-four','champion','rival','trainer','story-opponent','ally','tournament-opponent','facility-boss'];
  must(roles.includes(b.role)&&b.mode===(b.role==='ally'?'story-ally':b.role==='facility-boss'?'original-facility-boss':restaurantIds.includes(b.id)?'original-daily-multi-participant':dianaIds.includes(b.id)?'original-trade-dependent-battle':'normal-first-battle')&&(!Object.hasOwn(b,'battleType')||['single','double','multi','rotation','triple','double-or-multi'].includes(b.battleType))&&(!Object.hasOwn(b,'landmark')||phrase(b.landmark))&&(!Object.hasOwn(b,'rematch')||b.role==='trainer'&&b.rematch==='on-reentry'),'Invalid mode or role');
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
 for(const id of [...restaurantIds,...dianaIds])must(battles.has(id),'Missing original optional battle');
 must(gym.size===8&&elite.size===4&&['Shauntal','Grimsley','Caitlin','Marshal'].every(n=>elite.has(n))&&champions.join()==='Iris','Incomplete League/gym roster');
 must(pwt.size===3&&pwt.get(1)==='Hugh'&&pwt.get(2)==='Cheren'&&pwt.get(3)==='Colress','Incomplete first PWT');
 const tmLinks=new Set(),choices=new Map(),quizChoices=new Map(),kinds={gift:0,pickup:0,hidden:0,trade:0,choice:0,purchase:0};
 for(const r of c.interactions){
  exact(r,['id','area','name','kind','source','evidence','landmark','quantity','actor','requirements','options','cost','repeat','battle','versions','receivedHeldItem','exclusiveGroup','subject','pokemonLevel','pokemonAbility','shiny','price','guaranteedIV','egg'],'interaction');
  identity(r,'interaction');
  must(Object.hasOwn(kinds,r.kind)&&phrase(r.landmark)&&count(r.quantity,99),'Invalid acquisition');
  kinds[r.kind]++;
  if(r.source==='accumula-trades'){
   const first=r.id==='unova2:accumula-town:interaction:ambipom-trade',second=r.id==='unova2:accumula-town:interaction:alakazam-trade';
   must((first||second)&&r.kind==='trade'&&r.subject==='pokemon'&&r.actor==='Diana'&&r.name===(first?'Ambipom':'Alakazam')&&r.pokemonLevel===40&&r.pokemonAbility===(first?'Pickup':'Synchronize')&&r.cost?.name===(first?'Excadrill':'Hippowdon')&&r.cost.quantity===1&&r.receivedHeldItem===(first?'Sitrus Berry':'Lum Berry')&&r.repeat==='once'&&(first||r.requirements?.includes('defeat-diana-excadrill')),'Invalid original Accumula trade');
  }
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
 must(quizChoices.size===3&&quizChoices.get('select-snivy')==='Grass Gem'&&quizChoices.get('select-tepig')==='Fire Gem'&&quizChoices.get('select-oshawott')==='Water Gem','Incomplete starter quiz choices');
 must(choices.size===3&&choices.get('select-snivy')==='Miracle Seed'&&choices.get('select-tepig')==='Charcoal'&&choices.get('select-oshawott')==='Mystic Water','Missing exclusive starter item');
 for(const r of c.services){
  exact(r,['id','area','name','source','evidence','landmark','actor','action','requirements','cost','repeat','offers'],'service');identity(r,'service');
  must(phrase(r.landmark)&&phrase(r.actor)&&['heal-party','identify-hidden-power','relearn-move','forget-move','teach-ultimate-move','setup-avenue','teach-shard-move','trigger-guardian-dispersal','teach-draco-meteor','daycare-two-pokemon','start-wedding-bell-quest','ring-wedding-bell','select-restaurant-ally'].includes(r.action),'Invalid service');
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
  if(r.action==='select-restaurant-ally')must(r.area==='unova2:striaton-city'&&r.repeat==='daily','Invalid original restaurant service');
  else must(!Object.hasOwn(r,'repeat'),'Unverified service repeat');
 }
 return Object.freeze({battles:c.battles.length,partyVariants,partySlots,interactions:c.interactions.length,services:c.services.length,kinds:Object.freeze(kinds),gymLeaders:gym.size,leagueMembers:elite.size+champions.length,productionVerified:0});
}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o;}
const counts=validate(raw);
module.exports=Object.freeze({catalog:freeze(raw),counts,validate});
