const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const F=require('../v5-map-reference-fallback.js'),D=require('../v5-directional-sketch-data.js');
const R=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
test('no-import reference directory exactly preserves all four region identities',()=>{
 const expected={Kanto:[97,46],Johto:[69,41],Hoenn:[82,54],Sinnoh:[90,60]};
 for(const [region,[count,positioned]] of Object.entries(expected)){
  const rows=F.directory(R,region);a.equal(rows.length,count);
  a.equal(rows.filter(r=>D[r.id]?.some(x=>Number.isFinite(x[2])&&Number.isFinite(x[3]))).length,positioned);
  a.ok(rows.every(r=>r.region===region));
  for(const r of rows)a.equal(F.exactArea(rows,r.name)?.id,r.id,r.name);
 }
 a.deepEqual(F.directory(R,'Unova'),[]);a.deepEqual(F.directory(R,'unova2'),[]);
});
test('exact reference selection rejects incomplete, other-region and ambiguous names',()=>{
 const k=F.directory(R,'Kanto'),j=F.directory(R,'Johto');
 a.equal(F.exactArea(k,'Route 1').id,'kanto:route-1');
 a.equal(F.exactArea(j,'Route 1'),null);
 a.equal(F.exactArea(k,'Route'),null);
 a.equal(F.exactArea(k,'Pallet Town · Player house'),null);
 a.equal(F.exactArea([{id:'1',name:'Route 1'},{id:'2',name:'Route 1'}],'Route 1'),null);
});
test('source-listed connections retain access requirements without asserting a walk or fuzzy match',()=>{
 const k=F.directory(R,'Kanto'),p=F.exactArea(k,'Pallet Town');
 a.deepEqual(F.connections(k,p),[{id:'kanto:route-1',name:'Route 1',direction:'north',requires:[]},{id:'kanto:route-21',name:'Route 21',direction:'south',requires:['Surf']}]);
 a.deepEqual(F.connections(k,{id:p.id,connections:[{name:'Route'},{name:'New Bark Town'},{name:p.name}]}),[]);
 a.deepEqual(F.connections(k,{id:p.id,connections:[{name:'Route 1',requires:null}]}),[{id:'kanto:route-1',name:'Route 1',direction:'',requires:null}]);
});
