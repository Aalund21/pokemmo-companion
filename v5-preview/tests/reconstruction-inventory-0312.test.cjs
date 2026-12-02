const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
function map(id,region='Unova'){return {id,region,title:'Area '+id,floor:'1F',width:6,height:6,tileGrid:{...T.create(2,2),revision:'r'},reconstruction:{method:'Reviewed gameplay mosaic',revision:'r',frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols:2,rows:2},coverage:[1,1,.5,0]}}}
test('regional inventory separates stale and invalid reconstructions from current tile totals',()=>{
 const a=map('a'),b=map('b'),c=map('c','Kanto'),d=map('d','Kanto');b.tileGrid.revision='new';d.reconstruction.coverage=[1,2,0,1];c.reconstruction.coverage.fill(1);c.tileGrid.cells.fill('blocked');
 const q=A.reconstructionInventory([a,b,c,d,{id:'normal'}],T),u=q.regions.find(x=>x.region==='Unova'),k=q.regions.find(x=>x.region==='Kanto');
 assert.equal(q.rows.length,4);assert.equal(u.maps,2);assert.equal(u.current,1);assert.equal(u.stale,1);assert.equal(u.tiles,4);assert.equal(u.ready,2);assert.equal(u.partial,1);assert.equal(u.missing,1);assert.equal(k.invalid,1);assert.equal(k.current,1);assert.equal(k.unresolved,0);assert.equal(k.classified,4);
 assert.ok(q.rows.slice(0,2).every(x=>!x.counts));assert.ok(q.rows.find(x=>x.mapId==='c').status.includes('verify connectivity'));
});
test('inventory export includes private review coordinates, unresolved status, and excludes image bytes',()=>{
 const a=map('a'),b=map('b');a.blob='PRIVATE PIXELS';b.tileGrid.revision='stale';const maps=[a,b],before=JSON.stringify(maps),q=A.reconstructionInventory(maps,T),text=A.reconstructionInventoryText(q,maps,T);
 assert.ok(text.includes('R1–2 C1–2'));assert.ok(text.includes('Grid replaced'));assert.ok(!text.includes('PRIVATE PIXELS'));assert.equal(JSON.stringify(maps),before);
});


test('regional capture priorities normalize image scale and exclude stale or invalid maps',()=>{
 const a=map('a'),b=map('b','Hoenn'),c=map('c'),d=map('d'),e=map('e');a.reconstruction.coverage=[0,0,1,1];b.width=b.height=12;b.reconstruction.calibration.tileWidth=b.reconstruction.calibration.tileHeight=6;b.reconstruction.coverage=[0,1,1,1];c.tileGrid.revision='stale';d.reconstruction.coverage=[0,0,0,2];e.reconstruction.coverage.fill(1);
 const inv=A.reconstructionInventory([b,c,d,e,a],T);assert.deepEqual(inv.capture.map(w=>w.mapId),['a','b']);assert.deepEqual(inv.capture.map(w=>w.missingTileEquivalents),[2,1]);assert.deepEqual(inv.capture.map(w=>w.missingPixels),[18,36]);assert.equal(inv.capture[0].revision,'r');assert.equal(inv.capture[0].index,0);
 const text=A.reconstructionInventoryText(inv,[a,b,c,d,e],T);assert.match(text,/2.00 tile equivalents missing/);assert.match(text,/overlapping sections may duplicate physical terrain/);
});
