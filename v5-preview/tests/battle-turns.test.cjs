const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-turns.js'),S=require('../v5-battle-stages.js'),E=require('../v5-battle-effects.js'),T=require('../v5-battle-timeline.js');
const scope={recordingRef:'battle A',gameVersion:'build A'};
const turn=(number,start,end)=>A.turn({...scope,number,start,end,note:'reviewed footage',confirmed:true});
const msg=(seconds,text='Gyarados used Hit!')=>({...scope,seconds,text,method:'Manually confirmed visible battle message',event:{kind:'move',actor:'Gyarados',move:{id:1,name:'Hit'}}});
const stage=(seconds,kind,extra={})=>S.event({...scope,seconds,side:'player',label:'Gyarados',kind,confirmed:true,...extra});
const effect=(seconds,kind,extra={})=>E.event({...scope,seconds,side:'player',label:'Gyarados',kind,confirmed:true,...extra});
const hp=(before,after)=>({segment:'league',row:{at:'saved',recording:{...scope,before,after},context:{action:{id:1,result:'hit',critical:'no'}},values:{before:100,after:50,width:100,isolated:true},move:'Hit',opponent:'Dragonite'}});
const build=(turns,messages=[],stages=[],effects=[],observations=[],links=[])=>A.build(scope,turns,messages,stages,effects,observations,links,T);
test('explicit half-open turn intervals leave gaps and cross-boundary HP unassigned',()=>{
 const ts=[turn(1,0,10),turn(2,10,20),turn(4,25,35)],q=build(ts,[msg(0),msg(10),msg(22),{...msg(5),gameVersion:'other'}],[],[],[hp(8,10),hp(11,15)]);
 assert.equal(q.groups[0].events.length,1);assert.equal(q.groups[1].events.length,2);assert.equal(q.groups[1].events[0].start,10);assert.equal(q.unassigned.length,2);assert.equal(q.issues.length,2);
 assert.throws(()=>A.add(ts,{...scope,number:3,start:19,end:24,note:'reviewed',confirmed:true}));assert.throws(()=>A.add(ts,{...scope,number:5,start:21,end:24,note:'reviewed',confirmed:true}));assert.throws(()=>A.add(ts,{...scope,number:2,start:36,end:40,note:'reviewed',confirmed:true}));
});
test('reviewed HP associations are current only when source messages match',()=>{
 const h=hp(2,8),m=msg(3),rec=h.row.recording,id=JSON.stringify([h.segment,h.row.at,h.row.context,h.row.values,rec]),association=T.confirmLink({...rec,moveId:1,critical:'no',result:'hit',isolated:true,actor:'Gyarados',target:'Dragonite',confirmed:true},[m]);
 const link={identity:id,association};
 assert.equal(build([turn(1,0,10)],[m],[],[],[h],[link]).groups[0].events.find(e=>e.source==='hp').linked,true);
 assert.equal(build([turn(1,0,10)],[],[],[],[h],[link]).groups[0].events.find(e=>e.source==='hp').linked,false);
 assert.equal(build([turn(1,0,10)],[m,msg(5)],[],[],[h],[link]).groups[0].events.find(e=>e.source==='hp').linked,false);
});
test('endpoint inspection excludes next turn events and warns about stale histories and conflicting turn hints',()=>{
 const ts=[turn(1,0,10),turn(2,10,20)],st=[stage(1,'checkpoint',{stages:{attack:2}})],ef=[effect(1,'switch',{turn:1}),effect(8,'switch',{turn:1}),effect(9,'turn',{side:'field',turn:2,note:'reviewed turn'}),effect(10,'weather',{side:'field',value:'rain',turn:2})];
 const q=build(ts,[],st,ef);assert.equal(q.groups[0].issues.length,1);
 const a=A.inspect(q,1,st,ef,[],S,E);assert.equal(a.effect.weather,null);assert.equal(a.stage.player.stages.attack[0],2);assert.ok(a.warnings.some(x=>x.includes('stale')));assert.ok(a.warnings.some(x=>x.includes('exceeds')));
 assert.equal(A.inspect(q,2,st,ef,[],S,E).effect.weather.value,'rain');
});
