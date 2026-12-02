const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-doubles-conditions.js'),D=require('../v5-battle-doubles.js'),S=require('../v5-battle-stages.js'),E=require('../v5-battle-effects.js');
const w={recordingRef:'clip',gameVersion:'build'},entry=(slot,individual,seconds=0,label='Gyarados')=>D.event({...w,slot,individual,seconds,label,kind:'enter',note:'reviewed',confirmed:true});
const slots=[entry('player-left','a'),entry('player-right','b')];
const msg={...w,seconds:3,text:"Gyarados's Attack rose!",event:{kind:'stat-rise',actor:'Gyarados',stat:'Attack'},method:'Manually confirmed visible battle message'};
const make=(seconds,kind,extra={})=>C.event({...w,slot:'player-left',individual:'a',label:'Gyarados',seconds,kind,note:'reviewed',confirmed:true,...extra},D,S,E,[msg]);
const run=(rows,history=slots,until=Infinity,messages=[msg])=>C.reconstruct({...w,until},history,rows,messages,D,S,E);
test('individual conditions accumulate only in selected slot and reset on reentry',()=>{
 const rows=[make(1,'checkpoint',{stages:{attack:5}}),make(2,'item',{value:'Life Orb'}),make(2,'ability',{value:'Intimidate'}),make(3,'change',{stat:'attack',delta:2,messageKey:D.messageKey(msg)}),make(4,'status',{slot:'player-right',individual:'b',value:'burn'}),make(5,'suppression',{value:'suppressed'})];
 const q=run(rows);assert.equal(q.issues.length,0);assert.equal(q.slots['player-left'].conditions.stages.attack[0],6);assert.equal(q.slots['player-right'].conditions.stages.attack[0],-6);assert.equal(q.slots['player-right'].conditions.status.value,'burn');assert.equal(q.slots['player-left'].conditions.item.value,'Life Orb');assert.equal(q.slots['player-left'].conditions.suppression.value,'suppressed');
 const switched=run(rows,[...slots,entry('player-left','a',6)]);assert.equal(switched.slots['player-left'].conditions.item,null);assert.equal(switched.slots['player-left'].conditions.stages.attack[0],-6);assert.equal(switched.slots['player-right'].conditions.status.value,'burn');
 assert.equal(run(rows,slots,2).slots['player-left'].conditions.stages.attack[0],5);
});
test('rejects wrong individual, same-time entry, stale message and duplicate message use',()=>{
 assert.equal(run([make(1,'item',{individual:'b',value:'Life Orb'})]).issues.length,1);assert.equal(run([make(0,'item',{value:'Life Orb'})]).issues.length,1);
 const a=make(3,'change',{stat:'attack',delta:1,messageKey:D.messageKey(msg)}),b=make(3,'change',{slot:'player-right',individual:'b',stat:'attack',delta:1,messageKey:D.messageKey(msg)});
 assert.equal(run([a,b]).issues.length,1);assert.equal(run([a],slots,Infinity,[]).issues.length,1);
 assert.equal(run([make(1,'checkpoint',{stages:{attack:2}}),make(2,'gap')]).slots['player-left'].conditions.stages.attack[0],-6);
});
