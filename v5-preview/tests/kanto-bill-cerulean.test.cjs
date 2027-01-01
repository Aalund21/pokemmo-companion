'use strict';
const a=require('node:assert/strict'),test=require('node:test'),C=require('../v5-challenge.js'),V=require('../v5-incremental-map-viewer.js'),R=require('./regional-room-appearance-fixtures.cjs'),F=require('./kanto-bill-cerulean-fixtures.cjs');
const route=R.routes.get('kanto:route-25'),next=R.routes.get('kanto:route-24'),city=R.routes.get(F.cityId),routes=[route,next,city];
const first=JSON.stringify([route.id,'exits','handoff:'+next.id]),second=JSON.stringify([next.id,'exits','handoff:'+city.id]);
test('the Cerulean arrival requires a selected previous Ticket return and exact history',()=>{
 const now=Date.now(),run=C.newRun({id:'bill-city',name:'Bill city',mode:'story',at:now-60000});
 const via=C.guideMapNavigationHint(run,route,next,first,now-1000),mark={runId:run.id,areaId:route.id,at:now-2000,kind:'item-collected',objective:JSON.stringify([route.id,'items','ss-ticket']),source:'manual-reviewed-observation',evidence:'Synthetic ticket'};
 const h=C.guideMapCeruleanReturnHint(run,next,city,routes,[mark],via,second,now);a.ok(h);a.equal(h.ceruleanReturn,true);
 a.deepEqual(C.guideMapArrivalReference(run,city,routes,[mark],h,now),{fromArea:'Route 24',key:second,navigationOnly:true});
 for(const bad of [null,{...via,billReturn:false},{...via,runId:'other'},{...via,at:now+1},{...via,key:'wrong'},{...via,area:city.id},{...via,source:city.id},{...via,ceruleanReturn:true}])a.equal(C.guideMapCeruleanReturnHint(run,next,city,routes,[mark],bad,second,now),null);
 for(const history of [[],[{...mark,source:'other'}],[mark,{...mark,at:now-500,objective:'other'}],[mark,{...mark,at:now,areaId:city.id}]])a.equal(C.guideMapCeruleanReturnHint(run,next,city,routes,history,via,second,now),null);
 a.equal(C.guideMapCeruleanReturnHint(run,null,city,routes,[mark],via,second,now),null);
 a.equal(C.guideMapArrivalReference(run,city,routes,[mark],{...h,via:{...via,runId:'other'}},now),null);
 a.equal(C.guideMapArrivalReference(run,city,routes,[mark],{...h,key:first},now),null);
});
test('verified original compatibility retains the same north entrance and original gym approach',async()=>{
 const f=F.fixture(),p=await V.planKantoBillCerulean(f);a.ok(p);a.equal(p.section,'3_3');a.ok(p.x>=12&&p.x<36);
 a.equal(p.journey?.from,'3_3');a.equal(p.journey?.to,'7_5');a.equal(p.journey?.door.key,'w4');a.equal(p.journey?.back.key,'w1');a.equal(p.journey?.destinationLeg,true);
 const path=V.kantoBillCeruleanGymApproach(f.city,p.x,f.city.markers[0]);a.ok(path?.length>1);a.deepEqual(path[0],[p.x+.5,.5]);
 const g=Buffer.from(f.city.walkGrid,'base64');for(let x=0;x<48;x++)g[x]=x===17?3:0;f.city.walkGrid=g.toString('base64');a.equal((await V.planKantoBillCerulean(f)).x,17);
});
test('incomplete original boundaries never imply a crossing; missing or ambiguous gym evidence never draws its route',async()=>{
 for(const change of [f=>delete f.city.walkGrid,f=>delete f.west.walkGrid,f=>f.targets.billPrior=null,f=>f.targets.goal.key='wrong',f=>f.directory.groups['Other']=['3_3']]){
  const f=F.fixture();change(f);a.equal(await V.planKantoBillCerulean(f),null);
 }
 for(const change of [f=>f.gym.markers.splice(2,1),f=>f.city.markers[0].arrival[0]=9,f=>f.gym.markers[1].reciprocal=false,f=>f.gym.markers[3].x=7,f=>f.gym.complete_terrain=false,f=>f.city.markers[0].conditional=true]){
  const f=F.fixture();change(f);const p=await V.planKantoBillCerulean(f);a.ok(p);a.equal(p.journey,undefined);
 }
 const f=F.fixture(),p=await V.planKantoBillCerulean(f),g=Buffer.from(f.city.walkGrid,'base64');for(let x=0;x<48;x++)g[10*48+x]=0;f.city.walkGrid=g.toString('base64');a.equal(V.kantoBillCeruleanGymApproach(f.city,p.x,f.city.markers[0]),null);
 const r=F.fixture(F.rocket),rp=await V.planKantoBillCerulean(r);a.ok(rp);a.equal(rp.journey,undefined);
});
