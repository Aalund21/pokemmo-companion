/* Individual private rock revisit observations. No default respawn interval or guarantee. */
(function(root){
'use strict';
function rockRecord(raw,index,now=Date.now()){
 const num=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
 const text=(x,max)=>typeof x==='string'&&x.trim()&&x.trim().length<=max;
 const node=index.nodes.find(n=>n.id===raw?.areaId);
 if(!node||!text(raw.rockId,100)||!text(raw.conditions,160)||!text(raw.patch,80)||!text(raw.id,240))throw Error('Choose exact area, individual rock/floor, patch and conditions');
 if(!num(raw.brokenAt,1,now)||!num(raw.absentAt,raw.brokenAt,now)||!num(raw.readyAt,raw.absentAt+1,now)||!num(raw.latestBreakAt,raw.readyAt,now))throw Error('Record chronological actual break, absent, restored, and latest break times');
 const lower=raw.absentAt-raw.brokenAt,upper=raw.readyAt-raw.brokenAt;
 if(upper>7*86400000||raw.sameConditions!==true)throw Error('Confirm matching conditions and a bounded observed revisit interval');
 return {id:raw.id,areaId:node.id,rockId:raw.rockId.trim(),conditions:raw.conditions.trim(),patch:raw.patch.trim(),brokenAt:raw.brokenAt,absentAt:raw.absentAt,readyAt:raw.readyAt,latestBreakAt:raw.latestBreakAt,sameConditions:true,lowerExclusive:lower,upperInclusive:upper};
}
function rockTimerRows({records=[],targetIndex,access=[],now=Date.now()}){
 if(!Array.isArray(records)||records.length>200||!Array.isArray(access))throw Error('Invalid rock timer records');
 const rows=[],physical=new Map(),ids=new Map();
 const key=raw=>JSON.stringify([raw.areaId,String(raw.rockId).trim().toLowerCase()]);
 for(const raw of records){if(!raw||typeof raw!=='object')continue;const k=key(raw);physical.set(k,(physical.get(k)||0)+1);ids.set(raw.id,(ids.get(raw.id)||0)+1);}
 for(const raw of records){
  if(!raw||typeof raw!=='object')continue;
  const n=targetIndex.nodes.find(n=>n.id===raw.areaId);
  let r=null,reason=null;
  try{r=rockRecord(raw,targetIndex,now)}catch(e){reason=e.message}
  if((physical.get(key(raw))||0)>1)reason='Duplicate physical rock; retain one current observation context';
  if((ids.get(raw.id)||0)>1)reason='Duplicate record ID; review conflicting observations';
  if(!reason&&!access.some(a=>a.region===n.region&&String(a.ability).toLowerCase()==='rock smash'&&a.available===true))reason='Regional Rock Smash field use not confirmed';
  rows.push({sourceId:JSON.stringify(['rock-revisit',raw.id]),kind:'rock-revisit',label:('Rock revisit · '+String(raw.rockId)).slice(0,120),node:n||null,readyAt:r?Math.max(now,r.latestBreakAt+r.upperInclusive):null,deadlineAt:null,reason,notice:'Conditional revisit estimate using the observed upper interval under matching conditions; inspect the exact rock in game. No guaranteed respawn, battle or reward.'});
 }
 return rows;
}
const api={rockRecord,rockTimerRows};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5RockRevisit=api;
})(globalThis);
