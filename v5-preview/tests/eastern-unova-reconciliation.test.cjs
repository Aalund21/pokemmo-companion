const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-route-tools.js');
const {leads}=require('../reference/historical-item-review-20261206.json');
const u=require('../routes/unova-undella-town.json'),r=require('../routes/unova-route-13.json'),t=require('../routes/unova-route-15.json'),l=require('../routes/unova-lacunosa-town.json');
test('Eastern Unova historical gift and seasonal trade leads remain advisory',()=>{
 for(const [id,name,location] of [['prism-scale','Man offering Prism Scale','Pokémon Center'],['leftovers-trade','Seasonal trader','Western small house']]){
  const hits=leads.filter(x=>x.area===u.id&&x.historicalId===id);a.equal(hits.length,1);
  const q=hits[0],n=q.historicalInteraction;a.equal(q.status,'historical-review-only');a.equal(q.requirementsUnknown,true);
  a.equal(n.name,name);a.equal(n.location,location);a.match(n.source,/^https:\/\//);a.match(n.verification,/unverified/);
  a.equal(u.items.some(i=>i.id===id),false);a.equal(A.npcInteractionCards(u).some(c=>c.linked.some(i=>i.id===id)),false);
 }
 const trade=leads.find(x=>x.area===u.id&&x.historicalId==='leftovers-trade').historicalInteraction;
 a.match(trade.role,/summer.*Cinccino.*Munchlax.*Leftovers/);a.match(trade.source,/forums\.pokemmo\.com/);
 a.equal(A.npcInteractionCards(u).filter(c=>c.linked.some(i=>i.id==='dive')).length,1);
});
test('Eastern Unova random pools and conflicting trade stay uncertain',()=>{
 for(const [row,id,count] of [[r,'treasure-hunter',27],[l,'executive-berry',4]]){
  const hits=row.randomRewardPools.filter(p=>p.id===id);a.equal(hits.length,1);const p=hits[0];
  a.equal(p.verified,false);a.equal(p.items.length,count);a.ok(p.items.every(i=>i.rate===null));a.match(p.cadence,/unverified/);
  a.equal(row.items.some(i=>i.id===id),false);
 }
 const q=A.npcTradeReferences([t],t.id);a.ok(q.some(x=>x.status==='conflict'&&x.input===null&&x.output===null));
});
