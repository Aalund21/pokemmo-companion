const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-beta.js');
test('checklist defaults to untested and rejects unknown test and status',()=>{assert.equal(A.summary({}).untested,A.checks.length);assert.throws(()=>A.change({},'fake','pass',''));assert.throws(()=>A.change({},'startup','fake',''))});
test('updates preserve other results and bound optional notes',()=>{const x=A.change({},'startup','pass','ok'),y=A.change(x,'imports','issue','x'.repeat(1200));assert.equal(y.startup.status,'pass');assert.equal(y.imports.note.length,1000);assert.equal(x.imports,undefined);assert.deepEqual(A.summary(y),{untested:A.checks.length-2,pass:1,issue:1,blocked:0})});
test('export omits unknown keys and profile fields; malformed inputs remain untested',()=>{const r=A.report({startup:{status:'pass',note:'ok',owner:'private'},imports:{status:'invalid'},trainer:'secret',owned:[1]},'2026-11-29T00:00:00Z');assert.equal(r.build,A.build);assert.equal(r.results.length,A.checks.length);assert.equal(r.results.find(x=>x.id==='imports').status,'untested');assert.equal(r.results.find(x=>x.id==='startup').note,'ok');assert.ok(!JSON.stringify(r).includes('secret'));assert.ok(!JSON.stringify(r).includes('private'));assert.ok(!Object.hasOwn(r,'owned'))});

test('build-specific results preserve older history without automatically passing current build',()=>{const old={'0.228':{startup:{status:'pass',note:'old'}}};assert.equal(A.current(old).startup,undefined);const next=A.update(old,'startup','issue','new');assert.equal(next['0.228'].startup.status,'pass');assert.equal(A.current(next).startup.status,'issue');assert.equal(A.report(A.current(next)).results.find(x=>x.id==='startup').note,'new');assert.equal(old[A.build],undefined)});
test('all verification tasks belong to exactly one group and filters do not modify results',()=>{const ids=Object.values(A.groups).flat();assert.equal(new Set(ids).size,A.checks.length);assert.equal(ids.length,A.checks.length);assert.ok(A.checks.every(([id])=>ids.includes(id)));const d=A.change({},'startup','pass','ok');assert.equal(A.filtered(d,{status:'pass'}).length,1);assert.equal(A.filtered(d,{group:'PC startup and data',query:'startup'})[0][0],'startup');assert.equal(A.groupSummary(d).reduce((n,x)=>n+x.pass,0),1);assert.throws(()=>A.filtered(d,{group:'invalid'}))});

test('integrated beta workflow results are independently tracked and exported',()=>{
 const group='Integrated gameplay workflows',ids=A.groups[group];
 assert.deepEqual(ids,['flow-journey','flow-choices','flow-catch','flow-shiny','flow-evidence','flow-farm','flow-rematch','flow-routing','flow-persistence','flow-permissions']);
 const old={startup:{status:'pass',note:'previous check'}};
 const rows=A.change(A.change(old,'flow-journey','issue','Route needs review'),'flow-permissions','blocked','Staff guidance pending');
 assert.equal(A.filtered(rows,{group,status:'untested'}).length,8);
 assert.deepEqual(A.filtered(rows,{group,status:'issue'}).map(x=>x[0]),['flow-journey']);
 assert.deepEqual(A.groupSummary(rows).find(x=>x.group===group),{group,total:10,untested:8,pass:0,issue:1,blocked:1});
 const report=A.report({...rows,profileId:'private'},'2026-12-03T12:00:00Z');
 assert.equal(report.results.find(x=>x.id==='flow-permissions').status,'blocked');
 assert.equal(report.results.find(x=>x.id==='flow-shiny').status,'untested');
 assert.equal(report.results.find(x=>x.id==='startup').status,'pass');
 assert.ok(!Object.hasOwn(report,'profileId'));
 assert.equal(old['flow-journey'],undefined);
});
