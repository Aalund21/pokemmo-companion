const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../v5-route-tools.js');
const root=path.join(__dirname,'..'),rows=JSON.parse(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const groups={"214":[["unova:route-1","juniper-pokeball"],["unova:route-1","npc-potion"],["unova:accumula-town","gate-pokeball"],["unova:striaton-city","great-ball"],["unova:striaton-city","alley-dusk-ball"],["unova:striaton-city","school-full-heal"],["unova:striaton-city","cheren-oran"],["unova:striaton-city","gym-water"],["unova:striaton-city","fennel-cut"],["unova:striaton-city","fennel-cgear"],["unova:striaton-city","amanita-pal-pad"],["unova:striaton-city","route3-pearl"],["kanto:pallet-town","oak-balls"],["kanto:pallet-town","oak-dex"],["kanto:pallet-town","daisy-map"],["johto:new-bark-town","elm-potions"],["johto:new-bark-town","mom-pokegear"],["johto:new-bark-town","elm-everstone"],["johto:new-bark-town","elm-master-ball"],["johto:new-bark-town","elm-ticket"],["hoenn:littleroot-town","mom-amulet"],["hoenn:littleroot-town","mom-shoes"],["hoenn:littleroot-town","rival-balls"],["hoenn:littleroot-town","birch-dex"],["hoenn:littleroot-town","home-ticket"],["sinnoh:sandgem-town","rowan-dex"],["sinnoh:sandgem-town","rowan-return"],["sinnoh:sandgem-town","oak-national"],["sinnoh:jubilife-city","looker-recorder"],["sinnoh:jubilife-city","condo-claw"],["sinnoh:jubilife-city","west-rod"],["sinnoh:jubilife-city","coupon-1"],["sinnoh:jubilife-city","coupon-2"],["sinnoh:jubilife-city","coupon-3"],["sinnoh:jubilife-city","president-poketch"],["sinnoh:jubilife-city","tv-fashion"]],"220":[["unova:route-2","mom-shoes"],["sinnoh:oreburgh-gate","rock-smash"],["sinnoh:oreburgh-city","nw-dusk"],["sinnoh:oreburgh-city","se-great"],["sinnoh:oreburgh-city","geodude-heal"],["sinnoh:oreburgh-city","center-pal"],["sinnoh:oreburgh-city","worker-super"],["johto:violet-city","mart-egg"],["hoenn:rustboro-city","apartment-ball"],["unova:dreamyard","gorm-swords"],["hoenn:route-116","repeat-ball"],["unova:nacrene-city","chesto"],["unova:nacrene-city","seed"],["unova:nacrene-city","water"],["unova:nacrene-city","charcoal"],["unova:nacrene-city","soda"],["unova:nacrene-city","dowsing"],["unova:nacrene-city","light"],["johto:slowpoke-well","kings"],["sinnoh:route-204","captivate"],["unova:route-7","charge-beam"],["unova:skyarrow-bridge","quick-claw"],["sinnoh:floaroma-town","sprayduck"]]};
for(const [pr,specs] of Object.entries(groups))test('historical gift endpoints from PR #'+pr+' resolve uniquely without additional objectives',()=>{
 const before=JSON.stringify(rows);
 for(const [area,id] of specs){
  const r=rows.find(x=>x.id===area);a.ok(r,area);
  const items=r.items.filter(x=>x.id===id),cards=A.npcInteractionCards(r).filter(n=>n.linked.some(i=>i.id===id));
  a.equal(items.length,1,area+'/'+id);a.equal(cards.length,1,area+'/'+id);
  const item=items[0],link=cards[0].linked.find(i=>i.id===id);
  a.equal(link.note,item.note||'');a.equal(link.floor,item.floor||'');a.equal(link.repeat,item.repeat||'');
  a.equal(A.completion(r,'items',item,{}).done,false);
 }
 a.equal(JSON.stringify(rows),before);
});
test('four existing service gift and story reward links from #213 remain unique',()=>{
 for(const [area,id] of [['hoenn:route-111','tm-secret-power'],['hoenn:route-113','soot-sack'],['hoenn:lavaridge-town','go-goggles'],['sinnoh:floaroma-meadow','honey-gift']]){
  const r=rows.find(x=>x.id===area),cards=A.npcInteractionCards(r).filter(n=>n.linked.some(i=>i.id===id));
  a.equal(cards.length,1,area+'/'+id);a.ok(cards[0].source);
  a.equal(A.completion(r,'items',r.items.find(i=>i.id===id),{}).done,false);
 }
});
test('both old trade service leads remain separately sourced in the dedicated trade resolver',()=>{
 for(const [area,input,output] of [['kanto:route-2','Abra','Mr. Mime'],['hoenn:pacifidlog-town','Bagon','Horsea']]){
  const r=rows.find(x=>x.id===area),trades=A.npcTradeReferences(rows,area).filter(x=>x.input===input&&x.output===output);
  a.equal(trades.length,1);a.equal(trades[0].status,'source-listed');a.equal(trades[0].source,r.source.revision||r.source.url);
  a.equal(A.npcTradeReferences([{...r,navigationNotes:[]}],area).filter(x=>x.input===input&&x.output===output).length,0);
 }
});
