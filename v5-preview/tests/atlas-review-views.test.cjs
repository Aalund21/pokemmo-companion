const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const A=require('../v5-atlas.js'),T=require('../v5-tile-path.js'),recognition=require('../v5-recognition.js'),link=require('../v5-private-atlas-link.js');
const terrain=require('../v5-atlas-terrain-view.js'),calibration=require('../v5-atlas-calibration-view.js'),reconstruction=require('../v5-atlas-reconstruction-view.js');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8'),esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),panel=(t,b)=>t+b;
function fixture(){
 const m={id:'m',owner:'local',region:'Unova',title:'Synthetic',width:16,height:16,tileGrid:{...T.create(2,2),revision:'r1'},markers:[],path:[],reconstruction:{patches:[]}};
 const review={status:'Review needed',total:4,counts:{fullyObserved:2,classified:1,readyForTerrainReview:1,partial:1,missing:1,classifiedIncomplete:0},windows:[{top:0,bottom:0,left:0,right:0,ready:1,missing:0,partial:0,classifiedIncomplete:0}],spans:[{row:0,left:0,right:0,state:'Terrain review needed'}]};
 const scan={templates:2,counts:{candidate:1,ambiguous:0,noMatch:0,known:1,insufficient:0},skippedExamples:0,classes:['walk'],candidates:[{col:0,row:0,label:'walk',distance:.1}],conflicts:[]};
 const tr={scan,source:'local',selected:[0],page:0};let currentReview=review,currentTerrain=tr,currentPreview={cols:2,rows:2,tileWidth:8,tileHeight:8},window=null,privateState={profile:'local'},pack=null;
 const api={...A,reconstructionCaptureWindows:()=>[],visualGridCandidates:()=>[{cols:2,rows:2,pixels:8}],validateVisualCalibration:()=>null,visualLandmarks:()=>[],anvilleObliquePanel:()=>false,visualCoverage:()=>({notice:'Coverage',regions:[],rows:[],stale:[]}),visualPackPlan:()=>[]};
 const deps={A:api,T,esc,details:panel,fA:(k,b,l)=>'<form data-atlas-form="'+k+'">'+b+l+'</form>',grid:String,field:(...x)=>esc(x.join('|')),select:(...x)=>esc(JSON.stringify(x)),atlasPageButtons:()=>'',getMaps:()=>[m],getRecognition:()=>recognition,terrainExamples:()=>[],visualTerrain:T.types.filter(x=>x!=='unknown'),currentTerrainReview:()=>currentTerrain,currentWindow:()=>window,patterns:()=>[],getPrivateState:()=>privateState,getPrivateLink:()=>link,privateReviewRows:()=>[],timeText:String,routeRefs:()=>[],getAnvilleSurvey:()=>({alignmentPanel:()=>''}),anvilleImage:()=>'',currentGridPreview:()=>currentPreview,currentVisualPack:()=>pack,getProfile:()=>privateState.profile,visualCoveragePrefs:()=>({region:'',query:'',filter:'all',page:0}),getRegions:()=>['Unova'],reconstructionInventory:()=>({rows:[]}),reconstructionInventoryPrefs:()=>({region:'',query:'',filter:'all',page:0}),currentSourceBatch:()=>null,mapLabel:m=>m.title,reconstructionReview:()=>currentReview,patchSources:()=>[],currentPatchPreview:()=>null,currentAlignment:()=>null,expansionReviewPrefs:()=>({}),expansionConnectionPrefs:()=>({page:0}),expansionZonePrefs:()=>({page:0}),expansionPlotPrefs:()=>({page:0}),getLinks:()=>[],encounterData:()=>new Map(),farmData:()=>({plots:[]}),getPlotReview:()=>null,reconstructionPrefs:()=>({page:0})};
 return {m,review,tr,deps,setReview:r=>currentReview=r,setTerrain:r=>currentTerrain=r,setPreview:p=>currentPreview=p,setWindow:w=>window=w,setPrivate:p=>privateState=p,setPack:p=>pack=p};
}
test('terrain review remains a candidate overlay with explicit apply confirmation',()=>{
 const {m,tr,deps,setTerrain,setWindow}=fixture(),v=terrain(deps),before=JSON.stringify(m);
 a.match(v.terrainReviewPanel(tr),/Individually verified/);
 a.match(v.terrainSuggestionOverlay(m,{}),/#4b91e2/);
 a.equal(v.terrainSuggestionOverlay(m,{mobileFocus:true}),'');
 a.equal(v.terrainSuggestionOverlay(m,{layers:{'Terrain suggestions':false}}),'');
 a.match(v.visualPanel(m),/suggestions never affect routing until individually reviewed/);
 setWindow({left:0,top:0,right:1,bottom:1});a.match(v.visualPanel(m),/Right column\|2/);
 setTerrain(null);a.equal(v.terrainSuggestionOverlay(m,{}),'');
 a.match(v.terrainBatch(m),/Reviewed entire rectangle/);
 a.match(v.patternPanel(m),/Unknown source tiles never overwrite/);
 a.match(v.terrainExamplePanel(m),/Save example/);
 a.equal(JSON.stringify(m),before);
});
test('calibration preview protects existing grids and private profile binding',()=>{
 const {m,deps,setPreview,setPrivate}=fixture(),v=calibration(deps),source={...m,tileGrid:null,visualReference:{}};
 a.match(v.visualGridPanel(source),/Create unknown tile grid/);
 a.match(v.visualGridOverlay(source),/#00e5ff/);
 a.equal(v.visualGridOverlay(m),'');
 a.match(v.visualGridPanel({...m,visualReference:{}}),/Existing grid is protected/);
 setPreview(null);a.equal(v.visualGridOverlay(source),'');
 a.doesNotMatch(v.visualGridPanel(source),/Create unknown tile grid/);
 a.match(v.visualPackPanel(),/Nothing is uploaded/);
 a.match(v.privateReviewPanel(),/No navigation or verified markers are created/);
 setPrivate({profile:'local',privateReviewDraft:{owner:'other'},privateReviewBinding:{owner:'other'}});
 a.equal(v.privateReviewOverlay(source,{layers:{'Private reconstruction':true}}),'');
 a.doesNotMatch(v.privateReviewPanel(),/ready to import/);
 a.match(v.visualCoveragePanel(),/Regional visual map source and import queue/);
});
test('reconstruction coverage is advisory and current draft selection stays live',()=>{
 const {m,deps,setReview,setWindow}=fixture(),v=reconstruction(deps),before=JSON.stringify(m);
 a.match(v.reconstructionQueue(m),/image coverage does not establish collision or movement/);
 a.match(v.reconstructionPatchPanel(m),/Import a second calibrated reconstruction/);
 a.equal(v.reconstructionOverlay(m,{}),'');
 const u={layers:{'Reconstruction coverage':true}};
 a.match(v.reconstructionOverlay(m,u),/#4b91e2/);
 setWindow({left:0,top:0,right:0,bottom:0});
 a.match(v.reconstructionOverlay(m,u),/#ff9d00/);
 a.equal(v.reconstructionOverlay(m,{...u,mobileFocus:true}),'');
 setReview({status:'Stale calibration',counts:null});
 a.match(v.reconstructionQueue(m),/Stale calibration/);a.equal(v.reconstructionOverlay(m,u),'');
 a.equal(v.reconstructionPatchPanel(m),'');
 for(const k of ['expansionAnnotationPanel','expansionConnectionPanel','expansionPathPanel','expansionZonePanel','expansionPlotPanel'])a.equal(v[k](m),'');
 a.equal(JSON.stringify(m),before);
});
test('three browser review factories load before controller and match Node markup',()=>{
 const html=read('index.html'),at=html.indexOf('src="v5-atlas-ui.js"'),ctx=vm.createContext({}),{m,tr,deps}=fixture();
 for(const [file,name,factory,methods] of [['v5-atlas-terrain-view.js','V5AtlasTerrainView',terrain,{terrainReviewPanel:[tr],terrainSuggestionOverlay:[m,{}],visualPanel:[m],patternPanel:[m],terrainBatch:[m],terrainExamplePanel:[m]}],['v5-atlas-calibration-view.js','V5AtlasCalibrationView',calibration,{visualGridPanel:[{...m,visualReference:{}}],visualGridOverlay:[m],visualPackPanel:[],privateReviewPanel:[],visualCoveragePanel:[],visualLandmarkPanel:[m]}],['v5-atlas-reconstruction-view.js','V5AtlasReconstructionView',reconstruction,{reconstructionQueue:[m],reconstructionPatchPanel:[m],reconstructionOverlay:[m,{layers:{'Reconstruction coverage':true}}],reconstructionInventoryPanel:[]}]]) {
  const pos=html.indexOf('src="'+file+'"');a.ok(pos>=0&&pos<at,file);
  const b=vm.runInContext(read(file)+'\n'+name+';',ctx)(deps),n=factory(deps);a.deepEqual(Array.from(Object.keys(b)),Object.keys(n));
  for(const [k,args] of Object.entries(methods))a.equal(b[k](...args),n[k](...args),k);
 }
});
