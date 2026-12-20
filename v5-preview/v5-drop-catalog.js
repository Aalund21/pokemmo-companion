(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5DropCatalog=factory();})(globalThis,function catalogFactory(){
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const aliases={"grn apricorn":"green apricorn","blk apricorn":"black apricorn","pnk apricorn":"pink apricorn","wht apricorn":"white apricorn","blu apricorn":"blue apricorn","ylw apricorn":"yellow apricorn"};
 const itemKey=x=>{const key=norm(x);return aliases[key]||key;};
 const apricornRule=Object.freeze({
  cadence:"1 in-game day between harvests",
  eligibility:"Visit a healing center before harvesting. An elapsed day alone does not confirm harvest eligibility.",
  source:"https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/&do=findComment&comment=2239504"
 });
 const otherReviewedTrees=new Set(["johto:route-30/pink-apricorn","johto:violet-city/yellow-apricorn"]);
 function hasApricornRule(area,item){
  return area.region==="Johto"&&/^johto:/.test(area.id)&&/^(green|black|pink|white|blue|yellow|red) apricorn$/.test(itemKey(item.name))&&
   (item.repeat==="Daily"||otherReviewedTrees.has(area.id+"/"+item.id));
 }
 const node=(r,a)=>JSON.stringify([norm(r),norm(a)]);
 const shared={"unova:castelia-city":{prefix:"studio-",id:"studio-choice",kind:"Daily shared choice"},"unova:driftveil-drawbridge":{prefix:"shadow-",id:"shadow-pool",kind:"Random flying shadow"},"sinnoh:route-221":{prefix:"",id:"level-house-rotation",kind:"Daily rotating reward"},"hoenn:pacifidlog-town":{prefix:"",id:"friendship-weekly",kind:"Weekly friendship reward"}};
 function build(routes,leads=[]){
  const result=[],seen=new Set(),areaIndex=new Map();
  function add(row){const k=JSON.stringify([row.resourceId,itemKey(row.item)]);if(seen.has(k))return;seen.add(k);result.push(row);}
  for(const a of routes){
   const source=a.source?.revision||a.source?.url;
   if(!a.id||!a.region||!a.name||!source)continue;
   const base={areaId:a.id,region:a.region,area:a.name,node:node(a.region,a.name),source,probability:null,cooldown:null,readyAfter:null,itemsPerSuccess:null};
   const indexKey=node(a.region,a.name);areaIndex.set(indexKey,areaIndex.has(indexKey)?null:base);
   for(const p of a.randomRewardPools||[]){
    if(!p.id||!p.kind)continue;
    for(const i of p.items||[])if(i.name)add({...base,resourceId:JSON.stringify([a.id,"pool",p.id]),item:i.name,method:p.kind,cadence:p.cadence||"Unknown",requires:Array.isArray(p.requires)?[...p.requires]:null,reportedRate:typeof i.rate==="number"&&Number.isFinite(i.rate)&&i.rate>=0&&i.rate<=100?i.rate:null,status:"listed-pool",location:"",note:"Pool percentage, if present, has an unresolved denominator. Not an unconditional per-attempt rate."});
   }
   for(const i of a.items||[]){
    if(!i.id||!i.name)continue;
    const harvestRule=hasApricornRule(a,i)?apricornRule:null;
    if(!harvestRule&&(typeof i.repeat!=="string"||!i.repeat.trim()))continue;
    const group=shared[a.id],grouped=group&&i.id.startsWith(group.prefix)&&(group.prefix||/shared|rotate|reward cycle|friendship/i.test([i.note,i.location].join(" ")));
    const exchange=/^exchange$/i.test(i.repeat?.trim()||"");
    add({...base,resourceId:JSON.stringify([a.id,grouped?"shared":"repeat",grouped?group.id:i.id]),item:i.name,method:exchange?"Exchange":grouped?group.kind:/apricorn/i.test(i.name)?"Apricorn tree":"Repeatable item",cadence:harvestRule?.cadence??i.repeat,...(harvestRule?{harvestRule}:{}),requires:Array.isArray(i.requires)?[...i.requires]:null,reportedRate:null,status:exchange?"exchange-only":"listed-repeatable",location:i.location||"",note:i.note||"",listedQuantity:Number.isSafeInteger(i.quantity)&&i.quantity>0?i.quantity:null});
   }
  }
  for(const l of leads){if(!l.item||!l.source||!l.region||!l.area)continue;const a=areaIndex.get(node(l.region,l.area));const base=a||{areaId:null,region:l.region,area:l.area,node:null,probability:null,cooldown:null,readyAfter:null,itemsPerSuccess:null};add({...base,source:l.source,resourceId:JSON.stringify([a?.areaId??[l.region,l.area],"lead",l.method,l.species||""]),item:l.item,method:l.method,species:l.species||"",unit:l.unit||null,cadence:"Unknown",requires:null,reportedRate:null,status:a?"community-lead":"unlinked-lead",location:"",note:l.note||"Community-listed acquisition lead; verify current conditions."});}
  return result.sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area)||a.method.localeCompare(b.method)||a.item.localeCompare(b.item));
 }
 function search(rows,{region,item,area,method,species=""}={}){
  const itemQuery=itemKey(item),areaQuery=norm(area),methodQuery=norm(method),speciesQuery=species.toLowerCase();
  return rows.filter(row=>(!region||row.region===region)
   &&(!item||itemKey(row.item).includes(itemQuery))
   &&(!area||norm(row.area).includes(areaQuery))
   &&(!method||norm(row.method).includes(methodQuery))
   &&(!speciesQuery||String(row.species||"").toLowerCase().includes(speciesQuery)))
   .map(row=>({...row,requires:row.requires&&[...row.requires]}));
 }
 function canDraft(row){return Boolean(row?.node&&row.status!=="exchange-only"&&!/\b(?:event|raid|phenomenon|mission)\b/i.test(String(row.method||""))&&!/\b(?:event|raid|phenomenon|mission)\b/i.test(String(row.cadence||"")));}
 function draft(row,target,selected=[]){
  if(!row||row.status==="exchange-only")throw Error("Exchange costs and eligibility require a separate plan");
  if(!row.node)throw Error("Area is not linked to canonical route data");
  if(!canDraft(row))throw Error("Event, mission, raid or phenomenon reference needs a separate reviewed availability plan");
  if(itemKey(row.item)!==itemKey(target))throw Error("Choose an exact target item before adding a resource");
  if(selected.some(s=>s.resourceId===row.resourceId))throw Error("This shared resource is already selected");
  return {resourceId:row.resourceId,node:row.node,label:row.method+" — "+row.item+(row.species?" ("+row.species+")":""),readyAfter:null,cooldown:null,probability:null,itemsPerSuccess:null,requires:row.requires&&[...row.requires],...(row.harvestRule?{harvestRule:row.harvestRule}:{})};
 }
 return {build,search,draft,itemKey,canDraft};
});
