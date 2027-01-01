'use strict';
const a=require('node:assert/strict'),test=require('node:test'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('./regional-room-appearance-fixtures.cjs'),B=require('./kanto-bill-departure-fixtures.cjs');
const route=R.routes.get('kanto:route-25'),next=R.routes.get('kanto:route-24'),city=R.routes.get('kanto:cerulean-city'),key=JSON.stringify([route.id,'exits','handoff:'+next.id]),ticket=JSON.stringify([route.id,'items','ss-ticket']);
test('Route 24 navigation hint is scoped to the actual latest reviewed ticket mark',()=>{
 const now=Date.now(),run=C.newRun({id:'bill-return',name:'Bill return',mode:'story',at:now-60000}),h=C.guideMapNavigationHint(run,route,next,key,now);
 a.equal(h.billReturn,true);a.equal(C.guideMapStepKey(next,{handoff:city,advisoryHandoff:true}),JSON.stringify([next.id,'exits','handoff:'+city.id]));
 const mark={runId:run.id,areaId:route.id,at:now-1000,kind:'item-collected',objective:ticket,source:'manual-reviewed-observation',evidence:'Synthetic recorded ticket'};
 a.deepEqual(C.guideMapArrivalReference(run,next,[route,next,city],[mark],h,now),{fromArea:'Route 25',key,navigationOnly:true});
 for(const events of [[],[{...mark,objective:'other'}],[{...mark,source:'other'}],[mark,{...mark,areaId:next.id,at:now}]])
  a.equal(C.guideMapArrivalReference(run,next,[route,next,city],events,h,now),null);
 a.equal(C.guideMapArrivalReference(run,next,[route,next,city],[mark],{...h,billReturn:false},now),null);
});
function fixture(){
 const f=B.fixture(),cityRoom={bounds:[0,0,48,40],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(48*40,3).toString('base64'),cells:[{x:0,z:0,w:48,h:40}],markers:[]};
 f.directory.names['3_3']='Cerulean City';f.directory.groups['Cerulean City']=['3_3'];f.sections['3_3']=cityRoom;
 f.targets={goal:{region:'Kanto',area:'Route 24',routeId:'kanto:route-24',kind:'boundary-reference',id:'handoff:kanto:cerulean-city',section:'3_43'},prior:null,billPrior:f.prior,kantoBillReturn:true,hasPrior:true};
 f.warpMatcher=Q.guideWarpMarker;
 return {...f,cityRoom};
}
test('return uses the previous cottage approach’s corresponding original east border and compatible south boundary',async()=>{
 const f=fixture(),p=await V.planKantoBillReturn(f);a.ok(p);a.equal(p.section,'3_43');a.ok(p.z>=0&&p.z<20);a.equal(p.south.length,24);
 const walk=V.kantoBillSouthApproach(f.west,p.z,p.south);a.ok(walk.walk.length>1);a.deepEqual(walk.walk[0],[23.5,p.z+.5]);a.deepEqual(walk.walk.at(-1),[walk.x+.5,39.5]);
 // Offset -12/+12 matters: city north tile 17 maps to Route 24 x5 only.
 const g=Buffer.from(f.cityRoom.walkGrid,'base64');for(let x=0;x<48;x++)g[x]=x===17?3:0;f.cityRoom.walkGrid=g.toString('base64');
 const limited=await V.planKantoBillReturn(f);a.deepEqual(limited.south,[5]);a.equal(V.kantoBillSouthApproach(f.west,limited.z,limited.south).x,5);
});
test('missing or incompatible grids never imply crossing; original arrival can survive missing south proof',async()=>{
 const f=fixture();delete f.cityRoom.walkGrid;const p=await V.planKantoBillReturn(f);a.ok(p);a.deepEqual(p.south,[]);a.equal(V.kantoBillSouthApproach(f.west,p.z,p.south),null);
 const g=fixture();delete g.west.walkGrid;a.equal(await V.planKantoBillReturn(g),null);
 const h=fixture();h.targets.billPrior=null;a.equal(await V.planKantoBillReturn(h),null);
 const j=fixture();const g2=Buffer.from(j.west.walkGrid,'base64');for(let x=0;x<24;x++)g2[25*24+x]=0;j.west.walkGrid=g2.toString('base64');const blocked=await V.planKantoBillReturn(j);a.ok(blocked);a.equal(V.kantoBillSouthApproach(j.west,blocked.z,blocked.south),null);
});
