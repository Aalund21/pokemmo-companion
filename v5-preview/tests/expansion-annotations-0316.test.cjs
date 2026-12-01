const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
function section(id,cols,rows){const g={...T.create(cols,rows),revision:id+'-rev'};g.cells.fill('walk');return {id,owner:'trainer',title:'Cave',region:'Unova',floor:'1F',width:cols*3,height:rows*3,tileGrid:g,markers:[],path:[],reconstruction:{method:'Reviewed gameplay mosaic',revision:g.revision,frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols,rows},coverage:Array(cols*rows).fill(1)}}}
function fixture(){const a=section('a',4,4),b=section('b',4,4),d=section('draft',5,5);d.reconstruction.expansion={baseId:'a',baseRevision:'a-rev',sourceId:'b',sourceRevision:'b-rev',baseOffset:{col:1,row:0},sourceOffset:{col:0,row:1},baseCols:4,baseRows:4,sourceCols:4,sourceRows:4,added:63,outsideAdded:63,overlap:81,sharedComplete:9,note:'Reviewed',at:1000};return {a,b,d}}
const mark=(m,col,row,kind,label,extra={})=>m.markers.push({...A.marker(T.center(m.tileGrid,{col,row}),kind,label),...extra});
const portal=(m,col,row,kind,label)=>m.tileGrid=T.edit(m.tileGrid,{col,row},kind,label);
test('review translates static markers and portal coordinates, excludes linked and active objectives',()=>{
 const {a,b,d}=fixture();mark(a,0,1,'PC','Storage');mark(a,1,1,'Item','Potion');mark(a,1,0,'NPC','Story NPC',{routeCheckpoint:'checkpoint'});mark(b,1,0,'Alpha','Sighting');mark(b,2,0,'Trainer','Trainer');portal(b,2,1,'Stairs','2F');
 const before=JSON.stringify([a,b,d]),r=A.expansionAnnotationReview(d,[a,b],T);assert.equal(r.rows.length,2);assert.deepEqual(r.rows.map(x=>x.to),[{col:1,row:1},{col:2,row:2}]);
 const next=A.applyExpansionAnnotations(d,[a,b],r.rows.map(x=>x.key),true,T);assert.deepEqual(next.markers,[A.marker(T.center(d.tileGrid,{col:1,row:1}),'PC','Storage')]);assert.deepEqual(next.tileGrid.portals,[{col:2,row:2,kind:'Stairs',label:'2F'}]);assert.equal(next.tileGrid.revision,d.tileGrid.revision);assert.equal(JSON.stringify([a,b,d]),before);assert.ok(A.expansionAnnotationReview(next,[a,b],T).rows.every(x=>x.status==='Already present'));
});
test('conflicting sources, unknown portal terrain and incomplete imagery fail closed',()=>{
 const {a,b,d}=fixture();mark(a,0,1,'NPC','First');mark(b,1,0,'NPC','Different');portal(a,1,2,'Exit','Outside');d.tileGrid.cells[2*5+2]='unknown';mark(b,3,3,'PC','Storage');d.reconstruction.coverage[4*5+3]=0.5;
 const r=A.expansionAnnotationReview(d,[a,b],T);assert.deepEqual(r.rows.map(x=>x.status),['Conflicting source annotations','Terrain differs or unknown','Conflicting source annotations','Incomplete image evidence']);for(const x of r.rows)assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],[x.key],true,T));
});
test('changed source identity, deleted map, duplicate source and unconfirmed batch rejected',()=>{
 const {a,b,d}=fixture();mark(a,0,1,'Mart','Shop');mark(b,1,0,'Mart','Shop');let r=A.expansionAnnotationReview(d,[a,b],T);assert.equal(r.rows.length,2);assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],r.rows.map(x=>x.key),true,T));assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],[r.rows[0].key],false,T));a.markers[0].label='Changed';assert.throws(()=>A.applyExpansionAnnotations(d,[a,b],[r.rows[0].key],true,T));assert.equal(A.expansionAnnotationReview(d,[b],T).sources[0].status,'Original missing or grid changed');b.tileGrid.revision='new';assert.equal(A.expansionAnnotationReview(d,[b],T).rows.length,0);
});

test('backup restore remaps only current expansion sources; missing and stale provenance stays unresolved',()=>{
 const B=require('../v5-atlas-backup.js'),{a,b,d}=fixture();mark(a,0,0,'PC','Storage');
 const make=maps=>({format:'pokemmo-v5-atlas',version:1,createdAt:'2026-01-01T00:00:00Z',maps:maps.map(m=>({...m,source:'Synthetic',mime:'image/png',image:'AAAA'})),links:[],flyMaps:[]});
 let i=0;const bundle=make([a,b,d]),before=JSON.stringify(bundle),r=B.remap(bundle,'Restored',()=>String(++i),T,A),draft=r.maps[2];
 assert.equal(draft.reconstruction.expansion.baseId,'1');assert.equal(draft.reconstruction.expansion.sourceId,'2');assert.equal(A.expansionAnnotationReview(draft,r.maps,T).rows[0].status,'Ready for review');assert.equal(JSON.stringify(bundle),before);
 b.tileGrid.revision='stale';i=0;const stale=B.remap(make([a,b,d]),'Restored',()=>String(++i),T,A);assert.equal(stale.maps[2].reconstruction.expansion.sourceId,'b');assert.equal(A.expansionAnnotationReview(stale.maps[2],stale.maps,T).sources[1].status,'Original missing or grid changed');
 i=0;const missing=B.remap(make([d]),'Restored',()=>String(++i),T,A);assert.ok(A.expansionAnnotationReview(missing.maps[0],missing.maps,T).sources.every(x=>x.status==='Original missing or grid changed'));
});
