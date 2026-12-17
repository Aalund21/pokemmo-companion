'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');

test('Eterna City exposes Jupiter’s first story battle without guessing any roster or marker',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const eterna=read('Eterna City','Sinnoh');
 const records=eterna.trainers.filter(t=>t.id==='npc:sinnoh:eterna-city:commander-jupiter');
 assert.equal(records.length,1);
 const [jupiter]=records;
 assert.match(jupiter.location,/defeating Gardenia.*use Cut.*free the Cycle Shop owner/);
 assert.match(jupiter.location,/Bicycle at the Cycle Shop.*not a battle reward/);
 assert.match(jupiter.source,/szc-4-JF2xg/);
 assert.deepEqual(jupiter.team,[]);
 assert.equal(jupiter.listedReward,null);
 assert.equal(jupiter.rematchListed,false);
 assert.ok(!Object.values(eterna.scriptLinks).includes(jupiter.id));
 assert.ok(!read('Spear Pillar','Sinnoh').trainers.some(t=>t.id===jupiter.id));
});
