'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{ordinaryPortalReferences,referenceWalks,appendBoundedPortalWalks}=require('../beta-map-catalog.cjs');
function fixture(){
 const door=(key,x,y,name,zone,back,bx,by)=>({key,type:'warp',x:x/32,y:y/32,arrivalKey:back,destination:{name,zone,matrix:null,arrival:[bx/32,by/32]}});
 const view=(zone,markers)=>({zone,kind:'native',w:1,h:1,origin:[0,0],cells:[{x:0,y:0,size:1}],markers});
 const left=door('1:0',.5,1.5,'A',2,'2:0',4.5,2.5),right=door('1:1',4.5,2.5,'B',3,'3:0',.5,1.5);
 const a=view(1,[left,right]),b=view(2,[door('2:0',4.5,2.5,'A',1,'1:0',.5,1.5)]),c=view(3,[door('3:0',.5,1.5,'A',1,'1:1',4.5,2.5)]),areas=[{name:'A',views:[a,b]},{name:'B',views:[c]}];
 const d={interiorNavigation:{zones:{1:{cells:{'0_0':5}}},models:{5:{points:{33:0,34:0,66:0,67:0},edges:[[33,34],[34,66],[66,67]]}}}};
 const raw={'1:1':{zone:1,target_zone:3,target_warp:0,reciprocal:true,width:1,height:1},'3:0':{zone:3,target_zone:1,target_warp:1,reciprocal:true,width:1,height:1}};return {areas,a,b,c,d,raw};
}
test('ordinary portal walks require exact unique reciprocal source records before using existing mesh',()=>{
 const {areas,a,b,c,d,raw}=fixture(),refs=ordinaryPortalReferences(areas,raw),r=refs.get(a);
 assert.deepEqual([...r.keys],['1:0','1:1']);assert.deepEqual([...ordinaryPortalReferences(areas).get(a).keys],['1:0']);assert.deepEqual(r.pairs,[['1:0','1:1']]);
 assert.deepEqual(referenceWalks(d,a,r.keys),[],'legacy default does not infer portal walks');
 const walk={from:'1:0',to:'1:1',points:[[1.5,1.5],[2.5,1.5],[2.5,2.5],[3.5,2.5]]};
 assert.deepEqual(referenceWalks(d,a,r.keys,r.pairs),[walk]);
 // A missing elevation-compatible edge or occupied tile cannot be bypassed.
 d.interiorNavigation.models[5].points[66]=1;assert.deepEqual(referenceWalks(d,a,r.keys,r.pairs),[]);d.interiorNavigation.models[5].points[66]=0;
 a.markers.push({type:'actor',key:'block',x:2.5/32,y:1.5/32});assert.deepEqual(referenceWalks(d,a,r.keys,r.pairs),[]);a.markers.pop();
 for(const change of [{conditional:true},{oneWay:true},{requires:['Cut']},{referenceMapOnly:true},{reciprocal:false},{footprint:[2,1]}]){
  const prior=c.markers[0];c.markers[0]={...prior,...change};assert.equal(ordinaryPortalReferences(areas,raw).get(a).pairs.length,0);c.markers[0]=prior;
 }
 c.markers.push({...c.markers[0],key:'conflict'});assert.equal(ordinaryPortalReferences(areas,raw).get(a).pairs.length,0);c.markers.pop();
 areas[1].views.push({...c});assert.equal(ordinaryPortalReferences(areas,raw).get(a).pairs.length,0);
});
test('compact supplemental paths preserve all original references and stay within the exact JSON budget',()=>{
 const {areas,a,b}=fixture(),catalog={version:'v122',areas},w={from:'old',to:'reference',points:[[1.5,1.5],[2.5,1.5]]};a.referenceWalks=[w];
 const base=Buffer.byteLength(JSON.stringify(catalog)),more=(id,n)=>({from:id,to:'next',points:Array.from({length:n},(_,i)=>[i+.5,1.5])}),small=more('small',2),large=more('large',512);
 const out=appendBoundedPortalWalks(catalog,[{v:a,walks:[large,small]},{v:b,walks:[small]}],base+1024+250,250);
 assert(out===catalog);assert.deepEqual(a.referenceWalks,[w,small]);assert.deepEqual(b.referenceWalks,[small]);assert.ok(Buffer.byteLength(JSON.stringify(out))<=base+250);
 const old=JSON.stringify(out);appendBoundedPortalWalks(out,[{v:a,walks:[small]}],Buffer.byteLength(old),999999);assert.equal(JSON.stringify(out),old);
});
test('Nuvema north arrival is added only for the exact proven reciprocal same-level mesh seam',()=>{
 const {nuvemaNorthArrival}=require('../beta-map-catalog.cjs');
 function make(){
  const m={key:'verified:nuvema-north',type:'adjacent',walkable:true,x:20.5/32,y:.5/32,destination:{name:'Route 1',zone:317,matrix:'0'}};
  const item={key:'pickup',type:'actor',referenceCandidate:true,referenceKind:'item',itemRefId:'item',nativeItemName:'Potion',x:20.5/32,y:28.5/32};
  const v={kind:'native',label:'Outdoor map',zone:389,matrix:'0',w:1,h:1,origin:[24,22],cells:[{x:0,y:0,size:1}],markers:[m]},q={kind:'native',label:'Outdoor map',zone:317,matrix:'0',w:1,h:1,origin:[24,21],cells:[{x:0,y:0,size:1}],markers:[item]};
  const left='0_24_22',right='0_24_21',d={candidateNavigation:{cells:{[left]:{zone:389,model:1,status:'mesh-supported candidate'},[right]:{zone:317,model:2,status:'mesh-supported candidate'}},models:{1:{points:{20:0},edges:[]},2:{points:{1012:0,980:0,948:0},edges:[[1012,980],[980,948]]}},seams:[[left,20,right,1012]]}};
  return {d,m,v,q,areas:new Map([['Nuvema Town',{name:'Nuvema Town',views:[v]}],['Route 1',{name:'Route 1',views:[q]}]])};
 }
 const f=make(),pair=nuvemaNorthArrival(f.d,f.areas);assert(pair);assert.equal(pair[0].m,f.m);assert.deepEqual(pair[0].m.destination.arrival,[20.5/32,31.5/32]);assert.equal(pair[1].m.key,'verified:route1-south');assert.equal(pair[1].m.arrivalKey,f.m.key);
 const walk=referenceWalks(f.d,f.q,new Set([pair[1].m.key]));assert.equal(walk.length,1);assert.deepEqual(walk[0].points.at(-1),[20.5,31.5]);
 for(const mutate of [f=>f.d.candidateNavigation.seams=[],f=>f.d.candidateNavigation.seams.push(f.d.candidateNavigation.seams[0]),f=>f.d.candidateNavigation.models[2].points[1012]=1,f=>f.d.candidateNavigation.cells['0_24_21'].zone=318,f=>f.q.markers.push({type:'actor',key:'block',x:20.5/32,y:31.5/32})]){
  const bad=make();mutate(bad);assert.equal(nuvemaNorthArrival(bad.d,bad.areas),null);assert.equal(bad.m.arrivalKey,undefined);assert.equal(bad.q.markers.some(m=>m.key==='verified:route1-south'),false);
 }
});
test('hosted catalog builder actually publishes a bounded ordinary reciprocal doorway walk',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs'),{deflateRawSync}=require('node:zlib');
 const warp=(zone,id,target_zone,target_warp,x,y)=>({zone,id,target_zone,target_warp,anchor:[0,0,x,y],width:1,height:1,reciprocal:true});
 const zones=[800,801,802],data={zoneDirectory:zones.map(zone=>({zone,name:zone===802?'Synthetic B':'Synthetic A',regional:[]})),matrices:{},interiorArtwork:{zones:Object.fromEntries(zones.map(z=>[z,{'0_0':{path:'floor.png'}}]))},
  nativeWarps:{records:{'800:0':warp(800,0,801,0,0,1),'801:0':warp(801,0,800,0,4,2),'800:1':warp(800,1,802,0,4,2),'802:0':warp(802,0,800,1,0,1)}},
  interiorNavigation:{zones:{800:{cells:{'0_0':5}}},models:{5:{points:{33:0,34:0,66:0,67:0},edges:[[33,34],[34,66],[66,67]]}}}};
 async function build(){const raw=Buffer.from('const D='+JSON.stringify(data)+';const $=id=>document.getElementById(id);');return buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest:{'floor.png':0}})}
 let c=await build(),view=c.areas.find(a=>a.name==='Synthetic A').views.find(v=>v.zone===800);
 assert.deepEqual(view.referenceWalks,[{from:'800:0',to:'800:1',points:[[1.5,1.5],[2.5,1.5],[2.5,2.5],[3.5,2.5]]}]);
 delete data.nativeWarps.records['800:1'].reciprocal;c=await build();view=c.areas.find(a=>a.name==='Synthetic A').views.find(v=>v.zone===800);assert.equal(view.referenceWalks,undefined);
});

// Exact source scope sampled from the approved v122 nativeZoneNavigation.
// Synthetic mesh for regression: never player position or measured access.
function route1AccumulaFixture(){
 const mk=(key,type,x,y,extra={})=>({key,type,x:x/32,y:y/32,conditional:false,...extra});
 const native=(zone,name,matrix,w,h,origin,cells,markers)=>({zone,label:matrix==='0'?'Outdoor map':'Section '+zone,kind:'native',matrix,w,h,origin,cells,markers});
 const boundaryNorth=mk('spatial-north','adjacent',48.5,0.96,{walkable:false,destination:{name:'Accumula Town',zone:397,matrix:'0'}});
 const boundarySouth=mk('spatial-south','adjacent',16.5,31.04,{walkable:false,destination:{name:'Route 1',zone:317,matrix:'0'}});
 const bianca=mk('317:actor:4','actor',54.5,4.5,{script:6,conditional:true,referenceCandidate:true,referenceKind:'interaction'});
 const outside=mk('397:actor:6','actor',28.5,18.5,{script:8,conditional:true});
 const n=mk('397:actor:11','actor',17.5,14.5,{script:2000,conditional:true,referenceCandidate:true,referenceKind:'interaction'});
 const juniper=mk('398:actor:2','actor',7.5,18.5,{script:9,conditional:true,referenceCandidate:true,referenceKind:'interaction'});
 const door=mk('397:0','warp',28.5,17.5,{arrivalKey:'398:0',destination:{name:'Accumula Town',zone:398,arrival:[6.5/32,19.5/32]}}),back=mk('398:0','warp',6.5,19.5,{arrivalKey:'397:0',footprint:[3,1],destination:{name:'Accumula Town',zone:397,matrix:'0',arrival:[28.5/32,17.5/32]}});
 const r=native(317,'Route 1','0',2,3,[23,21],[{x:1,y:0,size:1},{x:0,y:1,size:1},{x:1,y:1,size:1},{x:0,y:2,size:1}],[bianca,boundaryNorth]),t=native(397,'Accumula Town','0',1,1,[24,20],[{x:0,y:0,size:1}],[outside,n,door,boundarySouth]),c=native(398,'Accumula Town',null,1,1,[0,0],[{x:0,y:0,size:1}],[juniper,back]);
 const areas=new Map([['Route 1',{name:'Route 1',views:[r]}],['Accumula Town',{name:'Accumula Town',views:[t,c]}]]),regionalViews=new Map([['0,24,21',[{v:r}]],['0,24,20',[{v:t}]]]);
 const seams=[21,22,23,24,25].map(x=>['0_24_20',992+x,'0_24_21',x]),edges=seams.flatMap(([a,i,b,j])=>[{kind:'boundary',source:397,target:317,cell:a,tile:i,dest_cell:b,dest_tile:j,reciprocal:true},{kind:'boundary',source:317,target:397,cell:b,tile:j,dest_cell:a,dest_tile:i,reciprocal:true}]);
 const grid=()=>{const points={},edges=[];for(let i=0;i<1024;i++){points[i]=0;if(i%32<31)edges.push([i,i+1]);if(i<992)edges.push([i,i+32]);}return{points,edges};};
 const actor=(script,anchor,extra={})=>({kind:'actor',script,anchor,...extra});
 const d={zoneDirectory:[{zone:317,name:'Route 1'},{zone:397,name:'Accumula Town'},{zone:398,name:'Accumula Town'}],candidateNavigation:{cells:{'0_24_21':{zone:317,model:4,status:'mesh-supported candidate'},'0_24_20':{zone:397,model:5,status:'mesh-supported candidate'}},models:{4:grid(),5:grid()},seams:[]},nativeZoneNavigation:{seams,edges},nativeWarps:{records:{'397:0':{zone:397,id:0,target_zone:398,target_warp:0,anchor:[24,20,28,17],width:1,height:1,reciprocal:true},'398:0':{zone:398,id:0,target_zone:397,target_warp:0,anchor:[0,0,6,19],width:3,height:1,reciprocal:true}}},nativeEntities:{records:{'317:actor:4':actor(6,[24,21,22,4]),'397:actor:6':actor(8,[24,20,28,18],{spawn_flag:520,conditional:true,frame:'105:1'}),'397:actor:11':actor(2000,[24,20,17,14]),'398:actor:2':actor(9,[0,0,7,18],{frame:'105:1'})}},interiorNavigation:{zones:{398:{cells:{'0_0':489}}},models:{489:{points:{523:0},edges:[]}}}};
 return {d,areas,regionalViews,r,t,c,door,back,outside,bianca};
}
test('Route 1 north aperture requires all five approved native-zone seam pairs and every reciprocal record; selects the central original candidate',()=>{
 const {route1AccumulaBoundary}=require('../beta-map-catalog.cjs'),f=route1AccumulaFixture(),pair=route1AccumulaBoundary(f.d,f.areas,f.regionalViews);assert(pair);
 assert.deepEqual(pair.map(x=>[x.m.key,x.m.x,x.m.y]),[['verified:route1-north',55.5/32,.5/32],['verified:accumula-south',23.5/32,31.5/32]]);
 assert.equal(pair[0].m.sourceReference,true);assert.equal(pair[0].m.arrivalKey,pair[1].m.key);assert.equal(f.r.markers.some(m=>m.key==='spatial-north'),false);assert.equal(f.t.markers.some(m=>m.key==='spatial-south'),false);
 for(const mutate of [
  f=>f.d.nativeZoneNavigation.seams.pop(),f=>f.d.nativeZoneNavigation.edges.pop(),f=>f.d.nativeZoneNavigation.seams.push(f.d.nativeZoneNavigation.seams[0]),
  f=>f.d.nativeZoneNavigation.edges[1].reciprocal=false,f=>f.d.candidateNavigation.models[5].points[1015]=1,
  f=>f.regionalViews.get('0,24,21').push({v:{}}),f=>f.t.markers.push({type:'actor',key:'occupied',x:23.5/32,y:31.5/32}),
  f=>f.d.nativeWarps.records.ambiguous={zone:317,target_zone:397}
 ]){const b=route1AccumulaFixture();mutate(b);assert.equal(route1AccumulaBoundary(b.d,b.areas,b.regionalViews),null);assert.equal(b.r.markers.some(m=>m.key==='spatial-north'),true);}
});
test('Exact Accumula story source permits adjacent candidate routes only for selected original markers; interior missing mesh stays unpainted',()=>{
 const {route1AccumulaBoundary,accumulaStoryReferences}=require('../beta-map-catalog.cjs'),f=route1AccumulaFixture(),pair=route1AccumulaBoundary(f.d,f.areas,f.regionalViews),paths=accumulaStoryReferences(f.d,f.areas,pair);
 assert.equal(f.door.accumulaStoryDoor,true);assert.equal(f.back.accumulaStoryDoor,true);assert.equal(f.outside.accumulaDoorLandmark,true);
 const get=(zone,k1,k2)=>paths.find(x=>x.v.zone===zone).walks.find(w=>w.from===k1&&w.to===k2||w.from===k2&&w.to===k1);
 for(const [zone,k1,k2] of [[317,'317:actor:4','verified:route1-north'],[397,'397:actor:6','verified:accumula-south'],[397,'397:actor:6','397:actor:11']]){const w=get(zone,k1,k2);assert(w?.candidateApproach);assert(w.points.length>1);}
 assert.deepEqual(paths.find(x=>x.v.zone===398).walks,[]);
 const bad=route1AccumulaFixture(),p=route1AccumulaBoundary(bad.d,bad.areas,bad.regionalViews);bad.d.nativeWarps.records['398:0'].width=2;assert.deepEqual(accumulaStoryReferences(bad.d,bad.areas,p),[]);assert.equal(bad.door.accumulaStoryDoor,undefined);
});

test('Route 2 and Striaton keep both independently proven lane hitboxes and exact school pair',()=>{
 const {route2StriatonBoundary}=require('../beta-map-catalog.cjs');
 function make(){
  const m=(key,type,x,y,extra={})=>({key,type,x:x/32,y:y/32,conditional:false,...extra}),cell=(x,y)=>({x,y,size:1}),view=(zone,matrix,origin,w,h,cells,markers)=>({zone,matrix,origin,w,h,kind:'native',label:matrix==='0'?'Outdoor map':'Section '+zone,cells,markers});
  const door=m('6:4','warp',38.5,10.5,{arrivalKey:'15:0',destination:{name:'Striaton City',zone:15,arrival:[7.5/32,15.5/32]}}),exit=m('15:0','warp',7.5,15.5,{footprint:[3,1],arrivalKey:'6:4',destination:{name:'Striaton City',zone:6,matrix:'0',arrival:[38.5/32,10.5/32]}}),cheren=m('15:actor:5','actor',9.5,2.5,{script:7,referenceCandidate:true,conditional:true});
  const route=view(319,'0',[23,19],2,2,[cell(0,0),cell(1,0),cell(0,1)],[m('wrong-adjacency','adjacent',16.5,.5,{walkable:false,destination:{name:'Striaton City',zone:6,matrix:'0'}})]),town=view(6,'0',[23,18],3,1,[cell(0,0),cell(1,0),cell(2,0)],[door]),school=view(15,null,[0,0],1,1,[cell(0,0)],[exit,cheren]);
  const a='0_24_19',b='0_24_18',columns=[16,20],seams=columns.map(x=>[b,992+x,a,x]),edges=seams.flatMap(([c,i,d,j])=>[{kind:'boundary',source:6,target:319,cell:c,tile:i,dest_cell:d,dest_tile:j,reciprocal:true},{kind:'boundary',source:319,target:6,cell:d,tile:j,dest_cell:c,dest_tile:i,reciprocal:true}]);
  const warp=(zone,id,target_zone,target_warp,anchor,width)=>({zone,id,target_zone,target_warp,anchor,width,height:1,reciprocal:true});
  const d={zoneDirectory:[{zone:319,name:'Route 2'},{zone:6,name:'Striaton City'},{zone:15,name:'Striaton City'}],candidateNavigation:{cells:{[a]:{zone:319,model:8,status:'mesh-supported candidate'},[b]:{zone:6,model:10,status:'mesh-supported candidate'}},models:{8:{points:{16:0,20:0},edges:[]},10:{points:{1008:0,1012:0},edges:[]}}},nativeZoneNavigation:{seams,edges},nativeWarps:{records:{'6:4':warp(6,4,15,0,[24,18,6,10],1),'15:0':warp(15,0,6,4,[0,0,7,15],3)}},nativeEntities:{records:{'15:actor:5':{kind:'actor',script:7,conditional:true,spawn_flag:542,anchor:[0,0,9,2]}}}};
  return {d,route,town,school,door,exit,areas:new Map([['Route 2',{name:'Route 2',views:[route]}],['Striaton City',{name:'Striaton City',views:[town,school]}]]),regionalViews:new Map([['0,24,19',[{v:route}]],['0,24,18',[{v:town}]]])};
 }
 const ok=make(),rows=route2StriatonBoundary(ok.d,ok.areas,ok.regionalViews);assert.equal(rows.length,4);assert.equal(ok.route.markers.length,2);assert.equal(ok.door.striatonSchoolDoor,true);assert.equal(ok.exit.striatonSchoolDoor,true);
 const hitboxes=ok.route.markers.map(m=>m.hitbox);assert.deepEqual(hitboxes,[[1.5,0,1.53125,1/32],[1.625,0,1.65625,1/32]]);assert(hitboxes[0][2]<hitboxes[1][0]);assert.equal(ok.route.markers[0].arrivalKey,'verified:striaton-south:16');
 for(const mutate of [f=>f.d.nativeZoneNavigation.seams.pop(),f=>f.d.nativeZoneNavigation.edges[0].reciprocal=false,f=>f.d.candidateNavigation.models[10].points[1012]=1,f=>f.route.markers.push({type:'actor',key:'blocked',x:52.5/32,y:.5/32}),f=>f.regionalViews.get('0,24,18').push({v:f.town}),f=>f.d.nativeWarps.records.fake={zone:319,target_zone:6}]){const f=make();mutate(f);assert.equal(route2StriatonBoundary(f.d,f.areas,f.regionalViews),null);assert(!f.route.markers.some(m=>m.route2StriatonLane));assert.equal(f.exit.striatonSchoolDoor,undefined);}
 for(const mutate of [f=>f.d.nativeWarps.records['15:0'].width=2,f=>f.d.nativeEntities.records['15:actor:5'].script=8,f=>f.school.markers.push({...f.exit,key:'conflict'})]){const f=make();mutate(f);assert.equal(route2StriatonBoundary(f.d,f.areas,f.regionalViews).length,4);assert.equal(f.exit.striatonSchoolDoor,undefined);}
});

test('Striaton Gym and Fennel only expose exact reciprocal three-tile story entrances and the partial Gym guide path',()=>{
 const {striatonStoryReferences}=require('../beta-map-catalog.cjs'),{fixture}=require('./unova-route1-accumula-fixtures.cjs');
 function make(){const a=fixture().areas.find(x=>x.name==='Striaton City'),views=new Map(a.views.map(v=>[v.zone,v])),marker=(zone,key)=>views.get(zone).markers.find(x=>x.key===key);for(const v of a.views){v.origin=v.zone===6?[23,18]:[0,0];for(const m of v.markers){delete m.striatonGymDoor;delete m.striatonFennelDoor;}}
  const warp=(zone,id,target_zone,target_warp,anchor,width)=>({zone,id,target_zone,target_warp,anchor,width,height:1,reciprocal:true}),actor=(script,anchor,conditional,spawn_flag)=>({kind:'actor',script,anchor,conditional,spawn_flag});
  const d={nativeWarps:{records:{'6:5':warp(6,5,7,0,[24,18,20,10],1),'7:0':warp(7,0,6,5,[0,1,11,11],3),'6:1':warp(6,1,9,0,[24,18,21,18],1),'9:0':warp(9,0,6,1,[0,0,6,10],3)}},nativeEntities:{records:{'7:actor:0':actor(1,[0,1,15,9],false,0),'7:actor:1':actor(3,[0,0,12,3],true,530),'7:actor:2':actor(4,[0,0,12,3],true,530),'7:actor:3':actor(5,[0,0,12,3],false,0),'10:actor:0':actor(2,[0,0,11,8],false,0)}},interiorNavigation:{zones:{7:{cells:{'0_0':1,'0_1':2},seams:[]}},models:{1:{points:{},edges:[]},2:{points:{301:0,302:0,333:0},edges:[[301,302],[301,333]]}}}};
  return {a,d,views,marker,areas:new Map([[a.name,a]])};}
 const f=make(),r=striatonStoryReferences(f.d,f.areas);assert.equal(f.marker(7,'7:0').striatonGymDoor,true);assert.equal(f.marker(9,'9:0').striatonFennelDoor,true);assert.equal(r.length,1);assert.deepEqual(r[0].walks,[{from:'7:0',to:'7:actor:0',points:[[13.5,42.5],[13.5,41.5],[14.5,41.5]],candidateApproach:true}]);
 for(const mutate of [f=>f.d.nativeWarps.records['7:0'].reciprocal=false,f=>f.d.nativeEntities.records['7:actor:2'].script=99,f=>f.views.get(7).markers.push({...f.marker(7,'7:0'),key:'duplicate'}),f=>f.d.nativeWarps.records['7:0'].width=2]){const x=make();mutate(x);assert.deepEqual(striatonStoryReferences(x.d,x.areas),[]);assert.equal(x.marker(7,'7:0').striatonGymDoor,undefined);assert.equal(x.marker(9,'9:0').striatonFennelDoor,true);}
 const blocked=make();blocked.views.get(7).markers.push({key:'block',type:'actor',x:13.5/32,y:41.5/32});assert.deepEqual(striatonStoryReferences(blocked.d,blocked.areas)[0].walks,[]);
 const fennel=make();fennel.d.nativeEntities.records['10:actor:0'].script=99;striatonStoryReferences(fennel.d,fennel.areas);assert.equal(fennel.marker(9,'9:0').striatonFennelDoor,undefined);
});

test('Dreamyard entrance uses only exact reciprocal four-tile portals and ground-cell Bianca approach, never Cut traversal',()=>{
 const {dreamyardStoryReferences}=require('../beta-map-catalog.cjs'),{fixture}=require('./unova-route1-accumula-fixtures.cjs');
 function make(){const a=fixture().areas,areas=new Map(a.map(x=>[x.name,x])),t=areas.get('Striaton City').views[0],y=areas.get('Dreamyard').views[0],m=(v,key)=>v.markers.find(x=>x.key===key);y.origin=[0,0];for(const v of [t,y])for(const o of v.markers){delete o.dreamyardStoryDoor;delete o.dreamyardBiancaLandmark;}
  const warp=(zone,id,target_zone,target_warp,anchor)=>({zone,id,target_zone,target_warp,anchor,width:1,height:4,reciprocal:true}),actor=(script,sprite,anchor,spawn_flag,frame)=>({kind:'actor',script,sprite,anchor,spawn_flag,frame,conditional:true});
  const points=Object.fromEntries(Array.from({length:7},(_,i)=>[841+i,0])),edges=Array.from({length:6},(_,i)=>[841+i,842+i]);
  const d={nativeWarps:{records:{'6:6':warp(6,6,152,2,[25,18,5,4]),'152:2':warp(152,2,6,6,[0,0,8,26])}},nativeEntities:{records:{'152:actor:1':actor(3,134,[0,0,15,27],532,'134:2'),'391:actor:1':actor(8,134,[0,0,9,2],501,'134:2'),'152:actor:11':actor(2000,98,[0,0,21,6],533,'98:3'),'152:actor:3':actor(2000,99,[0,0,22,6],533,'99:3')}},extraNativeMaps:{zones:{152:{matrix:14,cells:{'0_0':{model:279}}}}},extraNativeNavigation:{models:{279:{'0':{points,edges}}}}};return {d,areas,t,y,m};}
 const f=make(),r=dreamyardStoryReferences(f.d,f.areas);assert.equal(f.m(f.t,'6:6').dreamyardStoryDoor,true);assert.equal(f.m(f.y,'152:2').dreamyardStoryDoor,true);assert.equal(r.length,1);assert.deepEqual(r[0].walks,[{from:'152:2',to:'152:actor:1',points:Array.from({length:7},(_,i)=>[9.5+i,26.5]),candidateApproach:true}]);
 for(const mutate of [f=>f.d.nativeWarps.records['152:2'].height=3,f=>f.d.nativeEntities.records['152:actor:1'].frame='134:1',f=>f.d.nativeEntities.records['152:actor:3'].script=1,f=>f.d.extraNativeMaps.zones[152].cells['0_0'].model=280,f=>f.y.cells.pop(),f=>f.y.markers.push({...f.m(f.y,'152:2'),key:'duplicate'})]){const x=make();mutate(x);assert.deepEqual(dreamyardStoryReferences(x.d,x.areas),[]);assert.equal(x.m(x.y,'152:2').dreamyardStoryDoor,undefined);}
 const blocked=make();blocked.y.markers.push({key:'block',type:'actor',x:12.5/32,y:26.5/32});assert.deepEqual(dreamyardStoryReferences(blocked.d,blocked.areas)[0].walks,[]);
});

test('Striaton Route 3 road uses exactly four reciprocal same-level lanes, with no guessed connection or occupied endpoint',()=>{
 const {striatonRoute3Boundary,striatonRoute3Reference}=require('../beta-map-catalog.cjs');
 function make(){const cell=(x,y)=>({x,y,size:1}),door={type:'warp',key:'6:1',x:53.5/32,y:18.5/32,arrivalKey:'9:0',striatonFennelDoor:true,destination:{name:'Striaton City',zone:9}};
  const t={zone:6,label:'Outdoor map',kind:'native',matrix:'0',origin:[23,18],w:3,h:1,cells:[cell(0,0),cell(1,0),cell(2,0)],markers:[door]},r={zone:321,label:'Outdoor map',kind:'native',matrix:'0',origin:[21,17],w:3,h:2,cells:[cell(0,0),cell(1,0),cell(2,0),cell(0,1),cell(1,1)],markers:[]},a='0_23_18',b='0_23_17',columns=[13,14,15,16],seams=columns.map(x=>[b,992+x,a,x]),edges=seams.flatMap(([c,i,d,j])=>[{kind:'boundary',source:321,target:6,cell:c,tile:i,dest_cell:d,dest_tile:j,reciprocal:true},{kind:'boundary',source:6,target:321,cell:d,tile:j,dest_cell:c,dest_tile:i,reciprocal:true}]),d={zoneDirectory:[{zone:6,name:'Striaton City'},{zone:321,name:'Route 3'}],candidateNavigation:{cells:{[a]:{zone:6,model:11,status:'mesh-supported candidate'},[b]:{zone:321,model:12,status:'mesh-supported candidate'}},models:{11:{points:{13:0,14:0,15:0,16:0},edges:[]},12:{points:{1005:0,1006:0,1007:0,1008:0},edges:[]}}},nativeZoneNavigation:{seams,edges}};
 return {d,t,r,areas:new Map([['Striaton City',{name:'Striaton City',views:[t]}],['Route 3',{name:'Route 3',views:[r]}]]),regionalViews:new Map([['0,23,18',[{v:t}]],['0,23,17',[{v:r}]]])};}
 const f=make(),rows=striatonRoute3Boundary(f.d,f.areas,f.regionalViews);assert.equal(rows.length,2);assert.deepEqual(rows[0].m.hitbox,[13/32,0,17/32,1/32]);assert.deepEqual(rows[1].m.hitbox,[2+13/32,31/32,2+17/32,1]);assert.equal(rows[0].m.arrivalKey,rows[1].m.key);assert.equal(striatonRoute3Reference(f.d,rows)[0].walks.length,0);
 for(const mutate of [f=>f.d.nativeZoneNavigation.edges.pop(),f=>f.d.nativeZoneNavigation.seams.pop(),f=>f.d.candidateNavigation.models[12].points[1008]=1,f=>f.t.markers.push({type:'actor',key:'block',x:16.5/32,y:.5/32}),f=>f.regionalViews.get('0,23,17').push({v:f.r}),f=>f.d.nativeWarps={records:{fake:{zone:6,target_zone:321}}}]){const z=make();mutate(z);assert.equal(striatonRoute3Boundary(z.d,z.areas,z.regionalViews),null);assert.equal(z.t.markers.some(m=>m.key==='verified:striaton-north'),false);}
});

test('Route 3 partial approach uses exact western twin landmark and keeps both source group-only markers',()=>{
 const {route3TwinsReference}=require('../beta-map-catalog.cjs'),{fixture}=require('./unova-route1-accumula-fixtures.cjs');
 function make(){const v=fixture().areas.find(a=>a.name==='Route 3').views[0];v.origin=[21,17];const m=v.markers.find(x=>x.key==='verified:route3-south'),west=v.markers.find(x=>x.key==='321:actor:1'),east=v.markers.find(x=>x.key==='321:actor:2'),walk=v.referenceWalks[0];delete west.route3TwinsLandmark;
  const ids=walk.points.map(([x,y])=>(y-.5)*32+x-.5-64),points=Object.fromEntries(ids.map(i=>[i,0])),edges=ids.slice(1).map((i,j)=>[ids[j],i]);const d={candidateNavigation:{cells:{'0_23_17':{zone:321,model:12,status:'mesh-supported candidate'}},models:{12:{points,edges}},seams:[]},nativeEntities:{records:{'321:actor:1':{kind:'actor',sprite:9,script:19,conditional:false,anchor:[23,17,4,18]},'321:actor:2':{kind:'actor',sprite:9,script:18,conditional:false,anchor:[23,17,5,18]}}}};return {v,m,west,east,d,walk,road:[null,{v,m}]};}
 const f=make(),r=route3TwinsReference(f.d,f.road);assert.equal(r.length,1);assert.equal(f.west.route3TwinsLandmark,true);assert.equal(f.west.referenceMapOnly,true);assert.equal(f.east.referenceMapOnly,true);assert.deepEqual(r[0].walks,[{from:f.walk.to,to:f.walk.from,points:[...f.walk.points].reverse(),candidateApproach:true}]);
 for(const mutate of [f=>f.d.nativeEntities.records['321:actor:2'].sprite=8,f=>f.east.x+=1/32,f=>f.v.markers.push({...f.west}),f=>f.west.referenceMapOnly=false]){const z=make();mutate(z);assert.deepEqual(route3TwinsReference(z.d,z.road),[]);assert.equal(z.west.route3TwinsLandmark,undefined);}
 const blocked=make();blocked.v.markers.push({key:'block',type:'actor',x:67.5/32,y:19.5/32});assert.deepEqual(route3TwinsReference(blocked.d,blocked.road)[0].walks,[]);
});

test('Wellspring original two-tile cave mouth is exact-scoped, not a relaxation of unit portals',()=>{
 const {wellspringStoryDoor}=require('../beta-map-catalog.cjs'),{reviewedGuideDirect}=require('../v5-guide-arrival-references.js');
 function make(){const cell=(x,y)=>({x,y,size:1}),a={key:'321:3',type:'warp',x:7.5/32,y:10.5/32,conditional:false,arrivalKey:'324:0',footprint:[1,2],destination:{name:'Wellspring Cave',zone:324,arrival:[30.5/32,5.5/32]}},b={key:'324:0',type:'warp',x:30.5/32,y:5.5/32,conditional:false,arrivalKey:'321:3',nativeUnitPortal:true,destination:{name:'Route 3',zone:321,matrix:'0',arrival:[7.5/32,10.5/32]}},r={name:'Route 3',views:[{zone:321,matrix:'0',kind:'native',w:3,h:2,cells:[cell(0,0)],markers:[a]}]},c={name:'Wellspring Cave',views:[{zone:324,matrix:null,kind:'native',w:1,h:1,cells:[cell(0,0)],markers:[b]}]},raw=(zone,id,target_zone,target_warp,anchor,height)=>({zone,id,target_zone,target_warp,anchor,width:1,height,reciprocal:true}),d={nativeWarps:{records:{'321:3':raw(321,3,324,0,[21,17,7,10],2),'324:0':raw(324,0,321,3,[0,0,30,5],1)}}};return {a,b,r,c,d,areas:new Map([[r.name,r],[c.name,c]]),catalog:{version:'v122',areas:[r,c]}};}
 const f=make();assert.equal(reviewedGuideDirect(f.catalog,'Route 3','Wellspring Cave'),null);wellspringStoryDoor(f.d,f.areas);assert.equal(f.a.wellspringStoryDoor,true);assert.equal(f.b.wellspringStoryDoor,true);assert.equal(reviewedGuideDirect(f.catalog,'Route 3','Wellspring Cave').first.m,f.a);assert.equal(reviewedGuideDirect(f.catalog,'Wellspring Cave','Route 3').first.m,f.b);
 for(const mutate of [x=>x.d.nativeWarps.records['321:3'].height=3,x=>x.d.nativeWarps.records['324:0'].reciprocal=false,x=>x.a.destination.arrival=[0,0],x=>x.r.views[0].markers.push({...x.a,key:'conflict',destination:{name:'Other',zone:999}}),x=>x.c.views[0].cells=[]]){const z=make();mutate(z);wellspringStoryDoor(z.d,z.areas);assert.equal(z.a.wellspringStoryDoor,undefined);assert.equal(reviewedGuideDirect(z.catalog,'Route 3','Wellspring Cave'),null);}
 f.r.views[0].markers.push({...f.a,key:'overlap',destination:{name:'Other',zone:999}});assert.equal(reviewedGuideDirect(f.catalog,'Route 3','Wellspring Cave'),null);
});

test('Nacrene Museum approach requires the exact reciprocal gate and museum entrance, not a fixed N encounter',()=>{
 const {nacreneMuseumReference}=require('../beta-map-catalog.cjs'),{fixture}=require('./unova-route1-accumula-fixtures.cjs');
 function make(){
  const areas=new Map(fixture().areas.map(a=>[a.name,a])),town=areas.get('Nacrene City').views[0],museum=areas.get('Nacrene City').views[1],marker=town.markers.find(m=>m.key==='16:11'),walk=town.referenceWalks[0];
  delete marker.nacreneMuseumLandmark;town.origin=[19,18];
  const cells={},models={},seams=[];let previous=null;
  for(const [x,y] of walk.points){const cx=Math.floor(x/32),cy=Math.floor(y/32),key='0_'+(19+cx)+'_'+(18+cy),id=(y-.5-cy*32)*32+x-.5-cx*32;cells[key]??={zone:16,model:key,status:'mesh-supported candidate'};models[key]??={points:{},edges:[]};models[key].points[id]=0;if(previous){if(previous.key===key)models[key].edges.push([previous.id,id]);else seams.push([previous.key,previous.id,key,id]);}previous={key,id};}
  const w=(zone,id,target_zone,target_warp,anchor,width,height)=>({zone,id,target_zone,target_warp,anchor,width,height,reciprocal:true});
  const d={nativeWarps:{records:{'16:11':w(16,11,17,0,[20,18,4,5],1,1),'17:0':w(17,0,16,11,[0,0,11,28],3,1),'16:10':w(16,10,27,1,[20,18,31,22],1,3),'27:1':w(27,1,16,10,[0,0,1,4],1,3)}},candidateNavigation:{cells,models,seams}};
  return {areas,town,museum,marker,walk,d};
 }
 const good=make(),rows=nacreneMuseumReference(good.d,good.areas);assert.equal(rows.length,1);assert.equal(good.marker.nacreneMuseumLandmark,true);assert.equal(rows[0].walks.length,1);assert.equal(rows[0].walks[0].candidateApproach,true);
 for(const mutate of [x=>x.d.nativeWarps.records['17:0'].reciprocal=false,x=>x.d.nativeWarps.records['16:10'].height=2,x=>x.town.markers.push({...x.marker,key:'other'}),x=>x.museum.markers[0].destination.arrival=[0,0],x=>x.d.nativeWarps.records['27:1'].anchor=[0,0,2,4]]){const x=make();mutate(x);assert.deepEqual(nacreneMuseumReference(x.d,x.areas),[]);assert.equal(x.marker.nacreneMuseumLandmark,undefined);}
 const blocked=make(),[x,y]=blocked.walk.points[Math.floor(blocked.walk.points.length/2)];blocked.town.markers.push({key:'obstruction',type:'actor',x:x/32,y:y/32});assert.deepEqual(nacreneMuseumReference(blocked.d,blocked.areas)[0].walks,[]);
});

test('Nacrene west road keeps its separated source lanes, rejects the south adjacency, and scopes the original museum approach',()=>{
 const {nacrenePinwheelBoundary,nacreneWestReference}=require('../beta-map-catalog.cjs'),{reviewedGuideDirect}=require('../v5-guide-arrival-references.js');
 function make(){
  const cell=(x,y)=>({x,y,size:1}),door={key:'16:11',type:'warp',x:36.5/32,y:5.5/32,nacreneMuseumLandmark:true,arrivalKey:'17:0',destination:{name:'Nacrene City',zone:17}};
  const fake=(key,name,zone)=>({key,type:'adjacent',walkable:false,destination:{name,zone}});
  const t={zone:16,label:'Outdoor map',kind:'native',matrix:'0',origin:[19,18],w:2,h:1,cells:[cell(0,0),cell(1,0)],markers:[door,fake('wrong-south','Pinwheel Forest',154),fake('wrong-west','Pinwheel Forest',154)]},f={zone:154,label:'Outdoor map',kind:'native',matrix:'0',origin:[18,18],w:2,h:2,cells:[cell(0,0),cell(0,1),cell(1,1)],markers:[fake('wrong-north','Nacrene City',16)]};
  const names=['Nacrene City','Pinwheel Forest'],zones=[16,154],cells=['0_19_18','0_18_18'],lanes=[10,12,13,14,15],s=lanes.map(y=>[cells[1],y*32+31,cells[0],y*32]),edges=s.flatMap(([a,x,b,y])=>[{source:154,target:16,kind:'boundary',cell:a,tile:x,dest_cell:b,dest_tile:y,reciprocal:true},{source:16,target:154,kind:'boundary',cell:b,tile:y,dest_cell:a,dest_tile:x,reciprocal:true}]);
  const d={zoneDirectory:names.map((name,i)=>({name,zone:zones[i]})),nativeZoneNavigation:{seams:s,edges},candidateNavigation:{cells:Object.fromEntries(cells.map((c,i)=>[c,{zone:zones[i],model:zones[i],status:'mesh-supported candidate'}])),models:{16:{points:Object.fromEntries(lanes.map(y=>[y*32,0])),edges:[]},154:{points:Object.fromEntries(lanes.map(y=>[y*32+31,0])),edges:[]}}}};
  const areas=new Map(names.map((name,i)=>[name,{name,views:[i?f:t]}])),rv=new Map([['0,19,18',[{v:t}]],['0,18,18',[{v:f}]]]);return {d,t,f,areas,rv};
 }
 const g=make(),rows=nacrenePinwheelBoundary(g.d,g.areas,g.rv),cat={version:'v122',areas:[...g.areas.values()]};assert.equal(rows.length,4);assert.equal(g.t.markers.filter(m=>m.destination?.name==='Pinwheel Forest').length,2);assert.deepEqual(rows.filter(r=>r.v===g.t).map(r=>r.m.hitbox),[[0,10/32,1/32,11/32],[0,12/32,1/32,16/32]]);assert.equal(reviewedGuideDirect(cat,'Nacrene City','Pinwheel Forest').first.m.key,'verified:nacrene-west:13');assert.equal(nacreneWestReference(g.d,rows)[0].walks.length,0);
 const marker=rows.find(r=>r.m.key==='verified:pinwheel-east:10').m;marker.sourceReference=false;assert.equal(reviewedGuideDirect(cat,'Nacrene City','Pinwheel Forest'),null);
 for(const mutate of [x=>x.d.nativeZoneNavigation.seams.pop(),x=>x.d.nativeZoneNavigation.edges[0].reciprocal=false,x=>x.d.candidateNavigation.models[16].points[13*32]=1,x=>x.t.markers.push({type:'actor',key:'block',x:.5/32,y:14.5/32}),x=>x.d.nativeWarps={records:{fake:{zone:16,target_zone:154}}},x=>x.rv.get('0,18,18').push({v:x.f})]){const x=make();mutate(x);assert.equal(nacrenePinwheelBoundary(x.d,x.areas,x.rv),null);assert.equal(x.t.markers.filter(m=>m.walkable).length,0);}
});

test('Pinwheel story portal and Burgh appearance use exact original records, not a fixed NPC or invented arrival',()=>{
 const {pinwheelStoryReference}=require('../beta-map-catalog.cjs'),{pinwheelStoryArrival}=require('../v5-guide-arrival-references.js');
 function make(){
  const cell=(x,y)=>({x,y,size:1}),m={key:'verified:pinwheel-east:13',type:'adjacent',walkable:true,nativeSeam:true,sourceReference:true,x:31.5/32,y:13.5/32},actor={key:'154:actor:1',type:'actor',script:2000,conditional:true,x:14.5/32,y:8.5/32},warp=(key,x,y,h,zone,arrivalKey,arrival)=>({key,type:'warp',x:x/32,y:y/32,conditional:false,footprint:[1,h],arrivalKey,destination:{name:'Pinwheel Forest',zone,arrival:arrival.map(x=>x/32)}});
  const door=warp('154:0',8.5,12.5,4,155,'155:0',[86.5,73.5]),back=warp('155:0',86.5,73.5,5,154,'154:0',[8.5,12.5]),v={zone:154,label:'Outdoor map',kind:'native',matrix:'0',origin:[18,18],w:2,h:2,cells:[cell(0,0),cell(0,1),cell(1,1)],markers:[m,actor,door]},inner={zone:155,label:'Section 155',kind:'native',w:4,h:3,cells:[cell(2,2)],markers:[back]};
  const w=(zone,id,target_zone,target_warp,anchor,height)=>({zone,id,target_zone,target_warp,anchor,width:1,height,conditional:false,reciprocal:true});
  const ids=[...Array.from({length:17},(_,i)=>13*32+31-i),...Array.from({length:5},(_,i)=>(12-i)*32+15)],points=Object.fromEntries(ids.map(i=>[i,0])),edges=ids.slice(1).map((n,i)=>[ids[i],n]);
  const d={nativeWarps:{records:{'154:0':w(154,0,155,0,[18,18,8,12],4),'155:0':w(155,0,154,0,[2,2,22,9],5)}},nativeEntities:{records:{'154:actor:1':{kind:'actor',sprite:87,script:2000,spawn_flag:548,frame:'87:2',conditional:true,anchor:[18,18,14,8]},'38:actor:4':{kind:'actor',sprite:87,script:2000}}},candidateNavigation:{cells:{'0_18_18':{zone:154,model:19,status:'mesh-supported candidate'}},models:{19:{points,edges}},seams:[]}};
  return {d,v,inner,door,back,actor,road:[{v,m}],areas:new Map([['Pinwheel Forest',{name:'Pinwheel Forest',views:[v,inner]}]])};
 }
 const good=make(),rows=pinwheelStoryReference(good.d,good.areas,good.road);assert.equal(good.door.pinwheelStoryDoor,true);assert.equal(good.back.pinwheelStoryDoor,true);assert.equal(good.actor.pinwheelBurghScene,true);assert.equal(good.actor.referenceCandidate,undefined);assert.equal(rows[0].walks.length,1);assert.equal(rows[0].walks[0].candidateApproach,true);assert.equal(rows[0].walks[0].points.length,22);
 for(const mutate of [x=>x.d.nativeWarps.records['155:0'].height=4,x=>x.back.destination.arrival=[0,0],x=>x.inner.cells=[],x=>x.d.nativeEntities.records['154:actor:1'].spawn_flag=0,x=>x.d.nativeEntities.records['38:actor:4'].sprite=86,x=>x.v.markers.push({...x.actor})]){const x=make();mutate(x);assert.deepEqual(pinwheelStoryReference(x.d,x.areas,x.road),[]);assert.equal(x.actor.pinwheelBurghScene,undefined);}
 const goal={region:'Unova',area:'Pinwheel Forest',section:'155',kind:'items',id:'skull',key:'155:actor:26',script:2000,expected:'gift'};assert.equal(pinwheelStoryArrival(goal),true);assert.equal(pinwheelStoryArrival({...goal,key:'155:actor:5'}),false);assert.equal(pinwheelStoryArrival({...goal,section:'154'}),false);
});

test('Pinwheel bridge gate itinerary stops at the diagnostic bridge without inventing an arrival coordinate',()=>{
 const {pinwheelBridgeReference}=require('../beta-map-catalog.cjs');
 function make(){
  const cell=(x,y)=>({x,y,size:1}),warp=(key,x,y,w,h,dest,zone,arrivalKey,arrival)=>({key,type:'warp',x:x/32,y:y/32,footprint:[w,h],conditional:false,...(arrivalKey?{arrivalKey}:{}),destination:{name:dest,zone,...(arrival?{arrival:arrival.map(x=>x/32)}:{})}});
  const a=warp('155:1',72.5,23.5,4,1,'Bridge Gate',250,'250:0',[15.5,30.5]),c=warp('250:0',15.5,30.5,3,1,'Pinwheel Forest',155,'155:1',[72.5,23.5]),e=warp('250:1',20.5,25.5,1,2,'Bridge Gate',251,'251:0',[1.5,4.5]),i=warp('251:0',1.5,4.5,1,3,'Bridge Gate',250,'250:1',[20.5,25.5]),j=warp('251:1',12.5,.5,3,1,'Skyarrow Bridge',249);
  const f={kind:'native',zone:155,cells:[cell(2,0)],markers:[a]},g={kind:'native',zone:250,cells:[cell(0,0)],markers:[c,e]},h={kind:'native',zone:251,cells:[cell(0,0)],markers:[i,j]},b={kind:'diagnostic',zone:249,markers:[]};
  const w=(zone,id,target_zone,target_warp,anchor,width,height)=>({zone,id,target_zone,target_warp,anchor,width,height,reciprocal:true,conditional:false});
  const d={nativeWarps:{records:{'155:1':w(155,1,250,0,[2,0,8,23],4,1),'250:0':w(250,0,155,1,[0,0,15,30],3,1),'250:1':w(250,1,251,0,[0,0,20,25],1,2),'251:0':w(251,0,250,1,[0,0,1,4],1,3),'251:1':w(251,1,249,0,[0,0,12,0],3,1),'249:0':w(249,0,251,1,null,1,7)}}};
  return {d,a,c,e,i,j,b,doors:[a,c,e,i,j],areas:new Map([['Pinwheel Forest',{views:[f]}],['Bridge Gate',{views:[g,h]}],['Skyarrow Bridge',{views:[b]}]])};
 }
 const good=make();pinwheelBridgeReference(good.d,good.areas);assert(good.doors.every(m=>m.pinwheelBridgeDoor===true));assert.equal(good.j.destination.arrival,undefined);assert.equal(good.j.arrivalKey,undefined);assert.equal(good.b.markers.length,0);
 for(const mutate of [x=>x.d.nativeWarps.records['249:0'].anchor=[0,0,0,0],x=>x.d.nativeWarps.records['250:1'].height=3,x=>x.c.destination.arrival=[0,0],x=>x.j.destination.arrival=[0,0],x=>x.b.kind='native']){const x=make();mutate(x);pinwheelBridgeReference(x.d,x.areas);assert(x.doors.every(m=>m.pinwheelBridgeDoor===undefined));}
});

test('Skyarrow city gate marks only exact native doors between diagnostic surfaces',()=>{
 const {skyarrowCityGateReference}=require('../beta-map-catalog.cjs');
 function make(){
  const m=(key,x,y,w,h,name,zone)=>({key,type:'warp',x:x/32,y:y/32,footprint:[w,h],conditional:false,destination:{name,zone}});
  const entry=m('252:0',8.5,11.5,3,1,'Skyarrow Bridge',249),exit=m('252:1',1.5,3.5,1,3,'Castelia City',28),gate={kind:'native',zone:252,cells:[{x:0,y:0,size:1}],markers:[entry,exit]},bridge={kind:'diagnostic',zone:249},city={kind:'diagnostic',zone:28};
  const w=(zone,id,target_zone,target_warp,anchor,width,height)=>({zone,id,target_zone,target_warp,anchor,width,height,reciprocal:true,conditional:false});
  const d={nativeWarps:{records:{'249:1':w(249,1,252,0,null,1,5),'252:0':w(252,0,249,1,[0,0,8,11],3,1),'252:1':w(252,1,28,9,[0,0,1,3],1,3),'28:9':w(28,9,252,1,null,1,4)}}};
  return {d,entry,exit,gate,bridge,city,areas:new Map([['Bridge Gate',{views:[gate]}],['Skyarrow Bridge',{views:[bridge]}],['Castelia City',{views:[city]}]])};
 }
 const g=make();skyarrowCityGateReference(g.d,g.areas);assert.equal(g.entry.skyarrowCityGateDoor,true);assert.equal(g.exit.skyarrowCityGateDoor,true);assert.equal(g.entry.destination.arrival,undefined);assert.equal(g.exit.destination.arrival,undefined);
 for(const mutate of [x=>x.d.nativeWarps.records['249:1'].reciprocal=false,x=>x.d.nativeWarps.records['28:9'].anchor=[0,0,0,0],x=>x.exit.destination.arrival=[0,0],x=>x.gate.cells=[],x=>x.bridge.kind='native']){const x=make();mutate(x);skyarrowCityGateReference(x.d,x.areas);assert.equal(x.entry.skyarrowCityGateDoor,undefined);assert.equal(x.exit.skyarrowCityGateDoor,undefined);}
});

test('Castelia hideout and Gym references require both original reciprocal doorway pairs',()=>{
 const {casteliaStoryDoors}=require('../beta-map-catalog.cjs');
 function make(){
  const cell=(x,y)=>({x,y,size:1}),w=(key,x,y,width,height,zone,arrivalKey,arrival)=>({key,type:'warp',conditional:false,x:x/32,y:y/32,footprint:[width,height],arrivalKey,destination:{name:'Castelia City',zone,arrival:arrival.map(x=>x/32)}});
  const h1=w('31:3',6.5,32.5,1,3,56,'56:0',[6.5,12.5]),h2=w('56:0',6.5,12.5,3,1,31,'31:3',[6.5,32.5]),g1=w('31:2',25.5,48.5,1,1,29,'29:0',[31.5,48.5]),g2=w('29:0',31.5,48.5,3,1,31,'31:2',[25.5,48.5]),street={zone:31,kind:'native',cells:[cell(0,0),cell(0,1)],markers:[h1,g1]},hideout={zone:56,kind:'native',cells:[cell(0,0)],markers:[h2]},gym={zone:29,kind:'native',cells:[cell(0,1),cell(1,1)],markers:[g2]};
  const raw=(zone,id,target_zone,target_warp,anchor,width,height)=>({zone,id,target_zone,target_warp,anchor,width,height,reciprocal:true});
  const d={nativeWarps:{records:{'31:3':raw(31,3,56,0,[0,1,6,0],1,3),'56:0':raw(56,0,31,3,[0,0,6,12],3,1),'31:2':raw(31,2,29,0,[0,1,25,16],1,1),'29:0':raw(29,0,31,2,[0,1,31,16],3,1)}}};return {d,doors:[h1,h2,g1,g2],street,hideout,gym,areas:new Map([['Castelia City',{name:'Castelia City',views:[street,hideout,gym]}]])};
 }
 const good=make();casteliaStoryDoors(good.d,good.areas);assert(good.doors.every(m=>m.casteliaStoryDoor===true));
 for(const mutate of [x=>x.d.nativeWarps.records['29:0'].reciprocal=false,x=>x.doors[2].destination.arrival=[0,0],x=>x.gym.cells.pop(),x=>x.street.markers.push({...x.doors[0],key:'duplicate'}),x=>x.d.nativeWarps.records['31:3'].height=1]){const x=make();mutate(x);casteliaStoryDoors(x.d,x.areas);assert(x.doors.every(m=>m.casteliaStoryDoor===undefined));}
});

test('Castelia north street chain retains two source doors without inventing missing reverse anchors',()=>{
 const{casteliaNorthReference}=require('../beta-map-catalog.cjs');
 function make(){
  const cell={x:0,y:0,size:1},w=(key,x,y,width,height,name,zone,arrivalKey,arrival)=>({key,type:'warp',x:x/32,y:y/32,footprint:[width,height],conditional:false,...(arrivalKey?{arrivalKey}:{}),destination:{name,zone,...(arrival?{arrival:arrival.map(x=>x/32)}:{})}});
  const a=w('31:0',9.5,16.5,14,1,'Castelia City',30),b=w('30:0',13.5,.5,6,1,'Castelia City',32),c=w('32:0',13.5,16.5,6,1,'Castelia Gate',51,'51:0',[4.5,14.5]),back=w('51:0',4.5,14.5,3,1,'Castelia City',32,'32:0',[13.5,16.5]),street={zone:31,kind:'native',cells:[cell],markers:[a]},mid={zone:30,kind:'native',cells:[cell],markers:[b]},north={zone:32,kind:'native',cells:[cell],markers:[c]},gate={zone:51,kind:'native',cells:[cell],markers:[back]};
  const raw=(zone,id,target_zone,target_warp,anchor,width,height)=>({zone,id,target_zone,target_warp,anchor,width,height,reciprocal:true});
  const d={nativeWarps:{records:{'31:0':raw(31,0,30,1,[0,0,9,16],14,1),'30:1':raw(30,1,31,0,null,1,8),'30:0':raw(30,0,32,4,[0,0,13,0],6,1),'32:4':raw(32,4,30,0,[0,1,12,31],8,1),'32:0':raw(32,0,51,0,[0,0,13,16],6,1),'51:0':raw(51,0,32,0,[0,0,4,14],3,1)}}};
  return {d,doors:[a,b,c,back],a,b,c,back,mid,north,areas:new Map([['Castelia City',{views:[street,mid,north]}],['Castelia Gate',{views:[gate]}]])};
 }
 const good=make();casteliaNorthReference(good.d,good.areas);assert(good.doors.every(m=>m.casteliaNorthDoor===true));assert.equal(good.a.destination.arrival,undefined);assert.equal(good.b.destination.arrival,undefined);
 for(const mutate of [x=>x.d.nativeWarps.records['30:1'].anchor=[0,0,1,1],x=>x.d.nativeWarps.records['32:4'].reciprocal=false,x=>x.back.destination.arrival=[0,0],x=>x.mid.markers.push({key:'30:1',type:'warp',destination:{zone:31}}),x=>x.north.cells=[]]){const x=make();mutate(x);casteliaNorthReference(x.d,x.areas);assert(x.doors.every(m=>m.casteliaNorthDoor===undefined));}
});

test('reviewed Castelia and Nimbasa wide-gate apertures accept only exact reciprocal covered tiles',()=>{
 const Q=require('../v5-guide-arrival-references.js');
 const specs=[
 [['Castelia Gate',51,null,'51:1',4.5,1.5,3,1],['Route 4',326,'0','326:1',45.5,119.5,3,1]],
 [['Route 4',326,'0','326:0',45.5,9.5,3,1],['Nimbasa Gate',90,null,'90:1',4.5,14.5,3,1]],
 [['Nimbasa Gate',90,null,'90:0',4.5,1.5,3,1],['Nimbasa City',62,'0','62:0',45.5,63.5,3,1]],
 [['Nimbasa City',62,'0','62:1',.5,21.5,1,3],['Nimbasa Gate',91,null,'91:0',15.5,4.5,1,3]],
 [['Nimbasa Gate',91,null,'91:1',1.5,4.5,1,3],['Route 5',329,'0','329:0',57.5,21.5,1,3]]
 ];
 for(const [a,b] of specs){
  const make=()=>{const view=(s,t)=>{const [name,zone,matrix,key,x,y,w,h]=s,[other,target,tm,back,bx,by]=t;const marker={key,type:'warp',conditional:false,x:x/32,y:y/32,footprint:[w,h],arrivalKey:back,destination:{name:other,zone:target,matrix:tm,arrival:[bx/32,by/32]}};const v={kind:'native',zone,matrix,markers:[marker],cells:[{x:Math.floor(x/32),y:Math.floor(y/32),size:1}]};return {name,views:[v]};};return {version:'v122',areas:[view(a,b),view(b,a)]};};
  const call=c=>Q.unovaWideGatePair(c,a[0],a[1],b[0],b[1]),g=make();assert.equal(call(g)?.first.m.key,a[3]);assert.equal(call(g)?.destination.m.key,b[3]);assert.equal(Q.unovaWideGatePair(g,b[0],b[1],a[0],a[1])?.first.m.key,b[3]);
  for(const change of [m=>m.conditional=true,m=>m.footprint=[1,1],m=>m.arrivalKey='wrong',m=>m.x+=1/32,m=>m.destination.arrival=[0,0],m=>m.referenceMapOnly=true,m=>m.requires=['Surf'],m=>m.reciprocal=false]){const c=make();change(c.areas[0].views[0].markers[0]);assert.equal(call(c),null);}
  for(const mutate of [c=>c.areas[0].views[0].cells=[],c=>c.areas[0].views[0].markers.push({...c.areas[0].views[0].markers[0],key:'overlap'}),c=>c.areas.push(c.areas[1]),c=>c.version='v121']){const c=make();mutate(c);assert.equal(call(c),null);}
 }
});

test('Nimbasa original amusement park and gym doors retain their exact multi-tile destinations',()=>{
 const Q=require('../v5-guide-arrival-references.js'),door=(key,x,y,footprint,target,matrix,back,bx,by)=>({key,type:'warp',conditional:false,x:x/32,y:y/32,...(footprint?{footprint}:{}),arrivalKey:back,destination:{name:'Nimbasa City',zone:target,matrix,arrival:[bx/32,by/32]}});
 const street={zone:62,matrix:'0',kind:'native',cells:[{x:1,y:1,size:1}],markers:[door('62:4',52.5,44.5,[1,5],64,null,'64:0',9.5,12.5)]},park={zone:64,matrix:null,kind:'native',cells:[{x:0,y:0,size:1},{x:1,y:0,size:1}],markers:[door('64:0',9.5,12.5,[1,4],62,'0','62:4',52.5,44.5),door('64:1',39.5,10.5,null,63,null,'63:0',13.5,45.5)]},gym={zone:63,matrix:null,kind:'native',cells:[{x:0,y:1,size:1}],markers:[door('63:0',13.5,45.5,[3,1],64,null,'64:1',39.5,10.5)]},catalog={version:'v122',areas:[{name:'Nimbasa City',views:[street,park,gym]}]};
 const pair=(a,b)=>Q.unovaWideGatePair(catalog,'Nimbasa City',a,'Nimbasa City',b);
 assert.equal(pair(62,64)?.destination.m.key,'64:0');assert.equal(pair(64,63)?.destination.m.key,'63:0');assert.equal(pair(63,64)?.destination.m.key,'64:1');assert.equal(pair(62,63),null);
 park.markers[0].footprint=[1,3];assert.equal(pair(62,64),null);assert.equal(pair(64,63)?.destination.m.key,'63:0');
});

test('Route 4 candidate trace uses actual raw aperture and rival identity and no invented collision edges',()=>{
 const {route4NimbasaStoryWalks}=require('../beta-map-catalog.cjs');
 const gate={type:'warp',key:'51:1',x:4.5/32,y:1.5/32,footprint:[3,1],conditional:false,arrivalKey:'326:1',destination:{name:'Route 4',zone:326,matrix:'0',arrival:[45.5/32,119.5/32]}},back={type:'warp',key:'326:1',x:45.5/32,y:119.5/32,footprint:[3,1],conditional:false,arrivalKey:'51:1',destination:{name:'Castelia Gate',zone:51,arrival:[4.5/32,1.5/32]}},actor={key:'326:actor:11',type:'actor',script:5,conditional:true,x:46.5/32,y:104.5/32,referenceCandidate:true,referenceKind:'interaction',referenceTrainer:true};
 const view={kind:'native',zone:326,matrix:'0',w:2,h:4,origin:[12,15],cells:[{x:1,y:3,size:1}],markers:[back,actor]},gateView={kind:'native',zone:51,w:1,h:1,origin:[0,0],cells:[{x:0,y:0,size:1}],markers:[gate]},areas=new Map([['Route 4',{name:'Route 4',views:[view]}],['Castelia Gate',{name:'Castelia Gate',views:[gateView]}]]);
 const nodes=Array.from({length:14},(_,i)=>(i+9)*32+14),model={points:Object.fromEntries(nodes.map(n=>[n,0])),edges:nodes.slice(1).map((n,i)=>[nodes[i],n])};
 const d={nativeWarps:{records:{'51:1':{zone:51,target_zone:326,target_warp:1,width:3,height:1,reciprocal:true,anchor:[0,0,4,1]},'326:1':{zone:326,target_zone:51,target_warp:1,width:3,height:1,reciprocal:true,anchor:[13,18,13,23]}}},nativeEntities:{records:{'326:actor:11':{kind:'actor',script:5,sprite:7,conditional:true,anchor:[13,18,14,8]}}},candidateNavigation:{cells:{'0_13_18':{zone:326,model:1,status:'mesh-supported candidate'}},models:{1:model}}};
 const trace=()=>route4NimbasaStoryWalks(d,areas).flatMap(r=>r.walks);
 assert.equal(trace()[0]?.points.length,14);assert.equal(trace()[0]?.candidateApproach,true);model.edges.splice(5,1);assert.equal(trace().length,0);d.nativeWarps.records['326:1'].width=1;assert.equal(route4NimbasaStoryWalks(d,areas).length,0);
});

test('Driftveil Drawbridge uses two original seven-tile bridge apertures, not an inferred crossing',()=>{
 const Q=require('../v5-guide-arrival-references.js'),door=(key,x,y,w,h,name,zone,matrix,back,bx,by)=>({key,type:'warp',conditional:false,x:x/32,y:y/32,footprint:[w,h],arrivalKey:back,destination:{name,zone,matrix,arrival:[bx/32,by/32]}});
 const r={name:'Route 5',views:[{kind:'native',zone:329,matrix:'0',cells:[{x:0,y:0,size:1}],markers:[door('329:1',9.5,15.5,1,3,'Driftveil Drawbridge',253,null,'253:1',180.5,12.5)]}]},b={name:'Driftveil Drawbridge',views:[{kind:'native',zone:253,cells:[{x:0,y:0,size:1},{x:5,y:0,size:1}],markers:[door('253:1',180.5,12.5,1,7,'Route 5',329,'0','329:1',9.5,15.5),door('253:0',11.5,12.5,1,7,'Driftveil City',96,'0','96:0',86.5,47.5)]}]},c={name:'Driftveil City',views:[{kind:'native',zone:96,matrix:'0',cells:[{x:2,y:1,size:1}],markers:[door('96:0',86.5,47.5,1,3,'Driftveil Drawbridge',253,null,'253:0',11.5,12.5)]}]},catalog={version:'v122',areas:[r,b,c]};
 const pair=(a,z,b,w)=>Q.unovaWideGatePair(catalog,a,z,b,w);
 assert.equal(pair(r.name,329,b.name,253)?.destination.m.key,'253:1');assert.equal(pair(b.name,253,c.name,96)?.first.m.key,'253:0');assert.equal(pair(r.name,329,c.name,96),null);
 b.views[0].markers[1].footprint=[1,6];assert.equal(pair(b.name,253,c.name,96),null);assert.equal(pair(r.name,329,b.name,253)?.destination.m.key,'253:1');
});

test('Driftveil Gym lobby is an original door, not proof of a scripted lift connection',()=>{
 const Q=require('../v5-guide-arrival-references.js'),street={kind:'native',zone:96,matrix:'0',cells:[{x:1,y:0,size:1}],markers:[{key:'96:9',type:'warp',conditional:false,x:52.5/32,y:16.5/32,arrivalKey:'98:0',destination:{name:'Driftveil City',zone:98,arrival:[6.5/32,15.5/32]}}]},lobby={kind:'native',zone:98,cells:[{x:0,y:0,size:1}],markers:[{key:'98:0',type:'warp',conditional:false,x:6.5/32,y:15.5/32,footprint:[3,1],arrivalKey:'96:9',destination:{name:'Driftveil City',zone:96,matrix:'0',arrival:[52.5/32,16.5/32]}}]},mine={kind:'native',zone:97,cells:[{x:0,y:0,size:1}],markers:[]},catalog={version:'v122',areas:[{name:'Driftveil City',views:[street,lobby,mine]}]};
 const pair=(a,b)=>Q.unovaWideGatePair(catalog,'Driftveil City',a,'Driftveil City',b);
 assert.equal(pair(96,98)?.destination.m.key,'98:0');assert.equal(pair(98,96)?.destination.m.key,'96:9');assert.equal(pair(98,97),null);assert.equal(pair(97,98),null);lobby.markers[0].arrivalKey='wrong';assert.equal(pair(96,98),null);
});

test('Driftveil standard roads require every original reciprocal boundary lane and no competing warp',()=>{
 const {driftveilRoadBoundaries}=require('../beta-map-catalog.cjs'),Q=require('../v5-guide-arrival-references.js');
 function fixture(){
  const city={name:'Driftveil City',views:[{kind:'native',label:'Outdoor map',zone:96,matrix:'0',origin:[5,12],w:3,h:2,cells:[{x:0,y:0,size:1},{x:0,y:1,size:1}],markers:[]}]},cold={name:'Cold Storage',views:[{kind:'native',label:'Outdoor map',zone:191,matrix:'0',origin:[5,14],w:2,h:1,cells:[{x:0,y:0,size:1}],markers:[]}]},road={name:'Route 6',views:[{kind:'native',label:'Outdoor map',zone:331,matrix:'0',origin:[3,11],w:2,h:2,cells:[{x:1,y:1,size:1}],markers:[]}]};
  const areas=new Map([city,cold,road].map(a=>[a.name,a])),regional=new Map([['0,5,12',[{v:city.views[0]}]],['0,5,13',[{v:city.views[0]}]],['0,5,14',[{v:cold.views[0]}]],['0,4,12',[{v:road.views[0]}]]]);
  const nav={cells:{},models:{}},native={seams:[],edges:[]};
  for(const [i,z,k] of [[1,96,'0_5_12'],[2,96,'0_5_13'],[3,191,'0_5_14'],[4,331,'0_4_12']]){nav.cells[k]={zone:z,model:i,status:'mesh-supported candidate'};nav.models[i]={points:{}};}
  const add=(a,t,b,u)=>{const z=nav.cells[a].zone,w=nav.cells[b].zone;native.seams.push([a,t,b,u]);native.edges.push({kind:'boundary',source:z,target:w,cell:a,tile:t,dest_cell:b,dest_tile:u,reciprocal:true},{kind:'boundary',source:w,target:z,cell:b,tile:u,dest_cell:a,dest_tile:t,reciprocal:true});nav.models[nav.cells[a].model].points[t]=0;nav.models[nav.cells[b].model].points[u]=0;};
  for(const x of [15,16,17,18,19])add('0_5_14',x,'0_5_13',992+x);
  for(const y of [20,21])add('0_5_12',y*32,'0_4_12',y*32+31);
  const d={candidateNavigation:nav,nativeZoneNavigation:native,nativeWarps:{records:{}},zoneDirectory:[{zone:96,name:city.name},{zone:191,name:cold.name},{zone:331,name:road.name}]};return {d,areas,regional,city,cold,road};
 }
 const g=fixture(),rows=driftveilRoadBoundaries(g.d,g.areas,g.regional),catalog={version:'v122',areas:[...g.areas.values()]};assert.equal(rows.length,4);assert.equal(Q.reviewedDriftveilRoad(catalog,'Driftveil City','Cold Storage')?.first.m.key,'verified:driftveil-south');assert.equal(Q.reviewedDriftveilRoad(catalog,'Cold Storage','Driftveil City')?.first.m.key,'verified:cold-storage-north');assert.equal(Q.reviewedDriftveilRoad(catalog,'Driftveil City','Route 6')?.first.m.key,'verified:driftveil-west');assert.equal(Q.reviewedDriftveilRoad(catalog,'Route 6','Chargestone Cave'),null);
 const south=g.city.views[0].markers.find(m=>m.key==='verified:driftveil-south');south.hitbox=[0,0,1,1];assert.equal(Q.reviewedDriftveilRoad(catalog,'Driftveil City','Cold Storage'),null);
 for(const mutate of [x=>x.d.nativeZoneNavigation.seams.shift(),x=>x.d.nativeZoneNavigation.edges[0].reciprocal=false,x=>x.d.candidateNavigation.models[3].points[15]=9,x=>x.city.views[0].markers.push({key:'blocked',type:'actor',x:15.5/32,y:63.5/32})]){const f=fixture();mutate(f);assert.equal(driftveilRoadBoundaries(f.d,f.areas,f.regional).some(r=>r.m.key==='verified:driftveil-south'),false);}
});

test('Chargestone native doors support exact separate B1F stairs without assuming battle location',()=>{
 const Q=require('../v5-guide-arrival-references.js');
 const gate=(key,x,y,back,z,bx,by,name='Chargestone Cave',matrix=null)=>({key,type:'warp',conditional:false,x:x/32,y:y/32,arrivalKey:back,destination:{name,zone:z,matrix,arrival:[bx/32,by/32]}});
 const view=(zone,matrix,coords,markers)=>({zone,matrix,kind:'native',cells:coords.map(([x,y])=>({x,y,size:1})),markers});
 const a=view(194,'0',[[0,0]],[gate('194:0',11.5,19.5,'195:0',195,7.5,60.5)]),
 b=view(195,null,[[0,1],[1,1],[2,1],[2,0]],[gate('195:0',7.5,60.5,'194:0',194,11.5,19.5,'Chargestone Cave','0'),gate('195:3',22.5,42.5,'196:0',196,23.5,10.5),gate('195:2',66.5,50.5,'196:1',196,61.5,18.5),gate('195:1',75.5,5.5,'107:5',107,39.5,55.5,'Mistralton City','0')]),
 c=view(196,null,[[0,0],[1,0]],[gate('196:0',23.5,10.5,'195:3',195,22.5,42.5),gate('196:1',61.5,18.5,'195:2',195,66.5,50.5)]),
 d=view(107,'0',[[1,1]],[gate('107:5',39.5,55.5,'195:1',195,75.5,5.5)]);
 const catalog={version:'v122',areas:[{name:'Chargestone Cave',views:[a,b,c]},{name:'Mistralton City',views:[d]}]};
 for(const [x,y] of [['194:0','195:0'],['195:3','196:0'],['196:1','195:2'],['195:1','107:5']]){assert.equal(Q.reviewedChargestoneDoor(catalog,x)?.destination.m.key,y);assert.equal(Q.reviewedChargestoneDoor(catalog,y)?.destination.m.key,x);}
 assert.equal(Q.reviewedChargestoneDoor(catalog,'195:4'),null);
 b.markers[1].arrivalKey='196:1';assert.equal(Q.reviewedChargestoneDoor(catalog,'195:3'),null);assert.equal(Q.reviewedChargestoneDoor(catalog,'196:1')?.destination.m.key,'195:2');
});

test('Celestial Tower original floor stairs are descending references without fabricated paired arrival',()=>{
 const Q=require('../v5-guide-arrival-references.js'),mk=(zone,x,y)=>({zone,kind:'native',w:1,h:1,cells:[{x:0,y:0,size:1}],markers:zone===338?[]:[{key:zone+':0',type:'warp',conditional:false,x:x/32,y:y/32,footprint:[1,3],destination:{name:'Celestial Tower',zone:zone-1}}]}),a={name:'Celestial Tower',views:[mk(338),mk(339,17.5,22.5),mk(340,15.5,8.5),mk(341,16.5,20.5),mk(342,21.5,14.5)]},catalog={version:'v122',areas:[a]};
 for(const z of [339,340,341,342]){const r=Q.celestialStairReference(catalog,z);assert.equal(r?.m.key,z+':0');assert.equal(r.below.zone,z-1);assert.equal(r.m.destination.arrival,undefined);}
 a.views[4].markers[0].destination.arrival=[.5,.5];assert.equal(Q.celestialStairReference(catalog,342),null);assert.equal(Q.celestialStairReference(catalog,341)?.m.key,'341:0');
 assert.equal(Q.celestialStairReference(catalog,338),null);
});

test('Mistralton City to Gym native door does not model the cannon puzzle',()=>{
 const Q=require('../v5-guide-arrival-references.js'),name='Mistralton City',out={zone:107,matrix:'0',kind:'native',cells:[{x:0,y:0,size:1}],markers:[{key:'107:2',type:'warp',conditional:false,x:14.5/32,y:12.5/32,arrivalKey:'108:0',destination:{name,zone:108,arrival:[14.5/32,40.5/32]}}]},inside={zone:108,kind:'native',cells:[{x:0,y:1,size:1}],markers:[{key:'108:0',type:'warp',conditional:false,x:14.5/32,y:40.5/32,footprint:[3,1],arrivalKey:'107:2',destination:{name,zone:107,matrix:'0',arrival:[14.5/32,12.5/32]}}]},catalog={version:'v122',areas:[{name,views:[out,inside]}]};
 assert.equal(Q.unovaWideGatePair(catalog,name,107,name,108)?.destination.m.key,'108:0');inside.markers[0].footprint=[2,1];assert.equal(Q.unovaWideGatePair(catalog,name,107,name,108),null);
});

test('Twist Mountain exact original standard and winter exits are separate; first tunnel has no invented landing',()=>{
 const Q=require('../v5-guide-arrival-references.js'),g=(key,x,y,name,zone,matrix,back,bx,by)=>({key,type:'warp',conditional:false,x:x/32,y:y/32,arrivalKey:back,destination:{name,zone,matrix,arrival:[bx/32,by/32]}}),v=(zone,matrix,x,y,markers)=>({kind:'native',zone,matrix,cells:[{x,y,size:1}],markers}),a='Twist Mountain',b='Icirrus City',
 courtyard=v(199,null,0,0,[]),tunnel=v(200,null,0,1,[{key:'200:1',type:'warp',twistFirstTunnel:true,conditional:false,x:17.5/32,y:48.5/32,destination:{name:a,zone:199}}]),standard=v(202,null,1,0,[g('202:3',61.5,14.5,b,113,'0','113:4',10.5,48.5)]),winter=v(298,'175',0,0,[g('298:0',12.5,11.5,b,292,'175','292:0',11.5,48.5)]),city=v(113,'0',0,1,[g('113:4',10.5,48.5,a,202,null,'202:3',61.5,14.5)]),cityWinter=v(292,'175',0,1,[g('292:0',11.5,48.5,a,298,'175','298:0',12.5,11.5)]),catalog={version:'v122',areas:[{name:a,views:[courtyard,tunnel,standard,winter]},{name:b,views:[city,cityWinter]}]};
 assert.equal(Q.reviewedTwistFirstTunnel(catalog)?.destination,courtyard);assert.equal(Q.reviewedTwistDoor(catalog,'202:3')?.destination.m.key,'113:4');assert.equal(Q.reviewedTwistDoor(catalog,'298:0')?.destination.m.key,'292:0');assert.equal(Q.reviewedTwistDoor(catalog,'200:1'),null);
 tunnel.markers[0].destination.arrival=[.5,.5];assert.equal(Q.reviewedTwistFirstTunnel(catalog),null);winter.markers[0].destination.matrix='0';assert.equal(Q.reviewedTwistDoor(catalog,'298:0'),null);assert.equal(Q.reviewedTwistDoor(catalog,'202:3')?.destination.m.key,'113:4');
});

test('Icirrus and Dragonspiral six-tile roads validate each season independently',()=>{
 const {icirrusDragonspiralRoads}=require('../beta-map-catalog.cjs'),Q=require('../v5-guide-arrival-references.js'),names=['Icirrus City','Dragonspiral Tower'],areas=new Map(names.map(name=>[name,{name,views:[]}])) ,regional=new Map(),nav={cells:{},models:{}},native={seams:[],edges:[]},directory=[];
 for(const [matrix,zones] of [['0',[113,205]],['175',[292,299]]]){
  const keys=[matrix+'_5_5',matrix+'_5_4'];
  for(const [i,zone] of zones.entries()){const v={kind:'native',label:'Outdoor map',zone,matrix,origin:[[5,5],[5,4]][i],w:1,h:1,cells:[{x:0,y:0,size:1}],markers:[]};areas.get(names[i]).views.push(v);regional.set(keys[i].replaceAll('_',','),[{v}]);nav.cells[keys[i]]={zone,model:zone,status:'mesh-supported candidate'};nav.models[zone]={points:{}};directory.push({zone,name:names[i]});}
  for(let x=17;x<=22;x++){native.seams.push([keys[0],x,keys[1],992+x]);native.edges.push({kind:'boundary',source:zones[0],target:zones[1],cell:keys[0],tile:x,dest_cell:keys[1],dest_tile:992+x,reciprocal:true},{kind:'boundary',source:zones[1],target:zones[0],cell:keys[1],tile:992+x,dest_cell:keys[0],dest_tile:x,reciprocal:true});nav.models[zones[0]].points[x]=0;nav.models[zones[1]].points[992+x]=0;}
 }
 native.edges.find(e=>e.source===292&&e.tile===17).reciprocal=false;
 const rows=icirrusDragonspiralRoads({candidateNavigation:nav,nativeZoneNavigation:native,nativeWarps:{records:{}},zoneDirectory:directory},areas,regional),catalog={version:'v122',areas:[...areas.values()]};assert.equal(rows.length,2);assert.equal(Q.reviewedIcirrusRoad(catalog,'0','Icirrus City')?.destination.m.key,'verified:dragonspiral-south');assert.equal(Q.reviewedIcirrusRoad(catalog,'175','Icirrus City'),null);
 rows[0].m.hitbox=[0,0,1,1];assert.equal(Q.reviewedIcirrusRoad(catalog,'0','Icirrus City'),null);
});

test('Dragonspiral source partial doors never invent a jump or ring room arrival',()=>{
 const Q=require('../v5-guide-arrival-references.js'),a=require('node:assert/strict'),name='Dragonspiral Tower',mk=(zone,markers=[])=>({zone,matrix:null,kind:'native',cells:[{x:0,y:0,size:1}],markers}),m=(key,x,y,zone,footprint)=>({key,type:'warp',conditional:false,x:x/32,y:y/32,footprint,destination:{name,zone}}),d=m('208:1',.5,13.5,209,[1,3]),r=m('210:1',15.5,1.5,211,[1,1]),views=[mk(208,[d]),mk(209),mk(210,[r]),mk(211),mk(212)],catalog={version:'v122',areas:[{name,views}]};
 a.equal(Q.reviewedDragonspiralPartialDoor(catalog,'208:1')?.destination.zone,209);a.equal(Q.reviewedDragonspiralPartialDoor(catalog,'210:1')?.destination.zone,211);a.equal(Q.reviewedDragonspiralPartialDoor(catalog,'209:1'),null);d.destination.arrival=[.2,.3];a.equal(Q.reviewedDragonspiralPartialDoor(catalog,'208:1'),null);a.equal(Q.reviewedDragonspiralPartialDoor(catalog,'210:1')?.destination.zone,211);
});

test('Route 4 to Desert Resort only exposes the exact five reciprocal western-road lanes',()=>{
 const {route4DesertRoad}=require('../beta-map-catalog.cjs'),names=['Route 4','Desert Resort'],zones=[326,157],origins=[[12,15],[11,15]],keys=['0_12_16','0_12_15'],views=origins.map((origin,i)=>({kind:'native',label:'Outdoor map',zone:zones[i],matrix:'0',origin,w:2,h:i?1:4,cells:[{x:i?1:0,y:i?0:1,size:1}],markers:[]}));
 const areas=new Map(names.map((name,i)=>[name,{name,views:[views[i]]}])),regional=new Map(keys.map((key,i)=>[key.replaceAll('_',','),[{v:views[i]}]])),nav={cells:Object.fromEntries(keys.map((key,i)=>[key,{zone:zones[i],model:zones[i],status:'mesh-supported candidate'}])),models:Object.fromEntries(zones.map(zone=>[zone,{points:{}}]))},native={seams:[],edges:[]};
 for(let x=15;x<=19;x++){const tiles=[x,992+x];native.seams.push([keys[0],tiles[0],keys[1],tiles[1]]);for(let i=0;i<2;i++){nav.models[zones[i]].points[tiles[i]]=0;native.edges.push({kind:'boundary',source:zones[i],target:zones[1-i],cell:keys[i],tile:tiles[i],dest_cell:keys[1-i],dest_tile:tiles[1-i],reciprocal:true});}}
 const d={candidateNavigation:nav,nativeZoneNavigation:native,zoneDirectory:names.map((name,i)=>({name,zone:zones[i]})),nativeWarps:{records:{}}};
 native.edges[0].reciprocal=false;assert.equal(route4DesertRoad(d,areas,regional),null);native.edges[0].reciprocal=true;views[0].markers.push({type:'actor',x:15.5/32,y:1+.5/32});assert.equal(route4DesertRoad(d,areas,regional),null);views[0].markers=[];
 const pair=route4DesertRoad(d,areas,regional);assert.equal(pair.length,2);assert.deepEqual(pair[0].m.hitbox,[15/32,1,20/32,1+1/32]);assert.deepEqual(pair[1].m.hitbox,[1+15/32,31/32,1+20/32,1]);assert.equal(pair[0].m.destination.zone,157);assert.deepEqual(pair[0].m.destination.arrival,[1+17.5/32,31.5/32]);assert.equal(pair[1].m.arrivalKey,pair[0].m.key);
});

test('Tubeline standard bridge gate validates central reciprocal and exactly two one-way flanks',()=>{
 const Q=require('../v5-guide-arrival-references.js'),gateName='Bridge Gate',bridgeName='Tubeline Bridge',gate={zone:347,kind:'native',matrix:null,cells:[{x:0,y:0,size:1}],markers:[]},bridge={zone:254,kind:'native',matrix:null,cells:[{x:0,y:4,size:1}],markers:[]};
 const door=(key,x,y,name,zone,back,ax,ay,extra={})=>({key,type:'warp',conditional:false,x:x/32,y:y/32,destination:{name,zone,arrival:[ax/32,ay/32]},arrivalKey:back,...extra});
 gate.markers=[door('347:1',15.5,8.5,bridgeName,254,'254:0',7.5,159.5),door('347:2',15.5,7.5,bridgeName,254,'254:0',7.5,159.5,{oneWay:true}),door('347:3',15.5,9.5,bridgeName,254,'254:0',7.5,159.5,{oneWay:true})];
 bridge.markers=[door('254:0',7.5,159.5,gateName,347,'347:1',15.5,8.5,{footprint:[18,1]})];const catalog={version:'v122',areas:[{name:gateName,views:[gate]},{name:bridgeName,views:[bridge]}]};
 assert.equal(Q.unovaWideGatePair(catalog,gateName,347,bridgeName,254)?.destination.m.key,'254:0');assert.equal(Q.unovaWideGatePair(catalog,bridgeName,254,gateName,347)?.destination.m.key,'347:1');
 gate.markers[1].oneWay=false;assert.equal(Q.unovaWideGatePair(catalog,gateName,347,bridgeName,254),null);gate.markers[1].oneWay=true;gate.markers.push({...gate.markers[1],key:'wrong'});assert.equal(Q.unovaWideGatePair(catalog,gateName,347,bridgeName,254),null);
});

test('Route 10 split keeps exact original central and side lanes separate',()=>{
 const Q=require('../v5-guide-arrival-references.js'),name='Route 10',view=z=>({zone:z,matrix:null,kind:'native',w:1,h:1,cells:[{x:0,y:0,size:1}],markers:[]}),a=view(360),b=view(361);
 const door=(key,x,y,zone,back,ax,ay,extra={})=>({key,type:'warp',conditional:false,x:x/32,y:y/32,destination:{name,zone,arrival:[ax/32,ay/32]},arrivalKey:back,...extra});
 a.markers=[door('360:1',13.5,7.5,361,'361:0',13.5,21.5,{footprint:[3,1]}),door('360:2',16.5,7.5,361,'361:2',16.5,21.5),door('360:3',17.5,7.5,361,'361:2',16.5,21.5,{oneWay:true})];
 b.markers=[door('361:0',13.5,21.5,360,'360:1',13.5,7.5,{footprint:[3,1]}),door('361:2',16.5,21.5,360,'360:2',16.5,7.5)];
 const c={version:'v122',areas:[{name,views:[a,b]}]};assert.equal(Q.unovaWideGatePair(c,name,360,name,361)?.first.m.key,'360:1');assert.equal(Q.unovaWideGatePair(c,name,361,name,360)?.first.m.key,'361:0');a.markers[1].destination.arrival=[0,0];assert.equal(Q.unovaWideGatePair(c,name,360,name,361),null);
});

test('Unova Victory Road exterior exits keep source doors but never infer missing cliff arrival tiles',()=>{
 const Q=require('../v5-guide-arrival-references.js'),name='Victory Road',view=z=>({zone:z,kind:'native',matrix:null,cells:[{x:0,y:0,size:1}],markers:[]}),a=view(216),b=view(214);
 const m={key:'216:1',type:'warp',conditional:false,x:5.5/32,y:18.5/32,destination:{name,zone:214}};
 a.markers.push(m);const c={version:'v122',areas:[{name,views:[a,b]}]};
 assert.equal(Q.reviewedUnovaVictoryPartialExit(c,'216:1')?.destination,b);m.destination.arrival=[.1,.2];assert.equal(Q.reviewedUnovaVictoryPartialExit(c,'216:1'),null);delete m.destination.arrival;a.markers.push({...m,key:'duplicate'});assert.equal(Q.reviewedUnovaVictoryPartialExit(c,'216:1'),null);
});
