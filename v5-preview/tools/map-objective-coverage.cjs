'use strict';
// Offline audit: canonical source-listed records and existing resolver output.
// A map reference is not an in-game position, accessibility or walking-path verification.
const fs=require('node:fs'),path=require('node:path');
const A=require('../v5-route-tools.js'),{chamberItemTarget}=require('../v5-area-browser.js'),Q=require('../v5-map-npc-card.js'),{createReferenceIndex}=require('../beta-npc-references.cjs');
const readRoutes=source=>JSON.parse(source.trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const categories=['item','hidden','gift','reward','trainer','npc','derived-npc'];
const fields=['listed','excluded','sourceOnly','roomOrGroup','nativeReference','wikiMapTarget','wikiOnly','referenceUnavailable'];
const init=()=>Object.fromEntries(categories.map(c=>[c,Object.fromEntries(fields.map(f=>[f,0]))]));
function descriptorKind(d){
 if(!d)return 'sourceOnly';
 return d.sharedMembers||d.sharedGuideTarget||d.variantMembers||d.variantRef||d.kind==='rooms'||(!d.key&&d.expected!=='native-trainer')?'roomOrGroup':'nativeReference';
}
function audit(source){
 const rows=readRoutes(source),lookup=createReferenceIndex(source),regions={},totals=init(),areas=[],pending=[],seen=new Set();
 if(!Array.isArray(rows))throw Error('Expected canonical route array');
 for(const r of rows){
  if(!r?.id||!r.region||!r.name||seen.has(r.id))throw Error('Missing or duplicate canonical area: '+r?.id);
  seen.add(r.id);
  const parentRef=lookup(r.name,r.region),counts=init(),group=regions[r.region]??=init(),cards=A.npcInteractionCards(r);
  const records=[...(r.items||[]).map(x=>[x,x.kind==='hidden'?'hidden':x.kind==='gift'?'gift':x.kind==='reward'?'reward':'item','items']),...(r.trainers||[]).map(x=>[x,'trainer','trainers']),...(r.npcs||[]).map(x=>[x,'npc','npcs']),...cards.filter(x=>x.derived).map(x=>[x,'derived-npc','npcs'])];
  for(const [x,category,kind] of records){
   for(const c of [counts,group,totals])c[category].listed++;
   const key=JSON.stringify([r.id,kind,x.id]),derived=category==='derived-npc';
   const alias=kind==='items'?chamberItemTarget(r,x.id):null,mapArea=alias?.area||r.name,ref=alias?lookup(mapArea,r.region):parentRef;
   const canonical=Q.wikiMapRecord(r,key,r.region,r.name),record=ref&&Q.wikiMapRecord(ref,key,r.region,mapArea),eligible=derived?typeof x.source==='string'&&x.source.startsWith('https:'):!!canonical;
   const context=derived?!!ref&&ref.routeId===r.id&&ref.region===r.region&&ref.area===r.name:!!record;
   const guide=eligible&&context?Q.guideObjectiveDescriptor(ref,key):null,wiki=eligible&&record?Q.wikiMapDescriptor(ref,key,r.region,mapArea):null;
   const status=eligible?descriptorKind(guide||wiki):'excluded';
   for(const c of [counts,group,totals]){c[category][status]++;if(wiki)c[category].wikiMapTarget++;if(wiki&&!guide)c[category].wikiOnly++;if(eligible&&!context)c[category].referenceUnavailable++}
   if(status==='sourceOnly'||status==='excluded')pending.push({areaId:r.id,region:r.region,area:r.name,category,id:x.id,name:x.name,status,referenceUnavailable:eligible&&!context,source:x.source||r.source?.revision||r.source?.url||null});
  }
  areas.push({areaId:r.id,region:r.region,area:r.name,counts});
 }
 return {scope:'Committed source-listed records and current map resolver only; not a census of game content or verified player position/path. Wiki-only references do not establish Guide destinations or current battle stages.',areas:areas.length,totals,regions,areaCoverage:areas,pending};
}
if(require.main===module){
 const args=process.argv.slice(2);if(args.length>1||args.some(x=>x!=='--pending'&&x!=='--areas'))throw Error('Usage: node v5-preview/tools/map-objective-coverage.cjs [--areas | --pending]');
 const report=audit(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 if(args[0]!=='--pending')delete report.pending;if(args[0]!=='--areas')delete report.areaCoverage;
 console.log(JSON.stringify(report,null,2));
}
module.exports={audit,descriptorKind};
