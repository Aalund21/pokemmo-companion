// Local pre-normalization audit. Existing V5Core.owned merges duplicate IDs and loses per-section raw attribute copies; examine original validated sections before deciding storage ownership. Counts only, never identify an authoritative section or import partial data. No raw IDs or extra fields in report. Caller supplies authorized original export and existing core parser. No file reads, writes or automatic routing.
export function inspectOwnedStorageOverlap(raw,core){
 const norm=core.owned(raw); // official shape and IV/EV validation first
 const categories=["pc","party","accountPC"],byId=new Map();
 for(const location of categories)for(const p of raw[location]){
   const list=byId.get(p.object_id)??[];
   list.push({location,signature:JSON.stringify([p.species_id,p.species_name,p.ivs,p.evs])});
   byId.set(p.object_id,list);
 }
 const pairs={"pc+party":0,"pc+accountPC":0,"party+accountPC":0,"pc+party+accountPC":0};
 let repeatWithinSection=0,crossSection=0,conflictingStats=0,ambiguousShared=0,uniquePersonal=0,uniqueAccount=0;
 for(const list of byId.values()){
   const locations=categories.filter(k=>list.some(r=>r.location===k));
   if(list.length>locations.length)repeatWithinSection++;
   if(locations.length>1){crossSection++;pairs[locations.join("+")]++;}
   if(new Set(list.map(r=>r.signature)).size>1)conflictingStats++;
   if(locations.includes("accountPC")&&locations.length>1)ambiguousShared++;
   if(locations.length===1&&list.length===1){if(locations[0]==="accountPC")uniqueAccount++;else uniquePersonal++;}
 }
 return {status:norm.duplicates?"ownership-review-required":"no-duplicate-membership",rawCounts:{...norm.rawCounts},uniqueRecords:byId.size,duplicateEntries:norm.duplicates,repeatWithinSection,crossSection,overlapPatterns:pairs,conflictingStats,ambiguousShared,uniquePersonal,uniqueAccount,mayRouteWithoutDuplicateReview:norm.duplicates===0,identitiesPublished:false,writes:false};
}
