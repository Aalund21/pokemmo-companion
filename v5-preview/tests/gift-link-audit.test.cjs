const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{auditGiftLinks}=require('../tools/gift-link-audit.cjs'),A=require('../v5-route-tools.js');
const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
test('audit accounts for every current gift and separately retains linked source conflicts',()=>{
 const before=JSON.stringify(rows),q=auditGiftLinks(rows);a.equal(q.auditedAreas,rows.length);a.equal(q.gifts,rows.reduce((n,r)=>n+r.items.filter(i=>i.kind==='gift'&&!A.reportedUnavailable(i)).length,0));a.equal(q.linked+q.unlinked.length,q.gifts);a.equal(q.review.length,q.unlinked.length+q.linkedConflicts);a.deepEqual(q.invalid,[]);a.ok(q.review.some(x=>x.areaId==='unova:route-15'&&x.linked));a.ok(!q.review.some(x=>x.areaId==='kanto:cerulean-city'&&x.itemId==='softboiled'));a.ok(q.review.some(x=>x.areaId==='kanto:celadon-city'&&x.itemId==='softboiled'&&x.linked));a.equal(JSON.stringify(rows),before);
});
test('duplicate and missing identities fail visibly without inflating coverage',()=>{
 const r=JSON.parse(JSON.stringify(rows.find(x=>x.id==='unova:route-15')));a.equal(auditGiftLinks([r,r]).auditedAreas,0);a.equal(auditGiftLinks([r,r]).invalid[0].kind,'duplicate-area');r.items.push({...r.items[0]});a.equal(auditGiftLinks([r]).invalid[0].kind,'duplicate-item');
});
test('18 new source-listed gift references retain one canonical collectible and three exact existing map aliases',()=>{
 const {sourceListedGiftNpcReferences}=require('../v5-route-npc-leads.js'),q=auditGiftLinks(rows);
 a.equal(q.gifts,456);a.equal(q.linked,447);a.equal(q.unlinked.length,9);a.deepEqual(q.unlinked.map(x=>x.itemId).sort(),['pots','oran','pecha','leaf','mail','berry-juice','carbos','metal-coat-house','master-ball'].sort());
 const newRows=rows.flatMap(r=>sourceListedGiftNpcReferences(r).map(n=>[r,n]));a.equal(newRows.length,18);
 for(const [r,n] of newRows){const i=r.items.find(i=>i.id===n.itemIds[0]);a.ok(i);a.equal(n.itemIds.length,1);a.equal(n.source,i.source);a.equal(A.npcInteractionCards(r).filter(x=>x.id===n.id).length,1);a.equal(sourceListedGiftNpcReferences({...r,items:r.items.map(x=>x===i?{...x,source:'https://example.org/stale'}:x)}).some(x=>x.id===n.id),false);a.equal(sourceListedGiftNpcReferences({...r,npcs:[...(r.npcs||[]),{id:'claimed',itemIds:[i.id]}]}).some(x=>x.id===n.id),false);}
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs'),lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 for(const [area,region,id,item] of [['Viridian City','Kanto','interaction:kanto:viridian-city:viridian-mart-clerk','oak-parcel'],['Route 209','Sinnoh','interaction:sinnoh:route-209:good-rod-fisherman','good-rod'],['Water Labyrinth','Kanto','interaction:kanto:water-labyrinth:togepi-egg-giver','togepi-egg']]){
  const ref=lookup(area,region),r=L.regionalActorRecords.find(x=>x.giftNpcAliasId===id),desc=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',id]));a.ok(desc?.giftNpcAlias);a.equal(desc.key,r.key);const m=L.regionalMarkerAnnotation(r.code,r.section,r);a.equal(Q.guideObjectiveMarker(desc,r.section,[m]).referenceMapOnly,true);a.deepEqual(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:r.section},ref).gifts.map(x=>x.id),[item]);
 }
 const unpinned=lookup('Floaroma Town','Sinnoh'),girl='interaction:sinnoh:floaroma-town:pluck-house-girl';a.ok(unpinned.npcs.some(x=>x.id===girl));a.equal(Q.guideObjectiveDescriptor(unpinned,JSON.stringify([unpinned.routeId,'npcs',girl])),null);
});
