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
