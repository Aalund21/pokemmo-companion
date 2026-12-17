const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const T=require('../v5-tile-path.js'),A=require('../v5-atlas.js'),R=require('../v5-route-tools.js');
const routeFactory=require('../v5-atlas-route-view.js'),referenceFactory=require('../v5-atlas-reference-view.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const details=(label,body,id)=>'<details id="'+id+'"><summary>'+label+'</summary>'+body+'</details>';
const fixture=()=>{
 const g={...T.create(3,1),cells:['walk','walk','grass'],start:{col:0,row:0},end:{col:2,row:0}},m={id:'area',title:'Synthetic',region:'Kanto',tileGrid:g};
 const route=T.find(g),u={zoom:100,layers:{},mode:'marker'},maps=[m];let active=null,visit=null,alternative=null;
 const deps={T,A,esc,details,fA:(k,b,l)=>'<form data-atlas-form="'+k+'">'+b+'<button>'+l+'</button></form>',grid:String,field:(...x)=>esc(x.join('|')),select:(...x)=>esc(JSON.stringify(x)),timeText:String,currentAlternatives:()=>alternative,gridMaps:()=>maps,mapLabel:m=>m.title,farmTargets:()=>[],activeAtlasRoute:()=>active,currentMobileVisit:()=>visit,manualNav:()=>({position:null,destination:null}),getMaps:()=>maps,routeTargetAvailable:()=>false,prefs:()=>u,getRouteTools:()=>R};
 return {m,route,u,deps,setActive:r=>active=r,setVisit:q=>visit=q,setAlternative:r=>alternative=r};
};
test('tile route views preserve visibility, local directions, alternative status and current mobile state',()=>{
 const {m,route,u,deps,setActive,setVisit,setAlternative}=fixture(),v=routeFactory(deps);
 a.match(v.directionList(route),/East 2 tiles/);
 a.match(v.tileControls(m,u,route,0),/data-atlas-form="tileGrid"/);
 a.match(v.tileOverlay(m,u,route,0),/stroke="#00ffff"/);
 a.equal(v.tileOverlay(m,{layers:{Tiles:false}},route,0),'');
 a.doesNotMatch(v.tileOverlay(m,{mode:'inspect-tile',layers:{}},route,0),/stroke="#bbb"/);
 a.match(v.tileOverlay(m,{mode:'inspect-tile',imageTileGrid:true,layers:{}},route,0),/stroke="#bbb"/);
 a.equal(v.alternativeOverlay(m,u,0),'');
 setAlternative({status:'Compare',available:[{available:true,points:route.steps,missing:[],requirements:[]}],locked:[]});
 a.match(v.alternativeOverlay(m,u,0),/stroke="#00e5ff"/);
 a.match(v.alternativePanel(m,u,0),/Available \(1\)/);
 a.equal(v.alternativeOverlay(m,{layers:{'Alternate routes':false}},0),'');
 a.match(v.mobileRouteControls(m),/No active cross-map route/);
 setVisit({index:0,total:1,current:{mapId:m.id,area:m.title,start:0,end:2,points:route.steps}});
 setActive({...route,segments:[{mapId:m.id,points:route.steps}]});
 a.match(v.mobileRouteControls(m),/Route visit 1 \/ 1/);
 a.match(v.tileOverlay(m,u,route,0),/stroke="#ff9d00"/);
 a.match(v.focusedRoutePanel(m,route,0),/Cross-map or objective path/);
 a.match(v.manualNavigationPanel(m),/Confirm my position/);
});
test('reference panels escape untrusted labels, reject unsafe links and retain advisory wording',()=>{
 const v=referenceFactory({esc,details,L:(url,label)=>esc(url)+' '+label,getHMReference:()=>({list:()=>[],sources:{}})});
 a.equal(v.externalAreaMapReference({map:{status:'external-reference-only',url:'http://example.com'}}),'');
 a.equal(v.externalAreaMapReference({map:{status:'external-reference-only',url:'https://user@example.com'}}),'');
 a.match(v.externalAreaMapReference({map:{status:'external-reference-only',url:'https://example.com/map'}}),/tile coverage not verified/);
 a.match(v.referenceMapLandmarks({items:[{name:'<unsafe>',kind:'hidden'}]}),/&lt;unsafe>/);
 a.match(v.referenceMapStory({id:'x'},[{id:'step',areaId:'x',area:'Test',note:'<unsafe>',previous:[]}]),/not verified tile directions/);
 a.match(v.hmReferencePanel('Kanto'),/not verified game rules/);
});
test('browser factories load before atlas controller and return identical renderers',()=>{
 const html=read('index.html'),at=html.indexOf('src="v5-atlas-ui.js"'),context=vm.createContext({URL});
 for(const [file,name,node] of [['v5-atlas-route-view.js','V5AtlasRouteView',routeFactory],['v5-atlas-reference-view.js','V5AtlasReferenceView',referenceFactory]]){
  const pos=html.indexOf('src="'+file+'"');a.ok(pos>=0&&pos<at,file);
  const browser=vm.runInContext(read(file)+'\n'+name+';',context);
  const {deps,m,route,u}=fixture(),args={...deps,L:(u,l)=>u+l,getHMReference:()=>({list:()=>[],sources:{}})},b=browser(args),n=node(args);
  a.deepEqual(Array.from(Object.keys(b)),Object.keys(n));
  if(file.includes('route-view')){for(const k of ['tileControls','tileOverlay'])a.equal(b[k](m,u,route,0),n[k](m,u,route,0),k);a.equal(b.alternativePanel(m,u,0),n.alternativePanel(m,u,0));a.equal(b.focusedRoutePanel(m,route,0),n.focusedRoutePanel(m,route,0));}
  else a.equal(b.referenceMapLandmarks({items:[{name:'Gift'}]}),n.referenceMapLandmarks({items:[{name:'Gift'}]}));
 }
});
