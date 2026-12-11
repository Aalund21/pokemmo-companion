const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../v5-route-tools.js');
const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const {entries,notes}=require('../reference/historical-npc-and-area-review-20261206.json'),{leads}=require('../reference/historical-item-review-20261206.json');
test('historical NPC provenance is complete, unique and separate from objectives',()=>{
 a.equal(entries.length,22);a.equal(entries.filter(x=>x.pr===189).length,2);a.equal(entries.filter(x=>x.pr===190).length,19);a.equal(entries.filter(x=>x.pr===223).length,1);
 a.equal(new Set(entries.map(x=>x.area+'/'+x.interaction.id)).size,22);
 for(const e of entries){const r=rows.find(x=>x.id===e.area),n=e.interaction;a.ok(r);a.equal(e.status,'historical-review-only');a.ok(n.id&&n.name&&n.role&&n.verification);a.match(n.source,/^https:\/\//);a.deepEqual(e.endpoints.map(x=>x.itemId),n.itemIds);
  for(const q of e.endpoints){const items=r.items.filter(i=>i.id===q.itemId),historical=leads.filter(i=>i.area===e.area&&i.historicalId===q.itemId);a.equal(items.length+historical.length,1,e.area+'/'+q.itemId);a.equal(q.disposition,items.length?'canonical-item':'historical-item-ledger');}
 }
});
test('historical area notes retain sources without implying new pathfinding edges',()=>{
 a.equal(notes.length,16);a.equal(new Set([...entries,...notes].map(x=>x.area)).size,17);
 for(const n of notes){a.ok(rows.some(r=>r.id===n.area));a.equal(n.status,'historical-review-only');a.ok(n.note&&n.sources.length);a.ok(n.sources.every(s=>s.startsWith('https://')));}
});
test('unverified Floria reward group retains all three unresolved endpoints',()=>{
 const e=entries.find(x=>x.pr===223),r=rows.find(x=>x.id===e.area);a.deepEqual(e.interaction.itemIds,['pots','oran','pecha']);
 for(const id of e.interaction.itemIds){const i=r.items.find(i=>i.id===id);a.equal(i.requires,null);a.equal(i.requirementsUnknown,true);a.equal(A.completion(r,'items',i,{}).done,false);}
});
