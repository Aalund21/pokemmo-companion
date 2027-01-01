const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-patch-review.js'),H=require('../v5-hm-reference.js');
test('official patch intake is idempotent and verification requires a commit and evidence',()=>{
 const d=A.seed(null);assert.equal(d.patches.length,A.initialChanges.length);assert.deepEqual(A.seed(d),d);assert.equal(d.currentVersion,null);
 assert.equal(A.versionReview(d,null).combatPending,true);const v=A.setVersion(d,'build 123 hotfix 2');assert.equal(A.versionReview(v,'build 123').status,'historical');assert.equal(A.versionReview(v,'build 123 hotfix 2').status,'current');
 assert.throws(()=>A.reviewPatch(d,1,'verified','abc','test'));assert.throws(()=>A.reviewPatch(d,1,'verified','1234567',''));
 const done=A.reviewPatch(d,1,'verified','1234567','In-game check');assert.equal(done.patches[0].status,'verified');assert.equal(d.patches[0].status,'pending');
 assert.throws(()=>A.addPatch(d,{...A.initialChanges[0],source:'https://example.com/'}));assert.throws(()=>A.addPatch(d,{...A.initialChanges[0],date:'2026-02-30'}));
});
test('reference diff reports changed fields, additions and removals without touching input',()=>{
 const a={species:[{id:1,name:'A',stats:{attack:10,hp:20}}],moves:[{id:1,name:'A',base_power:40,base_pp:10}],items:[{id:1,name:'Old'}]};
 const b={species:[{id:1,name:'A',stats:{hp:20,attack:10}}],moves:[{id:1,name:'A',base_power:50,base_pp:10}],items:[{id:2,name:'New'}]};
 const old=A.snapshot('old',a),next=A.snapshot('new',b),q=A.diff(old,next);
 assert.equal(q.changes.length,3);assert.deepEqual(q.changes[0].fields,['base_power']);assert.equal(q.changes[1].change,'removed');assert.equal(q.changes[2].change,'added');assert.equal(a.moves[0].base_power,40);
 assert.throws(()=>A.snapshot('bad',{...a,items:[]}));assert.throws(()=>A.snapshot('bad',{...a,moves:[a.moves[0],a.moves[0]]}));
});
test('new Defog acquisition references never infer badge or automatic unlock',()=>{
 for(const region of ['Kanto','Johto','Hoenn','Unova']){const x=H.list(region).find(x=>x.ability==='Defog');assert.ok(x.location);assert.equal(x.badge,null);assert.equal(H.draft(region,'Defog').confirmed,false);assert.equal(H.draft(region,'Defog').acquired,false)}
});

test('changelog revision identity normalizes post links and avoids duplicate tasks',()=>{
 const url='https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706',alternate='https://forums.pokemmo.com/index.php?%2Ftopic%2F201822-new-title%2F=&comment=2251706&do=findComment';
 assert.equal(A.postIdentity(url),A.postIdentity(alternate));assert.equal(A.postIdentity(url),'topic:201822:comment:2251706');assert.equal(A.postIdentity(url.split('#')[0]),'topic:201822');
 const capture=(state,opts={})=>A.captureRevision(state,{source:url,date:'2026-12-02',version:'review r1',category:'unknown',text:'Move changes\nPower 50\nPower 50',...opts});
 const first=capture(null);assert.equal(first.changed,true);assert.equal(first.state.patches.length,1);
 const same=capture(first.state,{source:alternate,text:'  Move   changes \r\nPower 50\nPower 50\n'});assert.equal(same.changed,false);assert.equal(same.state,first.state);
 const edited=capture(first.state,{source:alternate,version:'review r2',text:'Move changes\nPower 60\nPower 50'});assert.equal(edited.changed,true);assert.deepEqual(edited.delta.added,['Power 60']);assert.deepEqual(edited.delta.removed,['Power 50']);assert.equal(edited.state.revisions.length,1);assert.equal(edited.state.revisions[0].history.length,2);assert.equal(edited.state.patches.length,2);assert.equal(edited.state.currentVersion,null);assert.equal(first.state.patches.length,1);
 const reordered=A.compareRevisions(['a','b'],['b','a']);assert.equal(reordered.reordered,true);
 assert.throws(()=>capture(first.state,{text:'changed'}));assert.throws(()=>capture(first.state,{version:'review r3',date:'2026-11-01',text:'changed'}));assert.throws(()=>capture(null,{source:'https://forums.pokemmo.com/'}));assert.throws(()=>capture(null,{text:''}));
});

test('reference changes route to multiple affected systems and queue tasks idempotently',()=>{
 const q={before:'old',after:'new',changes:[{kind:'moves',id:1,name:'Hit',change:'modified',fields:['base_power']},{kind:'species',id:2,name:'Mon',change:'modified',fields:['locations','stats']},{kind:'items',id:3,name:'Berry',change:'modified',fields:['desc']}]};
 const impacts=A.referenceImpact(q),by=Object.fromEntries(impacts.map(x=>[x.category,x.count]));
 assert.equal(by.combat,3);assert.equal(by.encounters,1);assert.equal(by.species,1);assert.equal(by.economy,1);assert.equal(by.farming,1);assert.equal(by.story,1);assert.equal(by.timers,1);
 const input={source:A.initialChanges[0].source,date:'2026-12-02'},first=A.queueReferenceImpact(null,q,input);assert.equal(first.added,7);assert.equal(first.state.patches.length,7);assert.equal(first.state.currentVersion,null);assert.equal(A.queueReferenceImpact(first.state,q,input).added,0);
 assert.throws(()=>A.referenceImpact({changes:[{kind:'unknown',id:1,change:'added',fields:[]}]}));
});

test('release reviews require complete version-matched verification and preserve historical snapshots',()=>{
 const sha='a'.repeat(40),v=A.setVersion(A.seed(null),'build-hotfix-1'),input={version:'build-hotfix-1',commit:sha,date:'2026-12-02',verification:'Reviewed all required checks',confirmed:true};
 const plan=A.releasePlan(v,v.currentVersion);assert.equal(plan.pending.length,A.initialChanges.length);assert.equal(plan.fullSuiteRequired,true);assert.ok(plan.files.includes('v5-team-tools.js'));assert.equal(plan.readyForAttestation,false);
 assert.throws(()=>A.recordRelease(v,input));let ready=v;for(const p of ready.patches)ready=A.reviewPatch(ready,p.id,'verified',sha,'Test evidence');
 assert.equal(A.releasePlan(ready,ready.currentVersion).readyForAttestation,true);
 assert.throws(()=>A.recordRelease(ready,{...input,confirmed:false}));assert.throws(()=>A.recordRelease(ready,{...input,commit:'a'.repeat(7)}));assert.throws(()=>A.recordRelease(ready,{...input,version:'old'}));
 const saved=A.recordRelease(ready,input);assert.equal(A.releaseStatus(saved).compatible,true);assert.equal(saved.releases.length,1);assert.equal(ready.releases,undefined);
 assert.throws(()=>A.recordRelease(saved,input));const reopened=A.reviewPatch(saved,1,'pending',null,null);assert.equal(A.releaseStatus(reopened).compatible,false);assert.equal(saved.releases[0].patches[0].commit,sha);
 const updated=A.setVersion(saved,'build-hotfix-2');assert.equal(A.releaseStatus(updated).compatible,false);assert.equal(A.selectReviewedRelease(updated,1).currentVersion,'build-hotfix-2');assert.throws(()=>A.selectReviewedRelease(updated,99));
 const unknown=A.addPatch(saved,{...A.initialChanges[0],version:'other',category:'unknown'});assert.equal(A.releasePlan(unknown,unknown.currentVersion).categories.length,Object.keys(A.areas).length);
});

test('static regression selection follows transitive requires and preserves full-suite requirement',()=>{
 const sources={'v5-core.js':'module.exports={}', 'v5-team.js':"const C=require('./v5-core.js')", 'v5-cycle.js':"require('./v5-team.js'); require('./v5-cycle.js')",'tests/team.test.cjs':"require('../v5-team.js')",'tests/cycle.test.cjs':"require('../v5-cycle.js')",'tests/patch-review.test.cjs':'','tests/unrelated.test.cjs':'','v5-orphan.js':''};
 const q=A.regressionCandidates({files:['v5-core.js','v5-orphan.js']},sources);
 assert.deepEqual(q.selected,['tests/cycle.test.cjs','tests/patch-review.test.cjs','tests/team.test.cjs']);assert.deepEqual(q.unmatched,['v5-orphan.js']);assert.equal(q.fullSuiteRequired,true);
 assert.throws(()=>A.regressionCandidates({files:['../bad.js']},sources));
});


test('October encounter changelog seeds scoped review rows without changing verified older entries',()=>{
 const legacy={currentVersion:'reviewed-build',patches:A.initialChanges.filter(row=>!row.version.startsWith('source review ')&&row.date!=='2026-10-30').map((row,i)=>({...row,id:i+1,status:'verified',commit:'1234567',verification:'Earlier review'}))};
 const migrated=A.seed(legacy),fresh=migrated.patches.filter(row=>row.version==='changelog 2026-10-30');
 assert.equal(legacy.patches.length,9);
 assert.equal(migrated.currentVersion,'reviewed-build');
 assert.deepEqual(migrated.patches.slice(0,legacy.patches.length),legacy.patches);
 assert.equal(fresh.length,4);
 assert.deepEqual(fresh.map(row=>row.category),['encounters','encounters','economy','combat']);
 assert.ok(fresh.every(row=>A.postIdentity(row.source)==='topic:201356:comment:2248710'&&row.status==='pending'&&row.commit===null&&row.verification===null));
 for(const [i,keyword] of ['Altering Cave','Trial Chamber','Deep Sea Scale','Twist Mountain Center'].entries())assert.ok(fresh[i].summary.includes(keyword));
 assert.equal(A.releasePlan(migrated,'changelog 2026-10-30').readyForAttestation,false);
 assert.deepEqual(A.seed(migrated),migrated);
});

 test('historical source review adds prior and December 31 pending rows without changing existing reviews',()=>{
 const old=A.initialChanges.filter(x=>!x.version.startsWith('source review '));
 const legacy={currentVersion:'reviewed-build',patches:old.map((x,i)=>({...x,id:i+1,status:'verified',commit:'1234567',verification:'Earlier review'}))};
 const next=A.seed(legacy);assert.deepEqual(next.patches.slice(0,old.length),legacy.patches);assert.equal(next.currentVersion,legacy.currentVersion);
 const added=next.patches.slice(old.length);assert.equal(added.length,12);assert.equal(added.filter(x=>x.version==='source review 2026-12-31').length,4);assert.ok(added.every(x=>x.status==='pending'&&x.commit===null&&x.verification===null));assert.ok(added.some(x=>x.source.includes('201616')&&x.category==='timers'));assert.ok(added.some(x=>x.source.includes('199536')&&x.category==='encounters'));assert.deepEqual(A.seed(next),next);
 });

test('December 31 staff changes remain pending review, never automatically updating observed rules or version',()=>{
 const migrated=A.seed(null),latest=migrated.patches.filter(r=>r.version==='source review 2026-12-31');
 assert.equal(latest.length,4);assert.equal(migrated.currentVersion,null);
 assert.ok(latest.every(r=>r.status==='pending'&&r.commit===null&&r.verification===null&&r.source.includes('202544')));
 assert.match(latest[0].summary,/12.5% full paralysis.*25%.*third.*1\/3.*2\/3/);
 assert.ok(latest.some(r=>r.category==='story'&&r.summary.includes('Mine Badge')));
 assert.ok(latest.some(r=>r.category==='economy'&&r.summary.includes('untradable')));
 assert.deepEqual(A.seed(migrated),migrated);
});
