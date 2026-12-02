const test=require('node:test'),assert=require('node:assert/strict'),L=require('../v5-preview/v5-private-atlas-link.js'),A=require('../v5-preview/v5-atlas.js'),T=require('../v5-preview/v5-tile-path.js');
function fixture(){
 const ref={routeId:'kanto:test',file:'test.pdf',page:1,object:2,label:'1F',width:32,height:32,confirmed:true};ref.key=JSON.stringify([ref.routeId,ref.file,ref.page,ref.object,ref.label,ref.width,ref.height]);
 const m={id:'m',width:32,height:32,blob:new Blob(['a']),visualReference:ref};
 const panel={width:32,height:32,sha256:'0'.repeat(64),grid:{x:0,y:0,size:16,cols:2,rows:2,labels:['floor','floor','unknown','wall']},landmarks:[]};
 return {m,panel,b:{id:m.id,blob:m.blob,panel}};
}
test('candidate alignment creates only unknown full-image tiles after explicit review',()=>{const {m,panel,b}=fixture();assert.equal(L.calibration(panel).full,true);assert.equal(L.calibration(panel).unknown,1);const p=L.alignment(b,m,A,T);assert.throws(()=>A.applyVisualGrid(m,p,{confirmed:false,note:'review',revision:'1'},T));const next=A.applyVisualGrid(m,p,{confirmed:true,note:'reviewed boundaries',revision:'1'},T);assert.deepEqual(next.tileGrid.cells,Array(4).fill('unknown'));assert.throws(()=>L.alignment(b,next,A,T),/protected/);assert.throws(()=>L.alignment(b,{...m,blob:new Blob(['b'])},A,T),/checksum/);});
test('offset and cropped grids retain exact overlay coordinates but cannot become full-image navigation grids',()=>{const {m,panel,b}=fixture();panel.grid={x:8,y:0,size:16,cols:1,rows:2,labels:['floor','wall']};assert.deepEqual([L.calibration(panel).x,L.calibration(panel).right],[8,8]);assert.deepEqual(L.lines(panel)[0],[250,0,250,1000]);assert.throws(()=>L.alignment(b,m,A,T),/offset/);});
test('review highlights only unknown matching cells with current confirmed grid and no terrain mutations',()=>{const {m,b}=fixture(),p=L.alignment(b,m,A,T),next=A.applyVisualGrid(m,p,{confirmed:true,note:'review',revision:'1'},T);next.tileGrid.cells[1]='blocked';const x=L.candidateSelection(b,next,{left:0,top:0,right:1,bottom:1,label:'floor'},A,T);assert.deepEqual(x.indices,[0]);assert.equal(x.known,1);assert.equal(next.tileGrid.cells[0],'unknown');assert.throws(()=>L.candidateSelection(b,next,{left:0,top:0,right:1,bottom:1,label:'unknown'},A,T));assert.equal(L.reviewable(b,{...next,tileGrid:{...next.tileGrid,revision:'2'}},A,T),null);});

test('private candidate review requires explicit individually checked cells and never overwrites known terrain',()=>{
 const {m,b}=fixture(),p=L.alignment(b,m,A,T),next=A.applyVisualGrid(m,p,{confirmed:true,note:'observed alignment',revision:'1'},T);
 const input={left:0,top:0,right:1,bottom:1,label:'floor'},draft={input,selection:L.candidateSelection(b,next,input,A,T)};
 assert.throws(()=>L.reviewedSelection(b,next,draft,{indices:[0],terrain:'walk',confirmed:false},A,T));
 assert.throws(()=>L.reviewedSelection(b,next,draft,{indices:[2],terrain:'walk',confirmed:true},A,T));
 assert.throws(()=>L.reviewedSelection(b,next,draft,{indices:[0,0],terrain:'walk',confirmed:true},A,T));
 assert.throws(()=>L.reviewedSelection(b,next,draft,{indices:[0],terrain:'unknown',confirmed:true},A,T));
 const updated=L.reviewedSelection(b,next,draft,{indices:[1],terrain:'blocked',confirmed:true},A,T);
 assert.deepEqual(updated.cells,['unknown','blocked','unknown','unknown']);
 assert.deepEqual(next.tileGrid.cells,Array(4).fill('unknown'));
 assert.throws(()=>L.reviewedSelection(b,{...next,tileGrid:updated},draft,{indices:[0],terrain:'walk',confirmed:true},A,T),/changed/);
 assert.throws(()=>L.reviewedSelection(b,{...next,blob:new Blob(['b'])},draft,{indices:[0],terrain:'walk',confirmed:true},A,T));
});

test('offset crop preserves original pixels, translates landmarks and starts entirely unknown',()=>{
 const {m,panel,b}=fixture();Object.assign(m,{owner:'trainer',region:'Kanto',title:'Test',floor:'1F'});
 Object.assign(panel,{region:'Kanto',area:'Test',file:'test.pdf',page:1,object:2});
 panel.grid={x:8,y:0,size:16,cols:1,rows:2,labels:['floor','wall']};panel.landmarks=[{x:8,y:0,kind:'door'},{x:24,y:0,kind:'outside'},{x:23,y:31,kind:'item'}];
 const q=L.cropPlan(b,m,T),blob=new Blob(['crop'],{type:'image/png'}),input={id:'crop',revision:'crop1',confirmed:true,note:'observed boundaries',sha256:'1'.repeat(64)};
 assert.deepEqual(q.bounds,[8,0,16,32]);
 assert.throws(()=>L.cropRecord(b,m,q,{...input,confirmed:false},blob,T));
 assert.throws(()=>L.cropRecord(b,m,{...q,key:'stale'},input,blob,T));
 const next=L.cropRecord(b,m,q,input,blob,T);
 assert.deepEqual(next.tileGrid.cells,['unknown','unknown']);assert.equal(m.tileGrid,undefined);
 assert.deepEqual([next.width,next.height],[16,32]);assert.deepEqual(next.markers,[]);
 const p=L.croppedPanel({panels:[panel]},next);
 assert.deepEqual(p.landmarks,[{x:0,y:0,kind:'door'},{x:15,y:31,kind:'item'}]);
 assert.equal(L.croppedPanel({panels:[panel,panel]},next),null);
 assert.equal(L.croppedPanel({panels:[panel]},{...next,width:17}),null);
 const cb={id:next.id,blob,panel:p},i={left:0,top:0,right:0,bottom:1,label:'floor'},d={input:i,selection:L.candidateSelection(cb,next,i,A,T)};
 assert.deepEqual(L.reviewedSelection(cb,next,d,{indices:[0],terrain:'walk',confirmed:true},A,T).cells,['walk','unknown']);
 assert.equal(L.reviewable(cb,{...next,tileGrid:{...next.tileGrid,revision:'new'}},A,T),null);
});

test('private landmark promotion requires reviewed interaction and retains candidate identity',()=>{
 const {m,panel,b}=fixture();m.markers=[];panel.landmarks=[{x:8,y:8,kind:'door'}];
 const next=A.applyVisualGrid(m,L.alignment(b,m,A,T),{confirmed:true,note:'review',revision:'1'},T);
 const r=L.landmarkRows(b,next,A,T)[0],input={key:r.key,revision:'1',col:1,row:0,kind:'Entrance',label:'Reviewed door',note:'Observed approach',confirmed:true};
 assert.throws(()=>L.promoteLandmark(b,next,input,A,T));
 next.tileGrid.cells[1]='walk';
 assert.throws(()=>L.promoteLandmark(b,next,{...input,confirmed:false},A,T));
 assert.throws(()=>L.promoteLandmark(b,next,{...input,col:1,row:1},A,T));
 assert.throws(()=>L.promoteLandmark(b,next,{...input,kind:'Alpha'},A,T));
 const result=L.promoteLandmark(b,next,input,A,T),p=result.markers[0];
 assert.equal(p.label,'Reviewed door');assert.equal(p.privateLandmark.visualKind,'door');assert.equal(A.visualMarkerEligible(result,p,[],T),true);
 assert.equal(L.landmarkRows(b,result,A,T)[0].status,'Reviewed marker');assert.equal(result.tileGrid.portals.length,0);assert.equal(next.markers.length,0);
 assert.throws(()=>L.promoteLandmark(b,result,input,A,T));
 assert.equal(A.visualMarkerEligible({...result,tileGrid:{...result.tileGrid,revision:'2'}},p,[],T),false);
 assert.equal(A.visualMarkerEligible(result,{...p,x:0},[],T),false);
 result.tileGrid.cells[1]='blocked';assert.equal(A.visualMarkerEligible(result,p,[],T),false);
});

test('terrain evidence saves atomically with selected cells and audits changed terrain and revisions',()=>{
 const {m,b}=fixture(),next=A.applyVisualGrid(m,L.alignment(b,m,A,T),{confirmed:true,note:'review',revision:'1'},T);
 const input={left:0,top:0,right:1,bottom:1,label:'floor'},draft={input,selection:L.candidateSelection(b,next,input,A,T)};
 const evidence={indices:[0],terrain:'walk',confirmed:true,id:'review1',method:'Recording',reference:'Clip A @ 3s',note:'Observed uninterrupted ground movement',recordedAt:100};
 assert.throws(()=>L.recordReviewedTerrain(b,next,draft,{...evidence,note:''},A,T));
 assert.throws(()=>L.recordReviewedTerrain(b,next,draft,{...evidence,reference:''},A,T));
 assert.equal(next.tileGrid.cells[0],'unknown');
 const saved=L.recordReviewedTerrain(b,next,draft,evidence,A,T);
 assert.equal(saved.tileGrid.cells[0],'walk');assert.equal(saved.privateTerrainEvidence[0].reference,'Clip A @ 3s');
 assert.deepEqual(A.privateTerrainAudit(saved,T).active,[0]);
 assert.equal(A.privateTerrainAudit(saved,T).classified,1);
 const changed={...saved,tileGrid:{...saved.tileGrid,cells:['blocked','unknown','unknown','unknown']}};
 assert.deepEqual(A.privateTerrainAudit(changed,T).active,[]);assert.equal(A.privateTerrainAudit(changed,T).stale,1);
 assert.equal(A.privateTerrainAudit({...saved,tileGrid:{...saved.tileGrid,revision:'2'}},T).rows[0].status,'Grid changed');
 assert.throws(()=>A.validatePrivateTerrainEvidence({...saved,privateTerrainEvidence:[saved.privateTerrainEvidence[0],saved.privateTerrainEvidence[0]]},T));
 assert.throws(()=>A.validatePrivateTerrainEvidence({...saved,privateTerrainEvidence:[{...saved.privateTerrainEvidence[0],indices:[100]}]},T));
});

test('exact crop overlap uses original floor, source checksums and whole-tile alignment',()=>{
 const {m,panel,b}=fixture();Object.assign(m,{owner:'trainer',region:'Kanto',title:'Test',floor:'1F'});m.width=48;m.visualReference.width=48;m.visualReference.key=JSON.stringify([m.visualReference.routeId,m.visualReference.file,m.visualReference.page,m.visualReference.object,m.visualReference.label,48,32]);
 Object.assign(panel,{region:'Kanto',area:'Test',file:'test.pdf',page:1,object:2,width:48,grid:{x:16,y:0,size:16,cols:2,rows:2,labels:['floor','floor','floor','floor']}});
 const plan=L.cropPlan(b,m,T),crop=L.cropRecord(b,m,plan,{id:'crop',revision:'c1',confirmed:true,note:'reviewed alignment',sha256:'1'.repeat(64)},new Blob(['crop'],{type:'image/png'}),T);
 const parent=A.applyVisualGrid(m,A.visualGridPreview(m,{cols:3,rows:2},T),{confirmed:true,revision:'p1',note:'direct review'},T);parent.tileGrid.cells.fill('walk');crop.tileGrid.cells.fill('walk');
 assert.equal(T.sameFloor(parent,crop),true);assert.equal(T.physicalFloor(crop),'1F');assert.equal(T.sameFloor(parent,{...crop,privateCrop:{...crop.privateCrop,sourceFloor:'2F'}}),false);
 const hashes={parent:panel.sha256,crop:crop.privateCrop.sha256},q=L.cropOverlap(parent,crop,hashes,A,T);
 assert.deepEqual([q.dx,q.dy,q.agree,q.conflicts],[1,0,4,0]);assert.equal(q.anchors[0].first.col,1);
 assert.throws(()=>L.cropOverlap(parent,crop,{...hashes,crop:'2'.repeat(64)},A,T));
 crop.tileGrid.cells[0]='blocked';assert.equal(L.cropOverlap(parent,crop,hashes,A,T).status,'Conflicting terrain');
 crop.tileGrid.cells[0]='unknown';assert.equal(L.cropOverlap(parent,crop,hashes,A,T).status,'Insufficient reviewed overlap');
});

test('reviewed private landmark endpoint protects existing portals and invalidates links if marker changes',()=>{
 const {m,panel,b}=fixture();m.markers=[];panel.landmarks=[{x:8,y:8,kind:'door'}];
 const a=A.applyVisualGrid(m,L.alignment(b,m,A,T),{confirmed:true,note:'review',revision:'1'},T);a.tileGrid.cells.fill('walk');
 const r=L.landmarkRows(b,a,A,T)[0];
 const marked=L.promoteLandmark(b,a,{key:r.key,revision:'1',col:0,row:0,kind:'Entrance',label:'Reviewed door',note:'Observed approach',confirmed:true},A,T);
 const candidate=L.landmarkEndpointRows(marked,A,T)[0],input={key:candidate.key,kind:'Stairs',note:'Observed actual transition tile',confirmed:true};
 assert.throws(()=>L.promoteEndpoint(marked,{...input,confirmed:false},A,T));
 const from=L.promoteEndpoint(marked,input,A,T),p=from.tileGrid.portals[0];
 assert.equal(p.kind,'Stairs');assert.equal(T.landmarkPortalCurrent(from,p),true);assert.equal(marked.tileGrid.portals.length,0);
 assert.throws(()=>L.promoteEndpoint(from,input,A,T));
 const dest={...from,id:'other',floor:'2F',markers:[],tileGrid:{...from.tileGrid,portals:[{col:0,row:0,kind:'Stairs',label:'arrival'}]}};
 const link={from:T.portalRef(from,p),to:T.portalRef(dest,{col:0,row:0}),requires:[]};
 assert.equal(T.sectionLinkValid(link,from,dest),true);
 const stale={...from,markers:[]};assert.equal(T.landmarkPortalCurrent(stale,p),false);
 assert.equal(T.sectionLinkValid(link,stale,dest),false);
 assert.equal(T.multiFind([stale,dest],[link],{mapId:stale.id,col:0,row:0},{mapId:dest.id,col:0,row:0}).steps.length,0);
 assert.equal(T.landmarkPortalCurrent({...from,tileGrid:{...from.tileGrid,cells:['blocked','walk','walk','walk']}},p),false);
});

test('recording passage queue requires exact directed endpoints and never assumes reverse',()=>{
 const R=require('../v5-preview/v5-route-tools.js');
 const make=(id,title)=>({id,region:'Unova',title,floor:'1F',tileGrid:{...T.create(2,1),revision:'1',cells:['walk','walk'],portals:[{col:0,row:0,kind:'Entrance',label:'door'}]}});
 const a=make('a','Town'),b=make('b','House'),maps=[a,b],x={method:'Manually reviewed direct transition',kind:'Entrance / exit',sessionId:'clip',fromKey:'a',toKey:'b',first:3,last:5,note:'Observed entrance',from:{region:'Unova',area:'Town'},to:{region:'Unova',area:'House'}};
 const q=R.recordingPassageQueue(maps,[],[x],T)[0];assert.equal(q.status,'Review exact endpoint pair');
 const input={key:q.key,from:q.from[0].ref,to:q.to[0].ref,type:'Enter building',requires:[],note:'Confirmed door',confirmed:true,stateIndependent:true};
 assert.throws(()=>R.connectRecordingPassage(maps,[],[x],{...input,confirmed:false},T));
 assert.throws(()=>R.connectRecordingPassage(maps,[],[x],{...input,from:input.to},T));
 const l=R.connectRecordingPassage(maps,[],[x],input,T);
 assert.equal(l.passage.source,'clip');assert.equal(l.passage.first,3);
 assert.equal(R.recordingPassageQueue(maps,[l],[x],T)[0].reverse,false);
 assert.equal(R.recordingPassageQueue(maps,[l],[x],T)[0].valid,1);
 assert.throws(()=>R.connectRecordingPassage(maps,[l],[x],input,T));
 assert.equal(R.recordingPassageQueue(maps,[],[x,x],T).length,0);
 assert.equal(R.recordingPassageQueue([a],[l],[x],T)[0].stale,1);
});

test('continuous section projection preserves map identity, cropped floor coordinates and gaps in routes',()=>{
 const R=require('../v5-preview/v5-route-tools.js'),g={...T.create(3,2),revision:'a',cells:Array(6).fill('walk'),portals:[{col:1,row:0,kind:'Portal',label:'shared'}]},h={...T.create(3,2),revision:'b',cells:Array(6).fill('walk'),portals:[{col:0,row:0,kind:'Portal',label:'shared'}]};
 const a={id:'a',region:'Unova',title:'Town',floor:'1F',tileGrid:g,markers:[{x:.5,y:.25,kind:'NPC',label:'Guide'}]},b={id:'b',region:'Unova',title:'Town',floor:'1F · cropped section',privateCrop:{sourceFloor:'1F'},tileGrid:h,markers:[]};
 const l={from:T.portalRef(a,g.portals[0]),to:T.portalRef(b,h.portals[0]),requires:[],section:{dx:1,dy:0,note:'Reviewed same tile'}},plan=R.sectionNetwork([a,b],[l],a.id,T,true);
 assert.equal(plan.grid.cols,4);
 const route={steps:[{mapId:'a',col:0,row:0},{mapId:'a',col:1,row:0},{mapId:'b',col:0,row:0},{mapId:'b',col:1,row:0},{mapId:'outside',col:1,row:1},{mapId:'b',col:2,row:0}],crossings:[{step:2}]};
 const p=R.sectionProjection(plan,[a,b],route,T);
 assert.equal(p.segments.length,3);assert.equal(p.outside,1);assert.deepEqual(p.markers[0],{mapId:'a',index:0,label:'Guide',kind:'NPC',x:1.5,y:.5});assert.deepEqual(p.segments[1].points,[{x:1.5,y:.5},{x:2.5,y:.5}]);
 assert.throws(()=>R.sectionProjection(plan,[a,{...b,tileGrid:{...h,revision:'new'}}],route,T));
 assert.equal(T.multiFind([a,b],[l],{mapId:'b',col:0,row:0},{mapId:'a',col:0,row:0}).steps.length,0);
});

test('regional navigation readiness separates source areas, imported images, tile gaps and actual directed links',()=>{
 const R=require('../v5-preview/v5-route-tools.js');
 const make=(id,title)=>({id,region:'Unova',title,floor:'1F',markers:[],tileGrid:{...T.create(2,1),revision:'1',cells:['walk','unknown'],portals:[{col:0,row:0,kind:'Entrance',label:'door'}]}});
 const a=make('a','Town'),b=make('b','House'),c={id:'c',region:'Unova',title:'Cave',markers:[]};
 const routes=[{id:'town',region:'Unova',name:'Town',connections:[{name:'House',requires:[]},{name:'Cave',requires:[]}]}];
 const inv={rows:[{region:'Unova',name:'Town',sources:['Route reference'],routes:['town']},{region:'Unova',name:'Missing',sources:['Index'],routes:[]},{region:'Kanto',name:'Other',sources:['Index'],routes:[]}]};
 const l={from:T.portalRef(a,a.tileGrid.portals[0]),to:T.portalRef(b,b.tileGrid.portals[0]),requires:[]},bad={...l,to:{...l.to,revision:'old'}};
 const q=R.navigationCoverage(routes,[a,b,c],[l,l,bad],inv,A,T),town=q.rows.find(x=>x.name==='Town'),region=q.regions.find(x=>x.region==='Unova');
 assert.equal(town.linkedDirections,1);assert.equal(town.staleLinks,1);assert.equal(town.listed,2);assert.equal(town.confirmed,0);assert.equal(town.unknown,1);assert.equal(town.maps[0].out,1);
 assert.equal(region.mapped,3);assert.equal(region.gridded,2);assert.equal(region.unknown,2);assert.equal(q.rows.find(x=>x.name==='Cave').next,'Calibrate imported maps');assert.equal(q.rows.find(x=>x.name==='Missing').maps.length,0);assert.equal(q.regions.find(x=>x.region==='Kanto').mapped,0);
});

test('floor overview retains same-floor crop identity, ordered revisits, access and directional transitions',()=>{
 const R=require('../v5-preview/v5-route-tools.js');
 const make=(id,floor)=>({id,title:'Tower',region:'Johto',floor,tileGrid:{...T.create(2,1),revision:'r',cells:['walk','walk'],portals:[{col:0,row:0,kind:'Stairs',label:'stairs'}]}});
 const a=make('a','1F'),b=make('b','2F'),c={...make('c','1F · cropped section'),privateCrop:{sourceFloor:'1F'}};
 const l={from:T.portalRef(a,a.tileGrid.portals[0]),to:T.portalRef(b,b.tileGrid.portals[0]),requires:['Surf']},stale={...l,to:{...l.to,revision:'old'}};
 const route={steps:[{mapId:'a',col:0,row:0},{mapId:'b',col:0,row:0},{mapId:'a',col:0,row:0}],crossings:[{step:1,kind:'Stairs up'},{step:2,kind:'Stairs down'}]};
 const q=R.floorOverview([a,b,c],[l,stale],'a',T,[],route);
 assert.equal(q.floors.length,2);assert.equal(q.floors[0].maps.length,2);assert.equal(q.links.length,1);assert.equal(q.stale.length,1);assert.equal(q.links[0].available,false);assert.equal(q.links[0].reverse,false);assert.deepEqual(q.visits.map(v=>v.mapId),['a','b','a']);
 const unlocked=R.floorOverview([a,b,c],[l],'a',T,['Surf']);assert.equal(unlocked.links[0].available,true);
 const reverse={from:l.to,to:l.from,requires:[]};assert.equal(R.floorOverview([a,b,c],[l,reverse],'a',T,[]).links[0].reverse,true);
});

test('mobile route cursor keeps repeated map visits distinct and rejects expired or missing routes',()=>{
 const R=require('../v5-preview/v5-route-tools.js'),make=id=>({id,title:'Tower',floor:id,tileGrid:T.create(2,2)});
 const a=make('a'),b=make('b'),maps=[a,b],route={steps:[{mapId:'a',col:0,row:0},{mapId:'a',col:1,row:0},{mapId:'b',col:0,row:0},{mapId:'a',col:0,row:1}],crossings:[{step:2,kind:'Stairs up',note:'Ascend'},{step:3,kind:'Stairs down',note:'Descend'}],validUntil:1000};
 const first=R.routeVisitCursor(route,maps,T,0,500),last=R.routeVisitCursor(route,maps,T,2,500);
 assert.equal(first.total,3);assert.equal(first.current.departure.kind,'Stairs up');assert.equal(first.next.mapId,'b');assert.equal(last.current.mapId,'a');assert.equal(last.current.start,3);assert.equal(last.previous.mapId,'b');assert.equal(last.next,null);
 assert.equal(R.routeVisitCursor(route,maps,T,99,500).index,2);assert.equal(R.routeVisitCursor(route,maps,T,0,1000),null);assert.equal(R.routeVisitCursor(route,[a],T,0,500),null);
 assert.equal(R.routeVisitCursor({...route,steps:[{mapId:'a',col:3,row:0}]},maps,T,0,500),null);
});

test('mapping work queue prioritizes retained sources and treats image gaps as conditional',()=>{
 const R=require('../v5-preview/v5-route-tools.js');
 const area=(name,maps=[],panels=0)=>({region:'Unova',name,maps,panels,importedPanels:0,staleLinks:0,unresolvedDirections:[]});
 const m={id:'m',floor:'1F',tiles:4,unknown:2,stalePortals:0,staleEvidence:0};
 const q=R.mappingWorkQueue({rows:[area('Town',[],1),area('Cave',[m]),area('Other')]},{sourceLoaded:true,privateRows:[{panel:{region:'Unova',area:'Town',file:'source.pdf',page:1,object:2,label:'1F'},status:'Ready to import'}],reconstruction:{capture:[{region:'Unova',title:'Cave',mapId:'m',revision:'r',index:0,floor:'1F',top:0,bottom:1,left:0,right:1,missingPixels:12,anchorTiles:1}]},recordedTasks:[{region:'Unova',area:'Cave',id:'review',label:'Passage review',current:true,saved:{state:'Needs in-game verification',note:'Check access'}}]});
 assert.equal(q.tasks[0].kind,'reuse');assert.equal(q.tasks.filter(x=>x.area==='Town').length,1);assert.equal(q.counts['capture-check'],2);assert.equal(q.tasks.find(x=>x.kind==='capture-check').evidence.top,1);assert.equal(q.tasks.at(-1).kind,'source-check');assert.equal(q.sourceLoaded,true);
});

test('manual navigation uses exact revision-bound points, detects repeated visits and replans without changing map terrain',()=>{
 const R=require('../v5-preview/v5-route-tools.js'),g={...T.create(3,2),revision:'r',cells:['walk','walk','walk','walk','unknown','walk']},a={id:'a',region:'Unova',title:'Town',tileGrid:g},maps=[a];
 const p=R.manualNavigationPoint(a,{col:0,row:1},T,10),target=R.manualNavigationPoint(a,{col:2,row:1},T,11),before=JSON.stringify(a);
 const q=R.resumeManualNavigation(maps,[],p,target,T,[],{},12);
 assert.equal(q.result.steps.length,5);assert.equal(JSON.stringify(a),before);
 const route={steps:[{mapId:'a',col:0,row:1},{mapId:'a',col:0,row:0},{mapId:'a',col:0,row:1}]};
 assert.deepEqual(R.manualRouteMatches(p,route,maps,T,12).map(x=>x.step),[0,2]);
 assert.equal(R.manualNavigationStatus(p,[{...a,tileGrid:{...g,revision:'new'}}],T).current,false);
 assert.throws(()=>R.resumeManualNavigation(maps,[],{...p,revision:'old'},target,T,[]));
 const unknown=R.manualNavigationPoint(a,{col:1,row:1},T,12);
 assert.equal(R.manualNavigationStatus(unknown,maps,T).terrain,'unknown');assert.equal(R.resumeManualNavigation(maps,[],unknown,target,T,[],{},13).result.steps.length,0);
});
