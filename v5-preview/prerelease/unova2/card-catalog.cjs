'use strict';
// Isolated, factual reference inventory. It is deliberately not a live card provider.
const {catalog:story}=require('./story-catalog.cjs');
const raw=require('./card-catalog.json');
const must=(ok,msg)=>{if(!ok)throw Error(msg)};
const exact=(o,keys,label)=>{must(o&&Object.getPrototypeOf(o)===Object.prototype,'Invalid '+label);for(const k of Object.keys(o))must(keys.includes(k),'Unexpected '+label+' field '+k)};
const phrase=s=>typeof s==='string'&&s.trim().length>0&&s.length<=180;
const slug=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const count=(x,max)=>Number.isInteger(x)&&x>=1&&x<=max;
const areaIds=new Set(story.areas.map(a=>a.id));
const objectiveIds=new Map(story.steps.map(s=>[s.id,s]));
const extraSources={
 'gym-teams':'https://www.serebii.net/black2white2/gyms.shtml',
 'league-teams':'https://www.serebii.net/black2white2/elitefour.shtml',
 'skyla-reward':'https://bulbapedia.bulbagarden.net/wiki/Skyla'
};
const starters=['Snivy','Tepig','Oshawott'];
const reqs=r=>!Object.hasOwn(r,'requirements')||Array.isArray(r.requirements)&&r.requirements.length>0&&r.requirements.every(slug)&&new Set(r.requirements).size===r.requirements.length;
function validate(c){
 exact(c,['schemaVersion','region','releaseState','evidence','scope','sources','battles','interactions'],'card catalog');
 must(c.schemaVersion===1&&c.region==='unova2'&&c.releaseState==='prerelease'&&c.evidence==='mainline-candidate'&&typeof c.scope==='string','Prelaunch only');
 exact(c.sources,[...Object.keys(story.sources).filter(k=>story.sources[k].kind==='mainline'),...Object.keys(extraSources)],'sources');
 for(const [id,s] of Object.entries(c.sources)){
  exact(s,['kind','url','reviewed'],'source');
  must(s.kind==='mainline'&&s.url===(extraSources[id]||story.sources[id]?.url)&&/^\d{4}-\d{2}-\d{2}$/.test(s.reviewed),'Invalid source');
 }
 const ids=new Set(),battles=new Map(),gym=new Map(),elite=new Set(),champions=[];
 const identity=(r,category)=>{
  const prefix=r.area+':'+category+':';
  must(areaIds.has(r.area)&&typeof r.id==='string'&&r.id.startsWith(prefix)&&slug(r.id.slice(prefix.length))&&!ids.has(r.id)&&phrase(r.name)&&Object.hasOwn(c.sources,r.source)&&r.evidence==='mainline-candidate'&&reqs(r),'Invalid/duplicate record');
  ids.add(r.id);
 };
 must(Array.isArray(c.battles)&&Array.isArray(c.interactions),'Invalid collections');
 let partyVariants=0,partySlots=0;
 for(const b of c.battles){
  exact(b,['id','area','name','role','source','mode','evidence','teams','objective','badge','specialty','badgeName','reward','rewardSource','attemptGroup','requirements','battleType'],'battle');
  identity(b,'battle');battles.set(b.id,b);
  const roles=['gym-leader','elite-four','champion','rival','trainer','story-opponent'];
  must(roles.includes(b.role)&&b.mode==='normal-first-battle'&&(!Object.hasOwn(b,'battleType')||b.battleType==='double'),'Invalid mode or role');
  if(b.objective)must(objectiveIds.get(b.objective)?.area===b.area,'Wrong area objective');
  exact(b.teams,['any',...starters],'teams');
  const keys=Object.keys(b.teams);
  must(keys.length===1&&keys[0]==='any'||keys.length===3&&starters.every(k=>keys.includes(k)),'Incomplete/mixed starter variants');
  for(const t of Object.values(b.teams)){
   must(Array.isArray(t)&&t.length>=1&&t.length<=6,'Invalid party');
   for(const m of t){exact(m,['species','level'],'team member');must(phrase(m.species)&&count(m.level,100),'Invalid species/level');}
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
  }else must(!Object.hasOwn(b,'attemptGroup'),'Invalid attempt group');
 }
 must(gym.size===8&&elite.size===4&&['Shauntal','Grimsley','Caitlin','Marshal'].every(n=>elite.has(n))&&champions.join()==='Iris','Incomplete League/gym roster');
 const tmLinks=new Set(),kinds={gift:0,pickup:0,hidden:0,trade:0,choice:0};
 for(const r of c.interactions){
  exact(r,['id','area','name','kind','source','evidence','landmark','quantity','actor','requirements','options','cost','repeat','battle'],'interaction');
  identity(r,'interaction');
  must(Object.hasOwn(kinds,r.kind)&&phrase(r.landmark)&&count(r.quantity,99),'Invalid acquisition');
  kinds[r.kind]++;
  const fromNpc=['gift','choice','trade'].includes(r.kind);
  must(fromNpc?phrase(r.actor):!Object.hasOwn(r,'actor'),'Invalid actor');
  if(r.kind==='trade'){exact(r.cost,['name','quantity'],'trade cost');must(phrase(r.cost.name)&&count(r.cost.quantity,99)&&r.repeat==='daily','Invalid trade terms');}
  else must(!Object.hasOwn(r,'cost')&&!Object.hasOwn(r,'repeat'),'Non-trade cost/repeat');
  if(r.kind==='choice')must(r.quantity===1&&Array.isArray(r.options)&&r.options.length===3&&starters.every(s=>r.options.includes(s)),'Invalid starter selection');
  else must(!Object.hasOwn(r,'options'),'Unexpected options');
  if(r.battle){
   const b=battles.get(r.battle);
   must(b?.role==='gym-leader'&&b.area===r.area&&b.name===r.actor&&b.reward===r.name&&b.rewardSource===r.source&&r.requirements?.includes('badge-'+b.badge)&&!tmLinks.has(b.id),'Invalid gym reward reference');
   tmLinks.add(b.id);
  }
 }
 must(tmLinks.size===8,'Missing gym reward');
 return Object.freeze({battles:c.battles.length,partyVariants,partySlots,interactions:c.interactions.length,kinds:Object.freeze(kinds),gymLeaders:gym.size,leagueMembers:elite.size+champions.length,productionVerified:0});
}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o;}
const counts=validate(raw);
module.exports=Object.freeze({catalog:freeze(raw),counts,validate});
