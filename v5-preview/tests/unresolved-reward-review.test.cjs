const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../v5-route-tools.js');
const root=path.join(__dirname,'..'),rows=JSON.parse(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
test('reward review includes unassociated gifts and still-conflicting linked gifts without mutation',()=>{
 const before=JSON.stringify(rows),review=A.unresolvedGiftReferences(rows),ids=new Set(review.map(x=>JSON.stringify([x.areaId,x.itemId])));
 a.equal(ids.size,review.length);a.equal(JSON.stringify(rows),before);
 for(const r of rows){
  const linked=new Set(A.npcInteractionCards(r).flatMap(n=>n.linked.map(i=>i.key)));
  for(const t of r.trainers||[])for(const q of A.trainerRewardReferences(r,t.id))linked.add(q.key);
  for(const i of r.items)if(i.kind==='gift'&&!A.reportedUnavailable(i)&&!linked.has(JSON.stringify([r.id,'items',i.id])))a.ok(ids.has(JSON.stringify([r.id,i.id])),r.id+'/'+i.id);
 }
 for(const [area,id,reason] of [['unova:driftveil-city','sitrus',/Redeye versus Blueeye/],['sinnoh:route-206','exp',/duplicate/],['sinnoh:route-213','coin-toss',/original-game/],['unova:route-15','max-elixir',/Rotom versus Klang/],['kanto:celadon-city','softboiled',/TM gift versus move tutor/]]){
  const x=review.find(q=>q.areaId===area&&q.itemId===id);a.ok(x?.linked);a.match(x.reason,reason);a.ok(x.source.startsWith('https://'));
 }
});
test('duplicate endpoints fail closed and changed item/source do not inherit historical reasons',()=>{
 const r=rows.find(x=>x.id==='unova:route-15'),copy=JSON.parse(JSON.stringify(r));
 a.equal(A.unresolvedGiftReferences([r,r]).length,0);
 copy.items.push({...copy.items.find(i=>i.id==='max-elixir')});
 a.ok(!A.unresolvedGiftReferences([copy]).some(x=>x.itemId==='max-elixir'));
 const changed=JSON.parse(JSON.stringify(r));changed.items.find(i=>i.id==='max-elixir').note='Changed source note';
 a.ok(!A.unresolvedGiftReferences([changed]).some(x=>x.itemId==='max-elixir'&&/Rotom versus Klang/.test(x.reason)));
 changed.source.revision='https://example.com/new';a.ok(!A.unresolvedGiftReferences([changed]).some(x=>/Rotom versus Klang/.test(x.reason)));
});
test('Challenge Rock remains one environmental lead and existing requirement, not a new objective',()=>{
 const r=rows.find(x=>x.id==='unova:pinwheel-forest'),cards=A.npcInteractionCards(r).filter(n=>n.linked.some(i=>i.id==='hard'));
 a.equal(cards.length,1);a.equal(cards[0].kind,'Environmental reward lead');a.equal(r.items.filter(i=>i.id==='hard').length,1);
 a.ok(!A.unresolvedGiftReferences([r]).some(x=>x.itemId==='hard'));
 a.equal(A.pokemonRewardRequests(rows,r.id,'hard')[0].kind,'type');
});
test('compact reward review is accessible in full, battle and collect modes without collection actions',()=>{
 const ui=fs.readFileSync(path.join(root,'v5-route-library-ui.js'),'utf8'),block=ui.slice(ui.indexOf('let giftReviewCache'),ui.indexOf('function key(r,k,x)'));
 a.ok(ui.includes('+rewardReviewPanel()+areaRevisitPanel()'));a.ok(ui.includes('+areaDialogue(r,null)+rewardReviewPanel(r)'));a.ok(ui.includes('+areaMapEntry(area)+rewardReviewPanel(area)'));
 a.ok(block.includes("openArea(b.dataset.rewardReviewArea,{focusMode:'collect'})"));a.ok(!block.includes('setCompletion'));
});

test('Grass Mail remains a held-item quest lead, not a separate collectible',()=>{
 const r=rows.find(x=>x.id==='johto:route-35'),x=A.unresolvedGiftReferences([r]).find(q=>q.itemId==='mail');
 a.match(x.reason,/held by the Spearow supplied by the southern gate guard, not a separate collectible/);
 a.ok(!A.npcInteractionCards(r).some(n=>n.linked.some(i=>i.id==='mail')));
});
