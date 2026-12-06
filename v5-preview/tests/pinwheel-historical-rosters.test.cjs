const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js'),r=require('../routes/unova-pinwheel-forest.json');
test('Pinwheel historical named teams preserve source levels and unresolved matches',()=>{
 A.validate([r]);
 const expected={"juliet":["Cottonee","Petilil"],"homer":["Roggenrola"],"keita":["Tympole","Tympole","Tympole"],"zachary":["Venipede","Lillipup"],"kentaro":["Timburr"],"lee":["Timburr"],"sammy":["Munna"],"eva":["Woobat","Woobat","Woobat"],"forrest":["Herdier"],"nicholas":["Venipede","Timburr"],"audra":["Pansage"],"irene":["Panpour"],"miguel":["Pansear"]};
 const candidates=r.trainers.filter(t=>t.teamSource);
 assert.equal(candidates.length,13);
 assert.equal(candidates.flatMap(t=>t.team).length,20);
 for(const t of candidates){const key=t.id.split(':').at(-1);assert.deepEqual(t.team.map(p=>p.species),expected[key]);assert.match(t.teamStatus,/unverified/);assert.ok(t.teamSource.includes('1480302'));}
 for(const t of r.trainers.filter(t=>!expected[t.id.split(':').at(-1)])){assert.ok(t.team.every(p=>p.species===null));assert.ok(!t.teamSource);}
 assert.equal(r.trainers.length,20);
});
