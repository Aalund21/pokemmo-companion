'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),R=require('../v5-guide-arrival-references.js'),V=require('../v5-incremental-map-viewer.js');
test('unique doorway chain retains all intermediate floors and rejects equal alternatives, loops and oversized search',()=>{
 const nodes=['home','street','house','alley'];
 const keys=new Set(['home/street','street/home','street/house','house/street']);
 const edge=(a,b)=>keys.has(a+'/'+b)?[a,b]:null;
 assert.deepEqual(R.uniqueDoorChain(nodes,'home','house',edge).map(x=>[x.from,x.to]),[['home','street'],['street','house']]);
 assert.equal(R.uniqueDoorChain(nodes,'house','alley',edge),null);
 keys.add('home/alley');keys.add('alley/house');assert.equal(R.uniqueDoorChain(nodes,'home','house',edge),null);
 assert.equal(R.uniqueDoorChain(Array.from({length:25},(_,i)=>i),0,24,()=>true),null);
});
const release='a'.repeat(64);
function fixture(){
 const a='1_1',b='1_2',c='1_3';
 const dir={unit:1,names:{[a]:'Synthetic Town · House',[b]:'Synthetic Town',[c]:'Synthetic Town · Lab'},groups:{'Synthetic Town':[a,b,c]}};
 const door=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,footprint:[1,1]});
 const prior={kind:'items',id:'prior',section:a,area:'Synthetic Town',region:'Kanto'},goal={kind:'items',id:'target',section:c,area:prior.area,region:prior.region};
 const marker=(key,x,z)=>({key,type:'object',x,z});
 const room=markers=>({complete_terrain:true,bounds:[0,0,12,12],walkGridUnit:1,walkGrid:Buffer.alloc(144,3).toString('base64'),cells:[{x:0,z:0,w:12,h:12}],markers});
 const sections={[a]:room([door('d1',5,9,b,[2,2]),marker('prior',4,4)]),[b]:room([door('r1',2,2,a,[5,9]),door('d2',9,5,c,[2,9])]),[c]:room([door('r2',2,9,b,[9,5]),marker('target',6,5)])};
 const args={client:{async section(_,id){return {section:sections[id]}}},region:'BPRE',release,directory:dir,targets:{prior,goal,hasPrior:true},matcher:(d,id,ms)=>d.section===id?ms.find(m=>m.key===d.id):null,areaResolver:(_,n)=>n};
 return {a,b,c,dir,sections,args,prior,goal};
}
test('same-area navigation starts at prior room and preserves intermediate doors even if no local mesh path',async()=>{
 const f=fixture(),p=await V.planGuideDoorwayApproach(f.args);assert(p);assert.equal(p.from,f.a);assert.equal(p.to,f.c);assert.deepEqual(p.rooms.map(r=>[r.section,r.exit?.key,r.entry?.key]),[[f.a,'d1',undefined],[f.b,'d2','r1'],[f.c,undefined,'r2']]);assert(p.rooms[1].walkSupported);
 f.sections[f.a].walkGrid='';assert.equal((await V.planGuideDoorwayApproach(f.args)).rooms[0].walkSupported,false);
 f.sections[f.b].markers[1].conditional=true;assert.equal(await V.planGuideDoorwayApproach(f.args),null);
 f.sections[f.b].markers[1].conditional=false;f.sections[f.c].markers[0].arrival=[8,5];assert.equal(await V.planGuideDoorwayApproach(f.args),null);
});
test('building entrance and separate named destination start on a unique exterior without inferring current tile',async()=>{
 const f=fixture(),{a,b,c,dir,sections,goal,args}=f;
 let p=await V.planGuideDoorwayApproach({...args,targets:{goal}});assert(p);assert.equal(p.from,b);assert.equal(p.sourceLeg,false);
 assert.equal(await V.planGuideDoorwayApproach({...args,targets:{goal,hasPrior:true}}),null);
 dir.groups={'Synthetic Town':[a,b],'Synthetic Lab':[c]};dir.names[c]='Synthetic Lab';goal.area='Synthetic Lab';
 p=await V.planGuideDoorwayApproach({...args,targets:{goal,originArea:'Synthetic Town',hasPrior:true,prior:f.prior}});assert(p);assert.equal(p.from,a);assert.equal(p.to,c);
 assert.equal(await V.planGuideDoorwayApproach({...args,targets:{goal,originArea:'Wrong place',prior:f.prior}}),null);
 sections[b].complete_terrain=false;assert.equal(await V.planGuideDoorwayApproach({...args,targets:{goal,originArea:'Synthetic Town',prior:f.prior}}),null);
});
test('leaving an area follows the prior room only for an independently verified exit',async()=>{
 const f=fixture(),{a,b,c,dir,sections,goal,args}=f;
 const other='1_4';dir.names[other]='Other town';goal.kind='exits';goal.id='exit';goal.directHandoff=true;
 sections[c].markers[1]={key:'exit',type:'warp',status:'linked',x:6,z:5,target:other,arrival:[2,4],footprint:[1,1]};
 const targets={prior:f.prior,goal,hasPrior:true,exitRelease:release};
 const p=await V.planGuideDoorwayApproach({...args,targets});assert(p);assert.equal(p.from,a);assert.equal(p.to,c);
 assert.equal(await V.planGuideDoorwayApproach({...args,targets:{...targets,exitRelease:'b'.repeat(64)}}),null);
 sections[c].markers[1].conditional=true;assert.equal(await V.planGuideDoorwayApproach({...args,targets}),null);
});
test('ordinary arrival requires a unique source path and real user-selected tab hint',()=>{
 const C=require('../v5-challenge.js'),source=require('../routes/unova-nuvema-town.json'),dest=require('../routes/unova-route-1.json'),run={id:'r',startedAt:1},key=JSON.stringify([source.id,'exits','handoff:'+dest.id]);
 const h=C.guideMapNavigationHint(run,source,dest,key,2);assert(h?.navigationOnly);assert.equal(h.key,key);
 assert.deepEqual(C.guideMapArrivalReference(run,dest,[source,dest],[],h,3),{fromArea:source.name,key,navigationOnly:true});
 assert.equal(C.guideMapArrivalReference(run,dest,[source,dest],[],{...h,navigationOnly:false},3),null);
 assert.equal(C.guideMapNavigationHint(run,source,{...dest,connections:[]},key,2),null);
 assert.equal(C.guideMapNavigationHint(run,{...source,connections:[{...source.connections[0],conditional:true}]},dest,key,2),null);
 assert.equal(C.guideMapNavigationHint(run,source,dest,key,0),null);
});
test('ordinary regional arrival starts on the destination side and follows its next interior door',async()=>{
 const f=fixture(),{a,b,c,dir,sections,goal,args}=f;
 dir.groups={'Source Town':[a],'Synthetic Town':[b,c]};dir.names[a]='Source Town';Object.assign(sections[c].markers[1],{referenceCandidate:true,referenceKind:'item',itemRefId:'target',nativeItemName:'Potion'});
 const targets={goal,navigationArrival:'Source Town'};
 const p=await V.planRegionalNavigationArrival({...args,targets});assert(p);assert.equal(p.from,b);assert.equal(p.to,c);assert.equal(p.arrivalFrom,'Source Town');
 assert.deepEqual(p.rooms.map(r=>[r.section,r.entry?.key,r.exit?.key]),[[b,'r1','d2'],[c,'r2',undefined]]);assert(p.rooms.every(r=>r.walkSupported));
 const saved=sections[b].markers[0];sections[b].markers[0]={...saved,conditional:true};assert.equal(await V.planRegionalNavigationArrival({...args,targets}),null);sections[b].markers[0]=saved;
 sections[a].markers.push({key:'second-crossing',type:'warp',status:'linked',x:1,z:1,target:c,arrival:[10,1]});sections[c].markers.push({key:'second-back',type:'warp',status:'linked',x:10,z:1,target:a,arrival:[1,1]});assert.equal(await V.planRegionalNavigationArrival({...args,targets}),null);
});
test('ordinary arrival hints extend to source-backed canonical relationships in four other regions',()=>{
 const C=require('../v5-challenge.js'),run={id:'r',startedAt:1};
 for(const [a,b] of [['kanto-pallet-town','kanto-route-1'],['johto-new-bark-town','johto-route-29'],['hoenn-littleroot-town','hoenn-route-101'],['sinnoh-sandgem-town','sinnoh-route-202']]){
  const source=require('../routes/'+a+'.json'),dest=require('../routes/'+b+'.json'),key=JSON.stringify([source.id,'exits','handoff:'+dest.id]);
  assert(C.guideMapNavigationHint(run,source,dest,key,2)?.navigationOnly,a);
  assert.equal(C.guideMapNavigationHint(run,source,{...dest,connections:dest.connections.map(e=>e.name===source.name?{...e,requires:['Surf']}:e)},key,2),null);
 }
});
