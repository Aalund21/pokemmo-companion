'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),D=require('../v5-map-crossing-reference-data.js'),C=require('../v5-challenge.js'),R=require('./regional-room-appearance-fixtures.cjs');
const release='d'.repeat(64);
test('exact early Sinnoh catalog handoffs preserve the logical destination and selected map hint, not a completed move',()=>{
 const refs=D.sinnohBoundaryRefs;assert.equal(Object.keys(refs).length,22);
 for(const [k,d] of Object.entries(refs)){
  const [,id]=k.split('|'),ref=R.read(d.area,'Sinnoh'),key=JSON.stringify([d.routeId,'exits',id]),g=Q.guideObjectiveDescriptor(ref,key),src=require('../routes/'+d.routeId.replace(':','-')+'.json'),dest=require('../routes/'+id.replace('handoff:','').replace(':','-')+'.json');
  assert.equal(g.kind,'boundary-reference');assert.equal(g.goal,undefined);assert.equal(g.section,d.section);assert.equal(g.sinnohBoundaryReference,true);
  const advisory=src.connections.find(e=>e.name===dest.name).requires===null;assert.equal(C.guideMapStepKey(src,{handoff:dest,advisoryHandoff:advisory}),key);
  assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dest,key,1)?.navigationOnly,true);
  assert.equal(Q.guideObjectiveDescriptor({...ref,requestedArea:'wrong'},key),null);
 }
});
test('source geometry distinguishes unique compatible seam from multiple or unavailable crossing; no path inferred', {skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups};const options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}},q=(area,id)=>{const r=R.read(area,'Sinnoh');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits','handoff:sinnoh:'+id]))},plan=(goal,nav)=>V.planSinnohBoundary({...options,targets:{goal,hasPrior:false,navigationArrival:nav}});
 const a=await plan(q('Twinleaf Town','route-201'),null);assert.deepEqual(a.exit,[111,864]);assert.equal(a.walk,null);
 const b=await plan(q('Route 201','verity-lakefront'),'Twinleaf Town');assert.deepEqual(b.arrival,[111,863]);assert.equal(b.exit,null);assert.equal(b.runs.length,3);assert.equal(b.walk,null);
 const c=await plan(q('Route 201','sandgem-town'),'Twinleaf Town');assert.equal(c.exit,null);assert.equal(c.runs.length,0);assert.equal(c.walk,null);
 const e=await plan(q('Route 202','jubilife-city'),'Sandgem Town');assert.deepEqual(e.arrival,[186,831]);assert.equal(e.exit,null);assert.equal(e.walk,null);
 const f=await plan(q('Route 205','eterna-city'),null);assert.deepEqual(f.exit,[287,531]);assert.equal(f.section,'349');assert.equal(f.walk,null);
 const s=d.sections['411'],grid=Buffer.from(s.walkGrid,'base64');grid[110-96]=0;s.walkGrid=grid.toString('base64');assert.equal(await plan(q('Twinleaf Town','route-201'),null),null);
});

test('Twinleaf original opening preserves each room, reverse doorway, and source-only arrival', {skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}},desc=(area,key)=>Q.guideObjectiveDescriptor(R.read(area,'Sinnoh'),JSON.stringify(key)),plan=(targets)=>V.planSinnohTwinleafStory({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance});
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const home='sinnoh:twinleaf-town',road='sinnoh:route-201',barry=desc('Twinleaf Town',[home,'npcs','interaction:sinnoh:twinleaf-town:barry-home']),exit=desc('Twinleaf Town',[home,'exits','handoff:sinnoh:route-201']),mom=desc('Twinleaf Town',[home,'items','running-shoes']),parcel=desc('Twinleaf Town',[home,'rooms','sinnoh-parcel']),starter=desc('Route 201',[road,'npcs','interaction:sinnoh:route-201:rowan-starter-briefcase']);
 const a=await plan({goal:barry,sinnohOpening:true});assert.deepEqual(a.rooms.map(r=>r.section),['415','414','411','412','413']);assert.equal(a.rooms[0].walkSupported,false);assert.equal(a.rooms[1].walkSupported,true);assert.equal(a.rooms[3].walkSupported,true);assert.equal(a.rooms[4].destinationUnverified,true);
 assert.equal(await plan({goal:barry}),null);
 const b=await plan({goal:exit,prior:barry,hasPrior:true});assert.deepEqual(b.rooms.map(r=>r.section),['413','412','411']);assert.equal(b.sinnohBoundaryDeparture.walk,null);assert.deepEqual(b.sinnohBoundaryDeparture.arrival,[105,875]);
 for(const goal of [mom,parcel]){const c=await plan({goal,navigationArrival:'Route 201'});assert.deepEqual(c.rooms.map(r=>r.section),['411','414']);assert.deepEqual(c.sinnohInteriorArrival.arrival,[111,864]);assert.equal(c.sinnohInteriorArrival.walk,null);const e=await plan({goal:exit,prior:goal,hasPrior:true});assert.deepEqual(e.rooms.map(r=>r.section),['414','411']);assert.deepEqual(e.sinnohBoundaryDeparture.arrival,[116,885]);}
 const f=await plan({goal:starter,navigationArrival:'Twinleaf Town'});assert.deepEqual(f.arrival,[111,863]);assert.equal(f.walk,null);
 assert.equal(await plan({goal:starter,navigationArrival:'Sandgem Town'}),null);
});
test('Sandgem original research lab doorway precedes Rowan and reverse departure, without an invented Route 201 seam',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Sandgem Town','Sinnoh'),key=(k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=key('items','rowan-dex'),exit=key('exits','handoff:sinnoh:route-201'),plan=targets=>V.planSinnohSandgemStory({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,navigationArrival:'Route 201'});assert.deepEqual(a.rooms.map(x=>x.section),['418','422']);assert.equal(a.rooms[0].walkSupported,false);assert.equal(a.rooms[0].exit.key,'w2');assert.equal(a.rooms[1].destinationUnverified,true);assert.equal(await plan({goal,navigationArrival:'Route 202'}),null);
 const b=await plan({goal:exit,prior:goal,hasPrior:true});assert.deepEqual(b.rooms.map(x=>x.section),['422','418']);assert.deepEqual(b.sinnohBoundaryDeparture.arrival,[168,842]);assert.equal(b.sinnohBoundaryDeparture.exit,null);assert.equal(b.sinnohBoundaryDeparture.walk,null);
 d.sections['422'].markers.find(m=>m.key==='w0').arrival=[167,842];assert.equal(await plan({goal,navigationArrival:'Route 201'}),null);
});
test('Lake Verity paired original entrances stay candidates; only the observed early scene selects the return map',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const f=R.read('Verity Lakefront','Sinnoh'),l=R.read('Lake Verity','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),entry=key(f,'exits','handoff:sinnoh:lake-verity'),exit=key(l,'exits','handoff:sinnoh:verity-lakefront'),scene=key(l,'rooms','sinnoh-lake-intro'),road=key(f,'exits','handoff:sinnoh:route-201'),plan=targets=>V.planSinnohLakeGate({...options,targets,appearance:Q.guideRoomAppearance,roomMatcher:Q.guideRoomMatch});
 const a=await plan({goal:entry});assert.deepEqual(a.points,[[80,843],[81,843]]);assert.equal(a.walk,null);
 const b=await plan({goal:scene,navigationArrival:'Verity Lakefront'});assert.deepEqual(b.points,[[46,54],[47,54]]);assert.equal(b.arrival,true);assert.equal(b.walk,null);
 assert.equal(await plan({goal:exit}),null);const c=await plan({goal:exit,prior:scene,hasPrior:true});assert.equal(c.mode,'leave');assert.equal(c.section,'311');assert.equal(c.walk,null);
 const e=await plan({goal:road,navigationArrival:'Lake Verity'});assert.deepEqual(e.points,[[80,843],[81,843]]);assert.equal(e.returnFront,true);
 for(const [x,y] of [['verity-lakefront','lake-verity'],['lake-verity','verity-lakefront']]){const src=require('../routes/sinnoh-'+x+'.json'),dst=require('../routes/sinnoh-'+y+'.json'),k=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),k);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,k,1)?.navigationOnly,true)}
 d.sections['312'].markers.find(m=>m.key==='w1').arrival=[81,843];assert.equal(await plan({goal:entry}),null);
});
