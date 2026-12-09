/* Per-character advisory playthrough rules. No game access or inferred completion. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Challenge=a})(globalThis,function(){
'use strict';
const presets={rush:{trainers:'required',items:'required',avoid:true},story:{trainers:'required',items:'required',avoid:true},completion:{trainers:'all',items:'all',avoid:false},collector:{trainers:'required',items:'all',avoid:true},battles:{trainers:'all',items:'required',avoid:false}};
const label=v=>typeof v==='string'&&v.trim()&&v.length<=240&&!/[\x00-\x1f\x7f]/.test(v);
const time=(v,now)=>{const t=typeof v==='number'?v:Date.parse(v);if(!Number.isFinite(t)||t<=0||t>now)throw Error('Enter actual past or present time');return t};
function rules(input={}){
 const mode=input.mode??'story',p=mode==='custom'?input:presets[mode];
 if(!p||!['required','all'].includes(p.trainers)||!['required','all'].includes(p.items))throw Error('Choose valid playthrough settings');
 const catchMode=input.catchMode??'off',shinyMode=input.shinyMode??'off',progression=input.progression??'flexible';
 if(!['off','area','global-ot'].includes(catchMode)||!['off','area','team','both'].includes(shinyMode)||!['strict','return-later','flexible'].includes(progression))throw Error('Invalid challenge rules');
 return {mode,trainers:p.trainers,items:p.items,avoid:p.avoid===true,catchMode,shinyMode,progression,starterException:input.starterException===true,allowTrade:input.allowTrade===true,allowEvolution:input.allowEvolution===true};
}
function newRun(input,now=Date.now()){
 if(!label(input.id)||!label(input.name))throw Error('Name the run');
 return {id:input.id,name:input.name.trim(),startedAt:time(input.at,now),rules:rules(input),catches:[],exceptions:[],classifications:[],coverage:[],availability:[]};
}
function updateRules(run,input){return {...run,rules:rules(input)}}

function referencePack(){return typeof V5ChallengeReference!=='undefined'?V5ChallengeReference:typeof module==='object'&&module.exports&&typeof require==='function'?require('./v5-challenge-reference.js'):null}
function sourceObjectives(route){return (referencePack()?.objectives||[]).filter(x=>x.areaId===route.id)}
function sourceFor(route,kind,id){return sourceObjectives(route).filter(x=>x.targets.some(t=>t[0]===kind&&t[1]===id))}
function visitStages(route){
 const by=new Map([['initial',{id:'initial',label:'Initial visit',order:0}]]);
 for(const x of sourceObjectives(route)){const v=x.visitStage;if(v&&label(v.id)&&label(v.label)&&Number.isInteger(v.order)&&v.order>0)by.set(v.id,v)}
 return [...by.values()].sort((a,b)=>a.order-b.order);
}
function currentVisit(run,route){
 const stages=visitStages(route),record=(run.visits||[]).find(x=>x.routeId===route.id&&x.confirmed===true);
 return stages.find(x=>x.id===record?.stage)||stages[0];
}
function setVisitStage(run,route,input){
 const stages=visitStages(route),next=stages.find(x=>x.id===input.stage),current=currentVisit(run,route);
 if(input.confirmed!==true||!next||next.order<current.order||next.order>current.order+1)throw Error('Confirm the next actual story visit; earlier stages stay active');
 return {...run,visits:[...(run.visits||[]).filter(x=>x.routeId!==route.id),{routeId:route.id,stage:next.id,confirmed:true}]};
}
function futureStory(run,route,x){return (x.visitStage?.order||0)>currentVisit(run,route).order}
function futureTarget(run,route,kind,id){const a=sourceFor(route,kind,id).filter(x=>x.classification==='mandatory');return a.length>0&&a.every(x=>futureStory(run,route,x))}
function sourceNotes(route){const p=referencePack();return p?{objectives:sourceObjectives(route).map(x=>({...x,sources:x.sourceIds.map(id=>p.sources[id]).filter(Boolean)})),encounters:p.encounters.filter(x=>x.areaId===route.id).map(x=>({...x,sources:x.sourceIds.map(id=>p.sources[id]).filter(Boolean)})),shiny:p.shiny.map(x=>({...x,sources:x.sourceIds.map(id=>p.sources[id]).filter(Boolean)}))}:{objectives:[],encounters:[],shiny:[]}}
function chooseObjective(run,route,checks,tools,input){
 const hit=tools.checkpoint([route],input.key),group=hit?.entry?.choiceGroup;
 if(input.confirmed!==true||!hit||!group||hit.route.id!==route.id||!['items','trainers'].includes(hit.kind)||futureTarget(run,route,hit.kind,hit.entry.id))throw Error('Choose exact reviewed alternative');
 const status=tools.completion(route,hit.kind,hit.entry,checks);
 if(status.done||status.excluded||status.conflict)throw Error('Choice already completed, excluded or conflicting');
 const key=JSON.stringify([route.id,group]),old=run.choices||[];
 return {...run,choices:[...old.filter(x=>x.group!==key),{group:key,key:input.key}]};
}
function unboundStory(run,route){
 return sourceObjectives(route).filter(x=>{
 if(x.classification!=='mandatory')return false;
 const bound=x.targets.filter(([k,id])=>route[k]?.some(e=>e.id===id)).length;
 return x.kind==='choose-one'?bound===0:bound<x.targets.length||!x.targets.length;
 }).map(x=>{
 const missing=x.targets.filter(([k,id])=>!route[k]?.some(e=>e.id===id)),scope=JSON.stringify([x.kind,missing.map(t=>JSON.stringify(t)).sort()]);
 const key=JSON.stringify([route.id,'story',x.id]),done=(run.storyReviews||[]).some(y=>y.key===key&&y.confirmed===true&&label(y.evidence)&&Number.isFinite(y.at)&&y.at>=run.startedAt&&(y.scope===scope||(!x.targets.length&&y.scope===undefined)));
 const name=x.id.replace(/-/g,' ')+(missing.length?' — unmapped: '+missing.map(([k,id])=>id.split(':').pop()).join(', '):'');
 return {key,name,scope,kind:'story',classification:'required',required:true,wanted:true,state:futureStory(run,route,x)?'future-stage':done?'done':'story-review',note:x.note,visitLabel:x.visitStage?.label};
 });
}
function reviewStory(run,route,input,now=Date.now()){
 const row=unboundStory(run,route).find(x=>x.key===input.key),at=time(input.at,now);
 if(!row||row.state==='future-stage'||input.confirmed!==true||at<run.startedAt||!label(input.evidence))throw Error('Confirm actual completed story action, not merely area entry');
 const old=run.storyReviews||[];
 return {...run,storyReviews:[...old.filter(x=>x.key!==row.key),{key:row.key,scope:row.scope,at,confirmed:true,evidence:input.evidence.trim()}]};
}

function objectiveClass(route,kind,x,records=[]){
 const key=JSON.stringify([route.id,kind,x.id]),hits=records.filter(r=>r.key===key&&r.confirmed===true&&label(r.evidence)&&['required','optional'].includes(r.status));
 const sourced=sourceFor(route,kind,x.id);
 if(sourced.some(y=>y.classification==='mandatory'))return 'required';
 if(hits.length===1)return hits[0].status;
 if(sourced.length&&sourced.every(y=>y.classification==='optional'))return 'optional';
 return 'unknown';
}
function classify(run,route,kind,id,input){
 if(input.status==='optional'&&sourceFor(route,kind,id).some(x=>x.classification==='mandatory'))throw Error('Sourced mandatory objective cannot be downgraded');
 if(!['items','trainers'].includes(kind)||!route[kind]?.some(x=>x.id===id)||input.confirmed!==true||!['required','optional'].includes(input.status)||!label(input.evidence))throw Error('Review exact objective and its required/optional evidence');
 const key=JSON.stringify([route.id,kind,id]);return {...run,classifications:[...run.classifications.filter(x=>x.key!==key),{key,status:input.status,evidence:input.evidence.trim(),confirmed:true}]};
}
function areaObjectives(run,route,checks,tools,access=null){
 const p=run.rules,rows=[],validChoices=new Map();
 for(const kind of ['trainers','items'])for(const x of route[kind]||[]){
 if(!x.choiceGroup||x.repeat||x.identityUnknown||x.stageUnresolved||futureTarget(run,route,kind,x.id))continue;
 const key=JSON.stringify([route.id,kind,x.id]),group=JSON.stringify([route.id,x.choiceGroup]);
 if((run.choices||[]).some(y=>y.group===group&&y.key===key)&&(p[kind]==='all'||objectiveClass(route,kind,x,run.classifications)==='required')){
 const c=tools.completion(route,kind,x,checks);
 if(!c.excluded&&!c.conflict)validChoices.set(group,key);
 }
 }
 for(const kind of ['trainers','items'])for(const x of route[kind]||[]){
 const key=JSON.stringify([route.id,kind,x.id]),classification=objectiveClass(route,kind,x,run.classifications),c=tools.completion(route,kind,x,checks),wanted=p[kind]==='all'||classification==='required';
 const gate=access===null?{status:'Not evaluated',allowed:false}:tools.objectiveAccess({valid:true,key,kind,route,entry:x},access);
 let state=futureTarget(run,route,kind,x.id)?'future-stage':c.conflict?'choice-conflict':c.done?'done':c.excluded?'alternative-excluded':x.repeat?'repeatable':x.identityUnknown||x.stageUnresolved?'identity-review':!wanted?(classification==='unknown'?'classification-review':'skipped-optional'):x.choiceGroup&&validChoices.get(JSON.stringify([route.id,x.choiceGroup]))!==key?(validChoices.has(JSON.stringify([route.id,x.choiceGroup]))?'choice-pending':'choice-review'):!gate.allowed?'access-review':'selected';
 if(state==='access-review'&&classification==='optional'&&policy(run)!=='strict'&&deferredHere(run,route.id,key))state='deferred';
 rows.push({key,kind,name:x.name,classification,state,required:classification==='required',wanted,access:state==='future-stage'?'Later story visit':gate.status,choiceGroup:x.choiceGroup??null,source:sourceFor(route,kind,x.id).map(y=>y.note).join(' · ')});
 }
 rows.push(...unboundStory(run,route));
 return {rows,selected:rows.filter(x=>x.state==='selected'),unresolved:rows.filter(x=>['classification-review','identity-review','choice-review','choice-conflict','access-review','story-review'].includes(x.state))};
}
function regionalProgress(region,definition,checks={},access=null,hmEntries=[],travel=null,capRecord=null){
 if(!definition||!Array.isArray(definition.gyms)||definition.gyms.length!==8||!Array.isArray(definition.story))throw Error('Choose an exact regional reference');
 const badges=definition.gyms.map((name,i)=>({id:'gym'+i,name,done:checks[region+':gym'+i]===true})),badgeCount=badges.filter(x=>x.done).length;
 const milestones=definition.story.map((name,i)=>({id:'story'+i,name,done:checks[region+':story'+i]===true}));
 const abilityKey=x=>String(x||'').trim().toLowerCase();
 const field=hmEntries.filter(x=>x.region===region).map(x=>{
 const status=(access?.status||[]).find(y=>y.region===region&&abilityKey(y.ability)===abilityKey(x.ability));
 const badge=badges.find(b=>b.id===x.badge);
 return {ability:x.ability,location:x.location,referenceStatus:x.status,badgeName:x.badgeName,badgeRecorded:badge?badge.done:null,available:status?.available===true,state:status?.available===true?'confirmed-available':status?'confirmation-pending':'not-reviewed',missing:status?.missing||[],note:x.note,sources:x.sources||[]};
 });
 const savedCount=capRecord&&Number.isInteger(capRecord.badges)&&capRecord.badges>=0&&capRecord.badges<=8?capRecord.badges:null;
 const capMismatch=savedCount!==null&&savedCount!==badgeCount;
 return {region,badges,badgeCount,milestones,milestoneCount:milestones.filter(x=>x.done).length,field,savedCount,capMismatch,leagueReported:capRecord?.eliteFour===true,hoOhReported:region==='Johto'&&capRecord?.hoOh===true,port:travel?.ports?.[region]||null,firstTravelBadgeThreshold:badgeCount>=4?'four-recorded':'fewer-than-four-recorded'};
}
function finaleDestinations(region,routes,progress,leagueAreas){
 const key=String(region||'').toLowerCase(),same=String(progress?.region||'').toLowerCase()===key,league=Object.entries(leagueAreas||{}).find(([r])=>r.toLowerCase()===key)?.[1];
 const ids=[['Victory Road',key+':victory-road'],['Pokémon League',league],...(key==='unova'?[["N's Castle",'unova:n-s-castle']]:[])];
 return {badges:same?progress.badgeCount:null,rows:ids.filter(x=>x[1]).map(([kind,id])=>{const r=routes.find(x=>x.id===id&&String(x.region||'').toLowerCase()===key);return {kind,id,name:r?.name||kind,state:r?'reference-available':'reference-review'}}),leagueReported:same&&progress.leagueReported===true};
}
function storyRequirement(run,region,req,progress=null,access=null){
 const regionKey=String(region||'').toLowerCase(),same=String(progress?.region||'').toLowerCase()===regionKey;
 let recorded=false;
 if(req.kind==='badge')recorded=same&&progress.badges?.some(x=>x.id===req.value&&x.done===true);
 if(req.kind==='badge-count')recorded=same&&Number.isInteger(progress.badgeCount)&&progress.badgeCount>=req.value;
 if(req.kind==='field')recorded=!!access?.status?.some(x=>String(x.region).toLowerCase()===regionKey&&String(x.ability).toLowerCase()===String(req.value).toLowerCase()&&x.available===true);
 if(req.kind==='league-stage')recorded=(run.leagueStages||[]).some(x=>x.region===regionKey&&x.stage===req.value&&x.confirmed===true);
 return {...req,state:recorded?'recorded':'review-needed'};
}
function confirmLeagueStage(run,region,input){
 const key=String(region||'').toLowerCase();
 if(key!=='unova'||input.stage!=='elite-four'||input.confirmed!==true)throw Error('Confirm the initial Unova Elite Four sequence only after actual completion');
 return {...run,leagueStages:[...(run.leagueStages||[]).filter(x=>x.region!==key||x.stage!==input.stage),{region:key,stage:input.stage,confirmed:true}]};
}
function storySequence(run,routes,checks,tools,region,access=null,progress=null){
 const pack=referencePack(),all=pack?.objectives||[],byId=new Map(all.map(x=>[x.id,x])),areas=new Map(routes.map(x=>[x.id,x])),cache=new Map(),rows=new Map();
 const regionKey=String(region||'').toLowerCase();
 for(const x of all.filter(x=>x.classification==='mandatory'&&x.areaId.split(':')[0]===regionKey)){
 const route=areas.get(x.areaId);
 let state='reference-review';
 if(route){
 if(!cache.has(route.id))cache.set(route.id,areaObjectives(run,route,checks,tools,access));
 const o=cache.get(route.id),bound=x.targets.map(([kind,id])=>o.rows.find(r=>r.key===JSON.stringify([route.id,kind,id]))),unbound=o.rows.find(r=>r.key===JSON.stringify([route.id,'story',x.id]));
 if(futureStory(run,route,x))state='future-stage';
 else if(bound.some(r=>r?.state==='choice-conflict'))state='reference-review';
 else if(x.kind==='choose-one'&&bound.some(r=>r?.state==='done'))state='done';
 else if((bound.length||unbound)&&bound.every(r=>r?.state==='done'||(!r&&unbound?.state==='done'))&&(!unbound||unbound.state==='done'))state='done';
 else state='pending';
 }
 rows.set(x.id,{id:x.id,areaId:x.areaId,area:route?.name||x.areaId,name:x.id.replace(/-/g,' '),state,note:x.note,sourceIds:x.sourceIds,previous:[],requirements:(pack.storyRequirements||[]).filter(y=>y.objectiveId===x.id).map(y=>storyRequirement(run,region,y,progress,access))});
 }
 for(const x of (pack?.gymMilestones||[]).filter(x=>x.region===regionKey)){
 const route=areas.get(x.areaId),badge=String(progress?.region||'').toLowerCase()===regionKey?progress.badges?.find(b=>b.id===x.check):null;
 const state=badge?.done===true?'done':!route||!badge?'reference-review':'pending';
 rows.set(x.id,{id:x.id,kind:'gym',check:x.check,areaId:x.areaId,area:route?.name||x.areaId,name:badge?.name||x.check,state,sourceIds:x.sourceIds,previous:[],requirements:[],note:'Existing regional badge record; checklist index is not a forced gym order.'});
 }
 for(const e of pack?.storySequence||[]){
 if(!rows.has(e.after))continue;
 const before=rows.get(e.before);
 rows.get(e.after).previous.push({id:e.before,areaId:before?.areaId||byId.get(e.before)?.areaId,state:before?.state||'reference-review',status:e.status,sourceIds:e.sourceIds});
 }
 const list=[...rows.values()].map(x=>({...x,sequenceState:x.state==='done'?'done':x.state!=='pending'?x.state:x.previous.some(p=>p.state!=='done')?'earlier-milestone-pending':x.requirements.some(p=>p.state!=='recorded')?'prerequisite-review':x.kind==='gym'&&!x.previous.length?'order-unreviewed':'candidate'}));
 return {rows:list,gyms:list.filter(x=>x.kind==='gym'),candidates:list.filter(x=>x.sequenceState==='candidate'),pending:list.filter(x=>x.sequenceState==='earlier-milestone-pending'),prerequisites:list.filter(x=>x.sequenceState==='prerequisite-review')};
}
function recordCatch(run,route,collection,input,now=Date.now()){
 const id=Number(input.speciesId),at=time(input.at,now),p=collection.pokemon.filter(x=>x.id===id);
 if(input.confirmed!==true||at<run.startedAt||!Number.isInteger(id)||id<1||id>649||p.length!==1||!p[0].rows.length||p[0].obtainable===false||!label(input.method)||!p[0].rows.some(r=>r.method===input.method))throw Error('Confirm a real catch during this run, exact species, area and listed method');
 if(run.catches.some(x=>x.speciesId===id&&x.at===at&&x.routeId!==route.id))throw Error('Catch timestamp already associated with another area');
 const key=JSON.stringify([route.id,id,at]),prev=run.catches.find(x=>x.key===key);
 if(prev){if(prev.shiny!==(input.shiny===true)||prev.ot!==(input.ot===true)||prev.method!==input.method)throw Error('Conflicting catch evidence');return run}
 if(run.catches.length>=10000)throw Error('Catch history limit reached');
 return {...run,catches:[...run.catches,{key,routeId:route.id,speciesId:id,at,method:input.method,shiny:input.shiny===true,ot:input.ot===true}]};
}
function reviewCoverage(run,route,input,collection){
 if(input.confirmed!==true||!label(input.evidence)||!collection?.imported)throw Error('Confirm reviewed encounter coverage and source');
 return {...run,coverage:[...run.coverage.filter(x=>x.routeId!==route.id),{routeId:route.id,evidence:input.evidence.trim(),signature:encounterSignature(collection),confirmed:true}]};
}
function reviewAvailability(run,route,collection,input){
 const id=Number(input.speciesId);
 if(!collection.pokemon.some(p=>p.id===id)||input.confirmed!==true||!['available','deferred','unobtainable','unknown'].includes(input.status)||!label(input.evidence))throw Error('Review exact species and availability evidence');
 return {...run,availability:[...run.availability.filter(x=>x.routeId!==route.id||x.speciesId!==id),{routeId:route.id,speciesId:id,status:input.status,evidence:input.evidence.trim(),confirmed:true}]};
}
function exception(run,route,input,now=Date.now()){
 if(policy(run)!=='flexible')throw Error('This progression policy does not permit exceptions');
 if(input.confirmed!==true||!label(input.key)||!label(input.reason))throw Error('Confirm explicit scoped exception and reason');
 const at=time(input.at,now);if(at<run.startedAt)throw Error('Exception predates run');
 return {...run,exceptions:[...run.exceptions.filter(x=>x.routeId!==route.id||x.key!==input.key),{routeId:route.id,key:input.key,reason:input.reason.trim(),at}]};
}
function areaGate(run,route,collection,dex={}){
 const p=run.rules,required=[],exceptions=run.exceptions.filter(x=>x.routeId===route.id),add=(key,name,state,detail='')=>required.push({key,name,state:state!=='done'&&policy(run)==='flexible'&&exceptions.some(x=>x.key===key)?'exception':state,detail});
 const catches=run.catches.filter(x=>x.routeId===route.id&&x.at>=run.startedAt),catchActive=p.catchMode!=='off',shinyActive=['area','both'].includes(p.shinyMode);
 if(catchActive||shinyActive){
 const verified=collection.imported&&run.coverage.some(x=>x.routeId===route.id&&x.confirmed===true&&label(x.evidence)&&x.signature===encounterSignature(collection));add('coverage','Encounter coverage',verified?'done':'review',verified?'Reference reviewed':'Reference completeness not established');
 }
 if(catchActive){
 for(const s of collection.pokemon){
 const id=s.id,k='species:'+(id===null?s.name:id),a=run.availability.filter(x=>x.routeId===route.id&&x.speciesId===id&&x.confirmed===true),availability=a.length===1?a[0].status:'unknown';
 const caught=id!==null&&(p.catchMode==='global-ot'?dex[id]?.ot===true:catches.some(x=>x.speciesId===id));
 add(k,s.name,caught?'done':availability==='deferred'&&policy(run)!=='strict'&&deferredHere(run,route.id,k)?'deferred':id===null||s.obtainable===false||availability!=='available'?'review':'missing',caught?'Qualifying catch recorded':availability);
 }}
 if(shinyActive)add('shiny','Qualifying shiny caught in this area',catches.some(x=>x.shiny===true&&x.ot===true)?'done':'missing','Requires reviewed actual shiny and OT credit; no inferred shiny eligibility');
 return {allowed:required.every(x=>['done','exception','deferred'].includes(x.state)),rows:required,missing:required.filter(x=>!['done','exception','deferred'].includes(x.state)).length};
}
function teamGate(run,members){
 if(!['team','both'].includes(run.rules.shinyMode))return {allowed:true,rows:[]};
 const rows=members.map(x=>{const eligible=x.confirmed===true&&x.origin!=='unknown'&&x.stage!=='unknown'&&x.variant!=='unknown'&&(x.shiny===true||run.rules.starterException&&x.starter===true)&&(!x.trade||run.rules.allowTrade)&&(!x.evolution||run.rules.allowEvolution);return {id:x.id,eligible}});
 return {allowed:rows.length>0&&rows.every(x=>x.eligible),rows};
}


// Exact location/method records are separate from a global species availability review.
// Confirmation applies to one reference row and current run context, not future weather or seasons.
const rowKey=r=>JSON.stringify([r.location??null,r.method??null,r.levelMin??null,r.levelMax??null,r.season??null,r.rarity??[],r.hordes??[],r.conditions??[],r.source??null]);
function encounterSignature(collection){
 return JSON.stringify([collection.imported===true,collection.pokemon.map(p=>JSON.stringify([p.id,p.name,p.obtainable,p.rows.map(rowKey).sort()])).sort()]);
}
function reviewMethod(run,route,collection,input,now=Date.now()){
 const id=Number(input.speciesId),p=collection.pokemon.filter(x=>x.id===id),at=time(input.at,now);
 if(input.confirmed!==true||at<run.startedAt||p.length!==1||!p[0].rows.some(r=>rowKey(r)===input.rowKey)||!['available','deferred','unobtainable','unknown'].includes(input.status)||!['available','locked','unknown'].includes(input.shiny)||!label(input.evidence))throw Error('Review exact encounter method, conditions and availability');
 const key=JSON.stringify([route.id,id,input.rowKey]),old=run.methods||[],prev=old.find(x=>x.key===key);
 if(prev&&prev.at>at)throw Error('Review is older than the saved method observation');
 return {...run,methods:[...old.filter(x=>x.key!==key),{key,routeId:route.id,speciesId:id,rowKey:input.rowKey,status:input.status,shiny:input.shiny,at,evidence:input.evidence.trim(),confirmed:true}]};
}
function huntTargets(run,route,collection,gate,maps,idx,A,now=Date.now()){
 const missing=new Set(gate.rows.filter(x=>['missing','review'].includes(x.state)).map(x=>x.key)),shiny=missing.has('shiny'),wanted=collection.pokemon.filter(p=>Number.isInteger(p.id)&&p.obtainable===true&&(missing.has('species:'+p.id)||shiny)),targets=[],unmapped=[];
 for(const p of wanted){
  let found=false;
  for(const row of p.rows){
   const review=(run.methods||[]).filter(x=>x.routeId===route.id&&x.speciesId===p.id&&x.rowKey===rowKey(row)&&x.confirmed===true&&x.status==='available'&&x.at>=run.startedAt&&x.at<=now);
   if(review.length!==1||!missing.has('species:'+p.id)&&review[0].shiny!=='available'||!row.location||!row.method)continue;
   for(const m of maps){if(m.region!==route.region||!m.tileGrid)continue;
    for(let i=0;i<(m.encounterZones||[]).length;i++){
     const z=A.zoneDexProgress(m,i,idx,{});if(!z||z.area!==row.location||z.method!==row.method||!z.species.some(x=>x.id===p.id&&x.obtainable===true))continue;
     const id=JSON.stringify(['hunt',m.id,i,p.id,rowKey(row)]);
     if(targets.some(x=>x.id===id))continue;
     targets.push({id,label:p.name+' · '+z.label+' · '+row.method,point:{mapId:m.id,col:z.zone.accessCol,row:z.zone.accessRow},speciesId:p.id,method:row.method,shiny:shiny&&review[0].shiny==='available',required:true,hunt:true,reviewedAt:review[0].at});found=true;
    }
   }
  }
  if(!found)unmapped.push({id:p.id,name:p.name,status:'No matching reviewed available encounter method and mapped access zone'});
 }
 return {targets,unmapped};
}
// Whole-party review is atomic, one slot per individual. Flags are explicit user
// observations, not inferred from a name, species-wide dex flag or owned export.
function reviewParty(run,input,names,now=Date.now()){
 const at=time(input.at,now),members=input.members;
 if(input.confirmed!==true||at<run.startedAt||!Array.isArray(members)||members.length<1||members.length>6)throw Error('Confirm all currently occupied party slots');
 if(run.party?.at>at)throw Error('Party review is older than the saved snapshot');
 const rows=members.map((m,i)=>{
  const id=Number(m.speciesId);
  if(!Number.isInteger(id)||id<1||id>649||typeof names[id-1]!=='string'||!['caught','starter','trade','unknown'].includes(m.origin)||!['original','evolved','unknown'].includes(m.stage)||!['shiny','normal','unknown'].includes(m.variant))throw Error('Review exact species, variant, origin and evolution status for each occupied slot');
  return {id:String(i+1),speciesId:id,name:names[id-1],confirmed:true,shiny:m.variant==='shiny',starter:m.origin==='starter',trade:m.origin==='trade',evolution:m.stage==='evolved',origin:m.origin,stage:m.stage,variant:m.variant};
 });
 if(rows.filter(m=>m.starter).length>1)throw Error('Only one starter exception may be claimed');
 return {...run,party:{at,members:rows,confirmed:true}};
}
function reviewedTeam(run,now=Date.now()){
 const p=run.party;
 if(!p||p.confirmed!==true||p.at<run.startedAt||p.at>now||!Array.isArray(p.members)||p.members.length>6)return teamGate(run,[]);
 return teamGate(run,p.members);
}


// A previously reviewed log catch proves species/OT at a time, not location,
// method or shiny status. The player must explicitly verify those missing facts.
function linkReviewedCatch(run,route,collection,event,input,now=Date.now()){
 if(event?.kind!=='catch'||event.source!=='reviewed-local-log'||!label(event.key)||input.confirmed!==true)throw Error('Select a reviewed personal catch and confirm exact area and method');
 const id=Number(event.targetId),at=time(event.at,now);
 if(event.key!==JSON.stringify(['catch',String(id),at])||at<run.startedAt||!collection.pokemon.some(x=>x.id===id&&x.name===event.name))throw Error('Catch identity, time or reference no longer matches');
 const linked=(run.catches||[]).find(x=>x.evidenceKey===event.key);
 if(linked){
 if(linked.routeId===route.id&&linked.method===input.method&&linked.shiny===(input.shiny===true))return run;
 throw Error('This catch evidence is already linked to another area or conflicting observation');
 }
 const conflict=run.catches.find(x=>x.speciesId===id&&x.at===at&&x.routeId!==route.id);
 if(conflict)throw Error('Catch timestamp already associated with another area');
 const q=recordCatch(run,route,collection,{speciesId:id,at,method:input.method,shiny:input.shiny===true,ot:true,confirmed:true},now),key=JSON.stringify([route.id,id,at]);
 return {...q,catches:q.catches.map(x=>x.key===key?{...x,evidenceKey:event.key}:x)};
}
function deferObjective(run,route,collection,checks,tools,access,input,now=Date.now()){
 if(policy(run)==='strict')throw Error('Strict progression does not allow postponing objectives');
 const at=time(input.at,now),key=input.key;
 if(input.confirmed!==true||at<run.startedAt||!label(input.reason)||!label(input.trigger))throw Error('Confirm a specific return-later reason and unlock condition');
 const o=areaObjectives(run,route,checks,tools,access),g=areaGate(run,route,collection,input.dex||{});
 const row=o.rows.find(x=>x.key===key),species=g.rows.find(x=>x.key===key);
 // Unknown mandatory status and required objectives cannot be waived by deferral.
 const eligible=row?row.classification==='optional'&&row.state==='access-review'&&row.access==='Listed field access missing':species&&key.startsWith('species:')&&species.state==='review'&&species.detail==='deferred';
 if(!eligible)throw Error('Only verified optional access-blocked stops or explicitly deferred encounter species can be postponed');
 const old=run.deferrals||[];
 if(old.length>=5000&&!old.some(x=>x.routeId===route.id&&x.key===key))throw Error('Return-later list limit reached');
 return {...run,deferrals:[...old.filter(x=>x.routeId!==route.id||x.key!==key),{routeId:route.id,key,name:row?.name||species.name,reason:input.reason.trim(),trigger:input.trigger.trim(),at}]};
}
function revisitObjective(run,routeId,key){
 return {...run,deferrals:(run.deferrals||[]).filter(x=>x.routeId!==routeId||x.key!==key)};
}
function deferredHere(run,routeId,key){return (run.deferrals||[]).find(x=>x.routeId===routeId&&x.key===key)}
function progressSummary(run,objectives,gate){
 const rows=objectives.rows,ordinary=rows.filter(x=>!['repeatable','alternative-excluded','skipped-optional','future-stage'].includes(x.state)&&(x.wanted||x.state==='classification-review'||x.state==='identity-review'));
 const groups=new Map(),singles=[];
 for(const x of ordinary){if(x.choiceGroup){const arr=groups.get(x.choiceGroup)||[];arr.push(x);groups.set(x.choiceGroup,arr)}else singles.push(x)}
 const groupRows=[...groups.values()].map(a=>({state:a.some(x=>x.state==='choice-conflict')?'choice-conflict':a.some(x=>x.state==='done')?'done':a.every(x=>x.state==='deferred')?'deferred':'choice-review'}));
 const required=[...singles,...groupRows,...gate.rows],done=required.filter(x=>x.state==='done').length,deferred=required.filter(x=>x.state==='deferred').length,exceptions=required.filter(x=>x.state==='exception').length;
 return {total:required.length,done,deferred,exceptions,remaining:required.length-done,percent:required.length?Math.floor(done*100/required.length):null,review:required.filter(x=>!['done','deferred','exception','selected','missing'].includes(x.state)).length};
}


function policy(run){return ['strict','return-later','flexible'].includes(run.rules?.progression)?run.rules.progression:'flexible'}
function returnQueue(run,routes,collectionFor,checks,tools,access,dex={},fromId=''){
 const byId=new Map(routes.map(r=>[r.id,r])),cache=new Map(),out=[];
 for(const d of run.deferrals||[]){
 const r=byId.get(d.routeId);
 if(!r){out.push({...d,state:'reference-review',region:null,area:null,travel:null});continue}
 let q=cache.get(r.id);
 if(!q){const c=collectionFor(r),o=areaObjectives(run,r,checks,tools,access),g=areaGate(run,r,c,dex);q={rows:[...o.rows,...g.rows]};cache.set(r.id,q)}
 const x=q.rows.find(x=>x.key===d.key);
 let state=!x?'reference-review':x.state==='done'?'done':x.state==='alternative-excluded'?'alternative-excluded':x.state==='skipped-optional'?'not-selected':x.state==='exception'?'exception':x.state==='selected'||x.state==='missing'?'ready':x.state==='deferred'?'waiting':x.state==='access-review'&&x.access==='Listed field access missing'?'waiting':'review';
 let travel=null;
 if(state==='ready'&&fromId&&byId.has(fromId)&&byId.get(fromId).region===r.region){
 if(fromId===r.id)travel={status:'Current selected area',steps:[],unknownRequirements:false};
 else if(access!==null&&typeof tools.referencePath==='function'){
 const abilities=Array.isArray(access)?access:access.byRegion?.[r.region]||[];
 const t=tools.referencePath(routes.filter(x=>x.region===r.region),fromId,r.id,{available:abilities,avoidUnreviewedThrough:true});
 travel={status:t.status,steps:t.steps,unknownRequirements:t.unknownRequirements};
 }
 }
 out.push({...d,state,region:r.region,area:r.name,travel});
 }
 const rank={ready:0,review:1,'reference-review':2,waiting:3,'not-selected':4,exception:5,'alternative-excluded':6,done:7};
 return out.sort((a,b)=>rank[a.state]-rank[b.state]||(a.travel?.status==='Source-listed chain'?a.travel.steps.length:Infinity)-(b.travel?.status==='Source-listed chain'?b.travel.steps.length:Infinity)||a.at-b.at);
}

function nextAreaPath(run,route,collection,dex,checks,maps,links,position,destination,access,tools,T,settings={},now=Date.now()){
 const objectives=areaObjectives(run,route,checks,tools,access),gate=areaGate(run,route,collection,dex),start=tools.manualNavigationStatus(position,maps,T);
 const out={objectives,gate,route:null,target:null,missingMarkers:[],unreachable:[]};
 if(!start.current)return {...out,status:'Confirm current position on a reviewed grid'};
 const linked=tools.mappedObjectives([route],maps,checks),targets=[];
 for(const row of objectives.selected){
 const hits=linked.filter(x=>x.key===row.key&&x.valid&&x.routeAllowed);
 if(hits.length!==1){out.missingMarkers.push(row);continue}
 const l=hits[0],m=maps.find(x=>x.id===l.mapId),marker=m?.markers[l.index];
 if(!m?.tileGrid||!marker){out.missingMarkers.push(row);continue}
 try{targets.push({id:row.key,label:row.name,required:row.required,point:{mapId:m.id,...T.cellAt(m.tileGrid,marker)}})}catch{out.missingMarkers.push(row)}
 }
 // Bounded search; never omit remaining objectives from the overall gate.
 const candidate=targets.filter(x=>x.required),batch=(candidate.length?candidate:targets).slice(0,100),avoid=run.rules.avoid===true;
 if(batch.length){
 const q=T.multiFindBatch(maps.filter(m=>m.tileGrid),links,start.point,batch,access??[],avoid,settings.avoidEncounters===true,now);
 out.unreachable=q.rows.filter(x=>x.steps===null);
 if(q.best){out.target=batch.find(x=>x.id===q.best.id);out.route=q.best.result;return {...out,status:'Next reviewed objective — confirm completion before advancing'}}
 return {...out,status:avoid?'No reviewed path avoiding recorded trainer sight lines; review required battle access':'No reviewed path to selected objectives'};
 }
 if(!gate.allowed&&settings.atlas&&settings.encounterIndex){
 const h=huntTargets(run,route,collection,gate,maps,settings.encounterIndex,settings.atlas,now);out.huntUnmapped=h.unmapped;
 if(h.targets.length){
 const batch=h.targets.slice(0,100),q=T.multiFindBatch(maps.filter(m=>m.tileGrid),links,start.point,batch,access??[],avoid,false,now);
 out.unreachable=q.rows.filter(x=>x.steps===null);if(q.best){out.target=batch.find(x=>x.id===q.best.id);out.route=q.best.result;return {...out,status:'Reviewed encounter access — verify current conditions and catch before advancing'}}
 }
 }
 if(objectives.selected.length||objectives.unresolved.length||!gate.allowed)return {...out,status:'Progression pending objectives, map evidence or challenge review'};
 if(['team','both'].includes(run.rules.shinyMode)&&!reviewedTeam(run,now).allowed)return {...out,status:'Shiny team eligibility needs review'};
 const end=tools.manualNavigationStatus(destination,maps,T);
 if(!end.current||settings.exitConfirmed!==true)return {...out,status:'Confirm actual destination/exit and story access'};
 const result=T.multiFind(maps.filter(m=>m.tileGrid),links,start.point,end.point,access??[],avoid,settings.avoidEncounters===true,now);
 return {...out,route:result.status==='Connected'?result:null,status:result.status==='Connected'?'Reviewed path to confirmed destination':result.status};
}

return {presets,rules,policy,returnQueue,sourceNotes,finaleDestinations,regionalProgress,storyRequirement,confirmLeagueStage,storySequence,visitStages,currentVisit,setVisitStage,chooseObjective,reviewStory,newRun,updateRules,objectiveClass,classify,areaObjectives,recordCatch,reviewCoverage,reviewAvailability,exception,areaGate,teamGate,nextAreaPath,rowKey,encounterSignature,reviewMethod,huntTargets,reviewParty,reviewedTeam,linkReviewedCatch,deferObjective,revisitObjective,progressSummary};
});
