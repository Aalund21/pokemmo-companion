/* Repeatable Rock Smash farming, independent of one-time story checkpoints. */
const V5RockFarm=(function(){
'use strict';
const key=(map,p)=>JSON.stringify([map.id,map.tileGrid.revision,p.col,p.row]);
function validateRock(map,rock,access,T){
 const g=T.validate(map.tileGrid);if(typeof g.revision!=='string'||!g.revision)throw Error('Calibrate the grid first');
 const a=T.center(g,rock),b=T.center(g,access);if(!a||!b||g.cells[rock.row*g.cols+rock.col]!=='smash-rock'||Math.abs(rock.col-access.col)+Math.abs(rock.row-access.row)!==1||!['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water'].includes(g.cells[access.row*g.cols+access.col]))throw Error('Confirm a Rock Smash tile and adjacent reviewed interaction tile');
 return {id:key(map,rock),mapId:map.id,revision:g.revision,col:rock.col,row:rock.row,access:{mapId:map.id,col:access.col,row:access.row}};
}
function register(map,rock,access,confirmed,T){
 if(confirmed!==true)throw Error('Confirm actual rock and interaction position');
 return {...validateRock(map,rock,access,T),state:'unknown',at:null,respawnAt:null,cooldownMinutes:null};
}
function current(record,maps,T){
 const m=maps.find(x=>x.id===record.mapId);if(!m)return false;
 try{const z=validateRock(m,record,record.access,T);return z.id===record.id&&z.revision===record.revision&&record.access.mapId===m.id}catch{return false}
}
function observe(record,maps,input,T,now=Date.now()){
 if(!current(record,maps,T)||input.confirmed!==true||!['present','smashed'].includes(input.state)||!Number.isFinite(now)||now<=0||record.at>now)throw Error('Confirm actual rock observation on the current grid');
 const minutes=input.minutes==null||input.minutes===''?null:Number(input.minutes);
 if(minutes!==null&&(!Number.isFinite(minutes)||minutes<0.1||minutes>10080))throw Error('Use a measured respawn interval or leave blank');
 return {...record,state:input.state,at:now,cooldownMinutes:input.state==='smashed'?minutes:record.cooldownMinutes,respawnAt:input.state==='smashed'&&minutes!==null?now+minutes*60000:null};
}
function status(record,maps,T,now=Date.now()){
 if(!current(record,maps,T))return 'stale';
 if(!Number.isFinite(record.at)||record.at>now)return 'unknown';
 if(record.state==='present')return 'observed-present';
 if(record.state==='smashed')return !Number.isFinite(record.respawnAt)?'unknown':record.respawnAt>now?'cooldown':'expected';
 return 'unknown';
}
// For larger circuits, compare two deterministic greedy orders and directed insertion.
function largeOrder(targets,matrix,finish){
 const n=targets.length,origin=n;
 function score(order){let from=origin,cost=0;for(const i of order){const d=matrix[from][i];if(d===null)return null;cost+=d;from=i}return finish[from]===null?null:cost+finish[from]}
 function greedy(reverse){const order=[],left=new Set(targets.map((_,i)=>i));let from=origin;
 while(left.size){const options=[...left].filter(i=>matrix[from][i]!==null&&finish[i]!==null).sort((a,b)=>matrix[from][a]-matrix[from][b]||(reverse?b-a:a-b));if(!options.length)break;const i=options[0];order.push(i);left.delete(i);from=i}return order}
 function insert(seed){const order=seed.slice(),left=new Set(targets.map((_,i)=>i).filter(i=>!order.includes(i)));while(left.size){let best=null;for(const i of left)for(let j=0;j<=order.length;j++){const next=[...order.slice(0,j),i,...order.slice(j)],cost=score(next);if(cost!==null&&(!best||cost<best.cost))best={i,next,cost}}if(!best)break;order.splice(0,order.length,...best.next);left.delete(best.i)}return order}
 const orders=[insert(greedy(false)),insert(greedy(true)),insert([])].filter(x=>score(x)!==null).sort((a,b)=>b.length-a.length||score(a)-score(b));
 const order=orders[0]||[],last=order.at(-1)??origin;return {order,steps:score(order),exitSteps:finish[last],omitted:targets.map((_,i)=>i).filter(i=>!order.includes(i))};
}
function estimateCircuit(plan,{stepSeconds,actionSeconds,transitionSeconds=0}={}){
 if(!Number.isFinite(stepSeconds)||stepSeconds<=0||stepSeconds>600||!Number.isFinite(actionSeconds)||actionSeconds<0||actionSeconds>3600||!Number.isFinite(transitionSeconds)||transitionSeconds<0||transitionSeconds>3600)throw Error('Enter valid movement and interaction duration estimates');
 if(!Number.isFinite(plan.steps)||!plan.legs.length)return null;
 let elapsed=0;
 const rows=plan.legs.map(x=>{elapsed+=x.steps*stepSeconds+(x.transitions||0)*transitionSeconds;const arrivalSeconds=elapsed;elapsed+=actionSeconds;return {...x,arrivalSeconds,actionCompleteSeconds:elapsed}});
 elapsed+=plan.returnSteps*stepSeconds+(plan.returnTransitions||0)*transitionSeconds;
 const visits=rows.map(x=>{const cooldown=Number.isFinite(x.cooldownMinutes)?x.cooldownMinutes*60:null,revisitSeconds=elapsed-actionSeconds;return {...x,revisitSeconds,cooldownSeconds:cooldown,waitSeconds:cooldown===null?null:Math.max(0,cooldown-revisitSeconds),expectedReadyAtArrival:Number.isFinite(x.respawnAt)?plan.reviewedAt+x.arrivalSeconds*1000>=x.respawnAt:null}});
 const known=visits.filter(x=>x.waitSeconds!==null),wait=known.length?Math.max(...known.map(x=>x.waitSeconds)):null;
 return {seconds:elapsed,visits,unknownCooldowns:visits.length-known.length,additionalWaitSeconds:wait,minimumKnownCycleSeconds:wait===null?null:elapsed+wait,assumptions:{stepSeconds,actionSeconds,transitionSeconds}};
}
function plan({maps,connections=[],records,zoneIds,position,access,includeExpected=false,avoidTrainers=false,avoidEncounters=false,now=Date.now()},R,T,N){
 const out={status:'',rows:[],omitted:[],legs:[],steps:null};
 if(!Array.isArray(zoneIds)||!zoneIds.length||new Set(zoneIds).size!==zoneIds.length)throw Error('Select one or more distinct zones');
 const chosen=maps.filter(m=>zoneIds.includes(m.id)&&m.tileGrid);
 if(chosen.length!==zoneIds.length||new Set(chosen.map(m=>m.region)).size!==1)throw Error('Select reviewed maps within one region');
 if(access==null)return {...out,status:'Confirm regional field access'};
 const start=R.manualNavigationStatus(position,chosen,T);if(!start.current)return {...out,status:'Record your actual starting position in a selected zone'};
 const ids=new Set(chosen.map(m=>m.id)),edges=connections.filter(x=>ids.has(x.from?.mapId)&&ids.has(x.to?.mapId));
 // Never route through rocks as a hidden, untracked farming action.
 const safe=chosen.map(m=>({...m,tileGrid:{...m.tileGrid,cells:m.tileGrid.cells.map(t=>t==='smash-rock'?'blocked':t),obstacles:(m.tileGrid.obstacles||[]).filter(x=>x.base!=='smash-rock')}}));
 const targets=[];
 for(const r of records.filter(r=>ids.has(r.mapId))){
  const s=status(r,chosen,T,now),m=chosen.find(x=>x.id===r.mapId),abilities=Array.isArray(access)?access:access.byRegion?.[m.region]||[],label=m.title+' · '+(m.floor||'Map')+' C'+(r.col+1)+' R'+(r.row+1);
  const row={id:r.id,label,state:s,respawnAt:r.respawnAt,cooldownMinutes:r.cooldownMinutes,point:r.access};
  out.rows.push(row);
  if(!abilities.some(x=>String(x).toLowerCase()==='rock smash')){out.omitted.push({...row,reason:'Rock Smash field access missing'});continue}
  if(s!=='observed-present'&&!(includeExpected&&s==='expected')){out.omitted.push({...row,reason:s==='cooldown'?'Waiting for estimated respawn':s==='expected'?'Expected respawn needs confirmation':'Review rock presence and map'});continue}
  targets.push(row);
 }
 if(!targets.length)return {...out,status:'No eligible rocks; confirm availability or review cooldowns'};
 if(targets.length>40||safe.reduce((n,m)=>n+m.tileGrid.cells.length,0)*(targets.length+1)>1000000)return {...out,status:'Select fewer zones (maximum 40 eligible rocks per loop; graph size limit also applies)'};
 const origin=start.point,finishId='__rock_start__';
 const batches=[...targets.map(t=>t.point),origin].map(from=>new Map(T.multiFindBatch(safe,edges,from,[...targets,{id:finishId,point:origin}],access,avoidTrainers,avoidEncounters,now).rows.map(x=>[x.id,x.steps])));
 const matrix=batches.map(b=>targets.map(x=>b.get(x.id)??null)),finish=batches.map(b=>b.get(finishId)??null),order=targets.length<=10?N.orderStops(targets,matrix,finish):largeOrder(targets,matrix,finish);
 if(!order||!order.order.length)return {...out,status:'No reviewed loop to eligible rocks and back to start'};
 let prev=targets.length;const routeBetween=(from,to)=>T.multiFind(safe,edges,from,to,access,avoidTrainers,avoidEncounters,now);const paths=[];out.legs=order.order.map(i=>{const path=routeBetween(prev===targets.length?origin:targets[prev].point,targets[i].point);paths.push(path);const x={...targets[i],steps:matrix[prev][i],transitions:path.crossings?.length||0};prev=i;return x});const back=routeBetween(targets[prev].point,origin);if(paths.some(p=>p.status!=='Connected')||back.status!=='Connected')return {...out,legs:[],status:'Route changed; review connections again'};
 out.omitted.push(...order.omitted.map(i=>({...targets[i],reason:'No compatible directed loop through this rock'})));
 return {...out,status:'Reviewed Rock Smash loop — check actual rock presence before interacting',steps:order.steps,returnSteps:order.exitSteps,returnTransitions:back.crossings?.length||0,strategy:targets.length<=10?'Exact bounded loop':'Heuristic comparison of directed loops',reviewedAt:now,origin};
}
/* Store route inputs, not stale paths or a claim that rocks have respawned. */
function saveCircuit(maps,input,now=Date.now()){
 const name=String(input.name||'').trim(),id=String(input.id||'').trim(),zoneIds=input.zoneIds,timing=input.timing;
 if(!name||name.length>80||!id||id.length>120||/[\x00-\x1f\x7f]/.test(name+id)||!Number.isFinite(now)||!Array.isArray(zoneIds)||!zoneIds.length||zoneIds.length>100||new Set(zoneIds).size!==zoneIds.length)throw Error('Name a circuit and select distinct zones');
 const chosen=maps.filter(m=>zoneIds.includes(m.id)&&m.tileGrid&&typeof m.tileGrid.revision==='string'&&m.tileGrid.revision);
 if(chosen.length!==zoneIds.length||new Set(chosen.map(m=>m.region)).size!==1)throw Error('Select reviewed maps in one region');
 estimateCircuit({steps:null,legs:[]},timing);
 return {id,name,zoneIds:zoneIds.slice(),region:chosen[0].region,revisions:chosen.map(m=>({mapId:m.id,revision:m.tileGrid.revision})),timing:{stepSeconds:timing.stepSeconds,actionSeconds:timing.actionSeconds,transitionSeconds:timing.transitionSeconds??0},includeExpected:input.includeExpected===true,savedAt:now};
}
function circuitStatus(c,maps){
 return c.zoneIds.every(id=>{const m=maps.find(x=>x.id===id),r=c.revisions.find(x=>x.mapId===id);return m?.region===c.region&&!!m.tileGrid&&r?.revision===m.tileGrid.revision})?'current':'review';
}
return {register,current,observe,status,plan,largeOrder,estimateCircuit,saveCircuit,circuitStatus};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5RockFarm;
