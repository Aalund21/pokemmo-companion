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

test('map artwork requires an exact valid linked checkpoint, never a matching label alone',()=>{
 const path='sprites/trainersprites/12.png',t={id:'t',name:'Lass'},r={id:'r',region:'Kanto',trainers:[t]},key=JSON.stringify(['r','trainers','t']),m={id:'map',region:'Kanto',markers:[{kind:'Trainer',label:'Lass',routeCheckpoint:key}]},link={mapId:'map',index:0,key,valid:true,route:r,entry:t},npc={[JSON.stringify(['r','t'])]:A.npcSpriteLink(r,t,path,[path],'Reviewed',true)};
 assert.deepEqual(A.markerArtwork(m,0,[link],[],npc),{path,kind:'trainer'});
 for(const rows of [[],[{...link,valid:false}],[{...link,index:1}],[{...link,key:'other'}],[link,link]])assert.equal(A.markerArtwork(m,0,rows,[],npc),null);
 assert.equal(A.markerArtwork({...m,visualReference:{routeId:'other'}},0,[link],[],npc),null);
 assert.equal(A.markerArtwork(m,0,[link],[],{}),null);
 assert.equal(A.markerArtwork({...m,markers:[{kind:'Trainer',label:'Lass'}]},0,[link],[],npc),null);
});
test('map item artwork preserves exact imported item identity and hidden marker distinction',()=>{
 const e={id:'h',name:'Potion',kind:'hidden'},r={id:'r',region:'Kanto',items:[e]},key=JSON.stringify(['r','items','h']),m={id:'map',region:'Kanto',markers:[{kind:'Hidden item',routeCheckpoint:key}]},link={mapId:'map',index:0,key,valid:true,route:r,entry:e},item={id:9,name:'Potion',icon_id:12};
 assert.deepEqual(A.markerArtwork(m,0,[link],[item],{}),{path:'sprites/itemicons/12.png',kind:'item'});
 assert.equal(A.markerArtwork(m,0,[link],[item,{...item,id:10}],{}),null);
 assert.equal(A.markerArtwork({...m,markers:[{...m.markers[0],kind:'Item'}]},0,[link],[item],{}),null);
 assert.equal(A.markerArtwork(m,0,[{...link,entry:{...e,identityUnknown:true}}],[item],{}),null);
});

test('map artwork plan honors visible markers, normalized positions, overlap and bounded load',()=>{
 const e={id:'h',name:'Potion',kind:'hidden'},r={id:'r',region:'Kanto',items:[e]},key=JSON.stringify(['r','items','h']),p={kind:'Hidden item',routeCheckpoint:key,x:.5,y:.3},m={id:'map',region:'Kanto',markers:[p,{...p},{...p,x:.9},{...p,x:2}]},items=[{id:9,name:'Potion',icon_id:12}],links=m.markers.map((_,index)=>({mapId:'map',index,key,valid:true,route:r,entry:e}));
 const plan=A.mapArtworkPlan(m,links,items,{},[0,1,2,3,2],1);
 assert.deepEqual(plan.rows,[{index:0,x:.5,y:.3,path:'sprites/itemicons/12.png',kind:'item'}]);assert.equal(plan.omitted,2);
 assert.equal(A.mapArtworkPlan(m,links,items,{},[2]).rows[0].index,2);
 assert.equal(A.mapArtworkPlan(m,links,items,{},[0],41).rows.length,0);
 assert.equal(A.mapArtworkPlan(m,links.map(x=>({...x,valid:false})),items,{},[0]).rows.length,0);
});

test('directional artwork accepts only explicit nonempty cardinal frame assignments',()=>{
 const path='sprites/trainersprites/12.png',layout=A.sheetLayout(path,[path],12,4,3,1,true),px=new Uint8Array(12*4*4);px[3]=255;px[35]=255;
 assert.deepEqual(A.directionalFrames(path,12,4,px,layout,{north:2,south:0,west:null}),{north:2,south:0});
 assert.throws(()=>A.directionalFrames(path,12,4,px,layout,{east:1}));assert.throws(()=>A.directionalFrames(path,12,4,px,layout,{up:0}));assert.throws(()=>A.directionalFrames(path,12,4,px,{...layout,confirmed:false},{north:0}));
});
test('screen-space artwork placement skips crowded and edge-clipped sprites and responds to zoom',()=>{
 const rows=[{index:0,x:.5,y:.5,w:32,h:32},{index:1,x:.55,y:.5,w:32,h:32},{index:2,x:0,y:.5,w:32,h:32},{index:3,x:.8,y:.1,w:16,h:32}];
 const a=A.mapArtworkPlacement(rows,200,200);assert.deepEqual(a.rows.map(x=>x.index),[0]);assert.equal(a.omitted,3);
 const b=A.mapArtworkPlacement(rows,1000,1000);assert.deepEqual(b.rows.map(x=>x.index),[0,1,3]);assert.equal(b.omitted,1);
 assert.equal(A.mapArtworkPlacement(rows,0,200).rows.length,0);
});
test('manual facing key binds map checkpoint and exact marker coordinates',()=>{
 const p={kind:'Trainer',routeCheckpoint:'key',x:.5,y:.5},m={id:'map',markers:[p]};
 assert.equal(A.markerFacingKey(m,0),JSON.stringify(['map','key',.5,.5]));
 assert.equal(A.markerFacingKey({...m,markers:[{...p,x:.6}]},0)===A.markerFacingKey(m,0),false);
 assert.equal(A.markerFacingKey({...m,markers:[{...p,kind:'NPC'}]},0),null);
});
