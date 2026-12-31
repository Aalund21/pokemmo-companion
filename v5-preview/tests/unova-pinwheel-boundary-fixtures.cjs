'use strict';
const {deflateRawSync}=require('node:zlib'),{buildCatalog}=require('../beta-map-catalog.cjs');
function rawFixture(){
 const model=coords=>{const points={},edges=[];coords.forEach(([x,y],j)=>{const n=y*32+x;points[n]=0;if(j){const [a,b]=coords[j-1];edges.push([b*32+a,n]);}});return {points,edges};};
 return {
  zoneDirectory:[{name:'Nacrene City',zone:16,regional:[[0,19,18]]},{name:'Pinwheel Forest',zone:154,regional:[[0,18,18]]},{name:'Pinwheel Forest',zone:155,regional:[]}],
  matrices:{0:[{x:19,y:18},{x:18,y:18}]},stitchedImages:{'0_19_18':'synthetic.png','0_18_18':'synthetic.png'},interiorArtwork:{zones:{155:Object.fromEntries(Array.from({length:12},(_,i)=>[i%4+'_'+Math.floor(i/4),{path:'synthetic.png'}]))}},
  candidateNavigation:{cells:{'0_19_18':{zone:16,model:16,status:'mesh-supported candidate'},'0_18_18':{zone:154,model:154,status:'mesh-supported candidate'}},
   models:{16:model(Array.from({length:24},(_,i)=>[i,6]).concat([[23,7],[23,8]])),154:model([[31,6],[30,6],[29,6],[28,6]])},seams:[['0_19_18',192,'0_18_18',223]]},
  nativeEntities:{zones:{16:['16:interactable:4'],154:['154:interactable:1'],155:['155:actor:5','155:actor:24','155:actor:25']},records:{
   '16:interactable:4':{kind:'interactable',id:4,script:8040,anchor:[19,18,24,8],conditional:false},
   '154:interactable:1':{kind:'interactable',id:1,script:8041,anchor:[18,18,27,6],conditional:false},
   '155:actor:5':{kind:'actor',id:5,script:20,sprite:98,anchor:[0,1,23,21],conditional:true},
   '155:actor:24':{kind:'actor',id:24,script:16,sprite:98,anchor:[1,2,28,10],conditional:true},
   '155:actor:25':{kind:'actor',id:25,script:18,sprite:99,anchor:[1,2,13,10],conditional:true}
  }},nativeWarps:{records:{}}
 };
}
async function generatedFixture(change){
 const d=rawFixture();change?.(d);
 const raw=Buffer.from('const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);');
 return buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest:{'synthetic.png':0}});
}
module.exports={generatedFixture,rawFixture};
