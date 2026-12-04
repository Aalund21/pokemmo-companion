/* Local reviewed consecutive league attempts; no game access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5LeagueAttempts=api})(globalThis,function(){
'use strict';
const config=Object.freeze({
 'kanto:indigo-plateau':{elite:['lorelei-area','bruno-area','agatha-area','lance-area'],champion:'champion-gary-area',ordered:true},
 'johto:indigo-plateau':{elite:['will-1','koga-2','bruno-3','karen-4'],champion:'champion-lance-5',ordered:true},
 'sinnoh:pokemon-league':{elite:['aaron','bertha','flint','lucian'],champion:'champion-cynthia',ordered:true},
 'unova:pokemon-league':{elite:['shauntal-1','marshal-2','grimsley-3','caitlin'],champion:null,ordered:false},
 'hoenn:ever-grande-city':null
});
const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const safe=v=>typeof v==='string'&&v.trim()&&v.length<=120&&!/[\x00-\x1f\x7f]/.test(v);
function definition(route){
 if(!route||!owns(config,route.id))return null;
 const c=config[route.id];if(!c)return {areaId:route.id,status:'reference-review'};
 const prefix='npc:'+route.id+':',elite=c.elite.map(x=>prefix+'elite-four-'+x),champion=c.champion?prefix+c.champion:null,ids=[...elite,...(champion?[champion]:[])];
 if(ids.some(id=>route.trainers?.filter(t=>t.id===id&&!t.stageUnresolved&&!t.identityUnknown).length!==1))return {areaId:route.id,status:'reference-review'};
 return {areaId:route.id,status:'reviewed-roster',elite,champion,ordered:c.ordered};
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
function completed(history,run,route){
 const d=definition(route);if(d?.status!=='reviewed-roster')return null;
 const a=attempts(history,run,route).find(x=>x.status==='complete');
 if(!a)return null;
 const ids=[...d.elite,...(d.champion?[d.champion]:[])];
 if(a.wins.length!==ids.length||ids.some(id=>!a.wins.some(x=>x.id===id)))return null;
 return a;
}
return {definition,attempts,nextOpponents,apply,completed};
});
