'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{limiter}=require('../sync-http.cjs');
function previous({clock,windowMs,maxKeys}){
 const buckets=new Map();
 return (key,limit)=>{const now=clock();for(const [k,v] of buckets)if(v.until<=now)buckets.delete(k);let b=buckets.get(key);if(!b){if(buckets.size>=maxKeys)return false;b={count:0,until:now+windowMs};buckets.set(key,b)}if(b.count>=limit)return false;b.count++;return true};
}
test('fixed-window optimization preserves 10000 deterministic valid decisions',()=>{
 let now=0,seed=31;const options={clock:()=>now,windowMs:25,maxKeys:12},a=previous(options),b=limiter(options);
 for(let i=0;i<10000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;now+=(seed%4===0?3:0);const key='k'+((seed>>>8)%20),limit=1+((seed>>>16)%4);assert.equal(b(key,limit),a(key,limit),'request '+i)}
});
test('rate limiter refuses clock regression, bad keys and bad limits without resetting live windows',()=>{
 let now=0;const l=limiter({clock:()=>now,windowMs:100,maxKeys:2});
 assert.equal(l('a',1),true);assert.equal(l('a',1),false);assert.equal(l('b',1),true);assert.equal(l('c',1),false);
 now=99;assert.equal(l('a',1),false);
 now=100;assert.equal(l('c',1),true);
 now=99;assert.equal(l('a',1),false);
 now=100;assert.equal(l('c',1),false);assert.equal(l('',1),false);assert.equal(l('x',0),false);
 now=NaN;assert.equal(l('x',1),false);
 now=200;assert.equal(l('x',1),true);
 for(const invalid of [{windowMs:0},{maxKeys:0},{clock:null}])assert.throws(()=>limiter(invalid));
});
test('burst capacity and exact window expiry remain bounded',()=>{
 let now=0;const l=limiter({clock:()=>now,windowMs:100,maxKeys:2048});
 for(let i=0;i<2048;i++)assert.equal(l('k'+i,1),true);
 assert.equal(l('overflow',1),false);now=99;assert.equal(l('overflow',1),false);
 now=100;assert.equal(l('overflow',1),true);assert.equal(l('overflow',1),false);
});
