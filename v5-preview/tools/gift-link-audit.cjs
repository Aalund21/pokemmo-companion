// Read-only audit: a missing link is not a missing item or verified giver.
const fs=require('node:fs'),path=require('node:path');
const groups={
 'gym-card-needed':[
 'kanto:viridian-city/earthquake','hoenn:petalburg-city/norman-facade','kanto:pewter-city/brock-tomb','sinnoh:oreburgh-city/roark-stealth','johto:violet-city/falkner-roost','hoenn:rustboro-city/roxanne-tomb','johto:azalea-town/uturn','hoenn:mauville-city/shock-wave','kanto:cerulean-city/water-pulse','sinnoh:eterna-city/grass-knot','johto:goldenrod-city/attract','unova:nimbasa-city/volt','hoenn:fortree-city/aerial','johto:ecruteak-city/shadow','johto:olivine-city/iron','sinnoh:hearthome-city/shadow','johto:mahogany-town/snow','hoenn:mossdeep-city/calm'],
 'trade-held-item':['johto:violet-city/trade-persim','unova:nacrene-city/cheri','unova:driftveil-city/sitrus','johto:olivine-city/cheri','unova:route-15/max-elixir'],
 'multi-battle-condition':['hoenn:slateport-city/full-heal','kanto:route-24/nugget','unova:castelia-city/amulet','hoenn:route-111/macho-brace'],
 'story-battle-review':['hoenn:rusturf-tunnel/goods','unova:pinwheel-forest/skull','hoenn:route-110/itemfinder'],
 'phone-or-rematch-unverified':['johto:route-36/fire','johto:route-34/leaf','johto:route-39/nugget-phone','johto:route-38/thunder','johto:route-42/water','johto:route-43/doll','johto:route-44/carbos','johto:route-46/calcium'],
 'non-npc-interaction':['unova:pinwheel-forest/hard'],
 'identity-or-source-review':['johto:route-35/mail','sinnoh:route-206/exp','sinnoh:route-213/coin-toss','hoenn:lavaridge-town/wobbuffet-egg']
};
const classification=new Map(Object.entries(groups).flatMap(([category,keys])=>keys.map(k=>[k,category])));
function auditGiftLinks(rows){
 const unlinked=[],invalid=[],counts={};let gifts=0,linked=0;
 for(const area of rows){
  const items=new Map((area.items||[]).map(i=>[i.id,i]));
  const trainers=new Set((area.trainers||[]).map(t=>t.id));
  const links=new Set();
  for(const npc of area.npcs||[])for(const id of npc.itemIds||[]){
   if(!items.has(id))invalid.push({area:area.id,itemId:id,kind:'missing-npc-item',npcId:npc.id});
   else links.add(id);
  }
  for(const ref of area.battleRewardReferences||[]){
   const validTrainer=trainers.has(ref.trainerId),validRef=['story','rematch'].includes(ref.stage)&&!!ref.source&&!!ref.verification;
   if(!validTrainer||!validRef)invalid.push({area:area.id,trainerId:ref.trainerId,kind:'invalid-battle-reference'});
   for(const id of ref.itemIds||[]){
    if(items.get(id)?.kind!=='gift')invalid.push({area:area.id,itemId:id,trainerId:ref.trainerId,kind:'invalid-battle-item'});
    else if(validTrainer&&validRef)links.add(id);
   }
  }
  for(const ref of area.environmentRewardReferences||[]){
   const valid=!!(ref.id&&ref.name&&ref.source&&ref.verification);
   if(!valid)invalid.push({area:area.id,kind:'invalid-environment-reference'});
   for(const id of ref.itemIds||[]){
    if(items.get(id)?.kind!=='gift')invalid.push({area:area.id,itemId:id,kind:'invalid-environment-item'});
    else if(valid)links.add(id);
   }
  }
  for(const item of area.items||[])if(item.kind==='gift'){
   gifts++;if(links.has(item.id)){linked++;continue;}
   const category=classification.get(area.id+'/'+item.id)||'unclassified';
   counts[category]=(counts[category]||0)+1;
   unlinked.push({area:area.id,itemId:item.id,name:item.name,category,location:item.location||null,requirementsUnknown:item.requirementsUnknown===true||item.requires==null,source:item.source||area.source?.url||null});
  }
 }
 return {areas:rows.length,gifts,linked,unlinked,counts,invalid};
}
if(require.main===module){
 const dir=path.join(__dirname,'../routes');
 const rows=fs.readdirSync(dir).filter(n=>n.endsWith('.json')).sort().map(n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'))).filter(r=>r.id&&r.region&&Array.isArray(r.items)&&Array.isArray(r.trainers));
 console.log(JSON.stringify(auditGiftLinks(rows),null,2));
}
module.exports={auditGiftLinks};
