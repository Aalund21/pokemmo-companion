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
