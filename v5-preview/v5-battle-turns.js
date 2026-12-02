/* Explicit turn boundaries for offline reviewed battle evidence. */
const V5BattleTurns=(function(){
'use strict';
const norm=x=>typeof x==='string'?x.normalize('NFKC').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' '):'';
function scope(x){const recordingRef=norm(x?.recordingRef),gameVersion=norm(x?.gameVersion);if(!recordingRef||recordingRef.length>100||!gameVersion||gameVersion.length>160)throw Error('Enter exact recording reference and game version');return {recordingRef,gameVersion}}
const same=(a,b)=>a?.recordingRef===b.recordingRef&&a?.gameVersion===b.gameVersion;
function turn(input){
 const w=scope(input),{number,start,end}=input,note=norm(input.note);
 if(input.confirmed!==true||!Number.isInteger(number)||number<1||number>999||!Number.isFinite(start)||start<0||!Number.isFinite(end)||end<=start||end-start>600||!note||note.length>500)throw Error('Confirm actual turn number, ordered boundaries (up to 600 seconds) and evidence note');
 return {...w,number,start,end,note,method:'Manually reviewed turn interval'};
}
function add(existing,input){
 if(!Array.isArray(existing)||existing.length>=300)throw Error('Maximum 300 retained turn intervals');
 const r=turn(input),rows=existing.filter(x=>same(x,r));
 if(rows.some(x=>x.number===r.number||x.start<r.end&&r.start<x.end||x.number<r.number&&x.start>=r.start||x.number>r.number&&x.start<=r.start))throw Error('Turn numbers must be unique, ordered and nonoverlapping within one recording and version');
 return r;
}
function build(input,turns,messages,stages,effects,observations,links,T){
 const w=scope(input);
 for(const [a,limit] of [[turns,300],[messages,300],[stages,500],[effects,500],[observations,5000],[links,100]])if(!Array.isArray(a)||a.length>limit)throw Error('Invalid turn review collection');
 const checked=[];for(const raw of turns.filter(x=>same(x,w)))checked.push(add(checked,{...raw,confirmed:raw.method==='Manually reviewed turn interval'}));
 const ordered=checked.sort((a,b)=>a.start-b.start),groups=ordered.map(r=>({...r,events:[],issues:[]})),unassigned=[],issues=[];
 const find=(start,end=start)=>groups.find(t=>start>=t.start&&start<t.end&&end<t.end);
 const attach=(event,turnHint=null)=>{
  const group=find(event.start,event.end);
  if(!group){unassigned.push({...event,reason:'Outside reviewed turn or spans a boundary/gap'});return}
  group.events.push(event);if(turnHint!==null&&turnHint!==group.number)group.issues.push('Recorded turn '+turnHint+' conflicts with reviewed interval '+group.number+' at '+event.start+' s');
 };
 for(const m of messages.filter(x=>same(x,w)&&x.method==='Manually confirmed visible battle message'))if(Number.isFinite(m.seconds)&&m.seconds>=0)attach({source:'message',start:m.seconds,end:m.seconds,label:m.text,kind:m.event?.kind||'unknown'});
 for(const [source,rows] of [['stage',stages],['effect',effects]])for(const e of rows.filter(x=>same(x,w)))if(Number.isFinite(e.seconds)&&e.seconds>=0)attach({source,start:e.seconds,end:e.seconds,label:[e.side,e.kind,e.label,e.stat,e.delta,e.effect,e.value].filter(x=>x!==null&&x!==undefined&&x!=='').join(' · '),kind:e.kind},source==='effect'?e.turn??null:null);
 for(const x of observations){const r=x.row,rec=r?.recording;if(!same(rec,w)||!Number.isFinite(rec.before)||!Number.isFinite(rec.after)||rec.before<0||rec.after<=rec.before)continue;
  const identity=JSON.stringify([x.segment,r.at,r.context,r.values,rec]),link=links.find(l=>l.identity===identity),v=r.values||{};
  let linked=false;if(link)try{const q=T.correlate({...rec,moveId:r.context.action.id,critical:r.context.action.critical,result:r.context.action.result,isolated:v.isolated===true},messages);const a=link.association;linked=q.candidate&&a?.method==='Manually reviewed temporal association'&&same(a,w)&&a.before===rec.before&&a.after===rec.after&&a.moveId===r.context.action.id&&JSON.stringify(q.matches.map(m=>({seconds:m.seconds,text:m.text,event:m.event})))===JSON.stringify(a.messages)}catch{}
  attach({source:'hp',start:rec.before,end:rec.after,label:[r.move,r.opponent,v.before+' → '+v.after+' / '+v.width+' px',linked?'Reviewed association':'Unlinked / stale association'].join(' · '),kind:'hp',linked,identity});
 }
 for(let i=0;i<groups.length;i++){const g=groups[i];g.events.sort((a,b)=>a.start-b.start||a.end-b.end);if(i&&g.number!==groups[i-1].number+1)issues.push('Missing reviewed turn numbers between '+groups[i-1].number+' and '+g.number);if(i&&g.start>groups[i-1].end)issues.push('Unreviewed recording gap '+groups[i-1].end+'–'+g.start+' s')}
 return {scope:w,groups,unassigned:unassigned.sort((a,b)=>a.start-b.start),issues,notice:'Reviewed intervals are half-open [start, end). HP intervals must fit entirely within one turn; boundary-spanning evidence is left unassigned. Displayed messages are not action counts. Equal timestamps do not establish action order. Missing turns and gaps are not inferred.'};
}
function inspect(report,number,stages,effects,messages,S,E){
 const t=report.groups.find(g=>g.number===number);if(!t)throw Error('Select reviewed turn');
 const w=report.scope,stage=S.reconstruct(stages.filter(x=>x.seconds<t.end),messages,w),effect=E.reconstruct(effects.filter(x=>x.seconds<t.end),w);
 const warnings=[...t.issues];if(stage.issues.length||effect.issues.length)warnings.push('Source reconstruction issues require review');
 const latest=(events,predicate)=>events.filter(e=>same(e,w)&&e.seconds<t.end&&predicate(e)).reduce((n,e)=>Math.max(n,e.seconds),-1);
 for(const side of ['player','opponent']){
  const stageIdentity=latest(stages,e=>e.side===side&&['checkpoint','switch','gap'].includes(e.kind)),effectIdentity=latest(effects,e=>(e.side===side||e.side==='all')&&['switch','gap'].includes(e.kind));
  const stageBreak=latest(stages,e=>e.side===side&&['switch','gap'].includes(e.kind));
  if(!stage.final[side].label||stage.final[side].label!==effect.state[side].label||stageIdentity<effectIdentity||effectIdentity<stageBreak)warnings.push(side+': independent stage and effect identities differ, are unknown or may be stale after a switch/gap');
 }
 if(report.issues.length)warnings.push('Turn review contains missing turn numbers or recording gaps; do not assume continuous coverage.');
 if(effect.lastTurn!==null&&effect.lastTurn>t.number)warnings.push('Effect clock exceeds reviewed turn number');
 if(effect.timing.some(x=>x.overdue))warnings.push('Expected expiry reached; verify actual effects');
 return {turn:number,stage:stage.final,effect:effect.state,clock:effect.lastTurn,timing:effect.timing,warnings,notice:'Independent source histories immediately before the end boundary; last-observed values, not a verified complete end-of-turn state. No calculation or progress changes.'};
}
return {scope,turn,add,build,inspect};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleTurns;
