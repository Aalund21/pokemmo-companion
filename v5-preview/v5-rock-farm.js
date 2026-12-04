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
  const row={id:r.id,label,state:s,respawnAt:r.respawnAt,point:r.access};
  out.rows.push(row);
  if(!abilities.some(x=>String(x).toLowerCase()==='rock smash')){out.omitted.push({...row,reason:'Rock Smash field access missing'});continue}
  if(s!=='observed-present'&&!(includeExpected&&s==='expected')){out.omitted.push({...row,reason:s==='cooldown'?'Waiting for estimated respawn':s==='expected'?'Expected respawn needs confirmation':'Review rock presence and map'});continue}
  targets.push(row);
 }
 if(!targets.length)return {...out,status:'No eligible rocks; confirm availability or review cooldowns'};
 if(targets.length>10||safe.reduce((n,m)=>n+m.tileGrid.cells.length,0)*(targets.length+1)>500000)return {...out,status:'Select fewer zones (maximum 10 eligible rocks per optimized loop)'};
 const origin=start.point,finishId='__rock_start__';
 const batches=[...targets.map(t=>t.point),origin].map(from=>new Map(T.multiFindBatch(safe,edges,from,[...targets,{id:finishId,point:origin}],access,avoidTrainers,avoidEncounters,now).rows.map(x=>[x.id,x.steps])));
 const matrix=batches.map(b=>targets.map(x=>b.get(x.id)??null)),finish=batches.map(b=>b.get(finishId)??null),order=N.orderStops(targets,matrix,finish);
 if(!order||!order.order.length)return {...out,status:'No reviewed loop to eligible rocks and back to start'};
 let prev=targets.length;out.legs=order.order.map(i=>{const x={...targets[i],steps:matrix[prev][i]};prev=i;return x});
 out.omitted.push(...order.omitted.map(i=>({...targets[i],reason:'No compatible directed loop through this rock'})));
 return {...out,status:'Reviewed Rock Smash loop — check actual rock presence before interacting',steps:order.steps,returnSteps:order.exitSteps,reviewedAt:now};
}
return {register,current,observe,status,plan};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5RockFarm;
