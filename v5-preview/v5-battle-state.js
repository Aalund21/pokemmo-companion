/* Compare two independently reviewed histories with a retained battle observation. */
const V5BattleState=(function(){
'use strict';
const norm=x=>typeof x==='string'?x.normalize('NFKC').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' '):'';
const known=x=>x!==null&&x!==undefined&&x!==''&&String(x).toLowerCase()!=='unknown'&&!(Array.isArray(x)&&x[0]===-6&&x[1]===6);
function compare(row,association,stageEvents,effectEvents,messages,S,E){
 const w=row?.recording,c=row?.context;
 if(!w||!c?.attacker||!c?.defender||!c?.field||c.field.format!=='singles'||!Number.isFinite(w.before)||!Number.isFinite(w.after)||w.before<0||w.after<=w.before)throw Error('Require saved singles observation with structured recording interval');
 const scope=S.scope(w);
 if(norm(c.gameVersion)!==scope.gameVersion)throw Error('Observation version conflicts with recording');
 if(!association||association.method!=='Manually reviewed temporal association'||association.recordingRef!==scope.recordingRef||association.gameVersion!==scope.gameVersion||association.before!==w.before||association.after!==w.after||association.moveId!==c.action?.id||!norm(association.actor)||!norm(association.target))throw Error('Require a current reviewed message association identifying actor and target');
 const same=e=>e.recordingRef===scope.recordingRef&&e.gameVersion===scope.gameVersion,st=stageEvents.filter(same),ef=effectEvents.filter(same),before=e=>e.seconds<=w.before;
 const a=S.reconstruct(st.filter(before),messages,scope),b=E.reconstruct(ef,{...scope,until:w.before});
 const rows=[],warnings=[],suppression=[],intervalEvents=[...st.map(e=>({...e,source:'stages'})),...ef.map(e=>({...e,source:'effects'}))].filter(e=>e.seconds>=w.before&&e.seconds<=w.after).sort((a,b)=>a.seconds-b.seconds);
 if(intervalEvents.length)warnings.push('Reviewed state changes at or within HP endpoints; initial state may differ from state during the hit.');
 if(a.issues.length||b.issues.length)warnings.push('One or both source timelines contain reconstruction issues.');
 const overdue=b.timing.filter(t=>t.overdue);for(const t of overdue)warnings.push(t.label+': expected expiry turn '+t.firstInactiveTurn+' reached; verify actual state before replay.');
 const latest=(events,predicate)=>events.filter(e=>before(e)&&predicate(e)).reduce((n,e)=>Math.max(n,e.seconds),-1);
 function check(label,saved,observed,source,observedAt=null){
  let status;if(!known(observed)||!known(saved))status='unknown';else if(Array.isArray(observed)){status=observed[0]===observed[1]?(saved===observed[0]?'match':'conflict'):(saved>=observed[0]&&saved<=observed[1]?'range-compatible':'conflict')}else status=typeof saved==='string'&&typeof observed==='string'?norm(saved).toLowerCase()===norm(observed).toLowerCase()?'match':'conflict':saved===observed?'match':'conflict';
  rows.push({label,saved:saved??null,observed:observed??null,source,observedAt,status});
 }
 for(const [side,expected,mon] of [['player',norm(association.actor),c.attacker],['opponent',norm(association.target),c.defender]]){
  const stage=a.final[side],effect=b.state[side],sTime=latest(st,e=>e.side===side&&['checkpoint','switch','gap'].includes(e.kind)),eTime=latest(ef,e=>(e.side===side||e.side==='all')&&['switch','gap'].includes(e.kind));
  const stageIdentity=norm(stage.label)===expected&&sTime>=eTime, effectIdentity=norm(effect.label)===expected&&eTime>=latest(st,e=>e.side===side&&['switch','gap'].includes(e.kind));
  check(side+' stage identity',expected,stageIdentity?stage.label:null,'stat timeline',sTime<0?null:sTime);
  check(side+' effect identity',expected,effectIdentity?effect.label:null,'effect timeline',eTime<0?null:eTime);
  if(!stageIdentity||!effectIdentity)warnings.push(side+': identity or continuity not established across both histories; mismatched or stale individual values withheld.');
  for(const k of S.stats)check(side+' '+k+' stage',mon.stages?.[k],stageIdentity?stage.stages[k]:null,'stat timeline');
  for(const k of ['status','ability','item']){const r=effect[k];check(side+' '+k,mon[k],effectIdentity?r?.value:null,'last reviewed effect',effectIdentity?r?.observedAt??null:null)}
  const suppress=effectIdentity?effect.abilitySuppression:null;suppression.push({side,value:suppress?.value??'unknown',observedAt:suppress?.observedAt??null});if(suppress?.value==='suppressed')warnings.push(side+': last reviewed ability was suppressed; named ability alone is not an effective ability input.');
  const reflect=b.state.sideEffects[side].reflect,light=b.state.sideEffects[side].lightScreen,screen=['active','inactive'].includes(reflect.value)&&['active','inactive'].includes(light.value)?reflect.value==='active'?(light.value==='active'?'both':'reflect'):light.value==='active'?'light screen':'none':null;
  // Stage gaps also invalidate side conditions from earlier in the independent effects history.
  const gap=latest(st,e=>e.side===side&&e.kind==='gap'),fresh=reflect.observedAt!==null&&light.observedAt!==null&&Math.min(reflect.observedAt,light.observedAt)>gap;
  check(side+' screens',side==='player'?c.field.attackerScreen:c.field.opponentScreen,fresh?screen:null,'last reviewed side effects',fresh?Math.min(reflect.observedAt,light.observedAt):null);
 }
 const lastStageGap=latest(st,e=>e.kind==='gap'),freshField=r=>r?.observedAt!=null&&r.observedAt>lastStageGap;
 check('weather',c.field.weather,freshField(b.state.weather)?b.state.weather.value:null,'last reviewed field effect',freshField(b.state.weather)?b.state.weather.observedAt:null);
 const trick=b.state.fieldEffects.trickRoom;check('Trick Room',c.field.trickRoom,freshField(trick)?trick.value==='active'?'yes':trick.value==='inactive'?'no':null:null,'last reviewed field effect',freshField(trick)?trick.observedAt:null);
 const other=[...E.sideEffects.filter(k=>!['reflect','lightScreen'].includes(k)).flatMap(k=>['player','opponent'].map(side=>({label:side+' '+k,record:b.state.sideEffects[side][k]}))),...E.fieldEffects.filter(k=>k!=='trickRoom').map(k=>({label:k,record:b.state.fieldEffects[k]}))];
 for(const x of other)if(!freshField(x.record))x.record={value:'unknown',observedAt:null,observedTurn:null};
 if(other.some(x=>x.record.value==='active'))warnings.push('Additional last-observed effects require manual review; not all are modeled by the damage calculator.');
 if(other.some(x=>x.record.value==='unknown'))warnings.push('Some additional side/field effects are unknown.');
 const counts=Object.fromEntries(['match','conflict','unknown','range-compatible'].map(k=>[k,rows.filter(r=>r.status===k).length]));
 return {scope,before:w.before,after:w.after,rows,counts,warnings,intervalEvents,suppression,timing:b.timing,additionalEffects:other,stageIssues:a.issues,effectIssues:b.issues,notice:'Comparison of retained last-reviewed evidence at the before endpoint, not proof of continuous battle state. Matching values do not certify predictions; no saved observation or calculator input is changed.'};
}
// A disposable alternative replay. Never writes to saved evidence or changes rules.
function recalculate(row,association,stageEvents,effectEvents,messages,S,E,T,P,{confirmed=false}={}){
 const report=compare(row,association,stageEvents,effectEvents,messages,S,E),reasons=[];
 if(confirmed!==true)reasons.push('Confirm full interval, exact identities, known retained conditions and no unmodeled effects');
 if(report.intervalEvents.length)reasons.push('State changes at or inside interval require separately reviewed endpoints');
 if(report.stageIssues.length||report.effectIssues.length)reasons.push('Resolve source timeline reconstruction issues first');
 if(report.additionalEffects.some(x=>x.record.value==='active'))reasons.push('Additional active effects require separate supported modeling');
 if(report.timing.some(x=>x.overdue))reasons.push('Expected effect expiry reached; review actual expiry or current state before replay');
 if(report.suppression.some(x=>x.value==='suppressed'))reasons.push('Reviewed ability suppression is outside the supported replay model');
 if(['player','opponent'].some(side=>['stage','effect'].some(k=>report.rows.find(r=>r.label===side+' '+k+' identity')?.status!=='match')))reasons.push('Both active identities must be established in both timelines');
 const c=JSON.parse(JSON.stringify(row.context)),changes=[],retained=[];
 const byLabel=new Map(report.rows.map(r=>[r.label,r]));
 function apply(label,obj,key){
  const r=byLabel.get(label),v=r?.observed;
  if(!known(v)||Array.isArray(v)&&v[0]!==v[1]){retained.push({label,value:obj[key]??null,reason:'No exact reconstructed value; original retained only conditionally'});if(r?.status==='conflict')reasons.push(label+': original lies outside reconstructed range');return}
  const next=Array.isArray(v)?v[0]:v;
  if(obj[key]!==next){changes.push({label,before:obj[key]??null,after:next,source:r.source,observedAt:r.observedAt});obj[key]=next}
 }
 for(const [side,mon,screen] of [['player',c.attacker,'attackerScreen'],['opponent',c.defender,'opponentScreen']]){
  for(const k of S.stats)apply(side+' '+k+' stage',mon.stages,k);
  for(const k of ['status','ability','item'])apply(side+' '+k,mon,k);
  apply(side+' screens',c.field,screen);
 }
 apply('weather',c.field,'weather');apply('Trick Room',c.field,'trickRoom');
 if(!changes.length)reasons.push('No exact reviewed correction to replay');
 if(reasons.length)return {eligible:false,reasons,changes,retained,report,notice:'No alternative prediction calculated.'};
 const original=T.battleEvidenceReplay(row.context,row.values,P,{confirmed:true}),alternative=T.battleEvidenceReplay(c,row.values,P,{confirmed:true});
 return {eligible:alternative.eligible,reasons:alternative.reasons,original,alternative,changes,retained,report,notice:'Conditional alternative using exact reconstructed corrections and explicitly retained original conditions. Not a verified correction or calibration. Original evidence is unchanged; neither result is added to the discrepancy audit.'};
}
return {compare,recalculate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleState;
