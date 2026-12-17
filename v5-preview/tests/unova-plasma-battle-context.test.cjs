'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
test('Unova Plasma cards give the context of the exact battle group while retaining roster uncertainty',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const pin=read('Pinwheel Forest','Unova').trainers.filter(t=>/^npc:unova:pinwheel-forest:grunt[1-4]$/.test(t.id));
 assert.equal(pin.length,4);
 assert.ok(pin.every(t=>t.floor==='Inner'&&/Dragon Skull recovery after Lenora’s Gym/.test(t.location)&&t.team.every(m=>m.species===null)));
 const tower=read('Dragonspiral Tower','Unova').trainers.filter(t=>/^npc:unova:dragonspiral-tower:grunt-[1-9]$/.test(t.id));
 assert.equal(tower.length,9);
 assert.equal(tower.filter(t=>t.floor==='4F'&&t.location.includes('before the ring-shaped passage')).length,5);
 assert.equal(tower.filter(t=>t.floor==='6F'&&t.location.includes('rooftop conversation with N is not a battle')).length,4);
 assert.deepEqual(tower.find(t=>t.id.endsWith('grunt-4')).team.map(m=>m.species),['Liepard','Liepard']);
 const relic=read('Relic Castle','Unova').trainers.filter(t=>/^npc:unova:relic-castle:team-plasma-grunt-[89]$/.test(t.id));
 assert.equal(relic.length,2);
 assert.ok(relic.every(t=>t.floor==='B4F'&&t.location.includes('not the early fossil visit')&&t.team.every(m=>m.species===null)));
});
