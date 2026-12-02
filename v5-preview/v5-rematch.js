/* PokeMMO rematches — manual logs only, no game access. */
(function(root){
'use strict';
const HOUR=3600000;
const kind=id=>typeof id==='string'&&id.startsWith('gym:')&&!['gym:Unova:0','gym:Kanto:7'].includes(id)?'gym':typeof id==='string'&&id.startsWith('npc:')?'trainer':null;
function evaluate(activity, records, eligibleIds, completedRegions, now=Date.now()){
  const type=kind(activity.id);if(!type)throw Error('Not an individual rematch opponent');
  const s=Object.hasOwn(records,activity.id)?records[activity.id]:{},last=Number(s.last)||0;
  const wins=last>0&&last<=now?[...new Set(eligibleIds)].filter(id=>id!==activity.id&&kind(id)&&Object.hasOwn(records,id)&&Number(records[id].last)>last&&Number(records[id].last)<=now).length:0;
  const gate=last>0?Math.max(0,5-wins):null;
  const next=last>0&&last<=now?Math.max(last+(type==='gym'?18:6)*HOUR,Number(s.override)||0):0;
  const locked=type==='gym'&&completedRegions[activity.region]!==true;
  if(locked)return {label:'Elite Four not confirmed',cl:'neutral',next:0,gate,ready:false,locked:true};
  if(!last||last>now)return {label:'Not logged — check in game',cl:'neutral',next:0,gate:null,ready:false,locked:false};
  if(next>now)return {label:'Cooling down',cl:'waiting',next,gate,ready:false,locked:false};
  if(gate)return {label:'Other wins required',cl:'waiting',next:0,gate,ready:false,locked:false};
  return {label:'Eligible by recorded rules',cl:'ready',next:0,gate:0,ready:true,locked:false};
}
function registration(route,trainer,activities){
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 if(!route?.region||!route.name||!trainer?.name||kind(trainer.id)!=='trainer'||(trainer.rematchListed!==true||trainer.stageUnresolved===true))throw Error('Choose a source-listed rematchable trainer');
 const sameId=activities.filter(a=>a.id===trainer.id);
 if(sameId.length)return {status:sameId.length===1?'Registered':'Conflicting identity',matches:sameId.map(a=>a.id),activity:null};
 const sameName=activities.filter(a=>kind(a.id)==='trainer'&&a.region===route.region&&norm(a.name)===norm(trainer.name));
 const locationMatch=sameName.filter(a=>norm(a.location)===norm(route.name)||norm(a.location)===norm(route.name+' '+(trainer.location||trainer.floor||'')));
 if(sameName.length)return {status:locationMatch.length===1?'Possible existing record':'Review same-name records',matches:sameName.map(a=>a.id),activity:null};
 return {status:'Not registered',matches:[],activity:{id:trainer.id,name:trainer.name,location:route.name,region:route.region,frequency:'6h',mode:'rolling',hours:6,eligible:true,note:route.region+' · '+route.name+' · Player-confirmed rematchable trainer',url:route.source?.url||'',routeCheckpoint:JSON.stringify([route.id,'trainers',trainer.id])}};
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
function recordWin(activity,records,at,now=Date.now()){
 if(!kind(activity?.id)||activity.eligible===false)throw Error('Choose an eligible individual opponent');
 if(!Number.isFinite(at)||at<=0||at>now)throw Error('Use a confirmed victory time in the past');
 const old=records[activity.id]||{};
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

const api={kind,evaluate,registration,rules,routeReview,recordWin,regionalUnlocks,unlockFlags,eligibleOpponentIds};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5Rematch=api;
})(globalThis);
