const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js'),L=require('../v5-locations.js');
const routes=[{id:'a',name:'Route A',region:'Johto',trainers:[{id:'t1',name:'Youngster Joey',aliases:['Joey'],floor:'1F',team:[],teamVariants:[{starter:'Totodile',species:[]}],rematchStages:[{stage:'Later',team:[],listedReward:10}]}]},{id:'b',name:'Route B',region:'Kanto',trainers:[{id:'t2',name:'Youngster Joey',team:[]}]},{id:'c',name:'Town C',region:'Johto',trainers:[]}];
test('returning to an area restores its trainer and valid stage without changing input',()=>{
 const active={id:'a',prepTrainer:'t1',prepStage:'rematch:Later',prepStarter:'Totodile'},original=JSON.stringify(active);
 const q=A.areaResume(routes,[],active,'b');assert.equal(q.next.id,'b');assert.equal(q.next.prepTrainer,null);
 const again=A.areaResume(routes,q.history,{...q.next,prepTrainer:'t2'},'a');
 assert.equal(again.next.prepTrainer,'t1');assert.equal(again.next.prepStage,'rematch:Later');assert.equal(again.next.prepStarter,'');assert.equal(JSON.stringify(active),original);
 assert.deepEqual(again.history.map(x=>x.id),['a','b']);assert.equal(again.history[1].prepTrainer,'t2');
});
test('stale history is cleaned, deduplicated and bounded',()=>{
 const many=Array.from({length:20},(_,i)=>({id:'r'+i,trainers:[]}));
 const old=many.map(x=>({id:x.id,prepTrainer:'missing',prepStage:'bad'}));
 const q=A.areaResume(many,[{id:'removed'},...old,...old],null,'r19');
 assert.equal(q.history.length,12);assert.equal(new Set(q.history.map(x=>x.id)).size,12);assert.equal(q.next.prepTrainer,null);assert.equal(q.next.prepStage,'initial');
 assert.throws(()=>A.areaResume(routes,[],null,'absent'));
});
test('regional starter is restored only for a matching stage variant',()=>{
 const a={id:'a',prepTrainer:'t1',prepStage:'initial',prepStarter:'Totodile'};
 assert.equal(A.areaResume(routes,[],a,'a').next.prepStarter,'Totodile');
 assert.equal(A.areaResume(routes,[],{...a,prepStarter:'Pikachu'},'a').next.prepStarter,'');
});
test('trainer lookup exposes ambiguity, aliases and unknown floors rather than guessing',()=>{
 assert.deepEqual(A.areaTrainerLookup(routes,{text:'youngster joey'}).map(x=>x.trainerId),['t1','t2']);
 assert.deepEqual(A.areaTrainerLookup(routes,{text:'Joey',region:'Johto'}).map(x=>x.trainerId),['t1']);
 assert.deepEqual(A.areaTrainerLookup(routes,{text:'Youngster Joey',floor:'2F'}).map(x=>x.trainerId),['t2']);
 assert.deepEqual(A.areaTrainerLookup(routes,{text:'Youngster'}),[]);assert.deepEqual(A.areaTrainerLookup(routes,{text:''}),[]);
});
test('collection shortcuts preserve choice exclusions and leave unrelated filters unset',()=>{
 const q={pokemon:[{id:1,name:'A',ot:false,rows:[{method:'Grass',conditions:[]}]},{id:2,name:'B',ot:true,rows:[{method:'Lure',conditions:[]}]}],items:[{item:{kind:'hidden'},done:false,excluded:false},{item:{kind:'hidden'},done:false,excluded:true},{item:{kind:'item'},done:false,excluded:false}]};
 assert.equal(L.filterAreaCollection(q,A.areaCollectionPreset('hidden')).items.length,1);
 assert.equal(L.filterAreaCollection(q,A.areaCollectionPreset('remaining')).pokemon.length,1);
 assert.equal(L.filterAreaCollection(q,A.areaCollectionPreset('lure')).pokemon[0].id,2);
 const p=A.areaCollectionPreset('hidden');p.items='other';assert.equal(A.areaCollectionPreset('hidden').items,'hidden');assert.throws(()=>A.areaCollectionPreset('__proto__'));
});
