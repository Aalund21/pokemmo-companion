/* Local self-reported story completion times; not ranked evidence or a gameplay lock. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5PlaythroughTiming=api})(globalThis,function(){
'use strict';
const REGIONS=Object.freeze(['Kanto','Johto','Hoenn','Sinnoh','Unova']);
const GOALS=Object.freeze(['regional-story','custom-challenge']);
function validLabel(v,max=240){return typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v)}
function stamp(v,now){const t=typeof v==='number'?v:typeof v==='string'&&v.trim()?Date.parse(v):NaN;if(!Number.isSafeInteger(t)||t<=0||t>now)throw Error('Enter a valid actual past or present timestamp');return t}
function rulesSnapshot(run){const r=run?.rules;if(!r||!validLabel(r.mode,30)||!['all','required'].includes(r.trainers)||!['all','required'].includes(r.items)||!['off','area','global-ot'].includes(r.catchMode)||!['off','area','team','both'].includes(r.shinyMode)||!['strict','return-later','flexible'].includes(r.progression??'flexible'))throw Error('Review the playthrough rules before recording');return {mode:r.mode,trainers:r.trainers,items:r.items,catchMode:r.catchMode,shinyMode:r.shinyMode,progression:r.progression??'flexible',avoid:r.avoid===true,starterException:r.starterException===true,allowTrade:r.allowTrade===true,allowEvolution:r.allowEvolution===true}}
function record(history,run,input,now=Date.now()){
 if(!Array.isArray(history)||!validLabel(run?.id)||!validLabel(run?.name)||input.confirmed!==true||!GOALS.includes(input.goal)||!REGIONS.includes(input.region)||!validLabel(input.evidence))throw Error('Confirm a specific regional completion or custom goal and describe the actual milestone');
 const runStarted=stamp(run.startedAt,now),startedAt=stamp(input.startedAt,now),finishedAt=stamp(input.finishedAt,now);
 if(startedAt<runStarted||finishedAt<=startedAt)throw Error('Completion must follow the actual regional start within this run');
 const rules=rulesSnapshot(run),key=JSON.stringify([run.id,input.region,input.goal]),row={key,runId:run.id,runName:run.name,region:input.region,goal:input.goal,runStarted,startedAt,finishedAt,elapsedMs:finishedAt-startedAt,rules,evidence:input.evidence.trim(),status:'self-reported',ranked:false};
 const prior=history.find(x=>x.key===key);
 if(prior){if(JSON.stringify(prior)===JSON.stringify(row))return history;throw Error('A completion already exists for this run, region and goal; retain the original record')}
 if(history.length>=500)throw Error('Completion history limit reached');
 return [...history,row];
}
function elapsed(ms){if(!Number.isSafeInteger(ms)||ms<0)return 'Unknown';let s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return h+'h '+String(m).padStart(2,'0')+'m '+String(s%60).padStart(2,'0')+'s'}
return {REGIONS,GOALS,record,elapsed};
});
