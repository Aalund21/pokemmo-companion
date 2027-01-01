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
test('Oreburgh mine retains five original entrance tiles and reciprocal center stairs without inventing entrance position',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Oreburgh City','Sinnoh'),mine=R.read('Oreburgh Mine','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),entry=key(city,'exits','handoff:sinnoh:oreburgh-mine'),exit=key(mine,'exits','handoff:sinnoh:oreburgh-city'),roark=key(mine,'npcs','interaction:sinnoh:oreburgh-mine:roark-mine-dialogue'),plan=targets=>V.planSinnohOreburghMine({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:entry,navigationArrival:'Oreburgh Gate'});assert.deepEqual(a.points,[[300,795],[301,795],[302,795],[303,795],[304,795]]);assert.deepEqual(a.arrival,[258,749]);console.log('original mine city walk length',a.walk?.length||0);
 const b=await plan({goal:roark,navigationArrival:'Oreburgh City'});assert.deepEqual(b.rooms.map(x=>x.section),['198','199']);assert.deepEqual(b.sinnohMineCue.points,[[11,1],[12,1],[13,1]]);assert.equal(b.rooms[0].walkSupported,false);assert.equal(b.rooms[1].destinationUnverified,true);
 const c=await plan({goal:exit,prior:roark,hasPrior:true});assert.deepEqual(c.rooms.map(x=>x.section),['199','198','45']);assert.deepEqual(c.sinnohMineCue.points,[[301,795],[302,795],[303,795]]);console.log('original mine B1F reverse walk supported',c.rooms[1].walkSupported);
 assert.equal(await plan({goal:exit}),null);d.sections['45'].markers.find(m=>m.key==='w11').arrival=[12,1];assert.equal(await plan({goal:entry}),null);
});
test('After mine dialogue, Roark Gym map begins from the original city return and preserves the post-victory west doorway',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Oreburgh City','Sinnoh'),key=(k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=key('trainers','npc:sinnoh:oreburgh-city:gym-leader-roark'),exit=key('exits','handoff:sinnoh:oreburgh-gate'),plan=targets=>V.planSinnohOreburghMine({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,navigationArrival:'Oreburgh Mine'});assert.deepEqual(a.rooms.map(x=>x.section),['45','47']);assert.deepEqual(a.sinnohMineCue.points,[[301,795],[302,795],[303,795]]);assert.equal(a.rooms[1].destinationUnverified,true);assert.equal(await plan({goal,navigationArrival:'Oreburgh Gate'}),null);
 const b=await plan({goal:exit,prior:goal,hasPrior:true});assert.deepEqual(b.rooms.map(x=>x.section),['47','45']);assert.deepEqual(b.sinnohMineCue.arrival,[282,756]);assert.deepEqual(b.sinnohMineCue.points,[[258,749]]);assert.equal(await plan({goal:exit}),null);console.log('Original Gym return walk length',b.sinnohMineCue.walk?.length||0);
});
test('Jubilife school entry and actual Parcel-to-first-clown departure retain original doorways',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Jubilife City','Sinnoh'),key=(k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),barry=key('npcs','interaction:sinnoh:jubilife-city:barry-school-parcel'),coupon=key('rooms','jubilife-coupon-1'),plan=targets=>V.planSinnohJubilifeSchool({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,appearance:Q.guideRoomAppearance,roomMatcher:Q.guideRoomMatch});
 const a=await plan({goal:barry,navigationArrival:'Route 202'});assert.deepEqual(a.rooms.map(x=>x.section),['3','29']);assert.equal(a.rooms[0].exit.key,'w7');assert.equal(a.rooms[1].destinationUnverified,true);assert.equal(await plan({goal:barry,navigationArrival:'Route 203'}),null);
 const b=await plan({goal:coupon,prior:barry,hasPrior:true});assert.deepEqual(b.rooms.map(x=>x.section),['29','3']);assert.deepEqual(b.sinnohInteriorArrival.arrival,[168,776]);assert.equal(b.sinnohInteriorArrival.walk,null);assert.equal(b.rooms[1].destinationUnverified,true);assert.equal(await plan({goal:coupon}),null);
 d.sections['29'].markers.find(m=>m.key==='w0').arrival=[169,776];assert.equal(await plan({goal:barry,navigationArrival:'Route 202'}),null);
});
test('Oreburgh return preserves exact original native entry without guessing a west route',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const gate=R.read('Oreburgh Gate','Sinnoh'),road=R.read('Route 203','Sinnoh'),key=(r,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits','handoff:sinnoh:'+id])),plan=targets=>V.planSinnohOreburghReturn({...options,targets,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:key(gate,'route-203'),navigationArrival:'Oreburgh City'});assert.deepEqual(a.arrival,[27,22]);assert.equal(a.walk,null);
 const b=await plan({goal:key(road,'jubilife-city'),navigationArrival:'Oreburgh Gate'});assert.deepEqual(b.arrival,[246,749]);assert.equal(b.walk,null);
 assert.equal(await plan({goal:key(gate,'route-203'),navigationArrival:'Oreburgh City',hasPrior:true}),null);
 d.sections['258'].markers.find(m=>m.key==='w1').arrival=[259,749];assert.equal(await plan({goal:key(gate,'route-203'),navigationArrival:'Oreburgh City'}),null);
});
test('Ravaged Path south entrance and acknowledged north crossing preserve distinct Route 204 sections',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const road=R.read('Route 204','Sinnoh'),cave=R.read('Ravaged Path','Sinnoh'),key=(r,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits',id])),entry=key(road,'handoff:sinnoh:ravaged-path'),cross=key(cave,'sinnoh-ravaged-cross'),exit=key(cave,'handoff:sinnoh:route-204'),north=key(road,'handoff:sinnoh:floaroma-town'),plan=targets=>V.planSinnohRavagedPath({...options,targets,warpMatcher:Q.guideWarpMarker});
 assert.equal(entry.section,'345');assert.equal(entry.target,'254');assert.equal(exit.section,'254');assert.equal(exit.target,'346');assert.equal(cross.section,'254');assert.equal(cross.target,'346');
 const a=await plan({goal:cross,navigationArrival:'Route 204'});assert.deepEqual(a.arrival,[19,50]);assert.equal(a.walk,null);const n=await plan({goal:north,navigationArrival:'Ravaged Path'});assert.deepEqual(n.arrival,[180,698]);assert.equal(n.section,'346');
 assert.equal(await plan({goal:cross,navigationArrival:'Route 204',hasPrior:true}),null);
 for(const [x,y] of [['route-204','ravaged-path'],['ravaged-path','route-204']]){const src=require('../routes/sinnoh-'+x+'.json'),dst=require('../routes/sinnoh-'+y+'.json'),k=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),k);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,k,1)?.navigationOnly,true);}
 d.sections['254'].markers.find(m=>m.key==='w1').arrival=[181,698];assert.equal(await plan({goal:cross,navigationArrival:'Route 204'}),null);
});
test('Floaroma storyline meadow rescue uses the paired southern original entrance, not the distant honey approach',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const town=R.read('Floaroma Town','Sinnoh'),meadow=R.read('Floaroma Meadow','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),entry=key(town,'exits','handoff:sinnoh:floaroma-meadow'),exit=key(meadow,'exits','handoff:sinnoh:floaroma-town'),grunt=key(meadow,'rooms','meadow-grunt-first'),works=key(meadow,'rooms','meadow-works-key'),road=key(town,'exits','handoff:sinnoh:route-205'),plan=targets=>V.planSinnohMeadowGate({...options,targets,warpMatcher:Q.guideWarpMarker,appearance:Q.guideRoomAppearance,roomMatcher:Q.guideRoomMatch});
 const a=await plan({goal:entry});assert.deepEqual(a.points,[[162,641],[163,641]]);assert.equal(a.walk,null);
 const b=await plan({goal:grunt,navigationArrival:'Floaroma Town'});assert.deepEqual(b.points,[[12,54],[13,54]]);assert.equal(b.arrival,true);assert.equal(b.walk,null);
 assert.equal(await plan({goal:exit}),null);const c=await plan({goal:exit,prior:works,hasPrior:true});assert.deepEqual(c.points,[[12,54],[13,54]]);assert.equal(c.mode,'leave');
 const n=await plan({goal:road,navigationArrival:'Floaroma Meadow'});assert.deepEqual(n.points,[[162,641],[163,641]]);assert.equal(n.mode,'return');
 for(const [x,y] of [['floaroma-town','floaroma-meadow'],['floaroma-meadow','floaroma-town']]){const source=require('../routes/sinnoh-'+x+'.json'),dest=require('../routes/sinnoh-'+y+'.json'),k=JSON.stringify([source.id,'exits','handoff:'+dest.id]);assert.equal(C.guideMapStepKey(source,{handoff:dest,advisoryHandoff:x==='floaroma-town'}),k);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},source,dest,k,1)?.navigationOnly,true);}
 d.sections['256'].markers.find(m=>m.key==='w4').arrival=[162,641];assert.equal(await plan({goal:entry}),null);
});
test('Windworks observed door step retains interior entry and Mars victory retains original building exit',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Valley Windworks','Sinnoh'),key=(k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),door=key('exits','sinnoh-windworks-door'),grunt=key('trainers','npc:sinnoh:valley-windworks:grunt-2'),mars=key('trainers','npc:sinnoh:valley-windworks:commander-mars'),exit=key('exits','handoff:sinnoh:route-205'),plan=targets=>V.planSinnohWindworksStory({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:grunt,prior:door,hasPrior:true});assert.deepEqual(a.arrival,[12,16]);assert.equal(a.walk,null);assert.equal(await plan({goal:grunt}),null);
 const b=await plan({goal:exit,prior:mars,hasPrior:true});assert.deepEqual(b.rooms.map(r=>r.section),['201','200']);assert.deepEqual(b.sinnohBoundaryDeparture.arrival,[243,654]);assert.equal(b.sinnohBoundaryDeparture.exit,null);assert.equal(b.sinnohBoundaryDeparture.walk,null);
 assert.equal(await plan({goal:exit,prior:grunt,hasPrior:true}),null);
 d.sections['201'].markers.find(m=>m.key==='w0').arrival=[244,654];assert.equal(await plan({goal:grunt,prior:door,hasPrior:true}),null);
});
test('Eterna Forest original paired south and northeast portal candidates preserve the escort handoff',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const road=R.read('Route 205','Sinnoh'),forest=R.read('Eterna Forest','Sinnoh'),key=(r,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits',id])),entry=key(road,'handoff:sinnoh:eterna-forest'),cross=key(forest,'sinnoh-forest-cross'),exit=key(forest,'handoff:sinnoh:route-205'),north=key(road,'handoff:sinnoh:eterna-city'),plan=targets=>V.planSinnohForestGate({...options,targets,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:entry});assert.deepEqual(a.points,[[206,581],[207,581]]);assert.equal(a.walk,null);
 const b=await plan({goal:cross,navigationArrival:'Route 205'});assert.deepEqual(b.points,[[28,86],[29,86]]);assert.deepEqual(b.exitPoints,[[86,36],[86,37]]);assert.deepEqual(b.cheryl,[28,83]);assert.equal(b.walk,null);
 assert.equal(await plan({goal:exit}),null);const c=await plan({goal:exit,prior:cross,hasPrior:true});assert.deepEqual(c.points,[[86,36],[86,37]]);assert.equal(c.mode,'leave');
 const n=await plan({goal:north,navigationArrival:'Eterna Forest'});assert.deepEqual(n.points,[[259,524],[259,525]]);assert.equal(n.section,'349');
 for(const [x,y] of [['route-205','eterna-forest'],['eterna-forest','route-205']]){const source=require('../routes/sinnoh-'+x+'.json'),dest=require('../routes/sinnoh-'+y+'.json'),k=JSON.stringify([source.id,'exits','handoff:'+dest.id]);assert.equal(C.guideMapStepKey(source,{handoff:dest,advisoryHandoff:true}),k);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},source,dest,k,1)?.navigationOnly,true);}
 d.sections['349'].markers.find(m=>m.key==='w0').arrival=[86,36];assert.equal(await plan({goal:entry}),null);
});
