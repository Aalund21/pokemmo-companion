const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-reference.js'),T=require('../v5-route-tools.js');
test('Rock Smash itinerary uses explicit ordered same-region stops and retains missing chain and unknown access',()=>{
 const routes=[{id:'v',region:'Johto',name:'Violet City',connections:[{name:'Ruins of Alph',direction:'south',requires:null}]},{id:'r',region:'Johto',name:'Ruins of Alph',connections:[]},{id:'d',region:'Johto',name:'Dark Cave',connections:[]},{id:'k',region:'Kanto',name:'Mt. Ember',connections:[]}];
 const before=JSON.stringify(routes),p=A.rockSmashItinerary(routes,'Old Amber','Johto','v',['v','r','d'],T);
 assert.equal(p.legs[0].steps.length,0);assert.equal(p.legs[1].status,'Source-listed chain');assert.equal(p.legs[1].unknownRequirements,true);assert.equal(p.legs[2].status,'No sourced chain');assert.equal(p.allLinked,false);assert.deepEqual(p.stops,['v','r','d']);assert.equal(JSON.stringify(routes),before);
 assert.throws(()=>A.rockSmashItinerary(routes,'Old Amber','Johto','v',['r','r'],T),/unique listed/);assert.throws(()=>A.rockSmashItinerary(routes,'Old Amber','Johto','v',['k'],T),/unique listed/);assert.throws(()=>A.rockSmashItinerary(routes,'Heart Scale','Johto','v',['r'],T),/unique listed/);
 assert(A.rockSmashStops(routes,'Old Amber','Johto').some(x=>x.area==='Cliff Cave'&&x.id===null));assert(!Object.hasOwn(p,'cooldown'));
});

test('default source order is automatic and unresolved areas remain references only',()=>{
 const routes=[{id:'v',region:'Johto',name:'Violet City',connections:[{name:'Ruins of Alph',direction:'south',requires:null}]},{id:'r',region:'Johto',name:'Ruins of Alph',connections:[]},{id:'d',region:'Johto',name:'Dark Cave',connections:[]}];
 const before=JSON.stringify(routes),x=A.rockSmashSourcePlan(routes,'Old Amber','Johto',T);
 assert.deepEqual(x.plan.stops,['v','r','d']);assert.equal(x.plan.start,'v');assert.deepEqual(x.unresolved,['Cliff Cave']);assert.equal(x.plan.legs[2].status,'No sourced chain');assert.equal(JSON.stringify(routes),before);
 assert.equal(A.rockSmashSourcePlan(routes,'Heart Scale','Johto',T).plan,null);
});
