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

test('conditional replay uses exact reconstructed changes without mutating captured context',()=>{
 const T=require('../v5-team-tools.js'),P=require('../v5-planner.js'),zero=Object.fromEntries(S.stats.map(k=>[k,0]));
 const context={version:1,companionRulesRevision:T.battleRulesRevision,battleActivity:'story',gameVersion:scope.gameVersion,battle:'test',evidence:'clip A 10-15',attacker:{snapshotConfirmed:true,importedAt:'2026-12-01',species:1,form:0,types:['WATER'],level:50,calculatedStats:[150,100,100,100,100,100],ability:'none',item:'none',status:'clear',hp:150,maxHP:150,stages:zero},defender:{species:2,types:['FIRE'],observedLevel:50,ability:'none',item:'none',status:'clear',maxHP:200,stats:[200,100,100,100,100,100],statSource:'verified storyline stats',stages:zero},field:{weather:'none',attackerScreen:'none',opponentScreen:'none',format:'singles',trickRoom:'no',otherEffects:null,otherEffectsReviewed:true},action:{id:1,name:'Hit',type:'WATER',category:'Physical',effectivePower:60,hits:1,critical:'no',result:'hit'}};
 const observation={recording,context,values:{width:100,before:100,after:80,tolerance:2,beforeFull:true,isolated:true,maxHP:200,ownBefore:150,ownAfter:150}};
 const st=[s(1,'checkpoint',{stages:{}}),s(1,'checkpoint',{side:'opponent',label:'Dragonite',stages:{}})],ef=[e(1,'switch'),e(1,'switch',{side:'opponent',label:'Dragonite'}),e(2,'status',{value:'burn'})];
 const replay=(stages=st,effects=ef,confirmed=true)=>A.recalculate(observation,link,stages,effects,[],S,E,T,P,{confirmed});
 const q=replay();assert.equal(q.eligible,true);assert.equal(q.original.eligible,true);assert.equal(q.alternative.eligible,true);assert.equal(q.changes.length,1);assert.equal(q.changes[0].after,'burn');assert.ok(q.alternative.predicted.max<q.original.predicted.min);assert.equal(q.original.overlap,false);assert.equal(q.alternative.overlap,true);assert.equal(observation.context.attacker.status,'clear');assert.ok(q.retained.length>0);
 assert.equal(replay(st,ef,false).eligible,false);
 const timed=e(3,'weather',{side:'field',value:'rain',turn:2,durationMode:'set',firstInactiveTurn:7,note:'reviewed rain duration'}),clock=e(4,'turn',{side:'field',turn:7,note:'reviewed turn'});
 const overdue=replay(st,[...ef,timed,clock]);assert.equal(overdue.eligible,false);assert.ok(overdue.reasons.some(x=>x.includes('expiry')));assert.equal(overdue.report.timing[0].overdue,true);
 const resolved=replay(st,[...ef,timed,clock,e(5,'weather',{side:'field',value:'none',turn:7})]);assert.equal(resolved.eligible,true);
 const suppressed=replay(st,[...ef,e(3,'ability-suppress',{value:'Intimidate',note:'reviewed suppression'})]);assert.equal(suppressed.eligible,false);assert.ok(suppressed.reasons.some(x=>x.includes('suppression')));assert.equal(suppressed.report.suppression.find(x=>x.side==='player').value,'suppressed');
 const consumed=replay(st,[...ef,e(3,'item-consume',{value:'Sitrus Berry',note:'reviewed berry consumption'})]);assert.equal(consumed.eligible,true);assert.equal(consumed.report.rows.find(x=>x.label==='player item').observed,'none');
 assert.equal(replay(st,[...ef,e(12,'weather',{side:'field',value:'sun'})]).eligible,false);assert.equal(replay(st,[...ef,e(3,'effect',{effect:'tailwind',value:'active'})]).eligible,false);assert.equal(replay(st,[...ef,e(9,'switch')]).eligible,false);assert.equal(replay(st,ef.slice(0,2)).eligible,false);
});
