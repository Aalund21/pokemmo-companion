'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
test('Iron Island lists the optional partner finale separately from Riley’s two gift cards',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const iron=read('Iron Island','Sinnoh');
 const finale=iron.trainers.filter(t=>t.id==='npc:sinnoh:iron-island:galactic-escort-finale');
 assert.equal(finale.length,1);
 assert.match(finale[0].location,/optional escort.*Riley joins.*separate from receiving Strength/);
 assert.deepEqual(finale[0].team,[]);
 assert.equal(finale[0].listedReward,null);
 assert.equal(finale[0].rematchListed,false);
 assert.deepEqual(iron.npcs.find(n=>n.id.endsWith(':riley')).itemIds,['riley-riolu-egg']);
 assert.deepEqual(iron.npcs.find(n=>n.id.endsWith(':riley-strength')).itemIds,['riley-hm-strength']);
 assert.deepEqual(iron.scriptLinks,{});
});
