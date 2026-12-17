const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-route-tools.js');
const {leads}=require('../reference/historical-item-review-20261206.json');
const {entries}=require('../reference/historical-npc-and-area-review-20261206.json');
const get=id=>require('../routes/'+id.replace(':','-')+'.json');
const find=(area,id)=>leads.find(x=>x.area===area&&x.historicalId===id);
test('historical cave and route item leads preserve gates without becoming canonical acquisitions',()=>{
 const cases=[
 ['sinnoh:ravaged-path','hydro-pump','TM - Hydro Pump',['Surf']],
 ['hoenn:route-114','rare-candy','Rare Candy',['Surf','Waterfall']],
 ['sinnoh:route-211','stored-power','TM - Stored Power',['Rock Climb']],
 ['hoenn:route-114','dig','TM - Dig',null],
 ['hoenn:route-118','good-rod','Good Rod',null],
 ['sinnoh:route-209','good-rod','Good Rod',null]];
 for(const [area,id,name,requires] of cases){
  const q=find(area,id),r=get(area);a.ok(q,area+'/'+id);
  a.equal(q.name,name);a.deepEqual(q.requirements,requires);a.equal(q.requirementsUnknown,true);a.equal(q.status,'historical-review-only');a.match(q.source,/^https:\/\//);a.equal(r.items.some(i=>i.id===id),false);
 }
 const rusturf=get('hoenn:rusturf-tunnel').trainers.find(t=>t.id==='npc:hoenn:rusturf-tunnel:team-aqua-grunt');
 a.equal(rusturf.listedReward,null);a.deepEqual(rusturf.team,[]);a.notEqual(rusturf.stageUnresolved,true);a.match(rusturf.location,/after Roxanne.*Devon Goods/);a.match(rusturf.teamStatus,/roster and levels not verified/);
 const iron=leads.filter(x=>x.area==='sinnoh:iron-island');
 a.ok(iron.length>=24);a.ok(iron.filter(x=>x.name==='Star Piece').length>=5);
});
test('Route 9 historical item and battle leads remain unverified and cannot create false acquisitions',()=>{
 const r=get('unova:route-9');A.validate([r]);
 for(const id of ['fling','lemonade','hp-up','full-restore']){
  const q=find(r.id,id);a.ok(q);a.equal(q.requirementsUnknown,true);a.equal(q.status,'historical-review-only');a.equal(r.items.some(i=>i.id===id),false);
 }
 a.match(find(r.id,'lemonade').location,/hidden status/);
 for(const id of ['biker-phillip','roughneck-reese','hooligans-jim-cas','biker-zeke','roughneck-chance']){
  const t=r.trainers.find(t=>t.id==='npc:unova:route-9:'+id);a.ok(t);a.deepEqual(t.team,[]);a.equal(t.listedReward,null);a.equal(t.rematchListed,null);a.equal(t.stageUnresolved,true);a.match(t.teamStatus,/unverified/);
 }
 a.equal(A.acquisition([r],'TM - Fling').length,0);
 a.equal(A.acquisition([r],'TM - False Swipe').length,0);
 a.ok(entries.some(x=>x.area===r.id&&x.interaction.id==='interaction:unova:route-9:fling-gift'&&x.interaction.itemIds.includes('fling')));
 a.ok(r.navigationNotes.some(x=>x.includes('exact unlock flag')));
});
test('Route 8 Bianca retains unresolved starter-dependent slots in the generic roster',()=>{
 const t=get('unova:route-8').trainers.find(t=>t.id==='npc:unova:route-8:rival-bianca');
 a.equal(t.team.filter(p=>p.species===null).length,2);a.deepEqual(t.teamVariants.map(v=>v.starter).sort(),['Oshawott','Snivy','Tepig']);
});
