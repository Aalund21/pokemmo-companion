const test=require('node:test'),assert=require('node:assert/strict'),F=require('../v5-doubles-field.js'),C=require('../v5-doubles-conditions.js'),D=require('../v5-battle-doubles.js'),S=require('../v5-battle-stages.js'),E=require('../v5-battle-effects.js');
const w={recordingRef:'doubles clip',gameVersion:'build A'},event=(seconds,kind,side,extra={})=>F.event({...w,seconds,kind,side,note:'reviewed',confirmed:true,...extra},E);
const fields=[event(1,'weather','field',{value:'rain',turn:1}),event(2,'effect','opponent',{effect:'reflect',value:'active',turn:1,durationMode:'set',firstInactiveTurn:6}),event(3,'effect','player',{effect:'tailwind',value:'active'})];
const slot=(slot,individual,label,seconds=0)=>D.event({...w,slot,individual,label,seconds,kind:'enter',note:'reviewed',confirmed:true});
const slots=[slot('player-left','a','Gyarados'),slot('player-right','b','Garchomp'),slot('opponent-left','c','Dragonite'),slot('opponent-right','d','Metagross')];
const action={...w,method:'Manually reviewed doubles action',before:4,after:5,actorSlot:'player-left',actor:{individual:'a',label:'Gyarados'},move:{id:1,name:'Waterfall'},targets:[{slot:'opponent-left',individual:'c',label:'Dragonite',outcome:'hit'}]};
test('shared field records stay side-specific and show reviewed duration without assuming expiry',()=>{
 const q=F.reconstruct(w,fields,E);assert.equal(q.weather.value,'rain');assert.equal(q.sideEffects.opponent.reflect.value,'active');assert.equal(q.sideEffects.player.reflect.value,'unknown');assert.equal(q.sideEffects.player.tailwind.value,'active');
 const overdue=F.reconstruct(w,[...fields,event(6,'turn','field',{turn:6})],E);assert.equal(overdue.timing[0].overdue,true);assert.equal(overdue.sideEffects.opponent.reflect.value,'active');
 const gap=F.reconstruct(w,[...fields,event(4,'gap','opponent')],E);assert.equal(gap.sideEffects.opponent.reflect.value,'unknown');assert.equal(gap.weather.value,'rain');
 assert.throws(()=>event(4,'item','player',{label:'Gyarados',value:'Life Orb'}));
});
test('action context preserves partner identity and flags in-interval changes and stale targets',()=>{
 const conditions=[C.event({...w,seconds:1,slot:'player-right',individual:'b',label:'Garchomp',kind:'ability',value:'Sand Veil',note:'reviewed',confirmed:true},D,S,E,[])];
 const q=F.actionContext(action,slots,conditions,[...fields,event(4.5,'weather','field',{value:'sun'})],[],D,C,S,E);
 assert.equal(q.field.weather.value,'rain');assert.equal(q.targets[0].sideEffects.reflect.value,'active');assert.equal(q.actorSideEffects.tailwind.value,'active');assert.equal(q.otherSlots.find(x=>x.slot==='player-right').individual.conditions.ability.value,'Sand Veil');assert.equal(q.changes.length,1);assert.ok(q.warnings.some(x=>x.includes('interval')));
 const switched=F.actionContext(action,[...slots,slot('opponent-left','e','Pikachu',3)],conditions,fields,[],D,C,S,E);assert.ok(switched.warnings.some(x=>x.includes('identity conflicts')));
});
