const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-doubles.js'),T=require('../v5-team-tools.js');
const scope={recordingRef:'doubles clip',gameVersion:'build A'};
const ev=(slot,individual,label,seconds=0,kind='enter')=>A.event({...scope,slot,individual,label,seconds,kind,note:'reviewed slot',confirmed:true});
const rows=[ev('player-left','p1','Gyarados'),ev('player-right','p2','Gyarados'),ev('opponent-left','o1','Dragonite'),ev('opponent-right','o2','Dragonite')];
const moves=[{id:1,name:'Earthquake'}],m={...scope,seconds:3,text:'Gyarados used Earthquake!',method:'Manually confirmed visible battle message',event:{kind:'move',actor:'Gyarados',move:moves[0]}};
const measurement={width:100,before:100,after:60,tolerance:2,beforeFull:true,isolated:true,maxHP:200};
const input={...scope,before:2,after:5,actorSlot:'player-left',messageKey:A.messageKey(m),confirmed:true,note:'Reviewed actor and targets',targets:[{slot:'player-right',outcome:'immune'},{slot:'opponent-left',outcome:'hit',measurement},{slot:'opponent-right',outcome:'protected'}]};
const run=(e=rows,x=input,ms=[m])=>A.review(x,e,ms,moves,T);
test('doubles distinguishes identical names and preserves separate target outcomes',()=>{
 const h=A.history(scope,rows);assert.equal(h.issues.length,0);assert.equal(h.state['player-right'].individual,'p2');const q=run();assert.equal(q.actor.individual,'p1');assert.equal(q.targets.length,3);assert.equal(q.targets[0].outcome,'immune');assert.equal(q.targets[1].individual,'o1');assert.equal(q.targets[1].measurement.lossPercent.min,38);assert.equal(q.targets[1].measurement.lossPercent.max,42);assert.equal(q.targets[2].measurement,null);
});
test('duplicate identity, slot transitions, unknown targets and conflicting measurements block review',()=>{
 const duplicate=[...rows.slice(0,3),ev('opponent-right','o1','Dragonite')];assert.equal(A.history(scope,duplicate).issues.length,2);assert.throws(()=>run(duplicate));assert.throws(()=>run([...rows,ev('opponent-left','o3','Pikachu',4)]));assert.throws(()=>run(rows.slice(0,3)));assert.throws(()=>run(rows,{...input,targets:[{slot:'opponent-left',outcome:'immune',measurement}]}));assert.throws(()=>run(rows,{...input,targets:[{slot:'player-left',outcome:'hit',measurement}]}));assert.throws(()=>run(rows,input,[m,{...m,seconds:4}]));assert.throws(()=>run(rows,{...input,confirmed:false}));
 const departed=A.history(scope,[...rows,ev('opponent-left','o1','Dragonite',6,'faint')]);assert.equal(departed.state['opponent-left'].state,'fainted');assert.equal(A.at(departed,5)['opponent-left'].state,'active');
});
