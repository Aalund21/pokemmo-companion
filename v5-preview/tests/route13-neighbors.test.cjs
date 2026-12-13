const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const A=require('../v5-route-tools.js'),canonical=require('../routes/kanto-route-13.json');
test('Kanto Route 13 retains unknown compass directions while reviewed ordinary walking access is distinct from the eastern Snorlax crossing',()=>{
 const file=path.join(__dirname,'../v5-route-data.js');
 const routes=JSON.parse(JSON.stringify(vm.runInNewContext(fs.readFileSync(file,'utf8')+'\nV5Routes;')));
 const start='kanto:route-13';
 assert.deepEqual(routes.find(r=>r.id===start),canonical);
 const g=A.connections(A.validate(routes)),edges=g.edges.filter(e=>e.from===start);
 assert.deepEqual(edges.map(e=>[e.to,e.direction,e.requires]),[['kanto:route-12','Unknown',[]],['kanto:route-14','Unknown',[]]]);
 for(const {to} of edges){
  const adjacent=A.referencePath(routes,start,to,{available:[],avoidUnreviewedThrough:true});
  assert.equal(adjacent.status,'Source-listed chain');
  assert.equal(adjacent.unknownRequirements,false);
  assert.equal(adjacent.steps.length,1);
 }
 const p=available=>A.referencePath(routes,start,'kanto:lavender-town',{available,avoidUnreviewedThrough:true});
 assert.equal(p([]).status,'No sourced chain');
 assert.equal(p(['Cut','Surf','Route 16 Snorlax cleared']).status,'No sourced chain');
 const coastal=p(['Route 12 Snorlax cleared']);
 assert.equal(coastal.status,'Source-listed chain');
 assert.deepEqual(coastal.steps.map(e=>e.to),['kanto:route-12','kanto:lavender-town']);
 assert.deepEqual(coastal.required,['Route 12 Snorlax cleared']);
 assert.equal(canonical.map.coordinates,null);
});
