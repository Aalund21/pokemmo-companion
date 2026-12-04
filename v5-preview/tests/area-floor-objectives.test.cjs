const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js');
const r={id:'r',region:'Kanto',trainers:[{id:'a',name:'A',floor:'1F',team:[{species:'Pikachu',level:10}]},{id:'b',name:'B',floor:'2F',team:[{species:null}]},{id:'c',name:'C',floor:'1F',team:[{species:'Pidgey',level:10}]},{id:'d',name:'D',floor:'',stageUnresolved:true,team:[]}],items:[]};
const checks={ [JSON.stringify(['r','trainers','a'])]:true };
const ids=q=>q.rows.map(x=>x.id);
test('floor filters separate exact floors and retain unspecified trainers under all or unknown',()=>{
 assert.deepEqual(ids(A.areaTrainerFilter(r,checks,{floor:'1F'})),['a','c']);
 assert.deepEqual(ids(A.areaTrainerFilter(r,checks,{floor:'@unknown'})),['d']);
 assert.deepEqual(ids(A.areaTrainerFilter(r,checks)),['a','b','c','d']);
 assert.equal(A.areaTrainerFilter(r,checks).unknownFloor,1);
});
test('progress and unresolved filters combine with floor without changing checks',()=>{
 const before=JSON.stringify(checks);
 assert.deepEqual(ids(A.areaTrainerFilter(r,checks,{floor:'1F',status:'remaining'})),['c']);
 assert.deepEqual(ids(A.areaTrainerFilter(r,checks,{status:'unknown'})),['b','d']);
 assert.deepEqual(ids(A.areaTrainerFilter(r,checks,{status:'done'})),['a']);
 assert.equal(JSON.stringify(checks),before);
});
test('next unfinished and previous remain within selected floor',()=>{
 assert.equal(A.filteredTrainerStep(r,checks,'a','next-unfinished',{floor:'1F'}),'c');
 assert.equal(A.filteredTrainerStep(r,checks,'c','next-unfinished',{floor:'1F'}),null);
 assert.equal(A.filteredTrainerStep(r,checks,'c','previous',{floor:'1F'}),'a');
 assert.equal(A.filteredTrainerStep(r,checks,null,'next',{floor:'2F'}),'b');
});
test('map objective statuses prioritize reviewed checklist over local flags',()=>{
 const m={routeCheckpoint:'key',collected:true};
 assert.equal(A.markerObjectiveStatus(m,{valid:true,done:false}),'remaining');
 assert.equal(A.markerObjectiveStatus(m,{valid:true,done:true}),'done');
 assert.equal(A.markerObjectiveStatus(m,{valid:true,done:true,repeatable:true}),'repeatable');
 assert.equal(A.markerObjectiveStatus(m,{valid:true,done:true,conflict:true}),'conflict');
 assert.equal(A.markerObjectiveStatus(m,{valid:true,excluded:true}),'excluded');
 assert.equal(A.markerObjectiveStatus(m,{valid:false,done:true}),'review');
 assert.equal(A.markerObjectiveStatus({collected:true},null),'unlinked');
});
test('remaining map excludes completed and unavailable gifts but retains unresolved links',()=>{
 const m={routeCheckpoint:'key'};
 for(const link of [{valid:true,done:true},{valid:true,excluded:true},{valid:true,done:true,repeatable:true}])assert.equal(A.markerObjectiveVisible(m,link,'remaining'),false);
 for(const link of [{valid:true},{valid:false},{valid:true,conflict:true}])assert.equal(A.markerObjectiveVisible(m,link,'remaining'),true);
 assert.equal(A.markerObjectiveVisible({collected:true},null,'remaining'),false);
 assert.equal(A.markerObjectiveVisible({collected:false},null,'remaining'),true);
 assert.equal(A.markerObjectiveVisible(m,{valid:true},'review'),false);
 assert.equal(A.markerObjectiveVisible(m,{valid:false},'review'),true);
});
