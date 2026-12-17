const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const A=require('../v5-atlas.js'),T=require('../v5-tile-path.js'),R=require('../v5-route-tools.js'),markerFactory=require('../v5-atlas-marker-view.js'),encounterFactory=require('../v5-atlas-encounter-view.js');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const panel=(title,body)=>title+body;
function fixture(){
 const species=[{id:1,name:'Sample A',obtainable:true,locations:[{region_name:'Unova',location_name:'Route 3',type:'Grass',min_level:5,max_level:6}]}],idx=A.encounterIndex(species);
 const zone={key:[...idx.keys()][0],label:'Grass <test>',left:0,top:0,right:1,bottom:1,accessCol:0,accessRow:0,revision:'r1'};
 const map={id:'m',title:'Route 3',region:'Unova',tileGrid:{...T.create(2,2),revision:'r1'},encounterZones:[zone],markers:[{kind:'Trainer',label:'Trainer <test>',x:.5,y:.5,routeCheckpoint:'trainer-key'},{kind:'Item',label:'Gift',x:.25,y:.25,routeCheckpoint:'gift-key'}],path:[]};
 const u={layers:{},objectiveMode:'all',zoneDexMode:'all'},links=[{mapId:'m',index:0,valid:true,done:false},{mapId:'m',index:1,valid:true,done:true}],dex={};
 let markerIndices=[0,1],zoneIndices=[0],art=null;
 const deps={A,T,esc,details:panel,card:panel,fA:(k,b,l)=>'<form data-atlas-form="'+k+'">'+b+l+'</form>',grid:String,field:(...v)=>esc(v.join('|')),select:(...v)=>esc(JSON.stringify(v)),atlasPageButtons:()=>'',prefs:()=>u,getMaps:()=>[map],getRegions:()=>['Unova'],getRouteTools:()=>R,linkedObjectives:()=>links,routeRefs:()=>[],localMarkerPrefs:()=>({query:'',kind:'',status:'all',page:0}),markerFilters:()=>({query:'',kind:'',region:'',page:0}),atlasSightings:()=>[],timeText:String,checkpointListPrefs:()=>({query:'',unlinked:false,page:0}),getCheckpointRequest:()=>'',getRouteChecks:()=>({}),accessForRoute:()=>[],mapLabel:m=>m.title,getArtUI:()=>art,selectedMarkerIndices:()=>markerIndices,encounterData:()=>idx,getDex:()=>dex,selectedZoneIndices:()=>zoneIndices,huntPrefs:()=>({query:'',region:'',method:'',horde:'all',season:''})};
 return {map,u,links,dex,deps,setMarkers:x=>markerIndices=x,setZones:x=>zoneIndices=x,setArt:x=>art=x};
}
test('map marker view keeps status, selection and source links distinct',()=>{
 const {map,u,links,deps,setMarkers,setArt}=fixture(),v=markerFactory(deps);
 a.match(v.objectiveOverlay(map,u),/Remaining checklist objective/);
 a.match(v.objectiveOverlay(map,u),/Checklist completed/);
 a.match(v.objectiveOverlay(map,u),/&lt;test>/);
 a.match(v.markerTapPanel(map),/Several markers overlap/);
 a.match(v.markerTapPanel(map),/Open battle reference/);
 a.match(v.markerTapPanel(map),/Open collectible reference/);
 a.match(v.localMarkerPanel(map),/Mark collected/);
 setArt({mapMarkerArtwork:()=>'<i>Artwork</i>',markerFacingControl:()=>'<i>Facing</i>'});
 a.match(v.markerTapPanel(map),/Artwork.*Facing/);
 u.objectiveMode='remaining';a.doesNotMatch(v.objectiveOverlay(map,u),/Checklist completed/);
 links[0].valid=false;a.match(v.markerTapPanel(map),/Checkpoint link needs review/);
 setMarkers([]);a.equal(v.markerTapPanel(map),'');
 a.equal(v.objectiveOverlay(map,{layers:{Trainer:false,Item:false}}),'');
 a.match(v.destinationPanel(),/Search map destinations/);a.equal(v.checkpointSearchPanel(),'');
});
test('encounter view reads current dex and selected zones without mutating them',()=>{
 const {map,u,dex,deps,setZones}=fixture(),v=encounterFactory(deps);
 a.match(v.zoneProgressOverlay(map,u),/#22c55e/);
 a.match(v.zoneProgressPanel(map),/Sample A/);
 a.match(v.zoneProgressPanel(map),/Mark OT caught/);
 a.match(v.zonePanel(map),/Save reviewed encounter zone/);
 a.match(v.huntPanel(),/Pokémon hunting destinations/);
 const before=JSON.stringify(map);a.deepEqual(dex,{});
 dex[1]={ot:true};a.match(v.zoneProgressOverlay(map,u),/#94a3b8/);
 a.match(v.zoneProgressPanel(map),/Undo OT/);u.zoneDexMode='missing';a.equal(v.zoneProgressOverlay(map,u),'');
 a.doesNotMatch(v.zoneProgressPanel(map),/Sample A/);
 setZones([]);u.zoneDexMode='all';a.doesNotMatch(v.zoneProgressPanel(map),/Sample A/);
 a.equal(v.zoneProgressOverlay({...map,tileGrid:{...map.tileGrid,revision:'stale'}},u),'');
 a.equal(JSON.stringify(map),before);a.deepEqual(dex,{1:{ot:true}});
});
test('browser factory order and live callbacks match Node rendering',()=>{
 const html=read('index.html'),at=html.indexOf('src="v5-atlas-ui.js"'),ctx=vm.createContext({}),{map,u,deps}=fixture();
 for(const [file,name,factory,methods] of [['v5-atlas-marker-view.js','V5AtlasMarkerView',markerFactory,['objectiveOverlay','objectiveMapControls','markerTapPanel','localMarkerPanel','destinationPanel','checkpointPanel','checkpointSearchPanel']],['v5-atlas-encounter-view.js','V5AtlasEncounterView',encounterFactory,['zoneProgressOverlay','zoneProgressPanel','huntPanel','zonePanel']]]){
  const pos=html.indexOf('src="'+file+'"');a.ok(pos>=0&&pos<at,file);
  const b=vm.runInContext(read(file)+'\n'+name+';',ctx)(deps),n=factory(deps);
  a.deepEqual(Array.from(Object.keys(b)),Object.keys(n));
  for(const k of methods)a.equal(b[k](map,u),n[k](map,u),k);
 }
});
