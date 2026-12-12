const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
const mk=(id,name,...methods)=>({id,name,notes:methods.map(method=>({detail:method,condition:{method}}))});
const stops=[{key:'a',region:'Kanto',area:'A',assigned:[mk(1,'One','Old Rod'),mk(2,'Two','Old Rod','grass'),mk(3,'Three','surf'),mk(4,'Four','fishing'),mk(5,'Five','lure')]},{key:'b',region:'Kanto',area:'B',assigned:[mk(1,'One','Super Rod')]},{key:'c',region:'Unova',area:'C',assigned:[mk(6,'Six','Good Rod')]}];
const items=[{id:8,name:'Old Rod'},{id:9,name:'Ultra Ball'},{id:10,name:'Master Ball'}];
test('equipment alternatives and repeated targets are not cumulative obligations',()=>{
 const q=D.itineraryHuntPreparation(stops,'Kanto',{items,stock:[{id:8,qty:1}]});
 a.equal(q.targets,5);const rod=q.equipment.find(x=>x.name==='Old Rod');a.equal(rod.required,1);a.equal(rod.alternative,1);a.equal(rod.status,'stock-recorded');a.ok(!q.equipment.some(x=>['Good Rod','Super Rod'].includes(x.name)));
});
test('manual regional access and exact stock identity remain distinct from acquisition evidence',()=>{
 const q=D.itineraryHuntPreparation(stops,'Kanto',{items,stock:[],fieldStatus:[{region:'Kanto',ability:'Surf',available:false,missing:['Badge']}],hmEntries:[{region:'Kanto',ability:'Surf',location:'Safari Zone'}],routes:[{region:'Kanto',name:'Test',source:{url:'https://example.com'},items:[{name:'Old Rod',location:'NPC'},{name:'Old Rod',identityUnknown:true}]}]});
 const surf=q.equipment.find(x=>x.name==='Surf'),rod=q.equipment.find(x=>x.name==='Old Rod');a.equal(surf.status,'field-not-confirmed');a.equal(surf.missing[0],'Badge');a.equal(surf.hm.location,'Safari Zone');a.equal(rod.status,'stock-unknown');a.equal(rod.pickups.length,1);
});
test('unresolved rod, lure and horde setup remain review checks',()=>{
 const q=D.itineraryHuntPreparation(stops,'Kanto');a.ok(q.checks.some(x=>x.label.includes('fishing rod')));a.ok(q.checks.some(x=>x.label.includes('lure')));
 a.ok(D.huntSetup({method:'grass',hordes:[5]}).review.some(x=>x.includes('Sweet Scent')));
 a.equal(D.huntSetup({method:'grass',hordes:[5]}).requirements.length,0);
});
test('ball allowance uses explicit target and throw count, rejects invalid and ambiguous item choices',()=>{
 const q=D.itineraryHuntPreparation(stops,'Kanto'),before=JSON.stringify(stops);
 a.equal(D.itineraryBallBudget(q,items,9,5).qty,25);
 a.equal(D.itineraryBallBudget(q,items,9,0),null);a.equal(D.itineraryBallBudget(q,items,10,5),null);a.equal(D.itineraryBallBudget(q,items,8,5),null);a.equal(D.itineraryBallBudget(q,[...items,items[1]],9,5),null);
 a.equal(JSON.stringify(stops),before);
});