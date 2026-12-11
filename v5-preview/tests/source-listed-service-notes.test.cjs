const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../v5-route-tools.js');
const root=path.join(__dirname,'..'),rows=JSON.parse(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
test('five service notes preserve source and never add collectible objectives',()=>{
 const before=JSON.stringify(rows),expected=[["johto:violet-city","shards"],["hoenn:route-111","trainer-hill"],["hoenn:lavaridge-town","herb-shop"],["sinnoh:route-228","ultimate-tutor"],["sinnoh:floaroma-meadow","honey-sales"]];
 for(const [area,id] of expected){const r=rows.find(x=>x.id===area),notes=A.npcServiceNotes(r);a.equal(notes.length,1);a.equal(notes[0].id,id);a.equal(notes[0].source,r.source.revision||r.source.url);a.equal(A.npcServiceNotes({...r,navigationNotes:[]}).length,0);a.equal(A.npcServiceNotes({...r,source:{...r.source,revision:'changed'}}).length,0);a.ok(!notes[0].itemIds);}
 a.equal(rows.flatMap(A.npcServiceNotes).length,5);a.equal(JSON.stringify(rows),before);
 const honey=A.npcServiceNotes(rows.find(x=>x.id==='sinnoh:floaroma-meadow'))[0];a.match(honey.detail,/Separate from the existing Honey gift/);
});
