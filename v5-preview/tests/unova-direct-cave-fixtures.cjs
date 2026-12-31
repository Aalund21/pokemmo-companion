'use strict';
// Synthetic terrain and synthetic doorway keys/coordinates. Only item/actor
// identities are from the already-reviewed original-map reference register.
const {deflateRawSync}=require('node:zlib'),{buildCatalog}=require('../beta-map-catalog.cjs');
function rawFixture(){
 const model=points=>{const nodes={},edges=[];points.forEach(([x,y],i)=>{const n=y*32+x;nodes[n]=0;if(i){const [a,b]=points[i-1];edges.push([b*32+a,n]);}});return {points:nodes,edges};};
 return {
  zoneDirectory:[{name:'Route 3',zone:321,regional:[[0,21,17]]},{name:'Wellspring Cave',zone:324,regional:[]},{name:'Wellspring Cave',zone:325,regional:[]}],
  matrices:{0:[{x:21,y:17}]},stitchedImages:{'0_21_17':'synthetic.png'},
  interiorArtwork:{zones:{324:{'0_0':{path:'synthetic.png'}},325:{'0_0':{path:'synthetic.png'}}}},
  candidateNavigation:{cells:{'0_21_17':{zone:321,model:321,status:'mesh-supported candidate'}},models:{321:model(Array.from({length:14},(_,i)=>[11+i,14]))},seams:[]},
  interiorNavigation:{zones:{324:{cells:{'0_0':324}}},models:{324:model(Array.from({length:5},(_,i)=>[27,4+i]))}},
  nativeWarps:{records:{
   '321:99':{zone:321,id:99,target_zone:324,target_warp:99,anchor:[21,17,10,14],width:1,height:1,conditional:false,reciprocal:true,matrix:'0'},
   '324:99':{zone:324,id:99,target_zone:321,target_warp:99,anchor:[0,0,27,3],width:1,height:1,conditional:false,reciprocal:true}
  }},
  nativeEntities:{zones:{321:['321:actor:17'],324:['324:actor:7','324:actor:0']},records:{
   '321:actor:17':{kind:'actor',id:17,script:7259,sprite:110,anchor:[21,17,25,14],conditional:false},
   '324:actor:7':{kind:'actor',id:7,script:7145,sprite:110,anchor:[0,0,27,9],conditional:false},
   '324:actor:0':{kind:'actor',id:0,script:2000,sprite:7,anchor:[0,0,24,5],conditional:true}
  }}
 };
}
async function generatedFixture(change){
 const d=rawFixture();change?.(d);
 const raw=Buffer.from('const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);');
 return buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest:{'synthetic.png':0}});
}
module.exports={rawFixture,generatedFixture};
