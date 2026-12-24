const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-route-tools.js');
const {leads}=require('../reference/historical-item-review-20261206.json');
const {entries}=require('../reference/historical-npc-and-area-review-20261206.json');
const get=id=>require('../routes/'+id.replace(':','-')+'.json');
const find=(area,id)=>leads.find(x=>x.area===area&&x.historicalId===id);
test('source-reconciled cave and route items preserve gates and original identifiers',()=>{
 // Reviewed historical Ravaged Path leads have moved into the canonical
 // route using their original IDs; unresolved leads elsewhere stay separate.
 const ravaged=get('sinnoh:ravaged-path');A.validate([ravaged]);
 for(const [id,name,requires] of [['potion','Potion',[]],['smack-down','TM - Smack Down',['Rock Smash']],['antidote','Antidote',['Rock Smash','Surf']],['hydro-pump','TM - Hydro Pump',['Rock Smash','Surf']]]){
  const item=ravaged.items.find(i=>i.id===id);a.ok(item,id);a.equal(item.name,name);a.deepEqual(item.requires,requires);a.match(item.source,/^https:\/\//);a.equal(find(ravaged.id,id),undefined);
 }
 const restored={'johto:national-park':['quick-claw','soothe-bell','dig','full-heal-flowers','full-heal-fountain','shiny-stone'],'johto:cianwood-city':['stardust','revive','berry-juice'],'hoenn:route-118':['heart-scale','good-rod','iron','hyper-potion'],'sinnoh:route-211':['bide','psych-up','stored-power','great-ball','carbos','calcium'],'sinnoh:route-209':['great-ball-hidden','great-ball-visible','good-rod','super-repel','revive','ether','stardust'],'sinnoh:floaroma-town':['pluck'],'hoenn:verdanturf-town':['fury-cutter'],'hoenn:route-127':['super-repel','rare-candy','carbos'],'unova:celestial-tower':['will-o-wisp','spell-tag','revive','shadow-claw'],'kanto:route-9':['ether','twisted-spoon','chesto','rare-candy'],'hoenn:route-114':['dig','energy-powder','revive','lotad-doll','carbos','star-piece','rare-candy']};
 for(const [area,ids] of Object.entries(restored)){const route=get(area);A.validate([route]);for(const id of ids){const i=route.items.find(x=>x.id===id);a.ok(i,area+'/'+id);a.match(i.source,/^https:\/\//);a.equal(i.requirementsUnknown,true);a.equal(find(area,id),undefined);}}
 a.equal(get('sinnoh:route-209').items.find(i=>i.id==='good-rod').kind,'gift');
 a.equal(find('unova:celestial-tower','potion').status,'historical-review-only');
 a.equal(get('unova:celestial-tower').items.some(i=>i.id==='potion'),false);
 a.deepEqual(get('hoenn:route-127').items.find(i=>i.id==='carbos').requires,['Surf','Dive']);
 a.deepEqual(get('sinnoh:route-211').items.find(i=>i.id==='calcium').requires,['Rock Climb']);
 a.deepEqual(get('hoenn:route-118').items.find(i=>i.id==='good-rod').requires,['Surf']);
 a.deepEqual(get('hoenn:route-114').items.find(i=>i.id==='rare-candy').requires,['Surf','Waterfall']);
 a.deepEqual(get('hoenn:route-114').items.find(i=>i.id==='star-piece').requires,['Rock Smash']);
 a.match(get('johto:cianwood-city').items.find(i=>i.id==='berry-juice').location,/not a separate direct item gift/);
 const rusturf=get('hoenn:rusturf-tunnel').trainers.find(t=>t.id==='npc:hoenn:rusturf-tunnel:team-aqua-grunt');
 a.equal(rusturf.listedReward,null);a.deepEqual(rusturf.team,[]);a.notEqual(rusturf.stageUnresolved,true);a.match(rusturf.location,/after Roxanne.*Devon Goods/);a.match(rusturf.teamStatus,/roster and levels not verified/);
 const iron=leads.filter(x=>x.area==='sinnoh:iron-island');
 a.deepEqual(iron.map(x=>x.historicalId).sort(),['iron-plate','strength']);
 const restoredIron=get('sinnoh:iron-island');a.equal(restoredIron.items.length,25);a.equal(restoredIron.items.filter(x=>x.name==='Star Piece').length,5);a.equal(restoredIron.items.filter(x=>x.name==='Iron Plate').length,1);a.equal(restoredIron.items.filter(x=>x.name==='HM - Strength').length,1);
});
test('Route 9 restores source-confirmed HP Up and Full Restore while preserving historical Fling and Lemonade aliases',()=>{
 const r=get('unova:route-9');A.validate([r]);
 for(const id of ['fling','lemonade']){
  const q=find(r.id,id);a.ok(q);a.equal(q.requirementsUnknown,true);a.equal(q.status,'historical-review-only');a.equal(r.items.some(i=>i.id===id),false);
 }
 a.match(find(r.id,'lemonade').location,/hidden status/);
 for(const id of ['biker-phillip','roughneck-reese','hooligans-jim-cas','biker-zeke','roughneck-chance']){
  const t=r.trainers.find(t=>t.id==='npc:unova:route-9:'+id);a.ok(t);a.deepEqual(t.team,[]);a.equal(t.listedReward,null);a.equal(t.rematchListed,null);a.equal(t.stageUnresolved,true);a.match(t.teamStatus,/unverified/);
 }
 const acquisitions=(name)=>A.acquisition([r],name).map(({item})=>item.id);
 a.deepEqual(acquisitions('TM - Fling'),['baseball-fling']);
 a.deepEqual(acquisitions('Lemonade'),['mall-lemonade']);
 a.deepEqual(acquisitions('HP Up'),['hp-up']);
 a.deepEqual(acquisitions('Full Restore'),['full-restore']);
 for(const id of ['hp-up','full-restore']){const i=r.items.find(i=>i.id===id);a.equal(find(r.id,id),undefined);a.equal(i.requirementsUnknown,true);a.match(i.source,/^https:\/\//);}
 a.equal(r.items.find(i=>i.id==='mall-lemonade').kind,'hidden');
 a.equal(r.map.coordinates,null);
 const cards=A.npcInteractionCards(r).filter(n=>n.linked.some(i=>i.id==='baseball-fling'));
 a.deepEqual(cards.map(n=>n.id),['interaction:unova:route-9:baseball-fling-gift']);
 a.equal(A.acquisition([r],'TM - False Swipe').length,0);
 a.ok(entries.some(x=>x.area===r.id&&x.interaction.id==='interaction:unova:route-9:fling-gift'&&x.interaction.itemIds.includes('fling')));
 a.ok(r.navigationNotes.some(x=>x.includes('exact unlock flag')));
});
test('Route 8 Bianca retains unresolved starter-dependent slots in the generic roster',()=>{
 const t=get('unova:route-8').trainers.find(t=>t.id==='npc:unova:route-8:rival-bianca');
 a.equal(t.team.filter(p=>p.species===null).length,2);a.deepEqual(t.teamVariants.map(v=>v.starter).sort(),['Oshawott','Snivy','Tepig']);
});
