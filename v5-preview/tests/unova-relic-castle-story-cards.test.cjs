'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
const routes=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8');
const read=createReferenceIndex(routes);
test('Relic Castle story cards show the right floors and descent without guessing individual Grunts',()=>{
 const area=read('Relic Castle','Unova');
 const pick=n=>area.trainers.find(t=>t.id==='npc:unova:relic-castle:team-plasma-grunt-'+n);
 for(const [ids,floor,next] of [[[3],'B1F',/quicksand.*B2F/],[[4,5],'B2F',/both Grunts.*southern quicksand.*B3F/],[[6,7],'B3F',/both Grunts.*western quicksand.*B4F/]]){
  for(const n of ids){
   const t=pick(n);
   assert.equal(t.floor,floor);
   assert.match(t.location,/Dragonspiral Tower/);
   assert.match(t.location,next);
   assert.ok(t.team.every(p=>p.species==null));
   assert.ok(!Object.values(area.scriptLinks).includes(t.id));
  }
 }
 assert.match(pick(8).location,/B4F/);
 assert.match(pick(9).location,/B4F/);
 assert.doesNotMatch(pick(10).location||'',/Dragonspiral Tower/);
 const scene=area.npcs.find(n=>n.id.endsWith(':ghetsis-story-clue'));
 assert.equal(scene.kind,'Story dialogue');
 assert.match(scene.role,/Nacrene Museum/);
});
