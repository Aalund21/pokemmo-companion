const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-personal-events.js');const now=Date.parse('2026-11-29T22:00:00Z'),H=3600000;
test('historical species observations preserve flags and do not infer OT',()=>{const f={species:1,kind:'catch',at:now-H,confirmed:true},r=A.dex({1:{shiny:true}},[],['Bulbasaur'],f,now);assert.deepEqual(r.dex[1],{shiny:true,seen:true});assert.equal(r.history[0].ot,false);assert.equal(A.dex(r.dex,r.history,['Bulbasaur'],f,now).applied,false);assert.throws(()=>A.dex(r.dex,r.history,['Bulbasaur'],{...f,ot:true},now));assert.throws(()=>A.dex({},[],['Bulbasaur'],{...f,kind:'seen',ot:true},now));});
test('plant, water and harvest share one existing crop timer',()=>{const c=[{name:'Belue',hours:42}],f={kind:'plant',berry:'Belue',location:'Bed 1',plots:12,newId:'a',at:now-H,confirmed:true},p=A.farm([],[],c,f,now);assert.equal(p.batches[0].growth,42);assert.equal(A.maturityReminders(p.batches,now)[0].at,now+41*H);assert.equal(A.farm(p.batches,p.history,c,f,now).applied,false);assert.throws(()=>A.farm(p.batches,p.history,c,{...f,at:now,newId:'b'},now));const w=A.farm(p.batches,p.history,c,{kind:'water',id:'a',at:now,checkHours:5,confirmed:true},now);assert.equal(w.batches[0].observation.checkHours,5);assert.throws(()=>A.farm(w.batches,w.history,c,{kind:'inspect',id:'a',at:now-H,checkHours:1,confirmed:true},now));const h=A.farm(w.batches,w.history,c,{kind:'harvest',id:'a',at:now+42*H,quantity:42,confirmed:true},now+42*H);assert.equal(h.batches[0].actual,42);assert.equal(A.maturityReminders(h.batches,now).length,0);assert.equal(A.farm(h.batches,h.history,c,{kind:'harvest',id:'a',at:now+42*H,quantity:42,confirmed:true},now+42*H).applied,false)});

test('identical farm actions are idempotent but conflicting duplicate values are rejected',()=>{
 const c=[{name:'Belue',hours:42}],p=A.farm([],[],c,{kind:'plant',berry:'Belue',location:'Bed 2',plots:12,newId:'b',at:now-H,confirmed:true},now);
 const w={kind:'water',id:'b',at:now,checkHours:5,confirmed:true},q=A.farm(p.batches,p.history,c,w,now);
 assert.equal(A.farm(q.batches,q.history,c,{...w,checkHours:'5'},now).applied,false);
 assert.throws(()=>A.farm(q.batches,q.history,c,{...w,checkHours:6},now),/Conflicting inspection/);
 const h={kind:'harvest',id:'b',at:now+42*H,quantity:72,confirmed:true},v=A.farm(q.batches,q.history,c,h,h.at);
 assert.equal(A.farm(v.batches,v.history,c,h,h.at).applied,false);
 assert.throws(()=>A.farm(v.batches,v.history,c,{...h,quantity:71},h.at),/Conflicting harvest/);
 assert.equal(v.batches[0].actual,72);
});
