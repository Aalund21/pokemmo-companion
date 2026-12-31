// Run branch-level alternative-route tests in the v5 CI suite.
require('../../tests/route-alternatives.test.cjs');

const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../v5-route-alternatives.js'),T=require('../v5-tile-path.js');

test('alternative area search evaluates a shared gated edge once per operation and keeps summaries independent',()=>{
 const nodes=['s','a','b','c','t'].map(id=>({id,region:'Unova'}));
 const e=(from,to,requires=[],authority='reviewed')=>({from,to,requires,authority});
 const g={nodes,edges:[e('s','a',['Surf']),e('a','b'),e('b','t'),e('a','c'),e('c','t'),e('a','t',[],'manual')]};
 const refs=[{region:'Unova',ability:'Surf',location:'Test location'}];
 let reads=0;
 const ctx={strict:true,fieldAbilities:['Surf'],status:[{region:'Unova',ability:'Surf',available:false}],get references(){reads++;return refs}};
 const locked=A.areas(g,'s','t',ctx,false);
 assert.equal(reads,1);
 assert.equal(locked.available.length,0);
 assert.equal(locked.locked.length,2);
 assert.notStrictEqual(locked.locked[0].requirements[0],locked.locked[1].requirements[0]);
 assert.notStrictEqual(locked.locked[0].requirements[0].guidance,locked.locked[1].requirements[0].guidance);
 assert.strictEqual(locked.locked[0].missing[0],locked.locked[0].requirements[0]);
 locked.locked[0].requirements[0].guidance.location='Modified';
 assert.equal(locked.locked[1].requirements[0].guidance.location,'Test location');
 ctx.status[0].available=true;
 const unlocked=A.areas(g,'s','t',ctx,true);
 assert.equal(reads,2);assert.equal(unlocked.locked.length,0);assert.equal(unlocked.available[0].steps.length,2);
 assert.equal(A.areas(g,'t','s',ctx,true).available.length,0);
});
test('short-lived tile search cache respects time, access, directional movement and trainer/encounter settings',()=>{
 const grid={...T.create(5,3),cells:['walk','grass','walk','walk','walk','walk','cut-tree','east','walk','walk','walk','walk','walk','walk','walk'],start:{col:0,row:1},end:{col:4,row:1},
  trainers:[{name:'Synthetic',defeated:false,poses:[{col:2,row:2,facing:'east',range:2}]}]};
 const now=100000;
 const observed=T.obstacleEdit(grid,{col:1,row:1},{mode:'timed',minutes:1,replacement:'walk',note:'synthetic'},now);
 const map={region:'Unova',tileGrid:observed};
 let calls=0;
 const counted={...T,canTraverse(...x){calls++;return T.canTraverse(...x)}};
 const early=A.tiles(map,counted,{}, {avoidTrainers:true,avoidEncounters:true},now);
 assert.ok(early.available.length>0);assert.equal(early.available[0].points.length,5);assert.ok(calls<=5);
 assert.ok(early.available.every(r=>r.points.every(p=>p.row!==2||p.col<2)));
 calls=0;
 const late=A.tiles(map,counted,{}, {avoidTrainers:true,avoidEncounters:true},now+60001);
 assert.ok(late.locked.some(r=>r.missing.some(x=>x.requirement==='Cut')));
 assert.ok(calls<=5);
 const opened=A.tiles(map,counted,{unlocked:['Cut']},{avoidTrainers:false,avoidEncounters:false},now+60001);
 assert.ok(opened.available.some(r=>r.points.length===5));
 const opposite={...map,tileGrid:{...observed,start:{col:4,row:1},end:{col:0,row:1}}};
 const west=A.tiles(opposite,counted,{unlocked:['Cut']},{},now+60001);
 assert.ok(west.available.every(r=>r.steps.every(e=>e.from!==7||e.to===8)));
 assert.ok(opened.available.length>1);
 const shared=opened.available[0].steps.find(x=>opened.available[1].steps.some(y=>x.from===y.from&&x.to===y.to));
 if(shared)assert.notStrictEqual(shared,opened.available[1].steps.find(y=>shared.from===y.from&&shared.to===y.to));
});

test('cross-map alternative summaries share per-plan reviews, preserve exact requirement text, and detach result rows',()=>{
 const make=id=>({id,region:'Unova',title:id,tileGrid:{...T.create(8,3),cells:Array(24).fill('surf')}});
 const a=make('a'),b=make('b');
 const point=(mapId,col,row)=>({mapId,col,row});
 for(const row of [0,2]){
  a.tileGrid=T.edit(a.tileGrid,point('a',7,row),'Portal','Exit '+row);
  b.tileGrid=T.edit(b.tileGrid,point('b',0,row),'Portal','Entrance '+row);
 }
 const links=[0,2].map(row=>({from:T.portalRef(a,point('a',7,row)),to:T.portalRef(b,point('b',0,row)),requires:['surf']}));
 let obstacleCalls=0,terrainReads=0,referenceReads=0;
 const engine={...T,obstacleState(...args){obstacleCalls++;return T.obstacleState(...args)},terrain:new Proxy(T.terrain,{get(x,k){terrainReads++;return x[k]}})};
 const refs=[{region:'Unova',ability:'Surf',location:'Fixture coast',status:'reviewed'}];
 const context={strict:true,fieldAbilities:T.fieldAbilities,status:[],get references(){referenceReads++;return refs}};
 const q=A.crossMaps([a,b],links,point('a',0,1),point('b',7,1),engine,context);
 assert.equal(q.available.length,0);assert.equal(q.locked.length,2);
 assert.equal(obstacleCalls,2);assert.ok(terrainReads<=3);assert.ok(referenceReads<=T.fieldAbilities.length+1);
 assert.ok(q.locked.every(r=>r.requirements.length===1&&r.requirements[0].requirement==='surf'));
 assert.strictEqual(q.locked[0].requirements[0],q.locked[0].missing[0]);
 assert.notStrictEqual(q.locked[0].requirements[0],q.locked[1].requirements[0]);
 q.locked[0].requirements[0].guidance.location='Changed';
 assert.equal(q.locked[1].requirements[0].guidance.location,'Fixture coast');
 context.status=[{region:'Unova',ability:'Surf',available:true}];
 const next=A.crossMaps([a,b],links,point('a',0,1),point('b',7,1),engine,context);
 assert.equal(next.available.length,2);assert.equal(next.locked.length,0);
 assert.equal(obstacleCalls,4);
 assert.equal(A.crossMaps([a,b],links,point('b',7,1),point('a',0,1),engine,context).available.length,0);
});

test('cross-map summary cache refreshes timed obstacle terrain on later plans',()=>{
 const base={...T.create(5,1),cells:['walk','walk','cut-tree','walk','walk']},now=100000;
 const map={id:'m',title:'Fixture',region:'Unova',tileGrid:T.obstacleEdit(base,{col:2,row:0},{mode:'timed',minutes:1,replacement:'walk',note:'Reviewed fixture'},now)};
 const from={mapId:'m',col:0,row:0},to={mapId:'m',col:4,row:0};
 const early=A.crossMaps([map],[],from,to,T,{}, {},now+1);
 assert.equal(early.available.length,1);assert.deepEqual(early.available[0].requirements,[]);
 assert.equal(early.available[0].validUntil,now+60000);
 const late=A.crossMaps([map],[],from,to,T,{}, {},now+60001);
 assert.equal(late.available.length,0);assert.equal(late.locked.length,1);
 assert.equal(late.locked[0].missing[0].requirement,'Cut');
 const opened=A.crossMaps([map],[],from,to,T,{unlocked:['Cut']},{},now+60001);
 assert.equal(opened.available.length,1);assert.deepEqual(opened.available[0].missing,[]);
});
