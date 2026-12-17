const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),D=require('../v5-starter-dex.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
test('all known nonconflicting trade outputs appear in the actual national Pokédex, never as wild encounters',()=>{
 const h=read('index.html'),s=h.indexOf('const names='),e=h.indexOf(';',s),names=new Function(h.slice(s,e)+';return names;')(),I=D.build(names,[],rs),before=JSON.stringify(rs);
 const rows=[...I.values()].flatMap(x=>R.npcTradeAcquisition(rs,x.name));
 a.equal(rows.length,13);a.equal(rows.filter(x=>x.status==='source-listed').length,12);a.equal(rows.filter(x=>x.status==='incomplete').length,1);
 a.ok(rows.some(x=>x.output==='Emolga'&&x.input==='Boldore'));a.equal(JSON.stringify(rs),before);a.ok([...I.values()].every(x=>x.locations.length===0));
});
test('exact trade lookup excludes conflicted, stale and ambiguous area references',()=>{
 a.equal(R.npcTradeAcquisition(rs,'Rotom').length,0);a.equal(R.npcTradeAcquisition(rs,'Petilil')[0].input,null);
 a.equal(R.npcTradeAcquisition(rs,'Farfetch’d')[0].areaId,'kanto:vermilion-city');a.equal(R.npcTradeAcquisition(rs,'Farfetch').length,0);
 const r=rs.find(x=>x.id==='kanto:vermilion-city');a.equal(R.npcTradeAcquisition([...rs,r],"Farfetch'd").length,0);
 a.equal(R.npcTradeAcquisition(rs.map(x=>x===r?{...r,navigationNotes:[]}:x),"Farfetch'd").length,0);
});
test('tracked OT and seen state uses only imported species identity, not national number or trade result',()=>{
 const dex={83:{ot:true},9001:{seen:true}},before=JSON.stringify(dex);
 a.equal(R.npcTradeDexStatus(null,dex),'unresolved');a.equal(R.npcTradeDexStatus({id:9000},dex),'not-marked');
 a.equal(R.npcTradeDexStatus({id:9001},dex),'seen-recorded');a.equal(R.npcTradeDexStatus({id:83},dex),'ot-recorded');a.equal(JSON.stringify(dex),before);
});
test('trade detail validates selected species and exact reference before opening area',()=>{
 const ui=read('v5-starter-dex-ui.js'),start=ui.indexOf('function tradeAcquisitionPanel'),end=ui.indexOf('function otherAcquisitionPanel',start),opened=[];let listener;
 const x={id:83,name:'Farfetch’d',imported:{id:9001}};
 const panel=new Function('V5RouteTools','V5Routes','p','V5FlyTargets','V5PathGraph','details','esc','L','document','sub','prefs','index','window',ui.slice(start,end)+';return tradeAcquisitionPanel;')(R,rs,()=>({dex:{9001:{seen:true}}}),{sharedTargetIndex:()=>({resolve:(r,a)=>({id:r+'|'+a})})},{key:()=>{}},(t,b)=>t+b,String,(u,t)=>t,{addEventListener:(_,fn)=>listener=fn},'Find Pokémon',()=>({selected:83}),()=>new Map([[83,x]]),{v5OpenAreaReference:id=>opened.push(id)});
 const html=panel(x);a.ok(html.includes('Seen marked'));a.ok(html.includes('Plan walking'));a.ok(html.includes('Spearow'));a.ok(html.includes('does not establish OT credit'));
 const q=R.npcTradeAcquisition(rs,x.name)[0],click=v=>listener({target:{closest:()=>({dataset:{starterNpcTrade:JSON.stringify(v)}})}});
 click([83,q.areaId,q.id]);click([84,q.areaId,q.id]);click([83,'unova:route-15',q.id]);a.equal(opened.length,1);a.equal(opened[0],q.areaId);
});
