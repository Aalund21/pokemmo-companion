'use strict';
const test=require('node:test');
function runAdapterChecks({G,R,F,A,route8,tunnel,route204}){
 const key=(region,area)=>G.key(region,area),u=x=>key('Unova',x),h=x=>key('Hoenn',x),s=x=>key('Sinnoh',x);
 const area=(region,name,connections=[],throughReview=[])=>({region,name,connections,throughReview,source:{url:'https://example.invalid/synthetic'}});
 const e=(name,requires=[],extra={})=>({name,requires,...extra});
 const make=(routes,context={})=>A.buildFlyAreaPlanner({routes,graphApi:G,alternativesApi:R,flyApi:F,context});
 const assert=(v,label)=>{if(!v)throw Error(label)};
 let count=0;const check=(label,fn)=>{fn();count++};
 const town=area('Unova','Town',[e('Route 9')]),start=area('Unova','Start',[e('Mid'),e('Route 9',null)]),mid=area('Unova','Mid',[e('Route 9')]),other=area('Kanto','Town',[e('Route 9')]);
 const rows=[town,start,mid,other];const fly={region:'Unova',ability:'Fly',available:true};
 const query={from:u('Start'),to:u('Route 9'),departureAccess:true,landings:[{areaId:u('Town'),unlocked:true}]};
 check('actual Route 8 null requirements stay unknown even with arbitrary unlock',()=>{const p=make([route8],{unlocked:['Connection requirements not reviewed']}).plan({from:u('Route 8'),to:u('Tubeline Bridge')});assert(p.options.length===1&&p.options[0].status==='unknown'&&p.options[0].steps.length===0,'route8')});
 check('known two-edge path preferred to unknown shortcut',()=>{const p=make(rows).plan(query);assert(p.options.some(x=>x.method==='walk'&&x.status==='available'&&x.walkingTransitions===2)&&p.options.some(x=>x.method==='walk'&&x.status==='unknown'),'known path')});
 check('confirmed Fly and exact landing works',()=>{const p=make(rows,{status:[fly]}).plan(query);assert(p.options[0].method==='fly'&&p.options[0].status==='available'&&p.options[0].walkingTransitions===1,'fly')});
 check('manual global Fly toggle cannot bypass regional rule',()=>{const p=make(rows,{unlocked:['Fly']}).plan(query);assert(p.options.filter(x=>x.method==='fly').every(x=>x.status!=='available'),'global')});
 check('wrong region same-named town cannot land',()=>{const p=make(rows,{status:[fly]}).plan({...query,landings:[{areaId:key('Kanto','Town'),unlocked:true}]});assert(p.options.every(x=>x.method==='walk'),'region')});
 check('unknown landing ID rejected',()=>{let rejected=false;try{make(rows).plan({...query,landings:[{areaId:u('Missing'),unlocked:true}]})}catch{rejected=true}assert(rejected,'missing ID')});
 const hoenn=[area('Hoenn','Route 116',[e('Rusturf Tunnel')]),tunnel,area('Hoenn','Verdanturf Town',[e('Rusturf Tunnel')])];
 const rock={region:'Hoenn',ability:'Rock Smash',available:true};
 check('actual tunnel entrance is open without crossing assumption',()=>{const p=make(hoenn).plan({from:h('Route 116'),to:h('Rusturf Tunnel')});assert(p.options[0].status==='available','entry')});
 check('actual tunnel crossing locked before recorded Rock Smash',()=>{const p=make(hoenn,{fieldAbilities:['Rock Smash']}).plan({from:h('Route 116'),to:h('Verdanturf Town')});assert(p.options[0].status==='locked'&&p.options[0].reasons.some(x=>x.reason.includes('Rock Smash')),'tunnel lock')});
 check('actual reviewed tunnel crossing accessible after field gate',()=>{const p=make(hoenn,{status:[rock],fieldAbilities:['Rock Smash']}).plan({from:h('Route 116'),to:h('Verdanturf Town')});assert(p.options[0].status==='available'&&p.options[0].steps[1].requires.includes('Rock Smash'),'tunnel open')});
 check('reverse tunnel crossing also requires Rock Smash',()=>{const p=make(hoenn,{fieldAbilities:['Rock Smash']}).plan({from:h('Verdanturf Town'),to:h('Route 116')});assert(p.options[0].status==='locked','reverse')});
 check('starting inside divided tunnel has unknown side',()=>{const p=make(hoenn,{status:[rock]}).plan({from:h('Rusturf Tunnel'),to:h('Verdanturf Town')});assert(p.options[0].status==='unknown','inside')});
 const sinnoh=[area('Sinnoh','Jubilife City',[e('Route 204')]),route204,area('Sinnoh','Floaroma Town',[e('Route 204')])];
 check('actual Route 204 through gate retained',()=>{const p=make(sinnoh,{fieldAbilities:['Rock Smash']}).plan({from:s('Jubilife City'),to:s('Floaroma Town')});assert(p.options[0].status==='locked','204')});
 check('actual Route 204 unlocked after correct regional access only',()=>{const p=make(sinnoh,{fieldAbilities:['Rock Smash'],status:[rock,{...rock,region:'Sinnoh'}]}).plan({from:s('Jubilife City'),to:s('Floaroma Town')});assert(p.options[0].status==='available','204 unlock')});
 check('partially specified edge remains unknown even after its known prerequisite',()=>{const p=make([area('Unova','A',[e('B',['Story:story4'],{requirementsUnknown:true})])],{checks:{'Unova:story4':true}}).plan({from:u('A'),to:u('B')});assert(p.options[0].status==='unknown','partial')});
 check('no inferred return edge',()=>{const p=make([town]).plan({from:u('Route 9'),to:u('Town')});assert(p.options[0].status==='unknown','reverse absent')});
 check('manual Rock Smash toggle cannot bypass missing regional rule even without caller field list',()=>{const p=make(hoenn,{unlocked:['Rock Smash']}).plan({from:h('Route 116'),to:h('Verdanturf Town')});assert(p.options[0].status==='locked','strict default')});
 return count;
}
test('Fly area adapter checks with canonical and synthetic routes',()=>runAdapterChecks({G:require('../v5-path-graph.js'),R:require('../v5-route-alternatives.js'),F:require('../v5-fly-approach.js'),A:require('../v5-fly-area-adapter.js'),route8:require('../routes/unova-route-8.json'),tunnel:require('../routes/hoenn-rusturf-tunnel.json'),route204:require('../routes/sinnoh-route-204.json')}));

test('shared story checkpoints remain directional and do not certify crossing or itinerary',()=>{
 const G=require('../v5-path-graph.js'),R=require('../v5-route-alternatives.js'),F=require('../v5-fly-approach.js'),A=require('../v5-fly-area-adapter.js');
 const from=G.key('Unova','A'),to=G.key('Unova','B'),routes=[{id:'unova:a',region:'Unova',name:'A',source:{url:'https://example.invalid'},connections:[{name:'B',requires:[],direction:'East'}]},{id:'unova:b',region:'Unova',name:'B',source:{url:'https://example.invalid'},connections:[{name:'A',requires:[],direction:'West'}]}];
 const graphApi={...G,graph:()=>({edges:[{from,to,direction:'East',storyGate:{region:'Unova',checkpoints:[{id:'gate',label:'Story review'}]}}]})};
 const assert=require('node:assert/strict');
 for(const evidence of [[],[{character:'Test',run:'Run',region:'Unova',checkpoint:'gate',state:'confirmed'}]]){
 const p=A.buildFlyAreaPlanner({routes,graphApi,alternativesApi:R,flyApi:F,context:{character:'Test',storyReview:{run:'Run',evidence}}});
 const result=p.plan({from,to});assert.notEqual(result.status,'available');assert.equal(result.options[0].steps.length,0);assert.equal(p.plan({from:to,to:from}).status,'available');
 assert.equal(result.options[0].reasons.some(x=>x.reason.includes('Story checkpoint: Story review')),evidence.length===0);
 assert.equal(p.itinerary({from,stops:[{id:to,count:1}]}).legs.length,0);
 }
});

test('alternative search evaluates each directed state edge once per traversal and rechecks changed progress',()=>{
 const G=require('../v5-path-graph.js'),R=require('../v5-route-alternatives.js'),F=require('../v5-fly-approach.js'),A=require('../v5-fly-area-adapter.js'),assert=require('node:assert/strict');
 const routes=[{name:'A',connections:[{name:'B',requires:['Badge:gym0']},{name:'C',requires:[]}]},{name:'B',connections:[{name:'D',requires:[]}]},{name:'C',connections:[{name:'D',requires:[]}]},{name:'D',connections:[]}].map(r=>({...r,region:'Unova',source:{url:'https://example.invalid'}}));
 const seen=new WeakSet();let calls=0,checks={};
 const alternativesApi={...R,edgeRequirements(edge,...rest){assert.equal(seen.has(edge),false,'duplicate evaluation in traversal');seen.add(edge);calls++;return R.edgeRequirements(edge,...rest)}};
 const planner=A.buildFlyAreaPlanner({routes,graphApi:G,alternativesApi,flyApi:F,context:{checks}});
 const from=G.key('Unova','A'),to=G.key('Unova','D');
 let q=planner.plan({from,to});assert.equal(q.options.filter(x=>x.status==='available').length,1);assert.equal(q.options.filter(x=>x.status==='locked').length,1);assert.ok(calls>0);
 const before=calls;checks['Unova:gym0']=true;q=planner.plan({from,to});assert.equal(q.options.filter(x=>x.status==='available').length,2);assert.ok(calls>before);
});

test('walking comparison cache is bounded, directed and does not cache Fly queries',()=>{
 const A=require('../v5-fly-area-adapter.js'),assert=require('node:assert/strict');
 let calls=0;const engine={nodes:[],plan(q){return {calls:++calls,from:q.from,to:q.to}}};
 const memo=A.memoizeWalkingPlanner(engine),walk=(from,to)=>memo.plan({from,to,landings:[]});
 assert.equal(walk('A','B').calls,1);assert.equal(walk('A','B').calls,1);
 assert.equal(walk('B','A').calls,2);
 const fly={from:'A',to:'B',departureAccess:true,landings:[{areaId:'B',unlocked:true}]};
 assert.equal(memo.plan(fly).calls,3);assert.equal(memo.plan(fly).calls,4);
 for(let i=0;i<510;i++)walk('origin',String(i));
 assert.equal(calls,514);
 const first=walk('extra','target').calls;assert.equal(walk('extra','target').calls,first+1);
 assert.equal(walk('A','B').calls,1);
 assert.equal(A.memoizeWalkingPlanner(engine).plan({from:'A',to:'B'}).calls,first+2);
});
