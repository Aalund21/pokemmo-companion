const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),E=require('../v5-reviewed-route-evidence.js');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const routes=()=>JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
test('canonical route data is literal JSON and two review observations attach without changing other fields',()=>{
 const rs=routes(),before=JSON.parse(JSON.stringify(rs)),q=E.apply(rs);a.deepEqual(q.attached,['unova:route-4','unova:desert-resort']);a.deepEqual(q.skipped,[]);
 for(let i=0;i<rs.length;i++){const r=rs[i];if(q.attached.includes(r.id)){a.equal(r.gameplayEvidence.transitions.length,0);delete r.gameplayEvidence;}a.deepEqual(r,before[i]);}
});
test('review overlay does not overwrite existing, duplicated, or absent route records',()=>{
 const existing={id:'unova:route-4',gameplayEvidence:{kind:'new canonical'}},rs=[existing,{id:'unova:desert-resort'},{id:'unova:desert-resort'}];
 a.deepEqual(E.apply(rs),{attached:[],skipped:['unova:route-4','unova:desert-resort']});a.equal(existing.gameplayEvidence.kind,'new canonical');a.equal(rs[1].gameplayEvidence,undefined);a.deepEqual(E.apply([]).attached,[]);
});
test('overlay is repeat-safe and independent of previously returned mutable data',()=>{
 const first=routes(),q=E.apply(first);a.deepEqual(E.apply(first).attached,[]);first.find(r=>r.id===q.attached[0]).gameplayEvidence.observations.length=0;
 const second=routes();E.apply(second);a.ok(second.find(r=>r.id===q.attached[0]).gameplayEvidence.observations.length>0);
});
test('browser mounts review overlay after canonical data and before route consumers',()=>{
 const s=read('index.html'),data=s.indexOf('src="v5-route-data.js"'),overlay=s.indexOf('src="v5-reviewed-route-evidence.js"'),apply=s.indexOf('V5ReviewedRouteEvidence.apply(V5Routes);'),ui=s.indexOf('src="v5-route-library-ui.js"');
 a.ok(data>=0&&data<overlay&&overlay<apply&&apply<ui);a.equal(s.split('V5ReviewedRouteEvidence.apply(V5Routes);').length,2);
});
