const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js'),T=require('../v5-fly-target-links.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const targets=T.makeTargetIndex(rs,(r,n)=>JSON.stringify([r.toLowerCase(),n.toLowerCase()]));
const x={id:133,name:'Eevee',locations:[{region_name:'Kanto',location_name:'Celadon City',type:'grass'},{region_name:'Kanto',location_name:'Celadon City',location_name_full:'Celadon City B2F',type:'grass'}],hints:[]},row={entries:[{method:'gift',record:{region:'Kanto',area:'Celadon City',location:'Rooftop',source:'https://example.com'}}]};
const rows=D.acquisitionTravelTargets(x,row,null,new Map(),targets),known=rows.find(q=>q.target),unknown=rows.find(q=>!q.target);
test('group exact areas and methods without guessing a floor',()=>{
 a.equal(rows.length,2);a.equal(known.notes.length,2);a.equal(unknown.area,'Celadon City B2F');a.equal(unknown.target,null);
 const later={id:134,name:'Vaporeon',locations:[],hints:[]},earlier={...x,imported:{id:9001}},q=D.acquisitionTravelTargets(later,{entries:[]},{paths:[{id:9001}]},new Map([[133,earlier]]),targets);
 a.ok(q.every(t=>t.notes.every(n=>n.method==='Earlier form: Eevee')));
});
test('one explicit same-region target may invoke planner, unknown and interregional never do',()=>{
 let calls=0;const plan=()=>{calls++;return {status:'available',options:[{method:'walk',status:'available',start:{area:'Route 7'},walkingTransitions:1,reasons:[]}]}};
 a.equal(D.acquisitionTravelReview(rows,unknown.key,{from:'a',region:'Kanto'},plan).status,'unresolved');a.equal(D.acquisitionTravelReview(rows,known.key,{from:'a',region:'Unova'},plan).status,'interregional');a.equal(D.acquisitionTravelReview(rows,known.key,{},plan).status,'choose-start');a.equal(calls,0);
 a.equal(D.acquisitionTravelReview(rows,known.key,{from:'a',region:'Kanto'},plan).options[0].walkingTransitions,1);a.equal(calls,1);
});
test('revisit reminders require exact target and nonblank reason; removal does not change tracker',()=>{
 const q=D.updateAcquisitionRevisit([],{speciesId:133,target:known.key,reason:' After Cut '},rows);a.equal(q.length,1);a.equal(q[0].reason,'After Cut');
 a.equal(D.updateAcquisitionRevisit(q,{speciesId:133,target:unknown.key,reason:'No'},rows).length,1);a.equal(D.updateAcquisitionRevisit(q,{speciesId:133,target:known.key,reason:' '},rows)[0].reason,'After Cut');a.equal(D.updateAcquisitionRevisit(q,{speciesId:133,target:known.key},rows,true).length,0);
});
test('shared Fly API reads the saved origin and landing states without writing drafts',()=>{
 const ui=read('v5-fly-approach-ui.js'),start=ui.indexOf('function reviewContext()'),end=ui.indexOf('globalThis.V5FlyNavigation=',start),f={region:'Kanto',from:'origin',departure:'yes',landings:[{areaId:'landing',state:'yes'},{areaId:'other',state:'yes'}]},before=JSON.stringify(f),calls=[];
 const engine={nodes:[{id:'origin',region:'Kanto'},{id:'dest',region:'Kanto'},{id:'landing',region:'Kanto'},{id:'other',region:'Unova'}],plan:v=>{calls.push(v);return {status:'available',options:[]}}};
 const api=new Function('V','planner','savedLandings','tri',ui.slice(start,end)+';return {reviewContext,reviewTarget};')(()=>({drafts:{flyApproachV5:f}}),()=>engine,f=>f.landings,x=>x==='yes'?true:x==='no'?false:undefined);
 a.equal(api.reviewContext().from,'origin');a.equal(api.reviewTarget('other').status,'interregional');a.equal(api.reviewTarget('dest').status,'available');a.equal(calls.length,1);a.equal(JSON.stringify(calls[0].landings),JSON.stringify([{areaId:'landing',unlocked:true}]));a.equal(calls[0].departureAccess,true);a.equal(JSON.stringify(f),before);
});
