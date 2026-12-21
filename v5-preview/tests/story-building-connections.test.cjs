const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A=require('../v5-route-tools.js');
const home=path.join(__dirname,'..');
const records=vm.runInNewContext(fs.readFileSync(path.join(home,'v5-route-data.js'),'utf8')+'\nV5Routes;');
const {byId,edges}=A.connections(records);
test('six story buildings resolve both ways without adding tile or progress evidence',()=>{
 for(const [city,building] of [["johto:blackthorn-city","johto:blackthorn-gym"],["sinnoh:canalave-city","sinnoh:canalave-gym"],["sinnoh:canalave-city","sinnoh:canalave-library"],["sinnoh:pastoria-city","sinnoh:pastoria-gym"],["sinnoh:snowpoint-city","sinnoh:snowpoint-gym"],["sinnoh:veilstone-city","sinnoh:veilstone-gym"]]){
  const canonical=JSON.parse(fs.readFileSync(path.join(home,'routes',building.replace(':','-')+'.json'),'utf8'));
  assert.equal(JSON.stringify(byId.get(building)),JSON.stringify(canonical));
  const related=edges.filter(e=>e.from===building||e.to===building);
  assert.equal(related.length,2);
  assert.ok(related.some(e=>e.from===city&&e.to===building));
  assert.ok(related.some(e=>e.from===building&&e.to===city));
  assert.ok(related.every(e=>e.requires===null));
  assert.equal(canonical.map.status,'external-reference-only');
  assert.equal(canonical.map.coordinates,null);
  assert.equal(canonical.items.length+canonical.trainers.length,0);
 }
});
test('Blackthorn Gym is not a bypass for Dragon’s Den',()=>{
 const edge=edges.find(e=>e.from==='johto:blackthorn-city'&&e.to==='johto:dragon-s-den');
 assert.ok(edge);
 assert.equal(JSON.stringify(edge.requires),JSON.stringify(['Surf','Clair defeated']));
 assert.ok(!edges.some(e=>e.from==='johto:blackthorn-gym'&&e.to==='johto:dragon-s-den'));
});
