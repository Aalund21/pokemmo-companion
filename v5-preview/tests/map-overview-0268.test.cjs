const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'..');
test('0.268 overview evidence has canonical bundle parity and remains unverified',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(path.join(dir,'v5-route-data.js'),'utf8')+'\nV5Routes;');
 for(const id of ["unova:undella-town","unova:lacunosa-town","kanto:celadon-city","kanto:saffron-city","hoenn:dewford-town","hoenn:route-105","hoenn:route-106","hoenn:route-107","hoenn:route-108","hoenn:route-109"]){
  const row=JSON.parse(fs.readFileSync(path.join(dir,'routes',id.replace(':','-')+'.json'),'utf8'));
  const bundled=routes.find(x=>x.id===id);assert.ok(bundled);assert.equal(JSON.stringify(bundled),JSON.stringify(row));
  assert.equal(row.visualMapEvidence.artworkPublished,false);assert.equal(row.visualMapEvidence.page,1);assert.equal(row.visualMapEvidence.panels.length,1);assert.match(row.visualMapEvidence.status,/unverified/);assert.ok(row.visualMapEvidence.observations[0].length>40);
 }
});
