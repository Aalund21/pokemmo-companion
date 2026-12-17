'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
test('Unova cards distinguish the two Cheren battles and the Nimbasa rescue from its Bicycle gift',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const inputs=[
  ['Nimbasa City','npc:unova:nimbasa-city:team-plasma-grunt',/Route 4 entrance.*Day-Care man.*Bicycle is separate/],
  ['Route 4','npc:unova:route-4:rival-cheren',/after Castelia Gym.*not the Bianca encounter/],
  ['Route 5','npc:unova:route-5:rival-cheren',/after Elesa.*Alder meeting/],
 ];
 for(const [area,id,match] of inputs){
  const ref=read(area,'Unova'),rows=ref.trainers.filter(t=>t.id===id);
  a.equal(rows.length,1);
  a.match(rows[0].location,match);
  a.match(rows[0].source,/FQnWFZ_UYdY/);
  a.equal(rows[0].rematchListed,false);
  a.ok(!Object.values(ref.scriptLinks).includes(id));
 }
 a.ok(!read('Route 4','Unova').trainers.some(t=>t.id===inputs[2][1]));
 a.ok(!read('Route 5','Unova').trainers.some(t=>t.id===inputs[1][1]));
});
