(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.V5WikiNavigation=api;})(globalThis,function(){
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 // Per-operation indexes keep canonical identity checks consistent without caching mutable routes.
 function countPair(index,region,name){
  let names=index.get(region);
  if(!names)index.set(region,names=new Map());
  names.set(name,(names.get(name)||0)+1);
 }
 const pairCount=(index,region,name)=>index.get(region)?.get(name)||0;
 function routeIndex(routes){
  const ids=new Map(),normalized=new Map(),sameRegion=new Map(),raw=new Map();
  routes.forEach(row=>{
   const {id,region,name}=row;
   // NaN never matches itself under the original strict equality checks.
   if(id===id)ids.set(id,ids.has(id)?null:row);
   const n=norm(name);
   countPair(normalized,norm(region),n);
   if(region===region){
    countPair(sameRegion,region,n);
    if(name===name)countPair(raw,region,name);
   }
  });
  return {
   unique:id=>ids.get(id)||null,
   normalizedUnique:row=>pairCount(normalized,norm(row.region),norm(row.name))===1,
   sameRegionUnique:row=>pairCount(sameRegion,row.region,norm(row.name))===1,
   rawUnique:row=>pairCount(raw,row.region,row.name)===1
  };
 }
 function canonicalLandingChoices(routes,region,key){
  const index=routeIndex(routes);
  return routes.filter(r=>r.region===region&&index.unique(r.id)&&index.rawUnique(r)).map(r=>[key(r.region,r.name),r.name]);
 }
 const source="https://forums.pokemmo.com/index.php?/topic/69442-money-guide-npc-re-match-guide/&do=findComment&comment=1395773";
 function destination(routes,id,floor=""){
  const index=routeIndex(routes),row=index.unique(id);if(!row||!row.region||!row.name)return null;
  if(!index.normalizedUnique(row))return null;
  const names=new Set((row.connections||[]).filter(c=>c.referenceOnly!==true).map(c=>norm(c.name)));
  const canonical=routes.filter(r=>r.region===row.region&&index.unique(r.id)&&index.sameRegionUnique(r));
  const approaches=canonical.filter(r=>/^route\s+\d+$/i.test(r.name)&&names.has(norm(r.name))).map(r=>({id:r.id,name:r.name}));
  const incoming=canonical.flatMap(r=>(r.connections||[]).filter(c=>c.referenceOnly!==true&&norm(c.name)===norm(row.name)&&r.id!==id).map(c=>({id:r.id,name:r.name,direction:c.direction||"Connection",requires:Array.isArray(c.requires)?c.requires.slice():null,unreviewed:c.requires==null||c.requirementsUnknown===true})));
  const feederApproaches=approaches.flatMap(a=>canonical.filter(r=>r.id!==id&&r.id!==a.id).flatMap(r=>(r.connections||[]).filter(c=>c.referenceOnly!==true&&norm(c.name)===norm(a.name)).map(c=>({fromId:r.id,from:r.name,viaId:a.id,via:a.name,direction:c.direction||"Connection",requires:Array.isArray(c.requires)?c.requires.slice():null,unreviewed:c.requires==null||c.requirementsUnknown===true}))));
  const fly=id==="unova:shopping-mall-nine"&&approaches.some(x=>x.id==="unova:route-9")&&index.unique("unova:opelucid-city")?{id:"unova:opelucid-city",name:"Opelucid City",source,unlockNote:"Unova: documented acquisition is after Clay’s fifth gym badge and the Bianca battle in Driftveil City. Confirm actual field-use permission and a usable Fly Pokémon or permitted substitute; acquisition alone is not proof.",unlockSource:"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480302",steps:["Fly to Opelucid City if currently in Unova and Fly is usable there.","Head west into Route 9.","Use the north entrance to Shopping Mall Nine; verify current passage access."]}:null;
  return {id:row.id,region:row.region,name:row.name,floor:typeof floor==="string"?floor.trim().slice(0,60):"",approaches,incoming,feederApproaches,fly};
 }
 function atlasMatches(maps,d){
  if(!d)return [];
  return maps.filter(m=>m.region===d.region&&(!d.floor||norm(m.floor)===norm(d.floor))&&
    [m.candidateEvidence?.routeId,m.visualReference?.routeId].some(x=>x===d.id)&&
    [m.candidateEvidence?.routeId,m.visualReference?.routeId].every(x=>x==null||x===d.id));
 }
 function flyReview(maps,d,snapshot){
  if(!d?.fly)return {status:"no-reference"};
  const matches=atlasMatches(maps,{id:d.fly.id,region:d.region,floor:""});
  const permission=snapshot?.status?.find(x=>x.region===d.region&&norm(x.ability)==="fly");
  const unlocked=matches.filter(m=>snapshot?.flyMaps?.includes(m.id));
  return {status:permission?.available===true&&unlocked.length===1?"recorded-permission-and-destination":"review-required",permission:permission?.available===true,unlocked:unlocked.length===1};
 }
 function landingAreas(routes,maps,snapshot,key){
  const by=new Map(),index=routeIndex(routes);
  for(const m of maps){const ids=[m.candidateEvidence?.routeId,m.visualReference?.routeId].filter(x=>x!=null);if(!ids.length||ids.some(x=>x!==ids[0]))continue;
   const row=index.unique(ids[0]);if(!row||row.region!==m.region||!index.normalizedUnique(row))continue;
   const nodeId=key(row.region,row.name),item=by.get(nodeId)||{nodeId,id:row.id,region:row.region,name:row.name,unlocked:false};
   // Only an explicit map unlock establishes a landing candidate; no city-name guessing.
   if(snapshot?.flyMaps?.includes(m.id))item.unlocked=true;
   by.set(nodeId,item);
  }
  return [...by.values()].filter(x=>x.unlocked);
 }
 return {destination,atlasMatches,flyReview,landingAreas,canonicalLandingChoices};
});
