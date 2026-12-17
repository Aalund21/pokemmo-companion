'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const {indexArchive,createArchiveReader}=require('../beta-map-archive.cjs');
// Synthetic ZIP with the same central-directory structure; no private assets.
function zip(entries){
 const chunks=[],central=[];let offset=0;
 for(const [name,value,method=8] of entries){const n=Buffer.from(name),b=Buffer.from(value),c=method===0?b:zlib.deflateRawSync(b);const h=Buffer.alloc(30),d=Buffer.alloc(46);
 h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(method,8);h.writeUInt32LE(c.length,18);h.writeUInt32LE(b.length,22);h.writeUInt16LE(n.length,26);
 d.writeUInt32LE(0x02014b50);d.writeUInt16LE(20,4);d.writeUInt16LE(20,6);d.writeUInt16LE(method,10);d.writeUInt32LE(c.length,20);d.writeUInt32LE(b.length,24);d.writeUInt16LE(n.length,28);d.writeUInt32LE(offset,42);
 chunks.push(h,n,c);central.push(d,n);offset+=h.length+n.length+c.length;}
 const cd=Buffer.concat(central),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(entries.length,8);e.writeUInt16LE(entries.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(offset,16);return Buffer.concat([...chunks,cd,e]);
}
const entries=[['unova_overview.html','<html>fixture</html>'],['maps/z.webp','image-z'],['maps/a.png','image-a',0],['private.csv','not served']];
test('fixed numeric image index, raw compressed viewer, deterministic names and MIME',async()=>{
 const a=indexArchive(zip(entries));assert.deepEqual(a.manifest,{'maps/a.png':0,'maps/z.webp':1});assert.equal(a.imageCount,2);assert.equal(zlib.inflateRawSync(a.viewer.data).toString(),'<html>fixture</html>');assert.equal(a.viewer.plainBytes,20);
 assert.deepEqual(await a.image(0),{data:Buffer.from('image-a'),mime:'image/png'});assert.deepEqual(await a.image(1),{data:Buffer.from('image-z'),mime:'image/webp'});for(const id of [-1,2,0.5,'0',NaN])assert.equal(await a.image(id),null);
});
test('rejects malformed directories, duplicate names, unsupported methods and unsafe paths',()=>{
 for(const b of [Buffer.alloc(20),zip([...entries,['maps/a.png','dup']]),zip([...entries,['../evil.png','bad']]),zip([...entries,['/evil.png','bad']]),zip([...entries,['bad\\file.png','bad']]),zip([...entries,['bad.png','bad',9]]),zip(entries.slice(1))])assert.throws(()=>indexArchive(b));
 const mismatch=zip(entries);mismatch[30]^=1;assert.throws(()=>indexArchive(mismatch));
 const truncated=zip(entries).subarray(0,-1);assert.throws(()=>indexArchive(truncated));
});
test('verified buffer index reused; missing source remains retryable',async()=>{let b=null;const read=createArchiveReader(async()=>b);assert.equal(await read(),null);b=zip(entries);const a=await read();assert.equal(await read(),a);b=zip(entries);assert.notEqual(await read(),a)});

test('catalog groups area names and prioritizes rail terrain over incompatible grid fragments',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Route 1',zone:1,regional:[[0,2,3],[0,3,3]]},{name:'Route 1',zone:2},{name:'Castelia City',zone:28},{name:'Missing Cave',zone:5}],matrices:{0:[{x:2,y:3},{x:3,y:3}]},stitchedImages:{'0_2_3':'maps/a.png','0_3_3':'maps/z.webp'},interiorArtwork:{zones:{2:{'0_0':{path:'maps/a.png'}},28:{'0_0':{path:'maps/a.png'}}}},railTerrainReview:{zones:{28:{image:'maps/z.webp'}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const index=indexArchive(zip([['unova_overview.html',html],...entries.slice(1)]));
 const c=await buildCatalog(index);assert.equal(c.areas.length,3);
 const route=c.areas.find(x=>x.name==='Route 1');assert.equal(route.views.length,2);assert.deepEqual(route.views[0].cells,[{x:0,y:0,id:0,size:1},{x:1,y:0,id:1,size:1}]);
 const castelia=c.areas.find(x=>x.name==='Castelia City');assert.equal(castelia.views.length,1);assert.equal(castelia.views[0].kind,'diagnostic');assert.equal(c.areas.find(x=>x.name==='Missing Cave').views.length,0);
 assert.doesNotMatch(JSON.stringify(c),/maps\/|private\.csv/);
});

test('Anville retains native sprites, interactions, exits and footage references without flattening 64-tile coordinates',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{zone:418,name:'Anville Town',anville:true},{zone:419,name:'Anville Town'}],matrices:{},pokemmoOverlay:{areas:{anville:{image:'maps/a.png'}}},nativeEntities:{zones:{418:['418:actor:0','418:interactable:0','418:actor:1']},records:{'418:actor:0':{id:0,kind:'actor',sprite:155,anchor:[0,1,26,6],frame:'155:0'},'418:interactable:0':{kind:'interactable',script:6,anchor:[0,1,20,15]},'418:actor:1':{id:1,kind:'actor',sprite:12,conditional:true,anchor:[1,0,4,27]}},frames:{'155:0':{image:'maps/z.webp',width:18,height:29}}},nativeWarps:{records:{'418:0':{zone:418,target_zone:419,anchor:[1,1,8,5]}}},overlayChunkRecovery:{review:{zones:{418:{cells:{'0_0':{chunk:[0,0],width:64,markers:[{id:'den',kind:'footage-registration',tile:[44,16],label:'Raid den staircase bottom'}]}}}}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const v=c.areas[0].views[0];assert.equal(v.w,2);assert.equal(v.h,2);assert.equal(v.markers.length,5);
 const actor=v.markers.find(m=>m.key==='418:actor:0');assert.deepEqual([actor.x,actor.y,actor.sprite,actor.sw,actor.sh],[26.5/32,38.5/32,1,18,29]);
 const den=v.markers.find(m=>m.key==='den');assert.deepEqual([den.x,den.y],[44.5/32,16.5/32]);assert.equal(den.type,'footage-registration');
 assert.equal(v.markers.find(m=>m.key==='418:actor:1').conditional,true);
 assert.equal(v.markers.find(m=>m.key==='418:0').type,'warp');assert.equal(v.markers.find(m=>m.key==='418:interactable:0').type,'interactable');
});

test('preserves established terrain while retaining optional previous boundary artwork',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Route 6',zone:305,regional:[[0,2,3]]}],matrices:{0:[{x:2,y:3}]},stitchedImages:{'0_2_3':'maps/a.png'},candidateRegionalStitch:{images:{'0_2_3':'maps/z.webp'}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 assert.deepEqual(c.areas[0].views[0].cells,[{x:0,y:0,id:0,size:1,previewId:1}]);
});

test('regional overview preserves native matrix coordinates and season variants without inventing positions',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Route 8',zone:345,regional:[[0,6,5],[0,7,5]]},{name:'Route 8',zone:307,regional:[[175,6,5]]},{name:'Anville Town',zone:418}],matrices:{0:[{x:6,y:5,location:'Route 8'},{x:7,y:5,location:'Route 8'}],175:[{x:6,y:5,location:'Route 8'}]},stitchedImages:{'0_6_5':'maps/a.png','0_7_5':'maps/z.webp','175_6_5':'maps/z.webp'}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 assert.equal(c.regional.length,2);
 assert.deepEqual(c.regional[0].labels,[{name:'Route 8',x:7,y:5.5}]);
 assert.deepEqual(c.regional[0].cells,[{x:6,y:5,id:0,size:1,name:'Route 8'},{x:7,y:5,id:1,size:1,name:'Route 8'}]);
 assert.equal(c.regional[1].season,'Winter variant');
 assert.equal(c.regional[1].cells[0].id,1);
 assert.equal(c.regional.flatMap(m=>m.labels).some(l=>l.name==='Anville Town'),false);
});

test('winter source images are retained at regional and area scales without changing native coordinates',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Route 8',zone:345,regional:[[0,6,5]]}],matrices:{0:[{x:6,y:5,location:'Route 8'}]},stitchedImages:{'0_6_5':'maps/a.png'},seasonReview:{records:[{key:'0_6_5',winter:'maps/z.webp'},{key:'0_7_5',winter:'missing.webp'}]}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 assert.deepEqual(c.regional[0].cells,[{x:6,y:5,id:0,size:1,winterId:1,name:'Route 8'}]);
 assert.deepEqual(c.areas[0].views[0].cells,[{x:0,y:0,id:0,size:1,winterId:1}]);
});

test('native exits resolve exact destination sections; adjacent chunks are separately identified',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Icirrus City',zone:113,regional:[[0,4,4]]},{name:'Route 8',zone:114,regional:[[0,5,4]]},{name:'Route 8',zone:115},{name:'Missing',zone:116}],matrices:{0:[{x:4,y:4,location:'Icirrus City'},{x:5,y:4,location:'Route 8'}]},stitchedImages:{'0_4_4':'maps/a.png','0_5_4':'maps/z.webp'},interiorArtwork:{zones:{115:{'0_0':{path:'maps/a.png'}}}},nativeWarps:{records:{a:{zone:113,target_zone:115,anchor:[4,4,3,5]},b:{zone:113,target_zone:116,anchor:[4,4,7,9]}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const v=c.areas.find(a=>a.name==='Icirrus City').views[0];
 assert.deepEqual(v.markers.find(m=>m.key==='a').destination,{name:'Route 8',zone:115});
 assert.equal(v.markers.find(m=>m.key==='b').destination,undefined);
 const adj=v.markers.find(m=>m.type==='adjacent');
 assert.deepEqual(adj.destination,{name:'Route 8',zone:114,matrix:'0'});assert.equal(adj.x,.97);assert.equal(adj.y,.5);
 assert.equal(v.origin,undefined);
});

test('same-name building entrances and one-way interior transitions preserve the exact arrival warp',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Relic Castle',zone:160,regional:[[0,4,4]]},{name:'Relic Castle',zone:161},{name:'Relic Castle',zone:162}],matrices:{0:[{x:4,y:4,location:'Relic Castle'}]},stitchedImages:{'0_4_4':'maps/a.png'},interiorArtwork:{zones:{161:{'0_0':{path:'maps/z.webp'}},162:{'0_0':{path:'maps/a.png'}}}},nativeWarps:{records:{'160:0':{zone:160,target_zone:161,target_warp:0,anchor:[4,4,8,10],reciprocal:true},'161:0':{zone:161,target_zone:160,target_warp:0,anchor:[0,0,2,4],reciprocal:true},'161:1':{zone:161,target_zone:162,target_warp:0,anchor:[0,0,20,15],reciprocal:false},'162:0':{zone:162,target_zone:999,target_warp:0,anchor:[0,0,10,11],reciprocal:false}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const views=c.areas[0].views,entry=views.find(v=>v.zone===160).markers[0];
 assert.equal(entry.connectionLabel,'Enter · section 161');
 assert.deepEqual(entry.destination,{name:'Relic Castle',zone:161,arrival:[2.5/32,4.5/32]});
 const inside=views.find(v=>v.zone===161).markers;
 assert.equal(inside.find(m=>m.key==='161:0').connectionLabel,'Outside · section 160');
 const drop=inside.find(m=>m.key==='161:1');assert.equal(drop.connectionLabel,'Section 162');assert.equal(drop.oneWay,true);
 assert.deepEqual(drop.destination,{name:'Relic Castle',zone:162,arrival:[10.5/32,11.5/32]});
 const unknown=views.find(v=>v.zone===162).markers[0];assert.equal(unknown.destination,undefined);assert.equal(unknown.connectionLabel,'Zone 999 · section 999');
});

test('same-section warps retain distinct landing coordinates and multi-tile footprint metadata',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Cave',zone:160}],matrices:{},interiorArtwork:{zones:{160:{'0_0':{path:'maps/a.png'}}}},nativeWarps:{records:{'160:0':{zone:160,target_zone:160,target_warp:1,anchor:[0,0,8,10],width:3,height:1,reciprocal:true},'160:1':{zone:160,target_zone:160,target_warp:0,anchor:[0,0,20,15],width:1,height:1,reciprocal:true}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const markers=c.areas[0].views[0].markers,entry=markers.find(m=>m.key==='160:0');
 assert.equal(entry.connectionLabel,'Warp within section 160');assert.deepEqual(entry.footprint,[3,1]);
 assert.deepEqual(entry.destination,{name:'Cave',zone:160,arrival:[20.5/32,15.5/32]});
 assert.equal(markers.find(m=>m.key==='160:1').footprint,undefined);
});


test('identical terrain in distinct matrices retains both navigation identities',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Route A',zone:1,regional:[[0,1,1],[175,1,1]]},{name:'Route B',zone:2,regional:[[0,2,1],[175,2,1]]}],matrices:{0:[{x:1,y:1},{x:2,y:1}],175:[{x:1,y:1},{x:2,y:1}]},stitchedImages:{'0_1_1':'maps/a.png','175_1_1':'maps/a.png','0_2_1':'maps/z.webp','175_2_1':'maps/z.webp'},nativeWarps:{records:{'1:0':{zone:1,target_zone:2,target_warp:0,anchor:[1,1,6,6]},'2:0':{zone:2,target_zone:1,target_warp:0,anchor:[2,1,8,9]}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const views=c.areas.find(a=>a.name==='Route A').views;
 assert.deepEqual(views.map(v=>v.matrix),['0','175']);
 for(const v of views){
  assert.deepEqual(v.markers.find(m=>m.type==='warp').destination,{name:'Route B',zone:2,matrix:v.matrix,arrival:[8.5/32,9.5/32]});
  assert.equal(v.markers.find(m=>m.type==='adjacent').destination.matrix,v.matrix);
 }
});

test('ambiguous native warp destinations do not select an arbitrary map or matrix',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Cave',zone:1},{name:'Route B',zone:2,regional:[[0,2,1],[175,2,1]]},{name:'Unique Room',zone:3}],matrices:{0:[{x:2,y:1}],175:[{x:2,y:1}]},stitchedImages:{'0_2_1':'maps/a.png','175_2_1':'maps/z.webp'},interiorArtwork:{zones:{1:{'0_0':{path:'maps/a.png'}},3:{'0_0':{path:'maps/z.webp'}}}},nativeWarps:{records:{'1:0':{zone:1,target_zone:2,target_warp:0,anchor:[0,0,6,6]},'1:1':{zone:1,target_zone:3,anchor:[0,0,7,7]},'2:0':{zone:2,target_zone:1,anchor:[2,1,8,9]}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const v=c.areas.find(a=>a.name==='Cave').views[0];
 const ambiguous=v.markers.find(m=>m.key==='1:0');
 assert.equal(ambiguous.destination,undefined);assert.match(ambiguous.connectionLabel,/destination ambiguous/);
 assert.deepEqual(v.markers.find(m=>m.key==='1:1').destination,{name:'Unique Room',zone:3});
});

test('regional warp markers honor explicit source matrices without hiding shared or interior transitions',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Route A',zone:1,regional:[[0,1,1],[175,1,1]]},{name:'Room',zone:2}],matrices:{0:[{x:1,y:1,location:'Route A'}],175:[{x:1,y:1,location:'Route A'}]},stitchedImages:{'0_1_1':'maps/a.png','175_1_1':'maps/a.png'},interiorArtwork:{zones:{2:{'0_0':{path:'maps/z.webp'}}}},nativeWarps:{records:{'1:0':{zone:1,target_zone:2,matrix:0,anchor:[1,1,1,2]},'1:1':{zone:1,target_zone:2,matrix:'175',anchor:[1,1,3,4]},'1:2':{zone:1,target_zone:2,anchor:[1,1,5,6]},'2:0':{zone:2,target_zone:1,matrix:42,anchor:[0,0,7,8]}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const views=c.areas.find(a=>a.name==='Route A').views;
 assert.deepEqual(views.find(v=>v.matrix==='0').markers.map(m=>m.key),['1:0','1:2']);
 assert.deepEqual(views.find(v=>v.matrix==='175').markers.map(m=>m.key),['1:1','1:2']);
 for(const v of views)for(const m of v.markers)assert.deepEqual(m.destination,{name:'Room',zone:2});
 assert.equal(c.areas.find(a=>a.name==='Room').views[0].markers[0].key,'2:0');
});

test('explicit arrival evidence on a different season cannot override an existing matching regional variant',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Route A',zone:1,regional:[[0,1,1],[175,1,1]]},{name:'Route B',zone:2,regional:[[0,2,1],[175,2,1]]}],matrices:{0:[{x:1,y:1},{x:2,y:1}],175:[{x:1,y:1},{x:2,y:1}]},stitchedImages:{'0_1_1':'maps/a.png','175_1_1':'maps/a.png','0_2_1':'maps/z.webp','175_2_1':'maps/z.webp'},nativeWarps:{records:{'1:0':{zone:1,target_zone:2,target_warp:0,anchor:[1,1,6,6]},'2:0':{zone:2,target_zone:1,matrix:175,anchor:[2,1,8,9]}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const views=c.areas.find(a=>a.name==='Route A').views;
 const standard=views.find(v=>v.matrix==='0').markers.find(m=>m.type==='warp');
 assert.equal(standard.destination,undefined);assert.match(standard.connectionLabel,/destination ambiguous/);
 const winter=views.find(v=>v.matrix==='175').markers.find(m=>m.type==='warp');
 assert.deepEqual(winter.destination,{name:'Route B',zone:2,matrix:'175',arrival:[8.5/32,9.5/32]});
});

test('overlapping regional ownership never produces arbitrary adjacent area links',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Route A',zone:1,regional:[[0,1,1]]},{name:'Route B',zone:2,regional:[[0,2,1]]},{name:'Conflicting Area',zone:3,regional:[[0,2,1]]},{name:'Route C',zone:4,regional:[[0,3,1]]},{name:'Route D',zone:5,regional:[[0,4,1]]}],matrices:{0:[{x:1,y:1,location:'Route A'},{x:2,y:1,location:'Route B'},{x:3,y:1,location:'Route C'},{x:4,y:1,location:'Route D'}]},stitchedImages:{'0_1_1':'maps/a.png','0_2_1':'maps/z.webp','0_3_1':'maps/a.png','0_4_1':'maps/z.webp'}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const adjacent=name=>c.areas.find(a=>a.name===name).views[0].markers.filter(m=>m.type==='adjacent').map(m=>m.destination.name);
 for(const name of ['Route A','Route B','Conflicting Area'])assert.deepEqual(adjacent(name),[]);
 assert.deepEqual(adjacent('Route C'),['Route D']);assert.deepEqual(adjacent('Route D'),['Route C']);
});
test('regional label anchors for disconnected areas remain on their own terrain',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Split Route',zone:1,regional:[[0,1,1],[0,5,1]]},{name:'Other Area',zone:2,regional:[[0,3,1]]}],matrices:{0:[{x:5,y:1,location:'Split Route'},{x:3,y:1,location:'Other Area'},{x:1,y:1,location:'Split Route'}]},stitchedImages:{'0_1_1':'maps/a.png','0_3_1':'maps/z.webp','0_5_1':'maps/a.png'}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 assert.deepEqual(c.regional[0].labels.find(l=>l.name==='Split Route'),{name:'Split Route',x:1.5,y:1.5});
 assert.deepEqual(c.regional[0].labels.find(l=>l.name==='Other Area'),{name:'Other Area',x:3.5,y:1.5});
});

test('Nuvema uses the confirmed northern path and native doorways, never the left tree boundary',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Nuvema Town',zone:1,regional:[[0,4,4]]},{name:'Nuvema Town',zone:2},{name:'Route 1',zone:3,regional:[[0,4,3],[0,3,4]]}],matrices:{0:[{x:4,y:4,location:'Nuvema Town'},{x:4,y:3,location:'Route 1'},{x:3,y:4,location:'Route 1'}]},stitchedImages:{'0_4_4':'maps/a.png','0_4_3':'maps/z.webp','0_3_4':'maps/a.png'},interiorArtwork:{zones:{2:{'0_0':{path:'maps/a.png'}}}},nativeWarps:{records:{'1:0':{zone:1,target_zone:2,anchor:[4,4,9,4]}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const markers=c.areas.find(a=>a.name==='Nuvema Town').views[0].markers;
 const edges=markers.filter(m=>m.type==='adjacent');assert.equal(edges.filter(m=>m.walkable===true).length,1);
 const north=edges.find(m=>m.walkable===true);assert.equal(north.destination.name,'Route 1');assert.deepEqual([north.x,north.y],[20.5/32,.5/32]);assert.deepEqual(north.hitbox,[19/32,0,22/32,4/32]);
 assert.ok(edges.some(m=>m.x<.1&&m.walkable===false));
 const house=markers.find(m=>m.key==='1:0');assert.deepEqual(house.hitbox,[5/32,0,14/32,5/32]);assert.equal(house.destination.zone,2);
});

test('Nuvema room 392 uses all three doorway tiles only for its unique native exit',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs');
 const d={zoneDirectory:[{name:'Nuvema Town',zone:1,regional:[[0,4,4]]},{name:'Nuvema Town',zone:392},{name:'Nuvema Town',zone:393}],matrices:{0:[{x:4,y:4,location:'Nuvema Town'}]},stitchedImages:{'0_4_4':'maps/a.png'},interiorArtwork:{zones:{392:{'0_0':{path:'maps/a.png'}},393:{'0_0':{path:'maps/z.webp'}}}},nativeWarps:{records:{'392:0':{zone:392,target_zone:1,anchor:[0,0,5,9]},'392:1':{zone:392,target_zone:393,anchor:[0,0,11,1]}}}};
 const html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const c=await buildCatalog(indexArchive(zip([['unova_overview.html',html],...entries.slice(1)])));
 const room=c.areas.find(a=>a.name==='Nuvema Town').views.find(v=>v.zone===392);
 assert.deepEqual(room.markers.find(m=>m.key==='392:0').hitbox,[5/32,9/32,8/32,10/32]);
 assert.equal(room.markers.find(m=>m.key==='392:1').hitbox,undefined,'Do not widen an unrelated stair or room transition');
});
