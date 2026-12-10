/* Private, patch-scoped story opponent review; never edits bundled route references. */
const V5StoryOpponents=(function(){
'use strict';
const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().replace(/\s+/g,' '):'';
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
function scope(route,trainer,battle,starter,gameVersion){
 const version=norm(gameVersion),variants=battle?.teamVariants||[];
 if(trainer?.postStoryOnly===true||battle?.postStoryOnly===true)throw Error('Post-story opponent is not an initial storyline battle');
 if(!route?.id||!trainer?.id||battle?.id!==trainer.id||battle?.battleStageId!=='initial'||!version||version.length>160)throw Error('Select an initial storyline trainer battle and exact game version');
 if([trainer,battle].some(t=>t.battleGroup||t.battlePhases!=null&&(!Array.isArray(t.battlePhases)||t.battlePhases.length)||t.partnerTeam!=null&&(!Array.isArray(t.partnerTeam)||t.partnerTeam.length)))throw Error('Special battle requires phase- or partner-specific evidence scope');
 if(!Array.isArray(battle.team)||battle.team.length>6)throw Error('Unsupported source roster size');
 if(!Array.isArray(variants)||variants.some(v=>!v||typeof v!=='object'||!norm(v.starter)))throw Error('Invalid starter variant reference');
 const matches=variants.filter(v=>v.starter===starter);
 if(variants.length&&matches.length!==1)throw Error('Select one exact, unambiguous starter variant first');
 const variant=matches[0]??null;
 const validSlot=t=>t&&typeof t==='object'&&!Array.isArray(t)&&(t.species==null||typeof t.species==='string')&&(t.level==null||integer(t.level,1,100));
 const validTeam=team=>Array.isArray(team)&&team.length<=6&&Array.from(team).every(validSlot);
 if(!validTeam(battle.team))throw Error('Invalid source roster slot');
 if(variant&&variant.team!=null&&!validTeam(variant.team))throw Error('Invalid detailed starter roster');
 if(variant&&variant.species!=null&&(!Array.isArray(variant.species)||Array.from(variant.species).some(s=>s!=null&&typeof s!=='string')))throw Error('Invalid starter species summary');
 if(variant&&Array.isArray(variant.team)&&Array.isArray(variant.species)&&(variant.team.length!==variant.species.length||variant.team.some((t,i)=>(t.species??null)!==(variant.species[i]??null))))throw Error('Conflicting detailed and summary starter rosters');
 if(variant&&!Array.isArray(variant.team)&&(!Array.isArray(variant.species)||variant.species.length!==battle.team.length))throw Error('Starter roster size does not match the listed slot levels');
 const source=variant&&Array.isArray(variant.team)?variant.team.map(t=>({species:t.species??null,level:t.level??null})):battle.team.map((t,i)=>({species:variant?variant.species[i]??null:t.species??null,level:t.level??null}));
 return {routeId:route.id,trainerId:trainer.id,starter:variant?starter:null,gameVersion:version,source,stageUnresolved:trainer.stageUnresolved===true,sourceKey:JSON.stringify([route.source?.revision??route.source?.url??null,trainer.stageUnresolved===true,source])};
}
const key=w=>JSON.stringify([w.routeId,w.trainerId,w.starter,w.gameVersion,w.sourceKey]);
function capture(w,input,species,moves){
 if(!w||input.confirmed!==true||!integer(input.slot,0,w.source.length-1)||!norm(input.evidence)||norm(input.evidence).length>200||!norm(input.note)||norm(input.note).length>500)throw Error('Confirm exact storyline encounter, slot and evidence');
 const spec=species.filter(x=>x.id===input.speciesId);
 if(spec.length!==1||!integer(input.level,1,100))throw Error('Choose observed species and level');
 const optional=(v,max)=>{if(v==null||v==='')return null;const x=norm(v);if(!x||x.length>max)throw Error('Invalid optional evidence text');return x};
 const vector=(v,min,max)=>{if(v==null)return null;if(!Array.isArray(v)||v.length!==6||Array.from(v).some(n=>n!==null&&!integer(n,min,max)))throw Error('Invalid six-stat vector');return v.map(n=>n??null)};
 const stats=vector(input.stats,1,9999),iv=vector(input.iv,0,31),ev=vector(input.ev,0,252),nature=optional(input.nature,60),statSource=optional(input.statSource,200);
 if(ev&&ev.reduce((s,x)=>s+(x??0),0)>510)throw Error('EV total exceeds 510');
 if((stats||iv||ev||nature)&&!statSource)throw Error('Independently documented source required for numerical stats, IVs, EVs or nature');
 const moveIds=input.moveIds??[];
 if(!Array.isArray(moveIds)||moveIds.length>4||new Set(moveIds).size!==moveIds.length||Array.from(moveIds).some(id=>moves.filter(m=>m.id===id).length!==1))throw Error('Choose up to four independently observed move IDs');
 return {schema:1,scopeKey:key(w),routeId:w.routeId,trainerId:w.trainerId,starter:w.starter,gameVersion:w.gameVersion,sourceKey:w.sourceKey,slot:input.slot,speciesId:spec[0].id,species:spec[0].name,level:input.level,stats,iv,ev,nature,statSource,ability:optional(input.ability,120),item:optional(input.item,120),moveIds:[...moveIds],evidence:norm(input.evidence),note:norm(input.note),method:'Manually reviewed storyline opponent'};
}
function roster(w,records,species,moves){
 if(!Array.isArray(records)||records.length>500)throw Error('Invalid opponent review collection');
 const issues=[];const valid=records.filter((r,index)=>{if(r&&typeof r==='object'&&!Array.isArray(r))return true;issues.push({index,reason:'Malformed reviewed record'});return false;});
 const matching=valid.filter(r=>r.scopeKey===key(w));
 for(const r of matching)if(!integer(r.slot,0,w.source.length-1))issues.push({slot:r.slot,reason:'Reviewed record has an invalid roster slot'});
 const rows=w.source.map((source,slot)=>{
 const hits=matching.filter(r=>r.slot===slot);let reviewed=null;
 if(hits.length>1)issues.push({slot,reason:'Multiple reviewed records for one slot'});
 else if(hits.length===1)try{const r=hits[0],q=capture(w,{...r,confirmed:r.method==='Manually reviewed storyline opponent'},species,moves);if(JSON.stringify(q)!==JSON.stringify(r))throw Error('Review or reference changed');reviewed=r}catch(e){issues.push({slot,reason:e.message})}
 return {slot,source,reviewed,effective:reviewed?{species:reviewed.species,level:reviewed.level}:w.stageUnresolved?{species:null,level:null}:source,sourceConflict:!!reviewed&&(source.species!==null&&norm(source.species).toLowerCase()!==norm(reviewed.species).toLowerCase()||source.level!==null&&source.level!==reviewed.level),status:reviewed?'Reviewed storyline roster slot':w.stageUnresolved?'Unassigned source stage; storyline roster unknown':'Source listing only; not independently verified'};
 });
 return {rows,issues,stale:valid.filter(r=>r.routeId===w.routeId&&r.trainerId===w.trainerId&&r.starter===w.starter&&r.scopeKey!==key(w)).length,notice:'Reviewed entries are private and patch/variant/source-specific. No unknown opponent data is inferred; conflicting source listings are retained separately.'};
}
function planner(w,battle,records,species,moves,owned,P,T,opts={}){
 const q=roster(w,records,species,moves);
 // Effective slots have already passed patch/identity review; unknown source-stage slots stay blank.
 const reviewedBattle={...battle,team:q.rows.map(r=>r.effective),teamVariants:[],stageUnresolved:false};
 const counters=T.ownedTrainerCounters(reviewedBattle,'',owned,species,moves,P,{...opts,scenario:false});
 return {...q,counters,notice:'Story roster preview uses reviewed slots where available and otherwise the source listing. Counters are based on known moves and species typing, not guaranteed damage, opposing attacks or victory.'};
}
function references(row,candidate,hit,report,gameVersion,R){
 if(!row?.speciesId||!integer(row.level,1,100)||!integer(candidate?.speciesId,1,1000000)||!integer(candidate.level,1,100)||!hit?.id||!norm(gameVersion))return [];
 return R.related(report,{gameVersion,attackerSpecies:candidate.speciesId,attackerLevel:candidate.level,defenderSpecies:row.speciesId,defenderLevel:row.level,moveId:hit.id,attackStat:candidate.attackStat??null,buildRef:candidate.buildRef??''});
}
function promoteRecording(w,route,trainer,observation,observations,records,species,moves,R,input){
 if(!w||w.stageUnresolved||w.routeId!==route?.id||w.trainerId!==trainer?.id||input?.confirmed!==true||norm(input.recordingVersion)!==w.gameVersion)throw Error('Confirm the exact recorded game version and initial battle context');
 if(!observation||!observations.some(x=>JSON.stringify(x)===JSON.stringify(observation)))throw Error('Recording observation is no longer available');
 const rebuilt=R.rosterObservation({...observation,confirmed:true},[route],species);
 if(JSON.stringify(rebuilt)!==JSON.stringify(observation)||observation.stage!=='initial'||(observation.starter||null)!==w.starter||!integer(observation.slot,1,w.source.length)||!integer(observation.level,1,100))throw Error('Review exact starter, observed level and verified roster position first');
 const reviewed=R.rosterObservationReview(route,trainer,observations).find(x=>{const {reviewStatus,...original}=x;return JSON.stringify(original)===JSON.stringify(observation)});
 if(!reviewed||!['Candidate to resolve missing slot','Supports listed slot'].includes(reviewed.reviewStatus))throw Error('Uncertain or conflicting recording evidence cannot be promoted');
 if(records.some(x=>x.scopeKey===key(w)&&x.slot===observation.slot-1))throw Error('A reviewed slot already exists; inspect it before replacing any data');
 const evidence='Recording '+observation.sessionId+' @ '+observation.seconds.toFixed(2)+'s';
 return capture(w,{confirmed:true,slot:observation.slot-1,speciesId:observation.speciesId,level:observation.level,evidence,note:observation.evidence,moveIds:[]},species,moves);
}

return {scope,key,capture,roster,planner,references,promoteRecording};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5StoryOpponents;
