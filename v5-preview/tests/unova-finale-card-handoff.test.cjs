'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
const home=require('../routes/unova-nuvema-town.json');

test('Unova trainer cards separate Zekrom, N, Ghetsis, and the automatic dialogue',()=>{
 const castle=read("N's Castle",'Unova');
 const n=castle.trainers.find(t=>t.id==='npc:unova:n-s-castle:n');
 const g=castle.trainers.find(t=>t.id==='npc:unova:n-s-castle:team-plasma-leader-ghetsis');
 assert.match(n.location,/Elite Four.*story capture of Zekrom.*battle N.*Ghetsis is the next fight/);
 assert.match(g.location,/defeating N.*Ghetsis battle.*ending scene.*downstairs.*automatic dialogue.*no extra battle/);
});
test('the canonical Looker card and hosted card describe one dialogue, not a battle',()=>{
 const publicHome=read('Nuvema Town','Unova');
 const id='interaction:unova:nuvema-town:looker';
 const canonical=home.npcs.find(n=>n.id===id);
 const cards=publicHome.npcs.filter(n=>n.id===id);
 assert.equal(cards.length,1);
 for(const card of [canonical,...cards]){
  assert.match(card.location,/downstairs/i);
  assert.match(card.role,/automatically/);
  assert.deepEqual(card.itemIds,['super-rod']);
 }
 assert.match(canonical.role,/not a battle.*six-sage hunt is optional/);
 assert.ok(publicHome.gifts.some(g=>g.id==='super-rod'));
 assert.ok(!publicHome.trainers.some(t=>/looker/i.test(t.id)));
});
