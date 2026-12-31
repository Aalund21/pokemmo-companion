'use strict';
const R=require('../v5-guide-arrival-references.js'),{referenceWalks}=require('../beta-map-catalog.cjs');
const cells=(w,h)=>Array.from({length:w*h},(_,i)=>({x:i%w,y:Math.floor(i/w),id:0,size:1}));
function fixture(){
 const areas=[];
 for(const spec of R.unovaGates){
  const views=new Map();
  for(const [name,zone,matrix,key,x,y] of spec){
   if(!views.has(name)){
    const w=name==='Route 2'||name==='Nacrene City'?2:1,h=name==='Route 2'||name==='Route 3'?2:1;
    const view={kind:'native',zone,...(matrix===null?{}:{matrix}),label:matrix===null?'Gate room':'Outdoor map',w,h,cells:cells(w,h).filter(c=>name!=='Route 2'||c.x!==1||c.y!==1),markers:[]};
    views.set(name,view);areas.push({name,views:[view]});
   }
   const dest=spec[spec.findIndex(r=>r[3]===key)^1],v=views.get(name);
   v.markers.push({key,type:'warp',label:'Gate doorway',x:x/32,y:y/32,footprint:[1,3],arrivalKey:dest[3],destination:{name:dest[0],zone:dest[1],matrix:dest[2],arrival:[dest[4]/32,dest[5]/32]}});
  }
  const v=views.get(spec[1][0]),points={},edges=[];
  // Synthetic connected corridor one row above each 1x3 doorway.
  for(let x=1;x<=15;x++){const i=3*32+x;points[i]=0;if(x>1)edges.push([i-1,i]);}
  const mesh={interiorNavigation:{zones:{[v.zone]:{cells:{'0_0':1}}},models:{1:{points,edges}}}};
  v.referenceWalks=referenceWalks(mesh,{...v,origin:[0,0]},new Set([spec[1][3],spec[2][3]]),[[spec[1][3],spec[2][3]]]);
 }
 return {version:'v122',regional:[{matrix:'0',season:'Standard',cells:[{x:0,y:0,id:0,size:1,name:'Accumula Town'}],labels:[{name:'Accumula Town',x:.5,y:.5}]}],areas};
}
module.exports={fixture};
async function generatedFixture(withDeparture=false){
 const {buildCatalog}=require('../beta-map-catalog.cjs'),{deflateRawSync}=require('node:zlib');
 const d={zoneDirectory:[],matrices:{0:[]},stitchedImages:{},interiorArtwork:{zones:{}},interiorNavigation:{zones:{},models:{}},candidateNavigation:{cells:{},models:{},seams:[]},nativeWarps:{records:{}},nativeEntities:{zones:{319:['319:actor:9']},records:{'319:actor:9':{kind:'actor',id:9,script:7268,sprite:210,anchor:[23,20,12,1],conditional:false}}}};
 const origins={397:[2,2],319:[23,19],321:withDeparture?[21,17]:[5,5],16:[9,9]};
 if(withDeparture){
  d.nativeEntities.zones[321]=['321:actor:31'];
  d.nativeEntities.records['321:actor:31']={kind:'actor',id:31,script:7264,sprite:110,anchor:[21,18,20,23],conditional:false};
 }
 function model(points){
  const nodes={},edges=[];points.forEach(([x,y],i)=>{let n=x+y*32;nodes[n]=0;if(i){let [a,b]=points[i-1];edges.push([a+b*32,n]);}});return {points:nodes,edges};
 }
 for(const spec of R.unovaGates){
  for(const [name,zone,matrix,key,x,y] of spec){
   if(!d.zoneDirectory.some(z=>z.zone===zone)){
    const v=fixture().areas.find(a=>a.name===name).views[0],origin=origins[zone]||[0,0],regional=[];
    for(const cell of v.cells){
     const cx=origin[0]+cell.x,cy=origin[1]+cell.y;
     if(matrix!==null){regional.push([0,cx,cy]);d.matrices[0].push({x:cx,y:cy});d.stitchedImages['0_'+cx+'_'+cy]='synthetic.png';}
     else (d.interiorArtwork.zones[zone]??={})[cx+'_'+cy]={path:'synthetic.png'};
    }
    d.zoneDirectory.push({name,zone,regional});
   }
   const i=spec.findIndex(r=>r[3]===key),other=spec[i^1],o=origins[zone]||[0,0],tx=x-.5,ty=y-.5;
   d.nativeWarps.records[key]={zone,id:Number(key.split(':')[1]),target_zone:other[1],target_warp:Number(other[3].split(':')[1]),anchor:[o[0]+Math.floor(tx/32),o[1]+Math.floor(ty/32),tx%32,ty%32],width:1,height:3,reciprocal:true,...(matrix!==null?{matrix}:{})};
  }
  const zone=spec[1][1];d.interiorNavigation.zones[zone]={cells:{'0_0':zone}};d.interiorNavigation.models[zone]=model(Array.from({length:15},(_,i)=>[i+1,3]));
 }
 const pts=[];for(let x=24;x>=12;x--)pts.push([x,7]);for(let y=6;y>=2;y--)pts.push([12,y]);
 d.candidateNavigation.cells['0_23_20']={zone:319,model:319,status:'mesh-supported candidate'};d.candidateNavigation.models[319]=model(pts);
 if(withDeparture){
  d.candidateNavigation.cells['0_21_18']={zone:321,model:321,status:'mesh-supported candidate'};
  d.candidateNavigation.models[321]=model(Array.from({length:14},(_,i)=>[7+i,22]));
 }
 const raw=Buffer.from('const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);');
 return buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest:{'synthetic.png':0}});
}
module.exports.generatedFixture=generatedFixture;
