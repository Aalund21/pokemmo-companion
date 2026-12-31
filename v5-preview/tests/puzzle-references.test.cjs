const test=require('node:test'),assert=require('node:assert/strict'),P=require('../v5-puzzle-references.js');
test('official eight bypass rules require the correct regional badge and never promise exact geometry',()=>{
 const rows=[['kanto:celadon-city','Rainbow'],['kanto:saffron-city','Marsh'],['kanto:fuchsia-city','Soul'],['hoenn:petalburg-city','Balance'],['hoenn:lavaridge-town','Heat'],['hoenn:mossdeep-city','Mind'],['hoenn:sootopolis-city','Rain'],['hoenn:fortree-city','Feather']];
 for(const [id,badge] of rows){const r=P.reference(id,{region:id.split(':')[0],badges:[badge]});assert.equal(r.bypass.status,'earned');assert.equal(r.bypass.exactPathVerified,false);assert.equal(r.routable,false);assert.equal(P.reference(id,{region:'Sinnoh',badges:[badge]}).bypass.status,'unknown');assert.equal(P.reference(id,{region:id.split(':')[0],badges:[]}).bypass.status,'not-recorded');}
});
test('historical community sources are distinct from confirmed paths and visit phases',()=>{
 for(const id of ['kanto:vermilion-city','unova:mistralton-city','unova:icirrus-city','unova:opelucid-city','johto:mahogany-town','johto:goldenrod-city']){
 const r=P.reference(id);assert.equal(r.bypass,null);assert.equal(r.solutionVerified,false);assert.equal(r.guides.every(x=>!x.exactSolutionVerified&&x.authority==='community'),true);assert.equal(r.tracking,'manual-only');
 }
 assert.equal(P.reference('johto:goldenrod-city').guides.some(g=>g.phase==='revisit'),false);
});
test('directory renders sources only for exact known areas and excludes ambiguous duplicate IDs',()=>{
 assert.equal(P.render('not-a-puzzle'),'');assert.equal(P.reference('unknown'),null);
 const x={id:'kanto:saffron-city',name:'Saffron City',region:'Kanto'};assert.equal(P.catalog([x,x]).length,0);assert.equal(P.catalog([x]).length,1);
 const html=P.render(x.id);assert.equal(html.includes('Marsh'),true);assert.equal(html.includes('no player movement detection'),true);assert.equal(html.includes('Official July 29, 2026 update'),true);
});

test('dungeon reference cards expose source-listed manual checkpoints without claiming verified routes',()=>{
 const ids=['kanto:silph-co','kanto:rocket-game-corner','johto:ice-path','johto:team-rocket-hq','johto:ruins-of-alph','sinnoh:solaceon-ruins','unova:victory-road'];
 for(const id of ids){const q=P.reference(id);assert.equal(q.type,'dungeon');assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);assert.equal(q.guides.some(g=>g.phase==='revisit'),false);assert.equal(P.render(id).includes('Source-listed manual'),true);}
 const q=P.reference('sinnoh:solaceon-ruins');assert.equal(q.checkpoint.steps.length,7);assert.equal(q.checkpoint.steps[1],'Use the staircase located in the upper-right part of the room.');
 assert.equal(P.reference('sinnoh:distortion-world').checkpoint.gameplayVerified,false);
 assert.equal(P.reference('hoenn:sky-pillar').checkpoint.gameplayVerified,false);
 assert.equal(P.reference('kanto:seafoam-islands').checkpoint,null);
 assert.equal(P.render('johto:ruins-of-alph').includes('separate chamber objectives'),true);
});

test('staircase locations never become diagonal movement instructions',()=>{
 const q=P.reference('sinnoh:solaceon-ruins');
 assert.equal(q.checkpoint.landmarks.map(x=>x.label).join(','),'upper-right,lower-left,upper-right,upper-left,upper-left,lower-left');
 assert.equal(q.checkpoint.landmarks.every(x=>x.kind==='room-landmark'&&x.movement===null),true);
 assert.equal(P.render(q.id).includes('not diagonal movement commands'),true);
 assert.equal(P.render(q.id).includes('only up, down, left and right'),true);
});

test('all five Victory Roads are indexed with distinct source requirements and no exact route claims',()=>{
 for(const region of ['kanto','johto','hoenn','sinnoh','unova']){
  const r=P.reference(region+':victory-road');assert.equal(r.type,'dungeon');assert.equal(r.checkpoint.gameplayVerified,false);assert.equal(r.routable,false);assert.equal(r.guides.some(g=>g.phase==='revisit'),false);
 }
 assert.equal(P.reference('hoenn:victory-road').checkpoint.steps.some(s=>s.includes('Flash is helpful but optional')),true);
 assert.equal(P.reference('johto:victory-road').checkpoint.steps.some(s=>s.includes('eight Johto badges')),true);
});
test('key chain, alternate objectives and missing geometry are clearly distinguished',()=>{
 const ship=P.reference('hoenn:abandoned-ship');assert.equal(ship.checkpoint.steps.length,7);assert.equal(ship.checkpoint.limit.includes('inferred'),true);
 assert.equal(ship.checkpoint.steps[6].includes('Scanner'),true);assert.equal(P.reference('sinnoh:mt-coronet').checkpoint.unordered,true);
 assert.equal(P.render('sinnoh:mt-coronet').includes('<ul>'),true);
 assert.equal(P.reference('sinnoh:turnback-cave').checkpoint,null);assert.equal(P.reference('unova:chargestone-cave').checkpoint.gameplayVerified,false);
 assert.equal(P.reference('hoenn:mirage-tower').checkpoint.steps.some(s=>s.includes('not both')),true);
});

test('mansion drops are directional references, and Ilex bird puzzle remains manual',()=>{
 const m=P.reference('kanto:pokemon-mansion');
 assert.equal(m.checkpoint.steps.some(s=>s.includes('east drop on 3F returns to 2F; the west drop leads to the 1F')),true);
 assert.equal(m.checkpoint.steps.some(s=>s.includes('Secret Key')),true);
 const i=P.reference('johto:ilex-forest');assert.equal(i.checkpoint.steps.some(s=>s.includes('approach from behind')),true);
 assert.equal(i.checkpoint.gameplayVerified,false);assert.equal(i.routable,false);
});
test('tides and alternative entrances are separate conditions, not a guessed movement route',()=>{
 const s=P.reference('hoenn:shoal-cave');assert.equal(s.checkpoint.unordered,true);assert.equal(s.checkpoint.steps.some(x=>x.includes('current in-game tide')),true);
 const w=P.reference('sinnoh:wayward-cave');assert.equal(w.checkpoint.unordered,true);assert.equal(w.checkpoint.steps.some(x=>x.includes('Flash is optional')),true);
 assert.match(P.reference('sinnoh:snowpoint-city').checkpoint.steps[0],/WALK N3 E1/);assert.match(P.reference('sinnoh:pastoria-city').checkpoint.steps[0],/yellow/);
 assert.equal(P.reference('unova:nacrene-city').checkpoint.steps.some(s=>s.includes('library clues')),true);
});

test('badge bypass checks use the correct region and named gym index, never infer a recorded badge from another region',()=>{
 const rd={Kanto:{gyms:['Brock — Pewter','Misty — Cerulean','Lt. Surge — Vermilion','Erika — Celadon','Koga — Fuchsia','Sabrina — Saffron']},Hoenn:{gyms:['Roxanne — Rustboro','Brawly — Dewford','Wattson — Mauville','Flannery — Lavaridge','Norman — Petalburg','Winona — Fortree','Tate & Liza — Mossdeep','Juan — Sootopolis']}};
 const id='kanto:saffron-city',p=P.profileProgress(id,{'Kanto:gym5':true},rd);
 assert.equal(P.reference(id,p).bypass.status,'earned');
 assert.equal(P.reference(id,P.profileProgress(id,{'Hoenn:gym5':true},rd)).bypass.status,'unknown');
 assert.equal(P.reference(id,P.profileProgress(id,{'Kanto:gym5':false},rd)).bypass.status,'not-recorded');
 assert.equal(P.reference(id,P.profileProgress(id,{'Kanto:gym5':true},{Kanto:{gyms:['','','','','','Different leader']}})).bypass.status,'unknown');
 assert.equal(P.render(id,p).includes('Badge recorded on this character'),true);
 assert.equal(P.reference(id,p).routable,false);
 for(const [i,area] of [[3,'lavaridge-town'],[4,'petalburg-city'],[5,'fortree-city'],[6,'mossdeep-city'],[7,'sootopolis-city']])assert.equal(P.reference('hoenn:'+area,P.profileProgress('hoenn:'+area,{['Hoenn:gym'+i]:true},rd)).bypass.status,'earned');
});

test('all seven remaining Unova gyms reuse the canonical historical first-visit sequence, not an exact path or bypass',()=>{
 const ref=require('../reference/challenge-reference.json'),mirror=require('../v5-challenge-reference.js'),C=require('../v5-challenge.js');
 assert.deepEqual(mirror,ref);
 const rows=[...ref.gymMilestones,...ref.storyReviewCandidates].filter(x=>x.firstVisitPuzzle&&x.areaId.startsWith('unova:'));
 assert.equal(rows.length,7);
 const plan=C.storyReferencePlan('Unova',rows.map(x=>({id:x.areaId,name:x.areaId,trainers:[],items:[]})));
 for(const row of rows){
  const q=P.reference(row.areaId),p=row.firstVisitPuzzle,guide=plan.find(x=>x.id===row.id);
  assert.equal(q.checkpoint.source,ref.sources[p.sourceId].url);assert.ok(row.sourceIds.includes(p.sourceId));
  assert.deepEqual(q.checkpoint.steps.slice(0,p.steps.length),p.steps);
  assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);assert.equal(q.solutionVerified,false);assert.equal(q.bypass,null);
  assert.match(q.checkpoint.limit,/Not a rematch or badge-bypass route/);assert.match(guide.note,/Historical first visit \(not gameplay verified/);
  for(const step of p.steps)assert.ok(guide.note.includes(step),row.id);
  if(row.id==='unova-gym0')assert.equal(row.targets,undefined);else assert.deepEqual(row.targets,[]);
  assert.equal(q.checkpoint.landmarks.length,0);
 }
 assert.match(P.reference('unova:striaton-city').checkpoint.steps[0],/Water > Fire > Grass > Water/);
 assert.match(P.reference('unova:nimbasa-city').checkpoint.steps.at(-1),/HM Strength/);
 assert.match(P.reference('unova:driftveil-city').checkpoint.steps.at(-1),/HM Fly/);
 assert.match(P.reference('unova:striaton-city').checkpoint.steps.at(-1),/Fennel/);
});

test('Unova story traversal directions are shared by Guide and manual Wiki, without tile claims or merged seasonal alternatives',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const rows=[...ref.objectives,...ref.storyReviewCandidates].filter(x=>x.storyRouteDirections&&x.areaId.startsWith('unova:'));
 assert.equal(rows.length,10);
 const routes=[...new Set(rows.map(x=>x.areaId))].map(id=>({id,name:id,trainers:[],items:[]}));
 const plan=C.storyReferencePlan('Unova',routes);
 for(const row of rows){
  const p=row.storyRouteDirections,q=P.reference(row.areaId),guide=plan.find(x=>x.id===row.id);
  assert.ok(row.sourceIds.includes(p.sourceId));assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);
  assert.equal(q.checkpoint.landmarks.length,0);assert.match(q.checkpoint.limit,/not gameplay verified/);
  assert.match(guide.note,/not gameplay verified/);assert.ok(guide.note.includes(p.phase));
  for(const step of p.steps){assert.ok(guide.note.includes(step));assert.ok(q.checkpoint.steps.some(x=>x.includes(step)));}
  assert.ok(q.guides.some(x=>x.phase==='story'&&x.url===ref.sources[p.sourceId].url));
 }
 const relic=P.reference('unova:relic-castle').checkpoint.steps;
 assert.ok(relic.findIndex(x=>x.includes('B1F:'))<relic.findIndex(x=>x.includes('B2F:')));
 assert.ok(relic.findIndex(x=>x.includes('B3F:'))<relic.findIndex(x=>x.includes('B4F:')));
 assert.match(relic.at(-1),/post-story/);
 const twist=P.reference('unova:twist-mountain').checkpoint;assert.equal(twist.unordered,true);assert.equal(twist.steps.length,2);assert.match(twist.steps[0],/Winter:/);assert.match(twist.steps[1],/Spring, summer or autumn:/);
 assert.match(ref.collectionGuides['unova:dragonspiral-tower'][1][1],/optional Shiny Stone detour/);
});

test('Kanto and Johto historical dungeon directions share existing Guide stages and retain uncertainty',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const rows=[...ref.objectives,...ref.storyReviewCandidates].filter(x=>x.storyRouteDirections&&/^(kanto|johto):/.test(x.areaId));
 assert.equal(rows.length,29);
 for(const region of ['Kanto','Johto']){
  const selected=rows.filter(x=>x.areaId.startsWith(region.toLowerCase()+':'));
  const routes=[...new Set(selected.map(x=>x.areaId))].map(id=>({id,name:id,trainers:[],items:[]}));
  const plan=C.storyReferencePlan(region,routes);
  for(const row of selected){
   const q=P.reference(row.areaId),guide=plan.find(x=>x.id===row.id),d=row.storyRouteDirections;
   assert.ok(row.sourceIds.includes(d.sourceId));assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);
   assert.equal(q.checkpoint.landmarks.length,0);assert.match(guide.note,/not gameplay verified/);
   for(const step of d.steps){assert.ok(guide.note.includes(step),row.id);assert.ok(q.checkpoint.steps.some(x=>x.includes(step)),row.id);}
   assert.ok(q.guides.some(x=>x.phase==='story'&&x.url===ref.sources[d.sourceId].url));
  }
 }
 const ice=P.reference('johto:ice-path').checkpoint.steps;
 assert.ok(ice.some(x=>x.includes('not a full collection route')));
 assert.ok(ice.some(x=>x.includes('four-boulder')));
 assert.match(ref.storyReviewCandidates.find(x=>x.id==='hideout-lift-key').note,/differ on floor/);
 const mansion=P.reference('kanto:pokemon-mansion').checkpoint.steps;
 assert.ok(mansion.some(x=>x.includes('eastern drop')||x.includes('east drop')));
 assert.ok(mansion.findIndex(x=>x.includes('southern room, proceed NE'))<mansion.findIndex(x=>x.includes('return to the NE statue')));
});

test('all eight Johto gym first visits share canonical manual directions and preserve separate late Rocket tunnel scope',()=>{
 const ref=require('../reference/challenge-reference.json'),mirror=require('../v5-challenge-reference.js'),C=require('../v5-challenge.js');
 assert.deepEqual(mirror,ref);
 const rows=ref.storyReviewCandidates.filter(x=>x.firstVisitPuzzle&&x.areaId.startsWith('johto:'));
 assert.equal(rows.length,8);
 const plan=C.storyReferencePlan('Johto',rows.map(x=>({id:x.areaId,name:x.areaId,trainers:[],items:[]})));
 for(const row of rows){
  const q=P.reference(row.areaId),p=row.firstVisitPuzzle,guide=plan.find(x=>x.id===row.id);
  assert.equal(q.type,'gym');assert.equal(q.checkpoint.source,ref.sources[p.sourceId].url);assert.ok(row.sourceIds.includes(p.sourceId));
  assert.deepEqual(q.checkpoint.steps,p.steps);assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);assert.equal(q.solutionVerified,false);assert.equal(q.bypass,null);
  assert.equal(q.guides.some(g=>g.phase==='revisit'),false);assert.match(q.checkpoint.limit,/Not a rematch or badge-bypass route/);
  assert.match(guide.note,/Historical first visit \(not gameplay verified/);
  for(const step of p.steps)assert.ok(guide.note.includes(step),row.id);
  assert.equal(row.targets.length,1);assert.equal(row.targets[0][0],'trainers');assert.equal(q.checkpoint.landmarks.length,0);
 }
 const goldenrod=P.reference('johto:goldenrod-city'),tunnel=P.reference('johto:goldenrod-tunnel');
 assert.equal(goldenrod.type,'gym');assert.match(goldenrod.mechanism,/Whitney/);
 assert.equal(tunnel.type,'dungeon');assert.match(tunnel.mechanism,/colored switches/);
 assert.ok(!goldenrod.checkpoint.steps.some(x=>/purple switches/.test(x)));
 assert.ok(tunnel.checkpoint.steps.some(x=>/blue, green, red and then purple/.test(x)));
 assert.equal(tunnel.checkpoint.gameplayVerified,false);assert.equal(tunnel.routable,false);
 assert.match(tunnel.checkpoint.limit,/not the Whitney Gym/);
 assert.match(P.reference('johto:blackthorn-city').checkpoint.steps.at(-1),/separate Dragon’s Den trial/);
 assert.match(P.reference('johto:cianwood-city').checkpoint.steps.at(-1),/separate HM Fly gift/);
});

test('all eight Hoenn gyms share historical first-visit directions with the Guide, preserving official five Hoenn return-visit bypasses',()=>{
 const ref=require('../reference/challenge-reference.json'),mirror=require('../v5-challenge-reference.js'),C=require('../v5-challenge.js');
 assert.deepEqual(mirror,ref);
 const rows=ref.storyReviewCandidates.filter(x=>x.firstVisitPuzzle&&x.areaId.startsWith('hoenn:'));
 assert.equal(rows.length,8);
 const plan=C.storyReferencePlan('Hoenn',rows.map(x=>({id:x.areaId,name:x.areaId,trainers:[],items:[]})));
 const bypass={ 'hoenn:lavaridge-town':'Heat','hoenn:petalburg-city':'Balance','hoenn:fortree-city':'Feather','hoenn:mossdeep-city':'Mind','hoenn:sootopolis-city':'Rain' };
 for(const row of rows){
  const p=row.firstVisitPuzzle, q=P.reference(row.areaId), guide=plan.find(x=>x.id===row.id),badge=bypass[row.areaId];
  assert.equal(q.type,'gym');assert.ok(row.sourceIds.includes(p.sourceId));assert.equal(q.checkpoint.source,ref.sources[p.sourceId].url);
  assert.deepEqual(q.checkpoint.steps,p.steps);assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);assert.equal(q.solutionVerified,false);
  assert.match(q.checkpoint.limit,/Not a rematch or badge-bypass route/);assert.match(guide.note,/Historical first visit \(not gameplay verified/);
  for(const step of p.steps)assert.ok(guide.note.includes(step),row.id);
  assert.equal(row.targets.length,1);assert.equal(row.targets[0][0],'trainers');assert.equal(q.checkpoint.landmarks.length,0);
  if(badge){assert.equal(q.bypass.badge,badge);assert.equal(q.bypass.status,'unknown');assert.equal(q.bypass.exactPathVerified,false);assert.equal(P.reference(row.areaId,{region:'hoenn',badges:[badge]}).bypass.status,'earned');}
  else assert.equal(q.bypass,null);
 }
 const ice=P.reference('hoenn:sootopolis-city').checkpoint.steps;
 assert.match(ice[3],/Third ice floor/);assert.match(ice[4],/Optional trainer-floor detour/);
 assert.match(P.reference('hoenn:petalburg-city').checkpoint.steps[1],/exact current door sequence is not established/);
 assert.match(P.reference('hoenn:fortree-city').checkpoint.steps[0],/Devon Scope/);
});

test('all eight Sinnoh first-visit references share existing Guide objectives; city context remains separate and no badge bypass inferred',()=>{
 const ref=require('../reference/challenge-reference.json'),mirror=require('../v5-challenge-reference.js'),C=require('../v5-challenge.js');
 assert.deepEqual(mirror,ref);
 const rows=ref.storyReviewCandidates.filter(x=>x.firstVisitPuzzle&&x.areaId.startsWith('sinnoh:'));
 assert.equal(rows.length,8);
 const plan=C.storyReferencePlan('Sinnoh',rows.map(x=>({id:x.areaId,name:x.areaId,trainers:[],items:[]})));
 const context={'sinnoh:canalave-city':['four levels','Mine Badge'],'sinnoh:eterna-city':['Cynthia','Cut access','cycle shop'],'sinnoh:veilstone-city':['missing Pokédex','Storage Key','Master Ball'],'sinnoh:sunyshore-city':['Vista Lighthouse','observation deck','Jasmine']};
 for(const row of rows){
  const p=row.firstVisitPuzzle,q=P.reference(row.areaId),guide=plan.find(x=>x.id===row.id);
  assert.equal(q.type,'gym');assert.ok(row.sourceIds.includes(p.sourceId));assert.equal(q.checkpoint.source,ref.sources[p.sourceId].url);
  assert.deepEqual(q.checkpoint.steps,p.steps);assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);assert.equal(q.solutionVerified,false);assert.equal(q.bypass,null);
  assert.match(q.checkpoint.limit,/Not a rematch or badge-bypass route/);assert.match(guide.note,/Historical first visit \(not gameplay verified/);
  for(const step of p.steps)assert.ok(guide.note.includes(step),row.id);
  assert.equal(row.targets.length,1);assert.equal(row.targets[0][0],'trainers');assert.equal(q.checkpoint.landmarks.length,0);
  if(context[row.areaId]){
   assert.equal(q.cityContext.gameplayVerified,false);assert.equal(q.cityContext.routable,false);
   assert.match(q.cityContext.source,/shoutwiki/);
   for(const fact of context[row.areaId])assert.ok(q.cityContext.steps.some(v=>v.includes(fact)),fact);
   const html=P.render(row.areaId);assert.match(html,/Separate city and story references/);assert.ok(html.includes(q.cityContext.source));
  }else assert.equal(q.cityContext,undefined);
 }
 assert.match(P.reference('sinnoh:hearthome-city').checkpoint.steps[1],/blue floor clue.*red doorway/);
 assert.match(P.reference('sinnoh:snowpoint-city').checkpoint.steps[2],/WALK W2, SLIDE N/);
 assert.match(P.reference('sinnoh:veilstone-city').checkpoint.steps[2],/push N, W, S, E/);
 assert.match(P.reference('sinnoh:sunyshore-city').checkpoint.steps[2],/green twice/);
});

test('complete five-region historical first-visit gym reference coverage; Kanto reuses exact canonical Guide objectives and official three bypasses',()=>{
 const ref=require('../reference/challenge-reference.json'),mirror=require('../v5-challenge-reference.js'),C=require('../v5-challenge.js');
 assert.deepEqual(mirror,ref);
 const rows=ref.storyReviewCandidates.filter(x=>x.firstVisitPuzzle&&x.areaId.startsWith('kanto:'));
 assert.equal(rows.length,8);
 const plan=C.storyReferencePlan('Kanto',rows.map(x=>({id:x.areaId,name:x.areaId,trainers:[],items:[]})));
 const bypass={'kanto:celadon-city':'Rainbow','kanto:fuchsia-city':'Soul','kanto:saffron-city':'Marsh'};
 for(const row of rows){
  const p=row.firstVisitPuzzle,q=P.reference(row.areaId),guide=plan.find(x=>x.id===row.id),badge=bypass[row.areaId];
  assert.equal(q.type,'gym');assert.ok(row.sourceIds.includes(p.sourceId));assert.equal(q.checkpoint.source,ref.sources[p.sourceId].url);
  assert.deepEqual(q.checkpoint.steps,p.steps);assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);assert.equal(q.solutionVerified,false);
  assert.match(q.checkpoint.limit,/Not a rematch or badge-bypass route/);assert.match(guide.note,/Historical first visit \(not gameplay verified/);
  for(const step of p.steps)assert.ok(guide.note.includes(step),row.id);
  assert.equal(row.targets.length,1);assert.equal(row.targets[0][0],'trainers');assert.equal(q.checkpoint.landmarks.length,0);
  if(badge){assert.equal(q.bypass.badge,badge);assert.equal(q.bypass.status,'unknown');assert.equal(q.bypass.exactPathVerified,false);assert.equal(P.reference(row.areaId,{region:'kanto',badges:[badge]}).bypass.status,'earned');}
  else assert.equal(q.bypass,null);
 }
 assert.match(P.reference('kanto:vermilion-city').checkpoint.steps[2],/orthogonally adjacent/);
 assert.match(P.reference('kanto:fuchsia-city').checkpoint.steps[1],/W5, S8, W7/);
 assert.match(P.reference('kanto:saffron-city').checkpoint.steps[1],/NW, SW, SE, SW, SW/);
 assert.match(P.reference('kanto:cinnabar-island').checkpoint.steps[2],/Do not assume a fixed current quiz/);
 assert.ok(!P.reference('kanto:viridian-city').guides.some(g=>g.phase==='revisit'));
 // Nacrene is separately sourced as its existing bookshelf story checkpoint.
 const shared=[...ref.objectives,...ref.storyReviewCandidates,...ref.gymMilestones].filter(x=>x.firstVisitPuzzle);
 assert.equal(shared.length,39);
 const ids=new Set(shared.map(x=>x.areaId));assert.equal(ids.size,39);ids.add('unova:nacrene-city');
 for(const region of ['kanto','johto','hoenn','sinnoh','unova']){
  const group=[...ids].filter(id=>id.startsWith(region+':'));assert.equal(group.length,8,region);
  for(const id of group){const q=P.reference(id);assert.equal(q.type,'gym');assert.ok(q.checkpoint.steps.length);assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);}
 }
 assert.equal([...ids].filter(id=>P.reference(id).bypass).length,8);
});

test('Ilex and Safari directions preserve independent manual receipts and source limits',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const rows=[...ref.objectives,...ref.storyReviewCandidates];
 const ids=['ilex-cut','safari-teeth','safari-surf','fuchsia-strength'];
 const [cut,teeth,surf,strength]=ids.map(id=>rows.find(x=>x.id===id));
 assert.deepEqual([cut.targets,teeth.targets,surf.targets,strength.targets],[[['items','cut']],[['items','gold-teeth-10']],[['items','hm-surf-12']],[['items','strength']]]);
 assert.equal(cut.storyRouteDirections.sourceId,'johto-ice-radio-2018');
 assert.equal(teeth.storyRouteDirections.sourceId,'kanto-bill-walkthrough');
 assert.equal(surf.storyRouteDirections.sourceId,'kanto-bill-walkthrough');
 const ilex=P.reference('johto:ilex-forest').checkpoint;
 assert.match(ilex.steps.join(' '),/turn the nearby bird south.*north side.*turn it east.*west side/);
 assert.match(ilex.steps.join(' '),/field Cut.*Route 34/);
 assert.equal(ilex.routable,false);assert.equal(ilex.gameplayVerified,false);
 const safari=P.reference('kanto:safari-zone');
 assert.equal(safari.bypass,null);assert.equal(safari.checkpoint.routable,false);
 assert.match(safari.checkpoint.steps.join(' '),/eastern sector.*northern sector.*western sector/);
 assert.match(safari.checkpoint.steps.join(' '),/Gold Teeth pickup.*Secret House.*Soul Badge.*Warden.*HM Strength/);
 assert.equal(safari.checkpoint.gameplayVerified,false);
 assert.match(P.render('kanto:safari-zone'),/not gameplay verified/);
 assert.ok(ref.storySequence.some(e=>e.before==='safari-teeth'&&e.after==='fuchsia-strength'));
 assert.ok(!ref.storySequence.some(e=>e.before==='safari-teeth'&&e.after==='safari-surf'));
 assert.equal(C.storyReferencePlan('Kanto',[]).find(x=>x.id==='safari-surf').sequenceStatus,'guide-order');
});

test('Mahogany HQ manual navigation preserves five independent story observations',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const ids=['hq-passwords','johto-hq-petrel','johto-hq-ariana','hq-signal','hq-whirlpool'];
 const rows=ids.map(id=>[...ref.objectives,...ref.storyReviewCandidates].find(x=>x.id===id));
 assert.deepEqual(rows.map(x=>x.kind),['story-action','battle','battle','story-action','collect']);
 assert.deepEqual(rows[4].targets,[['items','b2f-hm-whirlpool']]);
 assert.ok(rows.every(x=>x.storyRouteDirections.sourceId==='johto-ice-radio-2018'));
 const q=P.reference('johto:team-rocket-hq'),text=q.checkpoint.steps.join(' ');
 assert.match(text,/two grunt passwords.*boss room.*Ariana.*three Electrode.*Receive Whirlpool from Lance/);
 assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);
 assert.ok(ids.slice(1).every((id,i)=>ref.storySequence.some(x=>x.before===ids[i]&&x.after===id)));
 assert.ok(C.storyReferencePlan('Johto',[]).filter(x=>ids.includes(x.id)).every(x=>x.note.includes('not gameplay verified')));
});

test('Tower reference preserves floor order, scope gate, optional pickups and separate flute receipt',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const rows=[...ref.objectives,...ref.storyReviewCandidates],ids=['tower-gary','tower-ghost','tower-rocket-rescue','tower-fuji-flute'];
 const [gary,ghost,rescue,flute]=ids.map(id=>rows.find(x=>x.id===id));
 assert.deepEqual([gary.kind,ghost.kind,rescue.kind,flute.kind],['battle','story-action','battle-all','collect']);
 assert.equal(rescue.targets.length,3);assert.deepEqual(flute.targets,[['items','poke-flute']]);assert.equal(flute.areaId,'kanto:lavender-town');
 assert.ok(ref.storySequence.some(x=>x.before==='hideout-scope'&&x.after===ghost.id));
 assert.ok(ids.slice(1).every((id,i)=>ref.storySequence.some(x=>x.before===ids[i]&&x.after===id)));
 assert.ok([gary,ghost,rescue].every(x=>x.storyRouteDirections.sourceId==='kanto-tower-historical'));
 const q=P.reference('kanto:pokemon-tower'),text=q.checkpoint.steps.join(' ');
 assert.match(text,/second-floor rival.*Floors 3–6.*Seventh-floor Rocket rescue/);
 assert.match(text,/optional Escape Rope.*optional landmarks.*optional detours/);
 assert.match(text,/Silph Scope.*not treat this as a wild catch.*only after the obstruction is cleared/);
 assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);
 assert.equal(q.checkpoint.landmarks.length,0);assert.match(q.checkpoint.limit,/explicitly outdated/);
 assert.ok(C.storyReferencePlan('Kanto',[]).filter(x=>ids.slice(0,3).includes(x.id)).every(x=>x.note.includes('not gameplay verified')));
});

test('Johto Victory Road separates source-reviewed Rock Climb pickup, Silver and League entry',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js'),route=require('../routes/johto-victory-road.json');
 const ids=['johto-rock-climb','johto-league-rival'],[hm,silver]=ids.map(id=>ref.storyReviewCandidates.find(x=>x.id===id));
 assert.deepEqual(hm.targets,[['items','hm-rock-climb-3f-7']]);assert.deepEqual(silver.targets,[['trainers','npc:johto:victory-road:rival-silver']]);
 assert.equal(hm.proposedClassification,'unknown');assert.equal(silver.proposedClassification,'mandatory');
 assert.ok(ref.storySequence.some(x=>x.before===hm.id&&x.after===silver.id));
 assert.ok(ref.storySequence.some(x=>x.before===silver.id&&x.after==='johto-first-elite-four'));
 const q=P.reference(route.id),text=q.checkpoint.steps.join(' ');
 assert.match(text,/eight Johto badges.*Strength.*NW ladder.*another ladder.*first hole.*keep clear of the next hole.*HM pickup.*does not unlock field use.*second ladder.*two holes.*fight Silver.*Indigo Plateau/);
 assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.checkpoint.landmarks.length,0);
 assert.ok(q.guides.some(x=>x.phase==='story'&&x.url===ref.sources.playthrough.url));
 for(const name of ['Razor Fang','Fire Stone','Max Revive','Full Restore','HP Up','Rare Candy','TM - Superpower'])assert.ok(route.items.some(x=>x.name===name),name);
 const plan=C.storyReferencePlan('Johto',[route]);for(const row of [hm,silver])assert.ok(plan.find(x=>x.id===row.id).note.includes('not gameplay verified'));
});

test('Rock Tunnel reference follows the four ladder transitions without requiring Flash or counting pickups',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js'),route=require('../routes/kanto-rock-tunnel.json'),r=ref.storyReviewCandidates.find(x=>x.id==='kanto-rock-tunnel-cross');
 assert.deepEqual(r.targets,[]);assert.equal(r.kind,'story-action');assert.equal(r.proposedClassification,'mandatory');
 assert.ok(r.sourceIds.includes('playthrough'));const q=P.reference(route.id),text=q.checkpoint.steps.join(' ');
 assert.match(text,/Flash.*without it.*first descent.*next upward ladder.*next downward ladder.*second Hiker.*final upward ladder.*southern Route 10 exit/);
 assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);assert.equal(q.checkpoint.landmarks.length,0);
 assert.ok(q.guides.some(x=>x.phase==='story'&&x.url===ref.sources.playthrough.url));
 const step=C.storyReferencePlan('Kanto',[route]).find(x=>x.id===r.id);assert.match(step.note,/Flash helps visibility but is not required/);
 assert.match(step.note,/not gameplay verified/);for(const dir of r.storyRouteDirections.steps)assert.ok(step.note.includes(dir));
 for(const name of ['Repel','Revive','Hard Stone','TM - Rock Slide','Max Ether'])assert.ok(route.items.some(x=>x.name===name),name);
});

test('Sinnoh summit and Distortion World share four exact story directions, not map paths or automatic completion',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const ids=['sinnoh-coronet-summit','sinnoh-distortion-puzzle','distortion-cyrus','distortion-giratina'],rows=[...ref.objectives,...ref.storyReviewCandidates],selected=ids.map(id=>rows.find(x=>x.id===id));
 const plan=C.storyReferencePlan('Sinnoh',[]);
 for(const row of selected){
  const q=P.reference(row.areaId),d=row.storyRouteDirections;
  assert.deepEqual(row.targets,[]);assert.equal(d.sourceId,'sinnoh-multi-region-guide');assert.ok(row.sourceIds.includes(d.sourceId));
  assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.checkpoint.landmarks.length,0);
  assert.ok(q.guides.some(x=>x.phase==='story'&&x.url===ref.sources[d.sourceId].url));
  for(const step of d.steps){assert.ok(q.checkpoint.steps.some(x=>x.includes(step)));assert.ok(plan.find(x=>x.id===row.id).note.includes(step));}
 }
 const mountain=P.reference('sinnoh:mt-coronet').checkpoint;assert.equal(mountain.unordered,true);
 assert.equal(mountain.steps.length,5);assert.match(mountain.steps[0],/Route 207 to Route 208 without HMs/);
 assert.match(mountain.steps[2],/Summit approach from Route 207.*Looker.*snowy slope.*west side.*separate battles/);
 assert.match(mountain.steps[3],/northern Route 211/);assert.match(mountain.steps[4],/optional Defog/);
 const world=P.reference('sinnoh:distortion-world').checkpoint;assert.notEqual(world.unordered,true);
 const directions=world.steps.join(' ');assert.match(directions,/first platform.*early dialogue, not the later battle.*first boulder.*second boulder.*third boulder.*Uxie.*Azelf.*Mesprit.*Final Cyrus battle.*Giratina battle.*not a permanent capture.*Sendoff Spring/);
 assert.ok(ids.slice(2).every((id,i)=>ref.storySequence.some(x=>x.before===ids[i+1]&&x.after===id)));
 assert.equal(selected[1].kind,'story-action');assert.equal(selected[2].kind,'battle');assert.equal(selected[3].kind,'battle');
});

test('Hoenn Granite Cave and Mt. Pyre share existing story phases without assuming field permission or optional pickups',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const granite=require('../routes/hoenn-granite-cave.json'),pyre=require('../routes/hoenn-mt-pyre.json');
 const ids=['hoenn-granite-flash','granite-letter','hoenn-pyre-aqua','pyre-magma-emblem'];
 const rows=ids.map(id=>[...ref.objectives,...ref.storyReviewCandidates].find(x=>x.id===id));
 assert.deepEqual(rows.map(x=>x.targets),[[['items','flash']],[],[],[['items','summit-magma-emblem-3']]]);
 assert.deepEqual(rows.map(x=>x.kind),['collect','story-action','story-action','collect']);
 assert.ok(rows.every(x=>x.proposedClassification==='mandatory'));
 const plan=C.storyReferencePlan('Hoenn',[granite,pyre]);
 for(const row of rows){
  const q=P.reference(row.areaId),d=row.storyRouteDirections;
  assert.equal(d.sourceId,'hoenn-multi-region-guide');assert.ok(row.sourceIds.includes(d.sourceId));
  assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.checkpoint.landmarks.length,0);
  assert.ok(q.guides.some(x=>x.phase==='story'&&x.url===ref.sources[d.sourceId].url));
  for(const dir of d.steps){assert.ok(q.checkpoint.steps.some(x=>x.includes(dir)));assert.ok(plan.find(x=>x.id===row.id).note.includes(dir));}
 }
 assert.match(P.reference(granite.id).checkpoint.steps.join(' '),/hiker.*not itself permission.*two successive stairways down.*next two stairways.*Steven.*return to Dewford/);
 assert.match(P.reference(pyre.id).checkpoint.steps.join(' '),/Route 121.*Surf south.*southern side.*western doorway.*Aqua Grunts.*Optional memorial tower.*elderly woman.*actual item receipt separately/);
 assert.ok(ref.storySequence.some(x=>x.before===ids[0]&&x.after===ids[1]));
 assert.ok(ref.storySequence.some(x=>x.before===ids[2]&&x.after===ids[3]));
 for(const id of ['escape-rope','everstone-b1f','everstone-b2f','poke-ball','rare-candy','repel','steel-wing'])assert.ok(granite.items.some(x=>x.id===id));
 for(const id of ['1f-cleanse-tag-1','6f-tm-hex-1','summit-rare-candy-4'])assert.ok(pyre.items.some(x=>x.id===id));
});

test('Hoenn inland directions preserve four story observations and distinguish later tunnel crossing and actual cable ride',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const ids=['hoenn-fiery-cross','hoenn-meteor-falls-scene','hoenn-rusturf-strength','hoenn-cable-car'];
 const areas=['fiery-path','meteor-falls','rusturf-tunnel','route-112'].map(x=>require('../routes/hoenn-'+x+'.json'));
 const rows=ids.map(id=>[...ref.objectives,...ref.storyReviewCandidates].find(x=>x.id===id));
 assert.deepEqual(rows.map(r=>r.targets),[[],[],[['items','strength']],[]]);
 assert.deepEqual(rows.map(r=>r.kind),['story-action','story-action','collect','story-action']);
 assert.ok(rows.every(r=>r.proposedClassification==='mandatory'));
 const plan=C.storyReferencePlan('Hoenn',areas);
 for(let i=0;i<rows.length;i++){
  const row=rows[i],q=P.reference(areas[i].id),d=row.storyRouteDirections;
  assert.equal(row.areaId,areas[i].id);assert.equal(d.sourceId,'hoenn-multi-region-guide');assert.ok(row.sourceIds.includes(d.sourceId));
  assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);assert.equal(q.checkpoint.landmarks.length,0);
  assert.ok(q.guides.some(x=>x.phase==='story'&&x.url===ref.sources[d.sourceId].url));
  assert.ok(!q.guides.some(x=>x.phase==='revisit'));
  for(const s of d.steps){assert.ok(q.checkpoint.steps.some(x=>x.includes(s)));assert.ok(plan.find(x=>x.id===row.id).note.includes(s));}
 }
 assert.match(P.reference(areas[0].id).checkpoint.steps.join(' '),/Wattson.*Rock Smash.*southern Route 112.*northern Route 112.*Route 113 to Fallarbor/);
 assert.match(P.reference(areas[1].id).checkpoint.steps.join(' '),/Route 114.*professor dialogue.*southern exit to Route 115.*deeper waterfall/);
 assert.match(P.reference(areas[2].id).checkpoint.steps.join(' '),/not the earlier Devon Goods rescue.*Dynamo Badge.*martial artist.*receipt.*Verdanturf.*does not establish field permission/);
 assert.match(P.reference(areas[3].id).checkpoint.steps.join(' '),/Instead of entering Fiery Path again.*cable car station.*confirm arrival.*separate Team Magma battles.*Merely reaching the station/);
 assert.equal(P.reference(areas[3].id).type,'route');
 assert.ok(ids.slice(1).every((id,i)=>ref.storySequence.some(x=>x.before===ids[i]&&x.after===id)));
 const early=ref.objectives.find(x=>x.id==='rusturf-devon-goods');assert.deepEqual(early.targets,[['items','goods']]);assert.equal(early.storyRouteDirections,undefined);
 for(const [route,items] of [[areas[0],['fire-stone','tm-toxic']],[areas[1],['fang','moon','stardust','claw','fissure']],[areas[2],['goods','strength','ether','ball','hm-defog']],[areas[3],['nugget']]])for(const id of items)assert.ok(route.items.some(x=>x.id===id),id);
});

test('Unova three story references preserve rescue, Skull and N victory separately from optional collections',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const areas=['wellspring-cave','pinwheel-forest','chargestone-cave'].map(id=>require('../routes/unova-'+id+'.json'));
 const ids=['wellspring-rescue','pinwheel-skull','chargestone-n'],rows=ids.map(id=>[...ref.objectives,...ref.storyReviewCandidates].find(x=>x.id===id));
 assert.deepEqual(rows.map(x=>x.kind),['story-action','collect','battle']);
 assert.deepEqual(rows.map(x=>x.targets),[[],[['items','skull']],[['trainers','npc:unova:chargestone-cave:n-fourth']]]);
 const plan=C.storyReferencePlan('Unova',areas);
 for(let i=0;i<rows.length;i++){
  const row=rows[i],q=P.reference(areas[i].id),d=row.storyRouteDirections;
  assert.equal(row.areaId,areas[i].id);assert.equal(d.sourceId,'unova-farm-walkthrough-2022');assert.ok(row.sourceIds.includes(d.sourceId));
  assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.checkpoint.landmarks.length,0);
  assert.equal(q.checkpoint.source,ref.sources[d.sourceId].url);
  for(const line of d.steps){assert.ok(q.checkpoint.steps.some(x=>x.includes(line)));assert.ok(plan.find(x=>x.id===row.id).note.includes(line));}
 }
 const checkpoints=areas.map(a=>P.reference(a.id).checkpoint.steps.join(' '));
 assert.match(checkpoints[0],/rival battle.*Cheren.*Plasma rescue.*Route 3 junction.*Heal Balls.*later Surf visit/);
 assert.match(checkpoints[1],/museum theft.*twins.*first two Plasma.*third Plasma.*final Grunt and Dragon Skull.*Moon Stone is a separate gift.*Skyarrow Bridge/);
 assert.match(checkpoints[2],/crystal pushed west.*another east.*northern crystal eastward.*northern crystal moves west.*next one south.*southward crystal push.*westward/);
 assert.match(checkpoints[2],/not a claim that each push is needed.*B1F.*B2F pickups are separate detours.*eastern stairs.*defeat N/);
 for(const [route,items] of [[areas[0],['tm-detect','tm-focus-blast','mystic-water']],[areas[1],['smash','root','knot','moon','silver']],[areas[2],['lucky-egg','nugget','iron','hp-up','bright','rare','rock-polish']]])for(const id of items)assert.ok(route.items.some(x=>x.id===id),id);
 for(const [before,after] of [['route3-cheren',ids[0]],[ids[0],'nacrene-n'],['nacrene-basic-badge',ids[1]],[ids[1],'castelia-plasma'],['route6-clay-clearance',ids[2]],[ids[2],'celestial-bell']])assert.ok(ref.storySequence.some(x=>x.before===before&&x.after===after));
});

test('Kanto early traversal retains separate through-route, one fossil and captain receipt',()=>{
 const ref=require('../reference/challenge-reference.json'),rows=[...ref.objectives,...ref.storyReviewCandidates];
 const get=id=>rows.find(x=>x.id===id);
 const cave=P.reference('kanto:mt-moon').checkpoint.steps;
 assert.equal(get('mt-moon-fossil-choice').kind,'choose-one');
 assert.deepEqual(get('mt-moon-fossil-choice').targets,[['items','dome'],['items','helix']]);
 assert.equal(get('mt-moon-moon-stone').classification,'optional');
 assert.ok(cave.findIndex(s=>s.includes('Miguel'))<cave.findIndex(s=>s.includes('take either')));
 assert.ok(cave.some(s=>s.includes('two successive upward ladders')));
 const ship=P.reference('kanto:s-s-anne').checkpoint.steps;
 assert.ok(ship.findIndex(s=>s.includes('Defeat Gary'))<ship.findIndex(s=>s.includes('receive HM Cut')));
 assert.deepEqual(get('ss-anne-cut').targets,[['items','hm-cut-12']]);
 assert.match(P.reference('kanto:viridian-forest').checkpoint.steps.join(' '),/western collection loop is separate/);
});

test('four Victory Roads reuse ordered canonical Guide phases with source identity and no path certification',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js');
 const plans={
  kanto:['playthrough','victory-road-first-ladder','victory-road-second-ladder','victory-road-boulder-drop','victory-road-return-ladder','victory-road-final-ladder','kanto-victory-road-cross'],
  hoenn:['hoenn-multi-region-guide','hoenn-victory-wally','hoenn-vr-first-ladder','hoenn-vr-second-ladder','hoenn-vr-waterfall-room','hoenn-vr-final-ladder','hoenn-victory-cross'],
  sinnoh:['sinnoh-multi-region-guide','sinnoh-vr-first-stairs','sinnoh-vr-boulder-stairs','sinnoh-vr-basement-room','sinnoh-vr-waterfall-stairs','sinnoh-victory-cross'],
  unova:['unova-guide','unova-vr-first-stair','unova-vr-east-cave-stair','unova-vr-dwayne-stair','unova-vr-west-cave-stair','unova-vr-doctor-stair','unova-vr-fifth-floor','unova-vr-sixth-floor','unova-vr-final-stair','victory-road-ascent']
 };
 for(const [region,[source,...ids]] of Object.entries(plans)){
  const area=region+':victory-road',q=P.reference(area),route=require('../routes/'+region+'-victory-road.json'),plan=C.storyReferencePlan(route.region,[route]),rows=ids.map(id=>ref.storyReviewCandidates.find(x=>x.id===id));
  assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);assert.deepEqual(q.checkpoint.landmarks,[]);
  assert.match(q.checkpoint.limit,/not gameplay verified/);
  assert.equal(q.guides.filter(g=>g.phase==='story'&&g.url===ref.sources[source].url).length,1);
  for(const [i,row] of rows.entries()){
   assert.equal(row.areaId,area);assert.ok(row.sourceIds.includes(source));assert.equal(row.proposedClassification,'mandatory');
   assert.equal(plan.find(x=>x.id===row.id).note,row.note);
   if(row.id==='victory-road-ascent'){assert.match(q.checkpoint.steps[i+2],/upper Pokemon League exit.*optional Surf and Strength/);continue;}
   assert.equal(q.checkpoint.steps[i+2],row.note.replace(/ Original-map reference only; exact walking tiles and current access unverified\.$/,''));
  }
 }
 assert.match(P.reference('kanto:victory-road').checkpoint.steps[2],/east onto the white floor switch/);
 assert.match(P.reference('hoenn:victory-road').checkpoint.steps[1],/Flash is helpful but optional/);
 assert.match(P.reference('sinnoh:victory-road').checkpoint.steps.at(-1),/Route 224.*postgame/);
 assert.match(P.reference('unova:victory-road').checkpoint.steps[1],/one-way/);
 assert.equal(P.reference('unova:victory-road').checkpoint.steps.filter(s=>s.includes('far-left cave')).length,1);
});

test('canonical phase reuse fails closed on ambiguous identity, wrong area, missing source or optional record',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync(require.resolve('../v5-puzzle-references.js'),'utf8');
 for(const alter of [
  (pack,row)=>pack.storyReviewCandidates.push({...row}),
  (pack,row)=>row.areaId='johto:victory-road',
  (pack,row)=>row.sourceIds=[],
  (pack,row)=>row.proposedClassification='optional',
  pack=>delete pack.sources.playthrough
 ]){
  const pack=structuredClone(require('../reference/challenge-reference.json')),row=pack.storyReviewCandidates.find(x=>x.id==='victory-road-first-ladder');alter(pack,row);
  const ctx={V5ChallengeReference:pack,V5PuzzleWalkthroughUI:{}};vm.runInNewContext(source,ctx);
  const q=ctx.V5PuzzleReferences.reference('kanto:victory-road');
  assert.equal(q.checkpoint.steps.length,3);assert.equal(q.guides.some(g=>g.phase==='story'),false);assert.equal(q.routable,false);
 }
});

test('four late story Wiki routes reuse canonical phases and keep acquisitions, visits and story gates separate',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js'),all=[...ref.objectives,...ref.storyReviewCandidates];
 const plans=[
  ['kanto:silph-co','playthrough',['silph-card-panel-out','silph-card-panel-back','silph-card-key','silph-card-exit-panel','silph-card-return-panel','silph-rival-panel','silph-gary','silph-boardroom-panel','silph-giovanni']],
  ['johto:goldenrod-radio-tower','playthrough',['johto-radio-first-up-1','johto-radio-first-up-2','johto-radio-first-up-3','johto-radio-first-up-4','radio-petrel','johto-basement-key','johto-radio-return-up-1','johto-radio-return-up-2','johto-radio-return-east','johto-radio-proton','johto-radio-east-up-5','johto-radio-ariana','radio-archer','johto-rainbow-wing']],
  ['hoenn:sky-pillar','playthrough',['sky-pillar-exit-cave','sky-pillar-enter-tower','sky-pillar-up-1f','sky-pillar-up-2f','sky-pillar-first-up-3f','sky-pillar-drop-4f','sky-pillar-second-up-3f','sky-pillar-up-4f','sky-pillar-up-5f','sky-pillar-rayquaza']],
  ['unova:n-s-castle','unova-guide',['castle-main-entrance','castle-main-stair-1','castle-main-stair-2','castle-main-stair-3','castle-throne-door','n-castle-story-zekrom','castle-n-battle','castle-ghetsis-battle']]
 ];
 for(const [area,source,ids] of plans){
  const route=require('../routes/'+area.replace(':','-')+'.json'),q=P.reference(area),plan=C.storyReferencePlan(route.region,[route]),steps=q.checkpoint.steps;
  assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);assert.deepEqual(q.checkpoint.landmarks,[]);
  assert.ok(q.guides.some(g=>g.phase==='story'&&g.url===ref.sources[source].url));
  let last=-1;
  for(const id of ids){
   const row=all.find(x=>x.id===id);assert.equal(row.areaId,area);
   assert.ok(row.sourceIds.includes(id==='n-castle-story-zekrom'?'unova-farm-walkthrough-2022':source));
   assert.equal(row.classification==='unknown'?row.proposedClassification:row.classification,'mandatory');
   assert.ok(plan.find(x=>x.id===id).note.includes(row.note));
   const note=row.note.replace(/ Original-map reference only; exact walking tiles and current access unverified\.$/,'');
   const expected=id==='n-castle-story-zekrom'?note.slice(note.indexOf('Catch Zekrom in N’s Castle')):note;
   const index=steps.indexOf(expected);assert.ok(index>last,id);last=index;
  }
 }
 const silph=P.reference('kanto:silph-co').checkpoint.steps.join(' ');
 assert.match(silph,/5F.*9F.*5F corridor.*Card Key.*3F.*7F.*Lapras.*11F.*Giovanni.*Optional: After defeating Giovanni.*Master Ball.*Optional healing/);
 const radio=P.reference('johto:goldenrod-radio-tower').checkpoint.steps.join(' ');
 assert.match(radio,/Petrel.*Basement Key.*Leave the tower.*Goldenrod Tunnel.*Card Key before returning.*return visit.*Open the shutter.*Proton.*Ariana.*Archer.*Rainbow Wing/);
 const sky=P.reference('hoenn:sky-pillar').checkpoint.steps.join(' ');
 assert.match(sky,/not the later Mach Bike puzzle.*Wallace.*northeast staircase.*west side.*eastern staircase.*cracked tile.*isolated part of 3F.*middle staircase.*northwest stairs.*roof.*Rayquaza story scene.*not record a permanent capture/);
 const castle=P.reference('unova:n-s-castle');
 assert.match(castle.checkpoint.limit,/consecutive initial Elite Four attempt/);
 assert.match(castle.checkpoint.steps.join(' '),/Optional collect-everything sweep.*Rare Candy.*Enter the throne-room door.*Catch Zekrom.*Master Balls cannot be used.*cannot keep it.*Defeat N.*Defeat Ghetsis.*Looker.*no extra battle.*six-sage hunt afterward is optional/);
 assert.ok(castle.guides.some(g=>g.phase==='story'&&g.url===ref.sources['unova-farm-walkthrough-2022'].url));
 assert.equal(all.find(x=>x.id==='kanto-silph-master-ball').proposedClassification,'optional');
 assert.equal(all.find(x=>x.id==='n-castle-story-zekrom').kind,'temporary-capture');
});

test('late canonical phase source or classification mismatch fails closed without exposing a partial route',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync(require.resolve('../v5-puzzle-references.js'),'utf8');
 for(const [area,id,alter] of [
  ['unova:n-s-castle','n-castle-story-zekrom',r=>r.sourceIds=['unova-guide']],
  ['unova:n-s-castle','n-castle-story-zekrom',r=>r.classification='optional'],
  ['unova:n-s-castle','n-castle-story-zekrom',r=>r.note='Capture Zekrom.'],
  ['hoenn:sky-pillar','sky-pillar-drop-4f',r=>r.kind='choose-one'],
  ['kanto:silph-co','silph-card-key',(r,pack)=>pack.storyReviewCandidates.push({...r})],
  ['johto:goldenrod-radio-tower','johto-radio-return-east',r=>r.areaId='johto:goldenrod-tunnel']
 ]){
  const pack=structuredClone(require('../reference/challenge-reference.json'));
  const row=[...pack.objectives,...pack.storyReviewCandidates].find(x=>x.id===id);alter(row,pack);
  const ctx={V5ChallengeReference:pack,V5PuzzleWalkthroughUI:{}};vm.runInNewContext(source,ctx);
  const q=ctx.V5PuzzleReferences.reference(area);
  assert.equal(q.guides.some(g=>g.phase==='story'),false);assert.equal(q.routable,false);
  if(area==='unova:n-s-castle'||area==='hoenn:sky-pillar')assert.equal(q.checkpoint,null);
 }
});

test('Bell Tower and both Galactic buildings share 33 ordered Guide phases without merging visits or rewards',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js'),all=[...ref.objectives,...ref.storyReviewCandidates];
 const groups=[
  ['johto:bell-tower','playthrough',['bell-tower-up-1f','bell-tower-up-2f','bell-tower-up-3f','bell-tower-up-4f','bell-tower-up-5f','bell-tower-up-6f','bell-tower-up-7f','bell-tower-8f-south-panel','bell-tower-9f-west-panel','bell-tower-8f-central-panel','bell-tower-up-9f','bell-tower-up-10f','bell-tower-ho-oh']],
  ['sinnoh:galactic-warehouse','sinnoh-multi-region-guide',['warehouse-east-stairs','warehouse-up-b1f','warehouse-west-panel','warehouse-next-panel','warehouse-up-1f','warehouse-2f-west-panel','warehouse-down-2f','warehouse-down-to-key','sinnoh-galactic-key']],
  ['sinnoh:team-galactic-hq','sinnoh-multi-region-guide',['hq-enter-2f','hq-meeting-panel','sinnoh-hq-looker','hq-hall-west-panel','hq-rest-room-stairs','hq-3f-west-panel','hq-cyrus-stairs','sinnoh-hq-cyrus','hq-lab-panel','hq-control-room-door','sinnoh-hq-saturn']]
 ];
 for(const [area,source,ids] of groups){
  const route=require('../routes/'+area.replace(':','-')+'.json'),q=P.reference(area),plan=C.storyReferencePlan(route.region,[route]),steps=q.checkpoint.steps;
  assert.equal(q.routable,false);assert.equal(q.checkpoint.gameplayVerified,false);assert.deepEqual(q.checkpoint.landmarks,[]);
  assert.ok(q.guides.some(g=>g.phase==='story'&&g.url===ref.sources[source].url));
  let last=-1;
  for(const id of ids){
   const row=all.find(x=>x.id===id);assert.equal(row.areaId,area);assert.ok(row.sourceIds.includes(source));
   assert.equal(row.classification==='unknown'?row.proposedClassification:row.classification,'mandatory');
   assert.ok(plan.find(x=>x.id===id).note.includes(row.note));
   const index=steps.indexOf(row.note);assert.ok(index>last,id);last=index;
  }
  for(let i=1;i<ids.length;i++)assert.ok(ref.storySequence.some(x=>x.before===ids[i-1]&&x.after===ids[i]),ids[i]);
 }
 const bell=P.reference('johto:bell-tower').checkpoint.steps.join(' ');
 assert.match(bell,/Bellchime Trail.*Clear Bell\/Rainbow Wing.*northwest ladder.*southern ladder.*northeast ladder.*optional item detours.*southwest ladder.*southward path.*northern 9F platform.*different part of 8F.*central 9F ladder platform.*rooftop ladder.*complete two-phase Ho-Oh story boss battle.*single phase, capture or ordinary encounter does not establish completion/);
 const warehouse=P.reference('sinnoh:galactic-warehouse').checkpoint.steps.join(' ');
 assert.match(warehouse,/Storage Key scene.*not the earlier HM Fly pickup.*descend to B2F.*far eastern stairs.*left of the two panels.*western panel rather than the optional stairs.*Head west.*reach the Galactic Key.*Confirm actual receipt separately from arrival.*Return to Veilstone.*separate Team Galactic HQ entrance/);
 const hq=P.reference('sinnoh:team-galactic-hq').checkpoint.steps;
 assert.match(hq.join(' '),/unlock the security gate.*television room.*Looker’s story scene.*westward exit panel toward the rest room.*north stairs.*western of the three clustered panels.*Cyrus’s office.*defeat him and receive the Master Ball.*northeast warp panel.*control-room entrance.*Saturn’s battle and the release switch are the following step.*defeat Saturn and press the release switch.*Confirm both/);
 const approach=all.find(r=>r.id==='hq-control-room-door'),release=all.find(r=>r.id==='sinnoh-hq-saturn');
 assert.doesNotMatch(approach.note,/defeat Saturn|operate the release switch/i);
 assert.match(release.note,/defeat Saturn and press the release switch/);
 assert.deepEqual(all.find(r=>r.id==='sinnoh-galactic-key').targets,[['items','galactic-key']]);
 assert.deepEqual(all.find(r=>r.id==='bell-tower-ho-oh').targets,[['trainers','npc:johto:bell-tower:roof-ho-oh-boss-encounter']]);
 for(const [before,after] of [['sinnoh-hq-storage-key','warehouse-east-stairs'],['sinnoh-galactic-key','hq-enter-2f'],['sinnoh-hq-saturn','veilstone-hq-resolution'],['ecruteak-clear-bell','bell-tower-up-1f'],['bell-tower-ho-oh','johto-tohjo-cross']])assert.ok(ref.storySequence.some(x=>x.before===before&&x.after===after),before);
});
test('Bell Tower and Galactic route references fail closed on malformed phase or cross-area prerequisite',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync(require.resolve('../v5-puzzle-references.js'),'utf8');
 for(const [area,id,alter] of [
  ['johto:bell-tower','bell-tower-ho-oh',r=>r.proposedClassification='optional'],
  ['sinnoh:galactic-warehouse','warehouse-west-panel',(r,pack)=>pack.storyReviewCandidates.push({...r})],
  ['sinnoh:galactic-warehouse','sinnoh-hq-storage-key',r=>r.areaId='sinnoh:galactic-warehouse'],
  ['sinnoh:galactic-warehouse','sinnoh-hq-storage-key',r=>r.classification='optional'],
  ['sinnoh:team-galactic-hq','hq-control-room-door',r=>r.sourceIds=[]]
 ]){
  const pack=structuredClone(require('../reference/challenge-reference.json'));
  const row=[...pack.objectives,...pack.storyReviewCandidates].find(x=>x.id===id);alter(row,pack);
  const ctx={V5ChallengeReference:pack,V5PuzzleWalkthroughUI:{}};vm.runInNewContext(source,ctx);
  const q=ctx.V5PuzzleReferences.reference(area);assert.equal(q.guides.some(g=>g.phase==='story'),false);assert.equal(q.routable,false);
  if(area==='johto:bell-tower')assert.equal(q.checkpoint.steps.length,3);else assert.equal(q.checkpoint,null);
 }
});

test('Hoenn hideouts and Seafloor Cavern reuse 22 ordered source-linked Guide phases with distinct prerequisites and boss battles',()=>{
 const ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js'),all=[...ref.objectives,...ref.storyReviewCandidates];
 const groups=[
  ['hoenn:magma-hideout',['magma-hideout-first-door','magma-hideout-second-door','magma-hideout-maxie-door','hoenn-magma-approach','magma-maxie']],
  ['hoenn:aqua-hideout',['aqua-hideout-down-1f','aqua-hideout-left-panel','aqua-hideout-southeast-panel','aqua-hideout-down-central','aqua-hideout-northeast-panel','aqua-hideout-up-west','aqua-hideout-down-west','aqua-hideout-dock-panel','hoenn-aqua-approach','aqua-matt']],
  ['hoenn:seafloor-cavern',['seafloor-enter-room1','seafloor-rock-smash-room1','seafloor-strength-room2','seafloor-current-room6','seafloor-north-room3','hoenn-seafloor-approach','seafloor-archie']]
 ];
 const source='hoenn-multi-region-guide',get=id=>all.find(x=>x.id===id),note=id=>get(id).note;
 for(const [area,ids] of groups){
  const route=require('../routes/'+area.replace(':','-')+'.json'),q=P.reference(area),plan=C.storyReferencePlan(route.region,[route]),steps=q.checkpoint.steps;
  assert.equal(q.routable,false);assert.equal(q.solutionVerified,false);assert.equal(q.checkpoint.gameplayVerified,false);assert.deepEqual(q.checkpoint.landmarks,[]);
  assert.ok(q.guides.some(g=>g.phase==='story'&&g.url===ref.sources[source].url));
  let last=-1;
  for(const id of ids){
   const r=get(id);assert.equal(r.areaId,area);assert.ok(r.sourceIds.includes(source));
   assert.equal(r.classification==='unknown'?r.proposedClassification:r.classification,'mandatory');
   assert.ok(plan.find(x=>x.id===id).note.includes(r.note));
   const index=steps.indexOf(r.note);assert.ok(index>last,id);assert.equal(steps.filter(x=>x===r.note).length,1,id);last=index;
  }
  for(let i=1;i<ids.length;i++)assert.ok(ref.storySequence.some(x=>x.before===ids[i-1]&&x.after===ids[i]),ids[i]);
  assert.equal(get(ids.at(-1)).kind,'battle');assert.equal(get(ids.at(-1)).targets[0][0],'trainers');
  for(const id of ids.slice(0,-1)){assert.equal(get(id).kind,'story-action');assert.deepEqual(get(id).targets,[]);}
 }
 const magma=P.reference('hoenn:magma-hideout').checkpoint.steps;
 assert.equal(magma[0],note('pyre-magma-emblem'));assert.equal(magma.at(-1),note('hoenn-slateport-theft'));
 assert.match(magma.join(' '),/Magma Emblem.*Jagged Pass.*Strength.*southeast doorway.*southern doorway.*southwest route.*confirm reaching Maxie/);
 assert.match(note('hoenn-magma-approach'),/confirm reaching Maxie.*following battle step.*optional trainers/);
 const aqua=P.reference('hoenn:aqua-hideout').checkpoint.steps;
 assert.equal(aqua[0],note('hoenn-slateport-theft'));assert.match(aqua[0],/distinct from the initial museum delivery/);
 assert.match(aqua.join(' '),/northeast staircase.*western of the two nearby warp panels.*southeast panel.*separate Master Ball detour.*nearby stairs.*northeastern panel.*climb the staircase.*next staircase.*dock.*Matt farther west.*separately from the following battle.*Defeat Matt to clear the Wailmer obstruction/);
 const sea=P.reference('hoenn:seafloor-cavern').checkpoint;
 assert.equal(sea.steps[0],note('hoenn-space-center'));assert.equal(sea.steps[1],note('mossdeep-dive'));
 assert.match(sea.steps[1],/Later visit after the Space Center battle/);
 assert.match(sea.steps.join(' '),/Strength and Rock Smash.*Surf and Dive.*Route 128.*blocking rock.*northwest doorway.*eastward channel twice.*westward channel.*Room 8.*outer boulders.*final doorway.*Defeat Archie/);
 assert.match(sea.limit,/No catch objective is attached.*Exact boulder pushes.*unverified/);
 assert.deepEqual(get('magma-maxie').targets,[['trainers','npc:hoenn:magma-hideout:maxie-18']]);assert.deepEqual(get('aqua-matt').targets,[['trainers','npc:hoenn:aqua-hideout:aqua-admin-matt-9']]);assert.deepEqual(get('seafloor-archie').targets,[['trainers','npc:hoenn:seafloor-cavern:aqua-admin-archie-deepest-room']]);
 for(const [before,after] of [['hoenn-pyre-aqua','pyre-magma-emblem'],['pyre-magma-emblem','magma-hideout-first-door'],['magma-maxie','hoenn-slateport-theft'],['hoenn-slateport-theft','aqua-hideout-down-1f'],['hoenn-space-center','mossdeep-dive'],['mossdeep-dive','seafloor-enter-room1'],['seafloor-archie','hoenn-pacifidlog-center']])assert.ok(ref.storySequence.some(x=>x.before===before&&x.after===after),before);
});

test('Hoenn hideout and cavern Wiki references fail closed when a unique phase or cross-area prerequisite is malformed',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync(require.resolve('../v5-puzzle-references.js'),'utf8');
 for(const [area,id,alter] of [
  ['hoenn:magma-hideout','magma-hideout-first-door',(r,pack)=>pack.storyReviewCandidates.push({...r})],
  ['hoenn:magma-hideout','pyre-magma-emblem',r=>r.areaId='hoenn:magma-hideout'],
  ['hoenn:magma-hideout','magma-maxie',r=>r.classification='optional'],
  ['hoenn:aqua-hideout','hoenn-slateport-theft',r=>r.kind='collect'],
  ['hoenn:aqua-hideout','aqua-hideout-left-panel',r=>r.sourceIds=[]],
  ['hoenn:seafloor-cavern','mossdeep-dive',r=>r.proposedClassification='optional'],
  ['hoenn:seafloor-cavern','seafloor-current-room6',r=>r.note='']
 ]){
  const pack=structuredClone(require('../reference/challenge-reference.json'));
  const row=[...pack.objectives,...pack.storyReviewCandidates].find(x=>x.id===id);alter(row,pack);
  const ctx={V5ChallengeReference:pack,V5PuzzleWalkthroughUI:{}};vm.runInNewContext(source,ctx);
  const q=ctx.V5PuzzleReferences.reference(area);assert.equal(q.guides.some(g=>g.phase==='story'),false);assert.equal(q.routable,false);
  if(area==='hoenn:seafloor-cavern')assert.equal(q.checkpoint.steps.length,3);else assert.equal(q.checkpoint,null);
 }
});
