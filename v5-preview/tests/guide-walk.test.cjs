'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../v5-guide-walk.js'),T=require('../v5-tile-path.js'),R=require('../v5-route-tools.js'),C=require('../v5-challenge.js');
const home=require('../routes/unova-nuvema-town.json'),one=require('../routes/unova-route-1.json');
// Synthetic walk surfaces only. No test coordinates may be used as gameplay observations.
const key=(kind,id)=>JSON.stringify([home.id,kind,id]);
const starter=key('guide-action','nuvema-starter');
const point=(m,col,row=1)=>({mapId:m.id,revision:m.tileGrid.revision,col,row});
const evidence={reviewed:true,source:'synthetic review',after:[],requires:[]};
function map(id,floor,title=home.name){
 const g={...T.create(5,3),revision:'test-'+id};
 g.cells.fill('walk');
 return {id,region:home.region,owner:'one',title,floor,markers:[],tileGrid:g};
}
function port(m,col,kind,row=1){
 const p=point(m,col,row);
 m.tileGrid=T.edit(m.tileGrid,p,kind,'test '+m.id+' '+kind);
 return T.portalRef(m,p);
}
function fixture(){
 const up=map('up','2F'),down=map('down','1F'),town=map('town','outside');
 const stair=port(up,4,'Stairs'),landing=port(down,0,'Stairs');
 const stairs=T.reviewedPassage(up,down,stair,landing,{confirmed:true,stateIndependent:true,requires:[],type:'Stairs down',source:'test',first:1,last:3,note:'Synthetic stairs'});
 const door=port(down,4,'Exit'),outside=port(town,0,'Entrance');
 const exit=T.reviewedPassage(down,town,door,outside,{confirmed:true,stateIndependent:true,requires:[],type:'Exit building',source:'test',first:4,last:5,note:'Synthetic doorway'});
 const run=C.newRun({id:'run',name:'test',at:500},1000);
 const stop={...evidence,key:starter,mode:'stand',point:point(up,3)};
 const input={route:home,routes:[home,one],target:starter,ctx:{run,checks:{}},owner:'one',maps:[up,down,town],links:[stairs,exit],
  position:R.manualNavigationPoint(up,point(up,0),T,800),review:{version:1,areaId:home.id,stops:[stop],passages:[]},now:1000};
 return {input,up,down,town,stairs,exit,stop};
}
test('Nuvema opening uses the starter action key and a current recorded start, never a floor hint',()=>{
 const {input,up}=fixture(),before=JSON.stringify(input);
 assert.equal(C.guideActionOptions(home)[0].key,starter);
 assert.equal(W.plan(input).result.steps.length,4);
 assert.equal(JSON.stringify(input),before);
 for(const position of [null,{...input.position,at:100},{...input.position,at:2000},{...input.position,revision:'old'}]){
  const p=W.plan({...input,position});assert.equal(p.reason,'start');assert.equal(p.result,null);
 }
 up.tileGrid.revision='other';assert.equal(W.plan(input).reason,'stale-objective');
});
test('Nuvema synthetic two floors and door produce three separate polylines and stop beside a fixed NPC',()=>{
 const {input,up,down,town,stop}=fixture();
 const id='reviewed-test-npc',k=key('trainers',id);
 input.route={...home,trainers:[...home.trainers,{id,name:'test npc',requires:[]}]};
 input.target=k;input.review.stops=[];
 town.markers.push({kind:'Trainer',routeCheckpoint:k,...T.center(town.tileGrid,point(town,4))});
 up.tileGrid.cells[7]='blocked';
 down.markers.push({kind:'NPC',...T.center(down.tileGrid,point(down,2))});
 const plan=W.plan(input);
 assert.deepEqual(plan.result?.segments.map(s=>s.mapId),['up','down','town'],plan.reason);
 assert.deepEqual(plan.result.crossings.map(c=>c.kind),['Stairs down','Exit building']);
 assert.equal(plan.facing,'east');assert.equal(plan.result.steps.at(-1).col,3);
 assert.ok(!plan.result.steps.some(p=>p.col===2&&p.row===1&&p.mapId!=='town'));
 assert.deepEqual(input.ctx.checks,{});
 input.patrol=[{mapId:'town',revision:town.tileGrid.revision,name:'test npc',session:'test',poses:[point(town,4),point(town,3)]}];
 assert.equal(W.plan(input).reason,'moving');
});
test('Nuvema missing stairs, reverse direction, stale portal, unrelated owners and unknown terrain fail closed',()=>{
 const {input,up,down,town,stairs,exit,stop}=fixture();
 stop.point=point(town,4);
 assert.ok(W.plan(input).result);
 for(const links of [[exit],[stairs],[{...stairs,passage:undefined},exit],[{...stairs,from:{...stairs.from,revision:'old'}},exit],[stairs,exit,exit]]){
  assert.equal(W.plan({...input,links}).result,null);
 }
 const reverse={...input,position:R.manualNavigationPoint(town,point(town,3),T,800)};
 stop.point=point(up,1);assert.equal(W.plan(reverse).result,null);
 stop.point=point(town,4);
 down.owner='two';assert.equal(W.plan(input).result,null);down.owner='one';
 for(const i of [2,7,12])down.tileGrid.cells[i]='unknown';
 assert.equal(W.plan(input).result,null);
});
function starterMark(input){
 const s=C.guideActionOptions(home)[0];
 return {areaId:home.id,runId:input.ctx.run.id,objective:s.key,kind:'story-action',source:'manual-reviewed-observation',scope:s.scope,evidence:'synthetic',at:700};
}
test('Nuvema story gate shadows the same unconditional link and rechecks evidence on undo, visit, run and HM change',()=>{
 const {input,stairs,stop,town}=fixture();
 stop.point=point(town,2);stop.key=key('items','test');input.target=stop.key;
 input.route={...home,items:[...home.items,{id:'test',name:'test',requires:[]}]};
 input.review.passages=[{...evidence,from:stairs.from,to:stairs.to,type:'Stairs down',after:['nuvema-starter'],requires:['Cut']}];
 input.access={byRegion:{Unova:['Cut']}};
 const mark=starterMark(input);
 for(const history of [[],[{...mark,runId:'other'}],[{...mark,scope:'unknown'}],[{...mark,at:2000}],[mark,mark]])assert.equal(W.plan({...input,history}).result,null);
 input.history=[mark];
 assert.ok(W.plan(input).result);
 assert.equal(W.plan({...input,access:{byRegion:{Kanto:['Cut']}}}).result,null);
 input.review.passages[0].visit='return';assert.equal(W.plan(input).result,null);
 delete input.review.passages[0].visit;
 input.history=[];assert.equal(W.plan(input).result,null);
});
test('Nuvema closed doors cannot be walked through, obstacles expire, NPC occupancy wins over timed clearances',()=>{
 const {input,up,stop}=fixture();stop.point=point(up,3);
 for(const i of [2,12])up.tileGrid.cells[i]='blocked';
 up.tileGrid.cells[7]='blocked';
 up.tileGrid=T.obstacleEdit(up.tileGrid,point(up,2),{mode:'timed',minutes:1,note:'test'},900);
 assert.equal(W.plan(input).result?.validUntil,60900);
 assert.equal(W.plan({...input,now:60900}).result,null);
 up.markers.push({kind:'NPC',...T.center(up.tileGrid,point(up,2))});
 assert.equal(W.plan(input).result,null);
 up.markers=[];port(up,2,'Exit');assert.equal(W.plan(input).result,null);
});
test('Nuvema north uses a separately reviewed exit and landing, all four marks and the Guide handoff',()=>{
 const {input,town}=fixture(),road=map('road','outside','Route 1');
 input.maps.push(road);
 input.target={exit:one.id};
 const after=['nuvema-starter','nuvema-bianca','nuvema-cheren','nuvema-dex'];
 const cross={...evidence,after,type:'Exit',from:port(town,4,'Exit'),to:port(road,0,'Entrance'),destination:one.id,nativeExit:'verified:nuvema-north'};
 input.review.passages=[cross];
 const record=(id,kind,at)=>({runId:'run',areaId:home.id,objective:key(kind,id),kind:kind==='items'?'item-collected':'trainer-victory',at,evidence:'test',source:'manual-reviewed-observation'});
 const h=[starterMark(input),record('npc:unova:nuvema-town:bianca-first','trainers',710),record('npc:unova:nuvema-town:cheren-first','trainers',720),record('dex','items',730)];
 const ok=W.plan({...input,history:h});
 assert.deepEqual(ok.result?.segments.map(s=>s.mapId),['up','down','town','road'],ok.reason);
 assert.equal(ok.result.crossings.at(-1).kind,'Exit');
 for(const history of [[],[h[3]],h.slice(0,3),[...h.slice(0,2),{...h[2],at:705},h[3]]])assert.equal(W.plan({...input,history}).result,null);
 assert.equal(W.plan({...input,history:h,ctx:{...input.ctx,exitBlock:'locked'}}).result,null);
 for(const change of [{nativeExit:'west'},{to:{...cross.to,revision:'old'}},{after:['nuvema-dex']},{until:'nuvema-dex'}]){
  input.review.passages=[{...cross,...change}];assert.equal(W.plan({...input,history:h}).result,null);
 }
});
test('unreviewed, incomplete, duplicated and off-grid bindings do not produce a walk',()=>{
 const {input,stop}=fixture();
 for(const change of [{source:''},{reviewed:false},{requires:null},{after:['unknown']},{mode:'guessed'},{point:{...stop.point,col:-1}},{point:{...stop.point,row:50}}]){
  const review={...input.review,stops:[{...stop,...change}]};
  assert.equal(W.plan({...input,review}).result,null);
 }
 input.review.stops.push(stop);assert.equal(W.plan(input).reason,'ambiguous-objective');
});
for(const name of ['kanto-pallet-town','johto-new-bark-town','hoenn-route-101','sinnoh-route-201','unova-nuvema-town']){
 test(name+' starter action uses the shared planner and requires matching region and current owner',()=>{
  const r=require('../routes/'+name+'.json'),{input,stop,up}=fixture();
  input.route=r;input.routes=[r];input.maps=[up];input.links=[];up.region=r.region;up.title=r.name;
  input.review.areaId=r.id;
  stop.key=input.target=C.guideActionOptions(r).find(x=>x.result==='starter-selected').key;
  assert.ok(W.plan(input).result);
  up.owner='other';assert.equal(W.plan(input).result,null);
  up.owner='one';up.region='another';assert.equal(W.plan(input).result,null);
 });
}
test('known Guide handoff still needs its current player-confirmed directed area reference',()=>{
 const {input}=fixture(),dest=require('../routes/unova-accumula-town.json'),road=map('road','outside',one.name),city=map('city','outside',dest.name);
 const from=port(road,4,'Exit'),to=port(city,0,'Entrance'),routes=[home,one,dest],edge=R.connections(routes).edges.find(x=>x.from===one.id&&x.to===dest.id);
 const link={from,to,requires:[],routeReference:{key:R.connectionKey(edge),note:'Synthetic verified crossing'}};
 const mark={runId:'run',areaId:home.id,objective:key('items','dex'),kind:'item-collected',at:720,source:'manual-reviewed-observation',evidence:'test'};
 Object.assign(input,{routes,route:one,maps:[road,city],review:null,target:{exit:dest.id},links:[link],history:[mark],position:R.manualNavigationPoint(road,point(road,1),T,800)});
 assert.equal(W.plan(input).result?.crossings.length,1);
 assert.equal(W.plan({...input,history:[]}).result,null);
 link.routeReference.key='old';assert.equal(W.plan(input).result,null);
});


test('hosted Nuvema corridor is explicitly reference only and revision/exit scoped',()=>{
 const fs=require('node:fs'),html=fs.readFileSync(require('node:path').join(__dirname,'../unova-local-review.html'),'utf8');
 const code=html.slice(html.indexOf(' function referenceCorridor('),html.indexOf(' function drawReferenceCorridor('));
 const get=new Function(code+';return referenceCorridor')();
 const view={kind:'native',label:'Outdoor map',w:1,h:1};
 const marker={key:'verified:nuvema-north',walkable:true,x:20.5/32,y:.5/32};
 const getRoute=(version='v122',from='Nuvema Town',to='Route 1',v=view,m=marker)=>get(version,from,to,v,m);
 assert.deepEqual(getRoute().points,'9.5,6.5 20.5,6.5 20.5,0.5');
 assert.match(getRoute().label,/exact walking tiles not verified/);
 for(const args of [['v123'],['v122','Accumula Town'],['v122','Nuvema Town','Route 2'],['v122','Nuvema Town','Route 1',{...view,label:'Home'}],['v122','Nuvema Town','Route 1',view,{...marker,x:.65}],['v122','Nuvema Town','Route 1',view,{...marker,walkable:false}]])assert.equal(getRoute(...args),null);
});

test('Nuvema street approaches use exact native doors, actual mesh path, and both reviewed facade variants',()=>{
 const fs=require('node:fs'),html=fs.readFileSync(require('node:path').join(__dirname,'../unova-local-review.html'),'utf8');
 const code=html.slice(html.indexOf(' function approachReference('),html.indexOf(' function approachMarks('));
 const get=new Function(code+';return approachReference')();
 const make=(hd=false)=>{
  const door=(key,zone,x,y,box)=>({key,type:'warp',x:x/32,y:y/32,hitbox:box.map(n=>n/32),destination:{name:'Nuvema Town',zone}});
  const home=door('389:0',390,14.5,12.5,hd?[12.75,6.75,17.25,13]:[11,9,18,14]);
  const bianca=door('389:1',392,8.5,21.5,hd?[6.75,15.75,11.25,22]:[6,18,13,23]);
  const lab=door('389:3',396,9.5,4.5,[5,0,14,5]);
  return {home,bianca,lab,v:{kind:'native',label:'Outdoor map',zone:389,matrix:'0',w:1,h:1,cells:[{x:0,y:0,size:1,hd}],markers:[home,bianca,lab]}};
 };
 for(const hd of [false,true]){
  const {home,bianca,lab,v}=make(hd),ref=(approach,m,version='v122',area='Nuvema Town',view=v)=>get(version,area,approach,view,m);
  const path=ref('bianca-house',bianca).points.split(' ').map(p=>p.split(',').map(Number));
  assert.equal(path.length,18);assert.deepEqual(path[0],[14.5,13.5]);assert.deepEqual(path.at(-1),[8.5,22.5]);
  assert.ok(path.slice(1).every((p,i)=>Math.abs(p[0]-path[i][0])+Math.abs(p[1]-path[i][1])===1));
  assert.match(ref('lab',lab).label,/exact walking tiles not verified/);
  for(const replacement of [{...bianca,conditional:true},{...bianca,oneWay:true},{...bianca,key:'wrong'},{...bianca,footprint:[3,1]},{...bianca,hitbox:make(!hd).bianca.hitbox},{...bianca,destination:{name:'Nuvema Town',zone:396}},{...bianca,x:.9},{...bianca,type:'adjacent'}]){
   const altered={...v,markers:[home,replacement,lab]};
   assert.equal(ref('bianca-house',replacement,'v122','Nuvema Town',altered),null);
  }
  for(const altered of [{...v,markers:[bianca,lab]},{...v,markers:[home,bianca,bianca,lab]},{...v,zone:392},{...v,matrix:'175'},{...v,label:'Section 396'}])assert.equal(ref('bianca-house',bianca,'v122','Nuvema Town',altered),null);
  assert.equal(ref('bianca-house',lab),null);assert.equal(ref('lab',lab,'v123'),null);
  assert.equal(ref('lab',lab,'v122','Accumula Town'),null);
 }
});

test('Nuvema home reference uses reciprocal single-tile stairs and fixed downstairs actor only',()=>{
 const fs=require('node:fs'),html=fs.readFileSync(require('node:path').join(__dirname,'../unova-local-review.html'),'utf8');
 const code=html.slice(html.indexOf(' function homeReference('),html.indexOf(' function guideEntryIndex('));
 const get=new Function(code+';return homeReference')();
 const view=(zone,markers)=>({kind:'native',matrix:null,w:1,h:1,zone,markers});
 const stair=(key,x,other,key2,arrival)=>({key,type:'warp',x:x/32,y:2.5/32,arrivalKey:key2,destination:{name:'Nuvema Town',zone:other,arrival:[arrival/32,2.5/32]}});
 const up=stair('390:1',2.5,391,'391:0',9.5),down=stair('391:0',9.5,390,'390:1',2.5);
 const mom={key:'390:actor:0',type:'actor',script:2,x:6.5/32,y:5.5/32};
 const ground=view(390,[up,mom]),bedroom=view(391,[down]);
 const ref=(v,views=[ground,bedroom])=>get('v122','Nuvema Town','mom',v,views);
 assert.equal(ref(bedroom).points,'6.5,5.5 8.5,5.5 8.5,3.5 9.5,3.5 9.5,2.5');
 assert.equal(ref(ground).points,'2.5,2.5 2.5,4.5 5.5,4.5 5.5,5.5');
 assert.equal(ref(ground,[view(390,[up]),bedroom]),null);
 assert.equal(ref(ground,[view(390,[up,{...mom,conditional:true}]),bedroom]),null);
 assert.equal(ref(bedroom,[ground,view(391,[{...down,footprint:[2,1]}])]),null);
 assert.equal(ref(bedroom,[ground,view(391,[{...down,destination:{...down.destination,arrival:[0,0]}}])]),null);
 assert.equal(ref(bedroom,[ground,bedroom,bedroom]),null);
 assert.equal(ref(view(392,[])),null);
});

test('call-local story evidence index preserves region, run, visit context and ambiguous timestamps',()=>{
 const areas=['kanto:pallet-town','johto:new-bark-town','hoenn:route-101','sinnoh:route-201','unova:nuvema-town'].map(id=>require('../routes/'+id.replace(':','-')+'.json'));
 const run=C.newRun({id:'index-test',name:'Synthetic evidence',at:500},1000),now=1000;
 for(const route of areas){
  const q=C.guideActionOptions(route).find(x=>x.result==='starter-selected');assert.ok(q);
  const valid={areaId:route.id,runId:run.id,objective:q.key,kind:'story-action',source:'manual-reviewed-observation',scope:q.scope,evidence:'synthetic',at:700};
  const get=h=>W.storyEvents(route,run,areas,h,now).get(q.id);
  const status=h=>C.storySequenceEvidence(run,route.region,areas,h,null,null,now).find(x=>x.id===q.id).evidenceState;
  const h=[valid,{...valid,runId:'other'},{...valid,areaId:'wrong-area'},{...valid,at:now+1},{...valid,at:run.startedAt-1}];
  assert.equal(status(h),'observed');assert.deepEqual(get(h),{state:'observed',seen:true,at:700,keys:[q.key]});
  h.push({...valid,at:'701'});assert.equal(status(h),'observed');assert.equal(get(h).at,null);
  h.pop();h.push({...valid,source:'unrecognized'});assert.equal(status(h),'observed');assert.equal(get(h).at,null);
  h.pop();h.push({...valid,scope:'wrong-scope'});assert.equal(status(h),'observed');assert.equal(get(h).at,null);
  h.pop();h.push({...valid});assert.equal(status(h),'reference-review');assert.equal(get(h).at,null);
  h.pop();delete h[0];assert.equal(status(h),'awaiting-observation');assert.deepEqual(get(h),{state:'awaiting-observation',seen:false,at:null,keys:[q.key]});
  h[0]=valid;assert.equal(get(h).at,700); // No stale cache across edits or undo.
 }
});
