// Read-only source audit of reported reusable berry plots. No source is an authoritative current full-game count. Existing owner-reviewed Mistralton layout is retained; conflicting sources are not silently reconciled. Caller supplies private scoped registry and explicitly reviewed available IDs. No automatic registration, access inference or coordinate generation.
export function farmPlotCapacityReference(){
 const sources={
 route:{label:"Farbarbalu community planting route (2022-era)",url:"https://forums.pokemmo.com/index.php?%2Fprofile%2F444282-farbarbalu%2F=&%2Fprofile%2F444282-farbarbalu%2Fcontent%2F=&type=forums_topic_post",accessed:"2026-12-02"},
 guide:{label:"PikaMMO berry guide",url:"https://www.pikammo.fr/Pokemmo/en/money/berries",accessed:"2026-12-02"},
 leppa:{label:"2026 Leppa guide",url:"https://pokemmo.wiki/guides/pokemmo-berry-farming",accessed:"2026-12-02"},
 local:{label:"Existing owner-reviewed Mistralton layout",path:"v5-preview/v5-plot-review.js",revision:"6fe63180f20afa078d087b19f94ee04b82179db6"}
 };
 const regions=[
 {region:"Unova",working:156,alternative:158,status:"source-conflict",locations:[{location:"Mistralton City",working:72,alternative:77,status:"owner-reviewed-layout",sources:["route","guide","leppa","local"]},{location:"Abundant Shrine",working:84,alternative:36,status:"source-conflict",sources:["route","guide","leppa"]}],sources:["route","guide","leppa"]},
 {region:"Hoenn",working:33,alternative:33,status:"total-agrees-location-conflict",locations:[{location:"Route 104",working:11,alternative:9,status:"source-conflict",sources:["route","guide"]},{location:"Route 120",working:10,alternative:12,status:"source-conflict",sources:["route","guide"]},{location:"Route 123",working:12,alternative:12,status:"community-agreement",sources:["route","guide"]}],sources:["route","guide"]},
 {region:"Sinnoh",working:102,alternative:98,status:"source-conflict-location-audit-needed",locations:[],sources:["route","guide"]},
 {region:"Kanto",working:null,alternative:null,status:"no-reusable-plots-established",locations:[],sources:["route","guide"]},
 {region:"Johto",working:null,alternative:null,status:"no-reusable-plots-established",locations:[],sources:["route","guide"]}
 ];
 const sum=k=>regions.reduce((a,r)=>a+(r[k]??0),0);
 return {sources,regions,workingReportedTotal:sum("working"),alternativeReportedTotal:sum("alternative"),completeVerifiedTotal:null,notes:["Reported totals cover listed regions; unknown regions are not verified zero.","Alternative Unova guide also reports Lentimas Town 18, Floccesy Ranch 12 and Striaton City 15; not adopted because route evidence conflicts.","Sinnoh route-level counts remain unresolved; no synthetic plot identities generated.","Capacity references never establish player access, plot vacancy or map coordinates."]};
}
export function compareRegisteredFarmPlots(plots,policy){
 const ref=farmPlotCapacityReference();
 const key=s=>typeof s==="string"&&s.trim().length>0&&s.length<=128;
 const norm=s=>s.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
 if(!Array.isArray(plots)||plots.length>1000||!key(policy?.scope)||policy.registryScope!==policy.scope||!Array.isArray(policy.confirmedAvailableIds))throw TypeError("Review the current character plot registry");
 const regionMap=new Map(ref.regions.map(r=>[norm(r.region),r.region]));
 const seenIds=new Set(),seenPositions=new Set(),rows=[],rejected=[];
 const available=new Set(policy.confirmedAvailableIds);
 for(const p of plots){
   if(!p||![p.id,p.region,p.location,p.patch,p.position].every(key)||!regionMap.has(norm(p.region))){rejected.push("invalid-plot");continue;}
   const region=regionMap.get(norm(p.region)),location=norm(p.location),identity=JSON.stringify([region,location,norm(p.patch),norm(p.position)]);
   if(seenIds.has(p.id)||seenPositions.has(identity)){rejected.push("duplicate-plot");continue;}
   seenIds.add(p.id);seenPositions.add(identity);
   rows.push({id:p.id,region,location,available:policy.availabilityReviewed===true&&available.has(p.id)});
 }
 // Duplicate registry entries invalidate availability claims, rather than choosing which duplicate is real.
 const countsTrusted=rejected.length===0;
 const unknownAvailable=[...available].filter(id=>!seenIds.has(id)).length;
 const byRegion=ref.regions.map(r=>{
   const entries=rows.filter(x=>x.region===r.region),registered=entries.length;
   const locations=r.locations.map(l=>{const count=entries.filter(p=>p.location===norm(l.location)).length;return {...l,registered:count,deltaFromWorking:count-l.working};});
   return {region:r.region,working:r.working,alternative:r.alternative,registered,confirmedAvailable:countsTrusted&&policy.availabilityReviewed===true&&unknownAvailable===0?entries.filter(p=>p.available).length:null,deltaFromWorking:r.working===null?null:registered-r.working,locations};
 });
 const totalAvailable=countsTrusted&&policy.availabilityReviewed===true&&unknownAvailable===0?rows.filter(p=>p.available).length:null;
 return {workingReportedTotal:ref.workingReportedTotal,completeVerifiedTotal:null,registeredTotal:rows.length,confirmedAvailableTotal:totalAvailable,regions:byRegion,rejected,unknownAvailable,countsTrusted,autoRegister:false};
}
