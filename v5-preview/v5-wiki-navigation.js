(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.V5WikiNavigation=api;})(globalThis,function(){
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const unique=(routes,id)=>{const rows=routes.filter(r=>r.id===id);return rows.length===1?rows[0]:null;};
 const source="https://forums.pokemmo.com/index.php?/topic/69442-money-guide-npc-re-match-guide/&do=findComment&comment=1395773";
 function destination(routes,id,floor=""){
  const row=unique(routes,id);if(!row||!row.region||!row.name)return null;
  if(routes.filter(r=>norm(r.region)===norm(row.region)&&norm(r.name)===norm(row.name)).length!==1)return null;
  const names=new Set((row.connections||[]).map(c=>norm(c.name)));
  const approaches=routes.filter(r=>r.region===row.region&&/^route\s+\d+$/i.test(r.name)&&names.has(norm(r.name))&&unique(routes,r.id)&&routes.filter(x=>x.region===r.region&&norm(x.name)===norm(r.name)).length===1).map(r=>({id:r.id,name:r.name}));
  const incoming=routes.filter(r=>r.region===row.region&&unique(routes,r.id)&&routes.filter(x=>x.region===r.region&&norm(x.name)===norm(r.name)).length===1).flatMap(r=>(r.connections||[]).filter(c=>norm(c.name)===norm(row.name)&&r.id!==id).map(c=>({id:r.id,name:r.name,direction:c.direction||"Connection",requires:Array.isArray(c.requires)?c.requires.slice():null,unreviewed:c.requires==null||c.requirementsUnknown===true})));
  const feederApproaches=approaches.flatMap(a=>routes.filter(r=>r.region===row.region&&r.id!==id&&r.id!==a.id&&unique(routes,r.id)&&routes.filter(x=>x.region===r.region&&norm(x.name)===norm(r.name)).length===1).flatMap(r=>(r.connections||[]).filter(c=>norm(c.name)===norm(a.name)).map(c=>({fromId:r.id,from:r.name,viaId:a.id,via:a.name,direction:c.direction||"Connection",requires:Array.isArray(c.requires)?c.requires.slice():null,unreviewed:c.requires==null||c.requirementsUnknown===true}))));
  const fly=id==="unova:shopping-mall-nine"&&approaches.some(x=>x.id==="unova:route-9")&&unique(routes,"unova:opelucid-city")?{id:"unova:opelucid-city",name:"Opelucid City",source,unlockNote:"Unova: documented acquisition is after Clay’s fifth gym badge and the Bianca battle in Driftveil City. Confirm actual field-use permission and a usable Fly Pokémon or permitted substitute; acquisition alone is not proof.",unlockSource:"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480302",steps:["Fly to Opelucid City if currently in Unova and Fly is usable there.","Head west into Route 9.","Use the north entrance to Shopping Mall Nine; verify current passage access."]}:null;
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
  const by=new Map();
  for(const m of maps){const ids=[m.candidateEvidence?.routeId,m.visualReference?.routeId].filter(x=>x!=null);if(!ids.length||ids.some(x=>x!==ids[0]))continue;
   const row=unique(routes,ids[0]);if(!row||row.region!==m.region||routes.filter(x=>norm(x.region)===norm(row.region)&&norm(x.name)===norm(row.name)).length!==1)continue;
   const nodeId=key(row.region,row.name),item=by.get(nodeId)||{nodeId,id:row.id,region:row.region,name:row.name,unlocked:false};
   // Only an explicit map unlock establishes a landing candidate; no city-name guessing.
   if(snapshot?.flyMaps?.includes(m.id))item.unlocked=true;
   by.set(nodeId,item);
  }
  return [...by.values()].filter(x=>x.unlocked);
 }
 return {destination,atlasMatches,flyReview,landingAreas};
});
