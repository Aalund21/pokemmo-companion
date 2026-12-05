const test=require('node:test'),assert=require('node:assert/strict'),U=require('../v5-reference-intake-ui.js'),M=require('../v5-built-in-area-maps.js');
const coverage=M.anvilleExteriorCoverage('unova:anville-town',{id:'unova:anville-town'});
const landmarks=['a | fit | 100 | 100 | -4 | -10 | synthetic','b | fit | 700 | 100 | 8 | -10 | synthetic','c | fit | 100 | 700 | -4 | 2 | synthetic','d | check | 700 | 700 | 8 | 2 | synthetic'].join('\n');
test('Initial panel links reference without an image and makes no geometry claims',()=>{
 const q=U.assess(null,coverage);assert.equal(q.status,'source-located');assert.equal(q.terrain,null);
 const html=U.render(null,coverage);assert.ok(html.includes('Anville_Town_Spring_BW.png'));assert.ok(!html.includes('<img'));assert.ok(html.includes('never reviewed navigation'));
});
test('Local draft alignment checks landmark data and escapes invalid inputs',()=>{
 assert.equal(U.assess({landmarks},coverage).status,'aligned-candidate');
 assert.equal(U.assess({landmarks:'<script>alert(1)</script>'},coverage).status,'needs-review');
 assert.ok(!U.render({landmarks:'<script>alert(1)</script>'},coverage).includes('<script>'));
 assert.throws(()=>U.parseLandmarks('x | fit | | 100 | 1 | 2 | test'));
 assert.equal(U.normalize({landmarks:'x'.repeat(25000)}).landmarks.length,24000);
});
test('Candidate preview compiles supplied shapes separately and leaves verified count zero',()=>{
 const shapes=JSON.stringify([{id:'floor',terrain:'walk',points:[[150,150],[500,150],[500,500],[150,500]],reviewed:true}]);
 const q=U.assess({landmarks,shapes},coverage);assert.equal(q.status,'candidate-terrain');assert.equal(q.terrain.counts.reviewed,0);assert.ok(q.terrain.counts.candidate>0);
 const html=U.render({landmarks,shapes},coverage);assert.ok(html.includes('data-reference-terrain-counts'));assert.ok(!html.includes('data-terrain-pilot-action'));
 assert.equal(U.assess({landmarks,shapes:'bad json'},coverage).status,'needs-review');
});
