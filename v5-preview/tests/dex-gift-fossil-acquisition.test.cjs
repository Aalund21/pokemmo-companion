const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),D=require('../v5-starter-dex.js'),F=require('../v5-fossils.js'),E=require('../v5-fossil-revival-evidence.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
test('canonical gifts and fossil species resolve uniquely in national names',()=>{
 const h=read('index.html'),s=h.indexOf('const names='),e=h.indexOf(';',s),names=new Function(h.slice(s,e)+';return names;')(),I=D.build(names,[],rs),before=JSON.stringify(rs);
 const gifts=[...I.values()].flatMap(x=>R.npcGiftAcquisition(rs,x.name)),fossils=[...I.values()].map(x=>R.fossilDexAcquisition(rs,x.name,F,E)).filter(Boolean);
 a.equal(gifts.length,22);a.deepEqual(gifts.filter(x=>x.areaId==='unova:dreamyard').map(x=>x.species).sort(),['Panpour','Pansage','Pansear']);a.deepEqual(gifts.filter(x=>x.areaId==='unova:nuvema-town').map(x=>x.species).sort(),['Oshawott','Snivy','Tepig']);a.equal(fossils.length,9);a.ok(fossils.every(q=>q.stations.length===4));a.ok(fossils.every(q=>q.stations.every(s=>s.region!=='Johto')));a.equal(JSON.stringify(rs),before);
 a.ok(h.indexOf('src="v5-fossils.js"')<h.indexOf('src="v5-starter-dex-ui.js"'));a.ok(h.indexOf('src="v5-fossil-revival-evidence.js"')<h.indexOf('src="v5-starter-dex-ui.js"'));
});
test('gift, egg, starter and purchase methods stay distinct; conflicted egg is not guessed',()=>{
 a.equal(R.npcGiftAcquisition(rs,'Eevee').length,2);a.equal(R.npcGiftAcquisition(rs,'Chansey')[0].method,'egg');a.equal(R.npcGiftAcquisition(rs,'Mudkip')[0].method,'starter');a.equal(R.npcGiftAcquisition(rs,'Magikarp')[0].method,'purchase');a.equal(R.npcGiftAcquisition(rs,'Wynaut').length,0);a.equal(R.npcGiftAcquisition(rs,'Wobbuffet').length,0);
});
test('stale or duplicate area and collectible evidence fails closed; fossil choice preserved',()=>{
 const r=rs.find(x=>x.id==='sinnoh:eterna-forest');
 a.equal(R.npcGiftAcquisition([...rs,r],'Chansey').length,0);a.equal(R.npcGiftAcquisition(rs.map(x=>x===r?{...x,items:[]}:x),'Chansey').length,0);
 a.ok(R.fossilDexAcquisition(rs,'Omanyte',F,E).pickups.some(q=>q.areaId==='kanto:mt-moon'&&q.choiceGroup));
 a.equal(R.fossilDexAcquisition(rs,'Omastar',F,E),null);
});
test('fossil UI navigation rejects unconfirmed stations and wrong selection',()=>{
 const ui=read('v5-starter-dex-ui.js'),st=ui.indexOf('function otherAcquisitionPanel'),en=ui.indexOf('function evolutionPlanningPanel',st);let listener;const opened=[],x={id:138,name:'Omanyte'};
 const view=new Function('V5RouteTools','V5Routes','V5Fossils','V5FossilRevivalEvidence','V5FlyTargets','V5PathGraph','details','esc','L','document','sub','prefs','index','window',ui.slice(st,en)+';return otherAcquisitionPanel;')(R,rs,F,E,{sharedTargetIndex:()=>({resolve:(r,a)=>({id:r+'|'+a})})},{key:()=>{}},(t,b)=>t+b,String,(u,t)=>t,{addEventListener:(_,fn)=>listener=fn},'Find Pokémon',()=>({selected:138}),()=>new Map([[138,x]]),{v5OpenAreaReference:a=>opened.push(a),v5OpenAreaCheckpoint:a=>opened.push(a)});
 const body=view(x);a.ok(body.includes('Helix Fossil'));a.ok(body.includes('Johto revival station remains unconfirmed'));a.ok(body.includes('Alternative choice'));
 const q=R.fossilDexAcquisition(rs,x.name,F,E),click=v=>listener({target:{closest:()=>({dataset:{starterOtherAcquisition:JSON.stringify(v)}})}});
 click([138,'station','kanto:cinnabar-island','kanto:cinnabar-island']);click([138,'station','johto:ruins-of-alph','johto:ruins-of-alph']);click([139,'station','kanto:cinnabar-island','kanto:cinnabar-island']);click([138,'pickup',q.pickups[0].itemKey,q.pickups[0].areaId]);
 a.equal(opened.length,2);a.equal(opened[0],'kanto:cinnabar-island');a.equal(opened[1],q.pickups[0].itemKey);
});

test('Goldenrod Eevee migration preserves one acquisition and rejects conflicting canonical evidence',()=>{
 const old=rs.find(r=>r.id==='johto:goldenrod-city'),item={"id":"bill-eevee","name":"Eevee","kind":"gift","location":"Bill's house west of Pokémon Center","quantity":null,"requires":null,"requirementsUnknown":true,"source":"https://pokemmo.fandom.com/wiki/Goldenrod_City","note":"Community reference lead; current availability and precise tile unverified. Meet Bill in Ecruteak City first according to community sources."};
 const modern={...old,items:[...old.items.filter(i=>i.id!==item.id),item],navigationNotes:["Gym maze and return dialogue after battle need pre-completion verification. Radio Tower and underground are separate maps. Eevee gift indexed; reported prerequisite is meeting Bill in Ecruteak City."]};
 const lookup=row=>R.npcGiftAcquisition(rs.map(r=>r===old?row:r),'Eevee').filter(x=>x.areaId===old.id);
 a.equal(lookup(modern).length,1);a.equal(lookup(modern)[0].itemKey,JSON.stringify([old.id,'items',item.id]));
 a.equal(lookup({...modern,navigationNotes:old.navigationNotes}).length,1);
 a.equal(lookup({...modern,items:[...modern.items,item]}).length,0);
 a.equal(lookup({...modern,navigationNotes:old.navigationNotes,items:modern.items.map(i=>i.id===item.id?{...i,location:'changed'}:i)}).length,0);
 a.equal(lookup({...modern,items:modern.items.filter(i=>i.id!==item.id)}).length,0);
});
