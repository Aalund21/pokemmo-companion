'use strict';
const a=require('node:assert/strict'),test=require('node:test'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('./regional-room-appearance-fixtures.cjs');
function fixture(){
 const release='d'.repeat(64),route=R.routes.get('kanto:route-6'),prior=Q.guideObjectiveDescriptor(R.read('Underground Route 5-6','Kanto'),JSON.stringify(['kanto:underground-route-5-6','exits','handoff:kanto:route-6']));
 const portal=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
 const room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 const south=room(15,10,[portal('w1',6,8,'3_24',[19,13])]),outside=room(24,40,[portal('w0',19,13,'1_32',[6,8])]),city=room(48,40);
 const directory={unit:1,names:{'1_32':'Underground Path · South entrance','3_24':'Route 6','3_5':'Vermilion City'},groups:{'Underground Path':['1_32'],'Route 6':['3_24'],'Vermilion City':['3_5']}},sections={'1_32':south,'3_24':outside,'3_5':city};
 return {route,south,outside,city,matcher:Q.guideWarpMarker,region:'BPRE',release,directory,targets:{goal:{region:'Kanto',area:'Route 6',routeId:route.id,kind:'boundary-reference',id:'handoff:kanto:vermilion-city',section:'3_24'},route6Prior:prior,prior:null,hasPrior:false,kantoRoute6Departure:true},client:{async section(_,id){return{section:sections[id]}}}};
}
test('Route 6 departure retains the exact original south tunnel doorway and compatible Vermilion offset',async()=>{
 const f=fixture(),p=await V.planKantoRoute6Departure(f);a.ok(p);a.equal(p.entry.key,'w0');a.equal(p.south.length,24);
 const walk=V.kantoRoute6SouthWalk(f.outside,f.outside.markers[0],p.south);a.ok(walk.walk.length>1);a.deepEqual(walk.walk.at(-1),[walk.x+.5,39.5]);
 const g=Buffer.from(f.city.walkGrid,'base64');for(let x=0;x<48;x++)g[x]=x===17?3:0;f.city.walkGrid=g.toString('base64');const limited=await V.planKantoRoute6Departure(f);a.deepEqual(limited.south,[5]);
});
test('wrong original return evidence suppresses arrival; missing border grid preserves only exact door',async()=>{
 for(const change of [f=>f.targets.route6Prior=null,f=>f.south.markers[0].reciprocal=false,f=>f.outside.markers[0].arrival[1]=7,f=>f.directory.names['1_32']='Wrong tunnel']){
  const f=fixture();change(f);a.equal(await V.planKantoRoute6Departure(f),null);
 }
 const f=fixture();delete f.city.walkGrid;const p=await V.planKantoRoute6Departure(f);a.ok(p);a.deepEqual(p.south,[]);a.equal(V.kantoRoute6SouthWalk(f.outside,f.outside.markers[0],p.south),null);
 const g=fixture(),grid=Buffer.from(g.outside.walkGrid,'base64');for(let x=0;x<24;x++)grid[25*24+x]=0;g.outside.walkGrid=grid.toString('base64');const blocked=await V.planKantoRoute6Departure(g);a.ok(blocked);a.equal(V.kantoRoute6SouthWalk(g.outside,g.outside.markers[0],blocked.south),null);
});
