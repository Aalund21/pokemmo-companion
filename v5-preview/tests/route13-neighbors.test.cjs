const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const A=require('../v5-route-tools.js'),canonical=require('../routes/kanto-route-13.json');
test('Kanto Route 13 lists both neighbors without implying traversal or assigning direction',()=>{
 const file=path.join(__dirname,'../v5-route-data.js');
 const routes=JSON.parse(JSON.stringify(vm.runInNewContext(fs.readFileSync(file,'utf8')+'\nV5Routes;')));
 const start='kanto:route-13';
 assert.deepEqual(routes.find(r=>r.id===start),canonical);
 const g=A.connections(A.validate(routes)),edges=g.edges.filter(e=>e.from===start);
 assert.deepEqual(edges.map(e=>[e.to,e.direction,e.requires]),[['kanto:route-12','Unknown',null],['kanto:route-14','Unknown',null]]);
 for(const {to} of edges){
  assert.equal(A.referencePath(routes,start,to).unknownRequirements,true);
  assert.equal(A.referencePath(routes,start,to,{available:['Cut','Surf']}).status,'No sourced chain');
 }
 assert.equal(canonical.map.coordinates,null);
});
