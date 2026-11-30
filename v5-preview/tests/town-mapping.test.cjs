const test=require('node:test'),a=require('node:assert/strict'),M=require('../v5-town-mapping.js');test('projective correction maps all four selected ground corners and rejects invalid geometry',()=>{const corners=[[.3,0],[.7,0],[.9,1],[.1,1]],p=M.calibration({corners,confirmed:true});for(const [i,uv] of [[0,[0,0]],[1,[1,0]],[2,[1,1]],[3,[0,1]]])a.ok(M.project(p,...uv).every((v,j)=>Math.abs(v-corners[i][j])<1e-8));a.throws(()=>M.calibration({corners:[p[0],p[2],p[1],p[3]],confirmed:true}));const input=new Uint8ClampedArray([1,2,3,255,4,5,6,255,7,8,9,255,10,11,12,255]);a.deepEqual(M.rectify(input,2,2,{corners:[[0,0],[1,0],[1,1],[0,1]],confirmed:true},2,2),input)});test('private evidence preserves provenance and distinct area transitions without nav coordinates',()=>{const q={format:'pokemmo-town-evidence-v1',region:'Synthetic',area:'Town',observations:[{section:'Runway',terrain:'Runway / paving',source:'Synthetic video',start:1,end:3,evidence:'Visible',note:'Not collision verified'}],transitions:[{from:'Town',to:'Route',source:'Synthetic video',start:3,end:4,evidence:'HUD observed',note:'Label changed'}]};a.deepEqual(M.packet(q),q);a.throws(()=>M.packet({...q,transitions:[{...q.transitions[0],evidence:'Assumed'}]}))});
test('reviewed HUD changes block joining different areas and same-label interiors',()=>{let r=[];r=M.hudSample(r,{seconds:1,label:'Synthetic Town',environment:'CITY',confirmed:true});r=M.hudSample(r,{seconds:5,label:'Synthetic Route',environment:'CITY',confirmed:true});a.equal(M.hudBoundary(r,1,5).blocked,true);a.equal(M.hudBoundary(r,2,4).reviewed,0);r=M.hudSample(r,{seconds:10,label:'Synthetic Town',environment:'INSIDE',instance:'House A',confirmed:true});r=M.hudSample(r,{seconds:20,label:'Synthetic Town',environment:'INSIDE',instance:'House B',confirmed:true});a.equal(M.hudBoundary(r,10,20).blocked,true);a.equal(M.hudBoundary(r,10,19).blocked,false)});

test('ground output dimensions follow reviewed tile proportions rather than screen aspect',()=>{a.deepEqual(M.groundSize(12,6),{width:96,height:48});a.deepEqual(M.groundSize(6,12),{width:48,height:96});a.deepEqual(M.groundSize(8,8),{width:96,height:96});a.deepEqual(M.groundSize(12,6,768),{width:768,height:384});for(const pair of [[0,4],[2.5,4],[NaN,4],[129,1],[1,128]])a.throws(()=>M.groundSize(...pair));});

test('HUD OCR accepts only unique exact known labels with standalone environment',()=>{
 const labels=M.hudLabels('Mistralton City\nChargestone Cave');
 a.deepEqual(M.hudCandidate(['MISTRALTON CITY','CITY','Private player'],labels),{status:'Candidate',label:'Mistralton City',environment:'CITY'});
 a.deepEqual(M.hudCandidate(['Mistralton C1ty','CITY'],labels),{status:'Unknown'});
 a.deepEqual(M.hudCandidate(['Mistralton City','Chargestone Cave','CITY'],labels),{status:'Ambiguous'});
 a.deepEqual(M.hudCandidate(['Mistralton City','CITY','INSIDE'],labels),{status:'Ambiguous'});
 a.deepEqual(M.hudCandidate(['Mistralton City'],labels),{status:'Unknown'});
 a.throws(()=>M.hudLabels('Town\ntown'));
});
test('HUD sample grouping preserves unknown gaps and never creates confirmed boundaries',()=>{
 const s={status:'Candidate',label:'Mistralton City',environment:'CITY'};
 const r=M.hudRuns([{...s,seconds:1},{...s,seconds:3},{status:'Unknown',seconds:5},{...s,seconds:7},{...s,seconds:13}],2);
 a.deepEqual(r.map(x=>[x.first,x.last,x.count,x.status]),[[1,3,2,'Candidate'],[5,5,1,'Unknown'],[7,7,1,'Candidate'],[13,13,1,'Candidate']]);
 a.equal(r.every(x=>!Object.hasOwn(x,'confirmed')),true);
 a.throws(()=>M.hudRuns([{...s,seconds:3},{...s,seconds:1}],2));
});

test('regional HUD catalog combines official names and route references without crossing regions',()=>{
 const species=[{locations:[{region_name:'Unova',location_name:'Chargestone Cave',location_name_full:'Chargestone Cave B1F'},{region_name:'Kanto',location_name:'Route 1'},{region_name:'Unova',location_name:'Mistralton City'}]}];
 const routes=[{region:'Unova',name:'Route 7',connections:[{name:'Mistralton City'},{region:'Kanto',name:'Pallet Town'}]},{region:'Kanto',name:'Route 1',connections:[]}];
 const rows=M.hudCatalog('Unova',species,routes,'mistralton city\nPrivate Interior');
 a.deepEqual(rows.find(x=>x.label==='Mistralton City').sources,['Official encounters','Listed destination','Manual label']);
 a.ok(rows.some(x=>x.label==='Chargestone Cave B1F'));a.ok(rows.some(x=>x.label==='Private Interior'));a.ok(!rows.some(x=>x.label==='Route 1'||x.label==='Pallet Town'));
 a.equal(M.hudCandidate(['Mistralton City','CITY'],rows.map(x=>x.label)).status,'Candidate');
 a.throws(()=>M.hudCatalog('Unknown',species,routes));
 const many=M.hudCatalog('Unova',[{locations:Array.from({length:150},(_,i)=>({region_name:'Unova',location_name:'Synthetic '+i}))}],[]);
 a.equal(many.length,150);a.equal(M.hudCandidate(['Synthetic 149','OTHER'],many.map(x=>x.label)).label,'Synthetic 149');
});
