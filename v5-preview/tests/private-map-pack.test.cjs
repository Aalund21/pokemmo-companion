const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),P=require('../v5-private-map-pack.js');
const b=Buffer.from('89504e470d0a1a0a','hex'),sha=crypto.createHash('sha256').update(b).digest('hex'),digest=async x=>crypto.createHash('sha256').update(x).digest('hex'),decode=async()=>[10,10],ids=new Set(['unova:test']);
const raw=()=>({schemaVersion:1,status:'private-appearance-only',panels:[{id:'p1',areaId:'unova:test',section:'<script>unsafe</script>',width:10,height:10,mime:'image/png',sha256:sha,imageBase64:b.toString('base64'),routingEnabled:false,collisionReviewed:false,distributionApproved:false,polygons:[{id:'a',kind:'ground',label:'<img>',points:[[0,0],[10,0],[0,10]]}]}]});
test('local package keeps exact aspect and never authorizes navigation',async()=>{const p=await P.validate(raw(),ids,digest,decode);assert.equal(p.routingEnabled,false);assert.equal(P.areaPanels(p,'unova:other').length,0);const h=P.markup(p,'unova:test',{outlines:true});assert.match(h,/viewBox="0 0 10 10"/);assert.match(h,/data:image\/png;base64,/);assert.ok(!h.includes('<script>unsafe'));assert.ok(h.includes('&lt;img&gt;'));assert.ok(h.includes('no verified movement'));});
test('reject unsafe flags, foreign areas, duplicate hashes, invalid coordinates, image bytes and dimension mismatches',async()=>{for(const edit of [x=>x.panels[0].routingEnabled=true,x=>x.panels[0].distributionApproved=true,x=>x.panels[0].areaId='unknown',x=>x.panels.push({...x.panels[0],id:'p2'}),x=>x.panels[0].polygons[0].points[0]=[-1,0],x=>x.panels[0].sha256='0'.repeat(64),x=>x.panels[0].mime='image/svg+xml']){const x=raw();edit(x);await assert.rejects(P.validate(x,ids,digest,decode));}await assert.rejects(P.validate(raw(),ids,digest,async()=>[9,10]));});

const native=()=>({schemaVersion:1,status:'rom-candidate-only',zone:418,cols:3,rows:2,tileWorldUnits:16,cells:[{id:0,col:0,row:0,point:[1,1]},{id:1,col:1,row:0,point:[4,1]},{id:4,col:1,row:1,point:[4,5]},{id:5,col:2,row:1,point:[8,5]}],edges:[[0,1],[1,4]]});
test('private native candidate route stays separate from global routing and supports old packages',async()=>{
 const x=raw();x.panels[0].nativeTrial=native();
 const p=await P.validate(x,ids,digest,decode),n=p.panels[0].nativeTrial;
 assert.equal(p.routingEnabled,false);assert.equal(p.panels[0].routingEnabled,false);
 assert.deepEqual(P.candidatePath(n,0,4),[0,1,4]);assert.deepEqual(P.candidatePath(n,4,0),[4,1,0]);assert.deepEqual(P.candidatePath(n,0,0),[0]);assert.equal(P.candidatePath(n,0,5),null);assert.equal(P.candidatePath(n,99,0),null);
 assert.match(P.markup(p,'unova:test'),/data-private-native-overlay/);
 assert.match(P.markup(p,'unova:test'),/PokeMMO movement is not certified/);
 const old=await P.validate(raw(),ids,digest,decode);assert.doesNotMatch(P.markup(old,'unova:test'),/data-private-native-overlay/);
});
test('native graph rejects invalid dimensions, forged tile IDs, nonadjacent edges, duplicate edges and unsafe status',async()=>{
 for(const edit of [n=>n.status='verified',n=>n.tileWorldUnits=32,n=>n.cols=0,n=>n.cells[0].id=9,n=>n.cells[0].point=[-1,1],n=>n.cells.push({...n.cells[0]}),n=>n.edges.push([0,4]),n=>n.edges.push([1,0]),n=>n.edges.push([1,99])]){
  const x=raw();x.panels[0].nativeTrial=native();edit(x.panels[0].nativeTrial);await assert.rejects(P.validate(x,ids,digest,decode));
 }
});
