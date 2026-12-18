const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),T=require('../v5-tile-path.js');
const source=fs.readFileSync(__dirname+'/../v5-atlas-ui.js','utf8');
const clickSource=fs.readFileSync(__dirname+'/../v5-atlas-click-actions.js','utf8'),mobileSource=fs.readFileSync(__dirname+'/../v5-atlas-mobile-actions.js','utf8');
const start=source.indexOf('let imageTileSelection=null;'),end=source.indexOf('function imageTileActions(',start);
function setup(){
 const state={current:'a'},u={mode:'inspect-tile'},g={...T.create(4,3),revision:'r1'},map={id:'map1',owner:'a',tileGrid:g,region:'Unova'};
 const api=new Function('T','state','prefs',source.slice(start,end)+'return {chooseImageTile,selectedImageTile,imageTileOverlay};')(T,state,()=>u);
 return {state,u,map,api};
}
test('Selection is versioned, local, independent of terrain and nonmutating',()=>{
 const {state,u,map,api}=setup(),before=JSON.stringify(map);
 api.chooseImageTile(map,{x:.76,y:.4});
 assert.deepEqual(api.selectedImageTile(map),{owner:'a',mapId:'map1',revision:'r1',cols:4,rows:3,col:3,row:1});
 assert.equal(JSON.stringify(map),before);assert.match(api.imageTileOverlay(map),/data-atlas-selected-tile x="750"/);
 u.mode='none';assert.equal(api.imageTileOverlay(map),'');u.mode='inspect-tile';
 assert.equal(api.selectedImageTile({...map,id:'map2'}),null);
 assert.equal(api.selectedImageTile({...map,tileGrid:{...map.tileGrid,revision:'r2'}}),null);
 assert.equal(api.selectedImageTile({...map,owner:'b'}),null);
 assert.throws(()=>api.chooseImageTile({...map,owner:'b'},{x:.2,y:.2}));
 state.current='b';assert.equal(api.selectedImageTile(map),null);
});
test('Selecting endpoints does not certify unknown terrain',()=>{
 const {map,api}=setup();api.chooseImageTile(map,{x:.01,y:.01});
 let g=T.edit(map.tileGrid,api.selectedImageTile(map),'start');g=T.edit(g,{col:1,row:0},'end');
 assert.equal(T.find(g).steps.length,0);assert.equal(g.cells.every(x=>x==='unknown'),true);
});
test('Selection UI is separate from annotation clicks, retains zoom and renders highlight',()=>{
 assert.match(mobileSource,/if\(u.mode!=='inspect-tile'\)u.mode='none'/);
 assert.match(source,/overlay\+imageTileOverlay\(m\)/);
 assert.match(fs.readFileSync(__dirname+'/../v5-atlas-route-view.js','utf8'),/const showGrid=u.mode!=='inspect-tile'\|\|u.imageTileGrid===true/);
 assert.match(clickSource,/chooseImageTile\(m,A.point\(e.clientX,e.clientY,im.getBoundingClientRect\(\)\)\)/);
});

test('Tile reporting stays explicit and uses existing private sighting and reviewed report APIs',()=>{
 assert.match(source,/A\.sightingMarker\(T\.center\(m.tileGrid,q\),record,m\)/);
 assert.match(source,/A\.createUnifiedTileSighting\(T,V5Events,m,q,f,uid\(\),hub\.reports\|\|\[\]\)/);
 assert.match(source,/if\(legacy\)v\.sightings\.push\(record\);else hub\.reports=reports;\s*persistTileSighting\(name,record\)/);
 assert.match(source,/getProblemReporter:\(\)=>globalThis.V5OpenAtlasTileProblem/);assert.match(clickSource,/getProblemReporter\(\)\(m,q\)/);
 assert.match(source,/I observed this sighting on this selected local tile/);
 const report=fs.readFileSync(__dirname+'/../v5-context-feedback-ui.js','utf8');
 assert.match(report,/openReport\(pageTarget\(\)\);/);
 assert.match(report,/Local grid only \(not a shared game coordinate\)/);
 assert.match(report,/tile\.cols!==g\.cols\|\|tile\.rows!==g\.rows/);
});
