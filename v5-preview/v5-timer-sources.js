/* Resolve private recorded activity timers into conservative absolute windows. */
(function(root){
'use strict';
function collectTimerSources({targetIndex,reports=[],crops=[],cropLinks={},rematches=[],now=Date.now()}){
 if(!targetIndex?.resolve||!Array.isArray(targetIndex.nodes)||!Number.isFinite(now))throw Error('Invalid timer source inputs');
 const nodes=new Map(targetIndex.nodes.map(n=>[n.id,n])),rows=[],seen=new Set();
 function add(row){if(!seen.has(row.sourceId)){seen.add(row.sourceId);rows.push(row)}}
 const base=(kind,id,label,node,readyAt,deadlineAt,reason,notice)=>({sourceId:JSON.stringify([kind,id]),kind,label:String(label).slice(0,120),node:node||null,readyAt,deadlineAt,reason:reason||null,notice});
 for(const r of reports){
  if(!r||typeof r.id!=='string'||!['Alpha','Swarm','Phenomenon','Legendary'].includes(r.kind))continue;
  const n=targetIndex.resolve(r.region,r.area),observed=r.observedAt,expiry=r.expiresAt;
  let reason=!n?'Exact regional area not linked':!Number.isFinite(observed)||observed>now?'Observation time invalid':r.endedAt||r.caught===true?'Report ended or caught':!Number.isFinite(expiry)?'Expiry unknown; enter a manual activity if appropriate':expiry<=now?'Past estimated expiry':null;
  add(base('event',r.id,r.kind+' · '+r.label,n,now,Number.isFinite(expiry)?expiry:null,reason,'Local report expiry is an estimate; verify current spawn and channel.'));
 }
 for(const {batch:b,inspection:i} of crops){
  if(!b||typeof b.id!=='string'||b.done)continue;
  const link=Object.hasOwn(cropLinks,b.id)?cropLinks[b.id]:null,n=link&&link.location===b.location?nodes.get(link.areaId):null;
  const harvest=i&&i.deadline===i.limit&&Number.isFinite(i.mature)&&Number.isFinite(i.limit);
  const kind=harvest?'harvest':'crop-check',ready=harvest?Math.max(now,i.mature):now,deadline=i?.deadline??null;
  const reason=!n?'Confirm exact crop area in Farming':!i||!Number.isFinite(deadline)?'No modeled care deadline; inspect in game':deadline<=now?'Care deadline passed; inspect in game':ready>deadline?'Invalid care window':null;
  add(base(kind,b.id,(harvest?'Harvest ':'Inspect / water ')+b.name,n,ready,deadline,reason,'Estimated crop-care window from recorded planting and inspection; actual moisture and yield require in-game confirmation.'));
 }
 for(const row of rematches){
  const a=row?.activity;if(!a||typeof a.id!=='string')continue;
  const n=row.areaId?nodes.get(row.areaId):null,ready=row.ready===true?now:row.gate===0&&Number.isFinite(row.next)&&row.next>now?row.next:null;
  const reason=!n?'Exact opponent area not linked':row.locked?'Regional league unlock missing':row.gate===null?'No logged eligibility; check in game':row.gate!==0?'Other eligible wins still required':ready===null?'Readiness not confirmed':null;
  add(base('rematch',a.id,'Rematch · '+a.name,n,ready,null,reason,'Local eligibility only; no hypothetical wins are credited.'));
 }
 return rows;
}
function resolveTimerActivities(activities,sources,departure){
 if(!Array.isArray(activities)||!Array.isArray(sources)||!Number.isFinite(departure))throw Error('Invalid timed activity inputs');
 const by=new Map(sources.map(s=>[s.sourceId,s])),available=[],excluded=[];
 for(const a of activities){
  if(!a.sourceId){available.push(a);continue}
  const s=by.get(a.sourceId);
  let reason=!s?'Source no longer exists or activity type changed':s.reason||(!s.node||s.node.id!==a.areaId?'Source area changed; review and re-add activity':null);
  if(!reason&&(!Number.isFinite(s.readyAt)||s.deadlineAt!==null&&!Number.isFinite(s.deadlineAt)))reason='Source window unavailable';
  const ready=s?Math.max(0,(s.readyAt-departure)/60000):0,deadline=s?.deadlineAt==null?null:(s.deadlineAt-departure)/60000;
  if(!reason&&(ready>10080||deadline!==null&&(deadline<ready||deadline>10080)))reason='Source window is outside the seven-day planning horizon';
  if(reason){excluded.push({...a,reason});continue}
  available.push({...a,ready,deadline,sourceNotice:s.notice});
 }
 return {available,excluded};
}
const api={collectTimerSources,resolveTimerActivities};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5TimerSources=api;
})(globalThis);
