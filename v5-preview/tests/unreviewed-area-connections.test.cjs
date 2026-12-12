'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../v5-path-graph.js');
const R=require('../v5-route-alternatives.js');
const key=name=>G.key('Unova',name);
const area=(name,connections)=>({region:'Unova',name,connections,source:{url:'synthetic fixture'}});
const search=(g,from,to,unlocked=[],includeManual=true)=>G.find(g,key(from),key(to),unlocked,includeManual);
const alternatives=(g,from,to,context={},includeManual=true)=>R.areas(g,key(from),key(to),context,includeManual);

test('actual Route 8 to Tubeline Bridge remains discoverable without claiming access',()=>{
 const route=require('../routes/unova-route-8.json');
 const g=G.graph([route]);
 assert.equal(search(g,'Route 8','Tubeline Bridge').status,'gated');
 const q=alternatives(g,'Route 8','Tubeline Bridge',{unlocked:[G.unknownRequirements,'Surf']});
 assert.equal(q.available.length,0);
 assert.equal(q.locked.length,1);
 assert.equal(q.locked[0].missing[0].kind,'unreviewed');
 assert.equal(q.locked[0].steps[0].requires.length,0);
});
test('known HM access and explicit gate-free edges take precedence over shorter unreviewed options',()=>{
 const g=G.graph([area('A',[{name:'C',requires:[],requirementsUnknown:true},{name:'B',requires:['Surf']}]),area('B',[{name:'C',requires:[]}])]);
 assert.deepEqual(search(g,'A','C').missing,['Surf']);
 assert.equal(search(g,'A','C',['Surf']).steps.length,2);
 const q=alternatives(g,'A','C',{unlocked:['Surf']});
 assert.equal(q.available[0].steps.length,2);
 assert.equal(q.locked[0].steps.length,1);
 assert.equal(q.locked[0].missing[0].kind,'unreviewed');
});
test('parallel reviewed edge and private confirmed entrance remain separate from unknown evidence',()=>{
 const source=area('A',[{name:'B',requires:null},{name:'B',requires:[]}]);
 const g=G.graph([source]);assert.equal(g.edges.length,2);
 assert.equal(search(g,'A','B').status,'connected');
 const from=area('A',[{name:'C',requires:null}]);
 const manual={fromRegion:'Unova',toRegion:'Unova',from:'A',to:'C',requires:[],source:'confirmed synthetic entrance'};
 const withManual=G.graph([from],[manual]);
 assert.equal(alternatives(withManual,'A','C').available.length,1);
 assert.equal(alternatives(withManual,'A','C',{},false).available.length,0);
 assert.equal(alternatives(withManual,'A','C',{},false).locked.length,1);
});
test('partially described connection keeps its known prerequisite without implying it is sufficient',()=>{
 const g=G.graph([area('A',[{name:'B',requires:['Story:story4'],requirementsUnknown:true}])]);
 assert.deepEqual(search(g,'A','B').missing,['Story:story4',G.unknownRequirements]);
 const q=alternatives(g,'A','B',{checks:{'Unova:story4':true}});
 assert.equal(q.available.length,0);
 assert.deepEqual(q.locked[0].missing.map(x=>x.kind),['unreviewed']);
});
