'use strict';
// Region entry references are anchored to a known native exit, not a destination's geography.
function buildRegionAccess(data,matrix='0'){
 const rows=data.matrices?.[matrix]||[],cells=new Map(),ambiguous=new Set(),mapped=new Set(rows.map(r=>r.location)),directory=new Map((data.zoneDirectory||[]).map(z=>[z.zone,z])),zones=new Map([...directory].map(([id,z])=>[id,z.name]));
 for(const r of rows){const key=r.x+','+r.y;if(cells.has(key)&&cells.get(key).location!==r.location)ambiguous.add(key);cells.set(key,r)}
 const matrixMatches=w=>w.matrix==null||String(w.matrix)===String(matrix);
 const owners=new Map();for(const [zone,entry] of directory){for(const row of entry.regional||[]){if(!Array.isArray(row)||String(row[0])!==String(matrix)||!Number.isInteger(row[1])||!Number.isInteger(row[2]))continue;const key=row[1]+','+row[2];if(!owners.has(key))owners.set(key,new Set());owners.get(key).add(zone)}}
 const outgoing=new Map(),roots=[];
 for(const [key,w] of Object.entries(data.nativeWarps?.records||{})){
  if(!zones.has(w.zone)||!zones.get(w.target_zone))continue;
  if(w.reciprocal===true&&matrixMatches(w)){if(!outgoing.has(w.zone))outgoing.set(w.zone,[]);outgoing.get(w.zone).push({key,to:w.target_zone,conditional:!!w.conditional})}
  if(String(w.matrix)!==String(matrix)||!Array.isArray(w.anchor)||w.anchor.length!==4||!w.anchor.every(Number.isInteger))continue;
  const [cx,cy,tx,ty]=w.anchor,cell=cells.get(cx+','+cy);
  const owner=owners.get(cx+','+cy);
  if(!cell||!cell.location||ambiguous.has(cx+','+cy)||owner&&(owner.size!==1||!owner.has(w.zone))||tx<0||tx>31||ty<0||ty>31||mapped.has(zones.get(w.target_zone)))continue;
  // Source-zone coordinates are stronger evidence than a display-name alias.
  // Do not use a coincident interior or a different outdoor zone as an entrance.
  const source=directory.get(w.zone),regional=source?.regional;
  if(Array.isArray(regional)&&regional.length){
   if(!regional.some(r=>Array.isArray(r)&&String(r[0])===String(matrix)&&r[1]===cx&&r[2]===cy))continue;
  }else if(!cell.location||source?.name!==cell.location)continue;
  roots.push({zone:w.target_zone,sourceZone:w.zone,source:cell.location,x:cx+(tx+.5)/32,y:cy+(ty+.5)/32,trail:[key],reciprocal:w.reciprocal===true,conditionalCount:Number(!!w.conditional)});
 }
 // Up to two intermediate warp records; never infer a walking path between them.
 const best=new Map(),candidates=[];
 const queue=roots.sort((a,b)=>Number(b.reciprocal)-Number(a.reciprocal)||a.trail[0].localeCompare(b.trail[0]));
 for(let i=0;i<queue.length;i++){
  const a=queue[i],name=zones.get(a.zone);if(!name||mapped.has(name))continue;
  const score=a.conditionalCount*20+(a.reciprocal?0:10)+a.trail.length;
  // Preserve shorter alternatives even when a longer path has fewer conditional steps.
  const state=JSON.stringify([a.zone,a.trail.length,a.reciprocal]);
  const prior=best.get(state),tie=a.trail.join(',');if(prior&&(prior.score<score||prior.score===score&&prior.tie<=tie))continue;best.set(state,{score,tie});
  candidates.push({...a,name,score});
  if(a.reciprocal&&a.trail.length<3)for(const w of outgoing.get(a.zone)||[]){if(!a.trail.includes(w.key)&&!mapped.has(zones.get(w.to)))queue.push({...a,zone:w.to,trail:[...a.trail,w.key],conditionalCount:a.conditionalCount+Number(w.conditional)})}
 }
 const byName=new Map();for(const a of candidates.sort((a,b)=>a.score-b.score||a.trail.join(',').localeCompare(b.trail.join(','))))if(!byName.has(a.name))byName.set(a.name,a);
 return [...byName.values()].map(({name,zone,sourceZone,source,x,y,trail,reciprocal,conditionalCount})=>({name,zone,sourceZone,source,x,y,trail,reciprocal,...(conditionalCount?{conditional:true}:{}),kind:trail.length===1?'native entrance':'native transition chain'})).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
}
module.exports={buildRegionAccess};
