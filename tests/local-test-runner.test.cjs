'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {discover,run}=require('../tools/run-local-tests.cjs');
function fixture(fn){const root=fs.mkdtempSync(path.join(os.tmpdir(),'v5-runner-'));try{for(const d of ['tests','v5-preview/tests'])fs.mkdirSync(path.join(root,d),{recursive:true});for(const f of ['tests/a.test.cjs','tests/b.synthetic.mjs','tests/browser-smoke.cjs','v5-preview/tests/z.test.cjs'])fs.writeFileSync(path.join(root,f),'');fn(root)}finally{fs.rmSync(root,{recursive:true,force:true})}}
test('discovers both scopes and excludes manual browser scripts',()=>fixture(root=>{const groups=discover(root);assert.deepEqual(groups.map(g=>g.files.map(f=>path.basename(f))),[['z.test.cjs'],['a.test.cjs','b.synthetic.mjs']]);}));
test('runs each group in correct cwd, serially, with no shell',()=>fixture(root=>{const calls=[];assert.equal(run(root,{spawn:(cmd,args,opts)=>{calls.push({cmd,args,opts});return {status:0}},log:()=>{}}),0);assert.equal(calls.length,2);assert.equal(calls[0].opts.cwd,path.join(root,'v5-preview'));assert.equal(calls[1].opts.cwd,root);assert.ok(calls.every(x=>x.cmd===process.execPath&&x.args.includes('--test-concurrency=1')&&!x.opts.shell));}));
test('list makes no subprocess calls; explicit group honored',()=>fixture(root=>{const lines=[];assert.equal(run(root,{list:true,group:'root',log:s=>lines.push(s),spawn:()=>{throw Error('must not spawn')}}),0);assert.ok(lines.includes('tests/b.synthetic.mjs'));assert.ok(!lines.some(s=>s.includes('z.test.cjs')));}));
test('failure, signal, spawn error, empty selection are nonzero',()=>fixture(root=>{for(const result of [{status:1},{signal:'SIGTERM'},{error:Error('missing')}])assert.equal(run(root,{spawn:()=>result,log:()=>{}}),1);fs.rmSync(path.join(root,'v5-preview/tests/z.test.cjs'));assert.equal(run(root,{group:'preview',spawn:()=>{throw Error('empty')},log:()=>{}}),1);assert.throws(()=>run(root,{group:'invalid'}));}));
test('feature selection is exact across scopes and fails on an absent mapped test',()=>fixture(root=>{
 const index={sample:{tests:['tests/b.synthetic.mjs','v5-preview/tests/z.test.cjs']}};
 const {select}=require('../tools/run-local-tests.cjs');
 assert.deepEqual(select(root,{feature:'sample',index}).map(g=>g.files.map(f=>path.relative(root,f))),[['v5-preview/tests/z.test.cjs'],['tests/b.synthetic.mjs']]);
 assert.throws(()=>select(root,{feature:'sample',index,group:'root'}),/not both/);
 assert.throws(()=>select(root,{feature:'constructor',index}),/Unknown feature/);
 index.sample.tests.push('tests/missing.test.cjs');assert.throws(()=>select(root,{feature:'sample',index}),/Mapped test missing/);
}));
test('CLI preserves existing modes and validates feature options',()=>{
 const {parse}=require('../tools/run-local-tests.cjs');
 assert.deepEqual(parse(['--preview','--list']),{group:'preview',list:true});
 assert.deepEqual(parse(['--feature','dex-matchups','--quiet']),{feature:'dex-matchups',quiet:true});
 for(const args of [['--feature'],['--root','--feature','a'],['--features','--list'],['--locate','a','--quiet'],['--quiet','--quiet']])assert.throws(()=>parse(args),/Usage/);
});
test('quiet TAP summary retains failures and counts, not passing test names',()=>{
 const {summarizeTap}=require('../tools/run-local-tests.cjs');
 const lines=summarizeTap('TAP version 13\nok 1 - passing test\nnot ok 2 - broken test\n  ---\n  error: exact regression\n  ...\n# tests 2\n# pass 1\n# fail 1\n');
 assert.match(lines.join('\n'),/broken test[\s\S]*exact regression/);assert.match(lines.join('\n'),/# fail 1/);assert.doesNotMatch(lines.join('\n'),/passing test/);
});
test('quiet mode runs real Node tests, preserves failure log, returns correct status',()=>fixture(root=>{
 fs.writeFileSync(path.join(root,'v5-preview/tests/z.test.cjs'),"require('node:test')('pass',()=>{});");
 const lines=[];assert.equal(run(root,{group:'preview',quiet:true,log:s=>lines.push(s)}),0);
 assert.ok(lines.includes('# pass 1'));assert.ok(!lines.some(s=>s.startsWith('Full local failure log:')));
 fs.writeFileSync(path.join(root,'v5-preview/tests/z.test.cjs'),"require('node:test')('broken',()=>{throw Error('fixture failure')});");
 lines.length=0;assert.equal(run(root,{group:'preview',quiet:true,log:s=>lines.push(s)}),1);
 const log=lines.find(s=>s.startsWith('Full local failure log: '));assert.ok(log);
 const file=log.slice('Full local failure log: '.length);
 try{assert.match(fs.readFileSync(file,'utf8'),/fixture failure/);assert.match(lines.join('\n'),/# fail 1/);}finally{fs.rmSync(path.dirname(file),{recursive:true,force:true});}
}));
test('feature index entry points exist and every focused test is discoverable',()=>{
 const root=path.resolve(__dirname,'..'),index=require('../tools/companion-features.json'),{select}=require('../tools/run-local-tests.cjs');
 for(const [name,f] of Object.entries(index)){
  for(const p of [...f.sources,...f.browser])assert.ok(fs.existsSync(path.join(root,p)),name+': '+p);
  assert.ok(new Set(f.tests).size===f.tests.length,name+': duplicate test');
  assert.equal(select(root,{feature:name}).flatMap(g=>g.files).length,f.tests.length,name);
 }
});

test('find maps a filename or search terms to relevant feature groups without running tests',()=>{
 const {findFeatures,parse}=require('../tools/run-local-tests.cjs');
 assert.deepEqual(parse(['--find','trainer roster']),{find:'trainer roster'});assert.throws(()=>parse(['--find','trainer','--quiet']),/Usage/);
 const index={rosters:{description:'Trainer roster cards',sources:['v5-preview/roster.js'],tests:['v5-preview/tests/roster.test.cjs']},maps:{description:'Map trainer markers',sources:['v5-preview/map.js'],tests:[]}};
 assert.deepEqual(findFeatures('TRAINER roster',index).map(x=>x.name),['rosters']);assert.deepEqual(findFeatures('roster.js',index).map(x=>x.name),['rosters']);assert.deepEqual(findFeatures('unknown',index),[]);assert.throws(()=>findFeatures('  ',index),/Enter/);
 for(const [file,feature] of [['v5-optimizer-ui.js','optimizer'],['v5-recognition-ui.js','recognition'],['v5-route-library-ui.js','trainer-rosters'],['v5-story-evidence.js','story-progression'],['v5-hunt-journal.js','hunting']])assert.ok(findFeatures(file).some(x=>x.name===feature));
});

test('changed-file plan lists exact matches, browser checks, and unmapped paths',()=>fixture(root=>{
 const {execFileSync}=require('node:child_process');
 const {changedPlan,parse}=require('../tools/run-local-tests.cjs');
 const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:'pipe'});
 git('init','-q');
 git('add','-A');
 git('-c','user.email=fixture@example.test','-c','user.name=Fixture','commit','-qm','fixture');
 fs.appendFileSync(path.join(root,'v5-preview/tests/z.test.cjs'),'\n');
 fs.writeFileSync(path.join(root,'staged source.js'),'');
 git('add','staged source.js');
 fs.writeFileSync(path.join(root,'unmapped file.txt'),'');
 const row={sources:['staged source.js'],tests:['v5-preview/tests/z.test.cjs'],browser:['browser.cjs']};
 const out=[];
 assert.equal(changedPlan(root,line=>out.push(line),{demo:row}),2);
 assert.deepEqual(out,['node tools/run-local-tests.cjs --feature demo --quiet','Separate browser checks:','  browser.cjs','No indexed test mapping for:','  "unmapped file.txt"','Review these files separately. The index is not a dependency graph.']);
 assert.deepEqual(parse(['--changed']),{changed:true});
 assert.throws(()=>parse(['--changed','--quiet']),/Usage/);
 fs.unlinkSync(path.join(root,'unmapped file.txt'));
 const tracked={sources:[],tests:['v5-preview/tests/z.test.cjs'],browser:[]};
 const staged={sources:['staged source.js'],tests:[],browser:[]};
 const matched=[];
 assert.equal(changedPlan(root,line=>matched.push(line),{tracked,staged}),0);
 assert.deepEqual(matched,['node tools/run-local-tests.cjs --feature tracked,staged --quiet']);
}));

test('combined features retain all unique tests and reject partial plans',()=>fixture(root=>{
 const {select,parse}=require('../tools/run-local-tests.cjs');
 const shared='v5-preview/tests/z.test.cjs',unique='tests/b.synthetic.mjs';
 const index={one:{tests:[shared]},two:{tests:[shared,unique]},empty:{tests:[]},missing:{tests:['tests/missing.test.cjs']}};
 assert.deepEqual(
  select(root,{feature:'one,two,one',index}).flatMap(g=>g.files.map(f=>path.relative(root,f))),
  [shared,unique]
 );
 for(const caseName of ['unknown','empty','missing',''])assert.throws(()=>select(root,{feature:'one,'+caseName,index}),/Unknown feature|No tests mapped|Mapped test missing/);
 assert.equal(parse(['--feature','one,two']).feature,'one,two');
}));

test('committed branch plans exclude target-only and dirty files',()=>fixture(root=>{
 const {execFileSync}=require('node:child_process');
 const {changedPlan,parse}=require('../tools/run-local-tests.cjs');
 const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:'pipe',encoding:'utf8'}).trim();
 const commit=message=>git('-c','user.email=fixture@example.test','-c','user.name=Fixture','commit','-qm',message);
 git('init','-q');git('add','-A');commit('ancestor');
 git('branch','review-base');git('checkout','-qb','review-head');
 fs.writeFileSync(path.join(root,'candidate source.js'),'');
 git('add','candidate source.js');commit('candidate');
 git('checkout','-q','review-base');
 fs.writeFileSync(path.join(root,'target only.js'),'');
 git('add','target only.js');commit('target advances');
 git('checkout','-q','review-head');
 fs.writeFileSync(path.join(root,'dirty.js'),'');
 const messages=[],index={candidate:{sources:['candidate source.js'],tests:[]}};
 const log=line=>messages.push(line);
 assert.equal(changedPlan(root,log,index,'review-base'),0);
 assert.deepEqual(messages,['node tools/run-local-tests.cjs --feature candidate --quiet']);
 assert.throws(()=>changedPlan(root,log,index,'not-a-local-ref'),/Could not resolve/);
 assert.deepEqual(parse(['--changed-from','review-base']),{'changed-from':'review-base'});
 for(const args of [['--changed-from'],['--changed','--changed-from','review-base'],['--changed-from','--help']])assert.throws(()=>parse(args),/Usage/);
}));

test('route directory mapping covers descendants but not similarly named siblings',()=>fixture(root=>{
 const {execFileSync}=require('node:child_process');
 const {changedPlan}=require('../tools/run-local-tests.cjs');
 const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:'pipe'});
 git('init','-q');git('add','-A');
 git('-c','user.email=fixture@example.test','-c','user.name=Fixture','commit','-qm','fixture');
 for(const dir of ['v5-preview/routes','v5-preview/routes-archive'])fs.mkdirSync(path.join(root,dir));
 for(const file of ['routes/unova-anville-town.json','routes-archive/unova-anville-town.json','v5-route-data.js'])fs.writeFileSync(path.join(root,'v5-preview',file),'');
 const out=[],all=require('../tools/companion-features.json');
 assert.equal(changedPlan(root,line=>out.push(line),all),2);
 assert.equal(out[0],'node tools/run-local-tests.cjs --feature map-navigation,npc-trainers --quiet');
 assert.ok(out.includes('  "v5-preview/routes-archive/unova-anville-town.json"'));
 assert.ok(!out.includes('  "v5-preview/routes/unova-anville-town.json"'));
 assert.ok(!out.includes('  "v5-preview/v5-route-data.js"'));
}));

test('changed execution runs shared tests once and stops before running when paths are unmapped',()=>fixture(root=>{
 const {execFileSync}=require('node:child_process'),{changedPlan,parse}=require('../tools/run-local-tests.cjs');
 const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:'pipe'});
 git('init','-q');git('add','-A');git('-c','user.email=fixture@example.test','-c','user.name=Fixture','commit','-qm','initial');
 const unit='v5-preview/tests/z.test.cjs',source='tracked-source.js';
 const index={one:{sources:[source],tests:[unit],browser:['browser-smoke.cjs']},two:{sources:[source],tests:[unit]}};
 fs.writeFileSync(path.join(root,source),'');
 const args=[],messages=[],log=line=>messages.push(line),execute=true;
 const spawn=(cmd,files)=>{args.push(...files);return {status:0}};
 assert.equal(changedPlan(root,log,index,undefined,{execute,spawn}),0);
 assert.deepEqual(args.filter(a=>a.endsWith('z.test.cjs')),[path.join(root,unit)]);
 assert.ok(messages.includes('  browser-smoke.cjs'));
 assert.ok(!args.includes('browser-smoke.cjs'));
 fs.writeFileSync(path.join(root,'unmapped.js'),'');
 args.length=0;
 assert.equal(changedPlan(root,log,index,undefined,{execute,spawn}),2);
 assert.deepEqual(args,[]);
 assert.ok(messages.some(line=>line.startsWith('No tests ran')));
 assert.deepEqual(parse(['--changed','--run']),{changed:true,execute:true});
 assert.deepEqual(parse(['--changed-from','HEAD~1','--run']),{'changed-from':'HEAD~1',execute:true});
 for(const mode of [['--run'],['--features','--run'],['--changed','--run','--quiet']])assert.throws(()=>parse(mode),/Usage/);
}));

test('committed execution tests the clean branch, not uncommitted code',()=>fixture(root=>{
 const {execFileSync}=require('node:child_process'),{changedPlan}=require('../tools/run-local-tests.cjs');
 const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:'pipe'});
 const commit=message=>git('-c','user.email=fixture@example.test','-c','user.name=Fixture','commit','-qm',message);
 git('init','-q');git('add','-A');commit('initial');
 const unit='tests/a.test.cjs';
 fs.writeFileSync(path.join(root,unit),"require('node:test')('changed unit',()=>{});");
 git('add',unit);commit('changed test');
 const index={sample:{sources:[],tests:[unit]}},messages=[],log=line=>messages.push(line);
 const execute=true;
 assert.equal(changedPlan(root,log,index,'HEAD~1',{execute}),0);
 assert.ok(messages.includes('# pass 1'));
 fs.appendFileSync(path.join(root,unit),"\nthrow Error('must not run dirty code');\n");
 assert.throws(()=>changedPlan(root,log,index,'HEAD~1',{execute}),/clean checkout/);
}));
