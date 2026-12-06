const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),T=require('../v5-tile-path.js');
const source=fs.readFileSync(__dirname+'/../v5-atlas-ui.js','utf8');
const start=source.indexOf('let imageTileSelection=null;'),end=source.indexOf('document.addEventListener(\'click\',imageTileAction);',start);
function setup(){
 const state={current:'a'},u={mode:'inspect-tile'},g={...T.create(4,3),revision:'r1'},map={id:'map1',owner:'a',tileGrid:g,region:'Unova'};
 const api=new Function('T','state','prefs',source.slice(start,end)+'return {chooseImageTile,selectedImageTile,imageTileOverlay};')(T,state,()=>u);
 return {state,u,map,api};
}
test('Image tile selection is independent of terrain and grid version',()=>{
 const {state,u,map,api}=setup(),before=JSON.stringify(map);
 api.chooseImageTile(map,{x:.76,y:.4});
 assert.deepEqual(api.selectedImageTile(map),{owner:'a',mapId:'map1',revision:'r1',cols:4,rows:3,col:3,row:1});
 assert.equal(JSON.stringify(map),before);
 assert.match(api.imageTileOverlay(map),/data-atlas-selected-tile x="750"/);
 u.mode='none';assert.equal(api.imageTileOverlay(map),'');u.mode='inspect-tile';
 assert.equal(api.selectedImageTile({...map,id:'map2'}),null);
 assert.equal(api.selectedImageTile({...map,tileGrid:{...map.tileGrid,revision:'r2'}}),null);
 state.current='b';assert.equal(api.selectedImageTile(map),null);
});
test('Existing tile engine still controls pathing, unknown tiles do not become walkable',()=>{
 const {map,api}=setup();api.chooseImageTile(map,{x:.01,y:.01});
 let g=T.edit(map.tileGrid,api.selectedImageTile(map),'start');
 g=T.edit(g,{col:1,row:0},'end');
 assert.equal(T.find(g).steps.length,0);
 assert.equal(g.cells.every(x=>x==='unknown'),true);
});
test('Image selection preserves zoom mode and report flow stays explicit',()=>{
 assert.match(source,/if\(u.mode!=='inspect-tile'\)u.mode='none'/);
 assert.match(source,/A.sightingMarker\(T.center\(m.tileGrid,q\),record,m\)/);
 assert.match(source,/V5OpenAtlasTileProblem\(m,q\)/);
 assert.match(source,/const showGrid=u.mode!=='inspect-tile'\|\|u.imageTileGrid===true/);
 const report=fs.readFileSync(__dirname+'/../v5-context-feedback-ui.js','utf8');
 assert.match(report,/openReport\(pageTarget\(\)\);/);
 assert.match(report,/Local grid only \(not a shared game coordinate\)/);
});
