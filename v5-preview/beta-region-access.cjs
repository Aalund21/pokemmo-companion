'use strict';
// Region entry references are anchored to a known native exit, not a destination's geography.
function buildRegionAccess(data,matrix='0'){
 const rows=data.matrices?.[matrix]||[],cells=new Map(rows.map(r=>[r.x+','+r.y,r])),mapped=new Set(rows.map(r=>r.location)),zones=new Map((data.zoneDirectory||[]).map(z=>[z.zone,z.name]));
 const outgoing=new Map(),roots=[];
 for(const [key,w] of Object.entries(data.nativeWarps?.records||{})){
  if(!zones.has(w.zone)||!zones.get(w.target_zone))continue;
  if(w.reciprocal===true){if(!outgoing.has(w.zone))outgoing.set(w.zone,[]);outgoing.get(w.zone).push({key,to:w.target_zone})}
  if(String(w.matrix)!==String(matrix)||!Array.isArray(w.anchor)||w.anchor.length!==4||!w.anchor.every(Number.isInteger))continue;
  const [cx,cy,tx,ty]=w.anchor,cell=cells.get(cx+','+cy);
  if(!cell||tx<0||tx>31||ty<0||ty>31||mapped.has(zones.get(w.target_zone)))continue;
  roots.push({zone:w.target_zone,source:cell.location,x:cx+(tx+.5)/32,y:cy+(ty+.5)/32,trail:[key],reciprocal:w.reciprocal===true});
 }
 // Up to two intermediate warp records; never infer a walking path between them.
 const best=new Map(),candidates=[];
 const queue=roots.sort((a,b)=>Number(b.reciprocal)-Number(a.reciprocal)||a.trail[0].localeCompare(b.trail[0]));
 for(let i=0;i<queue.length;i++){
  const a=queue[i],name=zones.get(a.zone);if(!name||mapped.has(name))continue;
  const score=(a.reciprocal?0:10)+a.trail.length;
  const prior=best.get(a.zone);if(prior!==undefined&&prior<=score)continue;best.set(a.zone,score);
  candidates.push({...a,name,score});
  if(a.reciprocal&&a.trail.length<3)for(const w of outgoing.get(a.zone)||[]){if(!a.trail.includes(w.key)&&!mapped.has(zones.get(w.to)))queue.push({...a,zone:w.to,trail:[...a.trail,w.key]})}
 }
 const byName=new Map();for(const a of candidates.sort((a,b)=>a.score-b.score||a.trail.join(',').localeCompare(b.trail.join(','))))if(!byName.has(a.name))byName.set(a.name,a);
 return [...byName.values()].map(({name,source,x,y,trail,reciprocal})=>({name,source,x,y,trail,reciprocal,kind:trail.length===1?'native entrance':'native transition chain'})).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
}
module.exports={buildRegionAccess};
