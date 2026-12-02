const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-stages.js');
const scope={recordingRef:'clip A',gameVersion:'build A'};
function message(seconds,stat='Attack',kind='stat-rise',actor='Gyarados'){return {...scope,seconds,text:actor+" stat "+stat+" "+kind,method:'Manually confirmed visible battle message',event:{kind,actor,stat}}}
const m1=message(2),m2=message(3),m3=message(5,'Attack','stat-fall'),m4=message(7,'Defense','stat-rise','Dragonite'),messages=[m1,m2,m3,m4];
const make=(seconds,kind,extra={})=>A.event({...scope,side:'player',seconds,kind,label:'Gyarados',confirmed:true,...extra},messages);
const change=(m,delta,stat='attack')=>make(m.seconds,'change',{label:m.event.actor,stat,delta,messageKey:A.messageIdentity(m)});
test('reviewed stage accumulation caps, preserves unknowns and resets on explicit normal switches',()=>{
 const rows=[make(1,'checkpoint',{stages:{attack:5}}),change(m1,2),change(m2,1),change(m3,-2),make(6,'switch',{label:'Dragonite',resetMode:'zero'}),change(m4,1,'defense')];
 const q=A.reconstruct(rows,messages,scope);
 assert.equal(q.issues.length,0);assert.deepEqual(q.snapshots[1].stages.attack,[6,6]);assert.deepEqual(q.snapshots[2].stages.attack,[6,6]);assert.deepEqual(q.snapshots[3].stages.attack,[4,4]);assert.deepEqual(q.snapshots[3].stages.defense,[-6,6]);assert.deepEqual(q.final.player.stages.attack,[0,0]);assert.deepEqual(q.final.player.stages.defense,[1,1]);assert.equal(q.final.player.label,'Dragonite');assert.deepEqual(q.final.opponent.stages.attack,[-6,6]);
 const unknown=A.reconstruct([make(1,'checkpoint',{stages:{}}),change(m1,2)],messages,scope);assert.deepEqual(unknown.final.player.stages.attack,[-4,6]);
 const transfer=A.reconstruct([make(1,'switch',{resetMode:'unknown'})],messages,scope);assert.deepEqual(transfer.final.player.stages.attack,[-6,6]);
});
test('missing source, gaps, wrong actor and mismatched scope block unsafe reconstruction',()=>{
 const start=make(1,'checkpoint',{stages:{attack:0}}),inc=change(m1,2),q=A.reconstruct([start,inc],[],scope);assert.equal(q.issues.length,1);assert.equal(q.final.player.label,null);assert.deepEqual(q.final.player.stages.attack,[-6,6]);
 const gap=A.reconstruct([start,make(1.5,'gap'),inc],messages,scope);assert.equal(gap.issues.length,1);assert.equal(gap.final.player.label,null);
 assert.throws(()=>change(m1,-2));assert.throws(()=>make(2,'change',{label:'Pikachu',stat:'attack',delta:1,messageKey:A.messageIdentity(m1)}));assert.throws(()=>make(2,'checkpoint',{stages:{attack:7}}));
 const other={...inc,gameVersion:'build B'},filtered=A.reconstruct([start,other],messages,scope);assert.equal(filtered.snapshots.length,1);assert.deepEqual(filtered.final.player.stages.attack,[0,0]);
 assert.equal(A.reconstruct([start,inc,inc],messages,scope).issues.length,1);
});
