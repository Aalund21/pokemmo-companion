const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('new Sevii catalog records are canonical and do not invent map geometry',()=>{
 const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 for(const area of ['lost-cave','pattern-bush','canyon-entrance','five-isle-meadow']){
  const id='kanto:'+area;
  const matches=rows.filter(r=>r.id===id);
  assert.equal(matches.length,1,id);
  const row=matches[0];
  assert.deepEqual(row,JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+area+'.json'),'utf8')));
  assert.equal(row.map.coordinates,null,id);
  assert.equal(new Set(row.items.map(i=>i.id)).size,row.items.length,id);
  assert.equal(new Set(row.trainers.map(t=>t.id)).size,row.trainers.length,id);
 }
});
