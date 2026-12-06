// Ownership: ChatGPT, 2026-12-06. Read-only coverage inventory for bulk reference work.
const fs=require('node:fs'),path=require('node:path');
function audit(rows){
 const groups=new Map();
 for(const r of rows){
  const g=groups.get(r.region)||{region:r.region,areas:0,items:0,trainers:0,npcs:0,gaps:[]};
  g.areas++;const counts={items:r.items?.length||0,trainers:r.trainers?.length||0,npcs:r.npcs?.length||0,connections:r.connections?.length||0};
  for(const k of ['items','trainers','npcs'])g[k]+=counts[k];
  const empty=Object.keys(counts).filter(k=>counts[k]===0);
  const unknownItems=(r.items||[]).filter(i=>i.requirementsUnknown===true||i.requires==null).length;
  const unknownTrainers=(r.trainers||[]).filter(t=>t.listedReward==null).length;
  if(empty.length||unknownItems||unknownTrainers)g.gaps.push({id:r.id,empty,unknownItems,unknownTrainers,coverage:r.coverage||{},source:r.source?.url||null});
  groups.set(r.region,g);
 }
 return [...groups.values()].sort((a,b)=>a.region.localeCompare(b.region)).map(g=>({...g,gaps:g.gaps.sort((a,b)=>b.empty.length-a.empty.length||a.id.localeCompare(b.id))}));
}
function load(dir){return fs.readdirSync(dir).filter(n=>n.endsWith('.json')).sort().map(n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'))).filter(r=>r.id&&r.region&&Array.isArray(r.items)&&Array.isArray(r.trainers));}
if(require.main===module)console.log(JSON.stringify({note:'Empty means no recorded entries, not confirmed absence. Unknown rewards are not zero.',regions:audit(load(path.join(__dirname,'../routes')))},null,2));
module.exports={audit,load};
