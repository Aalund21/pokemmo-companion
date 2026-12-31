'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),{cases,fixture,release}=require('./regional-departure-origin-fixtures.cjs');
for(const c of cases){
 test(c.area+' retains the exact prior reviewed story floor only if no verified exit chain',async()=>{
  const f=fixture(c),args={...f,region:c.code},result=await V.verifyRegionalDepartureOrigin(args);
  assert(result,c.area);assert.equal(result.section,c.source);assert.equal(result.roomOnly,!!c.roomOnly);
  if(!c.roomOnly){assert.equal(result.key,f.obj[0].key);assert.equal(result.x,f.obj[0].x);}
  else assert.equal(result.key,undefined,'group scene cannot imply one beast’s tile');
  for(const patch of [{hasPrior:false},{exitRelease:'b'.repeat(64)},{lookupOnly:true},{portalJourney:{release,from:c.source}},{priorDropArrival:{release}},{originArea:'wrong'}])assert.equal(await V.verifyRegionalDepartureOrigin({...args,targets:{...f.targets,...patch}}),null);
  assert.equal(await V.verifyRegionalDepartureOrigin({...args,targets:{...f.targets,prior:{...f.prior,id:'other'}}}),null);
  const s=f.sections[c.source],marker=s.markers[0];s.markers.push({...marker});assert.equal(await V.verifyRegionalDepartureOrigin(args),null);s.markers.pop();
  s.complete_terrain=false;assert.equal(await V.verifyRegionalDepartureOrigin(args),null);s.complete_terrain=true;
  s.cells=[];assert.equal(await V.verifyRegionalDepartureOrigin(args),null);
 });
}
test('unreviewed or scripted teleport departures cannot reuse the regional previous floor fallback',async()=>{
 const c=cases[0],f=fixture(c);
 for(const patch of [{area:'Pokémon Tower',id:'handoff:kanto:lavender-town',region:'Kanto'},{id:'other'},{referenceMapOnly:true,directHandoff:false}])assert.equal(await V.verifyRegionalDepartureOrigin({...f,region:c.code,targets:{...f.targets,goal:{...f.goal,...patch}}}),null);
});
