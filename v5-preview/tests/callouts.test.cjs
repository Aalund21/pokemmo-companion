const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-callouts.js');const now=Date.parse('2026-11-29T22:00:00Z'),r={id:'private-id',kind:'Alpha',region:'Unova',label:'Synthetic',area:'Route X',channel:null,observedAt:now-60000,spawnAt:null,durationMinutes:null,expiresAt:null,endedAt:null,trainer:'private'};
test('copy preserves unknown timing and strips private fields from export',()=>{const s=A.format(r,now);assert.ok(s.includes('CH unknown'));assert.ok(s.includes('Expiry unknown'));assert.ok(!s.includes('private'));const x=A.share(r,now);assert.equal(x.expiresAt,null);assert.ok(!Object.hasOwn(x,'trainer'));assert.ok(!Object.hasOwn(x,'id'));assert.throws(()=>A.format({...r,label:'A\nB'},now));assert.throws(()=>A.format({...r,endedAt:now},now));assert.throws(()=>A.format({...r,expiresAt:now},now))});
test('filters distinguish ended from unknown expiry',()=>{const rows=[r,{...r,id:'closed',endedAt:now},{...r,id:'hoenn',region:'Hoenn'}];assert.equal(A.filter(rows,{region:'Unova'},now).length,1);assert.equal(A.filter(rows,{status:'closed'},now).length,1);assert.equal(A.filter(rows,{status:'all'},now).length,3)});

test('old sightings remain in history but cannot be copied or exported as a recent callout',()=>{
 const stale={...r,observedAt:now-30*60000-1};
 assert.equal(A.filter([stale],{status:'all'},now).length,1);
 assert.throws(()=>A.format(stale,now),/older than 30 minutes/);
 assert.throws(()=>A.share(stale,now),/older than 30 minutes/);
 assert.ok(A.format({...r,observedAt:now-30*60000},now).includes('Expiry unknown'));
});

test('direct expiry can be copied accurately but is not misrepresented in v1 export',()=>{const q={...r,expiresAt:now+60000,expirySource:'directly-entered'};assert.ok(A.format(q,now).includes('Reported ends'));assert.throws(()=>A.share(q,now),/v1 export requires known spawn/);});

test('export and import share exact timing validation and valid packets round-trip',()=>{for(const q of [r,{...r,spawnAt:now-120000,durationMinutes:5,expiresAt:now+180000}]){const p=A.share(q,now);assert.deepEqual(A.incoming(p,now),p)}for(const q of [{...r,expiresAt:now+60000},{...r,spawnAt:now+1000},{...r,durationMinutes:5},{...r,spawnAt:now-120000,durationMinutes:5,expiresAt:now+100000},{...r,observedAt:now-1000.5},{...r,expiresAt:Infinity}])assert.throws(()=>A.share(q,now));});
