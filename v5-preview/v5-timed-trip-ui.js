(function(){
'use strict';
const tab='Timed trips',T=V5FlyTargets.sharedTargetIndex(V5Routes,V5PathGraph.key),by=new Map(T.nodes.map(n=>[n.id,n]));
const draft=()=>V().drafts.timedTripV5??={region:'Kanto',origin:'',activities:[],minutesPerTransition:'',flyMinutes:'',planned:false,nextId:1};
let cache=null;
const number=(v,min,max)=>{if(v===''||v==null||!Number.isFinite(Number(v))||Number(v)<min||Number(v)>max)throw Error('Enter a valid minute estimate');return Number(v)};
const fmt=v=>Number(v.toFixed(2))+' min';
const nf=(name,label,value,min,max,required=true)=>field(name,label,value,'number','min="'+min+'" max="'+max+'" step="0.1" '+(required?'required':''));
function timerSources(f,now){
 if(typeof V5TimerSources==='undefined')return [];
 const v=V(),reports=(v.drafts.eventHubV5?.reports||[]).filter(r=>r.region===f.region);
 const schedule=v.drafts.berryScheduleV5||{},settings={week:schedule.week||Array(7).fill(''),duration:schedule.duration??10,durations:schedule.durations,buffer:schedule.buffer??30};
 const crops=(v.farmCareV5||[]).filter(b=>!b.done).map(batch=>{let inspection=null;try{inspection=V5FarmCare.inspect(batch,settings,now)}catch{}return {batch,inspection}});
 const all=activities(),flags=V5Rematch.unlockFlags(V5Rematch.regionalUnlocks(regionData,p().checks||{},v.rematchRegions||{}));
 const rematches=V5Rematch.readyOpponents(all,v.activity||{},flags,{region:f.region,state:'all'},now).rows.map(row=>{
  const a=row.activity;
  let n=null;
  if(a.routeCheckpoint){const ref=V5Rematch.opponentReference(a,V5Routes,V5RouteTools);if(ref.target&&ref.area)n=T.resolve(ref.area.region,ref.area.name)}
  else n=T.resolve(a.region,a.location);
  return {...row,areaId:n?.id||null};
 });
 const rows=V5TimerSources.collectTimerSources({targetIndex:T,reports,crops,cropLinks:v.drafts.flyCropTargetsV5||{},rematches,now});
 if(typeof V5RockRevisit!=='undefined'){
 const rules=v.drafts.atlasRegionalAccessV5||{},access=V5TilePath.regionalAccess(rules.records||[],p().checks||{},rules.flyMaps||[]).status;
 rows.push(...V5RockRevisit.rockTimerRows({records:v.drafts.rockRevisitV5?.records||[],targetIndex:T,access,now}));
 }
 return rows.filter(x=>!x.node||x.node.region===f.region);
}
function sourcePanel(f,rows){
 if(typeof V5TimerSources==='undefined')return '';
 const used=new Set(f.activities.map(a=>a.sourceId).filter(Boolean)),eligible=rows.filter(x=>!x.reason&&x.node&&!used.has(x.sourceId)),blocked=rows.filter(x=>x.reason);
 const choices=[['','Choose recorded activity'],...eligible.map(x=>[x.sourceId,x.label+' · '+x.node.area])];
 return details('Add from existing activity timers','<p>Only current local reviewed records with exact area links are eligible. Activity duration and priority remain manual. Source timers are checked again when planning; an estimate is not live game confirmation.</p>'+
 '<form data-timed-trip="source">'+grid(select('sourceId','Recorded activity',choices,'')+nf('duration','Estimated activity duration (minutes)','',0,1440))+'<label class="check"><input type="checkbox" name="required">Required priority</label><button type="submit">Add recorded timer</button></form>'+
 '<p>'+eligible.length+' available to add · '+blocked.length+' blocked or unverified.</p>'+
 (blocked.length?'<details><summary>Why other records are excluded</summary>'+blocked.slice(0,40).map(x=>'<p>'+esc(x.label+' · '+x.reason)+'</p>').join('')+(blocked.length>40?'<p>First 40 exclusions shown.</p>':'')+'</details>':''),'timed-source-import');
}
function calculate(f,now,sources){
 const rules=V().drafts.atlasRegionalAccessV5||{},checks=p().checks||{},snap=V5TilePath.regionalAccess(rules.records||[],checks,rules.flyMaps||[]),context={checks,character:typeof state==='undefined'?undefined:state.current,storyReview:V().drafts.storyGateReviewV5,status:snap.status,zones:V().drafts.pathGraphV5?.zones||[],references:V5HMReference.entries,fieldAbilities:V5TilePath.fieldAbilities};
 const fly=V().drafts.flyApproachV5||{},departureAccess=fly.region===f.region&&fly.from===f.origin&&fly.departure==='yes'?true:undefined,landings=(fly.landings||[]).filter(x=>x.state==='yes'&&by.get(x.areaId)?.region===f.region).slice(0,12).map(x=>({areaId:x.areaId,unlocked:true}));
 const hasSources=f.activities.some(a=>a.sourceId),resolved=hasSources?V5TimerSources.resolveTimerActivities(f.activities,sources,now):{available:f.activities,excluded:[]};
 const sig=JSON.stringify([f,context.checks,context.status,context.zones,context.character,context.storyReview,departureAccess,landings,resolved,hasSources?now:null]);
 if(cache?.owner===V()&&cache.sig===sig)return cache.result;
 const engine=V5FlyAreaAdapter.buildFlyAreaPlanner({routes:V5Routes,graphApi:V5PathGraph,alternativesApi:V5RouteAlternatives,flyApi:V5FlyApproach,context});
 const result=resolved.available.length?V5TimedTrip.planTimedTrip({engine,originId:f.origin,activities:resolved.available,minutesPerTransition:f.minutesPerTransition,flyMinutes:f.flyMinutes,departureAccess,landings}):{visits:[],skipped:[],finish:0,requiredIncluded:0,requiredTotal:0,notice:'No current source windows eligible.'};
 result.skipped.push(...resolved.excluded.map(a=>({...a,node:by.get(a.areaId)||{area:'Unknown area'}})));result.requiredTotal+=resolved.excluded.filter(a=>a.required).length;
 result.complete=result.skipped.length===0;result.calculatedAt=now;cache={owner:V(),sig,result};return result;
}
function panel(){
 // Reuse a current snapshot for the picker and result; submit still rechecks eligibility.
 const f=draft(),now=Date.now(),sources=timerSources(f,now),opts=[['','Choose area'],...T.nodes.filter(n=>n.region===f.region).sort((a,b)=>a.area.localeCompare(b.area)).map(n=>[n.id,n.area])];
 let h='<p>All times are minutes after your planned departure, not live timers. Enter your own travel allowance, activity duration, earliest readiness and latest finish. Required activities take precedence over optional ones. No automatic healing, supply changes or game completion.</p>'+
 '<form data-timed-trip="region">'+select('region','Region',regions,f.region)+'<button type="submit">Set region</button></form>'+
 '<form data-timed-trip="add">'+grid(select('area','Exact activity area',opts,'')+field('label','Activity','','text','maxlength="120" required')+nf('duration','Activity duration (minutes)','',0,1440)+nf('ready','Earliest start after departure (minutes)',0,0,10080)+nf('deadline','Latest finish after departure (optional)','','0',10080,false))+'<label class="check"><input type="checkbox" name="required">Required priority</label><button type="submit">Add timed activity</button></form>'+
 sourcePanel(f,sources)+f.activities.map((a,i)=>'<div class="vrow"><div><b>'+esc(a.label+' · '+(by.get(a.areaId)?.area||'Unknown area'))+'</b><small>'+esc((a.required?'Required · ':'Optional · ')+fmt(a.duration)+' duration · '+(a.sourceId?'Linked timer — rechecked when planning':'ready '+fmt(a.ready)+' · deadline '+(a.deadline===null?'None':fmt(a.deadline))))+'</small></div><button type="button" data-timed-remove="'+i+'">Remove</button></div>').join('')+
 '<form data-timed-trip="plan">'+grid(select('origin','Starting area',opts,f.origin)+nf('minutesPerTransition','Estimated minutes per area transition',f.minutesPerTransition,.1,120)+nf('flyMinutes','Estimated initial Fly overhead (minutes)',f.flyMinutes,0,120))+'<button type="submit">Compare timed itineraries</button></form>'+
 '<p>Travel estimates are manually supplied, not measured. Only initial Fly may be used when separately confirmed in Walking &amp; Fly.</p>'+btn('go','Review Walking & Fly','Adventure|Walking & Fly');
 if(f.planned)try{
 const q=calculate(f,now,sources);h+='<h3>'+q.visits.length+' scheduled activities · '+q.skipped.length+' not scheduled</h3><p>'+q.requiredIncluded+'/'+q.requiredTotal+' required activities included · modeled finish '+fmt(q.finish)+' after departure.</p>'+ (f.activities.some(a=>a.sourceId)?'<p>Source windows evaluated for departure at '+esc(timeText(q.calculatedAt))+'. Recalculate before leaving; no live readiness guarantee.</p>':'')+'<p>'+esc(q.notice)+'</p>'+
 q.visits.map((v,i)=>'<details '+(i===0?'open':'')+'><summary>'+esc((i+1)+'. '+v.label+' · '+v.node.area)+'</summary><p>'+esc('Travel '+fmt(v.leg.minutes)+' · arrive '+fmt(v.arrive)+' · wait '+fmt(v.wait)+' · start '+fmt(v.start)+' · finish '+fmt(v.finish))+'</p>'+
 (v.leg.method==='fly'?'<p>Fly to '+esc(v.leg.start.area)+'</p>':'')+
 (v.sourceNotice?'<p>'+esc(v.sourceNotice)+'</p>':'')+v.leg.steps.map(s=>'<p>'+esc((by.get(s.from)?.area||'Unknown')+' → '+(by.get(s.to)?.area||'Unknown')+' · '+s.direction)+'</p>').join('')+'</details>').join('')+
 (q.skipped.length?'<h3>Not scheduled</h3>'+q.skipped.map(x=>'<div class="vrow"><div><b>'+esc(x.label+' · '+x.node.area)+'</b><small>'+esc((x.required?'Required · ':'Optional · ')+x.reason)+'</small></div></div>').join(''):'');
 }catch(err){h+='<p role="alert">'+esc(err.message)+'</p>'}
 return section(tab,'Plan activities around readiness and deadlines.')+card('Timed itinerary',h);
}
document.addEventListener('submit',e=>{
 const k=e.target.dataset.timedTrip;if(!k)return;e.preventDefault();
 try{const f=draft(),v=formData(e.target);
 if(k==='region'){if(!regions.includes(v.region))throw Error('Choose a region');if(v.region!==f.region){if(f.activities.length&&!confirm('Change region and clear this timed trip?'))return;Object.assign(f,{region:v.region,origin:'',activities:[],planned:false})}}
 else if(k==='add'){
 if(f.activities.length>=8||by.get(v.area)?.region!==f.region||typeof v.label!=='string'||!v.label.trim()||v.label.trim().length>120)throw Error('Choose an exact regional area and up to eight activities');
 const duration=number(v.duration,0,1440),ready=number(v.ready,0,10080),deadline=v.deadline===''?null:number(v.deadline,ready,10080);
 const id='activity-'+(f.nextId||1);f.nextId=(f.nextId||1)+1;f.activities.push({id,areaId:v.area,label:v.label.trim(),duration,ready,deadline,required:v.required===true});f.planned=false;
 }else if(k==='source'){
 if(f.activities.length>=8||f.activities.some(a=>a.sourceId===v.sourceId))throw Error('Trip limit or source already added');
 const row=timerSources(f,Date.now()).find(x=>x.sourceId===v.sourceId&&!x.reason&&x.node?.region===f.region);
 if(!row)throw Error('Recorded timer is no longer eligible; review source');
 const duration=number(v.duration,0,1440),id='activity-'+(f.nextId||1);f.nextId=(f.nextId||1)+1;
 f.activities.push({id,areaId:row.node.id,label:row.label,duration,ready:0,deadline:null,required:v.required===true,sourceId:row.sourceId});f.planned=false;
 }else if(k==='plan'){if(by.get(v.origin)?.region!==f.region||!f.activities.length)throw Error('Choose starting area and activities');const minutesPerTransition=number(v.minutesPerTransition,.1,120),flyMinutes=number(v.flyMinutes,0,120);Object.assign(f,{origin:v.origin,minutesPerTransition,flyMinutes,planned:true})}
 save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-timed-remove]');if(!b)return;const f=draft(),i=Number(b.dataset.timedRemove);if(Number.isInteger(i)&&i>=0&&i<f.activities.length){f.activities.splice(i,1);f.planned=false;save();rerender()}});
const previous=renderers['Multi-stop trips'];if(typeof previous==='function')renderers['Multi-stop trips']=()=>card('Plan around deadlines',btn('go','Open timed trips','Adventure|Timed trips')+'<p>Enter readiness windows and manual durations for time-sensitive activities.</p>')+previous();
moduleTabs.Adventure.push(tab);renderers[tab]=panel;
})();
