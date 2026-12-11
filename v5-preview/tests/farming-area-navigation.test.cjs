const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),A=require('../v5-reference.js');
test('farming links require exact unique same-region areas and reuse the existing route opener',()=>{
 const routes=[{id:'kanto:route-12',region:'Kanto',name:'Route 12'},{id:'unova:route-12',region:'Unova',name:'Route 12'},{id:'unova:giant-chasm',region:'Unova',name:'Giant Chasm'}];
 assert.equal(A.farmingAreaReference(routes,'Kanto','Route 12'),'kanto:route-12');
 assert.equal(A.farmingAreaReference(routes,'Unova','Route 12'),'unova:route-12');
 assert.equal(A.farmingAreaReference(routes,' kanto ','route 12'),'kanto:route-12');
 assert.equal(A.farmingAreaReference(routes,'Hoenn','Route 12'),null);
 assert.equal(A.farmingAreaReference(routes,'Unova','Giant Chasm (Forest)'),null);
 assert.equal(A.farmingAreaReference(routes,null,'Route 12'),null);
 assert.equal(A.farmingAreaReference([...routes,{id:'other',region:'Kanto',name:'Route 12'}],'Kanto','Route 12'),null);
 const ui=fs.readFileSync(require.resolve('../v5-reference-ui.js'),'utf8');assert.match(ui,/window\.v5OpenAreaReference\(id\)/);assert.match(ui,/Exact area link unavailable/);
});

test('recovered Sevii farming link resolves while uncertain floor or regional qualifiers remain unlinked',()=>{
 const rows=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
 assert.equal(A.farmingAreaReference(rows,'Kanto','Kindle Road'),'kanto:kindle-road');
 assert.equal(A.farmingAreaReference(rows,'Hoenn','Hoenn Victory Road'),null);
 assert.equal(A.farmingAreaReference(rows,'Unova','Giant Chasm (Forest)'),null);
 const leads=A.communityFarmingReferences('Old Amber');assert(leads.some(x=>x.region==='Kanto'&&x.areas.includes('Kindle Road')));
});
