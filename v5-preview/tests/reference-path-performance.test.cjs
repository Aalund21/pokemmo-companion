'use strict';
const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-route-tools.js');
const move=(name,requires=[])=>({name,requires,direction:'east'});
const r=(id,name,connections=[],throughReview=[])=>({id,name,region:'Unova',source:{url:'https://example.invalid/synthetic'},connections,throughReview});
test('a prebuilt graph preserves directional crossing warnings, field gates, and warning order',()=>{
 const routes=[
  r('start','Start',[move('First')]),
  r('a','First',[move('Second')],[{from:'Start',to:'Second',via:'First gate',requires:['Surf'],requirementMode:'mandatory',note:'synthetic gate'}]),
  r('b','Second',[move('End')],[{from:'First',to:'End',via:'Second gate',requires:[],requirementMode:'unresolved',note:'synthetic unresolved path'}]),
  r('end','End'),
 ];
 const g=A.connections(routes),opts={available:['Surf']};
 const q=A.referencePathFromConnections(g,'start','end',opts);
 a.deepEqual(q,A.referencePath(routes,'start','end',opts));
 a.deepEqual(q.steps.map(e=>e.to),['a','b','end']);
 a.deepEqual(q.throughWarnings.map(w=>w.via),['First gate','Second gate']);
 a.deepEqual(q.required,['Surf']);a.equal(q.unknownRequirements,true);
 a.equal(A.referencePathFromConnections(g,'start','end',{available:[]}).status,'No sourced chain');
 a.equal(A.referencePathFromConnections(g,'end','start',opts).status,'No sourced chain');
 a.equal(A.referencePathFromConnections(g,'start','end',{...opts,avoidUnreviewedThrough:true}).status,'No sourced chain');
 a.deepEqual(A.referencePathFromConnections(g,'start','start').steps,[]);
 a.throws(()=>A.referencePathFromConnections(g,'start','missing'),/Choose sourced/);
});
test('equal-length paths preserve source order and a newly prepared graph uses new evidence',()=>{
 const routes=[r('a','A',[move('C'),move('B')]),r('b','B',[move('D')]),r('c','C',[move('D')]),r('d','D')];
 a.deepEqual(A.referencePathFromConnections(A.connections(routes),'a','d').steps.map(e=>e.to),['c','d']);
 routes[0].connections.reverse();
 a.deepEqual(A.referencePath(routes,'a','d').steps.map(e=>e.to),['b','d']);
 routes[0].connections[0].requires=null;
 a.deepEqual(A.referencePath(routes,'a','d',{available:[]}).steps.map(e=>e.to),['c','d']);
});
