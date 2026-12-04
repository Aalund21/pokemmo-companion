const test=require('node:test'),a=require('node:assert/strict'),api=require('../v5-build-lead-transfer.js');
const row={kind:"listed-item",target:"TM - False Swipe",area:"Route 104",region:"Hoenn",source:"https://example.test",scope:"private",confirmed:true,cash:123,requires:["Cut"],pathStatus:"listed-path-review"};
const store=()=>{const m=new Map();return {m,getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
test("reference-only transfer strips private and approval fields",()=>{const s=store();api.put(s,row,100);const result=api.take(s,101);a.deepEqual(Object.keys(result).sort(),["area","kind","region","source","target"]);a.equal(result.target,row.target);a.equal(api.take(s,102),null)});
test("expired or future transfer removed",()=>{for(const time of [99,600100]){const s=store();api.put(s,row,100);a.throws(()=>api.take(s,time));a.equal(s.m.size,0)}});
test("invalid lead rejected",()=>{const s=store();for(const patch of [{source:"javascript:alert(1)"},{target:""},{kind:"owned"}])a.throws(()=>api.put(s,{...row,...patch},100));a.equal(s.m.size,0)});
test("discard is explicit",()=>{const s=store();api.put(s,row,100);api.clear(s);a.equal(api.take(s,101),null)});
