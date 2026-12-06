const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),T=require('../v5-tile-path.js'),A=require('../v5-atlas.js');
const source=fs.readFileSync(__dirname+'/../v5-atlas-ui.js','utf8');
const start=source.indexOf('function createImageTileSighting('),end=source.indexOf('function chooseImageTile(',start);
const create=new Function('T','A','regions',source.slice(start,end)+'return createImageTileSighting;')(T,A,['Kanto','Johto','Hoenn','Sinnoh','Unova']);
const m={id:'map',owner:'a',region:'Unova',title:'Anville Town',floor:'Exterior',tileGrid:{...T.create(4,3),revision:'r1'}};
const q={owner:'a',mapId:'map',revision:'r1',cols:4,rows:3,col:2,row:1};
const now=Date.parse('2026-12-06T18:00:00Z'),f={confirmed:true,kind:'Alpha',species:'Pikachu',channel:'2',seen:'2026-12-06T17:50:00Z',ends:''};
test('Creates existing private sighting and center pin without changing terrain',()=>{
 const before=JSON.stringify(m),r=create(m,q,f,'s1',now);
 assert.equal(r.record.location,'Anville Town · Exterior');
 assert.equal(r.record.note,'Channel 2');
 assert.equal(r.record.ends,0);
 assert.equal(r.marker.sightingId,'s1');
 assert.deepEqual({x:r.marker.x,y:r.marker.y},T.center(m.tileGrid,q));
 assert.equal(A.markerStatus(r.marker,[r.record],now),'Expiry unknown');
 assert.equal(JSON.stringify(m),before);
});
test('Rejects stale selection, incorrect profile, out-of-bounds and unconfirmed observation',()=>{
 for(const change of [{revision:'r2'},{owner:'b'},{mapId:'other'},{col:4},{rows:2}])assert.throws(()=>create(m,{...q,...change},f,'s1',now));
 for(const change of [{confirmed:false},{channel:'1.5'},{channel:'1000'},{species:''},{seen:'2026-12-07T00:00:00Z'},{ends:'2026-12-06T17:00:00Z'}])assert.throws(()=>create(m,q,{...f,...change},'s1',now));
});
test('Explicit expiry stays explicit and unknown channel stays unknown',()=>{
 const r=create(m,q,{...f,channel:'',ends:'2026-12-06T18:20:00Z'},'s2',now);
 assert.equal(r.record.note,'Channel unknown');
 assert.equal(r.record.ends,Date.parse('2026-12-06T18:20:00Z'));
 assert.equal(A.markerStatus(r.marker,[r.record],now),'Reported active');
});
