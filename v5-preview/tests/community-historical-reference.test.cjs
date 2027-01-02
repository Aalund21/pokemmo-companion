const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-community-historical-reference.js');
test('Alpha reference is location-specific, not a current sighting or predicted rotation',()=>{a.equal(R.alpha.length,278);a.equal(R.searchAlpha('Spinda').length,3);a.equal(R.searchAlpha('Desert Underpass').length,2);a.ok(R.alpha.every(x=>x.live===false));a.equal(new Set(R.alpha.map(x=>[x.region,x.zone,x.subzone,x.species].join('|'))).size,278);a.equal(R.alpha.find(x=>x.species==='Lairon').access,'Mach Bike required; Flash recommended')});
test('Historical payout lookup matches full region, area and trainer identity only',()=>{a.equal(R.payouts.length,24);const p=R.payoutReference({region:'Unova',location:'Route 8',name:'Pokémon Ranger Lewis'});a.equal(p.base,2856);a.equal(p.observedEarnings,false);a.equal(p.verified,false);a.equal(R.payoutReference({region:'Kanto',location:'Route 8',name:'Pokémon Ranger Lewis'}),null);a.equal(R.payoutReference({region:'Unova',location:'Route 7',name:'Pokémon Ranger Lewis'}),null);a.equal(R.payoutReference({region:'Unova',location:'Route 8',name:'Lewis'}),null)});

test('expanded source regions keep discrepant labels and distinct local movesets',()=>{a.deepEqual(Object.fromEntries(['Hoenn','Johto','Kanto','Sinnoh','Unova'].map(r=>[r,R.searchAlpha(r).length])),{"Hoenn":56,"Johto":50,"Kanto":58,"Sinnoh":57,"Unova":57});a.equal(R.searchAlpha('Electivire').find(x=>x.region==='Johto').locationConflict,true);a.equal(R.alpha.find(x=>x.species==='Rhydon').region,'Sinnoh');a.equal(R.alpha.find(x=>x.species==='Rhydon').locationConflict,true);a.equal(R.alpha.find(x=>x.species==='Arcanine'&&x.zone==='Route 7').hiddenAbility,null);a.ok(R.alpha.every(x=>x.live===false));});
test('All Alpha references are historical reported sightings, not dated individual events',()=>{a.ok(R.alpha.every(x=>x.evidenceKind==='historical-reported-sighting'&&x.observedAt===null&&x.spawnCount===null&&x.live===false&&x.currentVerified===false));a.equal(R.alpha.find(x=>x.sourceRow===292).locationConflict,true);a.equal(R.alpha.find(x=>x.sourceRow===251).region,'Hoenn');a.equal(R.alpha.find(x=>x.sourceRow===296).listedGenderRatio,'100% Female');a.equal(R.alpha.find(x=>x.sourceRow===271).listedGenderRatio,null);a.equal(R.alpha.find(x=>x.sourceRow===188).species,'Yanma');a.equal(R.alpha.find(x=>x.sourceRow===188).locationConflict,true);});
test('payout source progression is unknown, not a maximum or confirmed earnings',()=>{a.ok(R.payouts.every(x=>x.progressionScale==='unknown'&&x.badges===null&&x.regionsCleared===null&&x.leaguesCleared===null&&x.maximumPayoutVerified===false))});
test('historical Alpha area index uses unique same-region exact names and does not collapse subzones into parent routes',()=>{const routes=[{id:'unova:route-8',region:'Unova',name:'Route 8'},{id:'unova:moor-of-icirrus',region:'Unova',name:'Moor of Icirrus'},{id:'kanto:route-8',region:'Kanto',name:'Route 8'}];const q=R.alphaAreaIndex(routes);a.deepEqual(q.byArea.get('unova:route-8').map(x=>x.row.species),['Jynx']);a.deepEqual(q.byArea.get('unova:moor-of-icirrus').map(x=>x.row.species),['Piloswine']);a.deepEqual(q.byArea.get('kanto:route-8').map(x=>x.row.species),['Arcanine']);const row=R.alpha.find(x=>x.sourceRow===297);a.equal(R.resolveAlphaArea(row,routes.filter(x=>x.id!=='unova:moor-of-icirrus')).areaId,null);a.equal(R.resolveAlphaArea(R.alpha.find(x=>x.locationConflict),routes).status,'source-conflict');a.equal(R.resolveAlphaArea(row,[...routes,{...routes[1],id:'duplicate'}]).status,'ambiguous-area');a.ok([...q.byArea.values()].flat().every(x=>!x.link.positionVerified&&!x.link.navigationVerified));a.equal(q.matched+q.unresolved.length,R.alpha.length)});

test('historical Alpha search accepts reordered terms and exact route numbers',()=>{
 for(const query of ['Jynx Route 8','Route 8 Jynx','Unova Jynx'])a.deepEqual(R.searchAlpha(query).map(x=>x.sourceRow),[296]);
 a.equal(R.searchAlpha('Route 18 Jynx').length,0);
 a.deepEqual(R.searchAlpha('Moor of Icirrus Piloswine').map(x=>x.sourceRow),[297]);
});
test('fresh index remains identical to direct resolution for each current catalog row',()=>{
 const fs=require('node:fs'),path=require('node:path'),text=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(text.slice(text.indexOf('['),text.lastIndexOf(']')+1));
 const index=R.alphaAreaIndex(routes),map=new Map([...index.byArea.values()].flat().concat(index.unresolved).map(x=>[x.row,x.link]));
 a.equal(map.size,R.alpha.length);
 for(const row of R.alpha)a.deepEqual(map.get(row),R.resolveAlphaArea(row,routes));
 a.equal(index.matched,268);a.equal(index.unresolved.length,10);
 a.ok(R.alpha.every(x=>x.live===false&&x.observedAt===null&&x.currentVerified===false));
});

test('four exact historical subzone aliases preserve destination, separate Guidance Chamber and reject conflicts',()=>{
 const rows=[['Pidgeotto','Lighthouse','johto:glitter-lighthouse','Johto','Glitter Lighthouse'],['Chansey','3 Isle Port','kanto:three-isle-port','Kanto','Three Isle Port'],['Ditto','P2 Lab','unova:p2-laboratory','Unova','P2 Laboratory'],['Lucario','Guidance Chamber','unova:mistralton-cave','Unova','Mistralton Cave','Guidance Chamber']];
 const routes=rows.map(([,,id,region,name])=>({id,region,name}));
 for(const [species,subzone,id,region,name,mapArea] of rows){
  const row=R.alpha.find(x=>x.species===species&&x.subzone===subzone&&x.region===region);
  const link=R.resolveAlphaArea(row,routes);a.equal(link.areaId,id);a.equal(link.area,name);a.equal(link.mapArea,mapArea);a.equal(link.positionVerified,false);a.equal(link.navigationVerified,false);
  a.equal(R.resolveAlphaArea(row,[...routes,{id:'duplicate',region,name}]).areaId,null);
 }
 a.equal(R.resolveAlphaArea(R.alpha.find(x=>x.locationConflict),routes).status,'source-conflict');
});

test('historical directions preserve exact maps for all 268 matched rows and reject conflicting identities',()=>{
 const routes=JSON.parse(require('node:fs').readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const destinations=R.alpha.map(row=>R.historicalDestination(row,routes));
 a.equal(destinations.filter(Boolean).length,268);a.equal(destinations.filter(x=>!x).length,10);
 for(const target of destinations.filter(Boolean)){
  a.deepEqual(R.historicalDestination(target.historicalKey,routes),target);
  a.equal(target.positionVerified,false);a.equal(target.navigationVerified,false);a.equal(target.observedAt,undefined);a.equal(target.expiresAt,undefined);
 }
 const chamber=destinations.find(x=>x?.mapArea==='Guidance Chamber');a.equal(chamber.area,'Mistralton Cave');a.equal(chamber.species,'Lucario');
 a.equal(R.historicalDestination(chamber.historicalKey,[...routes,{id:chamber.id,region:'Unova',name:'Conflicting ID'}]),null);
 a.equal(R.historicalDestination(chamber.historicalKey,routes.map(r=>r.id===chamber.id?{...r,referenceOnly:true}:r)),null);
 a.equal(R.historicalDestination(chamber.historicalKey,routes.filter(r=>r.id!==chamber.id)),null);
 a.equal(R.historicalDestination('nonexistent',routes),null);
 a.equal(R.historicalDestination({...R.alpha[0]},routes),null);
});
