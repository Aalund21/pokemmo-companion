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

test('self healing and allied support are reviewed separately from damage',()=>{
 const healing={width:100,before:30,after:80,tolerance:2,isolated:true,maxHP:200};
 const q=run(rows,{...input,targets:[{slot:'player-left',outcome:'healed',measurement:healing}]});
 assert.equal(q.targets[0].individual,'p1');assert.equal(q.targets[0].measurement.gainPercent.min,46);assert.equal(q.targets[0].measurement.gainPercent.max,54);assert.equal(q.targets[0].measurement.approxHP.min,92);assert.equal(q.targets[0].measurement.approxHP.max,108);assert.equal(q.targets[0].measurement.lossPercent,undefined);
 const support=run(rows,{...input,targets:[{slot:'player-left',outcome:'support'},{slot:'player-right',outcome:'support'},{slot:'opponent-left',outcome:'failed'}]});
 assert.equal(support.targets[0].measurement,null);assert.equal(support.targets[1].individual,'p2');
 const small=run(rows,{...input,targets:[{slot:'player-right',outcome:'healed',measurement:{...healing,before:50,after:51}}]});assert.equal(small.targets[0].measurement.unresolved,true);
 assert.throws(()=>run(rows,{...input,targets:[{slot:'player-left',outcome:'healed',measurement:{...healing,before:80,after:30}}]}));
 assert.throws(()=>run(rows,{...input,targets:[{slot:'player-left',outcome:'healed',measurement:{...healing,isolated:false}}]}));
 assert.throws(()=>run(rows,{...input,targets:[{slot:'player-left',outcome:'support',measurement:healing}]}));
 assert.throws(()=>run(rows,{...input,targets:[{slot:'player-left',outcome:'hit',measurement}]}));
 const healMove={id:2,name:'Recover',skill_damage_type:'Status'},hm={...m,text:'Gyarados used Recover!',event:{...m.event,move:{id:2,name:'Recover'}}},hi={...input,messageKey:A.messageKey(hm),targets:[{slot:'player-left',outcome:'healed',measurement:healing}]};
 assert.equal(A.review(hi,rows,[hm],[healMove],T).targets[0].outcome,'healed');
 assert.throws(()=>A.review({...hi,targets:[{slot:'opponent-left',outcome:'hit',measurement}]},rows,[hm],[healMove],T));
});
