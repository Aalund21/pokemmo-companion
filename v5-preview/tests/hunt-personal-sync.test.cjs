const test=require('node:test'),assert=require('node:assert/strict'),S=require('../v5-hunt-personal-sync.js');
const now=300000,profile={id:'character-1',progressRevision:'progress-1'},location={region:'Unova',areaId:'unova:test',gridId:'canonical',revision:'r1',floor:'1F',col:5,row:6,channel:1};
const hunt={id:'hunt1',kind:'Swarm',reviewStatus:'accepted',windowVerified:true,firstSeenAt:1000,activeUntil:400000,lastAt:now-1000,status:'independently-reported',scope:'shared',scopeVerified:true,scopeVersion:'scope-v1',location};
const local=(id,observedAt,channel,revision)=>({id,kind:'Swarm',scope:'private-local',region:'Unova',area:'Test',label:'Pikachu',observedAt,channel,tile:{mapId:'private',revision,col:2,row:3,floor:'1F'}});
const a=local('local1',2000,1,'v1'),b=local('local2',6000,5,'v2'),reports=[a,b];
const receipt=r=>({id:'receipt-'+r.id,profileId:profile.id,localId:r.id,huntId:hunt.id,reviewStatus:'accepted',reviewerId:'reviewer',occurrenceVerified:true,alignmentVerified:true,reviewedAt:8000,observedAt:r.observedAt,localMapId:r.tile.mapId,localRevision:r.tile.revision,localCol:r.tile.col,localRow:r.tile.row,localFloor:r.tile.floor,localLabel:r.label,localKind:r.kind,location:{...location,channel:r.channel}});
const receipts=reports.map(receipt),completion={sightingId:a.id,result:'exhausted',at:5000,source:'personal-unranked-review'};
const battle={id:'enc1',sightingId:a.id,startedAt:3000,endedAt:4000,status:'ended',outcome:'caught'};
const project=(h=hunt,rr=receipts,pp=[completion],ee=[battle],p=profile)=>S.projection(p,h,reports,ee,pp,rr,now);
test('canonical character history preserves completion across reviewed channels and map revisions',()=>{
 const q=project();assert.equal(q.state,'completed');assert.equal(q.linkedReports,2);assert.equal(q.waitForNext,true);assert.equal(q.catches,1);assert.equal(q.competitive,false);
 assert.equal(project(hunt,receipts,[completion],[battle],{id:'character-2'}).state,'not-recorded');
 assert.equal(project({...hunt,id:'new-hunt'}).state,'not-recorded');
 const corrected=project(hunt,receipts,[completion,{...completion,sightingId:b.id,at:7000,result:'remaining'}]);
 assert.equal(corrected.state,'remaining');assert.equal(corrected.waitForNext,false);
});
test('canonical links fail closed on mismatched scope, location, profile, window or conflicting receipts',()=>{
 for(const patch of [{profileId:'other'},{localRevision:'wrong'},{localLabel:'Other species'},{localKind:'Alpha'},{occurrenceVerified:false},{alignmentVerified:false},{reviewStatus:'pending'},{location:{...location,col:99}},{reviewedAt:1000},{huntId:'other'}]){
  const rr=[{...receipts[0],...patch},receipts[1]];assert.equal(project(hunt,rr).waitForNext,false);
 }
 assert.equal(project(hunt,[...receipts,{...receipts[0],id:'second'}]).linkedReports,1);
 assert.equal(project({...hunt,scopeVerified:false}).linkedReports,1);
 assert.equal(project({...hunt,firstSeenAt:3000}).linkedReports,1);
 assert.equal(project(hunt,receipts,[completion,{...completion,sightingId:a.id,result:'remaining'}]).state,'identity-review');
 assert.equal(project(hunt,receipts,[completion],[battle,{...battle,sightingId:b.id,startedAt:7000,endedAt:8000}]).state,'identity-review');
});
test('notification candidates require opt-in, current confirmed hunt, verified access and uncompleted character',()=>{
 const p={enabled:true,kinds:['Swarm']},access={profileId:profile.id,progressRevision:profile.progressRevision,huntId:hunt.id,scopeVersion:hunt.scopeVersion,scope:hunt.scope,location,reviewStatus:'accepted',available:true,opportunityAvailable:true,checkedAt:now-1000};
 const available=project(hunt,receipts,[],[]);
 const candidate=(h=hunt,q=available,a=access,prefs=p,seen=[])=>S.notificationCandidate(profile,h,q,a,prefs,seen,now);
 const first=candidate();assert.equal(first.huntId,hunt.id);
 assert.equal(candidate(hunt,project()),null);
 assert.equal(candidate(hunt,{...available,profileId:'other'}),null);
 assert.equal(candidate(hunt,{...available,huntId:'other'}),null);
 assert.equal(candidate(hunt,available,access,p,[first]),null);
 assert.equal(candidate(hunt,available,{...access,opportunityAvailable:false}),null);
 assert.equal(candidate(hunt,available,{...access,profileId:'other'}),null);
 assert.equal(candidate(hunt,available,access,{enabled:false,kinds:['Swarm']}),null);
 for(const patch of [{status:'stale'},{scopeVerified:false},{endedAt:now-1},{activeUntil:now},{lastAt:1000}])assert.equal(candidate({...hunt,...patch}),null);
 const next={...hunt,id:'new-hunt'};
 assert.ok(candidate(next,project(next),{...access,huntId:next.id},p,[first]));
});

test('reviewed closure excludes late reports and late battle starts but preserves legitimate ongoing battles',()=>{
 const closed={...hunt,endedAt:4500,endVerified:true};
 const q=project(closed);
 assert.equal(q.linkedReports,1);assert.equal(q.state,'completed');assert.equal(q.catches,1);
 const active={...battle,status:'active',endedAt:null,outcome:null};
 assert.equal(project(closed,receipts,[],[active]).state,'in-battle-after-end');
 const late={...battle,startedAt:4500,endedAt:5000};
 const rejected=project(closed,receipts,[],[late]);
 assert.equal(rejected.attempts,0);assert.equal(rejected.state,'hunt-ended');
 for(const patch of [{endVerified:false},{endedAt:now+1},{endedAt:hunt.firstSeenAt}]){
  assert.throws(()=>project({...closed,...patch}));
 }
});

test('notifications reject obsolete character progress, personal projections, access and destination revisions',()=>{
 const p={enabled:true,kinds:['Swarm']},q=project(hunt,receipts,[],[]);
 const a={profileId:profile.id,progressRevision:profile.progressRevision,huntId:hunt.id,scopeVersion:hunt.scopeVersion,scope:hunt.scope,location,reviewStatus:'accepted',available:true,opportunityAvailable:true,checkedAt:now};
 const n=(h=hunt,personal=q,access=a,who=profile)=>S.notificationCandidate(who,h,personal,access,p,[],now);
 assert.ok(n());
 for(const patch of [{progressRevision:'old'},{scopeVersion:'old'},{checkedAt:now-1001},{checkedAt:now+1},{location:{...location,col:8}},{location:{...location,revision:'old'}}])assert.equal(n(hunt,q,{...a,...patch}),null);
 for(const patch of [{progressRevision:'old'},{scopeVersion:'old'},{checkedAt:now-1001},{checkedAt:now+1},{state:'in-battle'}])assert.equal(n(hunt,{...q,...patch}),null);
 assert.equal(n(hunt,q,a,{...profile,progressRevision:'new'}),null);
 assert.ok(n(hunt,q,{...a,location:{...location,channel:5}}));
 assert.equal(n({...hunt,scope:'channel-specific'},q,{...a,location:{...location,channel:5}}),null);
});
test('optional verified routes fit the remaining hunt window, match access and retain alternatives',()=>{
 const q=project(hunt,receipts,[],[]);
 const a={profileId:profile.id,progressRevision:profile.progressRevision,huntId:hunt.id,scopeVersion:hunt.scopeVersion,scope:hunt.scope,location,reviewStatus:'accepted',available:true,opportunityAvailable:true,checkedAt:now};
 const r={routeId:'walk',profileId:profile.id,progressRevision:profile.progressRevision,huntId:hunt.id,scopeVersion:hunt.scopeVersion,scope:hunt.scope,destination:location,reviewStatus:'accepted',pathVerified:true,accessible:true,checkedAt:now,travelSeconds:20};
 const routes=(rr,h=hunt,personal=q,access=a)=>S.routeCandidates(profile,h,personal,access,rr,now);
 const result=routes([r,{...r,routeId:'fly',travelSeconds:10},{...r,routeId:'slow',travelSeconds:40}]);
 assert.equal(result.length,2);assert.equal(result[0].routeId,'fly');assert.equal(result[0].remainingSeconds,90);assert.equal(result[0].guaranteed,false);
 for(const patch of [{progressRevision:'old'},{scopeVersion:'old'},{pathVerified:false},{accessible:false},{checkedAt:now-1001},{destination:{...location,channel:5}},{destination:{...location,floor:'2F'}},{travelSeconds:-1},{travelSeconds:40}])assert.equal(routes([{...r,...patch}]).length,0);
 assert.equal(routes([r,r]).length,0);
 assert.equal(routes([r],{...hunt,endedAt:now-1,endVerified:true}).length,0);
 assert.equal(routes([r],hunt,project()).length,0);
 assert.equal(routes([r],hunt,q,{...a,opportunityAvailable:false}).length,0);
});

test('scope changes with the same version still invalidate cached access and personal state',()=>{
 const q=project(hunt,receipts,[],[]);
 const a={profileId:profile.id,progressRevision:profile.progressRevision,huntId:hunt.id,scopeVersion:hunt.scopeVersion,scope:hunt.scope,location,reviewStatus:'accepted',available:true,opportunityAvailable:true,checkedAt:now};
 const p={enabled:true,kinds:['Swarm']},changed={...hunt,scope:'channel-specific'};
 assert.equal(S.notificationCandidate(profile,changed,q,a,p,[],now),null);
 assert.equal(S.notificationCandidate(profile,changed,project(changed,receipts,[],[]),a,p,[],now),null);
 assert.ok(S.notificationCandidate(profile,changed,project(changed,receipts,[],[]),{...a,scope:changed.scope},p,[],now));
});
