/* PokeMMO rematches — manual logs only, no game access. */
(function(root){
'use strict';
const HOUR=3600000;
const leagueOpponent=id=>typeof id==='string'&&/^npc:(?:kanto|johto|hoenn|sinnoh|unova):(?:indigo-plateau|ever-grande-city|pokemon-league):(?:elite-four|champion)-/.test(id);
const kind=id=>typeof id==='string'&&id.startsWith('gym:')&&!['gym:Unova:0','gym:Kanto:7'].includes(id)?'gym':typeof id==='string'&&id.startsWith('npc:')&&!leagueOpponent(id)?'trainer':null;
function evaluate(activity, records, eligibleIds, completedRegions, now=Date.now()){
 return evaluateWithWins(activity,records,completedRegions,now,last=>[...new Set(eligibleIds)]
  .filter(id=>id!==activity.id&&kind(id)&&Object.hasOwn(records,id)&&Number(records[id].last)>last&&Number(records[id].last)<=now).length);
}
function evaluateWithWins(activity,records,completedRegions,now,countWins){
  const type=kind(activity.id);if(!type)throw Error('Not an individual rematch opponent');
  const s=Object.hasOwn(records,activity.id)?records[activity.id]:{},last=Number(s.last)||0;
  const wins=last>0&&last<=now?countWins(last):0;
  const gate=last>0?Math.max(0,5-wins):null;
  const next=last>0&&last<=now?Math.max(last+(type==='gym'?18:6)*HOUR,Number(s.override)||0):0;
  const locked=type==='gym'&&completedRegions[activity.region]!==true;
  if(locked)return {label:'Elite Four not confirmed',cl:'neutral',next:0,gate,ready:false,locked:true};
  if(!last||last>now)return {label:'Not logged — check in game',cl:'neutral',next:0,gate:null,ready:false,locked:false};
  if(next>now)return {label:'Cooling down',cl:'waiting',next,gate,ready:false,locked:false};
  if(gate)return {label:'Other wins required',cl:'waiting',next:0,gate,ready:false,locked:false};
  return {label:'Eligible by recorded rules',cl:'ready',next:0,gate:0,ready:true,locked:false};
}
// A single read-only view uses the same confirmed win history for every row.
function createReadinessReader(records,eligibleIds,completedRegions,now=Date.now()){
 let times;
 const countWins=last=>{
  if(!times){
   times=[];
   for(const id of new Set(eligibleIds)){
    if(!kind(id)||!Object.hasOwn(records,id))continue;
    const at=Number(records[id].last);
    if(at>0&&at<=now)times.push(at);
   }
   times.sort((a,b)=>a-b);
  }
  // Strictly later timestamps exclude the current opponent and ties.
  let lo=0,hi=times.length;
  while(lo<hi){const mid=Math.floor((lo+hi)/2);if(times[mid]<=last)lo=mid+1;else hi=mid;}
  return times.length-lo;
 };
 return activity=>evaluateWithWins(activity,records,completedRegions,now,countWins);
}
function registration(route,trainer,activities){
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 if(!route?.region||!route.name||!trainer?.name||kind(trainer.id)!=='trainer'||trainer.gymActivityId||trainer.identityUnknown===true||(trainer.rematchListed!==true||trainer.stageUnresolved===true))throw Error('Choose a source-listed rematchable trainer');
 const sameId=activities.filter(a=>a.id===trainer.id);
 if(sameId.length)return {status:sameId.length===1?'Registered':'Conflicting identity',matches:sameId.map(a=>a.id),activity:null};
 const sameName=activities.filter(a=>kind(a.id)==='trainer'&&a.region===route.region&&norm(a.name)===norm(trainer.name));
 const locationMatch=sameName.filter(a=>norm(a.location)===norm(route.name)||norm(a.location)===norm(route.name+' '+(trainer.location||trainer.floor||'')));
 if(sameName.length)return {status:locationMatch.length===1?'Possible existing record':'Review same-name records',matches:sameName.map(a=>a.id),activity:null};
 return {status:'Not registered',matches:[],activity:{id:trainer.id,name:trainer.name,location:route.name,region:route.region,frequency:'6h',mode:'rolling',hours:6,eligible:true,note:route.region+' · '+route.name+' · Player-confirmed rematchable trainer',url:route.source?.url||'',routeId:route.id,routeCheckpoint:JSON.stringify([route.id,'trainers',trainer.id])}};
}

const rules={source:'https://support.pokemmo.com/knowledgebase/article/trainer-and-gym-leader-rematches',trainerHours:6,gymHours:18,otherWins:5};
function routeReview(ids,activities,records,completedRegions,now=Date.now()){
 if(!Array.isArray(ids)||ids.length>100||new Set(ids).size!==ids.length)throw Error('Select up to 100 distinct individual opponents');
 const by=new Map(activities.filter(a=>kind(a.id)&&a.eligible!==false).map(a=>[a.id,a])),eligible=eligibleOpponentIds([...by.values()],completedRegions);
 if(ids.some(id=>!by.has(id)))throw Error('Route contains an unrecognized or ineligible opponent');
 const hypothetical={...records},rows=[];
 for(const [i,id] of ids.entries()){
 const a=by.get(id),at=now+i*60000,z=evaluate(a,hypothetical,eligible,completedRegions,at);
 const unknown=!z.locked&&z.gate===null;
 rows.push({id,name:a.name,region:a.region,kind:kind(id),status:z.label,gate:z.gate,next:z.next,ready:z.ready,unknown,locked:z.locked,simulatedAt:at});
 if(z.ready)hypothetical[id]={last:at};
 }
 const unlocked=ids.filter(id=>kind(id)!=='gym'||completedRegions[by.get(id).region]===true);
 return {rows,distinct:ids.length,unlocked:unlocked.length,cycleSufficient:unlocked.length>=6,cycleHours:unlocked.some(id=>kind(id)==='gym')?18:6,ready:rows.filter(x=>x.ready).length,unknown:rows.filter(x=>x.unknown).length,locked:rows.filter(x=>x.locked).length};
}
function recordWin(activity,records,at,now=Date.now(),options={}){
 if(!kind(activity?.id)||activity.eligible===false)throw Error('Choose an eligible individual opponent');
 if(!Number.isFinite(at)||at<=0||at>now)throw Error('Use a confirmed victory time in the past');
 const old=Object.hasOwn(records,activity.id)?records[activity.id]:{},last=Number(old.last)||0;
 if(at===last)return records;
 if(at<last&&(options.confirmCorrection!==true||options.expectedLast!==last))throw Error('A newer victory is already saved. Review its timestamp and explicitly confirm a correction.');
 return {...records,[activity.id]:{...old,last:at,override:0}};
}


/* Only explicit completed story milestones or an independent player confirmation unlock gyms.
   An unfinished League attempt, badges, or a rematch timer never implies this unlock. */
function regionalUnlocks(regionData,storyChecks={},manual={}){
 const result={};
 for(const [region,data] of Object.entries(regionData||{})){
  const label=region==='Unova'?'Complete initial Pokémon League and N’s Castle storyline':'Defeat Elite Four and Champion';
  const i=(data.story||[]).indexOf(label),storyKey=i<0?null:region+':story'+i,story=storyKey!==null&&storyChecks[storyKey]===true,confirmed=manual[region]===true;
  result[region]={unlocked:story||confirmed,story,manual:confirmed,storyKey,label,source:story?'Storyline completion':confirmed?'Manual Elite Four confirmation':'Not confirmed'};
 }
 return result;
}
function unlockFlags(rows){return Object.fromEntries(Object.entries(rows).map(([r,x])=>[r,x.unlocked===true]))}
function eligibleOpponentIds(activities,completedRegions){
 return [...new Set(activities.filter(a=>kind(a.id)&&a.eligible!==false&&(kind(a.id)!=='gym'||completedRegions[a.region]===true)).map(a=>a.id))];
}


function opponentReference(activity,routes,tools){
 if(!kind(activity?.id))return {status:'Not an individual opponent',target:null,area:null};
 if(kind(activity.id)==='gym'){
  const striaton=activity.region==='Unova'&&/^gym:Unova:striaton-(cilan|chili|cress)$/.exec(activity.id);
  if(striaton){
   const hits=routes.flatMap(route=>route.id==='unova:striaton-city'&&route.region==='Unova'?(route.trainers||[]).filter(t=>t.gymActivityId==='gym:Unova:0'&&t.rematchListed===true&&!t.stageUnresolved&&!t.identityUnknown).map(t=>({route,t})):[]);
   if(hits.length!==1)return {status:'Striaton gym identity requires review',target:null,area:null};
   const {route,t}=hits[0],name=striaton[1],stage=(t.rematchStages||[]).find(s=>typeof s.stage==='string'&&s.stage.toLowerCase().startsWith(name+' '));
   return {status:stage?'Linked '+name+' roster references; select actual rotation':'Roster not reviewed for '+name+'; shared gym reference only',target:tools.checkpoint(routes,JSON.stringify([route.id,'trainers',t.id])),area:route,preferredStage:stage?'rematch:'+stage.stage:null};
  }
  const hits=routes.flatMap(route=>route.region===activity.region?(route.trainers||[]).filter(t=>t.gymActivityId===activity.id&&t.rematchListed===true&&!t.stageUnresolved&&!t.identityUnknown).map(t=>({route,t})):[]);
  if(hits.length===1){const {route,t}=hits[0];return {status:'Linked gym roster reference; select actual rematch team',target:tools.checkpoint(routes,JSON.stringify([route.id,'trainers',t.id])),area:route};}
  if(hits.length>1)return {status:'Conflicting gym identities; review required',target:null,area:null};
 }
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const reviewed=t=>t?.rematchListed===true&&!t.stageUnresolved&&!t.identityUnknown;
 const areas=routes.filter(r=>r.region===activity.region&&activity.location&&norm(r.name)===norm(activity.location)&&(!activity.routeId||r.id===activity.routeId));
 const area=areas.length===1?areas[0]:null;
 if(activity.routeCheckpoint){
  const x=tools.checkpoint(routes,activity.routeCheckpoint);
  if(kind(activity.id)==='trainer'&&x?.kind==='trainers'&&area&&x.route.id===area.id&&x.entry.id===activity.id&&reviewed(x.entry))return {status:'Reviewed trainer reference',target:x,area};
  return {status:'Linked trainer reference requires review',target:null,area:null};
 }
 if(kind(activity.id)==='trainer'&&area){
  const trainers=area.trainers||[],exact=trainers.filter(t=>t.id===activity.id);
  const candidates=exact.length?exact.filter(reviewed):trainers.filter(t=>reviewed(t)&&norm(t.name)===norm(activity.name));
  if(candidates.length===1)return {status:'Source trainer candidate (verify identity)',target:null,area,candidate:JSON.stringify([area.id,'trainers',candidates[0].id])};
 }
 return {status:area?'Area reference only':'Location or identity needs review',target:null,area};
}
function readyOpponents(activities,records,completedRegions,filters={},now=Date.now()){
 const lookup=createReadinessReader(records,eligibleOpponentIds(activities,completedRegions),completedRegions,now),seen=new Set(),rows=[],q=String(filters.query||'').trim().toLowerCase();
 for(const a of activities){
  if(!kind(a.id)||a.eligible===false||seen.has(a.id))continue;seen.add(a.id);
  if(filters.region&&a.region!==filters.region||filters.type&&kind(a.id)!==filters.type||q&&!(a.name+' '+(a.location||'')).toLowerCase().includes(q))continue;
  const z=lookup(a),state=z.locked?'locked':z.ready?'ready':z.gate===null?'unknown':z.next>now?'cooldown':'wins';
  rows.push({activity:a,...z,state});
 }
 const counts={ready:0,unknown:0,cooldown:0,wins:0,locked:0};for(const x of rows)counts[x.state]++;
 const rank=['ready','unknown','wins','cooldown','locked'];
 return {counts,rows:rows.filter(x=>!filters.state||filters.state==='all'||x.state===filters.state).sort((a,b)=>rank.indexOf(a.state)-rank.indexOf(b.state)||(a.next||0)-(b.next||0)||a.activity.region.localeCompare(b.activity.region)||String(a.activity.location||'').localeCompare(String(b.activity.location||''))||a.activity.name.localeCompare(b.activity.name))};
}


const amount=(v,label)=>{if(v===''||v==null||!Number.isSafeInteger(Number(v))||Number(v)<0||Number(v)>1e9)throw Error('Enter a valid '+label+' (zero allowed)');return Number(v)};
const minutes=(v,label)=>{if(v===''||v==null||!Number.isFinite(Number(v))||Number(v)<0||Number(v)>1440)throw Error('Enter valid '+label+' minutes');return Number(v)};
function earningsContext(input){
 if(input==null)return null;
 const gameVersion=typeof input.gameVersion==='string'?input.gameVersion.trim():'',badgeCount=input.badgeCount,leagueCleared=input.leagueCleared,partyMaxLevel=input.partyMaxLevel;
 if(!gameVersion||gameVersion.length>160||!Number.isInteger(badgeCount)||badgeCount<0||badgeCount>8||typeof leagueCleared!=='boolean'||!Number.isInteger(partyMaxLevel)||partyMaxLevel<1||partyMaxLevel>100)throw Error('Confirm game version, regional badges, League status and highest party level');
 return {gameVersion,badgeCount,leagueCleared,partyMaxLevel};
}
function comparableEarnings(b,scope){if(scope==null)return true;if(!b.context)return false;try{return JSON.stringify(earningsContext(b.context))===JSON.stringify(scope)}catch{return false}}
function runStart(id,name,at,bonus='none',now=Date.now()){
 if(typeof id!=='string'||!id||!String(name||'').trim()||String(name).length>100||!Number.isFinite(at)||at<=0||at>now||!['none','amulet','other','mixed'].includes(bonus))throw Error('Invalid run details');
 return {id,name:String(name).trim(),startedAt:at,bonus,battles:[],endedAt:null,costs:null};
}
function runBattle(run,activity,input,now=Date.now()){
 if(!run||run.endedAt||!kind(activity?.id)||activity.eligible===false||run.battles.length>=300)throw Error('Choose an active run and eligible individual opponent');
 const at=Number(input.at),previous=run.battles.at(-1)?.at??run.startedAt;
 if(!Number.isFinite(at)||at<run.startedAt||at<=previous||at>now)throw Error('Victory time must follow the previous logged victory and be no later than now');
 if(run.battles.some(x=>x.opponent===activity.id))throw Error('Opponent already logged in this run; start another run for repeat cycles');
 const gross=amount(input.gross,'observed payout'),battleMinutes=minutes(input.battleMinutes,'battle duration');
 if(battleMinutes<=0||battleMinutes*60000>at-previous+60000)throw Error('Battle duration exceeds the observed interval or is zero');
 return {...run,battles:[...run.battles,{opponent:activity.id,name:activity.name,region:activity.region,kind:kind(activity.id),at,gross,battleMinutes,...(input.context!=null?{context:earningsContext(input.context)}:{})}]};
}
function runFinish(run,input,now=Date.now()){
 if(!run||run.endedAt||!run.battles.length)throw Error('Choose an unfinished run with at least one victory');
 const at=Number(input.at),last=run.battles.at(-1).at;
 if(!Number.isFinite(at)||at<last||at>now||at<=run.startedAt)throw Error('Invalid finish time');
 const costs={travel:amount(input.travel,'travel cost'),healing:amount(input.healing,'healing cost'),bonus:amount(input.bonus,'bonus item cost'),other:amount(input.other,'other cost')};
 return {...run,endedAt:at,costs};
}
function runMetrics(run){
 const gross=run.battles.reduce((n,b)=>n+b.gross,0),battleMinutes=run.battles.reduce((n,b)=>n+b.battleMinutes,0),elapsed=run.endedAt?(run.endedAt-run.startedAt)/60000:null,cost=run.costs?Object.values(run.costs).reduce((n,x)=>n+x,0):null,net=cost===null?null:gross-cost;
 return {gross,battleMinutes,elapsed,cost,net,perHour:elapsed>0&&net!==null?net*60/elapsed:null,overheadMinutes:elapsed!==null?Math.max(0,elapsed-battleMinutes):null};
}
function runHistory(runs,bonus,context=null){
 const scope=earningsContext(context),by=new Map();for(const run of runs||[]){if(!run.endedAt||run.bonus!==bonus)continue;for(const b of run.battles){if(!comparableEarnings(b,scope))continue;const x=by.get(b.opponent)||{count:0,gross:0,minutes:0};x.count++;x.gross+=b.gross;x.minutes+=b.battleMinutes;by.set(b.opponent,x)}}
 return new Map([...by].map(([id,x])=>[id,{samples:x.count,meanGross:x.gross/x.count,meanMinutes:x.minutes/x.count}]));
}
function runProjection(ids,runs,bonus,overhead,cost,context=null){
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length)throw Error('Choose distinct opponents');
 const by=runHistory(runs,bonus,context),rows=ids.map(id=>({id,...(by.get(id)||{samples:0,meanGross:null,meanMinutes:null})})),known=rows.filter(x=>x.samples),gross=known.reduce((n,x)=>n+x.meanGross,0),battleMinutes=known.reduce((n,x)=>n+x.meanMinutes,0),complete=ids.length>0&&known.length===ids.length;
 const elapsed=overhead===''||overhead==null?null:battleMinutes+minutes(overhead,'planned overhead'),net=cost===''||cost==null?null:gross-amount(cost,'planned cost');
 return {rows,known:known.length,total:ids.length,gross,battleMinutes,complete,elapsed:complete?elapsed:null,net:complete?net:null,perHour:complete&&elapsed>0&&net!==null?net*60/elapsed:null};
}


/* Bounded greedy planning: no assumed map reachability or payout. Costs and travel are player inputs. */
function areaTravelPlanner(routes,tools,region,startLocation,available){
 if(!region||!Array.isArray(routes)||!Array.isArray(available)||!tools?.referencePath)throw Error('Choose one region and enable reviewed field access');
 const norm=x=>String(x??'').trim().toLowerCase(),regional=routes.filter(r=>r.region===region);
 const starts=regional.filter(r=>r.id===startLocation||norm(r.name)===norm(startLocation));
 if(starts.length!==1)throw Error('Choose an exact sourced starting area');
 const start=starts[0],cache=new Map(),areas=new Map();
 // Build the regional graph once per recommendation; each distinct directed pair is still evaluated separately.
 const graph=typeof tools.connections==='function'&&typeof tools.referencePathFromConnections==='function'?tools.connections(regional):null;
 const options={available:available.slice(),avoidUnreviewedThrough:true};
 function area(a){
  if(!a)return start;
  if(a.region!==region)return null;
  if(!areas.has(a.id)){
   const r=opponentReference(a,regional,tools).area;
   areas.set(a.id,r||null);
  }
  return areas.get(a.id);
 }
 return (from,to)=>{
  const a=area(from),b=area(to);
  if(!a||!b)return {allowed:false,status:'Area identity unresolved',connections:null,steps:[],required:[]};
  const k=JSON.stringify([a.id,b.id]);if(cache.has(k))return cache.get(k);
  let z;
  if(a.id===b.id)z={allowed:true,status:'Same area; local path unverified',connections:0,steps:[],required:[]};
  else{
   const q=graph?tools.referencePathFromConnections(graph,a.id,b.id,options):tools.referencePath(regional,a.id,b.id,options);
   const ok=q.status==='Source-listed chain'&&!q.unknownRequirements&&q.steps.length>0;
   z={allowed:ok,status:ok?'Source chain; story and local access unverified':'No chain with confirmed listed field requirements',connections:ok?q.steps.length:null,steps:ok?q.steps:[],required:ok?q.required:[]};
  }
  cache.set(k,z);return z;
 };
}
function recommendRun(activities,records,completedRegions,runs,options={},now=Date.now()){
 const {region='',type='',bonus='none',budgetMinutes,changeMinutes,reserveMinutes,expenses,maxOpponents=30,startLocation='',context=null,perStopExpense=0,perAreaExpense=0,travelPlanner=null}=options;
 if(!['none','amulet','other','mixed'].includes(bonus)||!['','trainer','gym'].includes(type))throw Error('Choose a valid payout condition and opponent type');
 const budget=minutes(budgetMinutes,'available'),change=minutes(changeMinutes,'per-area-change'),reserve=minutes(reserveMinutes,'start/end and recovery'),cost=amount(expenses,'total planned expenses'),limit=Number(maxOpponents);
 if(budget<=0||reserve>=budget||!Number.isInteger(limit)||limit<1||limit>100)throw Error('Choose a positive time budget, reserve below budget, and 1–100 opponents');
 if(travelPlanner!==null&&(typeof travelPlanner!=='function'||!region))throw Error('Source-chain travel requires one region');
 if(context!==null&&!region)throw Error('Choose one region for progression-specific recommendations');
 const stopCost=amount(perStopExpense,'per-battle expense'),areaCost=amount(perAreaExpense,'per-area-change expense');
 const samples=runHistory(runs,bonus,context),eligible=eligibleOpponentIds(activities,completedRegions),unique=new Map();
 for(const a of activities){if(!eligible.includes(a.id)||region&&a.region!==region||type&&kind(a.id)!==type||unique.has(a.id))continue;unique.set(a.id,a)}
 const key=a=>a.location?JSON.stringify([a.region,String(a.location).trim().toLowerCase()]):JSON.stringify([a.region,'unknown',a.id]);
 const unobserved=[...unique.values()].filter(a=>!samples.has(a.id)).map(a=>a.id),remaining=[...unique.values()].filter(a=>samples.has(a.id)),hyp={...records},rows=[],travelExcluded=new Map();
 let previous=null,elapsed=0,gross=0,variableCost=0,current=startLocation&&region?JSON.stringify([region,startLocation.trim().toLowerCase()]):null;
 while(rows.length<limit){
  const candidates=[];
  for(const a of remaining){
   const z=samples.get(a.id),area=key(a),changed=current!==area,leg=travelPlanner?travelPlanner(previous,a):null;
   if(leg&&!leg.allowed){travelExcluded.set(a.id,leg.status);continue}travelExcluded.delete(a.id);
   const count=leg?leg.connections:changed?1:0;
   if(!Number.isInteger(count)||count<0)throw Error('Invalid travel connection count');
   const travel=count*change,expense=stopCost+count*areaCost,finish=elapsed+travel+z.meanMinutes;
   if(!(z.meanMinutes>0)||finish+reserve>budget||z.meanGross<=expense)continue;
   // Require readiness at the estimated start, not the finish; simulated wins only unlock subsequent battles.
   const state=evaluate(a,hyp,eligible,completedRegions,now+(elapsed+travel)*60000);
   if(!state.ready)continue;
   candidates.push({a,z,area,travel,expense,finish,leg,score:(z.meanGross-expense)/(z.meanMinutes+travel)});
  }
  candidates.sort((a,b)=>b.score-a.score||a.travel-b.travel||a.a.name.localeCompare(b.a.name)||a.a.id.localeCompare(b.a.id));
  const x=candidates[0];if(!x)break;
  elapsed=x.finish;gross+=x.z.meanGross;variableCost+=x.expense;current=x.area;previous=x.a;
  hyp[x.a.id]={last:now+elapsed*60000};
  rows.push({id:x.a.id,name:x.a.name,region:x.a.region,location:x.a.location||null,samples:x.z.samples,gross:x.z.meanGross,battleMinutes:x.z.meanMinutes,travelMinutes:x.travel,variableExpense:x.expense,finishMinutes:elapsed,...(x.leg?{travelReference:x.leg}:{})});
  remaining.splice(remaining.findIndex(a=>a.id===x.a.id),1);
 }
 return {rows,unobserved,travelExcluded:[...travelExcluded].map(([id,status])=>({id,status})),considered:unique.size,unselected:remaining.length,gross,elapsed:rows.length?elapsed+reserve:null,fixedCost:cost,variableCost,net:rows.length?gross-cost-variableCost:null,perHour:rows.length?(gross-cost-variableCost)*60/(elapsed+reserve):null,cycleSufficient:rows.length>=6,notice:'Greedy proposal using same-bonus observations, entered overhead/costs; actual access, travel and battle outcomes are not verified.'};
}
function compareRunBonuses(ids,runs,settings){
 const modes=['none','amulet','other','mixed'];
 return modes.map(bonus=>{const f=settings?.[bonus]||{};return {bonus,...runProjection(ids,runs,bonus,f.overhead??'',f.cost??'')}});
}


function playStart(ids,activities,at=Date.now()){
 const eligible=new Set(activities.filter(a=>kind(a.id)&&a.eligible!==false).map(a=>a.id));
 if(!Array.isArray(ids)||!ids.length||ids.length>100||new Set(ids).size!==ids.length||ids.some(id=>!eligible.has(id))||!Number.isFinite(at)||at<=0)throw Error('Choose a valid nonempty rematch loop');
 return {ids:ids.slice(),startedAt:at,skipped:[]};
}
function playReview(session,activities,records,completedRegions,now=Date.now()){
 const by=new Map(activities.filter(a=>kind(a.id)&&a.eligible!==false).map(a=>[a.id,a])),lookup=createReadinessReader(records,eligibleOpponentIds(activities,completedRegions),completedRegions,now);
 const rows=(session?.ids||[]).map(id=>{const a=by.get(id),last=Number(records[id]?.last)||0,won=!!a&&last>=session.startedAt&&last<=now,skipped=!won&&session.skipped.includes(id),eligibility=a?lookup(a):null;
 return {id,activity:a||null,won,skipped,status:!a?'Reference unavailable':won?'Victory logged during this session':skipped?'Skipped for this session':eligibility.label,eligibility}});
 return {rows,current:rows.find(x=>!x.won&&!x.skipped)||null,won:rows.filter(x=>x.won).length,skipped:rows.filter(x=>x.skipped).length};
}
function playSkip(session,id,restore=false){
 if(!session?.ids.includes(id))throw Error('Opponent is not in the active loop');
 return {...session,skipped:restore?session.skipped.filter(x=>x!==id):[...new Set([...session.skipped,id])]};
}
function travelReview(from,to,routes,tools,available=null){
 if(!from||!to)return {status:'Area identity unresolved',required:[],steps:[]};
 if(from.id===to.id)return {status:'Same area — local path still required',required:[],steps:[]};
 const q=tools.referencePath(routes,from.id,to.id,{available:null});
 if(q.status!=='Source-listed chain')return {status:'No sourced area chain',required:[],steps:[]};
 if(available===null)return {...q,status:'Source chain — field access not evaluated'};
 const checked=tools.referencePath(routes,from.id,to.id,{available,avoidUnreviewedThrough:true});
 return checked.status==='Source-listed chain'?{...checked,status:'Source chain with listed field access — verify story gates'}:{...q,status:'No chain with confirmed field access / reviewed transitions'};
}

const api={leagueOpponent,kind,evaluate,createReadinessReader,registration,rules,routeReview,recordWin,regionalUnlocks,unlockFlags,eligibleOpponentIds,opponentReference,readyOpponents,earningsContext,areaTravelPlanner,runStart,runBattle,runFinish,runMetrics,runHistory,runProjection,recommendRun,compareRunBonuses,playStart,playReview,playSkip,travelReview};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5Rematch=api;
})(globalThis);
