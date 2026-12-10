const {test}=require('node:test'),a=require('node:assert/strict');
const {get,source}=require('../v5-dex-national-summary.js');
test('National reference carries all six positive default-form stats without altering the total',()=>{
 for(let i=1;i<=649;i++){
  const r=get(i);
  a.equal(r.stats.length,6);
  a.ok(r.stats.every(v=>Number.isInteger(v)&&v>0));
  a.equal(r.stats.reduce((n,v)=>n+v,0),r.total);
  a.equal(r.source,source);
 }
 a.deepEqual(get(1).stats,[45,49,49,65,65,45]);
 a.deepEqual(get(15).stats,[65,90,40,45,80,75]);
 a.deepEqual(get(649).stats,[71,120,95,120,95,99]);
 for(const id of [0,650,1.5,'1'])a.equal(get(id),null);
 get(1).stats[0]=1;
 a.equal(get(1).stats[0],45);
});
test('National training references include six EVs and reciprocal direct Gen I–V evolution links',()=>{
 const {trainingReference:r}=require('../v5-dex-national-summary.js');
 a.deepEqual(r(1),{evs:[0,0,0,1,0,0],previous:null,next:[2]});
 a.deepEqual(r(2),{evs:[0,0,0,1,1,0],previous:1,next:[3]});
 a.deepEqual(r(133).next,[134,135,136,196,197,470,471]);
 a.deepEqual(r(290).next,[291,292]);
 for(let id=1;id<=649;id++){
  const row=r(id);
  a.equal(row.evs.length,6);
  a.ok(row.evs.every(v=>Number.isInteger(v)&&v>=0&&v<=3));
  for(const next of row.next)a.equal(r(next).previous,id);
  if(row.previous)a.ok(r(row.previous).next.includes(id));
 }
 a.equal(r(650),null); r(1).next.push(649);a.deepEqual(r(1).next,[2]);
});
test('Base-stat rank compares all default forms by the six-stat sum and keeps ties',()=>{
 const {baseStatRank}=require('../v5-dex-national-summary.js');
 const totals=Array.from({length:649},(_,i)=>get(i+1).total);
 for(let id=1;id<=649;id++){
  const total=totals[id-1];
  a.deepEqual(baseStatRank(id),{total,count:649,rank:1+totals.filter(v=>v>total).length});
 }
 a.deepEqual(baseStatRank(493),{rank:1,total:720,count:649});
 a.deepEqual(baseStatRank(1),{rank:492,total:318,count:649});
 for(const id of [0,650,1.5,'1'])a.equal(baseStatRank(id),null);
});
