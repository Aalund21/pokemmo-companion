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
