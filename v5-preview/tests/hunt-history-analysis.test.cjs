const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-hunt-history-analysis.js');
const now=200000000,location={region:'Unova',areaId:'unova:route-1',gridId:'grid1',revision:'rev1',floor:'surface',col:4,row:5,channel:1};
const registry=[{approved:true,id:'grid1',revision:'rev1',areaId:location.areaId,region:location.region,floor:location.floor,cols:20,rows:20}];
const record=(n,p={})=>({id:'hunt'+n,occurrenceKey:'occ'+n,kind:'Alpha',speciesId:25,rulesVersion:'rules1',scope:'shared',scopeVersion:'scope1',scopeVerified:true,reviewStatus:'accepted',occurrenceVerified:true,windowVerified:true,firstSeenAt:now-1000000+n*1000,activeUntil:now-500000+n*1000,location,...p});
test('canonical history deduplicates aliases across reviewed shared channels without mixing rules',()=>{
 const first=record(1),alias={...first,id:'alias',location:{...location,channel:4}},second=record(2),third=record(3,{rulesVersion:'rules2'});
 const h=A.canonicalHistory([first,alias,second,third],registry,now);
 assert.equal(h.rows.length,3);assert.equal(h.conflicts,0);
 const a=A.historicalLocations(h,{kind:'Alpha',speciesId:25},now);
 assert.equal(a.totalReviewedOccurrences,3);assert.equal(a.locations.length,2);assert.equal(a.locations[0].occurrences,2);assert.equal(a.prediction,false);
 assert.equal(A.historicalLocations(h,{rulesVersion:'rules2'},now).totalReviewedOccurrences,1);
});
test('unreviewed, future, ambiguous and conflicting history does not count',()=>{
 const a=record(1),conflict={...a,id:'alias',location:{...location,col:8}};
 const h=A.canonicalHistory([a,conflict,record(2,{reviewStatus:'pending'}),record(3,{activeUntil:now+1}),record(4,{location:{...location,row:999}}),record(5,{scopeVerified:false}),record(6)],registry,now);
 assert.equal(h.rows.length,1);assert.equal(h.conflicts,1);assert.equal(h.rejected,4);
 assert.equal(A.canonicalHistory([record(1)],registry.concat(registry),now).rows.length,0);
 const c=A.canonicalHistory([record(1),record(2,{id:'hunt1'})],registry,now);assert.equal(c.rows.length,0);
});
test('only fresh accessible verified routes for the same character enter optional scouting comparisons',()=>{
 const h=A.canonicalHistory([record(1),record(2),record(3,{location:{...location,col:8}})],registry,now),a=A.historicalLocations(h,{},now);
 const routes=a.locations.map((x,i)=>({locationKey:x.key,profileId:'character',reviewStatus:'accepted',accessible:true,pathVerified:true,gridRevision:x.point.revision,checkedAt:now-500,travelSeconds:i===0?600:60,routeId:'route'+i}));
 const q=A.scoutingOptions(a,routes,'character',now);
 assert.equal(q.length,2);assert.equal(q[0].routeId,'route1');assert.equal(q[0].observationsPerTravelMinute,1);
 for(const p of [{profileId:'other'},{accessible:false},{pathVerified:false},{gridRevision:'old'},{checkedAt:now-120001}])assert.equal(A.scoutingOptions(a,[{...routes[0],...p}],'character',now).length,0);
 assert.equal(A.scoutingOptions(a,[routes[0],routes[0]],'character',now).length,0);
});
test('local history counts reports, separates grid revisions and excludes duplicate IDs',()=>{
 const local=(id,rev)=>({id,scope:'private-local',kind:'Alpha',label:'Pikachu',region:'Unova',area:'Route 1',channel:1,observedAt:now-1000,tile:{mapId:'private-grid',revision:rev,floor:'surface',col:4,row:5}});
 const a=local('a','r1'),b=local('b','r1'),c=local('c','r2'),d=local('d','r1');
 const rows=[a,b,c,d,d,{...a,id:'future',observedAt:now+1}];
 const q=A.localLocations(rows,{term:'route 1'},now);
 assert.equal(q.totalReports,3);assert.equal(q.locations.length,2);assert.equal(q.locations[0].reports,2);assert.equal(q.prediction,false);
 assert.equal(A.localLocations(rows,{kind:'Swarm'},now).totalReports,0);
});
test('timing analysis separates rule versions and scope and never treats sighting gaps as forecasts',()=>{
 const a=record(1),b=record(2),c=record(3,{rulesVersion:'rules2'}),d=record(4,{scope:'channel-specific',location:{...location,channel:4}});
 const h=A.canonicalHistory([a,b,c,d],registry,now);
 const q={kind:'Alpha',rulesVersion:'rules1',scopeVersion:'scope1',scope:'shared'};
 const summary=A.timingSummary(h,q,now);
 assert.equal(summary.sampleSize,2);assert.equal(summary.firstSeenGapCount,1);assert.equal(summary.medianFirstSeenGapMs,1000);assert.equal(summary.hoursUTC.reduce((a,b)=>a+b,0),2);
 assert.equal(summary.nextSpawnAt,null);assert.equal(summary.prediction,false);
 assert.equal(A.timingSummary(h,{...q,rulesVersion:'rules2'},now).medianFirstSeenGapMs,null);
 assert.equal(A.timingSummary(h,{...q,scope:'channel-specific',channel:4},now).sampleSize,1);
 assert.throws(()=>A.timingSummary(h,{...q,scope:'channel-specific'},now));
});

test('reviewed early closure makes history available immediately without extending the original window',()=>{
 const closed=record(1,{activeUntil:now+5000,endedAt:now-1,endVerified:true});
 const h=A.canonicalHistory([closed],registry,now);
 assert.equal(h.rows.length,1);
 assert.equal(h.rows[0].activeUntil,now-1);
 assert.equal(h.rows[0].reportedActiveUntil,now+5000);
 assert.equal(h.rows[0].endedAt,now-1);
 assert.equal(A.historicalLocations(h,{},now).totalReviewedOccurrences,1);
 const late=record(2,{endedAt:now-1,endVerified:true});
 assert.equal(A.canonicalHistory([late],registry,now).rows[0].activeUntil,late.activeUntil);
});
test('unverified, impossible and conflicting closure claims do not silently enter history',()=>{
 const closed=record(1,{endedAt:now-100,endVerified:true});
 for(const patch of [{endVerified:false},{endedAt:now+1},{endedAt:closed.firstSeenAt},{endedAt:'invalid'}]){
  assert.equal(A.canonicalHistory([{...closed,...patch}],registry,now).rows.length,0);
 }
 const alias={...closed,id:'alias',endedAt:now-200};
 const h=A.canonicalHistory([closed,alias],registry,now);
 assert.equal(h.rows.length,0);assert.equal(h.conflicts,1);
 const active=record(3,{activeUntil:now+1});
 assert.equal(A.canonicalHistory([active],registry,now).rows.length,0);
 assert.equal(A.canonicalHistory([{...active,endedAt:now,endVerified:true}],registry,now).rows.length,1);
});
