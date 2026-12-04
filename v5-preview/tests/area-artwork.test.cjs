const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-art.js');
const paths=['sprites/trainersprites/12.png','sprites/overworldsprites/2/35-down.png','sprites/monstericons/25-0.png','sprites/itemicons/12.png','sprites/trainersprites/../../12.png'];
const route={id:'kanto:r',trainers:[{id:'t'}]},trainer=route.trainers[0];
test('trainer and overworld resource candidates exclude unrelated or unsafe paths',()=>{assert.deepEqual(A.npcSpritePaths(paths),['sprites/overworldsprites/2/35-down.png','sprites/trainersprites/12.png']);assert.deepEqual(A.npcSpritePaths(paths,'trainer'),['sprites/trainersprites/12.png']);});
test('NPC appearance links require a real imported path, exact NPC and confirmation',()=>{const m=A.npcSpriteLink(route,trainer,paths[0],paths,'Observed same appearance',true);assert.equal(m.trainerId,'t');assert.equal(m.verification,'Manually selected appearance only');assert.throws(()=>A.npcSpriteLink(route,trainer,paths[2],paths,'Observed',true));assert.throws(()=>A.npcSpriteLink(route,trainer,paths[0],paths,'',true));assert.throws(()=>A.npcSpriteLink(route,{id:'other'},paths[0],paths,'Observed',true));assert.throws(()=>A.npcSpriteLink(route,trainer,paths[0],paths,'Observed',false));});
test('exact item icon linkage rejects ambiguous and unresolved identities',()=>{const x={id:1,name:'Potion',icon_id:12};assert.equal(A.itemMatch({name:' potion '},[x]),x);assert.equal(A.itemMatch({name:'Potion'},[x,{...x,id:2}]),null);assert.equal(A.itemMatch({name:'Potion',identityUnknown:true},[x]),null);assert.equal(A.itemMatch({name:'Super Potion'},[x]),null);});

test('private NPC picker filters, deduplicates and pages only supported sprite paths',()=>{
 const input=[...paths,paths[0],...Array.from({length:52},(_,i)=>'sprites/trainersprites/'+(100+i)+'.png')];
 const first=A.npcSpriteSearch(input,{kind:'trainer',pageSize:24});
 assert.equal(first.total,53);assert.equal(first.pages,3);assert.equal(first.paths.length,24);
 const last=A.npcSpriteSearch(input,{kind:'trainer',page:99,pageSize:24});
 assert.equal(last.page,2);assert.equal(last.paths.length,5);
 assert.deepEqual(A.npcSpriteSearch(input,{kind:'overworld',query:'35-DOWN'}).paths,[paths[1]]);
 assert.deepEqual(A.npcSpriteSearch(input,{query:'../'}),{paths:[],total:0,page:0,pages:1});
 assert.throws(()=>A.npcSpriteSearch(input,{pageSize:49}));
 assert.throws(()=>A.npcSpriteSearch(input,{page:-1}));
 assert.throws(()=>A.npcSpriteSearch(input,{kind:'item'}));
});
test('previewing a filename does not create a reviewed NPC association',()=>{
 const result=A.npcSpriteSearch(paths,{kind:'trainer'});
 assert.equal(A.reviewedNpcPath(route,trainer,{}),null);
 assert.throws(()=>A.npcSpriteLink(route,trainer,result.paths[0],paths,'',false));
 assert.throws(()=>A.npcSpriteLink(route,trainer,result.paths[0],[],'Observed',true));
});
