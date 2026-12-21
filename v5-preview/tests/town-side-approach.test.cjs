const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('town-side approach notes distinguish entrance, isolated ledge and full gated crossing',()=>{
 const routes=new Function(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+';return V5Routes')();
 for(const [id,phrase,source] of [['hoenn:verdanturf-town','isolated Route 116 ledge','hoenn'],['sinnoh:floaroma-town','north entrance of Ravaged Path','sinnoh']]){
  const r=routes.find(x=>x.id===id),canonical=require('../routes/'+id.replace(':','-')+'.json');
  a.deepEqual(r,canonical);a.equal(r.map.coordinates,null);
  const note=r.navigationNotes.find(x=>x.includes(phrase));a.ok(note);a.match(note,/Rock Smash/);a.match(note,/current conditions unverified/);
  a.ok(r.additionalSources.some(x=>x.url.includes('walkthrough-'+source)));
  // This remains a cave-entrance check: Floaroma's separately reviewed Meadow
  // gate does not change the Route 204 or Route 205 approaches.
  const approaches=id==='sinnoh:floaroma-town'?r.connections.filter(x=>['Route 204','Route 205'].includes(x.name)):r.connections;
  a.equal(approaches.length,2);
  a.ok(approaches.every(x=>x.requires===null));
 }
});
