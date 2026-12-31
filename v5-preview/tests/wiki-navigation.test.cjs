const test=require('node:test'),assert=require('node:assert/strict'),N=require('../v5-wiki-navigation.js');
const routes=[{id:'unova:shopping-mall-nine',region:'Unova',name:'Shopping Mall Nine',connections:[{name:'Route 9',requires:[]}]},{id:'unova:route-9',region:'Unova',name:'Route 9'},{id:'kanto:route-9',region:'Kanto',name:'Route 9'},{id:'unova:opelucid-city',region:'Unova',name:'Opelucid City'}];
const d=N.destination(routes,'unova:shopping-mall-nine','2F');
test('exact region and approach, floor and conditional Fly source',()=>{assert.equal(d.region,'Unova');assert.deepEqual(d.approaches,[{id:'unova:route-9',name:'Route 9'}]);assert.equal(d.floor,'2F');assert.equal(d.fly.name,'Opelucid City');assert.match(d.fly.steps[1],/west/);assert.equal(N.destination([...routes,routes[0]],d.id),null);});
test('conflicting or wrong-floor private map evidence excluded',()=>{const m={id:'m',region:'Unova',floor:'2F',candidateEvidence:{routeId:d.id}};assert.equal(N.atlasMatches([m,{...m,floor:'1F'},{...m,region:'Kanto'},{...m,visualReference:{routeId:'other'}},{...m,candidateEvidence:null}],d).length,1);});
test('Fly permission alone is insufficient; exact unlocked map also required',()=>{const m={id:'city',region:'Unova',candidateEvidence:{routeId:d.fly.id}},s={status:[{region:'Unova',ability:'Fly',available:true}],flyMaps:[]};assert.equal(N.flyReview([m],d,s).status,'review-required');assert.equal(N.flyReview([m],d,{...s,flyMaps:['city']}).status,'recorded-permission-and-destination');assert.equal(N.flyReview([m],d,{...s,status:[{region:'Kanto',ability:'Fly',available:true}],flyMaps:['city']}).status,'review-required');});

const key=(region,name)=>region+'|'+name;
test('canonical navigation distinguishes normalized aliases from exact selector names',()=>{
 const target={id:'dest',region:'Unova',name:'Town',connections:[{name:'Route 1'}]};
 const approach={id:'r1',region:'Unova',name:'Route 1',connections:[{name:'Town',direction:'North',requires:[]}]};
 const alias={id:'alias',region:'Unova',name:'Ｒｏｕｔｅ １',connections:[{name:'Town'}]};
 const rows=[target,approach,alias,{id:'other',region:'Kanto',name:'Route 1'}];
 const result=N.destination(rows,'dest');
 assert.deepEqual(result.approaches,[]);
 assert.deepEqual(result.incoming,[]);
 assert.deepEqual(N.canonicalLandingChoices(rows,'Unova',key),rows.slice(0,3).map(r=>[key(r.region,r.name),r.name]));
 assert.equal(N.destination([...rows,{id:'alias-town',region:' unova ',name:' town '}],'dest'),null);
});
test('canonical selector excludes exact duplicates, duplicate IDs across regions and NaN',()=>{
 const r=[{id:'a',region:'Unova',name:'A'},{id:'b',region:'Unova',name:'B'},{id:'c',region:'Unova',name:'B'},
 {id:'a',region:'Kanto',name:'C'},{id:'d',region:'Unova',name:'D'},{id:NaN,region:'Unova',name:'E'},{id:'f',region:'Unova',name:NaN}];
 assert.deepEqual(N.canonicalLandingChoices(r,'Unova',key),[['Unova|D','D']]);
 assert.equal(N.destination(r,NaN),null);
});
test('connection ordering, requirements and exact regional feeder identity remain unchanged',()=>{
 const r=[{id:'a',region:'Unova',name:'Town',connections:[{name:'Route 2'},{name:'Route 1'}]},
 {id:'r1',region:'Unova',name:'Route 1',connections:[{name:'Town',direction:'South',requires:['Cut']}]},
 {id:'r2',region:'Unova',name:'Route 2',connections:[{name:'Town',direction:'East'}]},
 {id:'b',region:'Unova',name:'Other',connections:[{name:'Route 2',requires:[]},{name:'Route 1',requires:[],requirementsUnknown:true}]},
 {id:'c',region:'Kanto',name:'Other',connections:[{name:'Route 1'}]}];
 const d=N.destination(r,'a',' 2F ');
 assert.equal(d.floor,'2F');
 assert.deepEqual(d.approaches.map(x=>x.id),['r1','r2']);
 assert.deepEqual(d.incoming.map(x=>[x.id,x.direction,x.requires,x.unreviewed]),[['r1','South',['Cut'],false],['r2','East',null,true]]);
 assert.deepEqual(d.feederApproaches.map(x=>[x.fromId,x.viaId,x.unreviewed]),[['b','r1',true],['b','r2',false]]);
 d.incoming[0].requires.push('Surf');
 assert.deepEqual(r[1].connections[0].requires,['Cut']);
});
test('landing evidence is exact, explicitly unlocked, ordered, and rebuilt after edits',()=>{
 const r=[{id:'a',region:'Unova',name:'Town'},{id:'b',region:'Unova',name:'Other'}];
 const maps=[{id:'a1',region:'Unova',candidateEvidence:{routeId:'a'}},{id:'b1',region:'Unova',visualReference:{routeId:'b'}},
 {id:'a2',region:'Unova',candidateEvidence:{routeId:'a'},visualReference:{routeId:'a'}},
 {id:'conflict',region:'Unova',candidateEvidence:{routeId:'b'},visualReference:{routeId:'a'}},
 {id:'wrong',region:'Kanto',candidateEvidence:{routeId:'b'}}];
 assert.deepEqual(N.landingAreas(r,maps,{flyMaps:['a2','conflict','wrong']},key).map(x=>x.id),['a']);
 assert.deepEqual(N.landingAreas(r,maps,{flyMaps:['b1','a2']},key).map(x=>x.id),['a','b']);
 r.push({id:'alias',region:' unova ',name:'TOWN'});
 assert.deepEqual(N.landingAreas(r,maps,{flyMaps:['b1','a2']},key).map(x=>x.id),['b']);
 r.pop();
 assert.equal(N.destination(r,'a').name,'Town');
 r[0].name='Updated';
 assert.equal(N.destination(r,'a').name,'Updated');
});
