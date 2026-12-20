'use strict';
// Gym-rematch evidence only. No time-, game-, or account-based inference.
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5GymRosterMatch=api;
})(globalThis,function(){
 const label=x=>typeof x==='string'?x.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase():'';
 // Explicit form aliases only: do not use base Rotom to certify the Frost form.
 const norm=x=>{const n=label(x);return ['rotom (frost)','rotom-frost','rotom frost'].includes(n)?'frost rotom':n};
 const regions=new Set(['Kanto','Johto','Hoenn','Sinnoh','Unova']);
 const token=x=>typeof x==='string'&&/^[a-z][a-z0-9:_-]{0,119}$/.test(x);
 function scopeKey(s){
  if(!regions.has(s?.region)||!token(s.areaId)||!s.areaId.startsWith(s.region.toLowerCase()+':')||!token(s.trainerId)||s.stage!=='gym-rematch')throw Error('Exact gym rematch scope required');
  return JSON.stringify([s.region,s.areaId,s.trainerId,s.stage]);
 }
 function index(catalog){
  if(catalog?.schemaVersion!==1||!Array.isArray(catalog.gyms)||catalog.gyms.length>100)throw Error('Invalid gym roster catalog');
  const out=new Map();
  for(const gym of catalog.gyms){
   const key=scopeKey(gym),seen=new Set();
   if(out.has(key)||!['partial','complete-reviewed'].includes(gym.coverage)||!Array.isArray(gym.variants)||gym.variants.length<1||gym.variants.length>100)throw Error('Invalid or duplicate gym roster group');
   if(gym.coverage==='complete-reviewed'&&(typeof gym.coverageSource!=='string'||!gym.coverageSource.startsWith('https://')))throw Error('Reviewed coverage needs a source');
   const variants=gym.variants.map(v=>{
    if(!token(v?.id)||seen.has(v.id)||!Array.isArray(v.species)||v.species.length!==6||typeof v.source!=='string'||!v.source.startsWith('https://'))throw Error('Invalid rematch roster variant');
    const names=v.species.map(norm);if(names.some(n=>!n||n.length>80)||new Set(names).size!==names.length)throw Error('Invalid or duplicate roster member');
    seen.add(v.id);return {id:v.id,species:v.species.slice(),names:new Set(names),source:v.source};
   });
   out.set(key,{coverage:gym.coverage,variants});
  }
  return out;
 }
 function matchFrom(lookup,scope,observed=[]){
  if(!Array.isArray(observed)||observed.length>100)throw Error('Expected observed opponent species in this battle only');
  // Repeated switch-ins do not count as new evidence. Treat all names as exact.
  const names=[...new Set(observed.map(norm).filter(Boolean))];
  const bucket=lookup().get(scopeKey(scope));
  if(!bucket)return {state:'no-reference',candidateIds:[],nextSpecies:[],rosters:[],canAutoSelect:false};
  const matching=bucket.variants.filter(v=>names.every(n=>v.names.has(n)));
  const candidates=ns=>ns.map(v=>({id:v.id,source:v.source,species:v.species.slice()}));
  const distinguishing=new Map();
  for(const v of matching)for(const species of v.species){
   const k=norm(species);if(names.includes(k))continue;
   if(!distinguishing.has(k))distinguishing.set(k,{species,matches:0});
   distinguishing.get(k).matches++;
  }
  const nextSpecies=[...distinguishing.values()].filter(x=>x.matches<matching.length).sort((a,b)=>a.matches-b.matches||a.species.localeCompare(b.species));
  const state=!names.length?'no-observations':matching.length===0?'no-known-match':matching.length>1?'ambiguous':bucket.coverage==='complete-reviewed'?'unique-reviewed-match':'only-documented-match';
  return {state,coverage:bucket.coverage,candidateIds:matching.map(v=>v.id),rosters:candidates(bucket.variants),nextSpecies,canAutoSelect:state==='unique-reviewed-match'};
 }
 function match(catalog,scope,observed){return matchFrom(()=>index(catalog),scope,observed);}
 // Use only for a fixed reference catalog. Observations and results remain per lookup.
 function createMatcher(catalog){
  let indexed;
  const lookup=()=>indexed??=index(catalog);
  return (scope,observed)=>matchFrom(lookup,scope,observed);
 }
 return {match,createMatcher};
});
