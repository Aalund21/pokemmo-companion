'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');

test('Wellspring Cave separates the Route 3 Plasma rescue from basement trainers',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const cave=read('Wellspring Cave','Unova');
 const plasma=cave.trainers.filter(t=>/^npc:unova:team-plasma-grunt-[123]$/.test(t.id));
 assert.equal(plasma.length,3);
 for(const t of plasma){
  assert.equal(t.floor,'1F');
  assert.match(t.location,/Route 3.*Cheren.*single battle and a Double Battle/);
  assert.match(t.location,/not been matched to an individual battle slot/);
  assert.match(t.source,/FQnWFZ_UYdY/);
  assert.equal(t.team[0].species,null);
  assert.equal(t.rematchListed,false);
  assert.ok(!Object.values(cave.scriptLinks).includes(t.id));
 }
 assert.ok(cave.trainers.filter(t=>t.floor==='B1F').every(t=>!String(t.location).includes('Team Plasma rescue')));
});
