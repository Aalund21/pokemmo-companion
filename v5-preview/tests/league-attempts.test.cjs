const test=require('node:test'),assert=require('node:assert/strict'),L=require('../v5-league-attempts.js'),A=require('../v5-story-evidence.js');
const now=100000,run={id:'run',startedAt:1000},id='kanto:indigo-plateau';
const route={id,trainers:['elite-four-lorelei-area','elite-four-bruno-area','elite-four-agatha-area','elite-four-lance-area','champion-gary-area'].map(x=>({id:'npc:'+id+':'+x,name:x}))};
const apply=(h,kind,at,opponent=null,patch={})=>L.apply(h,run,route,{kind,at,opponent,eventId:'e'+at,note:'Reviewed event',confirmed:true,rosterConfirmed:true,...patch},now);
test('failed attempts retain history but reset all progression credit',()=>{
 const d=L.definition(route);let h=apply([],'start',2000);h=apply(h,'victory',3000,d.elite[0]);h=apply(h,'loss',4000,d.elite[1]);
 assert.equal(h[0].status,'failed');assert.equal(h[0].wins.length,1);assert.equal(L.completed(h,run,route),null);assert.throws(()=>A.recordLeagueCompletion([],h,run,route,now));
 h=apply(h,'start',5000);assert.equal(h[1].wins.length,0);assert.deepEqual(L.nextOpponents(d,h[1]),[d.elite[0]]);
 assert.throws(()=>apply(h,'victory',6000,d.elite[1]));
 let at=6000;for(const opponent of [...d.elite,d.champion])h=apply(h,'victory',at++,opponent);
 assert.equal(h[1].status,'complete');const evidence=A.recordLeagueCompletion([],h,run,route,now);
 assert.equal(evidence.length,6);assert.equal(Object.keys(A.checks(evidence,run)).length,5);
 assert.equal(A.recordLeagueCompletion(evidence,h,run,route,now),evidence);
 assert.equal(L.completed(h,{...run,id:'other'},route),null);
});
test('attempt events must be confirmed, chronological and idempotent',()=>{
 const d=L.definition(route);assert.throws(()=>apply([],'start',2000,null,{rosterConfirmed:false}));
 const h=apply([],'start',2000);assert.equal(apply(h,'start',2000),h);
 assert.throws(()=>apply(h,'start',2000,null,{note:'Changed'}));
 assert.throws(()=>apply(h,'victory',1999,d.elite[0]));assert.throws(()=>apply(h,'victory',3000,d.champion));
 const x=apply(h,'abandon',3000);assert.equal(x[0].status,'failed');assert.throws(()=>apply(x,'victory',4000,d.elite[0]));
 assert.throws(()=>A.record([],run,route,{}, {},{kind:'trainer-victory',objective:JSON.stringify([id,'trainers',d.elite[0]]),at:3000,confirmed:true,evidence:'Victory'},now),/consecutive league attempt/);
});
test('Unova requires all four distinct opponents, not an invented Champion stage',()=>{
 const id='unova:pokemon-league',r={id,trainers:['shauntal-1','marshal-2','grimsley-3','caitlin'].map(x=>({id:'npc:'+id+':elite-four-'+x,name:x}))},d=L.definition(r);
 const e=(h,kind,at,opponent=null)=>L.apply(h,run,r,{kind,at,opponent,eventId:'e'+at,note:'Reviewed',confirmed:true,rosterConfirmed:true},now);
 let h=e([],'start',2000);assert.equal(L.nextOpponents(d,h[0]).length,4);
 let at=3000;for(const opponent of d.elite.slice().reverse())h=e(h,'victory',at++,opponent);
 assert.equal(h[0].status,'complete');assert.equal(d.champion,null);
});
test('missing Hoenn or unresolved roster stays explicitly unverified',()=>{
 assert.equal(L.definition({id:'hoenn:ever-grande-city',trainers:[]}).status,'reference-review');
 assert.equal(L.definition({...route,trainers:route.trainers.slice(1)}).status,'reference-review');
 assert.equal(L.definition({id:'other',trainers:[]}),null);
});

test('route context isolates a completed League from a new run and blocks an unfinished exit',()=>{
 const d=L.definition(route);let h=apply([],'start',2000),at=3000;
 for(const opponent of [...d.elite,d.champion])h=apply(h,'victory',at++,opponent);
 const evidence=A.recordLeagueCompletion([],h,run,route,now);
 const done=A.routingContext(evidence,run,route);
 assert.equal(done.exitBlock,null);assert.equal(done.leagueReady,true);assert.equal(Object.keys(done.checks).length,5);
 const next=A.routingContext(evidence,{...run,id:'other'},route);
 assert.equal(next.leagueReady,false);assert.match(next.exitBlock,/consecutive League/);assert.deepEqual(next.checks,{});
 assert.match(A.routingContext([],run,{id:'hoenn:ever-grande-city',trainers:[]}).exitBlock,/missing roster/);
});

test('league navigation advances after victory, resets on defeat and never grants permanent credit',()=>{
 const d=L.definition(route),key=x=>JSON.stringify([id,'trainers',x]);
 assert.equal(A.leagueNavigation([],run,route).targets.length,0);
 let h=apply([],'start',2000);
 assert.deepEqual(A.leagueNavigation(h,run,route).targets.map(x=>x.key),[key(d.elite[0])]);
 h=apply(h,'victory',3000,d.elite[0]);
 assert.deepEqual(A.leagueNavigation(h,run,route).targets.map(x=>x.key),[key(d.elite[1])]);
 assert.deepEqual(A.routingContext([],run,route).checks,{});
 h=apply(h,'loss',4000,d.elite[1]);
 assert.match(A.leagueNavigation(h,run,route).status,/new reviewed/);
 assert.equal(A.leagueNavigation(h,run,route).targets.length,0);
 h=apply(h,'start',5000);
 assert.deepEqual(A.leagueNavigation(h,run,route).targets.map(x=>x.key),[key(d.elite[0])]);
 let at=6000;for(const opponent of [...d.elite,d.champion])h=apply(h,'victory',at++,opponent);
 assert.equal(A.leagueNavigation(h,run,route),null);
 assert.equal(A.leagueNavigation(h,{...run,id:'other'},route).targets.length,0);
});
test('league path selects only eligible reviewed markers and preserves navigation restrictions',()=>{
 const d=L.definition(route),h=apply(apply([],'start',2000),'victory',3000,d.elite[0]),nav=A.leagueNavigation(h,run,route);
 const key=x=>JSON.stringify([id,'trainers',x]),maps=[{id:'map',tileGrid:{},markers:[{col:1,row:2},{col:3,row:4},{col:5,row:6}]}];
 const linked=d.elite.slice(0,3).map((x,index)=>({key:key(x),mapId:'map',index,valid:true,routeAllowed:true}));
 let calls=0;
 const tools={manualNavigationStatus:()=>({current:true,point:{mapId:'map',col:0,row:0}}),mappedObjectives:()=>linked};
 const T={cellAt:(grid,marker)=>marker,multiFindBatch:(m,l,start,targets,access,avoid,encounters)=>{calls++;assert.deepEqual(targets.map(x=>x.id),[key(d.elite[1])]);assert.deepEqual(access,['Surf']);assert.equal(avoid,true);assert.equal(encounters,true);return {rows:[],best:{id:targets[0].id,result:{steps:[start,targets[0].point]}}}}};
 const args=[nav,route,{},maps,[],{},['Surf'],tools,T,{avoid:true,avoidEncounters:true},now];
 const q=A.leaguePath(...args);assert.equal(q.target.id,key(d.elite[1]));assert.equal(calls,1);
 linked[1].valid=false;
 assert.match(A.leaguePath(...args).status,/no reviewed interaction marker/);assert.equal(calls,1);
 tools.manualNavigationStatus=()=>({current:false});
 assert.match(A.leaguePath(...args).status,/Confirm current position/);assert.equal(calls,1);
});


test('league overview resets failed credit and validates persisted event chronology',()=>{
 const d=L.definition(route);let h=apply([],'start',2000);h=apply(h,'victory',3000,d.elite[0]);h=apply(h,'loss',4000,d.elite[1]);
 let q=L.overview(h,run,route,now);
 assert.equal(q.state,'restart-required');assert.equal(q.done,0);assert.equal(q.failed,1);assert.equal(q.recent[0].wins,1);assert.equal(q.rows.some(x=>x.state==='next'),false);
 h=apply(h,'start',5000);q=L.overview(h,run,route,now);assert.equal(q.rows.find(x=>x.state==='next').id,d.elite[0]);
 let at=6000;for(const opponent of [...d.elite,d.champion])h=apply(h,'victory',at++,opponent);
 assert.equal(L.overview(h,run,route,now).done,5);assert.ok(L.completed(h,run,route,now));
 const corrupt=JSON.parse(JSON.stringify(h));corrupt[1].events[1].opponent=d.champion;
 assert.equal(L.completed(corrupt,run,route,now),null);assert.equal(L.overview(corrupt,run,route,now).state,'history-review');
 assert.equal(A.leagueNavigation(corrupt,run,route).targets.length,0);
 assert.match(A.leagueNavigation(corrupt,run,route).status,/history requires review/);
 const missing=JSON.parse(JSON.stringify(h));missing[1].events.pop();
 assert.equal(L.completed(missing,run,route,now),null);
 const future=JSON.parse(JSON.stringify(h));future[1].endedAt=now+1;
 assert.equal(L.completed(future,run,route,now),null);
 assert.equal(L.overview(h,{...run,id:'different'},route,now).state,'not-started');
});


test('Hoenn five exact first-story opponents require confirmed one-attempt wins',()=>{
 const r=require('../routes/hoenn-ever-grande-city.json'),d=L.definition(r);
 assert.equal(d.status,'reviewed-roster');assert.equal(d.elite.length,4);
 assert.equal(d.champion,'npc:hoenn:ever-grande-city:champion-wallace');
 assert.ok(d.reviewNote);assert.equal(L.definition({...r,trainers:r.trainers.slice(1)}).status,'reference-review');
 const event=(h,kind,at,opponent=null,extra={})=>L.apply(h,run,r,{kind,at,opponent,eventId:'hoenn'+at,note:'Reviewed actual event',confirmed:true,rosterConfirmed:true,...extra},now);
 assert.throws(()=>event([],'start',2000,null,{rosterConfirmed:false}));
 let h=event([],'start',2000);h=event(h,'victory',3000,d.elite[0]);h=event(h,'loss',4000,d.elite[1]);
 assert.equal(L.completed(h,run,r,now),null);h=event(h,'start',5000);
 let at=6000;for(const opponent of [...d.elite,d.champion])h=event(h,'victory',at++,opponent);
 assert.equal(L.completed(h,run,r,now).wins.length,5);
 assert.equal(A.recordLeagueCompletion([],h,run,r,now).length,6);
});

test('Unova map prior uses the actual latest win in any order and cannot carry failed attempts',()=>{
 const id='unova:pokemon-league',r={id,trainers:['shauntal-1','marshal-2','grimsley-3','caitlin'].map(x=>({id:'npc:'+id+':elite-four-'+x,name:x}))},d=L.definition(r),e=(h,kind,at,opponent=null)=>L.apply(h,run,r,{kind,at,opponent,eventId:'e'+at,note:'Reviewed',confirmed:true,rosterConfirmed:true},now);
 let h=e([],'start',2000);assert.equal(L.guideReferenceEntry(h,run,r,d.elite[3],now),true);assert.equal(L.guideReferencePrior(h,run,r,d.elite[3],now),null);
 h=e(h,'victory',3000,d.elite[3]);assert.equal(L.guideUnovaSelectedOpponent(h,run,r,d.elite[0],now),true);assert.equal(L.guideUnovaSelectedOpponent(h,run,r,d.elite[3],now),false);assert.equal(L.guideReferencePrior(h,run,r,d.elite[1],now),JSON.stringify([id,'trainers',d.elite[3]]));
 h=e(h,'victory',4000,d.elite[1]);assert.equal(L.guideReferencePrior(h,run,r,d.elite[2],now),JSON.stringify([id,'trainers',d.elite[1]]));h=e(h,'loss',5000,d.elite[2]);assert.equal(L.guideReferencePrior(h,run,r,d.elite[0],now),null);h=e(h,'start',6000);assert.equal(L.guideReferenceEntry(h,run,r,d.elite[2],now),true);assert.equal(L.guideReferencePrior(h,run,r,d.elite[2],now),null);assert.equal(L.guideReferenceEntry(h,{...run,id:'other'},r,d.elite[2],now),false);
});

test('first-story castle doorway is offered only after exact reviewed four-win Unova attempt',()=>{
 const id='unova:pokemon-league',r={id,name:'Pokémon League',region:'Unova',connections:[{name:"N's Castle",direction:'story access',requires:null}],trainers:['shauntal-1','marshal-2','grimsley-3','caitlin'].map(x=>({id:'npc:'+id+':elite-four-'+x,name:x}))},dest={id:'unova:n-s-castle',name:"N's Castle",region:'Unova'},target={handoff:dest,advisoryHandoff:true},d=L.definition(r),e=(h,kind,at,opponent=null)=>L.apply(h,run,r,{kind,at,opponent,eventId:'e'+at,note:'Reviewed',confirmed:true,rosterConfirmed:true},now);
 let h=e([],'start',2000);for(const [i,k] of d.elite.slice(0,3).entries())h=e(h,'victory',3000+i,k);assert.equal(L.guideUnovaCastleDeparture(h,run,r,target,now),null);
 h=e(h,'victory',4000,d.elite[3]);assert.equal(L.guideUnovaCastleDeparture(h,run,r,target,now),JSON.stringify([id,'trainers',d.elite[3]]));const key=JSON.stringify([id,'exits','handoff:'+dest.id]);assert.equal(L.guideUnovaCastleArrivalHint(h,run,r,dest,key,now)?.unovaCastleArrival,true);assert.equal(L.guideUnovaCastleArrivalHint(h,{...run,id:'other'},r,dest,key,now),null);assert.equal(L.guideUnovaCastleArrivalHint(h,run,r,dest,'wrong',now),null);
});
