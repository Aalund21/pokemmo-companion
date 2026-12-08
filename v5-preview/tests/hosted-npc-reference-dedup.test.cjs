const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),A=require('../v5-route-tools.js');
const ui=fs.readFileSync(require.resolve('../v5-route-library-ui.js'),'utf8');
const start=ui.indexOf('function otherFixedInteractionRefs('),end=ui.indexOf('function areaQuickPanel(',start);
a.ok(start>=0&&end>start);
const other=new Function('A',ui.slice(start,end)+';return otherFixedInteractionRefs;')(A);
const route={id:'test:area',npcs:[{id:'npc',name:'Gift NPC',itemIds:['gift']},{name:'Unidentified source NPC'}],items:[{id:'gift',name:'Linked gift',kind:'gift'},{id:'standalone',name:'Standalone gift',kind:'gift'}],trainers:[],shopReferences:[{name:'Shop',items:[]}]};
test('named NPC and linked gift appear only in their card, standalone references remain',()=>{
 const before=JSON.stringify(route),checks={[JSON.stringify([route.id,'items','gift'])]:true},snapshot=JSON.stringify(checks);
 const rows=other(route,checks);
 a.deepEqual(rows.map(r=>r.name),['Unidentified source NPC','Shop','Standalone gift']);
 a.equal(A.npcInteractionCards(route,checks)[0].linked[0].status,'Marked collected');
 a.equal(JSON.stringify(route),before);a.equal(JSON.stringify(checks),snapshot);
});
test('unresolved linked gifts and conflicting NPC identities retain source references',()=>{
 const r={...route,npcs:[{id:'npc',name:'First',itemIds:['gift']},{id:'npc',name:'Second',itemIds:['gift']}]};
 a.deepEqual(other(r).map(x=>x.name),['First','Second','Shop','Linked gift','Standalone gift']);
 const duplicate={...route,items:[...route.items,{...route.items[0]}]};
 a.equal(other(duplicate).filter(x=>x.name==='Linked gift').length,2);
});
test('restored regional cards never repeat their exact linked item references in the other panel',()=>{
 const rs=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\\s*=\\s*/,'').replace(/;$/,''));
 let checked=0;
 for(const r of rs){const cards=A.npcInteractionCards(r),ids=new Set(cards.flatMap(n=>n.linked.map(i=>i.id)));const rows=other(r);
 for(const row of rows)if(row.kind==='Item interaction reference')a.ok(!ids.has(row.entry.id));
 checked+=ids.size;}
 a.ok(checked>100);a.ok(ui.includes('const otherRefs=otherFixedInteractionRefs(r,checks());'));
});
