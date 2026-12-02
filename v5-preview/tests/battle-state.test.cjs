const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-state.js'),S=require('../v5-battle-stages.js'),E=require('../v5-battle-effects.js');
const scope={recordingRef:'clip A',gameVersion:'build A'},recording={...scope,before:10,after:15},row={recording,context:{gameVersion:'build A',attacker:{stages:{attack:2,defense:0},status:'clear',ability:'Intimidate',item:'Life Orb'},defender:{stages:{attack:0},status:'burn',ability:'none',item:'none'},field:{format:'singles',weather:'rain',attackerScreen:'none',opponentScreen:'reflect',trickRoom:'no'},action:{id:1}}};
const link={...recording,method:'Manually reviewed temporal association',actor:'Gyarados',target:'Dragonite',moveId:1};
const s=(seconds,kind,extra={})=>S.event({...scope,side:'player',label:'Gyarados',seconds,kind,confirmed:true,...extra});
const e=(seconds,kind,extra={})=>E.event({...scope,side:'player',label:'Gyarados',seconds,kind,confirmed:true,...extra});
const stages=[s(1,'checkpoint',{stages:{attack:2}}),s(1,'checkpoint',{side:'opponent',label:'Dragonite',stages:{attack:0}})];
const effects=[e(1,'switch'),e(1,'switch',{side:'opponent',label:'Dragonite'}),e(2,'status',{value:'burn'}),e(3,'ability',{value:'Intimidate'}),e(4,'item',{value:'Life Orb'}),e(5,'weather',{side:'field',value:'rain'}),e(6,'effect',{effect:'reflect',value:'inactive'}),e(6,'effect',{effect:'lightScreen',value:'inactive'}),e(7,'effect',{side:'opponent',effect:'reflect',value:'active'}),e(7,'effect',{side:'opponent',effect:'lightScreen',value:'inactive'}),e(8,'effect',{side:'field',effect:'trickRoom',value:'inactive'})];
const run=(st=stages,ef=effects,r=row,l=link)=>A.compare(r,l,st,ef,[],S,E);
const find=(q,label)=>q.rows.find(r=>r.label===label);
test('compares exact stages, unknown stages, status conflicts and last observed field values',()=>{
 const q=run();assert.equal(find(q,'player attack stage').status,'match');assert.equal(find(q,'player defense stage').status,'unknown');assert.equal(find(q,'player status').status,'conflict');assert.equal(find(q,'player item').status,'match');assert.equal(find(q,'opponent screens').status,'match');assert.equal(find(q,'weather').status,'match');assert.equal(find(q,'Trick Room').status,'match');assert.equal(q.intervalEvents.length,0);assert.equal(row.context.attacker.status,'clear');
 assert.throws(()=>run(stages,effects,row,{...link,moveId:2}));assert.throws(()=>run(stages,effects,{...row,context:{...row.context,gameVersion:'other'}},link));
});
test('cross-history switches, gaps and in-window changes expose stale values instead of reusing them',()=>{
 const q=run(stages,[...effects,e(9,'switch',{label:'Gyarados'}),e(12,'weather',{side:'field',value:'sun'})]);assert.equal(find(q,'player attack stage').status,'unknown');assert.equal(find(q,'player item').status,'unknown');assert.equal(q.intervalEvents.length,1);
 const gap=run([...stages,s(9,'gap')]);assert.equal(find(gap,'weather').status,'unknown');assert.equal(find(gap,'Trick Room').status,'unknown');assert.equal(find(gap,'player screens').status,'unknown');
 const switched=run([...stages,s(9,'switch',{label:'Gyarados',resetMode:'zero'})]);assert.equal(find(switched,'player attack stage').status,'conflict');assert.equal(find(switched,'player ability').status,'unknown');
});
