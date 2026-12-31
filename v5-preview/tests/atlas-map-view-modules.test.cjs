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

test('farm renderers share route presentation while reading current private profile and results',()=>{
 const P=require('../v5-plot-review.js'),{deps}=fixture(),m={id:'farm',title:'Farm <one>',region:'Unova',tileGrid:{cols:10,rows:6,revision:'r',start:{col:0,row:0},end:{col:0,row:5}}};
 let i=0,profile='player-a',recognition=true,bedResult=null,playResult=null;
 const plots=P.patchPlots([],{region:'Unova',location:'Farm <one>',patch:'Bed A',rows:2,columns:6,confirmed:true},()=>String(++i)).plots;
 const data={plots,observations:[]},maps=[m],key=P.compactBeds(plots,'Unova')[0].key;
 m.plotLinks=P.mapCompactBed(m,{key,col:1,row:1,along:'east',across:'south',spacing:1,rowSpacing:1,confirmed:true},plots);
 Object.assign(deps,{gridMaps:()=>maps,farmData:()=>data,farmTargets:()=>P.mappedPlots(maps,data.plots,data.observations),getPlotReview:()=>P,hasRecognition:()=>recognition,getProfile:()=>profile,getBedVisualResult:()=>bedResult,getFarmPlayResult:()=>playResult});
 const n=routeFactory(deps),browser=vm.runInContext(read('v5-atlas-route-view.js')+'\nV5AtlasRouteView;',vm.createContext({}))(deps);
 const panels=['bedVisualPanel','farmBedPanel','farmRowPanel','multiFarmPanel','farmMapPanel'];
 const parity=()=>{for(const k of panels)a.equal(browser[k](m),n[k](m),k)};
 parity();
 a.match(n.farmBedPanel(m),/data-atlas-form="farmBed"/);
 a.match(n.farmRowPanel(m),/data-atlas-form="farmRow"/);
 a.match(n.multiFarmPanel(),/data-atlas-form="multiFarm"/);
 a.match(n.farmMapPanel(m),/12 valid mapped plots/);
 a.match(n.farmMapPanel(m),/data-atlas-form="farmLink"/);
 a.match(n.bedVisualPanel(m),/data-atlas-form="bedVisual"/);
 recognition=false;a.equal(n.bedVisualPanel(m),'');parity();recognition=true;
 bedResult={map:m,owner:profile,result:{total:1,counts:{soil:12,other:11,uncertain:0},candidates:[{col:0,row:1,along:'east',across:'south',meanDistance:0.1}]}};
 a.match(n.bedVisualPanel(m),/data-bed-visual-draft="0"/);
 a.doesNotMatch(n.bedVisualPanel({...m}),/data-bed-visual-draft/);
 const result={status:'Complete',omitted:[],legs:[{label:'Stop <one>',steps:3}],segments:[{mapId:m.id}]},estimate={visits:12,seconds:60,moves:3,complete:true};
 playResult={owner:profile,farm:true,multi:false,result,estimate};parity();
 a.match(n.farmMapPanel(m),/data-farm-visit-copy/);
 a.match(n.farmMapPanel(m),/Stop &lt;one>/);
 a.doesNotMatch(n.multiFarmPanel(),/data-farm-visit-copy/);
 playResult={...playResult,multi:true};parity();
 a.match(n.multiFarmPanel(),/data-farm-visit-copy/);a.doesNotMatch(n.farmMapPanel(m),/data-farm-visit-copy/);
 profile='player-b';parity();
 a.doesNotMatch(n.bedVisualPanel(m),/data-bed-visual-draft/);
 a.doesNotMatch(n.multiFarmPanel(),/data-farm-visit-copy/);
 a.doesNotMatch(n.farmMapPanel(m),/data-farm-visit-copy/);
 const previous=JSON.stringify(data);
 for(const k of panels)n[k](m);
 a.equal(JSON.stringify(data),previous);
 data.plots=[];parity();
 a.equal(n.farmBedPanel(m),'');a.equal(n.farmRowPanel(m),'');a.equal(n.multiFarmPanel(),'');
 a.match(n.farmMapPanel(m),/No registered plots in this region/);
});
test('farm view extraction preserves existing startup asset and controller wiring',()=>{
 const html=read('index.html'),controller=read('v5-atlas-ui.js'),routeView=read('v5-atlas-route-view.js');
 a.equal((html.match(/src="v5-atlas-route-view.js"/g)||[]).length,1);
 for(const k of ['bedVisualPanel','farmBedPanel','farmRowPanel','multiFarmPanel','farmMapPanel']){
  a.doesNotMatch(controller,new RegExp('function '+k+'\\('));
  a.match(routeView,new RegExp('function '+k+'\\('));
  a.match(controller,new RegExp(k+'[,}]'));
 }
 for(const k of ['getBedVisualResult:()=>bedVisualResult','getFarmPlayResult:()=>playResult','getProfile:()=>state.current'])a.ok(controller.includes(k));
});
