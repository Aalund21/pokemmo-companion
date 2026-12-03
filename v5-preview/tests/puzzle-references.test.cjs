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
 assert.equal(P.reference('sinnoh:distortion-world').checkpoint,null);
 assert.equal(P.reference('hoenn:sky-pillar').checkpoint,null);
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
 for(const id of ['sinnoh:turnback-cave','unova:chargestone-cave','sinnoh:hearthome-city','hoenn:mauville-city'])assert.equal(P.reference(id).checkpoint,null);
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
 for(const id of ['sinnoh:snowpoint-city','sinnoh:pastoria-city','unova:castelia-city'])assert.equal(P.reference(id).checkpoint,null);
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
