const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-effects.js');
const scope={recordingRef:'clip A',gameVersion:'build A'};
const make=(seconds,kind,extra={})=>A.event({...scope,side:'player',label:'Gyarados',seconds,kind,confirmed:true,...extra});
test('ordinary switch clears individual evidence but retains side and field observations',()=>{
 const rows=[make(0,'switch',{turn:1}),make(1,'status',{value:'burn',turn:1}),make(2,'item',{value:'Life Orb',turn:1}),make(3,'ability',{value:'Intimidate',turn:1}),make(4,'effect',{effect:'reflect',value:'active',turn:2}),make(5,'weather',{side:'field',value:'rain',turn:2}),make(6,'switch',{label:'Dragonite',turn:3})];
 const q=A.reconstruct(rows,scope);assert.equal(q.issues.length,0);assert.equal(q.state.player.label,'Dragonite');assert.equal(q.state.player.status,null);assert.equal(q.state.player.item,null);assert.equal(q.state.player.ability,null);assert.equal(q.state.sideEffects.player.reflect.value,'active');assert.equal(q.state.weather.value,'rain');assert.equal(A.elapsed(q.state.weather,q.lastTurn),1);
 const earlier=A.reconstruct(rows,{...scope,until:3});assert.equal(earlier.state.player.status.value,'burn');assert.equal(earlier.state.player.item.value,'Life Orb');assert.equal(earlier.state.player.ability.value,'Intimidate');assert.equal(earlier.state.weather,null);
});
test('explicit expiry and gaps invalidate evidence without guessing turns or identity',()=>{
 const rows=[make(0,'switch'),make(1,'effect',{effect:'reflect',value:'active',turn:2}),make(2,'effect',{effect:'reflect',value:'inactive',turn:7}),make(3,'gap',{side:'all',turn:8})];
 const earlier=A.reconstruct(rows,{...scope,until:2});assert.equal(earlier.state.sideEffects.player.reflect.value,'inactive');assert.equal(A.elapsed(earlier.state.sideEffects.player.reflect,7),0);
 const q=A.reconstruct(rows,scope);assert.equal(q.state.sideEffects.player.reflect.value,'unknown');assert.equal(q.state.player.label,null);assert.equal(A.elapsed(q.state.sideEffects.player.reflect,8),null);
 const wrong=A.reconstruct([make(0,'switch'),make(1,'status',{label:'Pikachu',value:'burn'})],scope);assert.equal(wrong.issues.length,1);assert.equal(wrong.state.player.status,null);
 assert.throws(()=>make(0,'effect',{side:'field',effect:'reflect',value:'active'}));assert.throws(()=>make(0,'status',{value:'invalid'}));assert.throws(()=>make(0,'ability',{value:'none'}));assert.throws(()=>make(0,'weather',{side:'field',value:'rain',turn:0}));
 const other=A.reconstruct([make(0,'switch'),{...make(1,'status',{value:'burn'}),gameVersion:'build B'}],scope);assert.equal(other.state.player.status,null);
 const decreasing=A.reconstruct([make(0,'switch',{turn:5}),make(1,'status',{value:'burn',turn:4})],scope);assert.equal(decreasing.issues.length,1);
});

test('same-time switch and status observation cannot silently assign effect to incoming Pokemon',()=>{
 const q=A.reconstruct([make(0,'switch'),make(1,'switch',{label:'Dragonite'}),make(1,'status',{label:'Dragonite',value:'burn'})],scope);
 assert.equal(q.issues.length,2);assert.equal(q.state.player.label,null);assert.equal(q.state.player.status,null);
});

test('explicit item transitions distinguish activation from consumption, removal and receipt',()=>{
 const item=(seconds,kind,value)=>make(seconds,kind,{value,note:'reviewed held item and outcome'});
 const rows=[make(0,'switch'),item(1,'item','Sitrus Berry'),item(2,'item-consume','Sitrus Berry'),item(3,'item-receive','Life Orb'),item(4,'item-activate','Life Orb'),item(5,'item-remove','Life Orb')];
 const q=A.reconstruct(rows,scope);assert.equal(q.issues.length,0);assert.equal(q.snapshots[2].state.player.item.value,'none');assert.equal(q.snapshots[4].state.player.item.value,'Life Orb');assert.equal(q.state.player.item.value,'none');assert.equal(q.state.player.lastItemEvent.value,'item-remove: Life Orb');
 assert.equal(A.reconstruct([make(0,'switch'),item(1,'item','Life Orb'),item(2,'item-consume','Sitrus Berry')],scope).issues.length,1);
 assert.equal(A.reconstruct([make(0,'switch'),item(1,'item','Life Orb'),item(2,'item-receive','Sitrus Berry')],scope).issues.length,1);
 assert.equal(A.reconstruct([make(0,'switch'),item(1,'item-consume','Sitrus Berry'),item(1,'item-receive','Life Orb')],scope).issues.length,2);
 assert.throws(()=>make(1,'item-consume',{value:'none',note:'reviewed'}));assert.throws(()=>make(1,'item-consume',{value:'Sitrus Berry'}));
});
test('ability identity is separate from suppression, restoration and replacement',()=>{
 const action=(seconds,kind,value,extra={})=>make(seconds,kind,{value,note:'reviewed ability effect',...extra});
 const rows=[make(0,'switch'),action(1,'ability-activate','Intimidate'),action(2,'ability-suppress','Intimidate'),action(3,'ability-restore','Intimidate'),action(4,'ability-replace','Levitate',{previousValue:'Intimidate'})];
 const q=A.reconstruct(rows,scope);assert.equal(q.issues.length,0);assert.equal(q.snapshots[2].state.player.ability.value,'Intimidate');assert.equal(q.snapshots[2].state.player.abilitySuppression.value,'suppressed');assert.equal(q.snapshots[3].state.player.abilitySuppression.value,'not suppressed');assert.equal(q.state.player.ability.value,'Levitate');assert.equal(q.state.player.abilitySuppression.value,'unknown');
 assert.equal(A.reconstruct([...rows.slice(0,3),action(3,'ability-activate','Intimidate')],scope).issues.length,1);
 assert.equal(A.reconstruct([...rows.slice(0,2),action(3,'ability-replace','Levitate',{previousValue:'Blaze'})],scope).issues.length,1);
 const switched=A.reconstruct([...rows,make(5,'switch',{label:'Dragonite'})],scope);assert.equal(switched.state.player.abilitySuppression,null);assert.equal(switched.state.player.lastAbilityEvent,null);
});

test('reviewed duration checkpoints and extensions flag overdue effects without inferring expiry',()=>{
 const reflect=(seconds,turn,mode,end)=>make(seconds,'effect',{turn,effect:'reflect',value:'active',durationMode:mode,firstInactiveTurn:end,note:'reviewed duration evidence'});
 const clock=(seconds,turn)=>make(seconds,'turn',{side:'field',turn,note:'reviewed turn checkpoint'});
 const rows=[reflect(1,2,'set',7),reflect(2,3,'extend',10),clock(3,9),clock(4,10)];
 const q=A.reconstruct(rows,scope);assert.equal(q.issues.length,0);assert.equal(q.state.sideEffects.player.reflect.value,'active');assert.equal(q.timing[0].overdue,true);assert.equal(q.timing[0].turnsUntilExpectedInactive,0);
 const early=A.reconstruct(rows,{...scope,until:3});assert.equal(early.timing[0].overdue,false);assert.equal(early.timing[0].turnsUntilExpectedInactive,1);
 const expired=A.reconstruct([...rows,make(5,'effect',{turn:10,effect:'reflect',value:'inactive'})],scope);assert.equal(expired.timing.length,0);assert.equal(expired.state.sideEffects.player.reflect.value,'inactive');
 assert.equal(A.reconstruct([reflect(1,2,'set',7),reflect(2,3,'extend',6)],scope).issues.length,1);
 assert.equal(A.reconstruct([reflect(1,2,'set',7),reflect(2,7,'extend',9)],scope).issues.length,1);
 assert.equal(A.reconstruct([reflect(1,2,'extend',7)],scope).issues.length,1);
 assert.throws(()=>reflect(1,2,'set',2));assert.throws(()=>make(1,'turn',{side:'field',turn:2}));
 const gap=A.reconstruct([reflect(1,2,'set',7),make(2,'gap',{turn:3})],scope);assert.equal(gap.timing.length,0);
 const weather=make(1,'weather',{side:'field',value:'rain',turn:2,durationMode:'set',firstInactiveTurn:7,note:'reviewed rain duration'});
 assert.equal(A.reconstruct([weather,clock(2,7)],scope).timing[0].overdue,true);
});
