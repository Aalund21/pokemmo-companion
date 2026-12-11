const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),routes=vm.runInNewContext(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8')+'\nV5Routes;');
test('all five Victory Road story passage leads retain explicit evidence limits',()=>{
 for(const region of ["kanto","johto","hoenn","sinnoh","unova"]){
  const id=region+':victory-road',r=routes.find(x=>x.id===id);
  const c=JSON.parse(fs.readFileSync(path.join(root,'routes',region+'-victory-road.json'),'utf8'));
  assert.equal(JSON.stringify(r),JSON.stringify(c));
  const leads=r.navigationNotes.filter(n=>n.startsWith('Story passage lead:'));
  assert.equal(leads.length,1);
  assert.match(leads[0],/indexed excerpt only; current passage, optional bypasses and exact tiles unverified/);
  assert.match(leads[0],/forums\.pokemmo\.com/);
 }
});
