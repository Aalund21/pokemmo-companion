/* Regional finale readiness from reviewed story evidence, not general map completion. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5RegionalFinale=api})(globalThis,function(){
'use strict';
const leagueAreas=Object.freeze({Kanto:'kanto:indigo-plateau',Johto:'johto:indigo-plateau',Hoenn:'hoenn:ever-grande-city',Sinnoh:'sinnoh:pokemon-league',Unova:'unova:pokemon-league'});
const castle='unova:n-s-castle',home='unova:nuvema-town',key=(area,kind,id)=>JSON.stringify([area,kind,id]);
const castleObjectives=Object.freeze([key(castle,'story','n-castle-story-zekrom'),key(castle,'trainers','npc:unova:n-s-castle:n'),key(castle,'trainers','npc:unova:n-s-castle:team-plasma-leader-ghetsis')]);
const lookerObjective=key(home,'items','super-rod');
function status(history,attempts,run,routes,region,L,now=Date.now()){
 if(!Array.isArray(history)||!Array.isArray(attempts)||!Array.isArray(routes)||!run?.id||!Number.isSafeInteger(run.startedAt)||!Object.prototype.hasOwnProperty.call(leagueAreas,region))throw Error('Select valid regional run');
 const area=routes.find(r=>r.id===leagueAreas[region]&&r.region===region),d=area&&L.definition(area);
 const rows=[];
 const a=d?.status==='reviewed-roster'?L.completed(attempts,run,area,now):null;
 const leagueDone=!!a&&a.endedAt>=run.startedAt&&a.endedAt<=now;
 rows.push({name:region==='Unova'?'Consecutive Elite Four segment':'Consecutive League finale',state:leagueDone?'done':d?.status==='reviewed-roster'?'pending':'reference-review',at:leagueDone?a.endedAt:null});
 if(region==='Unova'){
  const r=routes.find(x=>x.id===castle&&x.region===region);
  for(const [i,k] of castleObjectives.entries()){
   const id=JSON.parse(k)[2],ref=i===0?!!r:r?.trainers?.some(t=>t.id===id&&!t.stageUnresolved&&!t.identityUnknown);
   const matches=history.filter(x=>x.runId===run.id&&x.areaId===castle&&x.objective===k&&x.kind===(i===0?'story-action':'trainer-victory')&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now);
   const prior=rows.slice(1);
   const done=leagueDone&&ref&&matches.length===1&&matches[0].at>=a.endedAt&&prior.every(x=>x.state==='done'&&x.at<matches[0].at);
   rows.push({name:['Temporary story capture','Defeat N','Defeat Ghetsis'][i],state:!ref?'reference-review':done?'done':matches.length?'order-review':'pending',at:done?matches[0].at:null});
  }
  const house=routes.find(x=>x.id===home&&x.region===region),gift=house?.items?.filter(x=>x.id==='super-rod'&&!x.identityUnknown&&!x.stageUnresolved&&!x.repeat).length===1;
  const marks=history.filter(x=>x.runId===run.id&&x.areaId===home&&x.objective===lookerObjective&&x.kind==='item-collected'&&x.source==='manual-reviewed-observation'&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now);
  const done=gift&&rows.every(x=>x.state==='done')&&marks.length===1&&marks[0].at>rows.at(-1).at;
  rows.push({name:'Looker’s automatic dialogue and Super Rod',state:!gift?'reference-review':done?'done':marks.length?'order-review':'pending',at:done?marks[0].at:null});
 }
 const ready=rows.every(x=>x.state==='done');
 return {region,ready,rows,latestAt:ready?Math.max(...rows.map(x=>x.at)):null};
}
// The ending is a scripted return, not a walk from N's Castle. A
// bedroom start is relevant only to the actual latest reviewed Ghetsis mark;
// later observations, revisits, imports or an already collected Rod suppress it.
function homeReturnPending(history,attempts,run,routes,L,now=Date.now()){
 const q=status(history,attempts,run,routes,'Unova',L,now);
 if(q.rows[3]?.state!=='done'||q.rows[4]?.state!=='pending')return false;
 const valid=x=>x?.runId===run.id&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now;
 const events=history.filter(valid),latest=events.reduce((t,x)=>Math.max(t,x.at),-1),marks=events.filter(x=>x.at===latest),m=marks[0];
 const visits=Array.isArray(run.storyGuideVisits)?run.storyGuideVisits.filter(x=>valid(x)&&x.confirmed===true):[];
 return marks.length===1&&latest===q.rows[3].at&&m.areaId===castle&&m.objective===castleObjectives[2]&&m.kind==='trainer-victory'&&m.source==='manual-reviewed-observation'&&typeof m.evidence==='string'&&m.evidence.trim().length>0&&!visits.some(x=>x.at>=latest);
}
function candidate(history,attempts,run,routes,region,L,input,now=Date.now()){
 const q=status(history,attempts,run,routes,region,L,now),at=typeof input.at==='number'?input.at:Date.parse(input.at);
 if(!q.ready)throw Error('Regional finale evidence remains pending');
 if(input.confirmed!==true||input.storyComplete!==true||!Number.isSafeInteger(at)||at<q.latestAt||at>now||typeof input.evidence!=='string'||!input.evidence.trim()||input.evidence.length>240)throw Error('Confirm actual regional story completion after the finale');
 return {kind:'region',targetId:region,at,confirmed:true,confirmOpen:input.confirmOpen===true,evidence:input.evidence.trim()};
}
return {leagueAreas,castleObjectives,lookerObjective,status,homeReturnPending,candidate};
});
