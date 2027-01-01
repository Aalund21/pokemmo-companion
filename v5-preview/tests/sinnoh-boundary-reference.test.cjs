'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),D=require('../v5-map-crossing-reference-data.js'),C=require('../v5-challenge.js'),R=require('./regional-room-appearance-fixtures.cjs');
const release='d'.repeat(64);
test('exact early Sinnoh catalog handoffs preserve the logical destination and selected map hint, not a completed move',()=>{
 const refs=D.sinnohBoundaryRefs;assert.equal(Object.keys(refs).length,44);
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
test('Eterna Jupiter entrance follows the Gardenia exit and Bicycle follows original Galactic doorway without guessed upper floors',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Eterna City','Sinnoh'),alias=R.read('T.G. Eterna Building','Sinnoh'),key=(ref,k,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify([r.routeId,k,id])),gardenia=key(r,'trainers','npc:sinnoh:eterna-city:gym-leader-gardenia'),jupiter=key(alias,'trainers','npc:sinnoh:eterna-city:commander-jupiter'),bike=key(r,'items','bike'),plan=targets=>V.planSinnohEternaGalactic({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch});
 const a=await plan({goal:jupiter,prior:gardenia,hasPrior:true,originArea:'Eterna City',originCanonicalArea:'Eterna City'});assert.deepEqual(a.rooms.map(r=>r.section),['67','65','72']);assert.equal(a.rooms[2].openingUnavailable,true);assert.equal(a.rooms[1].walkSupported,false);
 const b=await plan({goal:bike,prior:jupiter,hasPrior:true,originArea:'T.G. Eterna Building',originCanonicalArea:'Eterna City'});assert.deepEqual(b.rooms.map(r=>r.section),['72','65','71']);assert.equal(b.rooms[1].walkSupported,false);assert.equal(b.rooms[2].destinationUnverified,true);
 assert.equal(await plan({goal:bike,prior:jupiter,hasPrior:true,originArea:'Unrelated',originCanonicalArea:'Eterna City'}),null);
 d.sections['72'].markers.find(m=>m.key==='w0').arrival=[306,519];assert.equal(await plan({goal:jupiter,prior:gardenia,hasPrior:true,originArea:'Eterna City',originCanonicalArea:'Eterna City'}),null);
});
test('Cycling Road begins after the actual Bicycle gift and distinguishes both south-gate road visits',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Eterna City','Sinnoh'),road=R.read('Route 206','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),bike=key(city,'items','bike'),entry=key(city,'exits','handoff:sinnoh:route-206'),exit=key(road,'exits','handoff:sinnoh:route-207'),plan=targets=>V.planSinnohCyclingRoad({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:entry,prior:bike,hasPrior:true});assert.deepEqual(a.rooms.map(r=>r.section),['71','65']);assert.deepEqual(a.sinnohCyclingCue.points,[[304,569],[305,569]]);assert.deepEqual(a.sinnohCyclingCue.arrival,[310,539]);assert.equal(await plan({goal:entry}),null);
 const b=await plan({goal:exit,navigationArrival:'Eterna City'});assert.deepEqual(b.rooms.map(r=>r.section),['80','350','351','350']);assert.equal(b.rooms[1].exit.key,'w2');assert.equal(b.rooms[3].entry.key,'w0');assert.deepEqual(b.sinnohInteriorArrival.arrival,[7,2]);assert.deepEqual(b.sinnohBoundaryDeparture.arrival,[302,688]);assert.equal(b.sinnohBoundaryDeparture.walk,null);assert.equal(b.sinnohBoundaryDeparture.exit,null);
 d.sections['80'].markers.find(m=>m.key==='w1').arrival=[305,576];assert.equal(await plan({goal:exit,navigationArrival:'Eterna City'}),null);
});
test('South Coronet and Hearthome gate use exact original approaches, not the distinct upper-floor entrance',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const west=R.read('Route 207','Sinnoh'),cave=R.read('Mt. Coronet','Sinnoh'),east=R.read('Route 208','Sinnoh'),key=(r,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits','handoff:sinnoh:'+id])),go=targets=>V.planSinnohCoronetSouth({...options,targets,warpMatcher:Q.guideWarpMarker});
 const a=key(west,'mt-coronet');assert.equal(a.section,'353');assert.equal(a.target,'207');assert.equal(a.goal.key,'w0');
 const b=await go({goal:key(cave,'route-208'),navigationArrival:'Route 207'});assert.deepEqual(b.arrival,[4,8]);assert.equal(b.walk,null);
 const c=await go({goal:key(east,'hearthome-city'),navigationArrival:'Mt. Coronet'});assert.deepEqual(c.rooms.map(r=>r.section),['354','109','86']);assert.equal(c.rooms[1].walkSupported,true);assert.deepEqual(c.sinnohInteriorArrival.arrival,[392,724]);assert.deepEqual(c.sinnohHearthomeArrival.arrival,[454,726]);
 d.sections['109'].markers.find(m=>m.key==='w1').arrival=[447,727];assert.equal(await go({goal:key(east,'hearthome-city'),navigationArrival:'Mt. Coronet'}),null);
});
test('Hearthome west landing precedes Contest Hall dialogue; observed Fantina victory retains original east gate chain',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Hearthome City','Sinnoh'),hall=R.read('Contest Hall','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([city.routeId,k,id])),contest=key(hall,'npcs','interaction:sinnoh:hearthome-city:fantina-contest'),fantina=key(city,'trainers','npc:sinnoh:hearthome-city:gym-leader-fantina'),exit=key(city,'exits','handoff:sinnoh:route-209'),plan=targets=>V.planSinnohHearthomeStory({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:contest,navigationArrival:'Route 208'});assert.deepEqual(a.rooms.map(r=>r.section),['86','117']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[454,726]);assert.equal(a.rooms[1].destinationUnverified,true);
 const b=await plan({goal:exit,prior:fantina,hasPrior:true});assert.deepEqual(b.rooms.map(r=>r.section),['91','88','86','110']);assert.deepEqual(b.sinnohInteriorArrival.arrival,[1,7]);assert.equal(await plan({goal:exit}),null);
 const rivalRef=R.read('Route 209','Sinnoh'),rival=Q.guideObjectiveDescriptor(rivalRef,JSON.stringify([rivalRef.routeId,'trainers','npc:sinnoh:route-209:rival-barry']));
 const arrival=await plan({goal:rival,navigationArrival:'Hearthome City'});assert.equal(arrival.section,'110');assert.deepEqual(arrival.arrival,[1,7]);assert.equal(arrival.walk,null);
 assert.equal(await plan({goal:rival,navigationArrival:'Solaceon Town'}),null);
 const north=Q.guideObjectiveDescriptor(rivalRef,JSON.stringify([rivalRef.routeId,'exits','handoff:sinnoh:solaceon-town'])),northJourney=await plan({goal:north,prior:rival,hasPrior:true});
 assert.deepEqual(northJourney.rooms.map(r=>r.section),['110','356']);assert.deepEqual(northJourney.sinnohBoundaryDeparture.exit,[560,672]);assert.deepEqual(northJourney.sinnohBoundaryDeparture.arrival,[512,726]);assert.equal(northJourney.sinnohBoundaryDeparture.walk,null);assert.equal(await plan({goal:north}),null);

 d.sections['91'].markers.find(m=>m.key==='w4').arrival=[12,3];assert.equal(await plan({goal:exit,prior:fantina,hasPrior:true}),null);
});

test('Solaceon main entrance and exact Defog reverse stairs preserve the original town landing',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const town=R.read('Solaceon Town','Sinnoh'),ruins=R.read('Solaceon Ruins','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),enter=key(town,'exits','handoff:sinnoh:solaceon-ruins'),leave=key(ruins,'exits','handoff:sinnoh:solaceon-town'),defog=key(ruins,'items','hm-defog'),north=key(town,'exits','handoff:sinnoh:route-210'),plan=targets=>V.planSinnohSolaceonStory({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:enter,navigationArrival:'Route 209'});assert.deepEqual(a.rooms.map(r=>r.section),['433','226']);assert.equal(a.rooms[0].exit.key,'w8');assert.ok(a.sinnohInteriorArrival.arrival[0]>=557&&a.sinnohInteriorArrival.arrival[0]<=563);console.log('Solaceon original town approach',a.sinnohInteriorArrival.walk?.length||0);
 const b=await plan({goal:leave,prior:defog,hasPrior:true});assert.deepEqual(b.rooms.map(r=>r.section),['240','238','239','237','231','229','226','433']);assert.ok(b.rooms[0].walkSupported);assert.deepEqual(b.sinnohInteriorArrival.arrival,[595,655]);console.log('Solaceon reverse original walks',b.rooms.map(r=>r.walkSupported));
 const c=await plan({goal:north,navigationArrival:'Solaceon Ruins'});assert.deepEqual(c.boundary.arrival,[595,655]);assert.equal(c.boundary.exit,null);assert.equal(c.boundary.walk,null);
 assert.equal(await plan({goal:leave}),null);assert.equal(await plan({goal:enter,navigationArrival:'Route 210'}),null);
 const src=require('../routes/sinnoh-solaceon-town.json'),dst=require('../routes/sinnoh-solaceon-ruins.json');
 for(const [x,y] of [[src,dst],[dst,src]])assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},x,y,JSON.stringify([x.id,'exits','handoff:'+y.id]),1)?.navigationOnly,true);
 d.sections['239'].markers.find(m=>m.key==='w1').arrival=[4,4];assert.equal(await plan({goal:leave,prior:defog,hasPrior:true}),null);
});

test('Route 215 west gate handoff preserves actual Veilstone arrival and Gym entrance',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const road=R.read('Route 215','Sinnoh'),city=R.read('Veilstone City','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),enter=key(road,'exits','handoff:sinnoh:veilstone-city'),gym=key(city,'trainers','npc:sinnoh:veilstone-city:gym-leader-maylene'),plan=targets=>V.planSinnohVeilstoneArrival({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:enter,navigationArrival:'Route 210'});assert.deepEqual(a.rooms.map(r=>r.section),['382','149','132']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[678,598]);console.log('Veilstone original gate local walk',a.rooms[1].walkSupported);
 const b=await plan({goal:gym,navigationArrival:'Route 215'});assert.deepEqual(b.rooms.map(r=>r.section),['132','133']);assert.equal(b.rooms[0].exit.key,'w13');assert.equal(b.rooms[1].destinationUnverified,true);console.log('Veilstone original city approach',b.sinnohInteriorArrival.walk?.length||0);
 assert.equal(await plan({goal:gym,navigationArrival:'Route 214'}),null);
 const src=require('../routes/sinnoh-route-215.json'),dst=require('../routes/sinnoh-veilstone-city.json'),handoff=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),handoff);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,handoff,1)?.navigationOnly,true);
 d.sections['132'].markers.find(m=>m.key==='w1').arrival=[10,6];assert.equal(await plan({goal:enter,navigationArrival:'Route 210'}),null);
});

test('After the observed Maylene victory, preserve the original Gym departure before the two warehouse grunts',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Veilstone City','Sinnoh'),key=(k,id)=>Q.guideObjectiveDescriptor(city,JSON.stringify([city.routeId,k,id])),goal=key('rooms','veilstone-dex-grunts-scene'),prior=key('trainers','npc:sinnoh:veilstone-city:gym-leader-maylene'),plan=targets=>V.planSinnohVeilstoneRescue({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance,alternate:Q.guideRoomAlternateAppearance});
 const a=await plan({goal,prior,hasPrior:true});assert.deepEqual(a.rooms.map(r=>r.section),['133','132']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[684,611]);assert.equal(a.rooms[0].walkSupported,false);assert.equal(await plan({goal,prior,hasPrior:false}),null);
 d.sections['132'].markers.find(m=>m.key==='o20').x++;assert.equal(await plan({goal,prior,hasPrior:true}),null);
});

test('Veilstone rescue to the accessible Fly pickup, then exact warehouse and south gate departure',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Veilstone City','Sinnoh'),warehouse=R.read('Galactic Warehouse','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=key(warehouse,'items','hm-fly'),prior=key(city,'rooms','veilstone-dex-grunts-scene'),exit=key(city,'exits','handoff:sinnoh:route-214'),plan=targets=>V.planSinnohWarehouseFly({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance,alternate:Q.guideRoomAlternateAppearance});
 const a=await plan({goal,prior,hasPrior:true,originArea:'Veilstone City',originCanonicalArea:'Veilstone City'});assert.deepEqual(a.rooms.map(r=>r.section),['132','143']);assert.equal(a.sinnohInteriorArrival.walk.length,7);assert.deepEqual(a.sinnohInteriorArrival.arrival,[8,11]);
 const b=await plan({goal:exit,prior:goal,hasPrior:true,originArea:'Galactic Warehouse',originCanonicalArea:'Galactic Warehouse'});assert.deepEqual(b.rooms.map(r=>r.section),['143','132','381','380']);assert.equal(b.rooms[0].walkSupported,true);assert.deepEqual(b.sinnohInteriorArrival.arrival,[718,645]);
 assert.equal(await plan({goal:exit,prior:goal,hasPrior:true,originArea:'Galactic Warehouse',originCanonicalArea:'Veilstone City'}),null);
 const src=require('../routes/sinnoh-veilstone-city.json'),dst=require('../routes/sinnoh-route-214.json'),handoff=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),handoff);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,handoff,1)?.navigationOnly,true);
 d.sections['143'].markers.find(m=>m.key==='o1').x++;assert.equal(await plan({goal:exit,prior:goal,hasPrior:true,originArea:'Galactic Warehouse',originCanonicalArea:'Galactic Warehouse'}),null);
});

test('Original Route 214 landing and Pastoria west gate preserve the selected route and rival approach',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r214=R.read('Route 214','Sinnoh'),r213=R.read('Route 213','Sinnoh'),city=R.read('Pastoria City','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),south=key(r214,'exits','handoff:sinnoh:valor-lakefront'),gate=key(r213,'exits','handoff:sinnoh:pastoria-city'),rival=key(city,'trainers','npc:sinnoh:pastoria-city:rival-barry'),plan=targets=>V.planSinnohPastoriaArrival({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:south,navigationArrival:'Veilstone City'});assert.deepEqual(a.arrival,[718,645]);assert.equal(a.exit,null);assert.equal(a.walk,null);
 const b=await plan({goal:gate,navigationArrival:'Valor Lakefront'});assert.deepEqual(b.rooms.map(r=>r.section),['373','374','120']);assert.deepEqual(b.sinnohInteriorArrival.arrival,[639,812]);console.log('Pastoria original gate local walk',b.rooms[1].walkSupported);
 const c=await plan({goal:rival,navigationArrival:'Route 213'});assert.deepEqual(c.arrival,[639,812]);assert.equal(c.walk,null);
 assert.equal(await plan({goal:rival,navigationArrival:'Route 212'}),null);
 d.sections['374'].markers.find(m=>m.key==='w0').arrival=[646,813];assert.equal(await plan({goal:gate,navigationArrival:'Valor Lakefront'}),null);
});

test('Pastoria rival, Wake and Great Marsh incident preserve the original Gym and eastward chase doorway',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Pastoria City','Sinnoh'),road=R.read('Route 213','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),barry=key(city,'trainers','npc:sinnoh:pastoria-city:rival-barry'),wake=key(city,'trainers','npc:sinnoh:pastoria-city:gym-leader-crasher-wake'),grunt=key(city,'npcs','interaction:sinnoh:pastoria-city:marsh-incident-grunt'),depart=key(city,'exits','handoff:sinnoh:route-213'),chase=key(road,'npcs','interaction:sinnoh:route-213:fleeing-grunt'),plan=targets=>V.planSinnohPastoriaStory({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:wake,prior:barry,hasPrior:true});assert.deepEqual(a.rooms.map(r=>r.section),['120','122']);assert.equal(a.rooms[1].destinationUnverified,true);
 const b=await plan({goal:grunt,prior:wake,hasPrior:true});assert.deepEqual(b.rooms.map(r=>r.section),['122','120']);assert.deepEqual(b.sinnohInteriorArrival.arrival,[589,827]);assert.equal(b.rooms[1].storyDestinationMarker.mapOnly,true);
 const c=await plan({goal:depart,prior:grunt,hasPrior:true});assert.deepEqual(c.rooms.map(r=>r.section),['120','374','373']);assert.deepEqual(c.sinnohInteriorArrival.arrival,[646,812]);
 const e=await plan({goal:chase,navigationArrival:'Pastoria City'});assert.deepEqual(e.arrival,[646,812]);assert.equal(e.walk,null);assert.equal(await plan({goal:chase,navigationArrival:'Valor Lakefront'}),null);
 d.sections['120'].markers.find(m=>m.key==='o21').x++;assert.equal(await plan({goal:depart,prior:grunt,hasPrior:true}),null);
});

test('Route 210 after Old Charm preserves the southern and northern original road sections without drawing through an unverified seam',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const road=R.read('Route 210','Sinnoh'),city=R.read('Celestic Town','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=key(road,'exits','handoff:sinnoh:celestic-town'),charm=key(road,'items','charm'),grunt=key(city,'trainers','npc:sinnoh:celestic-town:galactic-grunt'),plan=targets=>V.planSinnohRoute210North({...options,targets,matcher:Q.guideObjectiveMarker});
 const a=await plan({goal,prior:charm,hasPrior:true});assert.deepEqual([a.south,a.north,a.exit,a.sourceActor],['362','363',[480,530],[561,580]]);assert.equal(a.walk,null);
 const b=await plan({goal:grunt,navigationArrival:'Route 210'});assert.deepEqual(b.arrival,[479,530]);assert.equal(b.walk,null);
 const src=require('../routes/sinnoh-route-210.json'),dst=require('../routes/sinnoh-celestic-town.json'),handoff=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),handoff);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,handoff,1)?.navigationOnly,true);
 assert.equal(await plan({goal}),null);assert.equal(await plan({goal:grunt,navigationArrival:'Route 211'}),null);
 d.sections['362'].markers.find(m=>m.key==='o20').x++;assert.equal(await plan({goal,prior:charm,hasPrior:true}),null);
});

test('Celestic Grunt to original ruin doorway, then actual Surf gift to outdoor Fly reference',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Celestic Town','Sinnoh'),key=(k,id)=>Q.guideObjectiveDescriptor(city,JSON.stringify([city.routeId,k,id])),grunt=key('trainers','npc:sinnoh:celestic-town:galactic-grunt'),cyrus=key('trainers','npc:sinnoh:celestic-town:galactic-boss-cyrus'),surf=key('items','hm-surf'),flight=key('exits','handoff:sinnoh:jubilife-city'),plan=targets=>V.planSinnohCelesticRuin({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:cyrus,prior:grunt,hasPrior:true});assert.deepEqual(a.rooms.map(r=>r.section),['442','449']);assert.equal(a.rooms[0].exit.key,'w4');assert.equal(a.rooms[1].destinationUnverified,true);
 const b=await plan({goal:flight,prior:surf,hasPrior:true});assert.deepEqual(b.rooms.map(r=>r.section),['449','442']);assert.deepEqual(b.sinnohInteriorArrival.arrival,[463,521]);assert.equal(await plan({goal:flight,prior:cyrus,hasPrior:true}),null);
 const src=require('../routes/sinnoh-celestic-town.json'),dst=require('../routes/sinnoh-jubilife-city.json'),handoff=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,travelHandoff:true}),handoff);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,handoff,1),null);
 d.sections['449'].markers.find(m=>m.key==='w0').arrival=[463,522];assert.equal(await plan({goal:cyrus,prior:grunt,hasPrior:true}),null);
});

test('Jubilife west gate and the two Route 218 gateways retain Canalave bridge scene without inferring Surf travel',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Jubilife City','Sinnoh'),road=R.read('Route 218','Sinnoh'),dest=R.read('Canalave City','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),go=key(city,'exits','handoff:sinnoh:route-218'),cross=key(road,'exits','handoff:sinnoh:canalave-city'),barry=key(dest,'npcs','interaction:sinnoh:canalave-city:barry-bridge'),plan=targets=>V.planSinnohCanalaveArrival({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:go,hasPrior:true});assert.deepEqual(a.rooms.map(r=>r.section),['3','389','388']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[121,758]);
 const b=await plan({goal:cross,navigationArrival:'Jubilife City'});assert.deepEqual(b.rooms.map(r=>r.section),['388','390','33']);assert.equal(b.rooms[0].walkSupported,false);assert.deepEqual(b.sinnohCanalaveEastArrival.arrival,[121,758]);assert.deepEqual(b.sinnohInteriorArrival.arrival,[63,754]);
 const c=await plan({goal:barry,navigationArrival:'Route 218'});assert.deepEqual(c.arrival,[63,754]);assert.equal(c.walk,null);
 const r1=require('../routes/sinnoh-jubilife-city.json'),r2=require('../routes/sinnoh-route-218.json'),r3=require('../routes/sinnoh-canalave-city.json');for(const [x,y] of [[r1,r2],[r2,r3]])assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},x,y,JSON.stringify([x.id,'exits','handoff:'+y.id]),1)?.navigationOnly,true);
 assert.equal(await plan({goal:cross}),null);d.sections['388'].markers.find(m=>m.key==='w3').arrival=[1,8];assert.equal(await plan({goal:cross,navigationArrival:'Jubilife City'}),null);
});

test('Iron Island travel uses the original Canalave sailor and dock-side return references without inferring a ship crossing',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Canalave City','Sinnoh'),island=R.read('Iron Island','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),barry=key(city,'npcs','interaction:sinnoh:canalave-city:barry-bridge'),sailor=key(city,'npcs','interaction:sinnoh:canalave-city:eldritch'),strength=key(island,'items','riley-hm-strength'),back=key(island,'exits','handoff:sinnoh:canalave-city'),plan=targets=>V.planSinnohIronBoat({...options,targets,matcher:Q.guideObjectiveMarker});
 const a=await plan({goal:sailor,prior:barry,hasPrior:true});assert.deepEqual(a.point,[45,750]);assert.equal(a.walk,null);
 const b=await plan({goal:back,prior:strength,hasPrior:true});assert.deepEqual(b.point,[99,502]);assert.equal(b.walk,null);assert.equal(await plan({goal:back}),null);
 const src=require('../routes/sinnoh-canalave-city.json'),dst=require('../routes/sinnoh-iron-island.json');
 assert.equal(C.guideMapStepKey(src,{handoff:dst,travelHandoff:true}),JSON.stringify([src.id,'npcs','interaction:sinnoh:canalave-city:eldritch']));assert.equal(C.guideMapStepKey(dst,{handoff:src,travelHandoff:true}),JSON.stringify([dst.id,'exits','handoff:'+src.id]));
 d.sections['288'].markers.find(m=>m.key==='o0').x++;assert.equal(await plan({goal:back,prior:strength,hasPrior:true}),null);
});

test('Canalave gym reference after a Strength receipt preserves the original dock landmark without inferring the boat landing',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Canalave City','Sinnoh'),key=JSON.stringify([city.routeId,'trainers','npc:sinnoh:canalave-city:gym-leader-byron']),goal=Q.guideObjectiveDescriptor(city,key),plan=targets=>V.planSinnohIronReturnGym({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,ironReturnReference:true});assert.deepEqual(a.rooms.map(r=>r.section),['33','35']);assert.deepEqual(a.sinnohIronReturnDock.point,[45,750]);assert.equal(a.rooms[0].walkSupported,false);assert.equal(a.rooms[1].destinationUnverified,true);
 assert.equal(await plan({goal}),null);assert.equal(await plan({goal,ironReturnReference:true,hasPrior:true}),null);
 d.sections['33'].markers.find(m=>m.key==='o16').x++;assert.equal(await plan({goal,ironReturnReference:true}),null);
});

test('Canalave Library meeting retains the reverse original staircase itinerary before optional Fly',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Canalave City','Sinnoh'),key=(k,id)=>Q.guideObjectiveDescriptor(city,JSON.stringify([city.routeId,k,id])),prior=key('npcs','interaction:sinnoh:canalave-city:rowan'),goal=key('exits','handoff:sinnoh:pastoria-city'),plan=targets=>V.planSinnohLibraryDeparture({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,prior,hasPrior:true});assert.deepEqual(a.rooms.map(r=>r.section),['40','39','38','33']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[37,718]);assert.equal(await plan({goal}),null);
 const src=require('../routes/sinnoh-canalave-city.json'),dst=require('../routes/sinnoh-pastoria-city.json'),handoff=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,travelHandoff:true}),handoff);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,handoff,1),null);
 d.sections['39'].markers.find(m=>m.key==='w0').arrival=[11,5];assert.equal(await plan({goal,prior,hasPrior:true}),null);
});

test('Lake Valor story references validate shared source phase entrances and cavern without selecting a current phase',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const front=R.read('Valor Lakefront','Sinnoh'),lake=R.read('Lake Valor','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),entry=key(front,'exits','handoff:sinnoh:lake-valor'),saturn=key(lake,'trainers','npc:sinnoh:lake-valor:commander-saturn'),exit=key(lake,'exits','handoff:sinnoh:twinleaf-town'),plan=targets=>V.planSinnohValorCrisis({...options,targets,matcher:Q.guideObjectiveMarker});
 const a=await plan({goal:entry});assert.deepEqual(a.frontPoints,[[717,760],[717,761]]);
 const b=await plan({goal:saturn,navigationArrival:'Valor Lakefront'});assert.equal(b.first,'314');assert.equal(b.regular,'315');assert.deepEqual(b.caveDoor,[32,32]);assert.equal(b.walk,null);
 const c=await plan({goal:exit,prior:saturn,hasPrior:true});assert.equal(c.first,'316');assert.deepEqual(c.caveLanding,[14,29]);assert.equal(await plan({goal:exit}),null);
 const src=require('../routes/sinnoh-valor-lakefront.json'),dst=require('../routes/sinnoh-lake-valor.json'),twin=require('../routes/sinnoh-twinleaf-town.json');const g=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),g);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,g,1)?.navigationOnly,true);assert.equal(C.guideMapStepKey(dst,{handoff:twin,travelHandoff:true}),JSON.stringify([dst.id,'exits','handoff:'+twin.id]));
 d.sections['316'].markers.find(m=>m.key==='w1').arrival=[32,33];assert.equal(await plan({goal:saturn,navigationArrival:'Valor Lakefront'}),null);
});

test('Later Lake Verity rescue selects the original later phase reference and actual Mars return before Fly',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const lake=R.read('Lake Verity','Sinnoh'),key=(k,id)=>Q.guideObjectiveDescriptor(lake,JSON.stringify([lake.routeId,k,id])),mars=key('trainers','npc:sinnoh:lake-verity:commander-mars-area'),exit=key('exits','handoff:sinnoh:celestic-town'),plan=targets=>V.planSinnohLakeGate({...options,targets,matcher:Q.guideObjectiveMarker,appearance:Q.guideRoomAppearance,roomMatcher:Q.guideRoomMatch});
 const a=await plan({goal:mars,navigationArrival:'Verity Lakefront'});assert.equal(a.section,'312');assert.equal(a.mode,'laterArrival');assert.deepEqual(a.points,[[46,54],[47,54]]);assert.equal(a.walk,null);
 const b=await plan({goal:exit,prior:mars,hasPrior:true});assert.equal(b.section,'312');assert.equal(b.mode,'laterLeave');assert.deepEqual(b.frontPoints,[[80,843],[81,843]]);assert.equal(await plan({goal:exit}),null);
 const src=require('../routes/sinnoh-lake-verity.json'),dst=require('../routes/sinnoh-celestic-town.json');assert.equal(C.guideMapStepKey(src,{handoff:dst,travelHandoff:true}),JSON.stringify([src.id,'exits','handoff:'+dst.id]));
 d.sections['312'].markers.find(m=>m.key==='o7').x++;assert.equal(await plan({goal:exit,prior:mars,hasPrior:true}),null);
});

test('Northern Coronet starts at eastern Route 211, retains basement floors and requires actual north exit observation',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const road=R.read('Route 211','Sinnoh'),cave=R.read('Mt. Coronet','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),enter=key(road,'exits','handoff:sinnoh:mt-coronet'),cross=key(cave,'exits','sinnoh-north-coronet-cross'),leave=key(cave,'exits','handoff:sinnoh:route-216'),plan=targets=>V.planSinnohCoronetNorth({...options,targets,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:enter,navigationArrival:'Celestic Town'});assert.deepEqual(a.rooms.map(r=>r.section),['366','218']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[29,35]);
 const b=await plan({goal:cross,navigationArrival:'Route 211'});assert.deepEqual(b.rooms.map(r=>r.section),['218','219','217']);assert.deepEqual(b.sinnohInteriorArrival.arrival,[29,35]);console.log('Northern Coronet original local segments',b.sinnohInteriorArrival.walk?.length||0,b.rooms.map(r=>r.walkSupported));
 const c=await plan({goal:leave,prior:cross,hasPrior:true});assert.deepEqual(c.rooms.map(r=>r.section),['217','383']);assert.deepEqual(c.sinnohInteriorArrival.arrival,[375,403]);assert.equal(await plan({goal:leave}),null);
 const src=require('../routes/sinnoh-route-211.json'),dst=require('../routes/sinnoh-mt-coronet.json'),out=require('../routes/sinnoh-route-216.json');for(const [x,y] of [[src,dst],[dst,out]])assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},x,y,JSON.stringify([x.id,'exits','handoff:'+y.id]),1)?.navigationOnly,true);
 d.sections['218'].markers.find(m=>m.key==='w3').arrival=[420,527];assert.equal(await plan({goal:cross,navigationArrival:'Route 211'}),null);
});

test('Northern snow roads preserve Coronet landing, Rock Climb pickup and Snowpoint Gym exit without unsupported seam paths',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r216=R.read('Route 216','Sinnoh'),r217=R.read('Route 217','Sinnoh'),city=R.read('Snowpoint City','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),road=key(r216,'exits','handoff:sinnoh:route-217'),item=key(r217,'items','rock-climb'),north=key(r217,'exits','handoff:sinnoh:acuity-lakefront'),gym=key(city,'trainers','npc:sinnoh:snowpoint-city:gym-leader-candice'),leave=key(city,'exits','handoff:sinnoh:acuity-lakefront'),plan=targets=>V.planSinnohSnowRoad({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:road,navigationArrival:'Mt. Coronet'});assert.deepEqual(a.arrival,[375,403]);assert.equal(a.walk,null);
 const b=await plan({goal:north,prior:item,hasPrior:true});assert.deepEqual(b.arrival,[296,305]);assert.equal(b.exit,null);
 const c=await plan({goal:gym,navigationArrival:'Acuity Lakefront'});assert.deepEqual(c.rooms.map(r=>r.section),['165','167']);assert.equal(c.rooms[1].destinationUnverified,true);
 const e=await plan({goal:leave,prior:gym,hasPrior:true});assert.deepEqual(e.rooms.map(r=>r.section),['167','165']);assert.deepEqual(e.sinnohBoundaryDeparture.arrival,[367,222]);assert.equal(e.sinnohBoundaryDeparture.walk,null);
 d.sections['385'].markers.find(m=>m.key==='o10').x++;assert.equal(await plan({goal:north,prior:item,hasPrior:true}),null);
});

test('Lake Acuity source phases share elevated lake entrance, selected Barry scene and return before Fly',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const front=R.read('Acuity Lakefront','Sinnoh'),lake=R.read('Lake Acuity','Sinnoh'),key=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),enter=key(front,'exits','handoff:sinnoh:lake-acuity'),barry=key(lake,'npcs','interaction:sinnoh:lake-acuity:barry-lake-scene'),leave=key(lake,'exits','handoff:sinnoh:veilstone-city'),plan=targets=>V.planSinnohAcuityGate({...options,targets,matcher:Q.guideObjectiveMarker});
 const a=await plan({goal:enter});assert.deepEqual(a.points,[[308,229],[309,229]]);assert.equal(a.walk,null);
 const b=await plan({goal:barry,navigationArrival:'Acuity Lakefront'});assert.deepEqual(b.points,[[14,50],[15,50]]);assert.equal(b.section,'317');
 const c=await plan({goal:leave,prior:barry,hasPrior:true});assert.equal(c.mode,'acuityLeave');assert.deepEqual(c.frontPoints,[[308,229],[309,229]]);assert.equal(await plan({goal:leave}),null);
 const src=require('../routes/sinnoh-acuity-lakefront.json'),dst=require('../routes/sinnoh-lake-acuity.json'),veil=require('../routes/sinnoh-veilstone-city.json'),handoff=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst}),handoff);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,handoff,1)?.navigationOnly,true);assert.equal(C.guideMapStepKey(dst,{handoff:veil,travelHandoff:true}),JSON.stringify([dst.id,'exits','handoff:'+veil.id]));
 d.sections['317'].markers.find(m=>m.key==='o0').x++;assert.equal(await plan({goal:leave,prior:barry,hasPrior:true}),null);
});

test('Storage Key entry retains the original warehouse doorway and first eastern stair, never implies unlocking',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Veilstone City','Sinnoh'),warehouse=R.read('Galactic Warehouse','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(city,'exits','handoff:sinnoh:galactic-warehouse'),prior=desc(city,'npcs','interaction:sinnoh:veilstone-city:storage-key-grunt'),stairs=desc(warehouse,'exits','warehouse-east-stairs'),plan=targets=>V.planSinnohWarehouseEntry({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,prior,hasPrior:true});assert.deepEqual(a?.rooms.map(r=>r.section),['132','143']);assert.equal(a.sourceLeg,false);assert.deepEqual(a.sinnohInteriorArrival.arrival,[8,11]);assert.equal(await plan({goal}),null);
 const b=await plan({goal:stairs,navigationArrival:'Veilstone City'});assert.deepEqual(b?.rooms.map(r=>r.section),['143','310']);assert.equal(b.rooms[0].exit.key,'w1');assert.equal(await plan({goal:stairs}),null);
 const src=require('../routes/sinnoh-veilstone-city.json'),dst=require('../routes/sinnoh-galactic-warehouse.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,key,1)?.navigationOnly,true);
 d.sections['143'].markers.find(m=>m.key==='w1').arrival=[4,16];assert.equal(await plan({goal,prior,hasPrior:true}),null);
});

test('Galactic Key return preserves original warehouse stairs and exterior landing',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Galactic Warehouse','Sinnoh'),desc=(k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc('exits','handoff:sinnoh:veilstone-city'),prior=desc('items','galactic-key'),plan=targets=>V.planSinnohWarehouseReturn({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,prior,hasPrior:true});assert.deepEqual(a?.rooms.map(r=>r.section),['310','143','132']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[701,591]);assert.equal(a.sourceLeg,false);assert.equal(await plan({goal}),null);
 const src=require('../routes/sinnoh-galactic-warehouse.json'),dst=require('../routes/sinnoh-veilstone-city.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,key,1)?.navigationOnly,true);
 d.sections['310'].markers.find(m=>m.key==='o5').x++;assert.equal(await plan({goal,prior,hasPrior:true}),null);
});

test('Main Galactic HQ displays all three original candidate doors without inferring a route',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const city=R.read('Veilstone City','Sinnoh'),hq=R.read('Team Galactic HQ','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(city,'exits','handoff:sinnoh:team-galactic-hq'),stairs=desc(hq,'exits','hq-enter-2f'),plan=targets=>V.planSinnohHqGate({...options,targets,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,navigationArrival:'Galactic Warehouse'});assert.deepEqual(a?.points,[[714,589],[717,589],[720,589]]);assert.deepEqual(a.arrival,[701,591]);assert.equal(a.walk,null);assert.equal(await plan({goal}),null);
 const b=await plan({goal:stairs,navigationArrival:'Veilstone City'});assert.deepEqual(b?.points,[[8,22],[29,22],[42,22]]);assert.deepEqual(b.stair,[19,14]);assert.equal(b.walk,null);assert.equal(await plan({goal:stairs}),null);
 const src=require('../routes/sinnoh-veilstone-city.json'),dst=require('../routes/sinnoh-team-galactic-hq.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,key,1)?.navigationOnly,true);
 d.sections['305'].markers.find(m=>m.key==='w1').arrival=[718,589];assert.equal(await plan({goal,navigationArrival:'Galactic Warehouse'}),null);
});

test('Lake Pokémon release retains original control-room reverse exit and 4F return portal',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Team Galactic HQ','Sinnoh'),desc=(k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc('exits','handoff:sinnoh:veilstone-city'),prior=desc('npcs','interaction:sinnoh:team-galactic-hq:release-switch'),plan=targets=>V.planSinnohHqReturn({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,prior,hasPrior:true});assert.deepEqual(a?.rooms.map(r=>r.section),['494','497','308','305','132']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[720,589]);assert.equal(a.sourceLeg,false);assert.equal(a.rooms[3].walkSupported,true);assert.equal(await plan({goal}),null);
 const src=require('../routes/sinnoh-team-galactic-hq.json'),dst=require('../routes/sinnoh-veilstone-city.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);
 d.sections['308'].markers.find(m=>m.key==='w2').arrival=[42,14];assert.equal(await plan({goal,prior,hasPrior:true}),null);
});

test('Late Oreburgh summit approach retains original south cave entrance with no false boundary path',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 const road=R.read('Route 207','Sinnoh'),city=R.read('Oreburgh City','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(road,'exits','handoff:sinnoh:mt-coronet'),boundary=desc(city,'exits','handoff:sinnoh:route-207'),plan=targets=>V.planSinnohSummitEntry({...options,targets,warpMatcher:Q.guideWarpMarker});
 const a=await V.planSinnohBoundary({...options,targets:{goal:boundary}});assert.equal(a?.exit,null);assert.equal(a.walk,null);
 const b=await plan({goal,navigationArrival:'Oreburgh City'});assert.deepEqual(b?.rooms.map(r=>r.section),['353','207']);assert.deepEqual(b.sinnohInteriorArrival.arrival,[4,8]);assert.equal(await plan({goal,navigationArrival:'Route 206'}),null);
 d.sections['207'].markers.find(m=>m.key==='w0').arrival=[340,712];assert.equal(await plan({goal,navigationArrival:'Oreburgh City'}),null);
});

test('Summit retains all nine original maps and explicit alternative floor entrances without false routes',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 const r=R.read('Mt. Coronet','Sinnoh'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','sinnoh-coronet-summit'])),plan=targets=>V.planSinnohSummitMaps({...options,targets,roomMatcher:Q.guideRoomMatch,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,navigationArrival:'Route 207'});assert.deepEqual(a?.rooms.map(r=>r.section),['207','208','209','211','212','210','213','214','215']);assert.deepEqual(a.rooms[1].exit,[[11,4],[21,4]]);assert.deepEqual(a.rooms[4].optional,[[17,6],[59,6]]);assert.deepEqual(a.rooms[8].exit,[[7,5]]);assert.equal(a.rooms.filter(r=>r.walk).length,1);assert.equal(await plan({goal}),null);
 d.sections['215'].markers.find(m=>m.key==='w2').arrival=[32,53];assert.equal(await plan({goal,navigationArrival:'Route 207'}),null);
});

test('Spear Pillar shared portal after actual summit and selected first Grunt scene remain original references',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const c=R.read('Mt. Coronet','Sinnoh'),p=R.read('Spear Pillar','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(c,'exits','handoff:sinnoh:spear-pillar'),prior=desc(c,'rooms','sinnoh-coronet-summit'),grunts=desc(p,'rooms','spear-grunts-scene'),plan=targets=>V.planSinnohSpearGate({...options,targets,roomMatcher:Q.guideRoomMatch,warpMatcher:Q.guideWarpMarker,triggerMatcher:Q.guideRoomTrigger});
 const a=await plan({goal,prior,hasPrior:true});assert.deepEqual(a?.point,[7,5]);assert.equal(a.walk,null);assert.equal(await plan({goal}),null);
 const b=await plan({goal:grunts,navigationArrival:'Mt. Coronet'});assert.deepEqual(b?.point,[31,53]);assert.equal(b.walk,null);assert.equal(await plan({goal:grunts}),null);
 const src=require('../routes/sinnoh-mt-coronet.json'),dst=require('../routes/sinnoh-spear-pillar.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,key,1)?.navigationOnly,true);
 d.sections['215'].markers.find(m=>m.key==='w2').arrival=[32,53];assert.equal(await plan({goal,prior,hasPrior:true}),null);
});

test('Distortion World scripted entry preserves original named floors, never invents platform or portal tiles',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const spear=R.read('Spear Pillar','Sinnoh'),distortion=R.read('Distortion World','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(spear,'exits','handoff:sinnoh:distortion-world'),prior=desc(spear,'rooms','spear-commanders-scene'),puzzle=desc(distortion,'rooms','sinnoh-distortion-puzzle'),plan=targets=>V.planSinnohDistortionMaps({...options,targets,roomMatcher:Q.guideRoomMatch,triggerMatcher:Q.guideRoomTrigger});
 const a=await plan({goal,prior,hasPrior:true});assert.equal(a?.section,'220');assert.equal(a.mode,'depart');assert.equal(await plan({goal}),null);
 const b=await plan({goal:puzzle,navigationArrival:'Spear Pillar'});assert.deepEqual(b?.rooms.map(r=>r.section),['573','574','575','576','577','579','580']);assert.ok(b.rooms.every(r=>!r.walk&&!r.entry.length&&!r.exit.length));assert.equal(await plan({goal:puzzle}),null);
 const src=require('../routes/sinnoh-spear-pillar.json'),dst=require('../routes/sinnoh-distortion-world.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,key,1)?.navigationOnly,true);
 d.sections['575'].complete_terrain=false;assert.equal(await plan({goal:puzzle,navigationArrival:'Spear Pillar'}),null);
});

test('Distortion World one-way exit and Rowan late return show the original maps without guessing Fly landing',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const distortion=R.read('Distortion World','Sinnoh'),spring=R.read('Sendoff Spring','Sinnoh'),sandgem=R.read('Sandgem Town','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(distortion,'exits','handoff:sinnoh:sendoff-spring'),prior=desc(distortion,'rooms','distortion-giratina'),fly=desc(spring,'exits','handoff:sinnoh:sandgem-town'),rowan=desc(sandgem,'items','rowan-dex'),rowanExit=desc(sandgem,'exits','handoff:sinnoh:veilstone-city'),plan=targets=>V.planSinnohDistortionExit({...options,targets,roomMatcher:Q.guideRoomMatch}),lab=targets=>V.planSinnohRowanReturn({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,prior,hasPrior:true});assert.equal(a?.section,'582');assert.equal(a.walk,null);assert.equal(await plan({goal}),null);
 const b=await plan({goal:fly,navigationArrival:'Distortion World'});assert.equal(b?.section,'267');assert.equal(b.walk,null);
 const c=await lab({goal:rowan,rowanReturnReference:true});assert.deepEqual(c?.rooms.map(r=>r.section),['418','422']);assert.equal(c.sourceLeg,false);assert.equal(await lab({goal:rowan}),null);
 const e=await lab({goal:rowanExit,prior:rowan,hasPrior:true});assert.deepEqual(e?.rooms.map(r=>r.section),['422','418']);assert.deepEqual(e.sinnohInteriorArrival.arrival,[168,842]);
 const src=require('../routes/sinnoh-distortion-world.json'),dst=require('../routes/sinnoh-sendoff-spring.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,key,1)?.navigationOnly,true);
});

test('Late Veilstone departure starts on the city map, not the earlier HM Fly warehouse',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}},r=R.read('Veilstone City','Sinnoh'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits','handoff:sinnoh:route-214'])),plan=targets=>V.planSinnohLateVeilstone({...options,targets,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,lateVeilstoneReference:true});assert.deepEqual(a?.rooms.map(r=>r.section),['132','381','380']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[718,645]);assert.equal(a.sourceLeg,false);assert.equal(await plan({goal}),null);
 const route=require('../routes/sinnoh-veilstone-city.json'),run={id:'run',startedAt:0,rules:{mode:'story'}},rowanKey=JSON.stringify(['sinnoh:sandgem-town','guide-action','sinnoh-rowan-return']),mark={runId:'run',areaId:'sinnoh:sandgem-town',objective:rowanKey,kind:'story-action',scope:JSON.stringify(['guide-observation-v1','sinnoh:sandgem-town','sinnoh-rowan-return','dialogue-completed',null]),source:'manual-reviewed-observation',evidence:'Observed',at:1};
 assert.equal(C.guideSinnohLateVeilstoneReference(run,route,JSON.stringify([route.id,'exits','handoff:sinnoh:route-214']),[mark],2),true);
 assert.equal(C.guideSinnohLateVeilstoneReference(run,route,JSON.stringify([route.id,'exits','handoff:sinnoh:route-214']),[{...mark,source:'unverified'}],2),false);
});

test('Valor Lakefront to Route 222 and Sunyshore uses original gate pair, not a false coastal seam',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}},front=R.read('Valor Lakefront','Sinnoh'),road=R.read('Route 222','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(road,'exits','handoff:sinnoh:sunyshore-city'),boundary=desc(front,'exits','handoff:sinnoh:route-222'),plan=targets=>V.planSinnohSunyshoreGate({...options,targets,warpMatcher:Q.guideWarpMarker});
 const a=await V.planSinnohBoundary({...options,targets:{goal:boundary}});assert.equal(a?.exit,null);assert.equal(a.walk,null);
 const b=await plan({goal,navigationArrival:'Valor Lakefront'});assert.deepEqual(b?.rooms.map(r=>r.section),['395','398','150']);assert.deepEqual(b.sinnohInteriorArrival.arrival,[832,790]);assert.equal(await plan({goal}),null);
 const src=require('../routes/sinnoh-route-222.json'),dst=require('../routes/sinnoh-sunyshore-city.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,key,1)?.navigationOnly,true);
 d.sections['150'].markers.find(m=>m.key==='w6').arrival=[9,7];assert.equal(await plan({goal,navigationArrival:'Valor Lakefront'}),null);
});

test('Vista Lighthouse retains city entrance, unresolved elevator and original Gym rooms separately',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Vista Lighthouse','Sinnoh'),city=R.read('Sunyshore City','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(r,'npcs','interaction:sinnoh:sunyshore-city:volkner-lighthouse'),gym=desc(city,'trainers','npc:sinnoh:sunyshore-city:gym-leader-volkner'),plan=targets=>V.planSinnohLighthouse({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,navigationArrival:'Route 222'});assert.deepEqual(a?.rooms.map(r=>r.section),['150','516','164']);assert.deepEqual(a.rooms[0].entry,[[832,790]]);assert.ok(a.rooms.every(r=>!r.walk));assert.equal(await plan({goal}),null);
 const b=await plan({goal:gym,prior:goal,hasPrior:true,originArea:'Vista Lighthouse',originCanonicalArea:'Sunyshore City'});assert.deepEqual(b?.rooms.map(r=>r.section),['164','516','150','154','155','156']);assert.ok(b.rooms.every(r=>!r.walk));
 d.sections['516'].markers[0].target=164;assert.equal(await plan({goal,navigationArrival:'Route 222'}),null);
});

test('Volkner victory leads through original reverse Gym rooms to Jasmine, then the source beach cue',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Sunyshore City','Sinnoh'),desc=(k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),gym=desc('trainers','npc:sinnoh:sunyshore-city:gym-leader-volkner'),gift=desc('items','hm-waterfall'),beach=desc('exits','handoff:sinnoh:route-223'),plan=targets=>V.planSinnohJasmine({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal:gift,prior:gym,hasPrior:true});assert.deepEqual(a?.rooms.map(r=>r.section),['156','155','154','150']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[845,747]);assert.equal(await plan({goal:gift}),null);
 const b=await plan({goal:beach,prior:gift,hasPrior:true});assert.deepEqual(b?.point,[857,741]);assert.equal(b.walk,null);
 const src=require('../routes/sinnoh-sunyshore-city.json'),dst=require('../routes/sinnoh-route-223.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,key,1)?.navigationOnly,true);
});

test('Route 223 Waterfall approach exposes original outdoors and three southern Victory Road entrance tiles',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}},road=R.read('Route 223','Sinnoh'),cave=R.read('Victory Road','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(road,'exits','handoff:sinnoh:victory-road'),stairs=desc(cave,'exits','sinnoh-vr-first-stairs'),plan=targets=>V.planSinnohVictoryEntrance({...options,targets,warpMatcher:Q.guideWarpMarker});
 const a=await plan({goal,navigationArrival:'Sunyshore City'});assert.deepEqual(a?.rooms.map(r=>r.section),['468','172','244']);assert.deepEqual(a.rooms[1].exit,[[850,597],[851,597],[852,597]]);assert.deepEqual(a.rooms[2].entry,[[14,78],[15,78],[16,78]]);assert.ok(a.rooms.every(r=>!r.walk));assert.equal(await plan({goal}),null);
 const b=await plan({goal:stairs,navigationArrival:'Route 223'});assert.deepEqual(b?.rooms[0].exit,[[4,37]]);assert.equal(await plan({goal:stairs}),null);
 const src=require('../routes/sinnoh-route-223.json'),dst=require('../routes/sinnoh-victory-road.json'),key=JSON.stringify([src.id,'exits','handoff:'+dst.id]);assert.equal(C.guideMapStepKey(src,{handoff:dst,advisoryHandoff:true}),key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},src,dst,key,1)?.navigationOnly,true);
 d.sections['244'].markers.find(m=>m.key==='w10').arrival=[852,597];assert.equal(await plan({goal,navigationArrival:'Sunyshore City'}),null);
});

test('Victory Road actual north exit retains the original north League lobby and Barry scene',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const cave=R.read('Victory Road','Sinnoh'),league=R.read('Pokémon League','Sinnoh'),desc=(r,k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id])),goal=desc(cave,'exits','handoff:sinnoh:pokemon-league'),prior=desc(cave,'exits','sinnoh-victory-cross'),barry=desc(league,'rooms','league-barry-scene'),plan=targets=>V.planSinnohLeagueApproach({...options,targets,roomMatcher:Q.guideRoomMatch,warpMatcher:Q.guideWarpMarker,appearance:Q.guideRoomAppearance});
 const a=await plan({goal,prior,hasPrior:true});assert.deepEqual(a?.rooms.map(r=>r.section),['244','172']);assert.deepEqual(a.sinnohInteriorArrival.arrival,[853,582]);assert.equal(await plan({goal}),null);
 const b=await plan({goal:barry,navigationArrival:'Victory Road'});assert.deepEqual(b?.rooms.map(r=>r.section),['172','175']);assert.deepEqual(b.sinnohInteriorArrival.arrival,[853,582]);assert.equal(await plan({goal:barry}),null);
 d.sections['172'].markers.find(m=>m.key==='w6').arrival=[34,6];assert.equal(await plan({goal,prior,hasPrior:true}),null);
});

test('Consecutive Sinnoh League routes use exact fresh attempt or preceding victory through original elevator rooms',{skip:!process.env.SINNOH_SOURCE_METADATA},async()=>{
 const d=structuredClone(require(process.env.SINNOH_SOURCE_METADATA).regions.CPUE),directory={unit:32,names:d.names,groups:d.groups},options={region:'CPUE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})}};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>require('../beta-map-content-links.cjs').regionalMarkerAnnotation('CPUE',id,m));
 const r=R.read('Pokémon League','Sinnoh'),keys=['elite-four-aaron','elite-four-bertha','elite-four-flint','elite-four-lucian','champion-cynthia'],goals=keys.map(id=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:sinnoh:pokemon-league:'+id]))),plan=targets=>V.planSinnohLeagueOpponent({...options,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 for(let i=0;i<goals.length;i++){
  const goal=goals[i],targets=i?{goal,prior:goals[i-1],hasPrior:true}:{goal,leagueEntry:true,hasPrior:true},a=await plan(targets);assert.deepEqual(a?.rooms.map(r=>r.section),[175+i*2,176+i*2,177+i*2].map(String));assert.equal(a.rooms[2].destinationUnverified,true);assert.equal(await plan({goal}),null);if(i>0)assert.equal(await plan({goal,prior:goals[i],hasPrior:true}),null);
 }
 d.sections['184'].markers.find(m=>m.key==='w0').arrival=[9,18];assert.equal(await plan({goal:goals[4],prior:goals[3],hasPrior:true}),null);
});
