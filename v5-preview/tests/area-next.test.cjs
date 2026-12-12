'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const N=require('../v5-area-next.js'),R=require('../v5-route-tools.js'),T=require('../v5-tile-path.js');
const route={id:'unova:synthetic',name:'Synthetic',region:'Unova',items:[{id:'near',name:'Near',kind:'item',requires:[]},{id:'far',name:'Far',kind:'hidden',requires:[]},{id:'surf',name:'Surf item',kind:'item',requires:['Surf']}],trainers:[]};
const key=id=>JSON.stringify([route.id,'items',id]);
let grid={...T.create(5,3),revision:'r1'};for(let row=0;row<3;row++)for(let col=0;col<5;col++)grid=T.edit(grid,{row,col},'walk');grid=T.edit(grid,{col:1,row:0},'blocked');
const map={id:'m',region:'Unova',title:'Synthetic',tileGrid:grid,markers:[{...T.center(grid,{col:2,row:0}),kind:'Item',label:'Near',routeCheckpoint:key('near')},{...T.center(grid,{col:0,row:2}),kind:'Hidden item',label:'Far',routeCheckpoint:key('far')},{...T.center(grid,{col:4,row:0}),kind:'Item',label:'Surf item',routeCheckpoint:key('surf')}]};
const pos=R.manualNavigationPoint(map,{col:0,row:0},T,1000),row=(id,required=false,state='selected')=>({key:key(id),required,state});
function calc(opts={}){const m=opts.map||map,checks=opts.checks||{};return N.calculate({route,map:m,links:R.mappedObjectives([route],[m],checks),checks,position:pos,access:[],now:2000,...opts},R,T)}
test('walking detour rather than geometric distance determines nearest',()=>{const q=calc();assert.equal(q.best.id,key('far'));assert.equal(q.best.steps,2);assert.equal(q.rows.find(x=>x.id===key('near')).steps,4)});
test('completed objective omitted',()=>assert.equal(calc({checks:{[key('far')]:true}}).best.id,key('near')));
test('missing field move excluded',()=>assert.ok(calc().excluded.some(x=>x.key===key('surf'))));
test('required stop prioritized over closer optional',()=>assert.equal(calc({run:{rules:{avoid:false}},objectives:{rows:[row('near',true),row('far')]}}).best.id,key('near')));
test('unselected run objectives excluded',()=>assert.equal(calc({run:{rules:{avoid:false}},objectives:{rows:[row('far',false,'skipped-optional'),row('near')]}}).best.id,key('near')));
test('unmapped required objective prevents optional recommendation',()=>assert.equal(calc({run:{rules:{avoid:false}},objectives:{rows:[row('missing',true),row('far')]}}).best,null));
test('unknown terrain cannot be used as shortcut',()=>{let g=T.edit(grid,{col:1,row:1},'unknown');const q=calc({map:{...map,tileGrid:g}});assert.equal(q.rows.find(x=>x.id===key('near')).steps,6)});
test('stale position rejected',()=>assert.ok(calc({position:{...pos,revision:'old'}}).status.includes('Confirm')));
test('no reviewed access rejected',()=>assert.ok(calc({access:null}).status.includes('field access')));
test('unreachable required does not fall back to optional',()=>{const g=T.edit(grid,{col:2,row:0},'blocked');assert.equal(calc({map:{...map,tileGrid:g},run:{rules:{avoid:false}},objectives:{rows:[row('near',true),row('far')]}}).best,null)});
test('no position cannot infer walking distance',()=>assert.equal(calc({position:null}).rows.length,0));

function floorFixture(){
 const first={...map,markers:[map.markers[0]],floor:'1F',tileGrid:T.edit(grid,{col:0,row:1},'Stairs','Upstairs')};
 let g={...T.create(3,1),revision:'upper1'};for(let col=0;col<3;col++)g=T.edit(g,{col,row:0},'walk');g=T.edit(g,{col:0,row:0},'Stairs','Downstairs');
 const upper={id:'upper',region:'Unova',floor:'2F',tileGrid:g,markers:[{...T.center(g,{col:0,row:0}),kind:'Hidden item',label:'Far',routeCheckpoint:key('far')}]};
 const connections=[{from:T.portalRef(first,{col:0,row:1}),to:T.portalRef(upper,{col:0,row:0}),requires:[]}],maps=[first,upper];
 const compute=(opts={})=>N.calculate({route,map:first,maps,connections,links:R.mappedObjectives([route],maps,{}),checks:{},position:R.manualNavigationPoint(first,{col:0,row:0},T,1000),access:[],now:2000,...opts},R,T);
 return {first,upper,maps,connections,compute};
}
test('cross-floor shortest path can beat local detour',()=>{const q=floorFixture().compute();assert.equal(q.best.id,key('far'));assert.equal(q.best.floor,'2F');assert.equal(q.best.steps,2);assert.equal(q.path.crossings.length,1)});
test('no connection means no upstairs path',()=>{const q=floorFixture().compute({connections:[]});assert.equal(q.best.id,key('near'));assert.equal(q.rows.find(x=>x.id===key('far')).steps,null)});
test('gated stairs withheld without field ability',()=>{const z=floorFixture(),q=z.compute({connections:z.connections.map(x=>({...x,requires:['Surf']}))});assert.equal(q.best.id,key('near'))});
test('confirmed field access opens gated connection',()=>{const z=floorFixture(),q=z.compute({connections:z.connections.map(x=>({...x,requires:['Surf']})),access:['Surf']});assert.equal(q.best.id,key('far'))});
test('stale floor revision invalidates transition',()=>{const z=floorFixture(),q=z.compute({maps:[z.first,{...z.upper,tileGrid:{...z.upper.tileGrid,revision:'changed'}}]});assert.equal(q.best.id,key('near'))});
test('reverse floor transition is not inferred',()=>{const z=floorFixture(),q=z.compute({position:R.manualNavigationPoint(z.upper,{col:0,row:0},T,1000),run:{rules:{avoid:false}},objectives:{rows:[row('near',true),row('far')]}});assert.equal(q.best,null)});
test('maps outside explicit scope excluded',()=>{const z=floorFixture(),q=z.compute({maps:[z.first]});assert.equal(q.best.id,key('near'));assert.equal(q.rows.length,1)});
test('required upstairs objective takes priority when linked',()=>{const z=floorFixture(),q=z.compute({run:{rules:{avoid:false}},objectives:{rows:[row('near'),row('far',true)]}});assert.equal(q.best.id,key('far'))});

test('exact optimizer avoids nearest-first trap',()=>{const q=N.orderStops([{id:'a'},{id:'b'},{id:'c'}],[[0,1,1],[1,0,10],[1,10,0],[1,2,2]]);assert.equal(q.steps,4);assert.equal(q.order.length,3);assert.ok(q.order[0]!==0)});
test('directed dead end visited last rather than first',()=>{const q=N.orderStops([{id:'dead'},{id:'safe'}],[[0,null],[2,0],[1,3]]);assert.equal(q.order.join(','),'1,0');assert.equal(q.steps,5)});
test('required stops precede optional even when longer',()=>{const q=N.orderStops([{id:'optional'},{id:'required',required:true}],[[0,1],[1,0],[1,4]]);assert.equal(q.order.join(','),'1,0')});
test('unreachable required blocks optional substitution',()=>{const q=N.orderStops([{id:'optional'},{id:'required',required:true}],[[0,1],[1,0],[1,null]]);assert.equal(q.order.length,0);assert.equal(q.omitted.length,2)});
test('largest reachable required subset wins over optional',()=>{const q=N.orderStops([{id:'r1',required:true},{id:'r2',required:true},{id:'o'}],[[0,null,1],[null,0,1],[1,1,0],[1,2,1]]);assert.equal(q.order.length,1);assert.equal(q.order[0],0)});
test('zero movement between distinct interaction objectives allowed',()=>{const q=N.orderStops([{id:'a'},{id:'b'}],[[0,0],[0,0],[0,0]]);assert.equal(q.steps,0);assert.equal(q.order.length,2)});
test('invalid negative distances rejected',()=>{let threw=false;try{N.orderStops([{id:'a'}],[[0],[-1]])}catch{threw=true}assert.ok(threw)});
test('full sweep uses actual reviewed graph across floors',()=>{const z=floorFixture(),q=N.sweep({route,map:z.first,maps:z.maps,connections:z.connections,links:R.mappedObjectives([route],z.maps,{}),checks:{},position:R.manualNavigationPoint(z.first,{col:0,row:0},T,1000),access:[],now:2000},R,T);assert.equal(q.plan.legs.length,2);assert.equal(q.plan.legs[0].id,key('near'));assert.equal(q.plan.legs[1].id,key('far'));assert.equal(q.plan.steps,q.plan.legs.reduce((n,x)=>n+x.legSteps,0))});

test('final exit changes optimal ordering',()=>{const targets=[{id:'a'},{id:'b'}],matrix=[[0,2],[2,0],[1,2]];assert.equal(N.orderStops(targets,matrix).order.join(','),'0,1');const q=N.orderStops(targets,matrix,[1,8,3]);assert.equal(q.order.join(','),'1,0');assert.equal(q.steps,5);assert.equal(q.exitSteps,1)});
test('cannot finish from one-way dead end',()=>{const q=N.orderStops([{id:'dead'},{id:'safe'}],[[0,null],[1,0],[1,2]],[null,1,3]);assert.equal(q.order.join(','),'1');assert.equal(q.omitted.join(','),'0')});
test('unreachable final destination returns no route',()=>assert.equal(N.orderStops([{id:'a'}],[[0],[1]],[null,null]),null));
test('exit only supports zero stops',()=>{const q=N.orderStops([], [[]],[4]);assert.equal(q.steps,4);assert.equal(q.exitSteps,4)});
test('required priority remains with an exit',()=>{const q=N.orderStops([{id:'a',required:true},{id:'b'}],[[0,2],[1,0],[3,1]],[1,1,1]);assert.equal(q.order.join(','),'0,1')});
function exitFixture(){const z=floorFixture(),exit=T.portalRef(z.upper,{col:0,row:0}),input={route,map:z.first,maps:z.maps,connections:z.connections,links:R.mappedObjectives([route],z.maps,{}),checks:{},position:R.manualNavigationPoint(z.first,{col:0,row:0},T,1000),access:[],now:2000,exit,exitConfirmed:true};return {z,exit,input}};
test('reviewed exit included in cross-floor graph',()=>{const {input}=exitFixture(),q=N.sweep(input,R,T);assert.equal(q.plan.legs.length,2);assert.equal(q.plan.exit.label,'Downstairs');assert.equal(q.plan.steps,q.plan.legs.reduce((n,x)=>n+x.legSteps,0)+q.plan.exit.steps)});
test('unconfirmed exit rejected',()=>{const {input}=exitFixture(),q=N.sweep({...input,exitConfirmed:false},R,T);assert.equal(q.plan,null);assert.ok(q.planStatus.includes('Confirm'))});
test('stale exit rejected',()=>{const {input,exit}=exitFixture(),q=N.sweep({...input,exit:{...exit,revision:'old'}},R,T);assert.equal(q.plan,null);assert.ok(q.planStatus.includes('changed'))});
test('unreachable exit rejected',()=>{const {input}=exitFixture(),q=N.sweep({...input,connections:[]},R,T);assert.equal(q.plan,null);assert.ok(q.planStatus.includes('No reviewed path'))});
test('exit options only use scoped current portal references',()=>{const {z}=exitFixture(),opts=N.exitOptions(z.maps,T);assert.equal(opts.length,2);assert.equal(opts[1].ref.mapId,'upper')});
test('all mapped objectives complete permits exit-only review',()=>{const {input,z}=exitFixture(),checks={[key('near')]:true,[key('far')]:true},q=N.sweep({...input,checks,links:R.mappedObjectives([route],z.maps,checks)},R,T);assert.equal(q.plan.legs.length,0);assert.equal(q.plan.steps,2)});
test('required unmapped objective prevents exit-only review',()=>{const {input}=exitFixture(),q=N.sweep({...input,run:{rules:{avoid:false}},objectives:{rows:[row('missing',true)]}},R,T);assert.equal(q.plan,null)});

test('partially reachable required sweep cannot recommend an exit',()=>{const {input}=exitFixture(),q=N.sweep({...input,run:{rules:{avoid:false}},objectives:{rows:[row('near',true),row('missing',true)]}},R,T);assert.equal(q.plan,null);assert.ok(q.planStatus.includes('Required objectives'))});
test('future mandatory visit is not a current mandatory stop',()=>{const q=calc({run:{rules:{avoid:false}},objectives:{rows:[row('missing',true,'future-stage'),row('far')]}});assert.equal(q.best.id,key('far'))});
test('stale marker association cannot be routed',()=>{const links=R.mappedObjectives([route],[map],{}),m={...map,markers:map.markers.map((p,i)=>i===1?{...p,routeCheckpoint:key('near')}:p)};const q=calc({map:m,links});assert.ok(q.excluded.some(x=>x.key===key('far')));assert.equal(q.best,null);assert.ok(q.excluded.some(x=>x.key===key('near')))});
test('duplicate objective link cannot be routed',()=>{const links=R.mappedObjectives([route],[map],{}),q=calc({links:[...links,links[1]]});assert.equal(q.best.id,key('near'));assert.ok(q.excluded.some(x=>x.key===key('far')))});

test('same-region foreign area cannot provide a shortcut or start',()=>{const z=floorFixture(),foreign={...z.upper,visualReference:{routeId:'unova:other'}};const q=z.compute({maps:[z.first,foreign],position:R.manualNavigationPoint(foreign,{col:0,row:0},T,1000)});assert.equal(q.best,null);assert.ok(q.status.includes('Confirm'))});
test('duplicate map IDs are excluded from the scope',()=>{assert.equal(calc({maps:[map,{...map}]}).best,null)});
test('story-blocked mandatory objective is not routed or replaced by optional',()=>{const q=calc({run:{rules:{avoid:false}},objectives:{rows:[row('near',true),row('far')]},blockedObjectives:[{key:key('near')}]});assert.equal(q.best,null);assert.ok(q.excluded.some(x=>x.key===key('near')&&x.reason.includes('Earlier story')))});
test('active run with missing encounter gate cannot route to exit',()=>{const {input}=exitFixture();const q=N.sweep({...input,run:{rules:{avoid:false}},objectives:{rows:[row('near',true),row('far',true)]}},R,T);assert.equal(q.plan,null);assert.ok(q.planStatus.includes('encounter'))});
test('reviewed active gate permits complete selected sweep to exit',()=>{const {input}=exitFixture();const q=N.sweep({...input,run:{rules:{avoid:false}},objectives:{rows:[row('near',true),row('far',true)]},gate:{allowed:true}},R,T);assert.equal(q.plan.legs.length,2)});
test('story exit block is retained even with reviewed encounter gate',()=>{const {input}=exitFixture();const q=N.sweep({...input,run:{rules:{avoid:false}},objectives:{rows:[]},gate:{allowed:true},exitBlock:'Earlier action'},R,T);assert.equal(q.plan,null)});

test('title alone does not establish a reviewed area grid',()=>{const m={...map,markers:[]};const q=calc({map:m,links:[]});assert.equal(q.ready,false);assert.equal(q.best,null)});
test('duplicate run objectives prevent even an exit-only sweep',()=>{const {input}=exitFixture();const q=N.sweep({...input,run:{rules:{avoid:false}},objectives:{rows:[row('near'),row('near')]},gate:{allowed:true}},R,T);assert.equal(q.ready,false);assert.equal(q.plan,null)});
test('fresh completion prevents routing based on stale incomplete link',()=>{const links=R.mappedObjectives([route],[map],{}),q=calc({links,checks:{[key('far')]:true}});assert.equal(q.best.id,key('near'));assert.ok(q.excluded.some(x=>x.key===key('far')))});
