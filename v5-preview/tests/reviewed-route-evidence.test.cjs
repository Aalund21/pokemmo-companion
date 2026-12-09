const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),E=require('../v5-reviewed-route-evidence.js');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const routes=()=>JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
test('canonical route data is literal JSON and seven reviewed area records attach without changing other fields',()=>{
 const rs=routes(),before=JSON.parse(JSON.stringify(rs)),q=E.apply(rs);a.deepEqual(q.attached,["unova:route-4","unova:desert-resort","unova:nuvema-town","unova:route-1","unova:accumula-town","unova:route-6","unova:route-8"]);a.deepEqual(q.skipped,[]);
 for(let i=0;i<rs.length;i++){const r=rs[i];if(q.attached.includes(r.id)){a.equal(r.gameplayEvidence.transitions.length,0);delete r.gameplayEvidence;}a.deepEqual(r,before[i]);}
});
test('review overlay does not overwrite existing, duplicated, or absent route records',()=>{
 const existing={id:'unova:route-4',gameplayEvidence:{kind:'new canonical'}},rs=[existing,{id:'unova:desert-resort'},{id:'unova:desert-resort'}];
 a.deepEqual(E.apply(rs),{attached:[],skipped:["unova:route-4","unova:desert-resort","unova:nuvema-town","unova:route-1","unova:accumula-town","unova:route-6","unova:route-8"]});a.equal(existing.gameplayEvidence.kind,'new canonical');a.equal(rs[1].gameplayEvidence,undefined);a.deepEqual(E.apply([]).attached,[]);
});
test('overlay is repeat-safe and independent of previously returned mutable data',()=>{
 const first=routes(),q=E.apply(first);a.deepEqual(E.apply(first).attached,[]);first.find(r=>r.id===q.attached[0]).gameplayEvidence.observations.length=0;
 const second=routes();E.apply(second);a.ok(second.find(r=>r.id===q.attached[0]).gameplayEvidence.observations.length>0);
});
test('browser mounts review overlay after canonical data and before route consumers',()=>{
 const s=read('index.html'),data=s.indexOf('src="v5-route-data.js"'),overlay=s.indexOf('src="v5-reviewed-route-evidence.js"'),apply=s.indexOf('V5ReviewedRouteEvidence.apply(V5Routes);'),ui=s.indexOf('src="v5-route-library-ui.js"');
 a.ok(data>=0&&data<overlay&&overlay<apply&&apply<ui);a.equal(s.split('V5ReviewedRouteEvidence.apply(V5Routes);').length,2);
});

test('recovered Dec 4 observations retain limitations and do not imply a victory or calibrated route',()=>{
 const rs=routes();E.apply(rs);const ids=["unova:nuvema-town","unova:route-1","unova:accumula-town","unova:route-6","unova:route-8"];
 a.deepEqual(ids.map(id=>rs.find(r=>r.id===id).gameplayEvidence.observations.length),[2,1,2,1,3]);
 for(const id of ids){const e=rs.find(r=>r.id===id).gameplayEvidence;a.match(e.coordinateStatus,/Uncalibrated/);a.deepEqual(e.transitions,[]);a.equal(e.localGrids,undefined);}
 const rival=rs.find(r=>r.id==='unova:route-8').gameplayEvidence.observations[2].note;
 a.match(rival,/Emboar Lv.40 used Scald/);a.match(rival,/No victory or reward recorded/);
 a.match(rs.find(r=>r.id==='unova:route-6').gameplayEvidence.observations[0].note,/encounter method and exact location not established/);
});

test('recording timestamps preserve tenths without floating-point noise or minute-boundary overflow',()=>{
 const source=read('v5-route-library-ui.js'),begin=source.indexOf('function evidenceTime('),end=source.indexOf('function gameplaySectionPanel(',begin);
 a.ok(begin>=0&&end>begin);const time=new Function(source.slice(begin,end)+'return evidenceTime;')();
 for(const [n,expected] of [[0,'0:00'],[5.1,'0:05.1'],[38.9,'0:38.9'],[59.96,'1:00'],[60,'1:00'],[150.4,'2:30.4'],[200.6,'3:20.6'],[272,'4:32'],[NaN,'Unknown time'],[-1,'Unknown time'],[null,'Unknown time']])a.equal(time(n),expected);
});
