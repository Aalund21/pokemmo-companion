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
  const trainers=route.trainers||[],counts=new Map(),seen=new Set();
  for(const t of trainers)counts.set(t.id,(counts.get(t.id)||0)+1);
  const name=x=>typeof x==='string'&&x.trim().length>0;
  const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const teamShape=x=>Array.isArray(x)&&x.length>0&&x.length<=6&&Array.from(x).every(record);
  const summaryShape=x=>Array.isArray(x)&&x.length>0&&x.length<=6&&Array.from(x).every(s=>s==null||typeof s==='string');
  for(const t of trainers){
   if(counts.get(t.id)>1){if(!seen.has(t.id))issues.push({areaId:route.id,trainerId:t.id,reason:'Duplicate trainer ID'});seen.add(t.id);continue;}
   const raw=t.teamVariants??[],variants=Array.isArray(raw)?raw:[],keys=required.get(JSON.stringify([route.id,t.id]))||[];
   const invalidVariantList=!Array.isArray(raw)||Array.from(variants).some(v=>!record(v)||!name(v.starter));
   const starterCounts=new Map();for(const v of variants)if(record(v))starterCounts.set(v.starter,(starterCounts.get(v.starter)||0)+1);
   for(const v of variants.length?Array.from(variants):[null]){
    let team=null,reason=null;
    if(invalidVariantList)reason='Malformed starter variant reference';
    else if(v&&starterCounts.get(v.starter)!==1)reason='Ambiguous starter variant';
    else if(v&&v.team!=null){
     if(!teamShape(v.team))reason='Invalid detailed starter roster';
     else if(v.species!=null&&(!summaryShape(v.species)||v.species.length!==v.team.length||v.team.some((slot,i)=>(slot.species??null)!==(v.species[i]??null))))reason='Conflicting detailed and summary starter rosters';
     else team=v.team;
    }else if(v){
     if(!teamShape(t.team)||!summaryShape(v.species)||v.species.length!==t.team.length)reason='Starter summary does not match listed slots';
     else team=v.species.map((species,i)=>({species,level:t.team[i].level}));
    }else if(!teamShape(t.team))reason='Invalid or empty source roster';
    else team=t.team;
    const valid=teamShape(team);
    const slots=valid?team.map((p,i)=>({slot:i+1,listedLevel:p.level??null,speciesMissing:!name(p.species),levelMissing:!Number.isInteger(p.level)||p.level<1||p.level>100})).filter(p=>p.speciesMissing||p.levelMissing):[];
    const stageUnresolved=t.stageUnresolved===true;
    if(valid&&!slots.length&&!stageUnresolved)continue;
    rows.push({areaId:route.id,region:route.region,area:route.name,trainerId:t.id,trainer:t.name,starter:name(v?.starter)?v.starter:null,floor:t.floor||null,source:route.source?.revision||route.source?.url||null,classification:keys.length?'source-listed mandatory':'not classified here',objectives:keys,stageUnresolved,rosterUnresolved:!valid,rosterIssue:reason,slots,review:'Confirm exact encounter and initial story stage; record species, levels, and battle order. Never infer from mainline games.'});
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
