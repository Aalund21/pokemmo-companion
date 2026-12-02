/* One rolling recovery point for complete normalized reference tables, shared across local trainers. */
const V5ReferenceRecovery=(function(C){
'use strict';
const kinds=['species','moves','items'],key='reference:recovery-v1',limit=64*1024*1024;
function validate(records){
 if(!records||typeof records!=='object'||Array.isArray(records)||Object.keys(records).some(k=>!kinds.includes(k)))throw Error('Invalid recovery tables');
 const out={};for(const k of kinds){const r=records[k];if(r==null){out[k]=null;continue}if(typeof r.importedAt!=='string'||!Number.isFinite(Date.parse(r.importedAt)))throw Error('Invalid reference import timestamp');
 C.reference(r.data,k);const seen=new Set();for(const row of r.data){if(seen.has(row.id))throw Error('Duplicate reference ID');seen.add(row.id)}
 out[k]={data:r.data,importedAt:r.importedAt}}
 return out;
}
function checkpoint(records,at){
 if(typeof at!=='string'||!Number.isFinite(Date.parse(at)))throw Error('Invalid recovery capture time');
 const data=validate(records);if(!kinds.some(k=>data[k]))return null;
 const result={schema:1,capturedAt:at,records:data};if(new TextEncoder().encode(JSON.stringify(result)).length>limit)throw Error('Reference recovery point exceeds 64 MB; export original files before updating');
 return result;
}
function checked(value){if(value==null)return null;if(value.schema!==1)throw Error('Unsupported recovery schema');if(!value.records||!kinds.every(k=>Object.hasOwn(value.records,k)))throw Error('Recovery file must explicitly include every reference table, including absent tables');const point=checkpoint(value.records,value.capturedAt);if(!point)throw Error('Empty recovery point');return point}
function prepare(current,changes,at){
 const previous=checkpoint(current,at),next={...validate(current)};
 for(const [k,data] of Object.entries(changes)){if(!kinds.includes(k))throw Error('Unexpected reference table');next[k]={data,importedAt:at}}
 validate(next);return {previous,next};
}
function restorePlan(current,saved,at){const previous=checkpoint(current,at),target=checked(saved);if(!target)throw Error('No recovery point available');return {previous,next:target.records}}
// Compare exact normalized table contents rather than trusting imported timestamps or record counts.
function sameReferences(a,b){return JSON.stringify(validate(a))===JSON.stringify(validate(b))}
function previewRestore(current,saved){
 const before=validate(current),target=checked(saved);if(!target)throw Error('No recovery point available');
 return {capturedAt:target.capturedAt,rows:kinds.map(kind=>{
  const a=before[kind],b=target.records[kind],old=new Map((a?.data||[]).map(x=>[x.id,x])),next=new Map((b?.data||[]).map(x=>[x.id,x]));
  let added=0,removed=0,modified=0;
  for(const [id,row] of next){if(!old.has(id))added++;else if(JSON.stringify(old.get(id))!==JSON.stringify(row))modified++}
  for(const id of old.keys())if(!next.has(id))removed++;
  return {kind,before:a?.data.length??null,after:b?.data.length??null,added,removed,modified,metadataChanged:(a?.importedAt??null)!==(b?.importedAt??null),action:!a&&!b?'absent':!b?'remove table':!a?'add table':added||removed||modified?'replace':'same records'};
 }),unchanged:sameReferences(before,target.records)};
}
function access(db,mode,{records={},profile,at=new Date().toISOString(),expected=null,external=null,expectedCurrent=null,expectedSaved=null}={}){

 return new Promise((resolve,reject)=>{
 const tx=db.transaction('data',mode==='read'?'readonly':'readwrite'),store=tx.objectStore('data'),current={},requests=[...kinds.map(k=>[k,store.get('reference:'+k)]),['saved',store.get(key)]];let count=0,point,error,result;
 const finish=()=>{try{
  const saved=mode==='write'&&!Object.keys(records).some(k=>kinds.includes(k))?null:checked(point);if(mode==='read'){result={saved,current:validate(current)};return}
  if(mode==='restore'||mode==='external'){
   if(mode==='restore'&&(!saved||saved.capturedAt!==expected))throw Error('Recovery point changed; refresh before restoring');
   if(!expectedCurrent||!sameReferences(current,expectedCurrent))throw Error('Active reference tables changed; refresh and review again');
   if(JSON.stringify(saved)!==JSON.stringify(expectedSaved))throw Error('Recovery point changed; refresh and review again');
   const target=mode==='external'?checked(external):saved;
   const plan=restorePlan(current,target,at);for(const k of kinds){if(plan.next[k])store.put(plan.next[k],'reference:'+k);else store.delete('reference:'+k)}
   if(plan.previous)store.put(plan.previous,key);else store.delete(key);result={saved:plan.previous};return;
  }
  if(mode!=='write')throw Error('Invalid recovery operation');
  const refs=Object.fromEntries(Object.entries(records).filter(([k])=>kinds.includes(k)));
  if(Object.keys(refs).length){const plan=prepare(current,refs,at);if(plan.previous)store.put(plan.previous,key);for(const k of Object.keys(refs))store.put(plan.next[k],'reference:'+k)}
  for(const [k,data] of Object.entries(records)){if(kinds.includes(k))continue;if(!['owned','encounters'].includes(k)||typeof profile!=='string'||!profile)throw Error('Invalid personal import scope');store.put({data,importedAt:at},JSON.stringify([profile,k]))}
  result={saved:Object.keys(refs).length?undefined:saved};
 }catch(e){error=e;tx.abort()}};
 for(const [k,r] of requests)r.onsuccess=()=>{if(k==='saved')point=r.result;else current[k]=r.result??null;if(++count===requests.length)finish()};
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||tx.error||Error('Reference transaction aborted'));tx.onerror=()=>reject(error||tx.error||Error('Reference transaction failed'));
 });
}
return {kinds,checkpoint,checked,prepare,restorePlan,sameReferences,previewRestore,read:db=>access(db,'read'),write:(db,records,profile,at)=>access(db,'write',{records,profile,at}),restore:(db,expected,at,expectedCurrent,expectedSaved)=>access(db,'restore',{expected,at,expectedCurrent,expectedSaved}),restoreFile:(db,external,expectedCurrent,expectedSaved,at)=>access(db,'external',{external,expectedCurrent,expectedSaved,at})};
})(typeof module!=='undefined'&&module.exports?require('./v5-core.js'):V5Core);
if(typeof module!=='undefined'&&module.exports)module.exports=V5ReferenceRecovery;
