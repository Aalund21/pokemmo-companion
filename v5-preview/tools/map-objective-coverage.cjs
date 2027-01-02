'use strict';
// Offline audit: canonical source-listed records and existing resolver output.
// A map reference is not an in-game position, accessibility or walking-path verification.
const fs=require('node:fs'),path=require('node:path');
const A=require('../v5-route-tools.js'),{objectiveMapAreaTarget,npcLinkedRewardMapHref,compactTrainerRewards,trainerRewardMapHref}=require('../v5-area-browser.js'),Q=require('../v5-map-npc-card.js'),{createReferenceIndex}=require('../beta-npc-references.cjs');
const readRoutes=source=>JSON.parse(source.trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const categories=['item','hidden','gift','reward','trainer','npc','derived-npc'];
const fields=['listed','excluded','sourceOnly','roomOrGroup','nativeReference','wikiMapTarget','wikiOnly','referenceUnavailable'];
const init=()=>Object.fromEntries(categories.map(c=>[c,Object.fromEntries(fields.map(f=>[f,0]))]));
function descriptorKind(d){
 if(!d)return 'sourceOnly';
 return d.sharedMembers||d.sharedGuideTarget||d.variantMembers||d.variantRef||d.kind==='rooms'||(!d.key&&d.expected!=='native-trainer')?'roomOrGroup':'nativeReference';
}
// Explain why a record has no target, without inferring that it is absent from the game.
function pendingReason(row,category,status,context,ref){
 if(row.reportedUnavailable===true)return 'historical-or-unavailable';
 if(row.identityUnknown===true)return 'identity-unresolved';
 if(status==='excluded')return 'canonical-identity-excluded';
 if(!context)return 'reference-context-unavailable';
 if(row.availabilityDisputed===true)return 'availability-disputed';
 if(category==='derived-npc')return 'source-role-no-exact-actor';
 if(row.stageUnresolved===true)return 'battle-stage-unresolved';
 if(row.repeat)return 'repeatable-or-dynamic-reference';
 if(category==='reward')return 'reward-condition-no-exact-room';
 const links=[...(ref?.mapObjectiveItemLinks||[]).filter(x=>x.id===row.id),...Object.values(ref?.mapInteractionLinks||{}).filter(x=>x.trainerId===row.id||x.npcId===row.id||x.giftNpcAliasId===row.id||x.giftIds?.includes(row.id))];
 if(links.length>1)return 'multiple-original-candidates';
 if(links.length===1)return 'original-candidate-not-addressable';
 return row.floor?'floor-source-only':'source-location-only';
}
function audit(source){
 const rows=readRoutes(source),lookup=createReferenceIndex(source),regions={},totals=init(),areas=[],pending=[],pendingReasons={},seen=new Set();
 const derivedRewardMapAccess={rolesWithLink:0,rolesWithMapTarget:0,rewardLinks:0,rewardMapTargets:0},explicitRewardMapAccess={rolesWithLink:0,rolesWithMapTarget:0,rewardLinks:0,rewardMapTargets:0},trainerRewardMapAccess={rolesWithLink:0,rolesWithMapTarget:0,rewardLinks:0,rewardMapTargets:0};
 if(!Array.isArray(rows))throw Error('Expected canonical route array');
 for(const r of rows){
  if(!r?.id||!r.region||!r.name||seen.has(r.id))throw Error('Missing or duplicate canonical area: '+r?.id);
  seen.add(r.id);
  const parentRef=lookup(r.name,r.region),counts=init(),group=regions[r.region]??=init(),cards=A.npcInteractionCards(r);
  // Linked collectible navigation is counted separately from NPC identity.
  for(const n of cards){
   const access=n.derived?derivedRewardMapAccess:explicitRewardMapAccess;
   let links=0,targets=0;for(const i of n.linked){
    if(!npcLinkedRewardMapHref(rows,r,n,i,'https:'))continue;
    links++;const alias=objectiveMapAreaTarget(r,'items',i.id),mapArea=alias?.area||r.name,ref=alias?lookup(mapArea,r.region):parentRef;
    if(Q.wikiMapDescriptor(ref,i.key,r.region,mapArea))targets++;
   }
   if(links)access.rolesWithLink++;if(targets)access.rolesWithMapTarget++;
   access.rewardLinks+=links;access.rewardMapTargets+=targets;
  }
  for(const t of r.trainers||[]){
   let links=0,targets=0;for(const q of compactTrainerRewards(rows,r,t,A)){
    const href=trainerRewardMapHref(rows,r,t,q,A,'https:');if(!href)continue;links++;
    const p=new URL(href,'https://fixture.invalid').searchParams,ref=p.get('area')===r.name?parentRef:lookup(p.get('area'),r.region);
    if(Q.wikiMapDescriptor(ref,q.key,r.region,p.get('area')))targets++;
   }
   if(links)trainerRewardMapAccess.rolesWithLink++;if(targets)trainerRewardMapAccess.rolesWithMapTarget++;
   trainerRewardMapAccess.rewardLinks+=links;trainerRewardMapAccess.rewardMapTargets+=targets;
  }
  const records=[...(r.items||[]).map(x=>[x,x.kind==='hidden'?'hidden':x.kind==='gift'?'gift':x.kind==='reward'?'reward':'item','items']),...(r.trainers||[]).map(x=>[x,'trainer','trainers']),...(r.npcs||[]).map(x=>[x,'npc','npcs']),...cards.filter(x=>x.derived).map(x=>[x,'derived-npc','npcs'])];
  for(const [x,category,kind] of records){
   for(const c of [counts,group,totals])c[category].listed++;
   const key=JSON.stringify([r.id,kind,x.id]),derived=category==='derived-npc';
   const alias=objectiveMapAreaTarget(r,kind,x.id),mapArea=alias?.area||r.name,ref=alias?lookup(mapArea,r.region):parentRef;
   const canonical=Q.wikiMapRecord(r,key,r.region,r.name),record=ref&&Q.wikiMapRecord(ref,key,r.region,mapArea),eligible=derived?typeof x.source==='string'&&x.source.startsWith('https:'):!!canonical;
   const context=derived?!!ref&&ref.routeId===r.id&&ref.region===r.region&&ref.area===r.name:!!record;
   const guide=eligible&&context?Q.guideObjectiveDescriptor(ref,key):null,wiki=eligible&&record?Q.wikiMapDescriptor(ref,key,r.region,mapArea):null;
   const status=eligible?descriptorKind(guide||wiki):'excluded';
   for(const c of [counts,group,totals]){c[category][status]++;if(wiki)c[category].wikiMapTarget++;if(wiki&&!guide)c[category].wikiOnly++;if(eligible&&!context)c[category].referenceUnavailable++}
   if(status==='sourceOnly'||status==='excluded'){
    const reason=pendingReason(x,category,status,context,ref);pendingReasons[reason]=(pendingReasons[reason]||0)+1;
    pending.push({areaId:r.id,region:r.region,area:r.name,category,id:x.id,name:x.name,status,reason,referenceUnavailable:eligible&&!context,source:x.source||r.source?.revision||r.source?.url||null});
   }
  }
  areas.push({areaId:r.id,region:r.region,area:r.name,counts});
 }
 return {scope:'Committed source-listed records and current map resolver only; not a census of game content or verified player position/path. Wiki-only references do not establish Guide destinations or current battle stages.',areas:areas.length,totals,regions,derivedRewardMapAccess,explicitRewardMapAccess,trainerRewardMapAccess,areaCoverage:areas,pendingReasons,pending};
}
if(require.main===module){
 const args=process.argv.slice(2);if(args.length>1||args.some(x=>x!=='--pending'&&x!=='--areas'))throw Error('Usage: node v5-preview/tools/map-objective-coverage.cjs [--areas | --pending]');
 const report=audit(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 if(args[0]!=='--pending')delete report.pending;if(args[0]!=='--areas')delete report.areaCoverage;
 console.log(JSON.stringify(report,null,2));
}
module.exports={audit,descriptorKind};
