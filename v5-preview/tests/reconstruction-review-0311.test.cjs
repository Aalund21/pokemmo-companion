const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
function map(cols,rows){return {id:'m',region:'Unova',title:'Cave',floor:'1F',width:cols*3,height:rows*3,tileGrid:{...T.create(cols,rows),revision:'r'},reconstruction:{method:'Reviewed gameplay mosaic',revision:'r',frameCount:2,frameTimes:[1,2],calibration:{tileWidth:3,tileHeight:3,left:0,top:0,cols,rows},coverage:Array(cols*rows).fill(1)}}}
test('image coverage and terrain review are counted independently',()=>{
 const m=map(3,2);m.reconstruction.coverage=[1,.5,0,1,.5,0];m.tileGrid.cells=['walk','unknown','unknown','unknown','blocked','walk'];const before=JSON.stringify(m),r=A.reconstructionReview(m,T);
 assert.deepEqual(r.counts,{fullyObserved:2,partial:2,missing:2,classified:3,readyForTerrainReview:1,unclassifiedIncomplete:2,classifiedIncomplete:2});
 assert.equal(r.windows[0].ready,1);assert.equal(r.windows[0].classifiedIncomplete,2);assert.equal(JSON.stringify(m),before);assert.equal(r.spans.length,4);
});
test('windows partition every unresolved tile, never exceed 400 tiles, prioritize complete unknown tiles',()=>{
 const m=map(43,41);m.reconstruction.coverage.fill(0);for(let row=20;row<40;row++)for(let col=20;col<40;col++)m.reconstruction.coverage[row*43+col]=1;
 const r=A.reconstructionReview(m,T);assert.equal(r.windows.length,9);assert.equal(r.windows[0].ready,400);const visited=new Set();for(const w of r.windows){assert.ok((w.right-w.left+1)*(w.bottom-w.top+1)<=400);for(let y=w.top;y<=w.bottom;y++)for(let x=w.left;x<=w.right;x++){const id=y*43+x;assert.ok(!visited.has(id));visited.add(id)}}assert.equal(visited.size,43*41);
 assert.equal(r.counts.missing,43*41-400);assert.ok(A.reconstructionReviewText(m,r).includes('400 visible unclassified'));
});
test('replaced grid is never given old image review coordinates and complete coverage does not assert connectivity',()=>{
 const m=map(2,2);m.tileGrid.cells.fill('blocked');const r=A.reconstructionReview(m,T);assert.equal(r.windows.length,0);assert.ok(r.status.includes('verify connectivity'));m.tileGrid={...T.create(3,3),revision:'new'};const stale=A.reconstructionReview(m,T);assert.equal(stale.counts,null);assert.equal(stale.windows.length,0);assert.equal(stale.status,'Grid replaced — recalibration required');
});


test('capture queue ranks missing image pixels independently from terrain and includes classified gaps',()=>{
 const m=map(40,20);m.reconstruction.coverage.fill(1);for(let row=0;row<20;row++)for(let col=20;col<40;col++){const i=row*40+col;m.reconstruction.coverage[i]=0;m.tileGrid.cells[i]='blocked'}
 m.reconstruction.coverage[0]=4/9;const r=A.reconstructionReview(m,T),rows=A.reconstructionCaptureWindows(m,r);
 assert.equal(r.windows[0].left,0);assert.equal(rows[0].left,20);assert.equal(rows[0].index,1);assert.equal(rows[0].missingPixels,3600);assert.equal(rows[0].unobservedTiles,400);assert.deepEqual(rows[0].edges,['north','east','south']);assert.equal(rows[0].anchorTiles,0);
 assert.equal(rows[1].missingPixels,5);assert.equal(rows[1].anchorTiles,399);assert.deepEqual(rows[1].edges,['north','west']);assert.match(A.reconstructionReviewText(m,r),/3600 missing pixels/);
});
test('capture queue omits fully observed tiles even if terrain is unknown and refuses stale grid coordinates',()=>{
 const m=map(2,2);const r=A.reconstructionReview(m,T);assert.equal(r.counts.readyForTerrainReview,4);assert.deepEqual(A.reconstructionCaptureWindows(m,r),[]);m.reconstruction.coverage[0]=0;const old=A.reconstructionReview(m,T);m.tileGrid.revision='changed';assert.deepEqual(A.reconstructionCaptureWindows(m,old),[]);
});
