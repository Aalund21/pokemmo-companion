const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-travel.js');
const f={start:'Kanto',current:'Kanto',destination:'Unova',firstTravel:'yes',badges:3,portAccess:'yes',previous:'',starter:'unknown'};
test('first travel gate never bypasses four badges',()=>{assert.equal(A.plan(f).state,'locked');assert.equal(A.plan({...f,badges:''}).state,'unknown');assert.equal(A.plan({...f,badges:4}).method,'captain');assert.equal(A.plan({...f,badges:4,portAccess:'unknown'}).state,'unknown');assert.equal(A.plan({...f,destination:'Kanto'}).state,'local')});
test('Mom returns only to previous region until port is accessible',()=>{const a={...f,current:'Unova',destination:'Kanto',firstTravel:'no',portAccess:'no',previous:'Kanto',starter:'yes'};assert.equal(A.plan(a).method,'mom');assert.equal(A.plan({...a,destination:'Hoenn'}).state,'conditional');assert.equal(A.plan({...a,starter:'unknown'}).state,'unknown');assert.equal(A.plan({...a,portAccess:'yes'}).method,'captain')});
test('later port access uses the current region without imposing the first-trip four-badge gate',()=>{
 const step={...f,current:'Hoenn',destination:'Kanto',firstTravel:'no',badges:2,portAccess:'yes',previous:'Unova',starter:'no'};
 const p=A.plan(step);
 assert.equal(p.method,'captain');
 assert.match(p.steps[0],/Slateport City/);
 assert.ok(p.steps.some(x=>x.includes('Kanto')));
 assert.equal(A.plan({...step,portAccess:'unknown'}).state,'unknown');
});
test('unknown previous region never grants a direct Mom trip',()=>{
 const step={...f,current:'Johto',destination:'Sinnoh',firstTravel:'no',portAccess:'no',starter:'yes'};
 assert.equal(A.plan(step).state,'unknown');
 assert.equal(A.plan({...step,previous:'Sinnoh'}).method,'mom');
 assert.equal(A.plan({...step,previous:'Unova'}).state,'conditional');
});
test('wiki terms are distinct and source-linked without claiming live raid access',()=>{
 assert.equal(new Set(A.wikiArticles.map(x=>x.id)).size,A.wikiArticles.length);
 for(const a of A.wikiArticles) assert.match(a.source,/^https:\/\/(support|forums)\.pokemmo\.com\//);
 assert.match(A.wikiArticles.find(x=>x.id==='return').body,/previous region only/);
 assert.match(A.wikiArticles.find(x=>x.id==='seasonal-raids').body,/historical/);
 assert.match(A.wikiArticles.find(x=>x.id==='raid-entry').body,/preformed link of four/);
});
