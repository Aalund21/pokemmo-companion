/* Cross-area story reward prerequisites from existing reviewed area reference records.
 * These are evidence conditions, not proof that an NPC is physically present now. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5StoryAvailability=api})(globalThis,function(){
'use strict';
const key=(area,kind,id)=>JSON.stringify([area,kind,id]);
const rust='hoenn:rustboro-city',tunnel='hoenn:rusturf-tunnel',cave='hoenn:granite-cave',route210='sinnoh:route-210';
const definitions=Object.freeze([
 {id:'devon-recovery-reward',areaId:rust,objective:key(rust,'items','devon-ball'),requires:[key(tunnel,'items','goods')],sourceAreas:[rust,tunnel],reason:'Recover Devon Goods first'},
 {id:'steven-letter-reward',areaId:cave,objective:key(cave,'items','steel-wing'),requires:[key(rust,'items','stone-letter')],sourceAreas:[rust,cave],reason:'Obtain the letter for Steven first'},
 {id:'devon-delivery-reward',areaId:rust,objective:key(rust,'items','devon-exp'),requires:[key(cave,'items','steel-wing')],sourceAreas:[rust,cave],reason:'Review letter delivery to Steven (Steel Wing reward evidence)'},
 {id:'cynthia-charm',areaId:route210,objective:key(route210,'items','charm'),requires:[key(route210,'story','route-210-psyduck')],sourceAreas:[route210],reason:'Complete the Psyduck medicine story action first'}
,
 {id:'wally-family-surf',areaId:'hoenn:petalburg-city',objective:key('hoenn:petalburg-city','items','wally-surf'),requires:[key('hoenn:petalburg-city','items','norman-facade')],sourceAreas:['hoenn:petalburg-city'],reason:'Verify Norman defeated (Facade reward evidence)'},
 {id:'dewford-sludge-bomb',areaId:'hoenn:dewford-town',objective:key('hoenn:dewford-town','items','sludge-bomb'),requires:[key('hoenn:petalburg-city','items','norman-facade')],sourceAreas:['hoenn:dewford-town','hoenn:petalburg-city'],reason:'Verify Norman defeated (Facade reward evidence)'},
 {id:'flower-shop-white-herb',areaId:'hoenn:route-104',objective:key('hoenn:route-104','items','white-herb'),requires:[key('hoenn:mauville-city','items','shock-wave')],sourceAreas:['hoenn:route-104','hoenn:mauville-city'],reason:'Review Dynamo Badge eligibility (Shock Wave reward evidence); speak to the woman inside the flower shop'},
 {id:'wattson-basement-key',areaId:'hoenn:mauville-city',objective:key('hoenn:mauville-city','items','basement'),requires:[key('hoenn:mauville-city','items','shock-wave')],sourceAreas:['hoenn:mauville-city'],reason:'Review post-gym assistance (Shock Wave reward evidence); confirm remaining story conditions'}
,
 {id:'elm-master-ball',areaId:'johto:new-bark-town',objective:key('johto:new-bark-town','items','elm-master-ball'),requires:[],sourceAreas:['johto:new-bark-town'],reason:'Earn all eight Johto badges'},
 {id:'elm-ticket',areaId:'johto:new-bark-town',objective:key('johto:new-bark-town','items','elm-ticket'),requires:[],sourceAreas:['johto:new-bark-town'],reason:'Enter the Johto Hall of Fame'}
].map(x=>Object.freeze({...x,requires:Object.freeze(x.requires),sourceAreas:Object.freeze(x.sourceAreas)})));
const facts=Object.freeze({
 'hoenn-norman-defeated':'Defeated Norman during this story run',
 'hoenn-dynamo-badge':'Earned the Dynamo Badge during this story run',
 'hoenn-wattson-gym':'Defeated Wattson during this story run',
 'hoenn-steven-letter-delivered':'Delivered the letter to Steven',
 'johto-eight-badges':'Earned all eight Johto badges',
 'johto-hall-of-fame':'Entered the Johto Hall of Fame'
});
const factFor=Object.freeze({'wally-family-surf':'hoenn-norman-defeated','dewford-sludge-bomb':'hoenn-norman-defeated','flower-shop-white-herb':'hoenn-dynamo-badge','wattson-basement-key':'hoenn-wattson-gym','devon-delivery-reward':'hoenn-steven-letter-delivered','elm-master-ball':'johto-eight-badges','elm-ticket':'johto-hall-of-fame'});
function reviewFact(run,input,now=Date.now()){
 const at=typeof input.at==='number'?input.at:Date.parse(input.at),id=input.factId;
 if(!Object.hasOwn(facts,id)||input.confirmed!==true||!Number.isSafeInteger(at)||at<run.startedAt||at>now||typeof input.evidence!=='string'||!input.evidence.trim()||input.evidence.length>240)throw Error('Confirm an actual reviewed milestone during this run');
 const old=run.storyAvailabilityFacts||[],prior=old.find(x=>x.id===id&&x.runId===run.id);
 if(prior){if(prior.at===at&&prior.evidence===input.evidence.trim())return run;throw Error('Milestone already recorded; review original evidence')}
 return {...run,storyAvailabilityFacts:[...old,{id,runId:run.id,at,evidence:input.evidence.trim()}]};
}
function evidence(history,run,now){return history.filter(x=>x.runId===run.id&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now&&['trainer-victory','item-collected','story-action'].includes(x.kind)&&(()=>{try{const [a,k]=JSON.parse(x.objective);return a===x.areaId&&({trainers:'trainer-victory',items:'item-collected',story:'story-action'})[k]===x.kind}catch{return false}})())}
// Derive the existing Johto eight-badge prerequisite only from exact,
// independent observations in this run, including Whitney and Clair's
// actual post-battle badge-receipt dialogues. Undo invalidates this fact.
const johtoGymWins=[
 ['violet-city','gym-leader-falkner'],['azalea-town','gym-leader-bugsy'],
 ['goldenrod-city','gym-leader-whitney'],['ecruteak-city','gym-leader-morty'],
 ['cianwood-city','gym-leader-conditional'],['olivine-city','gym-leader-conditional'],
 ['mahogany-town','gym-leader-pryce'],['blackthorn-city','gym-leader-clair']
].map(([area,id])=>key('johto:'+area,'trainers','npc:johto:'+area+':'+id));
function johtoEightBadges(history,run,now){
 const valid=history.filter(x=>x.runId===run.id&&x.source==='manual-reviewed-observation'&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now);
 const hits=johtoGymWins.map(k=>valid.filter(x=>x.objective===k&&x.kind==='trainer-victory'&&x.areaId===JSON.parse(k)[0]));
 if(hits.some(x=>x.length!==1))return null;
 const required=[['johto:goldenrod-city','johto-whitney-badge',hits[2][0].at],['johto:dragon-s-den','johto-rising-badge',hits[7][0].at]];
 const dialogues=required.map(([area,id,after])=>valid.filter(x=>x.objective===key(area,'guide-action',id)&&x.areaId===area&&x.kind==='story-action'&&x.scope===JSON.stringify(['guide-observation-v1',area,id,'dialogue-completed',null])&&x.at>=after));
 if(dialogues.some(x=>x.length!==1))return null;
 return {id:'johto-eight-badges',runId:run.id,at:Math.max(...hits.flat().concat(dialogues.flat()).map(x=>x.at)),evidence:'Eight exact reviewed gym and badge receipt observations'};
}
function status(history,run,route,now=Date.now()){
 const observed=evidence(history,run,now);
 // The streamlined Guide records the same Psyduck medicine action under a
 // scoped advisory key. Treat only that exact observed action as equivalent,
 // preserving old story marks and the existing chronology checks.
 const psyduck=history.filter(x=>x.runId===run.id&&x.areaId===route210&&x.objective===key(route210,'guide-action','sinnoh-psyduck-clear')&&x.kind==='story-action'&&x.source==='manual-reviewed-observation'&&x.scope===JSON.stringify(['guide-observation-v1',route210,'sinnoh-psyduck-clear','obstruction-cleared','psyduck-clearance'])&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now);
 if(psyduck.length===1)observed.push({...psyduck[0],objective:key(route210,'story','route-210-psyduck')});
 const seen=new Set(observed.map(x=>x.objective));
 return definitions.filter(x=>x.areaId===route.id).map(x=>{
  const target=JSON.parse(x.objective)[2],known=route.items?.filter(y=>y.id===target&&!y.identityUnknown&&!y.stageUnresolved&&!y.repeat&&y.reportedUnavailable!==true).length===1;
  const factId=factFor[x.id]||null,fact=(run.storyAvailabilityFacts||[]).find(y=>y.id===factId&&y.runId===run.id&&Number.isSafeInteger(y.at)&&y.at>=run.startedAt&&y.at<=now)||(factId==='johto-eight-badges'?johtoEightBadges(history,run,now):null),missing=fact?[]:x.requires.filter(k=>!seen.has(k)),factPending=!!factId&&!fact&&!x.requires.length,done=seen.has(x.objective),targetEvidence=observed.filter(y=>y.objective===x.objective);
  const chronologyReview=done&&(fact?fact.at>targetEvidence[0].at:x.requires.some(k=>{const matches=observed.filter(y=>y.objective===k);return matches.length>0&&!matches.some(y=>y.at<=targetEvidence[0].at)}));
  return {...x,key:x.objective,state:!known?'reference-review':chronologyReview?'order-review':done?'done':missing.length||factPending?'prerequisite-pending':'eligible-for-review',missing,factId};
 });
}
function blocked(history,run,route,now=Date.now()){return status(history,run,route,now).filter(x=>['reference-review','prerequisite-pending'].includes(x.state)).map(x=>({key:x.key,requires:x.missing,reason:x.state==='reference-review'?'Objective reference requires review':x.reason,chainId:x.id,factId:x.factId}))}
function returns(history,run,routes,currentId,now=Date.now()){
 const observed=evidence(history,run,now),visited=new Set(observed.map(x=>x.areaId));
 return routes.filter(r=>r.id!==currentId&&visited.has(r.id)).flatMap(r=>status(history,run,r,now).filter(x=>x.state==='eligible-for-review').map(x=>({key:x.key,areaId:r.id,area:r.name,region:r.region,name:r.items.find(y=>y.id===JSON.parse(x.key)[2]).name,reason:x.reason})));
}
return {definitions,status,blocked,returns,facts,reviewFact};
});
