const test=require('node:test'),assert=require('node:assert/strict'),S=require('../v5-shiny-tiers.js');
test('the 2026 chart retains tier zero, all eight example bands, and explicit gender variants',()=>{
 const names=['Riolu','Chansey','Lapras','Gible','Shinx','Pikachu','Pidgey','Rattata'];
 const expect=[0,1,2,3,6,5,6,7];
 assert.deepEqual(names.map(n=>S.lookup(n).tier),expect);
 assert.equal(S.lookup('Oddish').tier,4);
 assert.equal(S.lookup('Lucario').anchor,447);
 assert.equal(S.lookup('Lucario').tier,0);
 assert.equal(S.lookup('Nidoran [F]').tier,6);
 assert.equal(S.lookup('Nidoran♂').tier,5);
 assert.equal(S.lookup('Nidoran'),null);
});
test('chart anchors override rule-based families; uncertain forms and untiered species remain unset',()=>{
 assert.equal(S.lookup('Nincada').tier,2);
 assert.equal(S.lookup('Ninjask').tier,2);
 assert.equal(S.lookup('Shedinja').tier,0);
 assert.equal(S.lookup('Ariados').tier,4);
 assert.equal(S.lookup('Wooper (Paldea)'),null);
 assert.equal(S.lookup('Mewtwo'),null);
 assert.equal(S.lookup('constructor'),null);
 assert.equal(S.lookup('Mr Mime').tier,2);
 assert.equal(S.lookup('Farfetch’d').tier,3);
});
test('alpha labels distinguish species tier from shiny alpha scoring; unmatched labels are not asserted',()=>{
 assert.equal(S.alertTier('Alpha','Alpha Ariados').tier,4);
 assert.match(S.alertBadge('Alpha','Ariados'),/Species tier 4 · 2026/);
 assert.match(S.alertBadge('Swarm','Lucario'),/Shiny tier 0 · 2026/);
 assert.equal(S.alertBadge('Legendary','Mewtwo'),'');
 assert.equal(S.alertBadge('Phenomenon','Route 6 dust cloud'),'');
 assert.doesNotMatch(S.badge('<script>',{unknown:true}),/<script>/);
});
