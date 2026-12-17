const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const mon=(id,name,extra={})=>({object_id:id,species_name:name,form_id:0,location:'pc',level:30,gender:0,...extra});
const q=(area,records,options)=>R.npcTradeCandidates(rs,area,R.npcTradeReferences(rs,area)[0].id,records,options);
test('trade offers are read-only, private and exclude duplicate, consumed and account storage records',()=>{
 const rows=[mon('a','Abra'),mon('b','Abra',{shiny:true}),mon('c','Abra',{location:'accountPC'}),mon('d','Abra'),mon('d','Abra'),mon('e','Abra'),mon('f','Ralts'),mon('g','Abra',{location:'party'}),mon('h','Abra')],before=JSON.stringify(rows);
 const x=q('kanto:route-2',rows,{consumedIds:['e'],reservedIds:['h']});
 a.equal(x.rows.length,4);a.equal(x.rows.filter(p=>p.protected).length,3);a.equal(x.excluded,4);a.equal(JSON.stringify(rows),before);a.ok(!('object_id' in x.rows[0]));a.equal(x.rows[0].protected,false);
});
test('explicit gender restrictions exclude known mismatches and flag unknown gender',()=>{
 const x=q('johto:blackthorn-city',[mon('a','Dragonair'),mon('b','Dragonair',{gender:1}),mon('c','Dragonair',{gender:null})]);
 a.equal(x.rows.length,2);a.ok(x.rows[1].reasons.some(y=>y.includes('gender')));
});
test('conflict, incomplete terms and missing snapshots cannot yield offers',()=>{
 a.equal(q('unova:route-15',[]).status,'manual-review');a.equal(q('unova:nacrene-city',[]).status,'manual-review');a.equal(q('kanto:route-2',undefined).status,'no-snapshot');a.equal(R.npcTradeCandidates(rs,'kanto:route-2','fake',[]).status,'no-trade');
});
test('new source-listed offers match only the requested Pokémon',()=>{
 const x=q('unova:driftveil-city',[mon('a','Minccino'),mon('b','Basculin')]);a.equal(x.status,'compared');a.equal(x.rows.length,1);
});
test('trade comparison panel renders snapshot timestamp and protected warning only',()=>{
 const ui=read('v5-route-library-ui.js'),start=ui.indexOf('function ownedTradeCandidatePanel'),end=ui.indexOf('function nonbattleNPCPanel',start);
 const view=new Function('A','rs','V','v5Data','V5Optimizer','v5Loaded','timeText','esc','details','v5ReadNotice',ui.slice(start,end)+';return ownedTradeCandidatePanel;')(R,rs,()=>({drafts:{}}),()=>({records:[mon('a','Abra',{shiny:true})]}),{consumedParents:()=>({owned:new Set()}),reservationIndex:()=>({owned:new Set()})},{owned:{importedAt:'2026-12-04'}},String,String,(t,b)=>t+b,()=>'No snapshot');
 const html=view(rs.find(r=>r.id==='kanto:route-2'),R.npcTradeReferences(rs,'kanto:route-2')[0]);
 a.ok(html.includes('2026-12-04'));a.ok(html.includes('Protected or reserved'));a.ok(html.includes('Snapshot only'));
});
