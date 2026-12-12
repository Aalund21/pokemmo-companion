/* Offline evidence triage only. Never promotes historical leads to a runtime roster. */
'use strict';
function review(routes,rows){
 const results=[];
 for(const row of rows){
  const area=routes.filter(r=>r.id===row.areaId);
  const trainer=area.length===1?(area[0].trainers||[]).filter(t=>t.id===row.trainerId):[];
  let issues=[];
  if(area.length!==1||trainer.length!==1)issues.push('Exact identity missing or ambiguous');
  else {
   const t=trainer[0],team=Array.isArray(t.team)?t.team:[];
   if(t.name!==row.trainer||row.sourceName!==t.name)issues.push('Name conflict');
   if(!Array.isArray(row.composition)||!row.composition.length||row.composition.some(s=>typeof s!=='string'||!s.trim()))issues.push('Invalid composition');
   else if(team.length!==row.composition.length)issues.push('Slot count conflict');
   if(t.stageUnresolved||t.teamVariants?.length)issues.push('Stage or variant requires separate scope');
   if(JSON.stringify(team.map(p=>p.level??null))!==JSON.stringify(row.listedLevels))issues.push('Listed level snapshot changed');
   if((area[0].source?.revision??area[0].source?.url)!==row.sourceRosterRevision)issues.push('Source revision changed');
   if(Array.isArray(row.composition)){const bag=[...row.composition];for(const p of team){if(!p?.species)continue;const i=bag.indexOf(p.species);if(i<0){issues.push('Conflict with existing species');break;}bag.splice(i,1);}}
  }
  results.push({...row,issues,status:issues.length?'Needs conflict review':'Historical lead; verify current game',promotionAllowed:false});
 }
 return results;
}
module.exports={review};
