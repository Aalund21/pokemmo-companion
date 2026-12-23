const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{bundleHtml,safe}=require('../build-hosted-bundles.cjs');
test('hosted bundles preserve script order, inline barriers, content identity and original strict scripts',()=>{
 const sources={'v5-a.js':'var trace=["a"]','v5-b.js':'trace.push("b")','v5-c.js':'"use strict";trace.push("c")','v5-d.js':'trace.push("d")','v5-e.js':'trace.push("e")'};
 const html='<script src="v5-a.js"></script>\n<script src="v5-b.js"></script><script>trace.push("inline")</script><script src="v5-c.js"></script><script src="v5-d.js"></script><script src="v5-e.js"></script>';
 const r=bundleHtml(html,name=>sources[name]);assert.equal(r.original,5);assert.equal(r.requests,3);assert.equal(r.files.size,2);
 const ctx=vm.createContext({});for(const m of r.html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]?r.files.get(m[1])||sources[m[1]]:m[2]).runInContext(ctx);
 assert.equal(JSON.stringify(ctx.trace),'["a","b","inline","c","d","e"]');
 const again=bundleHtml(html,name=>sources[name]);assert.deepEqual([...r.files.keys()],[...again.files.keys()]);
 const revised=bundleHtml(html,name=>name==='v5-b.js'?'trace.push("updated")':sources[name]);assert.notEqual([...r.files.keys()][0],[...revised.files.keys()][0]);assert.equal([...r.files.keys()][1],[...revised.files.keys()][1]);
 assert.equal(safe('/* a */\n"use strict";'),false);assert.equal(safe('const x=document.currentScript'),false);
});
test('real startup plan covers every original script in order with bounded group sizes and valid classic syntax',()=>{
 const dir=path.join(__dirname,'..'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8'),r=bundleHtml(html,name=>fs.readFileSync(path.join(dir,name),'utf8'));
 const names=[...html.matchAll(/<script src="(v5-[a-z0-9-]+\.js)"><\/script>/g)].map(m=>m[1]);assert.deepEqual(r.groups.flat(),names);
 const startupAssets=new Set([...r.html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi),...r.html.matchAll(/<link\b[^>]*\bhref="(icon-(?:192|512)\.png)"/gi)].map(m=>m[1].replace(/^\.\//,'')));
 assert.ok(startupAssets.size>=5&&startupAssets.size<70,'Hosted benchmark counts startup scripts and icons together');
 assert.ok(r.requests<r.original);assert.ok(r.groups.every(g=>g.length<=18));
 for(const group of r.groups.filter(g=>g.length>1))assert.ok(group.reduce((n,name)=>n+fs.statSync(path.join(dir,name)).size,0)<=524288);
 assert.deepEqual([...r.html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]),[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]));
 for(const [name,source] of r.files){assert.match(name,/^v5-hosted-bundle-[a-f0-9]{24}\.js$/);new vm.Script(source)}
});

test('hosted revision stamp is exact, optional and rejects duplicate metadata',()=>{
 const {stampRevision}=require('../build-hosted-bundles.cjs'),html='<html><head></head><body></body></html>',sha='a'.repeat(40);
 assert.equal(stampRevision(html,sha),'<html><head><meta name="companion-build-revision" content="'+sha+'"></head><body></body></html>');
 for(const invalid of [undefined,'','<script>','A'.repeat(40),'a'.repeat(39)])assert.equal(stampRevision(html,invalid),html);
 assert.throws(()=>stampRevision(stampRevision(html,sha),'b'.repeat(40)),/Invalid revision stamp target/);
 assert.throws(()=>stampRevision('<body></body>',sha),/Invalid revision stamp target/);
});

test('small scripts pack efficiently without changing byte limits or execution order',()=>{
 const names=Array.from({length:36},(_,i)=>'v5-small-'+i+'.js'),html=names.map(n=>'<script src="'+n+'"></script>').join('\n');
 const source=Object.fromEntries(names.map((n,i)=>[n,'trace.push('+i+');']));
 const result=bundleHtml(html,n=>source[n]);assert.equal(result.requests,2);assert.deepEqual(result.groups.map(g=>g.length),[18,18]);
 const ctx=vm.createContext({trace:[]});for(const bundled of result.files.values())new vm.Script(bundled).runInContext(ctx);
 assert.equal(JSON.stringify(ctx.trace),JSON.stringify(names.map((_,i)=>i)));
 const large='/*'+ 'x'.repeat(60000)+'*/';const bounded=bundleHtml(html,n=>source[n]+large);
 assert.ok(bounded.groups.every(g=>g.length<=8));assert.deepEqual(bounded.groups.flat(),names);
});
