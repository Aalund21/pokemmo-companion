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
