'use strict';
// Read only the bundled factual reference data. The original ROM is never read by the hosted service.
const links=require('./beta-npc-native-links.cjs');
function createReferenceIndex(source){
 const start=source.indexOf('const V5Routes=['),end=source.lastIndexOf('];');
 if(start<0||end<start)throw Error('Invalid route references');
 const routes=JSON.parse(source.slice(start+'const V5Routes='.length,end+1)).filter(r=>r.region==='Unova');
 const byName=new Map();
 for(const route of routes){if(byName.has(route.name))byName.set(route.name,null);else byName.set(route.name,route)}
 return name=>{
  const link=Object.hasOwn(links,name)?links[name]:null;
  const route=link?routes.find(r=>r.id===link.routeId):byName.get(name==='Shopping Mall'?'Shopping Mall Nine':name);
  if(!route)return null;
  const trainers=Array.isArray(route.trainers)?route.trainers:[];
  const matches={};
  for(const [script,id] of Object.entries(link?.trainers||{})){const rows=trainers.filter(t=>t.id===id);if(rows.length===1)matches[script]=id}
  const ids=new Set((route.npcs||[]).flatMap(n=>n.itemIds||[]));
  return {area:route.name,routeId:route.id,source:route.source,trainers,scriptLinks:matches,npcs:route.npcs||[],gifts:(route.items||[]).filter(i=>ids.has(i.id)||i.kind==='gift'),shops:route.shopReferences||[],trades:route.exchangeReferences||[],randomRewards:route.randomRewardPools||[]};
 };
}
module.exports={createReferenceIndex};
