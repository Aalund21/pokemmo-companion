// Read-only gift coverage audit using the same exact link resolver as the app.
const fs=require('node:fs'),path=require('node:path'),A=require('../v5-route-tools.js');
const groups={"gym-card-needed":["kanto:viridian-city/earthquake","hoenn:petalburg-city/norman-facade","kanto:pewter-city/brock-tomb","sinnoh:oreburgh-city/roark-stealth","johto:violet-city/falkner-roost","hoenn:rustboro-city/roxanne-tomb","johto:azalea-town/uturn","hoenn:mauville-city/shock-wave","kanto:cerulean-city/water-pulse","sinnoh:eterna-city/grass-knot","johto:goldenrod-city/attract","unova:nimbasa-city/volt","hoenn:fortree-city/aerial","johto:ecruteak-city/shadow","johto:olivine-city/iron","sinnoh:hearthome-city/shadow","johto:mahogany-town/snow","hoenn:mossdeep-city/calm"],"trade-held-item":["johto:violet-city/trade-persim","unova:nacrene-city/cheri","unova:driftveil-city/sitrus","johto:olivine-city/cheri","unova:route-15/max-elixir"],"multi-battle-condition":["hoenn:slateport-city/full-heal","kanto:route-24/nugget","unova:castelia-city/amulet","hoenn:route-111/macho-brace"],"story-battle-review":["hoenn:rusturf-tunnel/goods","unova:pinwheel-forest/skull","hoenn:route-110/itemfinder"],"phone-or-rematch-unverified":["johto:route-36/fire","johto:route-34/leaf","johto:route-39/nugget-phone","johto:route-38/thunder","johto:route-42/water","johto:route-43/doll","johto:route-44/carbos","johto:route-46/calcium"],"non-npc-interaction":["unova:pinwheel-forest/hard"],"identity-or-source-review":["johto:route-35/mail","sinnoh:route-206/exp","sinnoh:route-213/coin-toss","hoenn:lavaridge-town/wobbuffet-egg"]};
const categories=new Map(Object.entries(groups).flatMap(([category,ids])=>ids.map(id=>[id,category])));
function auditGiftLinks(rows){
 if(!Array.isArray(rows))throw new TypeError('Expected area array');
 const invalid=[],unlinked=[],counts={},areaCounts=new Map(),safe=[];let gifts=0,linked=0;
 for(const r of rows){if(!r||typeof r.id!=='string'||!r.id||!Array.isArray(r.items)||!Array.isArray(r.trainers)){invalid.push({kind:'invalid-area',area:r?.id||null});continue}areaCounts.set(r.id,(areaCounts.get(r.id)||0)+1)}
 for(const r of rows){
  if(!r||!areaCounts.has(r.id))continue;
  if(areaCounts.get(r.id)!==1){if(!invalid.some(x=>x.kind==='duplicate-area'&&x.area===r.id))invalid.push({kind:'duplicate-area',area:r.id});continue}
  if(!Array.isArray(r.items)||!Array.isArray(r.trainers))continue;
  const ids=new Map();for(const i of r.items)if(i&&typeof i.id==='string')ids.set(i.id,(ids.get(i.id)||0)+1);
  const bad=[...ids].filter(([,n])=>n!==1);for(const [itemId] of bad)invalid.push({kind:'duplicate-item',area:r.id,itemId});
  if(bad.length)continue;safe.push(r);
  const cards=A.npcInteractionCards(r),links=new Set(cards.flatMap(n=>n.linked.map(i=>i.key)));
  for(const n of r.npcs||[])for(const id of n.itemIds||[])if(!ids.has(id))invalid.push({kind:'missing-npc-item',area:r.id,itemId:id,npcId:n.id});
  for(const t of r.trainers)for(const q of A.trainerRewardReferences(r,t.id))links.add(q.key);
  for(const i of r.items)if(i?.kind==='gift'&&!A.reportedUnavailable(i)){
   gifts++;if(links.has(JSON.stringify([r.id,'items',i.id]))){linked++;continue}
   const category=categories.get(r.id+'/'+i.id)||'unclassified';counts[category]=(counts[category]||0)+1;
   unlinked.push({area:r.id,itemId:i.id,name:i.name,category,location:i.location||null,source:r.source?.revision||r.source?.url||null,requirementsUnknown:i.requirementsUnknown===true||i.requires==null});
  }
 }
 const review=A.unresolvedGiftReferences(safe);
 return {areas:rows.length,auditedAreas:safe.length,gifts,linked,unlinked,counts,invalid,review,linkedConflicts:review.filter(x=>x.linked).length};
}
if(require.main===module){
 const file=path.join(__dirname,'../v5-route-data.js'),rows=JSON.parse(fs.readFileSync(file,'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
 const result=auditGiftLinks(rows);console.log(JSON.stringify(result,null,2));if(result.invalid.length)process.exitCode=1;
}
module.exports={auditGiftLinks};
