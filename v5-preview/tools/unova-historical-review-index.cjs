/* Offline review index. No runtime data changes, no network, no promotion. */
'use strict';
const review=require('./historical-roster-review.cjs').review;
const bag=x=>JSON.stringify([...x].sort());
function build(routes,sidecars){
 const [historic,near,early,mid,...additional]=sidecars;
 const candidates=new Set(sidecars.map(x=>x.candidate));
 if(candidates.size!==1||![...candidates][0])throw Error('Evidence snapshots differ');
 const find=(areaId,trainerId)=>{const r=routes.filter(x=>x.id===areaId);const t=r.length===1?r[0].trainers.filter(x=>x.id===trainerId):[];return {r:r[0],t:t.length===1?t[0]:null}};
 const evidence=[];
 for(const x of historic.route7.trainers){const areaId=historic.route7.areaId,{r,t}=find(areaId,x.trainerId);
 // Original sidecar has no per-row level snapshot: report that limitation rather than certifying one retrospectively.
 evidence.push({areaId,trainerId:x.trainerId,trainer:x.name,sourceName:x.name,composition:x.speciesComposition,listedLevels:t?.team.map(p=>p.level??null),sourceRosterRevision:r?.source?.revision??r?.source?.url,source:historic.sources.story,sidecar:'route7',limitations:['Original level/revision snapshot unavailable'],listedSlots:x.listedSlots});}
 for(const x of near.rows)evidence.push({...x,trainer:x.name,composition:x.speciesComposition,source:near.sources.story,sidecar:'route8-moor'});
 for(const [s,label] of [[early,'early'],[mid,'middle'],...additional.map((s,i)=>[s,'additional-'+(i+1)])])for(const x of s.rows)evidence.push({...x,source:x.source??s.source??s.sources.story,sidecar:label});
 const groups=new Map();
 for(const x of review(routes,evidence)){
  const key=JSON.stringify([x.areaId,x.trainerId]),items=groups.get(key)||[];
  if(x.listedSlots!=null&&x.composition?.length!==x.listedSlots)x.issues.push('Original listed slot count conflict');
  items.push(x);groups.set(key,items);
 }
 const rows=[];
 for(const [key,items] of groups){
  const first=items[0],issues=[...new Set(items.flatMap(x=>x.issues))],limits=[...new Set(items.flatMap(x=>x.limitations||[]))];
  const distinct=new Set(items.map(x=>Array.isArray(x.composition)?bag(x.composition):'invalid'));
  if(distinct.size>1)issues.push('Conflicting historical compositions');
  const {t}=find(first.areaId,first.trainerId);
  const missing=(t?.team||[]).filter(p=>typeof p.species!=='string'||!p.species.trim()).length;
  rows.push({areaId:first.areaId,trainerId:first.trainerId,trainer:first.trainer,missingSpecies:missing,evidence:items.map(x=>({source:x.source,sidecar:x.sidecar,composition:x.composition,sourceName:x.sourceName})),issues,limitations:limits,status:issues.length?'Conflict':limits.length?'Historical lead, limited snapshot':'Historical lead',promotionAllowed:false});
 }
 const byKey=new Map(rows.map(x=>[JSON.stringify([x.areaId,x.trainerId]),x])),areas=[];
 for(const r of routes.filter(x=>x.region==='Unova')){
  let counts={areaId:r.id,area:r.name,trainers:r.trainers.length,unnamedGenericSlots:0,matchingHistoricalSlots:0,conflictedSlots:0,limitedSnapshotSlots:0,noIndexedLeadSlots:0};
  for(const t of r.trainers){const missing=(t.team||[]).filter(p=>typeof p.species!=='string'||!p.species.trim()).length;counts.unnamedGenericSlots+=missing;const lead=byKey.get(JSON.stringify([r.id,t.id]));if(!lead)counts.noIndexedLeadSlots+=missing;else if(lead.issues.length)counts.conflictedSlots+=missing;else if(lead.limitations.length)counts.limitedSnapshotSlots+=missing;else counts.matchingHistoricalSlots+=missing;}
  areas.push(counts);
 }
 const sum=k=>areas.reduce((n,x)=>n+x[k],0);
 return {candidate:[...candidates][0],rows,areas,summary:{indexedIdentities:rows.length,conflictedIdentities:rows.filter(x=>x.issues.length).length,limitedSnapshotIdentities:rows.filter(x=>!x.issues.length&&x.limitations.length).length,unnamedGenericSlots:sum('unnamedGenericSlots'),matchingHistoricalSlots:sum('matchingHistoricalSlots'),limitedSnapshotSlots:sum('limitedSnapshotSlots'),conflictedSlots:sum('conflictedSlots'),noIndexedLeadSlots:sum('noIndexedLeadSlots')},unassigned:{celestialTower:historic.celestialTower.trainers.length,plasmaGroups:mid.unassignedGruntGroups.map(x=>({areaId:x.areaId,compositions:x.historicalTeams.length})),coldStorage:early.unmappedHistoricalColdStorageGrunts.length},notice:'Generic initial source slots only; variant rosters not counted separately. Historical leads never constitute verified roster data. Structured sidecars only, including explicitly migrated limited-snapshot leads.'};
}
module.exports={build};
if(require.main===module){
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),root=path.join(__dirname,'..');
 const names=['UNOVA-HISTORICAL-TRAINER-LEADS.json','UNOVA-ROUTE8-MOOR-EVIDENCE.json','UNOVA-EARLY-ROSTER-LEADS.json','UNOVA-MID-STORY-ROSTER-LEADS.json','UNOVA-CASTELIA-DRIFTVEIL-LEADS.json','UNOVA-EARLY-LATE-INDEXED-LEADS.json','UNOVA-LEAGUE-APPROACH-LEADS.json'];
 const routes=vm.runInNewContext(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8')+'\nV5Routes;');
 console.log(JSON.stringify(build(routes,names.map(n=>JSON.parse(fs.readFileSync(path.join(root,'reference',n),'utf8')))),null,2));
}
