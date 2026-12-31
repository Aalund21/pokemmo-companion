'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),R=require('./regional-room-appearance-fixtures.cjs');
const release='a'.repeat(64),pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const fixtures=[
 {area:'T.G. Eterna Building',route:'sinnoh:eterna-city',room:'eterna-jupiter-entrance-reference',id:'72',group:'T.G. Eterna Building',label:'T.G. Eterna Building · 1F',sourceSection:'220',sourceGroup:'Spear Pillar',sourceLabel:'Spear Pillar · section 220',key:'o4',name:'Commander Jupiter',cue:/upstairs/},
 {area:'Distortion World',route:'sinnoh:distortion-world',room:'distortion-cyrus',id:'581',group:'Distortion World',label:'Distortion World · B7F',sourceSection:'308',sourceGroup:'Galactic HQ',sourceLabel:'Galactic HQ · 4F',key:'o0',name:'Cyrus',cue:/lower platform/}
];
for(const s of fixtures)test('regional moving scene appearance: '+s.name,async()=>{
 const region='CPUE',goal=Q.guideObjectiveDescriptor(R.read(s.area,'Sinnoh'),JSON.stringify([s.route,'rooms',s.room]));assert(goal);
 const directory={unit:32,names:{[s.id]:s.label,[s.sourceSection]:s.sourceLabel},groups:{[s.group]:[s.id],[s.sourceGroup]:[s.sourceSection]}};
 const raw=L.regionalActorRecords.find(r=>r.code===region&&r.section===s.sourceSection&&r.key===s.key);
 const m=L.regionalMarkerAnnotation(region,s.sourceSection,{key:raw.key,type:raw.type,script:raw.script,role:raw.role,graphics:raw.graphics,x:raw.x,z:raw.z});
 const p={region,sectionId:s.sourceSection,section:{complete_terrain:true,cells:[{x:Math.floor(m.x/32),z:Math.floor(m.z/32)}],markers:[m]},sprites:{[region]:{[m.graphics]:{src:pixel,w:16,h:24}}}};
 let requests=[],payload=p;
 const args={matcher:Q.guideRoomMatch,client:{section:async(...a)=>{requests.push(a);return payload}},region,release,directory,id:s.id,targets:{goal,roomRelease:release}};
 const out=await V.regionalMovingStoryAppearance(args);assert.equal(out.name,s.name);assert.equal(out.src,pixel);assert.match(out.note,s.cue);assert.match(out.note,/exact position unverified/);assert(!('x' in out||'z' in out||'section' in out));assert.deepEqual(requests[0].slice(0,3),[region,s.sourceSection,release]);
 for(const alt of [{...args,region:'IPKE'},{...args,id:s.sourceSection},{...args,targets:{...args.targets,lookupOnly:true}},{...args,targets:{...args.targets,roomRelease:'b'.repeat(64)}},{...args,targets:{...args.targets,goal:{...goal,message:'wrong'}}},{...args,directory:{...directory,groups:{...directory.groups,[s.sourceGroup]:[s.sourceSection,s.sourceSection]}}},{...args,directory:{...directory,groups:{...directory.groups,[s.sourceGroup]:{bad:true}}}}]){const n=requests.length;assert.equal(await V.regionalMovingStoryAppearance(alt),null);assert.equal(requests.length,n);}
 for(const bad of [{graphics:m.graphics+1},{script:99},{x:m.x+1},{referenceArea:'wrong'},{referenceSource:'wrong'},{referenceTrainer:false}]){
  payload={...p,section:{...p.section,markers:[{...m,...bad}]}};assert.equal(await V.regionalMovingStoryAppearance(args),null);
 }
 for(const bad of [{markers:[m,m]},{complete_terrain:false},{cells:[]}]){payload={...p,section:{...p.section,...bad}};assert.equal(await V.regionalMovingStoryAppearance(args),null);}
 payload={...p,sectionId:s.id};assert.equal(await V.regionalMovingStoryAppearance(args),null);
 payload={...p,sprites:{}};assert.equal(await V.regionalMovingStoryAppearance(args),null);
 payload=p;const ctrl=new AbortController();ctrl.abort();assert.equal(await V.regionalMovingStoryAppearance({...args,signal:ctrl.signal}),null);
});
