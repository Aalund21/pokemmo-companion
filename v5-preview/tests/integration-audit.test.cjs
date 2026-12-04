'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {overlaps,run}=require('../../scripts/review-v5-integration.cjs');

test('overlap compares resulting blob and mode, not just path names',()=>{
 const a=new Map([['same',{newMode:'100644',newBlob:'one'}],['mode',{newMode:'100644',newBlob:'one'}],['only-a',{}]]);
 const b=new Map([['same',{newMode:'100644',newBlob:'one'}],['mode',{newMode:'100755',newBlob:'one'}]]);
 assert.deepEqual(overlaps(a,b),[{path:'mode',kind:'different-result'},{path:'same',kind:'identical-result'}]);
});
test('audit uses actual branch ancestry, does not attribute newer base files to a stale head',t=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'v5-audit-test-'));
 t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
 const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const write=(p,s)=>fs.writeFileSync(path.join(cwd,p),s);
 const save=m=>{git('add','-A');git('commit','-qm',m);return git('rev-parse','HEAD');};
 git('init','-qb','integration-base');
 git('config','user.name','Synthetic Test');
 git('config','user.email','test@example.invalid');
 write('shared name.txt','original\n'); const fork=save('fork');
 write('base only.txt','base\n'); const base=save('base');
 git('switch','-q','-c','fixture-a',fork);
 write('shared name.txt','A\n'); const a=save('A');
 git('switch','-q','-c','fixture-b',base);
 fs.unlinkSync(path.join(cwd,'shared name.txt')); const b=save('B');
 const r=run(base,[{number:2,sha:b},{number:1,sha:a}],cwd);
 assert.equal(r.heads[0].olderThanBase,true);
 assert.equal(r.heads[0].mergeBase,fork);
 assert.equal(r.heads[0].pathCount,1);
 assert.equal(r.heads[1].olderThanBase,false);
 assert.deepEqual(r.pairs,[{left:1,right:2,paths:[{path:'shared name.txt',kind:'different-result'}]}]);
 assert.equal(git('rev-parse','HEAD'),b);
});
test('rejects moving names and duplicate PR pins before calling Git',()=>{
 const sha='1'.repeat(40);
 assert.throws(()=>run('v5-development',[{number:1,sha}]),/full base SHA/);
 assert.throws(()=>run(sha,[{number:1,sha},{number:1,sha}]),/distinct numbered/);
});
