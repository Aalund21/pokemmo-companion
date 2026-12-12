/* Area sweep checklist. Reference order is not a verified walking route. */
const V5AreaSweep=(function(){
'use strict';
const key=(kind,id)=>JSON.stringify([kind,id]);
function build(route,readiness,collection,checks,deferred={}){
 if(!route||!readiness||!collection||!Array.isArray(readiness.objectives)||!Array.isArray(collection.pokemon))throw Error('Missing area checklist');
 const rows=[];
 for(const objective of readiness.objectives){
  const entries=objective.rows;if(!entries.length)continue;
  const first=entries[0].item,choice=first.choiceGroup||null,id=key(choice?'choice':'item',choice||first.id);
  const status=objective.status==='done'?'done':objective.status==='conflict'?'review':objective.status==='met'?'ready':objective.status==='missing'?'blocked':'review';
  const pending=entries.filter(x=>!x.excluded&&!x.done),options=pending.length?pending:entries;
  rows.push({id,kind:'item',name:entries.map(x=>x.item.name).join(' OR '),status,reason:objective.status,targets:options.map(x=>({id:x.item.id,name:x.item.name,location:x.item.location||'',floor:x.item.floor||null,access:x.status})),hidden:entries.some(x=>x.item.kind==='hidden')});
 }
 for(const t of route.trainers||[]){
  const done=checks[JSON.stringify([route.id,'trainers',t.id])]===true;
  rows.push({id:key('trainer',t.id),kind:'trainer',name:t.name,status:done?'done':t.stageUnresolved?'review':'ready',reason:t.stageUnresolved?'Battle stage unresolved':'Listed battle; actual access not established',targets:[{id:t.id,name:t.name,location:t.location||'',floor:t.floor||null}]});
 }
 for(const p of collection.pokemon){
  const id=key('pokemon',p.id??p.name),status=p.ot?'done':p.id===null||p.obtainable!==true?'review':'ready';
  rows.push({id,kind:'pokemon',name:p.name,status,reason:p.ot?'OT caught':p.id===null?'Species not linked':p.obtainable!==true?'Obtainability unconfirmed':'Listed encounter; check time, season and method',targets:[{id:p.id,name:p.name}],conditions:(p.rows||[]).map(r=>[r.location,r.method,r.season,...(r.conditions||[]).map(c=>c.key+': '+String(c.value))].filter(Boolean).join(' · '))});
 }
 for(const r of rows){const d=Object.hasOwn(deferred,r.id)?deferred[r.id]:null;r.deferred=r.status!=='done'&&typeof d==='string'&&d.trim()?d:null}
 const remaining=rows.filter(x=>x.status!=='done'),active=remaining.filter(x=>!x.deferred);
 const next=active.find(x=>x.status==='ready')||active.find(x=>x.status==='review')||active[0]||null;
 return {rows,remaining,active,next,counts:{total:rows.length,done:rows.length-remaining.length,remaining:remaining.length,ready:active.filter(x=>x.status==='ready').length,review:active.filter(x=>x.status==='review').length,blocked:active.filter(x=>x.status==='blocked').length,deferred:remaining.filter(x=>x.deferred).length},imported:collection.imported===true,complete:remaining.length===0&&collection.imported===true,notice:'Listed objectives only; source coverage, access, and exact walking order may be incomplete.'};
}
function defer(queue,prior,id,reason){
 const row=queue.remaining.find(x=>x.id===id);if(!row)throw Error('Choose an unfinished listed objective');
 const next={...prior};if(reason===null){delete next[id];return next}
 const text=String(reason??'').trim();if(!text||text.length>200)throw Error('Enter a revisit reason (1–200 characters)');
 next[id]=text;return next;
}
/* Advisory exit review uses the same challenge classifications and catch gates.
   Opening a reference is not an in-game departure. */
function exitReview(queue,objectives=null,gate=null){
 const result={required:[],selected:[],review:[],deferred:[],skipped:[],exceptions:[],encounters:[],future:[],coverageUnknown:!queue.imported,activeRun:!!objectives};
 if(!objectives){
  for(const x of queue.remaining)(x.deferred?result.deferred:x.status==='review'||x.status==='blocked'?result.review:result.selected).push({name:x.name,detail:x.deferred||x.reason,kind:x.kind});
 }else{
  const groups=new Map(),single=[];
  for(const x of objectives.rows){
   if(x.choiceGroup){const a=groups.get(x.choiceGroup)||[];a.push(x);groups.set(x.choiceGroup,a)}else single.push(x);
  }
  for(const a of groups.values()){
   const conflict=a.some(x=>x.state==='choice-conflict');
   if(!conflict&&a.some(x=>x.state==='done'))continue;
   const wanted=a.filter(x=>x.wanted),eligible=a.filter(x=>!['alternative-excluded','choice-pending'].includes(x.state));
   const list=wanted.length?wanted:eligible,selected=list.find(x=>x.state==='selected');
   single.push({...selected||list[0]||a[0],name:eligible.map(x=>x.name).join(' OR ')||a.map(x=>x.name).join(' OR '),required:a.some(x=>x.required),wanted:wanted.length>0,state:conflict?'choice-conflict':selected?'selected':list.length&&list.every(x=>x.state==='deferred')?'deferred':list.length&&list.every(x=>x.state==='skipped-optional')?'skipped-optional':'choice-review'});
  }
  for(const x of single){
   if(['done','repeatable','alternative-excluded','choice-pending'].includes(x.state))continue;
   if(x.state==='future-stage'){result.future.push({name:x.name,kind:x.kind,detail:x.state,required:x.required===true});continue;}
   const row={name:x.name,kind:x.kind,detail:x.state,required:x.required===true};
   if(['skipped-optional','deferred'].includes(x.state)&&x.required===true)result.review.push({...row,detail:'Mandatory objective cannot be waived'});
   else if(x.state==='skipped-optional')result.skipped.push(row);
   else if(x.state==='deferred')result.deferred.push(row);
   else if(x.state!=='selected')result.review.push(row);
   else if(x.required)result.required.push(row);
   else result.selected.push(row);
  }
  for(const x of gate?.rows||[]){
   if(x.state==='done')continue;
   const row={name:x.name,kind:'encounter',detail:x.detail||x.state};
   if(x.state==='deferred')result.deferred.push(row);
   else if(x.state==='exception')result.exceptions.push(row);
   else if(x.key==='coverage')result.review.push(row);
   else result.encounters.push(row);
  }
  result.coverageUnknown=!Array.isArray(gate?.rows)||gate.rows.some(x=>x.key==='coverage'&&x.state!=='done');
  if(gate?.allowed===false&&!result.review.length&&!result.encounters.length)result.review.push({name:'Encounter gate',kind:'encounter',detail:'Gate not cleared'});
 }
 result.pending=result.required.length+result.selected.length+result.review.length+result.encounters.length;
 result.clear=result.pending===0&&!result.coverageUnknown;
 return result;
}
return {build,defer,exitReview};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5AreaSweep;
