const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-tile-callouts.js'),B=require('../v5-encounter-review.js');
const now=Date.UTC(2026,11,3,15),map={id:'private-map',region:'Unova',title:'Test area',floor:'1F',tileGrid:{revision:'local-v1',cols:10,rows:10}},registry=[{id:'public-grid',revision:'r1',areaId:'unova:test',region:'Unova',floor:'1F',cols:20,rows:20,approved:true,eventScopes:[{kind:'Alpha',scope:'shared',reviewStatus:'accepted',source:'Synthetic reviewed fixture',version:'test-v1'}]}],binding={reviewed:true,mapId:map.id,localRevision:'local-v1',gridId:'public-grid',gridRevision:'r1',offsetCol:2,offsetRow:3};
const actor=subject=>({subject,authenticated:true,botVerified:true});
const local=A.localReport(map,{col:4,row:5},{id:'s1',kind:'Alpha',label:'Pikachu',channel:1,observedAt:now-1000,confirmed:true},now);
const report=A.canonical(local,binding,registry,now);
const proof=(subject,actionId,groupId,result,at,target=report,patch={})=>{
 const receipt={id:'proof-'+subject+'-'+actionId,subject,actionId,groupId,result,observedAt:at,reviewedAt:at,status:'accepted',source:'reviewed-screenshot',reviewerId:'independent-reviewer',identityVerified:true,targetTileChecked:true,personalOpportunityAvailable:true,position:{...target,col:target.col,row:target.row},target,...patch};
 return {receiptId:receipt.id,records:[receipt]};
};
const submit=(state,r,a,t)=>A.submit(state,r,a,registry,t,A.defaultPolicy,proof(a.subject,r.id,null,'present',r.observedAt,r));
const confirmVote=(state,groupId,input,a,t)=>A.confirm(state,groupId,input,a,registry,t,A.defaultPolicy,proof(a.subject,input.id,groupId,input.result,input.observedAt,input.location));

test('canonical grid alignment never exposes the local map identifier',()=>{
 assert.equal(report.col,6);assert.equal(report.row,8);assert.equal(report.floor,'1F');assert.ok(!JSON.stringify(report).includes('private-map'));
 assert.throws(()=>A.canonical(local,{...binding,localRevision:'old'},registry,now));
 assert.throws(()=>A.canonical(local,{...binding,offsetCol:100},registry,now));
 assert.throws(()=>A.publicReport({...report,channel:null},registry,now));
 assert.throws(()=>A.publicReport({...report,rawLog:'private'},registry,now));
});
test('independent confirmations are distinct and exact-tile scoped',()=>{
 const q=submit(A.blank(),report,actor('alice'),now);
 const f={confirmed:true,id:'confirm1',result:'present',observedAt:now,location:report};
 let s=confirmVote(q.state,q.groupId,f,actor('alice'),now);
 assert.equal(A.summary(s.groups[0],now).confirmations,1);
 s=confirmVote(s,q.groupId,f,actor('bob'),now);
 assert.equal(A.summary(s.groups[0],now).status,'independently-reported');
 assert.equal(confirmVote(s,q.groupId,f,actor('bob'),now),s);
 for(const patch of [{col:7},{revision:'other'}])assert.throws(()=>confirmVote(s,q.groupId,{...f,id:'other',location:{...report,...patch}},actor('charlie'),now));
 assert.throws(()=>A.confirm(s,q.groupId,f,{...actor('bot'),botVerified:false},registry,now));
 s=confirmVote(s,q.groupId,{...f,id:'absent',result:'absent',observedAt:now+1},actor('bob'),now+1);
 assert.equal(A.summary(s.groups[0],now+1).status,'conflicting-observations');
 assert.equal(A.summary(s.groups[0],now+16*60000).status,'stale');
});
test('rotation views and copy-only text preserve uncertainty and exclude stale sightings',()=>{
 assert.equal(A.rotationRows([local],now)[0].status,'recent-sighting-expiry-unknown');
 const msg=A.chatText(local,now);assert.match(msg,/Alpha: Pikachu/);assert.match(msg,/Test area \(1F\)/);assert.match(msg,/CH 1/);assert.match(msg,/Expiry unknown/);
 assert.ok(!msg.includes('private-map'));assert.ok(!msg.includes('local-v1'));
 assert.throws(()=>A.chatText(local,now+16*60000));
 assert.throws(()=>A.chatText({...local,endedAt:now},now));
 assert.throws(()=>A.chatText({...local,expiresAt:now-1},now));
 const raid=A.localReport(map,{col:1,row:1},{id:'raid1',kind:'Raid',label:'Raid boss',channel:2,observedAt:now,confirmed:true},now);
 assert.match(A.chatText(raid,now),/^Raid:/);
});
test('post-battle prompts omit known fields and keep individual details private',()=>{
 const species=[{id:25,name:'Pikachu'}],moves=[{id:1,name:'Test move'}];
 let rows=B.start([],local,{id:'enc1',speciesId:25,level:50,at:now-900,confirmed:true,evidence:'Reviewed encounter'},species,now);
 assert.deepEqual(B.missing(rows[0]),[]);
 assert.throws(()=>B.move(rows,'enc1',{moveId:1,at:now-800,confirmed:true,actorConfirmed:false,evidence:'Move'},moves,now));
 rows=B.move(rows,'enc1',{moveId:1,at:now-800,confirmed:true,actorConfirmed:true,evidence:'Move'},moves,now);
 const candidate=B.catchCandidate({source:'reviewed-local-log',kind:'catch',targetId:'25',at:now-100},rows[0]);
 assert.equal(candidate.confirmed,false);
 assert.equal(B.catchCandidate({source:'reviewed-local-log',kind:'catch',targetId:'26',at:now-100},rows[0]),null);
 rows=B.finish(rows,'enc1',{...candidate,confirmed:true},now);
 assert.ok(B.missing(rows[0]).includes('nature'));assert.ok(!B.missing(rows[0]).includes('level'));
 rows=B.details(rows,'enc1',{at:now,confirmed:true,evidence:'Reviewed summary',capture:{nature:'Jolly',ivs:{hp:31}}},now);
 assert.ok(!B.missing(rows[0]).includes('nature'));assert.ok(!B.missing(rows[0]).includes('iv:hp'));
 assert.throws(()=>B.details(rows,'enc1',{at:now,confirmed:true,evidence:'Conflict',capture:{nature:'Timid'}},now));
 const publicRow=B.publicObservation(rows[0],true);assert.deepEqual(publicRow.observedMoveIds,[1]);assert.ok(!Object.hasOwn(publicRow,'capture'));
 assert.throws(()=>B.publicObservation(rows[0],false));
});

test('seven recent distinct absence observations close a hunt and retain it until confirmed replacement',()=>{
 const q=submit(A.blank(),report,actor('alice'),now);
 const vote=(state,subject,result,at,id,groupId=q.groupId,location=report)=>confirmVote(state,groupId,{confirmed:true,id,result,observedAt:at,location},actor(subject),at);
 let s=vote(q.state,'bob','present',now,'v1');
 s=vote(s,'alice','absent',now+1000,'v2');
 s=vote(s,'alice','absent',now+2000,'v3');
 assert.equal(A.summary(s.groups[0],now+2000).notFound,1);
 s=vote(s,'charlie','absent',now+3000,'v4');
 assert.equal(A.summary(s.groups[0],now+3000).status,'conflicting-observations');
 s=vote(s,'david','present',now+4000,'v5');
 assert.equal(A.summary(s.groups[0],now+4000).notFound,0);
 s=vote(s,'alice','absent',now+5000,'v6');
 s=vote(s,'charlie','absent',now+6000,'v7');
 s=vote(s,'david','absent',now+7000,'v8');
 assert.equal(A.summary(s.groups[0],now+7000).status,'conflicting-observations');
 for(const [i,subject] of ['p4','p5','p6','p7'].entries())s=vote(s,subject,'absent',now+7100+i*100,'g'+i);
 assert.equal(A.summary(s.groups[0],now+7500).status,'inactive');
 assert.equal(A.huntSlots(s.groups,now+3600000)[0].current.id,q.groupId);
 assert.throws(()=>vote(s,'eve','present',now+8000,'v9'),/ended/);
 const newReport={...report,id:'s2',label:'Dragonite',observedAt:now+9000};
 const replacement=submit(s,newReport,actor('eve'),now+9000);
 assert.equal(A.huntSlots(replacement.state.groups,now+9000)[0].current.id,q.groupId);
 s=vote(replacement.state,'frank','present',now+10000,'v10',replacement.groupId,newReport);
 assert.equal(A.huntSlots(s.groups,now+10000)[0].current.id,replacement.groupId);
});
test('private local status recheck and inactive retention never become community votes',()=>{
 const refreshed=A.localStatus(local,'present',now+16*60000);
 assert.equal(A.rotationRows([refreshed],now+16*60000)[0].status,'recent-sighting-expiry-unknown');
 const ended=A.localStatus(refreshed,'absent',now+17*60000);
 assert.equal(A.localSlots([ended],now+18*60000)[0].status,'ended');
 assert.throws(()=>A.chatText(ended,now+18*60000));
 assert.throws(()=>A.localStatus(ended,'present',now+18*60000));
 const replacement={...local,id:'s2',observedAt:now+18*60000,label:'New Alpha'};
 assert.equal(A.localSlots([ended,replacement],now+18*60000)[0].report.id,'s2');
});

test('all shared reports and votes require fresh independently reviewed presence in the matching zone',()=>{
 const a=actor('alice'),bob=actor('bob');
 assert.equal(A.defaultPolicy.goneThreshold,7);
 assert.throws(()=>A.submit(A.blank(),report,a,registry,now),/in-zone evidence/);
 const q=submit(A.blank(),report,a,now),input={id:'vote-zone',confirmed:true,result:'absent',observedAt:now,location:report};
 assert.throws(()=>A.confirm(q.state,q.groupId,input,bob,registry,now),/in-zone evidence/);
 const run=patch=>A.confirm(q.state,q.groupId,input,bob,registry,now,A.defaultPolicy,proof('bob',input.id,q.groupId,'absent',now,report,patch));
 for(const patch of [{subject:'alice'},{status:'pending'},{reviewerId:'bob'},{identityVerified:false},{targetTileChecked:false},{personalOpportunityAvailable:false},{result:'present'},{groupId:'different'},{actionId:'other'},{position:{...report,channel:2}},{position:{...report,areaId:'other'}},{position:{...report,floor:'2F'}},{position:{...report,revision:'other'}},{target:{...report,col:7}}])assert.throws(()=>run(patch));
 const late=now+120001;
 assert.throws(()=>A.confirm(q.state,q.groupId,input,bob,registry,late,A.defaultPolicy,proof('bob',input.id,q.groupId,'absent',now)),/in-zone evidence/);
 const valid=run({});assert.equal(A.summary(valid.groups[0],now).notFound,1);
 assert.equal(A.summary(valid.groups[0],now).status,'conflicting-observations');
 assert.throws(()=>A.confirm(q.state,q.groupId,{...input,result:'present'},bob,registry,now,A.defaultPolicy,proof('bob',input.id,q.groupId,'absent',now)),/in-zone evidence/);
});

test('reviewed shared hunts accept another channel but unknown scopes never do',()=>{
 const q=submit(A.blank(),report,actor('alice'),now);
 const location={...report,channel:3},input={id:'cross',confirmed:true,result:'present',observedAt:now,location};
 const p=proof('bob',input.id,q.groupId,'present',now,location);
 const next=A.confirm(q.state,q.groupId,input,actor('bob'),registry,now,A.defaultPolicy,p);
 assert.equal(A.summary(next.groups[0],now).confirmations,2);
 assert.equal(A.summary(next.groups[0],now).scope,'shared');
 const unknown=registry.map(x=>({...x,eventScopes:[]}));
 const a=A.submit(A.blank(),report,actor('alice'),unknown,now,A.defaultPolicy,proof('alice',report.id,null,'present',report.observedAt));
 assert.throws(()=>A.confirm(a.state,a.groupId,input,actor('bob'),unknown,now,A.defaultPolicy,p));
 assert.equal(A.summary(a.state.groups[0],now).scope,'unknown');
 assert.throws(()=>A.confirm(q.state,q.groupId,input,actor('bob'),unknown,now,A.defaultPolicy,p),/scope changed/);
});

test('re-observing a local hunt preserves its ID and personal completion',()=>{
 const candidate={...local,id:'new-observation',observedAt:now};
 const recorded=B.reviewPersonalHunt([],local,[],{result:'exhausted',confirmed:true,at:now-500},now);
 const q=A.saveLocalSighting([local],candidate,{confirmed:true,occurrence:'same',previousId:local.id},now);
 assert.equal(q.rows.length,1);assert.equal(q.reused,true);assert.equal(q.sightingId,local.id);assert.equal(q.rows[0].observedAt,local.observedAt);assert.equal(q.rows[0].localCheckedAt,now);
 assert.equal(B.personalHunt(q.rows[0],[],recorded,now).waitForNext,true);
 assert.throws(()=>A.saveLocalSighting([local],candidate,{confirmed:true,occurrence:'new'},now),/open or later matching hunt/);
 for(const patch of [{channel:3},{tile:{...local.tile,col:5}},{tile:{...local.tile,revision:'different'}},{label:'Dragonite'}]){
  assert.throws(()=>A.saveLocalSighting([local],{...candidate,...patch},{confirmed:true,occurrence:'same',previousId:local.id},now));
 }
 assert.throws(()=>A.saveLocalSighting([local],candidate,{confirmed:true,occurrence:'same',previousId:'unknown'},now));
 const ended=A.localStatus(local,'absent',now);
 const newer={...candidate,observedAt:now+1000};
 const n=A.saveLocalSighting([ended],newer,{confirmed:true,occurrence:'new'},now+1000);
 assert.equal(n.rows.length,2);assert.equal(n.reused,false);assert.equal(B.personalHunt(n.rows[1],[],recorded,now+1000).waitForNext,false);
 assert.throws(()=>A.saveLocalSighting([ended],{...candidate,observedAt:now-1},{confirmed:true,occurrence:'new'},now));
});

test('shared reports across channels reuse the group only with an independently reviewed occurrence link',()=>{
 const q=submit(A.blank(),report,actor('alice'),now);
 const next={...report,id:'cross-report',channel:4,observedAt:now+1000};
 const send=(state,patch={},reg=registry)=>A.submit(state,next,actor('bob'),reg,now+1000,A.defaultPolicy,proof('bob',next.id,null,'present',next.observedAt,next,patch));
 assert.throws(()=>send(q.state),/Matching open hunt/);
 assert.throws(()=>send(q.state,{sameOccurrenceGroupId:q.groupId}),/Matching open hunt/);
 assert.throws(()=>send(q.state,{occurrenceLinkVerified:true,sameOccurrenceGroupId:'other'}),/unresolved/);
 const x=send(q.state,{occurrenceLinkVerified:true,sameOccurrenceGroupId:q.groupId});
 assert.equal(x.groupId,q.groupId);assert.equal(x.state.groups.length,1);
 assert.deepEqual(A.summary(x.state.groups[0],now+1000).observedChannels,[1,4]);
 assert.equal(A.summary(x.state.groups[0],now+1000).confirmations,2);
 assert.equal(send(x.state,{occurrenceLinkVerified:true,sameOccurrenceGroupId:q.groupId}).replayed,true);
 const unknown=registry.map(x=>({...x,eventScopes:[]}));
 const u=A.submit(A.blank(),report,actor('alice'),unknown,now,A.defaultPolicy,proof('alice',report.id,null,'present',report.observedAt));
 assert.throws(()=>send(u.state,{occurrenceLinkVerified:true,sameOccurrenceGroupId:u.groupId},unknown),/unresolved/);
 assert.equal(send(u.state,{},unknown).state.groups.length,2);
});

test('local history retains replaced sightings, filters area and paginates without inventing closure',()=>{
 const rows=Array.from({length:45},(_,i)=>({...local,id:'history-'+i,observedAt:now-45000+i*1000,label:'Alpha '+i}));
 const page=A.localHistory(rows,{},now);
 assert.equal(page.total,44);assert.equal(page.rows.length,20);assert.equal(page.pageCount,3);assert.equal(page.rows[0].report.id,'history-43');
 assert.equal(A.localHistory(rows,{page:999},now).rows.length,4);
 assert.equal(A.localHistory(rows,{kind:'Raid'},now).total,0);
 assert.equal(A.localHistory(rows,{region:'Hoenn'},now).total,0);
 assert.equal(A.localHistory(rows,{term:'Test area'},now).total,44);
 assert.equal(A.localHistory(rows,{term:'Alpha 15'},now).total,1);
 assert.equal(page.rows[0].report.endedAt,undefined);
 assert.equal(page.rows[0].status,'recent-sighting-expiry-unknown');
});
