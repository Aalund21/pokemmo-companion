'use strict';
const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-route-tools.js');
const johto=require('../routes/johto-indigo-plateau.json'),sinnoh=require('../routes/sinnoh-pokemon-league.json');
test('Johto league initial and later rosters preserve independent stage identity and partial moves',()=>{
 for(const [name,count,initial,reward,slots] of [['Elite Four Will',8,5040,0,5],['Elite Four Koga',8,5280,0,5],['Elite Four Bruno',8,5520,0,5],['Elite Four Karen',8,5640,0,5],['Champion Lance',6,30600,66000,6]]){
  const t=johto.trainers.find(x=>x.name===name);a.ok(t);a.equal(t.team.length,slots);a.equal(t.listedReward,initial);a.equal(A.battleStages(t).length,count+1);a.deepEqual(A.selectBattleStage(t,'initial').team,t.team);
  a.ok(t.team.every(p=>p.species&&p.level<100&&p.moves.length===4&&p.ability&&p.heldItem));
  a.equal(new Set(t.rematchStages.map(s=>s.stage)).size,count);
  for(const [i,s] of t.rematchStages.entries()){
   const chosen=A.selectBattleStage(t,'rematch:'+s.stage);a.deepEqual(chosen.team,s.team);a.equal(chosen.battleStageReference,s.source);a.equal(chosen.listedReward,reward);a.equal(s.team.length,6);a.match(s.rotation,/independent/i);
   for(const p of s.team){a.equal(p.level,100);a.ok(p.species&&p.ability&&p.heldItem);a.equal(p.moves.length,name==='Elite Four Will'&&i===4&&p.species==='Jynx'?3:name==='Elite Four Koga'&&i===3&&p.species==='Ditto'?1:4);}
  }
 }
 const k=johto.trainers.find(t=>t.name==='Elite Four Koga'),l=johto.trainers.find(t=>t.name==='Champion Lance'),w=johto.trainers.find(t=>t.name==='Elite Four Will');
 a.deepEqual(k.rematchStages[3].team.find(p=>p.species==='Ditto').moves,['Transform']);a.ok(!w.rematchStages[4].team.find(p=>p.species==='Jynx').moves.includes('Petal Dance'));a.equal(l.rematchStages[0].team[5].ability,'Multiscale');
});
test('Sinnoh initial and later league references preserve exact slots and separate historical Flint evidence',()=>{
 for(const [name,rev,initial,first,last,reward,rematch] of [['Elite Four Lucian',67103,[['Gallade',54],['Bronzong',52],['Alakazam',53],['Mr. Mime',52],['Espeon',53]],'Noctowl','Medicham',0,0],['Champion Cynthia',68749,[['Spiritomb',54],['Roserade',54],['Milotic',54],['Togekiss',55],['Lucario',55],['Garchomp',56]],'Glaceon','Clefable',36960,66000]]){
  const t=sinnoh.trainers.find(x=>x.name===name);a.deepEqual(t.team.map(p=>[p.species,p.level]),initial);a.equal(t.listedReward,reward);a.equal(t.rematchListed,true);a.equal(A.battleStages(t).length,9);
  a.ok(t.team.every(p=>p.moves.length===4&&p.ability&&p.heldItem));a.equal(t.rematchStages[0].team[0].species,first);a.equal(t.rematchStages[7].team[0].species,last);
  for(const [i,s] of t.rematchStages.entries()){a.equal(s.team.length,6);a.equal(s.listedReward,rematch);a.equal(s.listedBattlePoints,name==='Champion Cynthia'?2000:undefined);a.match(s.source,new RegExp('oldid='+rev));a.match(s.rotation,/independent/i);for(const [j,p] of s.team.entries()){a.equal(p.level,100);a.equal(p.moves.length,name==='Elite Four Lucian'&&i===6&&j===5?3:4);a.ok(p.ability&&p.heldItem);}}
 }
 const f=sinnoh.trainers.find(t=>t.name==='Elite Four Flint'),h=f.rematchStages[0];a.deepEqual(f.team.map(p=>[p.species,p.level]),[['Infernape',53],['Houndoom',52],['Magmortar',54],['Rapidash',52],['Flareon',53]]);a.ok(f.team.every(p=>p.moves.length===4&&p.ability&&p.heldItem));
 a.equal(h.stage,'Partial reference — Rematch');a.equal(h.listedReward,null);a.equal(h.team[0].ability,undefined);a.equal(h.team[0].moves.length,1);a.equal(f.rematchStages[1].team[0].species,'Heat Rotom');a.equal(f.rematchStages[1].team[0].moves.length,3);a.equal(sinnoh.trainers.find(t=>t.name==='Champion Cynthia').rematchStages[5].team[0].species,'Rayquaza');a.equal(sinnoh.trainers.find(t=>t.name==='Rival Barry').teamVariants.length,3);
});
test('Johto and Sinnoh league canonical records match the runtime bundle',()=>{const fs=require('node:fs'),vm=require('node:vm');const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);for(const r of [johto,sinnoh])a.equal(JSON.stringify(routes.find(x=>x.id===r.id)),JSON.stringify(r));});
