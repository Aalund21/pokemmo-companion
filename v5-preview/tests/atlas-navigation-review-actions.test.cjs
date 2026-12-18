const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),T=require('../v5-tile-path.js'),R=require('../v5-route-tools.js'),Review=require('../v5-atlas-review-actions.js'),Nav=require('../v5-atlas-navigation-actions.js');
const run=(api,k,f,u={},name='a')=>api.run(k,{name,u,f});
function navFixture(){
 const m=(id,floor)=>({id,owner:'a',region:'Unova',title:'Synthetic',floor,tileGrid:{...T.create(2,1),revision:id,cells:['walk','walk'],start:{col:0,row:0},end:{col:0,row:0},portals:[{col:0,row:0,kind:'Stairs',label:'Stairs'}]}}),a=m('a','1F'),b=m('b','2F'),rows=[a,b],z={links:[]},stored=[],events=[];let selected=a,result,alternatives,confirm=false,signature='one';
 const api=Nav({T,getRouteTools:()=>R,getRouteAlternatives:()=>({crossMaps:()=>({available:[{status:'fixture'}],locked:[]})}),gridMaps:()=>rows,walkthroughReady:()=>[],walkthroughSignature:()=>signature,routeRefs:()=>[],getMaps:()=>rows,cross:()=>z,routeChecks:()=>({}),accessForRoute:()=>[],setWalkthroughAudit:x=>events.push(x),rerender:()=>events.push('render'),getTransitions:()=>[],setCrossResult:x=>{result=x},clearPlayResult:()=>events.push('clearPlay'),save:()=>events.push('save'),selected:()=>selected,setThroughResult:x=>events.push(x),crossAlternativeContext:()=>({}),crossAlternativeSignature:()=>signature,setCrossAlternatives:x=>{alternatives=x},getCrossAlternatives:()=>alternatives,accessRequirements:()=>['Surf'],uid:()=> 'new-revision',confirmReplace:()=>confirm,store:async x=>stored.push(x)});
 const from=JSON.stringify({mapId:'a',col:0,row:0}),to=JSON.stringify({mapId:'b',col:0,row:0});
 return {api,a,b,z,stored,events,from,to,result:()=>result,alternatives:()=>alternatives,confirm:()=>{confirm=true},setSignature:x=>{signature=x}};
}
test('reviewed passages remain directed and reject duplicate links or unconfirmed evidence',async()=>{
 const x=navFixture(),f={from:x.from,to:x.to,requires:'',type:'Stairs up',source:'synthetic',note:'Walk up steps',first:'1',last:'2',confirmed:true,stateIndependent:true};
 await assert.rejects(run(x.api,'reviewedPassage',{...f,stateIndependent:false}));assert.equal(x.z.links.length,0);
 assert.equal(await run(x.api,'reviewedPassage',f),false);assert.equal(x.z.links.length,1);
 assert.deepEqual([x.z.links[0].from.mapId,x.z.links[0].to.mapId],['a','b']);await assert.rejects(run(x.api,'reviewedPassage',f),/duplicate directed pair/);assert.equal(x.z.links.length,1);
 const u={};assert.equal(await run(x.api,'crossFind',{from:'a',to:'b'},u),true);assert.equal(x.result().owner,'a');assert.equal(x.result().result.status,'Connected');
 await run(x.api,'crossFind',{from:'b',to:'a'},u);assert.notEqual(x.result().result.status,'Connected');
});
test('generic links and grid actions retain reverse opt-in, validation and user confirmation',async()=>{
 const x=navFixture();await assert.rejects(run(x.api,'crossLink',{from:x.from,to:x.to,kind:'Ledge jump',requires:'',reverse:true}),/reverse special crossing separately/);
 assert.equal(await run(x.api,'crossLink',{from:x.from,to:x.to,requires:'',reverse:true}),true);assert.equal(x.z.links.length,2);
 assert.equal(await run(x.api,'tileGrid',{cols:4,rows:2}),false);assert.equal(x.stored.length,0);x.confirm();await run(x.api,'tileGrid',{cols:4,rows:2});assert.equal(x.stored[0].tileGrid.revision,'new-revision');assert.equal(x.a.tileGrid.revision,'a');
 const u={};await run(x.api,'tileEdit',{tileMode:'walk',tileLabel:'test',surf:true},u);assert.equal(u.mode,'tile');assert.equal(u.surf,true);await run(x.api,'trainerEdit',{trainerName:'Test',facing:'east',range:'3'},u);assert.equal(u.range,3);await run(x.api,'trainerAvoid',{avoid:true},u);assert.equal(u.avoidTrainers,true);await run(x.api,'encounterAvoid',{avoidEncounters:true},u);assert.equal(u.avoidEncounters,true);
});
test('route alternatives are scoped to the current maps and signature',async()=>{
 const x=navFixture();await run(x.api,'crossFind',{from:'a',to:'b'});assert.equal(await run(x.api,'crossCompare',{}),false);assert.equal(x.alternatives().owner,'a');
 await assert.rejects(run(x.api,'crossAlternativeUse',{index:0},{},'b'),/Recalculate/);const u={};assert.equal(await run(x.api,'crossAlternativeUse',{index:0},u),false);assert.equal(x.result().alternativeSignature,'one');assert.equal(u.layers.Tiles,true);
 x.setSignature('two');await assert.rejects(run(x.api,'crossAlternativeUse',{index:0}),/Recalculate/);
});
function reviewFixture(){
 const base={id:'base',owner:'a',visualReference:{}},source={id:'source',owner:'a'},rows=[base,source],stored=[],events=[],coverage={};let current='a',selected=base,draft,alignment,patch,batch,stale=false,failDecode=false;
 const A={reconstructionAlignments:()=>({ok:true}),reconstructionSourceRank:x=>x,reconstructionPatch:(a,b,bp,sp,input)=>input,reconstructionExpansion:(a,b,bp,sp,input)=>input,visualGridPreview:(m,input)=>input,applyVisualGrid:(m,p,input)=>({...m,preview:p,revision:input.revision}),atlasCapacity:()=>events.push('capacity'),applyVisualLandmark:(m,r,input)=>({...m,landmark:input})};
 const api=Review({A,T,selected:()=>selected,patchSources:()=>[source],decodePatchMap:async m=>{if(m===source&&stale)current='b';if(m===source&&failDecode)throw Error('bad decode');return []},getProfile:()=>current,getMaps:()=>rows,setSourceBatch:x=>{batch=x},setAlignment:x=>{alignment=x},setPatchPreview:x=>{patch=x},uid:()=> 'rev',rerender:()=>events.push('render'),visualCoveragePrefs:()=>coverage,save:()=>events.push('save'),routeRefs:()=>[],store:async x=>stored.push(x),setGridDraft:x=>{draft=x},getGridDraft:()=>draft,scrollCanvas:()=>events.push('scroll')});
 return {api,base,source,rows,stored,events,coverage,alignment:()=>alignment,patch:()=>patch,batch:()=>batch,draft:()=>draft,replaceMap:()=>{selected={...base}},stale:()=>{stale=true},failDecode:()=>{failDecode=true}};
}
test('reconstruction previews require exact current source/profile after async decoding',async()=>{
 const x=reviewFixture();assert.equal(await run(x.api,'reconstructionAlignment',{sourceId:'source'}),false);assert.equal(x.alignment().source,x.source);
 await assert.rejects(run(x.api,'reconstructionPatchPreview',{sourceId:'source',confirmed:false}),/reviewed matching sections/);
 const f={sourceId:'source',confirmed:true,baseCol:'1',baseRow:'2',sourceCol:'3',sourceRow:'4'};
 await run(x.api,'reconstructionPatchPreview',f);assert.deepEqual([x.patch().result.baseCol,x.patch().result.sourceRow],[0,3]);await run(x.api,'reconstructionPatchPreview',{...f,expand:true});assert.equal(x.patch().result.id,'rev');
 await run(x.api,'reconstructionBatch',{page:0});assert.equal(x.batch().rows.length,1);x.failDecode();await run(x.api,'reconstructionBatch',{page:0});assert.equal(x.batch().rows[0].error,'bad decode');
 const y=reviewFixture();y.stale();await assert.rejects(run(y.api,'reconstructionAlignment',{sourceId:'source'}),/Map or profile changed/);assert.equal(y.alignment(),null);await assert.rejects(run(y.api,'reconstructionBatch',{page:0}),/Map or profile changed/);assert.equal(y.batch(),null);
});
test('visual calibration requires matching preview identity and retains coverage filter and explicit save',async()=>{
 const x=reviewFixture(),u={};await run(x.api,'visualGridCandidate',{size:'[4,3]'},u);assert.deepEqual(x.draft().preview,{cols:4,rows:3});assert.deepEqual(x.events,['render','scroll']);
 await assert.rejects(run(x.api,'visualGridApply',{confirmed:true},u,'b'),/exact source image/);await run(x.api,'visualGridApply',{confirmed:true},u);assert.equal(x.draft(),null);assert.equal(x.stored[0].revision,'rev');assert.equal(u.layers.Tiles,true);
 await run(x.api,'visualGridManual',{cols:'2',rows:'3'},u);x.replaceMap();await assert.rejects(run(x.api,'visualGridApply',{confirmed:true},u),/exact source image/);
 await run(x.api,'visualLandmarkApply',{confirmed:true,col:'1',row:'2'},u);assert.equal(x.stored[1].landmark.row,1);await run(x.api,'visualCoverageFilter',{region:'Unova',query:'farm'});assert.equal(x.coverage.page,0);assert.equal(x.coverage.query,'farm');
});
test('all 24 extracted action names are exclusive and both factories load before the controller',()=>{
 const a=navFixture().api,b=reviewFixture().api,source=fs.readFileSync(__dirname+'/../v5-atlas-ui.js','utf8'),html=fs.readFileSync(__dirname+'/../index.html','utf8');
 for(const k of ['walkthroughReach','recordingPassageConnect','reviewedPassage','sandDrop','surfaceCrossing','reviewedTrajectory','crossLink','throughAudit','crossCompare','crossAlternativeUse','crossFind','encounterAvoid','trainerEdit','trainerAvoid','tileGrid','tileEdit','reconstructionBatch','reconstructionAlignment','reconstructionPatchPreview','visualCoverageFilter','visualLandmarkApply','visualGridCandidate','visualGridManual','visualGridApply']){assert.notEqual(a.handles(k),b.handles(k));assert.equal(source.includes("else if(k==='"+k+"'"),false)}
 for(const file of ['v5-atlas-review-actions.js','v5-atlas-navigation-actions.js'])assert.ok(html.indexOf('src="'+file+'"')>=0&&html.indexOf('src="'+file+'"')<html.indexOf('src="v5-atlas-ui.js"'));
 assert.equal(a.handles('constructor')||b.handles('constructor'),false);
});
