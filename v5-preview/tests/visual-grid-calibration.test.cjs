const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
function source(width=336,height=272){const routes=[{id:'hoenn:tower',region:'Hoenn',name:'Tower',visualMapEvidence:{file:'Tower.pdf',panelDetails:[{label:'1F',pdfPage:1,imageObject:81,width,height}]}}],p=A.visualPanelReferences(routes)[0];return A.visualPanelRecord(routes,[],{id:'map',owner:'trainer',key:p.key,floor:'1F',width,height,confirmed:true})}
test('whole-pixel divisors are suggestions, not applied terrain',()=>{const m=source(),a=A.visualGridCandidates(m,T);assert.equal(a[0].pixels,16);assert.equal(a[0].cols,21);assert.equal(a[0].rows,17);assert.equal(m.tileGrid,undefined);const p=A.visualGridPreview(m,{cols:21,rows:17},T);assert.equal(p.tileWidth,16);assert.equal(p.exactPixels,true);assert.throws(()=>A.applyVisualGrid(m,p,{confirmed:false,revision:'grid',note:'Corners'},T));const n=A.applyVisualGrid(m,p,{confirmed:true,revision:'grid',note:'Corners and stairs aligned'},T);assert.equal(n.tileGrid.cells.length,357);assert.ok(n.tileGrid.cells.every(x=>x==='unknown'));assert.equal(A.validateVisualCalibration(n,T).current,true);assert.equal(m.tileGrid,undefined);assert.throws(()=>A.applyVisualGrid(n,p,{confirmed:true,revision:'new',note:'Again'},T))});
test('rescaled images may use independently reviewed near-square fractional pixel counts',()=>{const m=source(431,504);assert.ok(!A.visualGridCandidates(m,T).some(x=>x.pixels===16));const p=A.visualGridPreview(m,{cols:27,rows:32},T);assert.equal(p.exactPixels,false);assert.throws(()=>A.visualGridPreview(m,{cols:21,rows:32},T));assert.throws(()=>A.visualGridPreview(m,{cols:0,rows:32},T))});
test('changed preview identity and stale calibration do not imply current alignment',()=>{const m=source(),p=A.visualGridPreview(m,{cols:21,rows:17},T),input={confirmed:true,note:'Reviewed edges',revision:'r'};assert.throws(()=>A.applyVisualGrid({...m,id:'other'},p,input,T));assert.throws(()=>A.applyVisualGrid(m,p,{...input,note:''},T));const n=A.applyVisualGrid(m,p,input,T);assert.equal(A.validateVisualCalibration({...n,tileGrid:{...T.create(20,20),revision:'new'}},T).current,false);assert.throws(()=>A.validateVisualCalibration({...n,visualCalibration:{...n.visualCalibration,referenceKey:'wrong'}},T))});


test('Oblique Anville source is not eligible for square calibration or reviewed navigation',()=>{
 const v={routeId:'unova:anville-town',file:'Anville Town - PokeMMO Wiki.pdf',page:1,object:74,label:'Town overview',width:339,height:344,confirmed:true};
 v.key=JSON.stringify([v.routeId,v.file,v.page,v.object,v.label,v.width,v.height]);
 const m={id:'oblique',region:'Unova',title:'Anville Town',width:339,height:344,visualReference:v};
 assert.equal(A.anvilleObliquePanel(m),true);assert.equal(T.sourceGridEligible(m),false);
 assert.equal(T.sourceGridEligible({...m,visualReference:undefined}),true);
 assert.equal(A.anvilleObliquePanel({...m,title:'Other'}),false);
 assert.deepEqual(A.visualGridCandidates(m,T),[]);
 assert.throws(()=>A.visualGridPreview(m,{cols:34,rows:34},T),/oblique/);
 assert.throws(()=>A.applyVisualGrid(m,{cols:34,rows:34},{confirmed:true,revision:'r',note:'Synthetic'},T),/oblique/);
 const legacy={...m,tileGrid:{...T.create(34,34),revision:'r'},visualCalibration:{referenceKey:v.key,revision:'r',cols:34,rows:34,note:'Historical grid'}};
 assert.equal(A.validateVisualCalibration(legacy,T).current,false);
 assert.equal(legacy.tileGrid.revision,'r');
 assert.throws(()=>T.multiFind([legacy],[],{mapId:m.id,col:0,row:0},{mapId:m.id,col:1,row:0}),/existing start/);
 assert.equal(T.landmarkPortalCurrent(legacy,{col:0,row:0}),false);
 const normal=source();assert.equal(T.sourceGridEligible(normal),true);assert.equal(A.visualGridCandidates(normal,T)[0].pixels,16);
});
