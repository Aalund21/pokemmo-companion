// Reviewed offline partition adapter for existing V5Core.owned output. Refuses duplicates and ambiguous storage instead of assuming accountPC/party ownership. Only known normalized fields are projected; extra fields and battleBox require separate review. Caller must establish actual export ownership, completeness, freshness and digest; no reads or writes, no progress inference.
export function partitionOwnedExport(normalized){
 const fail=reason=>({status:"hold",reason,parts:[],writes:false});
 if(!normalized||!Array.isArray(normalized.records)||normalized.records.length>50000||!normalized.rawCounts||!Number.isSafeInteger(normalized.duplicates)||normalized.duplicates!==0)return fail("duplicate-or-incomplete-owned-records");
 const categories=["pc","party","accountPC"],counts={pc:0,party:0,accountPC:0},seen=new Set(),character=[],account=[];
 for(const r of normalized.records){
   if(!r||typeof r.object_id!=="string"||!r.object_id||seen.has(r.object_id)||!Array.isArray(r.locations)||r.locations.length!==1||!categories.includes(r.location)||r.locations[0]!==r.location||!Number.isSafeInteger(r.species_id)||r.species_id<1||!Array.isArray(r.iv)||r.iv.length!==6||!r.iv.every(x=>Number.isInteger(x)&&x>=0&&x<=31)||!Array.isArray(r.ev)||r.ev.length!==6||!r.ev.every(x=>Number.isInteger(x)&&x>=0&&x<=252)||r.ev.reduce((a,b)=>a+b,0)>510)return fail("ambiguous-storage-membership");
   seen.add(r.object_id);counts[r.location]++;
   const projected={object_id:r.object_id,species_id:r.species_id,species_name:r.species_name,iv:[...r.iv],ev:[...r.ev],location:r.location};
   (r.location==="accountPC"?account:character).push(projected);
 }
 if(categories.some(k=>!Number.isSafeInteger(normalized.rawCounts[k])||normalized.rawCounts[k]!==counts[k]))return fail("storage-count-mismatch");
 return {status:"partitioned",parts:[{kind:"owned-character",records:character},{kind:"owned-account",records:account}],battleBoxRequiresReview:Object.keys(normalized.battleBox??{}).length>0,identityInferred:false,boxMembershipInferred:false,pokedexProgressInferred:false,storyProgressInferred:false,writes:false};
}
