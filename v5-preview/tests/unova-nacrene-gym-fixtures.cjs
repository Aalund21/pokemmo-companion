'use strict';
// Synthetic terrain and middle/stair coordinates, not actual game maps.
// Existing reviewed museum door coordinates and original actor identities
// are retained exactly; fabricated middle door keys 99 are test-only.
const {deflateRawSync}=require('node:zlib'),{buildCatalog}=require('../beta-map-catalog.cjs');
function rawFixture(){
 const points={},edges=[];for(let y=5;y<=9;y++){points[y*32+5]=0;if(y>5)edges.push([(y-1)*32+5,y*32+5]);}
 const d={
  zoneDirectory:[{name:'Nacrene City',zone:16,regional:[[0,19,18],[0,20,18]]},...[17,18,19].map(zone=>({name:'Nacrene City',zone,regional:[]}))],
  matrices:{0:[{x:19,y:18},{x:20,y:18}]},stitchedImages:{'0_19_18':'synthetic.png','0_20_18':'synthetic.png'},
  interiorArtwork:{zones:Object.fromEntries([17,18,19].map(z=>[z,{'0_0':{path:'synthetic.png'}}]))},
  interiorNavigation:{zones:{19:{cells:{'0_0':19}}},models:{19:{points,edges}},seams:[]},
  nativeEntities:{zones:{17:['17:actor:10'],18:['18:actor:1'],19:['19:actor:0']},records:{
   '17:actor:10':{kind:'actor',id:10,script:10280,sprite:76,anchor:[0,0,15,25],conditional:false},
   '18:actor:1':{kind:'actor',id:1,script:4,sprite:187,anchor:[0,0,11,26],conditional:false},
   '19:actor:0':{kind:'actor',id:0,script:2,sprite:86,anchor:[0,0,5,10],conditional:false}
  }},
  nativeWarps:{records:{
   '16:11':{zone:16,id:11,target_zone:17,target_warp:0,anchor:[20,18,4,5],width:1,height:1,conditional:false,reciprocal:true,matrix:'0'},
   '17:0':{zone:17,id:0,target_zone:16,target_warp:11,anchor:[0,0,11,28],width:3,height:1,conditional:false,reciprocal:true},
   '17:99':{zone:17,id:99,target_zone:18,target_warp:99,anchor:[0,0,15,1],width:1,height:1,conditional:false,reciprocal:true},
   '18:99':{zone:18,id:99,target_zone:17,target_warp:99,anchor:[0,0,15,30],width:1,height:1,conditional:false,reciprocal:true},
   '18:1':{zone:18,id:1,target_zone:19,target_warp:0,anchor:[0,0,5,12],width:1,height:1,conditional:false,reciprocal:true},
   '19:0':{zone:19,id:0,target_zone:18,target_warp:1,anchor:[0,0,5,4],width:1,height:1,conditional:false,reciprocal:true}
  }}
 };
 return d;
}
async function generatedFixture(change){
 const d=rawFixture();change?.(d);const raw=Buffer.from('const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);');
 return buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest:{'synthetic.png':0}});
}
module.exports={rawFixture,generatedFixture};
