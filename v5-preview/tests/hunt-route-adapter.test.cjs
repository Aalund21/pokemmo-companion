const test=require('node:test'),assert=require('node:assert/strict'),R=require('../v5-hunt-route-adapter.js'),T=require('../v5-tile-path.js'),A=require('../v5-route-alternatives.js');
const now=300000,profile={id:'character',progressRevision:'p1'},location={region:'Unova',areaId:'dest',gridId:'public-grid',revision:'public1',floor:'surface',col:11,row:20,channel:1};
const hunt={id:'swarm1',kind:'Swarm',reviewStatus:'accepted',windowVerified:true,scopeVerified:true,scopeVersion:'s1',scope:'shared',status:'independently-reported',firstSeenAt:1000,lastAt:now-1000,activeUntil:now+120000,location};
const personal={profileId:profile.id,progressRevision:profile.progressRevision,huntId:hunt.id,scope:hunt.scope,scopeVersion:hunt.scopeVersion,state:'remaining',checkedAt:now};
const access={...personal,reviewStatus:'accepted',available:true,opportunityAvailable:true,location};
const mk=id=>({id,region:'Unova',floor:id,tileGrid:{...T.create(2,1),revision:'1',cells:['walk','walk'],portals:[{col:0,row:0,kind:'Stairs',label:'west'},{col:1,row:0,kind:'Stairs',label:'east'}]}});
const a=mk('a'),b=mk('b'),c=mk('c'),d=mk('d'),maps=[a,b,c,d],pt=(m,col)=>({mapId:m.id,col,row:0});
const link=(x,y,requires=[])=>({from:T.portalRef(x,pt(x,1)),to:T.portalRef(y,pt(y,0)),requires});
const links=[link(a,d,['Surf']),link(a,b),link(b,c),link(c,d)];
const context={strict:true,fieldAbilities:T.fieldAbilities,status:[{region:'Unova',ability:'Surf',available:false,missing:['Not acquired']}],references:[{region:'Unova',ability:'Surf',location:'Test source',status:'candidate'}]};
const snapshot={profileId:profile.id,progressRevision:profile.progressRevision,revision:'snapshot1',reviewStatus:'accepted',checkedAt:now,maps,links,context,position:{...pt(a,0),revision:'1',channel:1,checkedAt:now}};
const binding={profileId:profile.id,snapshotRevision:snapshot.revision,reviewStatus:'accepted',region:location.region,areaId:location.areaId,gridId:location.gridId,gridRevision:location.revision,floor:location.floor,mapId:d.id,localRevision:'1',offsetCol:10,offsetRow:20};
const found=A.crossMaps(maps,links,pt(a,0),pt(d,1),T,context,{},now);
const timing={pathKey:found.available[0].id,routeId:'detour',profileId:profile.id,snapshotRevision:snapshot.revision,progressRevision:profile.progressRevision,huntId:hunt.id,reviewStatus:'accepted',checkedAt:now,destination:location,travelSeconds:30};
const run=(s=snapshot,bs=[binding],ts=[timing],h=hunt,p=personal,ac=access)=>R.plan(profile,h,p,ac,s,bs,ts,now);
test('real cross-map solver retains unlocked detour and explains locked Surf shortcut',()=>{
 const r=run();
 assert.equal(r.recommendations.length,1);assert.equal(r.recommendations[0].routeId,'detour');assert.equal(r.available[0].crossings.length,3);
 assert.equal(r.locked[0].crossings.length,1);assert.equal(r.locked[0].missing[0].requirement,'Surf');assert.equal(r.locked[0].missing[0].guidance.location,'Test source');
 assert.equal(r.recommendations[0].guaranteed,false);assert.equal(Object.hasOwn(r.recommendations[0],'steps'),false);
});
test('unmeasured, ambiguous, stale and too-late timing never becomes a recommendation',()=>{
 for(const ts of [[],[timing,timing],[{...timing,checkedAt:now-1001}],[{...timing,pathKey:'wrong'}],[{...timing,snapshotRevision:'old'}]]){
  const r=run(snapshot,[binding],ts);assert.equal(r.recommendations.length,0);assert.equal(r.untimed.length,1);
 }
 const late=run(snapshot,[binding],[{...timing,travelSeconds:60}]);assert.equal(late.recommendations.length,0);assert.equal(late.tooLate.length,1);
});
test('map revisions, exact offsets, channel and character progress fail closed',()=>{
 for(const bs of [[],[binding,binding],[{...binding,localRevision:'old'}],[{...binding,offsetCol:50}],[{...binding,profileId:'other'}]])assert.equal(run(snapshot,bs).recommendations.length,0);
 for(const s of [{...snapshot,progressRevision:'old'},{...snapshot,context:{...context,strict:false}},{...snapshot,position:{...snapshot.position,revision:'old'}},{...snapshot,position:{...snapshot.position,channel:5}}])assert.equal(run(s).recommendations.length,0);
 assert.equal(run(snapshot,[binding],[timing],{...hunt,endedAt:now-1}).recommendations.length,0);
 assert.equal(run(snapshot,[binding],[timing],hunt,{...personal,waitForNext:true}).recommendations.length,0);
 assert.equal(run(snapshot,[binding],[timing],hunt,personal,{...access,available:false}).recommendations.length,0);
});
test('unknown terrain and missing portals are not replaced by guessed paths',()=>{
 const s={...snapshot,maps:maps.map(m=>m.id===d.id?{...m,tileGrid:{...m.tileGrid,cells:['unknown','walk']}}:m)};
 const r=run(s);assert.equal(r.recommendations.length,0);assert.equal(r.available.length,0);assert.equal(r.locked.length,0);
 assert.equal(run({...snapshot,links:[]}).recommendations.length,0);
});
