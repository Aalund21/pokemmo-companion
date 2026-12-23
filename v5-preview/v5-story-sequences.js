/* Reviewed story-chain constraints; source facts from the existing challenge reference pack. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5StorySequences=api})(globalThis,function(){
'use strict';
const key=(a,k,id)=>JSON.stringify([a,k,id]);
const anne='kanto:s-s-anne',rusturf='hoenn:rusturf-tunnel',yard='unova:dreamyard';
const chains=Object.freeze([
 {id:'ss-anne',areaId:anne,sourceIds:['playthrough'],stages:[[key(anne,'trainers','npc:kanto:s-s-anne:rival-gary-17')],[key(anne,'items','hm-cut-12')]],ordered:true},
 {id:'rusturf-rescue',areaId:rusturf,sourceIds:['playthrough'],stages:[[key(rusturf,'story','rusturf-aqua-grunt')],[key(rusturf,'items','goods')]],ordered:true},
 {id:'dreamyard-grunts',areaId:yard,sourceIds:['playthrough','unova-guide'],stages:[[key(yard,'trainers','npc:unova:dreamyard:grunt-1'),key(yard,'trainers','npc:unova:dreamyard:grunt-2')]],ordered:false}
].map(c=>Object.freeze({...c,sourceIds:Object.freeze(c.sourceIds),stages:Object.freeze(c.stages.map(Object.freeze))})));
// Preserve saved legacy rescue observations and recognize the exact reviewed
// Aqua Grunt victory now used by the Guide. No unrelated trainer can satisfy it.
function storySeen(history,run,areaId){
 const seen=new Map(history.filter(x=>x.runId===run.id&&x.areaId===areaId&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt).map(x=>[x.objective,x.at]));
 if(areaId===rusturf){
  const legacy=key(rusturf,'story','rusturf-aqua-grunt'),exact=key(rusturf,'trainers','npc:hoenn:rusturf-tunnel:team-aqua-grunt');
  if(!seen.has(legacy)&&history.some(x=>x.runId===run.id&&x.areaId===areaId&&x.objective===exact&&x.kind==='trainer-victory'&&x.source==='manual-reviewed-observation'&&seen.has(exact)))seen.set(legacy,seen.get(exact));
 }
 return seen;
}
function evaluate(chain,history,run){
 const seen=storySeen(history,run,chain.areaId);
 let previous=0,valid=true,done=0;
 const stages=chain.stages.map(group=>{
  const missing=group.filter(k=>!seen.has(k)),times=group.filter(k=>seen.has(k)).map(k=>seen.get(k));
  const orderConflict=chain.ordered&&times.some(t=>t<previous);
  if(missing.length||orderConflict)valid=false;
  if(!missing.length&&!orderConflict){done++;previous=Math.max(previous,...times)}
  return {missing,orderConflict};
 });
 return {id:chain.id,ready:valid,done,total:stages.length,stages};
}
// Do not prevent recording a legitimate late-reviewed earlier action; validate chronology of the final evidence.
function areaStatus(history,run,route){return chains.filter(c=>c.areaId===route.id).map(c=>evaluate(c,history,run))}
// Preserve incomplete downstream objectives, but do not send players to them yet.
function blockedObjectives(history,run,route){
 const out=[];
 for(const c of chains.filter(x=>x.areaId===route.id&&x.ordered)){
  const seen=storySeen(history,run,route.id);
  const pending=[];
  for(const stage of c.stages){
   for(const key of stage)if(!seen.has(key)&&pending.length)out.push({key,requires:[...pending],reason:'Earlier required story action not yet recorded',chainId:c.id});
   pending.push(...stage.filter(key=>!seen.has(key)));
  }
 }
 return out;
}
return {chains,evaluate,areaStatus,blockedObjectives};
});
