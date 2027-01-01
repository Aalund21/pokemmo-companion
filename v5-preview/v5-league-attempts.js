/* Local reviewed consecutive league attempts; no game access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5LeagueAttempts=api})(globalThis,function(){
'use strict';
const config=Object.freeze({
 'kanto:indigo-plateau':{elite:['lorelei-area','bruno-area','agatha-area','lance-area'],champion:'champion-gary-area',ordered:true},
 'johto:indigo-plateau':{elite:['will-1','koga-2','bruno-3','karen-4'],champion:'champion-lance-5',ordered:true},
 'sinnoh:pokemon-league':{elite:['aaron','bertha','flint','lucian'],champion:'champion-cynthia',ordered:true},
 'unova:pokemon-league':{elite:['shauntal-1','marshal-2','grimsley-3','caitlin'],champion:null,ordered:false},
 'hoenn:ever-grande-city':{elite:['sidney','phoebe','glacia','drake'],champion:'champion-wallace',ordered:true,reviewNote:'Existing north-building trainer references; documented observed sequence, not proof of enforced room order. Confirm actual first-story roster, sequence and reset behavior before starting.'}
});
const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const safe=v=>typeof v==='string'&&v.trim()&&v.length<=120&&!/[\x00-\x1f\x7f]/.test(v);
function definition(route){
 if(!route||!owns(config,route.id))return null;
 const c=config[route.id];if(!c)return {areaId:route.id,status:'reference-review'};
 const prefix='npc:'+route.id+':',elite=c.elite.map(x=>prefix+'elite-four-'+x),champion=c.champion?prefix+c.champion:null,ids=[...elite,...(champion?[champion]:[])];
 if(ids.some(id=>route.trainers?.filter(t=>t.id===id&&!t.stageUnresolved&&!t.identityUnknown).length!==1))return {areaId:route.id,status:'reference-review'};
 return {areaId:route.id,status:'reviewed-roster',elite,champion,ordered:c.ordered,reviewNote:c.reviewNote||null};
}
function attempts(history,run,route){return history.filter(x=>x.runId===run.id&&x.areaId===route.id)}
function nextOpponents(d,a){
 if(!d||d.status!=='reviewed-roster'||a?.status!=='active')return [];
 const left=d.elite.filter(id=>!a.wins.some(x=>x.id===id));
 return left.length?(d.ordered?left.slice(0,1):left):d.champion&&!a.wins.some(x=>x.id===d.champion)?[d.champion]:[];
}
function apply(history,run,route,input,now=Date.now()){
 const d=definition(route);
 if(!Array.isArray(history)||!safe(run?.id)||!d||d.status!=='reviewed-roster'||input.confirmed!==true||!safe(input.eventId)||!safe(input.note)||!['start','victory','loss','abandon'].includes(input.kind))throw Error('Confirm actual league attempt and reviewed roster');
 const at=typeof input.at==='number'?input.at:Date.parse(input.at);
 if(!Number.isSafeInteger(at)||at<=0||at<run.startedAt||at>now)throw Error('Invalid actual attempt time');
 const old=attempts(history,run,route),event={id:input.eventId,kind:input.kind,at,opponent:input.opponent||null,note:input.note.trim()};
 for(const a of old){const prior=a.events.find(x=>x.id===event.id);if(prior){if(JSON.stringify(prior)===JSON.stringify(event))return history;throw Error('Conflicting event identifier')}}
 const last=old.at(-1);
 if(last?.events.at(-1).at>=at)throw Error('Attempt events must follow observed order');
 if(input.kind==='start'){
  if(input.rosterConfirmed!==true||last?.status==='active'||last?.status==='complete'||event.opponent!==null)throw Error('Confirm a new first-story attempt and roster/order');
  if(history.length>=1000)throw Error('Attempt history limit reached');
  return [...history,{id:event.id,runId:run.id,areaId:route.id,status:'active',startedAt:at,events:[event],wins:[],ranked:false}];
 }
 if(last?.status!=='active')throw Error('Start a new attempt first');
 const choices=nextOpponents(d,last);
 if(input.kind==='victory'||input.kind==='loss'){
  if(!choices.includes(event.opponent))throw Error('Choose an eligible next opponent');
 }else if(event.opponent!==null)throw Error('Abandonment has no opponent');
 const next={...last,events:[...last.events,event],wins:input.kind==='victory'?[...last.wins,{id:event.opponent,at}]:last.wins};
 if(input.kind==='loss'||input.kind==='abandon'){next.status='failed';next.endedAt=at}
 else if(!nextOpponents(d,next).length){next.status='complete';next.endedAt=at}
 return history.map(x=>x===last?next:x);
}
function reviewedAttempts(history,run,route,now=Date.now()){
 const d=definition(route);
 if(d?.status!=='reviewed-roster'||!Array.isArray(history)||!safe(run?.id)||!Number.isSafeInteger(run.startedAt))return null;
 const stored=attempts(history,run,route);let replay=[];
 try{
 for(const a of stored){
 if(!Array.isArray(a.events)||!a.events.length||!Array.isArray(a.wins)||a.events.length>d.elite.length+Number(!!d.champion)+2)return null;
 for(const e of a.events){
 const before=replay;
 replay=apply(replay,run,route,{kind:e.kind,at:e.at,opponent:e.opponent,eventId:e.id,note:e.note,confirmed:true,rosterConfirmed:true},now);
 if(replay===before)return null;
 }
 const last=replay.at(-1);
 if(replay.length!==stored.indexOf(a)+1||last.id!==a.id||last.status!==a.status||last.startedAt!==a.startedAt||last.endedAt!==a.endedAt||JSON.stringify(last.wins)!==JSON.stringify(a.wins))return null;
 }
 }catch{return null}
 return replay;
}
function completed(history,run,route,now=Date.now()){
 const a=reviewedAttempts(history,run,route,now);
 return a?.find(x=>x.status==='complete')||null;
}
function overview(history,run,route,now=Date.now()){
 const d=definition(route);if(!d)return null;
 if(d.status!=='reviewed-roster')return {state:'reference-review',rows:[],failed:0,attempts:0};
 const a=reviewedAttempts(history,run,route,now);
 if(!a)return {state:'history-review',rows:[],failed:0,attempts:0};
 const last=a.at(-1),next=nextOpponents(d,last),wins=last?.status==='failed'?[]:last?.wins||[],name=id=>route.trainers.find(x=>x.id===id)?.name||id;
 const ids=[...d.elite,...(d.champion?[d.champion]:[])];
 return {state:last?.status==='failed'?'restart-required':last?.status||'not-started',attempts:a.length,failed:a.filter(x=>x.status==='failed').length,total:ids.length,done:wins.length,rows:ids.map(id=>({id,name:name(id),state:wins.some(w=>w.id===id)?'won':next.includes(id)?'next':'pending'})),recent:a.slice(-5).reverse().map(x=>({status:x.status,wins:x.wins.length,startedAt:x.startedAt,endedAt:x.endedAt??null}))};
}
function guideUnovaCastleDeparture(history,run,route,target,now=Date.now()){
 const dest=target?.handoff;
 if(route?.id!=='unova:pokemon-league'||route.region!=='Unova'||route.name!=='Pokémon League'||dest?.id!=='unova:n-s-castle'||dest.region!=='Unova'||dest.name!=="N's Castle"||target.done||target.travelHandoff||target.advisoryHandoff!==true)return null;
 const edge=(route.connections||[]).filter(x=>x.name===dest.name&&(x.region||route.region)===route.region);if(edge.length!==1||edge[0].direction!=='story access'||edge[0].requires!==null||edge[0].referenceOnly||edge[0].oneWay)return null;
 const attempt=completed(history,run,route,now),last=attempt?.wins.at(-1);return last&&attempt.wins.length===4?JSON.stringify([route.id,'trainers',last.id]):null;
}
function guideUnovaCastleArrivalHint(history,run,route,dest,key,now=Date.now()){
 if(!guideUnovaCastleDeparture(history,run,route,{handoff:dest,advisoryHandoff:true},now)||key!==JSON.stringify([route.id,'exits','handoff:'+dest.id]))return null;
 return {runId:run.id,source:route.id,area:dest.id,key,at:now,navigationOnly:true,unovaCastleArrival:true};
}
function guideUnovaSelectedOpponent(history,run,route,opponent,now=Date.now()){
 if(route?.id!=='unova:pokemon-league'||typeof opponent!=='string')return false;
 const d=definition(route),attempt=reviewedAttempts(history,run,route,now)?.at(-1);
 return d?.status==='reviewed-roster'&&!d.ordered&&attempt?.status==='active'&&nextOpponents(d,attempt).includes(opponent);
}
function guideReferencePrior(history,run,route,opponent,now=Date.now()){
 if(route?.id==='unova:pokemon-league'){if(!guideUnovaSelectedOpponent(history,run,route,opponent,now))return null;const prior=reviewedAttempts(history,run,route,now)?.at(-1)?.wins.at(-1);return prior?JSON.stringify([route.id,'trainers',prior.id]):null;}
 if(!['hoenn:ever-grande-city','kanto:indigo-plateau','sinnoh:pokemon-league'].includes(route?.id)||typeof opponent!=='string')return null;
 const d=definition(route),attempt=reviewedAttempts(history,run,route,now)?.at(-1);
 if(d?.status!=='reviewed-roster'||attempt?.status!=='active'||!d.ordered||nextOpponents(d,attempt).length!==1||nextOpponents(d,attempt)[0]!==opponent)return null;
 const ordered=[...d.elite,d.champion],index=ordered.indexOf(opponent);
 const prior=attempt.wins.at(-1);if(index<1||attempt.wins.length!==index||prior?.id!==ordered[index-1])return null;
 return JSON.stringify([route.id,'trainers',prior.id]);
}
// Starting/restarting a validated active Sinnoh attempt permits the original
// entrance reference for Aaron, even if earlier League story marks exist.
function guideReferenceEntry(history,run,route,opponent,now=Date.now()){
 if(route?.id==='unova:pokemon-league')return guideUnovaSelectedOpponent(history,run,route,opponent,now)&&reviewedAttempts(history,run,route,now)?.at(-1)?.wins.length===0;
 if(!(route?.id==='sinnoh:pokemon-league'&&opponent==='npc:sinnoh:pokemon-league:elite-four-aaron'||route?.id==='hoenn:ever-grande-city'&&opponent==='npc:hoenn:ever-grande-city:elite-four-sidney'))return false;
 const d=definition(route),attempt=reviewedAttempts(history,run,route,now)?.at(-1);
 return d?.status==='reviewed-roster'&&d.ordered&&attempt?.status==='active'&&attempt.wins.length===0&&nextOpponents(d,attempt).length===1&&nextOpponents(d,attempt)[0]===opponent;
}
return {definition,attempts,nextOpponents,apply,completed,overview,reviewedAttempts,guideReferencePrior,guideReferenceEntry,guideUnovaSelectedOpponent,guideUnovaCastleDeparture,guideUnovaCastleArrivalHint};
});
