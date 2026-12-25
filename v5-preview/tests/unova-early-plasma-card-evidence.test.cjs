'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
const find=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));

test('early Unova Plasma cards show the required story handoffs without inventing teams',()=>{
  const dreamyard=find('Dreamyard','Unova');
  const grunts=dreamyard.trainers.filter(t=>/^npc:unova:dreamyard:grunt-[12]$/.test(t.id));
  assert.equal(grunts.length,2);
  const castelia=find('Castelia City','Unova');
  const cityGrunt=castelia.trainers.find(t=>t.id==='npc:unova:castelia-city:team-plasma-grunt');
  assert.match(cityGrunt.location,/before challenging Burgh.*Ghetsis.*Yache Berry.*not from the Grunt battle/);
  for(const [area,trainer,levels] of [
    ...grunts.map(g=>[dreamyard,g,[10]]),[castelia,cityGrunt,[17,17]]
  ]){
    assert.deepEqual(Array.from(trainer.team,p=>p.level),levels);
    if(area===dreamyard)assert.ok(trainer.team.every(p=>p.species==null));
    else{assert.deepEqual(Array.from(trainer.team,p=>p.species),['Sandile','Sandile']);assert.match(trainer.source,/oldid=67226$/);assert.match(trainer.teamStatus,/source-listed species and levels.*not independently verified/);}
    assert.ok(!Object.values(area.scriptLinks).includes(trainer.id));
  }
  for(const grunt of grunts){
    assert.match(grunt.location,/Striaton Gym.*Cut.*both Grunts.*Munna.*Fennel/);
    assert.match(grunt.teamStatus,/Patrat and Purrloin.*two fights.*not confirmed/);
    assert.ok(grunt.additionalSources.some(url=>url.includes('1480302')));
  }
});
