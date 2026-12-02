const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../v5-tile-path.js');

test('unobserved or malformed terrain never counts as walkable',()=>{
 for(const value of [undefined,null,'', 'typo', 'toString', {}, 0, 'unknown','blocked']){
  assert.equal(T.canTraverse(value,new Set()),false);
 }
 assert.equal(T.canTraverse('walk',new Set()),true);
 assert.equal(T.canTraverse('grass',new Set(),true),false);
 assert.equal(T.canTraverse('surf',new Set(['surf'])),true);
});

test('sparse tile grids cannot create a phantom path in either routing engine',()=>{
 const g=T.create(3,1);g.cells[0]='walk';g.cells[2]='walk';delete g.cells[1];
 g.start={col:0,row:0};g.end={col:2,row:0};
 assert.throws(()=>T.validate(g),/Invalid tile grid/);
 assert.throws(()=>T.find(g),/Invalid tile grid/);
 const m={id:'a',tileGrid:g},p=col=>({mapId:'a',col,row:0});
 assert.throws(()=>T.multiFind([m],[],p(0),p(2)),/Invalid tile grid/);
 const r=T.multiFindBatch([m],[],p(0),[{id:'target',point:p(2)}]);
 assert.equal(r.best,null);
 assert.equal(r.rows[0].status,'Route review needed');
});

test('sparse terrain patterns cannot silently stamp missing cells',()=>{
 const g=T.create(2,1),cells=['walk','grass'];delete cells[1];
 assert.throws(()=>T.stampPattern(g,{cols:2,rows:1,cells},{col:0,row:0,confirmed:true}),/valid reviewed terrain pattern/);
 assert.deepEqual(g.cells,['unknown','unknown']);
});

test('malformed sparse transition requirements cannot bypass route validation',()=>{
 const g={...T.create(1,1),cells:['walk']},p={col:0,row:0};
 const a={id:'a',tileGrid:T.edit(g,p,'Exit','A')},b={id:'b',tileGrid:T.edit(g,p,'Entrance','B')};
 const requires=['Surf'];delete requires[0];
 const link={from:T.portalRef(a,p),to:T.portalRef(b,p),requires};
 assert.throws(()=>T.multiFind([a,b],[link],{mapId:'a',...p},{mapId:'b',...p}),/Invalid transition requirements/);
});
