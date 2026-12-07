'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const J=require('../v5-hunt-journal.js');
const fields={species:'Pikachu',area:'Kanto, Viridian Forest',method:'horde5'};
const opened=()=>J.start(J.initial(),fields,1);
const log=(j,quantity,outcome='none')=>J.log(j,{quantity,outcome},2);
const memory=()=>({
  data:new Map(),
  setItem(key,value){this.data.set(key,value);},
  getItem(key){return this.data.get(key)??null;}
});
test('horde battles count Pokémon separately and do not equate shiny outcomes with ownership',()=>{
  let j=log(opened(),2);
  for(const outcome of ['fled','caught','fainted'])j=log(j,1,outcome);
  assert.deepEqual(J.totals(j.active),{battles:5,encounters:25,caught:1,fled:1,fainted:1,hatched:0});
  assert.equal(j.active.entries[0].outcome,'none');
  assert.equal(Object.hasOwn(j.active,'owned'),false);
  const h3=J.start(J.initial(),{...fields,method:'horde3'},3);
  assert.equal(J.totals(log(h3,5).active).encounters,15);
});
test('eggs add encounters but not battles or catches',()=>{
  const j=J.start(J.initial(),{...fields,method:'egg'},1);
  assert.deepEqual(J.totals(log(j,5,'hatched').active),{battles:0,encounters:5,caught:0,fled:0,fainted:0,hatched:1});
  assert.throws(()=>log(j,1,'caught'),/method/);
  assert.throws(()=>log(opened(),1,'hatched'),/method/);
});
test('validate fields and batches before mutation',()=>{
  for(const quantity of ['',0,-1,1.25,Infinity,'1e2','100001'])assert.throws(()=>log(opened(),quantity),/whole number/);
  assert.throws(()=>log(opened(),1,'invented'),/Choose a shiny outcome/);
  assert.throws(()=>J.start(J.initial(),{...fields,area:'  '},1),/Area/);
  assert.throws(()=>J.start(J.initial(),{...fields,method:'toString'},1),/method/);
  const j=opened(),next=log(j,1);
  assert.equal(j.active.entries.length,0);
  assert.equal(next.active.entries.length,1);
  assert.throws(()=>J.start(next,fields,2),/active hunt/);
});
test('undo, archive, resume and finish preserve accurate counts and history',()=>{
  const j=J.undo(log(log(opened(),10),1,'fled'));
  assert.equal(J.totals(j.active).encounters,50);
  assert.equal(J.totals(j.active).fled,0);
  const archived=J.finish(j,'archived',10);
  assert.equal(archived.active,null);
  assert.equal(archived.history[0].status,'archived');
  const resumed=J.resume(archived,0);
  assert.equal(resumed.history.length,0);
  assert.deepEqual(resumed.active,j.active);
  const finished=J.finish(log(resumed,1,'caught'),'completed',11);
  assert.equal(finished.history[0].status,'completed');
  assert.equal(J.totals(finished.history[0]).caught,1);
  assert.deepEqual(J.remove(finished,0).history,[]);
  assert.equal(finished.history.length,1);
});
test('local persistence controls scope, round trips, and refuses corrupt records',()=>{
  const store=memory(),j=log(opened(),10);
  J.save(store,'Trainer A',j);
  assert.deepEqual(J.load(store,'Trainer A'),j);
  assert.deepEqual(J.load(store,'Trainer B'),J.initial());
  assert.deepEqual([...store.data.keys()],['mmo-companion-v5-hunt-journal:Trainer A']);
  const key=[...store.data.keys()][0];
  store.setItem(key,'{"version":1,"active":{},"history":[]}');
  assert.throws(()=>J.load(store,'Trainer A'),/unreadable/);
  assert.equal(store.getItem(key),'{"version":1,"active":{},"history":[]}');
});

test('target composition is optional, zero is known, and legacy counts stay unknown',()=>{
 let j=log(opened(),2);
 j=J.log(j,{quantity:3,outcome:'none',targetCount:'2'},3);
 j=J.log(j,{quantity:1,outcome:'none',targetCount:0},4);
 assert.deepEqual(J.targetTotals(j.active),{counts:[1,0,3,0,0,0],unknown:2,known:4,targets:6});
 assert.equal(J.totals(j.active).encounters,30);
 assert.equal(J.targetTotals(J.undo(j).active).counts[0],0);
 const store=memory();J.save(store,'A',J.finish(j,'archived',5));
 assert.deepEqual(J.targetTotals(J.resume(J.load(store,'A'),0).active),J.targetTotals(j.active));
 assert.throws(()=>J.log(j,{quantity:1,outcome:'none',targetCount:6},5),/Target count/);
 const single=J.start(J.initial(),{...fields,method:'single'},1);
 assert.throws(()=>J.log(single,{quantity:1,outcome:'none',targetCount:2},2),/Target count/);
 const corrupt=JSON.parse(JSON.stringify(j));corrupt.active.entries[0].targetCount=null;J.save(store,'A',corrupt);assert.throws(()=>J.load(store,'A'),/unreadable/);
});

test('quick target buttons are limited to 1, 3 and 5 and never exceed encounter size',()=>{
 assert.deepEqual(J.quickTargetCounts('single'),[1]);
 assert.deepEqual(J.quickTargetCounts('egg'),[1]);
 assert.deepEqual(J.quickTargetCounts('horde3'),[1,3]);
 assert.deepEqual(J.quickTargetCounts('horde5'),[1,3,5]);
 assert.throws(()=>J.quickTargetCounts('invalid'),/method/);
});

test('manual hunt clock excludes pauses, survives persistence and stops on finish',()=>{
 const store=memory();let j=opened();
 assert.equal(J.activeTime(j.active,9000),0);assert.equal(Object.hasOwn(j.active,'clock'),false);
 j=J.startClock(j,1000);assert.equal(J.activeTime(j.active,3000),2000);
 assert.throws(()=>J.startClock(j,4000),/already running/);
 J.save(store,'A',j);j=J.load(store,'A');assert.equal(J.activeTime(j.active,5000),4000);
 j=J.pauseClock(j,6000);assert.equal(J.activeTime(j.active,60000),5000);
 assert.throws(()=>J.pauseClock(j,7000),/not running/);
 j=J.startClock(j,100000);j=J.finish(j,'archived',103000);
 assert.deepEqual(j.history[0].clock,{elapsedMs:8000,runningSince:null});
 j=J.resume(j,0);assert.equal(J.activeTime(j.active,200000),8000);
 assert.equal(J.activeTime(J.startClock(j,200000).active,199000),8000);
 assert.throws(()=>J.startClock(j,NaN),/clock time/);
 const bad=JSON.parse(JSON.stringify(j));bad.active.clock.elapsedMs=-1;J.save(store,'A',bad);assert.throws(()=>J.load(store,'A'),/unreadable/);
 assert.deepEqual(J.load(store,'B'),J.initial());
});

test('comparison handoff requires complete paused samples and exact species/region/area',()=>{
 let j=J.start(J.initial(),fields,1000);
 j=J.startClock(j,1000);j=J.log(j,{quantity:10,outcome:'none',targetCount:3},10000);
 assert.equal(J.comparisonSample(j.active).ok,false);
 j=J.pauseClock(j,101000);
 assert.deepEqual(J.comparisonSample(j.active),{ok:true,counts:[0,0,0,10,0,0],attempts:10,elapsedSeconds:100,method:'other'});
 const groups=[{key:'a',region:'Kanto',area:'Viridian Forest'},{key:'b',region:'Johto',area:'Viridian Forest'}];
 assert.equal(J.comparisonCandidates(j,'Pikachu',groups).length,1);
 assert.equal(J.comparisonCandidates(j,'pikachu',groups)[0].areaKey,'a');
 assert.equal(J.comparisonCandidates(j,'Raichu',groups).length,0);
 assert.equal(J.comparisonCandidates(j,'Pikachu',[groups[1]]).length,0);
 assert.equal(J.comparisonSample(log(j,1).active).ok,false);
 assert.equal(J.comparisonSample(opened().active).ok,false);
 assert.equal(J.comparisonCandidates(J.finish(j,'archived',110000),'Pikachu',groups)[0].active,false);
 assert.equal(J.comparisonSample(J.start(J.initial(),{...fields,method:'egg'},1).active).ok,false);
});

 test('journal names resolve only to a unique exact reference species',()=>{
 const records=[{id:25,name:'Pikachu'},{id:26,name:'Raichu'},{id:26.1,name:'Raichu Alolan'}];
 assert.equal(J.exactSpecies('  pIKACHU ',records).id,25);
 assert.equal(J.exactSpecies('Raichu',records).id,26);
 assert.equal(J.exactSpecies('Rai',records),null);
 assert.equal(J.exactSpecies('',records),null);
 assert.equal(J.exactSpecies('Pikachu',[...records,{id:99,name:'PIKACHU'}]),null);
 assert.equal(J.exactSpecies('Pikachu',[]),null);
 });
