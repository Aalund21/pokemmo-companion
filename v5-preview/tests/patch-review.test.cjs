const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-patch-review.js'),H=require('../v5-hm-reference.js');
test('official patch intake is idempotent and verification requires a commit and evidence',()=>{
 const d=A.seed(null);assert.equal(d.patches.length,9);assert.deepEqual(A.seed(d),d);assert.equal(d.currentVersion,null);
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
