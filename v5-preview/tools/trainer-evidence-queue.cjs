/* Offline reviewer tool. Reports gaps only; never modifies route data or game files. */
'use strict';
function build(routes,reference){
 const byArea=new Map(),required=new Map(),unmapped=[],rows=[],issues=[];
 for(const r of routes){if(byArea.has(r.id))throw Error('Duplicate area '+r.id);byArea.set(r.id,r);}
 for(const o of reference.objectives||[]){
  if(o.classification!=='mandatory'||!['battle','battle-all'].includes(o.kind))continue;
  const route=byArea.get(o.areaId),targets=(o.targets||[]).filter(t=>t[0]==='trainers');
  const evidence=(o.sourceIds||[]).map(id=>reference.sources?.[id]?.url).filter(Boolean);
  if(!targets.length)unmapped.push({objectiveId:o.id,areaId:o.areaId,reason:'No exact trainer target',evidence,note:o.note});
  for(const [,id] of targets){
   if(!route||(route.trainers||[]).filter(t=>t.id===id).length!==1){unmapped.push({objectiveId:o.id,areaId:o.areaId,trainerId:id,reason:'Missing or ambiguous trainer target',evidence,note:o.note});continue;}
   const key=JSON.stringify([route.id,id]),entry=required.get(key)||[];
   entry.push({objectiveId:o.id,evidence});required.set(key,entry);
  }
 }
 for(const route of routes){
  const seen=new Set();
  for(const t of route.trainers||[]){
   if(seen.has(t.id)){issues.push({areaId:route.id,trainerId:t.id,reason:'Duplicate trainer ID'});continue;}seen.add(t.id);
   const variants=t.teamVariants||[],keys=required.get(JSON.stringify([route.id,t.id]))||[];
   const starterCounts=new Map();for(const v of variants)starterCounts.set(v.starter,(starterCounts.get(v.starter)||0)+1);
   for(const v of variants.length?variants:[null]){
    const team=v?.team??(v?Array.isArray(v.species)&&v.species.length===(t.team||[]).length?v.species.map((species,i)=>({species,level:t.team[i]?.level})):null:t.team);
    const ambiguous=!!v&&starterCounts.get(v.starter)!==1;
    const valid=Array.isArray(team)&&team.length>0&&team.length<=6&&!ambiguous;
    const slots=valid?team.map((p,i)=>({slot:i+1,listedLevel:p?.level??null,speciesMissing:!p?.species,levelMissing:!Number.isInteger(p?.level)||p.level<1||p.level>100})).filter(p=>p.speciesMissing||p.levelMissing):[];
    const stageUnresolved=t.stageUnresolved===true;
    if(valid&&!slots.length&&!stageUnresolved)continue;
    rows.push({areaId:route.id,region:route.region,area:route.name,trainerId:t.id,trainer:t.name,starter:v?.starter??null,floor:t.floor||null,source:route.source?.revision||route.source?.url||null,classification:keys.length?'source-listed mandatory':'not classified here',objectives:keys,stageUnresolved,rosterUnresolved:!valid,slots,review:'Confirm exact encounter and initial story stage; record species, levels, and battle order. Never infer from mainline games.'});
   }
  }
 }
 rows.sort((a,b)=>Number(!a.objectives.length)-Number(!b.objectives.length)||a.region.localeCompare(b.region)||a.areaId.localeCompare(b.areaId)||a.trainerId.localeCompare(b.trainerId)||String(a.starter).localeCompare(String(b.starter)));
 return {rows,unmapped,issues,summary:{contexts:rows.length,mandatoryContexts:rows.filter(r=>r.objectives.length).length,missingSpeciesSlots:rows.reduce((n,r)=>n+r.slots.filter(s=>s.speciesMissing).length,0),unmappedMandatory:unmapped.length}};
}
module.exports={build};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),dir=path.join(__dirname,'..');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(dir,'v5-route-data.js'),'utf8')+'\nV5Routes;');
 const ref=JSON.parse(fs.readFileSync(path.join(dir,'reference','challenge-reference.json'),'utf8'));
 const result=build(routes,ref);
 console.log(JSON.stringify(process.argv.includes('--all')?result:{...result,rows:result.rows.filter(r=>r.objectives.length)},null,2));
}
