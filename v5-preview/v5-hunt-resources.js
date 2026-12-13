/* Resource estimates from user-reviewed durations, costs and PP rules. */
const V5HuntResources=(function(){
'use strict';
function whole(x,min,max,label){if(x===''||x===null||x===undefined||!Number.isSafeInteger(Number(x))||Number(x)<min||Number(x)>max)throw Error('Invalid '+label);return Number(x)}
function repels(steps,items,activeSteps=0){
 steps=whole(steps,0,1000000,'covered steps');
 activeSteps=whole(activeSteps,0,1000000,'remaining active Repel steps');const startingCoverage=Math.min(steps,activeSteps),remainingSteps=steps-startingCoverage;
 if(!Array.isArray(items)||!items.length||items.length>10)throw Error('Choose 1–10 repel options');
 const rows=items.map(x=>{const duration=whole(x.duration,1,1000000,'repel duration'),stock=whole(x.stock,0,1000000,'owned quantity'),price=whole(x.price,0,1e9,'unit price'),count=Math.ceil(remainingSteps/duration),buy=Math.max(0,count-stock);return {name:String(x.name),duration,stock,price,count,buy,cost:buy*price,value:count*price,unused:activeSteps+count*duration-steps}});
 return {steps,activeSteps,startingCoverage,remainingSteps,rows,best:rows.slice().sort((a,b)=>a.cost-b.cost||a.value-b.value||a.unused-b.unused)[0]};
}
// A party move PP bar and an Ocarina's charges must not be added together.
const scentReference=Object.freeze({
 move:Object.freeze({
  basePP:20, overworldPPPerUse:5, leppaPP:10,
  costSource:'https://forums.pokemmo.com/index.php?/topic/62654-changelog-01042016/&do=findComment&comment=1245925',
  capacitySource:'https://forums.pokemmo.com/index.php?/topic/72850-sweet-scent-pokemmo-map-ev-and-shiny/',
  leppaSource:'https://forums.pokemmo.com/index.php?/topic/120706-pokemmo-shiny-hunting-guide-2026-encnespt-released-in-2020/',
  automatedRestoreSource:'https://forums.pokemmo.com/index.php?/topic/189893-changelog-shiny-wars-2025/',
 }),
 ocarina:Object.freeze({
  refillAtPC:true, partyMovePPIsSeparate:true,
  capacity:null,
  refillSource:'https://forums.pokemmo.com/index.php?/topic/192933-changelog-halloween-2025/',
 }),
});
function scent(input){
 const recoveryPolicy=input.recoveryPolicy===undefined?'plan-purchases':input.recoveryPolicy;
 if(!['plan-purchases','owned-items-only','full-heals-only'].includes(recoveryPolicy))throw Error('Choose a valid PP recovery policy');
 const itemsAllowed=recoveryPolicy!=='full-heals-only';
 const goal=whole(input.hordes,0,100000,'planned hordes'),maxPP=whole(input.maxPP,1,1000,'maximum PP'),initialPP=whole(input.initialPP,0,maxPP,'starting PP'),perUse=whole(input.perUse,1,maxPP,'PP per successful use'),heals=whole(input.heals,0,100000,'planned full heals');
 const restorePP=itemsAllowed?whole(input.restorePP,1,maxPP,'PP restored per item'):0;
 const stock=itemsAllowed?whole(input.stock,0,100000,'restoration stock'):0;
 const price=recoveryPolicy==='plan-purchases'?whole(input.price,0,1e9,'restoration cost'):0;
 // Full heals first. An unavailable item is never applied in a restricted policy.
 let pp=initialPP,usedHeals=0,usedItems=0,casts=0,wastedPP=0;
 while(casts<goal){
  const next=Math.min(goal-casts,Math.floor(pp/perUse));
  if(next){pp-=next*perUse;casts+=next;continue}
  if(usedHeals<heals){pp=maxPP;usedHeals++;continue}
  if(!itemsAllowed||(recoveryPolicy==='owned-items-only'&&usedItems>=stock))break;
  const missing=perUse-pp;
  const requiredItems=Math.ceil(missing/restorePP);
  const items=recoveryPolicy==='owned-items-only'?Math.min(requiredItems,stock-usedItems):requiredItems;
  // Don't consume even part of a refill if the remaining stock cannot fund one cast.
  if(items<requiredItems)break;
  const restored=Math.min(maxPP-pp,items*restorePP);wastedPP+=items*restorePP-restored;pp+=restored;usedItems+=items;
 }
 const buy=recoveryPolicy==='plan-purchases'?Math.max(0,usedItems-stock):0;
 return {goal,initialCasts:Math.floor(initialPP/perUse),castsPerFull:Math.floor(maxPP/perUse),usedHeals,usedItems,buy,cost:buy*price,remainingPP:pp,wastedPP,recoveryPolicy,plannedCastsCovered:casts,uncoveredCasts:goal-casts};
}
const shinyRateSource='https://support.pokemmo.com/knowledgebase/article/shiny-rate';
const shinyPresets=Object.freeze([
 ['base','Base shiny rate',30000,false],
 ['donator','Donator Status only',27000,true],
 ['charm','Shiny Charm only',27000,true],
 ['both','Donator Status and Shiny Charm',24000,true]
].map(([id,label,denominator,approximate])=>Object.freeze({id,label,denominator,approximate})));
function oddsPreset(preset='manual',denominator){
 if(preset==='manual')return {id:preset,label:'Manual odds',denominator:whole(denominator,1,1000000000,'odds denominator'),approximate:false,source:null};
 const entry=shinyPresets.find(x=>x.id===preset);
 if(!entry)throw Error('Choose a listed rate scenario');
 return {...entry,source:shinyRateSource};
}
function huntOdds(input){
 const encounters=whole(input.encounters,0,100000000,'encounter count'),perEncounter=whole(input.perEncounter,1,5,'Pokémon per encounter'),rate=oddsPreset(input.oddsPreset,input.denominator),denominator=rate.denominator,targetPercent=Number(input.targetPercent),seconds=Number(input.seconds);
 if(input.targetPercent===''||!Number.isFinite(targetPercent)||targetPercent<=0||targetPercent>=100||input.seconds===''||!Number.isFinite(seconds)||seconds<=0||seconds>3600)throw Error('Choose a probability below 100% and positive encounter duration');
 const p=1/denominator,n=encounters*perEncounter,chance=n===0?0:p===1?1:-Math.expm1(n*Math.log1p(-p)),required=p===1?1:Math.ceil(Math.log1p(-targetPercent/100)/Math.log1p(-p)),battles=Math.ceil(required/perEncounter);
 return {encounters,pokemon:n,chance,rate,requiredPokemon:required,requiredEncounters:battles,activeHours:encounters*seconds/3600,targetHours:battles*seconds/3600};
}
function fishing(input){
 const casts=whole(input.casts,1,100000,'planned casts'),bite=Number(input.bitePercent),target=Number(input.targetPercent),seconds=Number(input.castSeconds),battle=Number(input.battleSeconds);
 if([input.bitePercent,input.targetPercent,input.castSeconds,input.battleSeconds].some(x=>x===''||x==null)||![bite,target].every(x=>Number.isFinite(x)&&x>=0&&x<=100)||!Number.isFinite(seconds)||seconds<=0||seconds>3600||!Number.isFinite(battle)||battle<0||battle>3600)throw Error('Enter valid observed fishing assumptions');
 const encounters=casts*bite/100,p=bite*target/10000,minutes=(casts*seconds+encounters*battle)/60;
 return {casts,expectedEncounters:encounters,expectedTargets:casts*p,chance:p===1?1:-Math.expm1(casts*Math.log1p(-p)),minutes,targetsPerHour:casts*p*60/minutes};
}
function catchBudget(input,items){
 const targets=whole(input.targets,1,10000,'target encounters'),throws=whole(input.throws,1,1000,'throw limit');
 if(!Array.isArray(items)||!items.length||items.length>20)throw Error('Choose 1–20 ball options');
 const rows=items.map(x=>{const chance=Number(x.chance)/100,stock=whole(x.stock,0,1000000,'owned balls'),price=whole(x.price,0,1e9,'unit price');if(x.chance===''||x.chance==null||!Number.isFinite(chance)||chance<=0||chance>1)throw Error('Enter catch probability per throw above zero and at most 100%');
 const success=chance===1?1:-Math.expm1(throws*Math.log1p(-chance)),expected=targets*success/chance,maxBalls=targets*throws,expectedBalls=Math.min(maxBalls,Math.ceil(expected-1e-9)),buy=Math.max(0,maxBalls-stock);
 return {name:String(x.name),chance,success,expectedCaught:targets*success,allCaughtProbability:Math.pow(success,targets),expectedBalls:expected,expectedConsumedValue:expected*price,expectedPlanningPurchase:Math.max(0,expectedBalls-stock)*price,maxBalls,buy,maxPurchase:buy*price,costPerExpectedCatch:price/chance};});
 return {targets,throws,rows:rows.sort((a,b)=>b.success-a.success||a.expectedConsumedValue-b.expectedConsumedValue)};
}

// Historical community observations are reference hints, never automatically applied modifiers.
const fieldAbilities=[
 [['Arena Trap','Illuminate','No Guard','Swarm'],'Encounter frequency','2023 report: increase by 10%; verify meaning and current tooltip.'],
 [['Cute Charm'],'Gender targeting','2023 report: greater opposite-gender encounter chance (25% reported).'],
 [['Flame Body','Magma Armor'],'Egg hatching','2023 report: 25% faster hatching rate; Donator interaction reported. Do not assume elapsed time reduction.'],
 [['Honey Gather'],'Item collection','Occasional Honey reported; rate unknown.'],
 [['Hustle','Pressure','Vital Spirit'],'Encounter level','Reported preference for higher-level encounters.'],
 [['Intimidate','Keen Eye'],'Encounter level','Reported suppression of some lower-level encounters.'],
 [['Pickup'],'Item collection','Lead Pokémon may collect area-dependent loot after wild battles; historical Sinnoh limitation unverified.'],
 [['Sand Veil'],'Weather encounters','2023 report: 25% reduction in sandstorm; verify current value.'],
 [['Snow Cloak'],'Weather encounters','2023 report: 25% reduction in snowstorm. October 30, 2026 update extends effect to all snow; verify percentage.'],
 [['Stench','Quick Feet','White Smoke'],'Encounter frequency','2023 report: 10% reduction; verify current tooltip.'],
 [['Sticky Hold','Suction Cups'],'Fishing','2023 report: 25% increase in fishing encounters; verify current effect.'],
 [['Synchronize'],'Nature targeting','2023 report: 20% matching nature chance. 2025 community tooltip project also reports 20%; verify in game.']
].flatMap(([names,purpose,note])=>names.map(name=>({name,purpose,note,source:'Community report, 2023-08-01',status:'Review current effect'})));
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');
function abilityCandidates(species,owned,query=''){
 const q=norm(query),rows=fieldAbilities.filter(x=>!q||norm(x.name).includes(q)||norm(x.purpose).includes(q));
 return rows.map(x=>({...x,species:species.filter(p=>p.abilities?.some(a=>norm(a.name)===norm(x.name))).map(p=>({id:p.id,name:p.name,obtainable:p.obtainable===true})),owned:owned.filter(p=>norm(p.ability_name)===norm(x.name)).map(p=>({id:p.object_id,name:p.species_name,level:p.level,location:p.location}))}));
}
const gemRecipes={Flying:'Sharp Beak',Fire:'Charcoal',Ice:'NeverMeltIce',Normal:'Silk Scarf',Poison:'Poison Barb',Electric:'Magnet',Water:'Mystic Water',Fighting:'Black Belt',Dark:'Black Glasses',Grass:'Miracle Seed',Ground:'Soft Sand',Ghost:'Spell Tag',Psychic:'Twisted Spoon',Steel:'Metal Coat'};
function gemPlan(input,items){
 const type=input.type,goal=whole(input.goal,1,100000,'gem target'),stock=whole(input.stock,0,100000,'owned gems');
 if(!Object.hasOwn(gemRecipes,type))throw Error('Choose a documented historical recipe');
 const shortage=Math.max(0,goal-stock),batches=Math.ceil(shortage/10),resolve=name=>{const a=items.filter(i=>norm(i.name)===norm(name));return a.length===1?{id:a[0].id,name:a[0].name}:null};
 const gem=resolve(type+' Gem'),cluster=resolve('Mysterious Gem Cluster'),ingredient=resolve(gemRecipes[type]);
 const needs=batches&&cluster&&ingredient?[{id:cluster.id,qty:batches},{id:ingredient.id,qty:batches}]:[];
 return {type,goal,stock,shortage,batches,output:batches*10,leftover:stock+batches*10-goal,gem,cluster,ingredient,needs,canLink:!!gem&&!!cluster&&!!ingredient&&batches>0&&input.confirmed===true,hiddenPowerEligible:type!=='Normal',notice:'Historical 2023 recipe: ten gems per batch; forty matching gems reported for Hidden Power changes. Confirm current crafting recipe and eligible type before purchase. Missing recipe types are not inferred.'};
}


const guideVideos=Object.freeze(['ZkkgdT7ogKc','sBsZvyuJVS8','dupKmmgc7vA','LA3UHY9cI0s'].map(id=>({id,url:'https://www.youtube.com/watch?v='+id,status:'Content not retrieved; review required'})));
function alphaRoleFingerprint(p){return JSON.stringify([p.species_id??null,p.form_id??null,p.level??null,p.ability_name??null,p.held_item_name??null,p.nature_name??null,p.iv??null,p.ev??null,Array.isArray(p.moves)?p.moves.map(m=>m.move_id):null])}
function alphaPreparation(input,owned,items,report=null,now=Date.now()){
 if(!Array.isArray(input.team)||input.team.length>6||new Set(input.team.map(x=>x.objectId)).size!==input.team.length||!Array.isArray(input.supplies)||input.supplies.length>20||!Array.isArray(owned)||!Array.isArray(items))throw Error('Invalid preparation plan');
 const minutes=whole(input.travelMinutes,0,1440,'travel minutes'),setup=whole(input.setupMinutes,0,1440,'preparation minutes'),battle=whole(input.battleMinutes,1,1440,'battle allowance'),totalMinutes=minutes+setup+battle;
 const team=input.team.map(x=>{const p=owned.find(y=>y.object_id===x.objectId),role=String(x.role||'').trim();if(!role||role.length>80)throw Error('Enter a short role');return {id:x.objectId,role,name:p?.species_name??'Missing snapshot match',level:p?.level??null,ability:p?.ability_name??null,heldItem:p?.held_item_name??null,status:!p?'Missing':x.confirmed===true&&x.fingerprint===alphaRoleFingerprint(p)?'Reviewed role':x.confirmed===true?'Snapshot changed — review again':'Needs move/ability review'}});
 const needs=new Map();for(const x of input.supplies){const id=whole(x.id,0,1e9,'item identity'),qty=whole(x.qty,1,100000,'planned quantity'),item=items.find(i=>i.id===id);if(!item)throw Error('Choose imported item');needs.set(id,{id,qty:(needs.get(id)?.qty||0)+qty,name:item.name})}
 const supplies=[...needs.values()];let timing={status:'No reviewed expiry',remainingMinutes:null,marginMinutes:null};
 if(report?.kind==='Alpha'){
  if(report.endedAt)timing.status='Reported ended';
  else if(Number.isFinite(report.expiresAt)&&Number.isFinite(report.spawnAt)&&Number.isFinite(report.durationMinutes)&&report.expiresAt===report.spawnAt+report.durationMinutes*60000&&Number.isFinite(report.observedAt)&&report.spawnAt>0&&report.spawnAt<=report.observedAt&&report.observedAt<=now&&report.durationMinutes>0){const remainingMinutes=(report.expiresAt-now)/60000,marginMinutes=remainingMinutes-totalMinutes;timing={remainingMinutes,marginMinutes,status:remainingMinutes<=0?'Past estimated expiry':marginMinutes<0?'Allowance exceeds estimated window':'Allowance fits estimated window'};}
 }
 return {team,supplies,totalMinutes,timing,readyForReview:team.length>0&&team.every(x=>x.status==='Reviewed role')&&supplies.length>0,notice:'Manual checklist and time allowance only. Does not verify Alpha activity, capture strategy, catch probability, team effectiveness or access. A callout without a known spawn and duration has unknown expiry.'};
}

return {guideVideos,alphaRoleFingerprint,alphaPreparation,repels,scent,scentReference,shinyPresets,shinyRateSource,oddsPreset,huntOdds,fishing,catchBudget,fieldAbilities,abilityCandidates,gemRecipes,gemPlan};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5HuntResources;
