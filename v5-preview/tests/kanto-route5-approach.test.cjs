'use strict';
const a=require('node:assert/strict'),test=require('node:test'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('./regional-room-appearance-fixtures.cjs'),F=require('./kanto-route5-approach-fixtures.cjs'),B=require('./kanto-bill-cerulean-fixtures.cjs');
const city=R.routes.get(F.cityId),route=R.routes.get(F.routeId),ticket=R.routes.get('kanto:route-25'),tunnel=R.routes.get(F.tunnelId);
test('Route 5 arrival is conditional on the exact latest manual storyline marks and explicit selected handoff',()=>{
 const now=Date.now(),run=C.newRun({id:'route5',name:'route5',mode:'story',at:now-60000}),hint=C.guideMapNavigationHint(run,city,route,F.entryKey,now),routes=[city,route,ticket,tunnel];
 a.equal(hint.ceruleanSouth,true);a.equal(C.guideMapStepKey(route,{handoff:tunnel}),F.exitKey);
 const mark=(area,kind,id,event,at)=>({runId:run.id,areaId:area.id,at:now-at,kind:event,objective:JSON.stringify([area.id,kind,id]),source:'manual-reviewed-observation',evidence:'Synthetic review'});
 const history=[mark(ticket,'items','ss-ticket','item-collected',3000),mark(city,'trainers',B.misty,'trainer-victory',2000),mark(city,'trainers',B.rocket,'trainer-victory',1000)];
 a.deepEqual(C.guideMapArrivalReference(run,route,routes,history,hint,now),{fromArea:'Cerulean City',key:F.entryKey,navigationOnly:true});
 for(const removed of [0,1,2])a.equal(C.guideMapArrivalReference(run,route,routes,history.filter((_,i)=>i!==removed),hint,now),null);
 a.equal(C.guideMapArrivalReference(run,route,routes,history,{...hint,ceruleanSouth:false},now),null);
 a.equal(C.guideMapArrivalReference(run,route,routes,[...history,{...history[2],at:now,objective:'other'}],hint,now),null);
 a.equal(C.guideMapNavigationHint(run,{...city,connections:city.connections.map(c=>c.name==='Route 5'?{...c,conditional:true}:c)},route,F.entryKey,now),null);
});
test('the exact north underground warp resolves both ways and the selected compatible boundary is shared',async()=>{
 const f=F.fixture(),verified=await V.verifyGuideExitTargets({...f,targets:f.routeTargets,matcher:Q.guideWarpMarker});a.ok(verified);a.equal(verified.exitRelease,f.release);
 const p=await V.planKantoRoute5Entrance(f),r=await V.planKantoRoute5Entrance({...f,targets:verified});a.ok(p&&r);a.equal(p.x,r.x);a.equal(p.journey.from,'7_5');a.equal(p.journey.to,'3_3');a.equal(p.journey.sourceLeg,true);a.deepEqual(p.journey.aperture.map(d=>[d.key,d.x,d.z]),[['w0',7,18],['w1',8,18],['w2',9,18]]);
 const rp=V.kantoRoute5Walk(f.route5,r.x,f.route5.markers[0]),cp=V.kantoCeruleanSouthWalk(f.city,p.x,f.city.markers[0]);a.ok(rp.length>1&&cp.length>1);a.deepEqual(rp[0],[r.x+.5,.5]);a.deepEqual(cp.at(-1),[p.x+.5,39.5]);
 const g=Buffer.from(f.route5.walkGrid,'base64');for(let x=0;x<48;x++)g[x]=x===17?3:0;f.route5.walkGrid=g.toString('base64');a.equal((await V.planKantoRoute5Entrance(f)).x,17);
 const rocket=F.fixture(B.rocket),reference=await V.planKantoRoute5Entrance(rocket);a.ok(reference);a.equal(reference.journey,undefined);
});
test('missing grids, wrong entrance floor or blocked routes never yield a false boundary or walk',async()=>{
 for(const change of [f=>delete f.route5.walkGrid,f=>delete f.city.walkGrid,f=>f.directory.names['1_30']='Wrong room',f=>f.entrance.markers[0].arrival[0]=32,f=>f.route5.markers[0].conditional=true,f=>f.route5.markers.push({...f.route5.markers[0],key:'other'})]){
  const f=F.fixture();change(f);a.equal(await V.planKantoRoute5Entrance(f),null);
 }
 const f=F.fixture(),g=Buffer.from(f.route5.walkGrid,'base64');for(let x=0;x<48;x++)g[10*48+x]=0;f.route5.walkGrid=g.toString('base64');a.equal(await V.planKantoRoute5Entrance(f),null);
 const h=F.fixture();h.targets={...h.routeTargets,navigationArrival:'Other'};a.equal(await V.planKantoRoute5Entrance(h),null);
 const j=F.fixture();delete j.gym.walkGrid;const p=await V.planKantoRoute5Entrance(j);a.ok(p);a.equal(p.journey.sourceLeg,false);
});
