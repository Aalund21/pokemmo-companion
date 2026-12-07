const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {auditGiftLinks}=require('../tools/gift-link-audit.cjs');
const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
test('remaining gift associations have explicit review categories, without changing collection data',()=>{
 const before=JSON.stringify(rows),a=auditGiftLinks(rows);
 assert.equal(a.areas,348);assert.equal(a.gifts,a.linked+a.unlinked.length);
 assert.equal(a.unlinked.length,43);
 assert.deepEqual(a.counts,{'gym-card-needed':18,'trade-held-item':5,'story-battle-review':3,'non-npc-interaction':1,'multi-battle-condition':4,'phone-or-rematch-unverified':8,'identity-or-source-review':4});
 assert.equal(new Set(a.unlinked.map(x=>x.area+'/'+x.itemId)).size,43);
 assert.ok(a.unlinked.every(x=>x.source&&x.location));
 assert.equal(JSON.stringify(rows),before);
});
test('unknown and malformed references remain visible rather than implying a valid association',()=>{
 const a=auditGiftLinks([{id:'test:area',items:[{id:'g',kind:'gift'},{id:'x',kind:'gift'}],trainers:[{id:'t'}],npcs:[{id:'n',itemIds:['missing']}],battleRewardReferences:[{trainerId:'t',stage:'story',itemIds:['g']},{trainerId:'wrong',stage:'story',source:'s',verification:'v',itemIds:['x']}] }]);
 assert.equal(a.linked,0);assert.equal(a.counts.unclassified,2);assert.equal(a.invalid.length,3);
});
test('a valid reference counts once even with multiple sources or repeat stages',()=>{
 const a=auditGiftLinks([{id:'test:area',items:[{id:'g',kind:'gift'}],trainers:[{id:'t'}],npcs:[{id:'n',itemIds:['g']}],battleRewardReferences:['story','rematch'].map(stage=>({trainerId:'t',stage,source:'s',verification:'v',itemIds:['g']}))}]);
 assert.equal(a.linked,1);assert.equal(a.unlinked.length,0);assert.equal(a.invalid.length,0);
});
