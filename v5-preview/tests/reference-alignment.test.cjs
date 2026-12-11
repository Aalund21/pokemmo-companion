const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-reference-alignment.js'),C=require('../v5-terrain-compiler.js');
const s={...A.anville,width:100,height:100};
const anchor=(id,x,y,role='fit',tile=[x/10-5,y/10-5])=>({id,pixel:[x,y],tile,role,evidence:'synthetic ground landmark'});
const anchors=[anchor('a',10,10),anchor('b',90,10),anchor('c',10,90),anchor('d',90,90,'check')];
const target={areaId:s.areaId,plane:s.plane,minCol:-5,minRow:-5,cols:11,rows:11};
const shape={id:'floor',terrain:'walk',points:[[15,15],[85,15],[85,85],[15,85]],reviewed:true,confirmed:true};
test('Intake validates edition, source and plane; Anville starts unreviewed',()=>{
 assert.equal(A.source(A.anville).reviewed,false);
 assert.equal(A.source(A.anville).rights,'reference-only');
 assert.throws(()=>A.source({...s,edition:'B2W2'}));
 assert.throws(()=>A.source({...s,url:'javascript:bad'}));
});
test('Affine alignment uses independent check and reports residuals',()=>{
 const a=A.align(s,anchors);
 assert.equal(a.status,'aligned-candidate');assert.ok(a.maxCheck<1e-9);assert.ok(a.maxFit<1e-9);
 assert.equal(a.reviewed,false);assert.equal(a.routable,false);
 assert.throws(()=>A.align(s,anchors.slice(0,3)));
 assert.throws(()=>A.align(s,[...anchors,anchor('e',10,10,'check')]));
});
test('Rejects mismatch, reflection, poorly distributed and collinear landmarks',()=>{
 assert.equal(A.align(s,[...anchors.slice(0,3),anchor('d',90,90,'check',[9,9])]).status,'needs-review');
 const mirror=anchors.map(a=>({...a,tile:[-a.tile[0],a.tile[1]]}));
 assert.ok(A.align(s,mirror).reasons.includes('Mirrored or degenerate alignment'));
 assert.throws(()=>A.align(s,[anchor('a',10,10),anchor('b',20,20),anchor('c',30,30),anchor('d',90,90,'check')]));
 const small=[anchor('a',10,10),anchor('b',15,10),anchor('c',10,15),anchor('d',15,15,'check')];
 assert.equal(A.align(s,small).status,'needs-review');
});
test('Converted polygons integrate with existing compiler and cannot certify collision',()=>{
 const p=A.candidatePolygons(s,anchors,target,[shape]);
 assert.equal(p[0].reviewed,false);assert.equal(p[0].confirmed,false);
 const q=C.compile({...target,polygons:p});
 assert.ok(q.counts.candidate>0);assert.equal(q.counts.reviewed,0);
 assert.ok(C.asGrid(q).cells.every(x=>x==='unknown'));
 assert.ok(C.preview(q,{col:-2,row:-2},{col:2,row:2}).steps.length>0);
 assert.throws(()=>A.candidatePolygons(s,anchors,{...target,plane:'upper'},[shape]));
 assert.throws(()=>A.candidatePolygons(s,anchors,target,[{...shape,points:[[0,0],[110,0],[5,5]]}]));
 assert.throws(()=>A.candidatePolygons(s,anchors,target,[shape,shape]));
});
test('Rejects unsupported extrapolation and invalid layers',()=>{
 const narrow=[anchor('a',30,30),anchor('b',70,30),anchor('c',30,70),anchor('d',70,70,'check')];
 assert.throws(()=>A.candidatePolygons(s,narrow,target,[shape]));
 assert.throws(()=>A.candidatePolygons(s,anchors,target,[{...shape,layer:'obstacle'}]));
});
