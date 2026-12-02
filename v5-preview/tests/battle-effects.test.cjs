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
