const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),F=require('../v5-fossils.js'),E=require('../v5-fossil-revival-evidence.js'),L=require('../v5-locations.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const q=(id,s=[],d={})=>R.areaNonwildAcquisition(rs,id,s,d,F,E);
test('area opportunity references cover 35 areas without mutating canonical records',()=>{
 const before=JSON.stringify(rs),rows=rs.flatMap(r=>q(r.id));a.equal(rows.length,78);a.equal(new Set(rows.map(x=>x.areaId)).size,35);a.equal(JSON.stringify(rs),before);
 a.equal(q('hoenn:route-101').length,3);a.equal(q('kanto:route-2')[0].method,'trade');a.equal(q('unova:route-15').length,0);
 a.deepEqual(q('unova:dreamyard').map(x=>[x.name,x.method]),[['Panpour','gift'],['Pansage','gift'],['Pansear','gift']]);
 a.deepEqual(q('unova:nuvema-town').map(x=>[x.name,x.method]),[['Oshawott','starter'],['Snivy','starter'],['Tepig','starter']]);
 a.ok(q('unova:route-7').some(x=>x.name==='Emolga'&&x.method==='trade'));
});
test('fossil pickups and revival stations are distinct; conflicting references excluded',()=>{
 a.equal(q('kanto:mt-moon').filter(x=>x.method==='fossil-pickup').length,2);
 a.ok(q('kanto:mt-moon').every(x=>x.detail.includes('Alternative choice')));
 a.equal(q('kanto:cinnabar-island').filter(x=>x.method==='fossil-revival').length,9);
 a.equal(q('johto:ruins-of-alph').filter(x=>x.method==='fossil-revival').length,0);
 a.ok(!q('hoenn:lavaridge-town').some(x=>['Wynaut','Wobbuffet'].includes(x.name)));
});
test('read-only status uses unique imported identity and preserves existing encounter and objective totals',()=>{
 const r=rs.find(x=>x.id==='kanto:celadon-city'),species=[{id:9000,name:'Eevee',obtainable:true,locations:[]}],dex={9000:{ot:true}},before=JSON.stringify(dex);
 const collection=L.areaCollection(r,species,dex,{},R);
 a.equal(q(r.id,species,dex)[0].dexStatus,'ot-recorded');
 a.equal(q(r.id,[...species,{id:133,name:'Eevee'}],dex)[0].dexStatus,'unresolved');
 a.equal(q(r.id,[...species,{id:9000,name:'Abra'}],dex)[0].dexStatus,'unresolved');
 a.equal(JSON.stringify(dex),before);a.ok(!collection.pokemon.some(x=>x.id===9000));a.equal(JSON.stringify(L.areaCollection(r,species,dex,{},R)),JSON.stringify(collection));
});
test('shared route and challenge UI validates active area and exact reference without recording completion',()=>{
 const ui=read('v5-route-library-ui.js'),s=ui.indexOf('window.v5AreaNonwildPanel=function'),e=ui.indexOf('function areaCollectPanel',s),opened=[];let listener,sub='Playthrough';
 const win={v5ChallengeContext:()=>({route:{id:'kanto:celadon-city'}}),v5OpenRequestedSpecies:n=>opened.push(n),v5OpenAreaCheckpoint:k=>opened.push(k)};
 const panel=new Function('A','rs','v5Data','p','V5Fossils','V5FossilRevivalEvidence','details','esc','L','document','sub','prefs','window',ui.slice(s,e)+';return window.v5AreaNonwildPanel;')(R,rs,()=>[{id:9000,name:'Eevee'}],()=>({dex:{9000:{seen:true}}}),F,E,(t,b)=>t+b,String,(u,t)=>t,{addEventListener:(_,fn)=>listener=fn},sub,()=>({id:'kanto:celadon-city'}),win);
 const r=rs.find(x=>x.id==='kanto:celadon-city'),html=panel(r),row=q(r.id)[0];
 a.ok(html.includes('Seen; OT not marked'));a.ok(html.includes('not wild encounters, mandatory catches'));a.ok(read('v5-challenge-ui.js').includes("window.v5AreaNonwildPanel?.(r)"));
 const click=(key,v)=>listener({target:{closest:()=>({dataset:{[key]:JSON.stringify(v)}})}});
 click('areaNonwildSpecies',[r.id,row.id,'Eevee']);click('areaNonwildSpecies',[r.id,row.id,'Abra']);click('areaNonwildSpecies',['johto:goldenrod-city',row.id,'Eevee']);click('areaNonwildItem',[r.id,row.id,row.itemKey]);a.equal(JSON.stringify(opened),JSON.stringify(['Eevee',row.itemKey]));
});
