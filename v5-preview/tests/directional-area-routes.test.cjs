const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-alternatives.js'),G=require('../v5-path-graph.js'),N=require('../v5-wiki-navigation.js');
const r=(name,connections=[])=>({id:'unova:'+name.toLowerCase(),region:'Unova',name,source:{url:'fixture'},connections});
const e=(name,direction,requires=[])=>({name,direction,requires});
const rows=[r('Start',[e('North','north',['Surf']),e('West','west'),e('East','east'),e('Dead','south')]),r('North',[e('Goal','south')]),r('West',[e('Detour','north')]),r('Detour',[e('Goal','east')]),r('East',[e('Goal','west',null)]),r('Dead'),r('Remote',[e('Goal','north')]),r('Goal',[e('Exit','south')]),r('Exit')];
const g=G.graph(rows),k=x=>G.key('Unova',x),ctx={strict:true,fieldAbilities:['Surf'],status:[],unlocked:['Surf']};
const run=(c=ctx)=>A.directionalAreas(g,k('Start'),k('Goal'),c),arrival=(q,name)=>q.arrivals.find(x=>x.edge.from===k(name)),depart=(q,name)=>q.departures.find(x=>x.edge.to===k(name));
test('all arrivals stay visible, shortest locked route never beats available longer route',()=>{const q=run();assert.equal(q.arrivals.length,4);assert.equal(q.best.steps.length,3);assert.equal(arrival(q,'North').status,'conditional');assert.equal(arrival(q,'East').status,'conditional');assert.equal(arrival(q,'Remote').status,'no-path');assert.equal(arrival(q,'Detour').status,'available');assert.equal(q.arrivals.some(x=>x.edge.from===k('Exit')),false);});
test('recorded regional permission unlocks shorter route but preserves every other approach',()=>{const q=run({...ctx,status:[{region:'Unova',ability:'Surf',available:true}]});assert.equal(q.best.steps.length,2);assert.equal(q.arrivals.length,4);assert.equal(arrival(q,'East').status,'conditional');assert.equal(arrival(q,'East').conditional.missing[0].kind,'unreviewed');});
test('departure directions include dead ends without looping through start or goal',()=>{const q=run();assert.equal(q.departures.length,4);assert.equal(depart(q,'Dead').status,'no-path');assert.equal(depart(q,'West').status,'available');assert.equal(depart(q,'North').status,'conditional');});
test('blank start lists inbound records without guessing access; same area does not route',()=>{const q=A.directionalAreas(g,'',k('Goal'),ctx);assert.equal(q.arrivals.length,4);assert.equal(q.best,null);assert.equal(q.arrivals.every(x=>x.status==='choose-start'),true);assert.equal(A.directionalAreas(g,k('Goal'),k('Goal'),ctx).status,'already-there');});
test('manual links can be excluded and unknown gates cannot be checked away',()=>{const h=G.graph(rows,[{fromRegion:'Unova',from:'Start',toRegion:'Unova',to:'Goal',direction:'private review',requires:[],source:'fixture'}]);assert.equal(A.directionalAreas(h,k('Start'),k('Goal'),ctx,true).best.steps.length,1);assert.equal(A.directionalAreas(h,k('Start'),k('Goal'),ctx,false).best.steps.length,3);assert.equal(arrival(run({...ctx,unlocked:[G.unknownRequirements]}),'East').status,'conditional');});
test('wiki approach feeders are canonical, directional, region-specific and do not use destination exit',()=>{const target=r('Store',[e('Route 9','exit')]),road=r('Route 9',[e('Store','north entrance',null)]),west=r('Bridge',[e('Route 9','east',null)]),east=r('City',[e('Route 9','west')]),other={...east,id:'kanto:city',region:'Kanto'};const q=N.destination([target,road,west,east,other],target.id);assert.equal(q.incoming.length,1);assert.equal(q.incoming[0].unreviewed,true);assert.equal(q.feederApproaches.length,2);assert.deepEqual(q.feederApproaches.map(x=>[x.from,x.direction,x.unreviewed]),[['Bridge','east',true],['City','west',false]]);});

test('shared reverse search preserves forward edge-order ties, parallel links and excluded start',()=>{
 const nodes=['s','x','a','b','t','dead'].map(id=>({id,region:'Unova'}));
 const edge=(from,to,direction,extra={})=>({from,to,direction,requires:[],authority:'reviewed',...extra});
 const h={nodes,edges:[
  edge('s','x','start'),edge('s','dead','dead end'),
  edge('x','a','first outgoing'),edge('x','a','parallel outgoing'),edge('x','b','second outgoing'),
  edge('b','t','reverse visits b first'),edge('a','t','first forward branch'),
  edge('x','s','return'),edge('t','s','exit'),edge('s','s','self'),edge('t','t','self'),
 ]};
 const q=A.directionalAreas(h,'s','t',ctx);
 assert.deepEqual(q.departures[0].available.steps.map(x=>x.direction),['start','first outgoing','first forward branch']);
 assert.equal(q.departures[1].status,'no-path');
 assert.equal(q.departures[2].status,'no-path');
 assert.deepEqual(q.arrivals.map(x=>x.status),['available','available','no-path']);
 assert.notEqual(q.departures[0].available.steps,q.arrivals[1].available.steps);
 // Access changes must never reuse a prior frontier across calls.
 h.edges[2].requires=['Surf'];h.edges[3].requires=['Surf'];
 const locked=A.directionalAreas(h,'s','t',ctx);
 assert.deepEqual(locked.departures[0].available.steps.map(x=>x.direction),['start','second outgoing','reverse visits b first']);
 const unlocked=A.directionalAreas(h,'s','t',{...ctx,status:[{region:'Unova',ability:'Surf',available:true}]});
 assert.equal(unlocked.departures[0].available.steps[1].direction,'first outgoing');
});

test('overlapping directional corridors reuse bounded frontiers instead of repeated walks',()=>{
 const width=20,length=40,ids=['start','goal',...Array.from({length:width},(_,i)=>'f'+i),...Array.from({length:width},(_,i)=>'l'+i),...Array.from({length},(_,i)=>'m'+i)];
 let reads=0;
 const edge=(from,to)=>({get from(){reads++;return from},get to(){reads++;return to},direction:'fixture',requires:[],authority:'reviewed'});
 const edges=[];
 for(let i=0;i<width;i++)edges.push(edge('start','f'+i),edge('f'+i,'m0'),edge('m'+(length-1),'l'+i),edge('l'+i,'goal'));
 for(let i=0;i<length-1;i++)edges.push(edge('m'+i,'m'+(i+1)));
 const h={nodes:ids.map(id=>({id,region:'Unova'})),edges};
 const q=A.directionalAreas(h,'start','goal',ctx);
 assert.equal(q.arrivals.length,width);assert.equal(q.departures.length,width);
 assert.ok(q.arrivals.every(x=>x.available.steps.length===length+3));
 assert.ok(q.departures.every(x=>x.available.steps.length===length+3));
 assert.ok(reads<20000,'expected bounded shared frontier endpoint reads; got '+reads);
 assert.equal(q.best.steps.length,length+3);
});
