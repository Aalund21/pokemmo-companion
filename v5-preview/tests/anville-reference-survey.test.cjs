const test=require('node:test'),assert=require('node:assert/strict'),S=require('../v5-anville-reference-survey.js');
test('Actual reference survey is bounded, separate-plane and appearance only',()=>{assert.equal(S.features.length,13);assert.equal(S.landmarks.length,5);assert.ok(S.features.every(f=>!f.reviewed&&f.points.every(([x,y])=>x>=0&&x<=848&&y>=0&&y<=754)));assert.equal(new Set(S.features.map(f=>f.plane)).size,5);});
test('Incomplete movement target is ignored and group impact never double counts an edge',()=>{
 const cells=[];for(let row=-14;row<=-6;row++)for(let col=1;col<=9;col++)cells.push({col,row,status:'unknown',terrain:'unknown',sources:['roof']});
 const evidence={cells:[{col:0,row:0,standingObserved:true,directions:[{status:'observed movement',to:{col:1,row:0}},{status:'observed movement'}]},{col:1,row:0,standingObserved:true,directions:[{status:'observed movement',to:{col:0,row:0}}]}]};
 const q=S.northOffsetReview({map:{cells}},evidence);
 assert.equal(q.edges,2);assert.equal(q.edgeCounts.unresolved,2);assert.equal(q.groups.length,1);assert.equal(q.groups[0].affectedEdges,2);assert.equal(q.routable,false);
});

test('Clear northern lawn pockets fill only existing unclassified source cells',()=>{
 const q=S.wikiCandidate(),by=new Map(q.map.cells.map(c=>[c.col+','+c.row,c]));
 for(const k of ['2,-19','3,-19','2,-18']){assert.equal(by.get(k).terrain,'walk');assert.equal(by.get(k).status,'candidate')}
 assert.equal(q.map.cells.filter(c=>c.terrain==='walk').length,177);
 assert.equal(q.map.cells.filter(c=>c.terrain==='blocked').length,224);
 assert.equal(q.map.counts.unknown,247);assert.equal(q.map.counts.reviewed,0);
 assert.equal(q.path.steps.length,10);assert.equal(q.routable,false);
});

test('Compile actual reference masks with existing terrain engine but do not promote them',()=>{
 const q=S.wikiCandidate();assert.equal(q.map.plane,'wiki-town-ground-hypothesis');
 assert.equal(q.map.cols*q.map.rows,648);assert.equal(q.map.counts.reviewed,0);assert.ok(q.map.counts.candidate>100);
 assert.equal(q.reviewed,false);assert.equal(q.routable,false);assert.equal(q.map.routable,false);
 assert.equal(q.path.steps.length,10);assert.equal(q.path.previewOnly,true);assert.equal(q.path.routable,false);
 assert.ok(q.map.cells.some(c=>c.terrain==='blocked'));assert.ok(q.map.cells.some(c=>c.status==='unknown'));
 assert.ok(q.map.cells.every(c=>c.terrain!=='grass'));
 assert.ok(S.render(null,null).includes('data-wiki-candidate-terrain'));
});

test('Historical measured pitch transfer is conditional and never a reviewed global alignment',()=>{
 const edges=Array.from({length:9},(_,i)=>({from:{col:i,row:0},to:{col:i+1,row:0}}));
 const corridor=S.wikiCorridor({corridorSteps:9,edges});
 assert.equal(corridor.points.length,10);
 assert.equal(corridor.horizontalPixelsPerConditionalStep,68/9);
 assert.equal(corridor.routable,false);
 assert.equal(S.wikiCorridor({corridorSteps:9,edges:edges.slice().reverse()}),null);
 const grid=S.measuredSourceGrid({pitchX:33.669889,pitchY:27.110327,clip:'historical fixture'},corridor);
 assert.equal(grid.pitchX,68/9);
 assert.ok(Math.abs(grid.pitchY-6.083583)<0.00001);
 assert.equal(grid.originX,S.trialGrid.originX-3.75);
 assert.equal(grid.reviewed,false);assert.equal(grid.routable,false);
 assert.equal(S.measuredSourceGrid({pitchX:0,pitchY:27},corridor),null);
 assert.equal(S.measuredSourceGrid({pitchX:33.669889,pitchY:27.110327},corridor,9),null);
});

test('Historical Anville reference stays optional and does not imply a verified map',()=>{
 assert.equal(S.historicalReference({id:'unova:route-8'}),'');
 const html=S.historicalReference({id:'unova:anville-town'});
 assert.match(html,/<details data-anville-historical-reference>/);
 assert.match(html,/data-existing-corridor-overlay/);
 assert.match(html,/no verified reverse direction, global alignment or collision/);
 assert.match(html,/data-wiki-candidate-terrain/);
 assert.doesNotMatch(html,/<img|<iframe|<details[^>]*\bopen\b/);
});

test('Measured source grid offset changes candidate geometry without certification or mutating prior grids',()=>{
 const edges=Array.from({length:9},(_,i)=>({from:{col:i,row:0},to:{col:i+1,row:0}})),corridor=S.wikiCorridor({corridorSteps:9,edges});
 const doorway={pitchX:33.669889,pitchY:27.110327,clip:'historical fixture'};
 const a=S.measuredSourceGrid(doorway,corridor,-3.75),b=S.measuredSourceGrid(doorway,corridor,-5);
 assert.equal(a.originX-b.originX,1.25);assert.equal(a.pitchX,b.pitchX);assert.equal(a.pitchY,b.pitchY);
 const q=S.wikiCandidate({grid:a}),before=JSON.stringify(q.map),shift=S.wikiCandidate({grid:b});
 assert.equal(q.map.cells.length,648);assert.equal(shift.map.cells.length,648);
 assert.notEqual(JSON.stringify(q.map.cells),JSON.stringify(shift.map.cells));
 for(const x of [q,shift]){assert.equal(x.reviewed,false);assert.equal(x.routable,false);assert.equal(x.map.counts.reviewed,0);assert.equal(x.path.routable,false)}
 assert.equal(JSON.stringify(q.map),before);assert.equal(S.measuredSourceGrid(doorway,corridor,-8),null);
});
test('Southern review keeps crossing endpoints and collectible locations unverified',()=>{
 const q=S.wikiCandidate(),before=JSON.stringify(q.map),ex={id:'south-houses-exterior',vertices:[{col:0,row:0},{col:1,row:0}],edges:[{from:{reference:'south-houses-exterior',col:0,row:0},to:{reference:'south-houses-exterior',col:1,row:0}}]};
 const crossing={id:'synthetic-door',from:{reference:ex.id,col:1,row:0},to:{reference:'synthetic-room',col:0,row:0}};
 const audit=S.southernCompatibility(q,{southernNetwork:{maps:[ex],crossings:[crossing]},items:[{id:'rare-candy',name:'Rare Candy',location:'Reference only'},{id:'ultra-ball',name:'Ultra Ball',location:'Reference only'}]});
 assert.equal(audit.reviewed,false);assert.equal(audit.routable,false);assert.equal(audit.portals[0].globalMatched,false);assert.ok(audit.destinations.every(x=>x.tile===null&&!x.verified));assert.equal(JSON.stringify(q.map),before);
});


test('Recovered Anville alignment review keeps six surfaces separate and unverified',()=>{
 const route={id:'unova:anville-town'},q=S.alignmentReview(route),shift=S.alignmentReview(route,-5);
 assert.equal(q.planes.length,6);
 assert.equal(q.planes.reduce((n,p)=>n+p.map.cells.length,0),1136);
 assert.equal(q.north.standing,43);assert.equal(q.north.edges,56);
 assert.equal(q.north.best.compatible,37);assert.equal(q.north.best.contradictions,3);
 assert.equal(q.south.vertices.length,22);assert.equal(q.south.compatibleVertices,19);
 assert.ok(q.planes.every(p=>!p.routable&&!p.map.routable&&p.map.counts.reviewed===0));
 assert.equal(q.grid.originX-shift.grid.originX,1.25);
 assert.equal(S.alignmentReview({id:'unova:route-8'}),null);
 assert.equal(S.alignmentReview(route,10),null);
 const ground=q.planes[0].map.plane,html=S.alignmentDiagram(q,ground,{movement:true});
 assert.equal((html.match(/data-anville-review-movement=/g)||[]).length,65);
 assert.match(html,/data-anville-review-full-grid/);
 assert.doesNotMatch(S.alignmentDiagram(q,q.planes[1].map.plane,{movement:true}),/data-anville-review-movement/);
 assert.doesNotMatch(S.alignmentDiagram(q,ground),/data-anville-review-movement/);
 const preview=S.alignmentPreview(q,ground,{col:0,row:0},{col:9,row:0});
 assert.equal(preview.previewOnly,true);assert.equal(preview.routable,false);
 assert.equal(S.alignmentPreview(q,'invalid',{col:0,row:0},{col:9,row:0}),null);
 assert.equal(S.alignmentPreview(q,ground,{col:0,row:0},{col:900,row:900}),null);
 assert.match(S.historicalReference(route),/data-anville-measured-review/);
 assert.doesNotMatch(S.alignmentPanel(route),/<img|<iframe|<svg/);
});


test('Anville full-image inspection shares measured phase and never promotes unknown cells',()=>{
 const q=S.alignmentReview({id:'unova:anville-town'}),p=q.planes[0],g=q.grid,plane=p.map.plane;
 const cell=p.map.cells.find(c=>c.terrain==='walk'&&c.status==='candidate'),x=g.originX+cell.col*g.pitchX,y=g.originY+cell.row*g.pitchY;
 const a=S.alignmentHit(q,plane,x,y);
 assert.equal(a.col,cell.col);assert.equal(a.row,cell.row);assert.equal(a.candidate,true);assert.equal(a.routable,false);
 const unknown=S.alignmentHit(q,plane,0,0);assert.equal(unknown.candidate,false);assert.equal(unknown.routable,false);
 assert.equal(S.alignmentHit(q,plane,339,0),null);assert.equal(S.alignmentHit(q,plane,0,-1),null);assert.equal(S.alignmentHit(q,'missing',x,y),null);
 assert.match(S.alignmentDiagram(q,plane,{selected:a}),/data-anville-review-selected/);
 assert.doesNotMatch(S.alignmentDiagram(q,plane,{showGrid:false}),/data-anville-review-full-grid/);
 assert.match(S.alignmentDiagram(q,plane),/data-anville-review-full-grid/);
 assert.match(S.movementReviewSummary(q),/affected directed movements/);
 assert.ok(q.north.groups.every((v,i,rows)=>i===0||rows[i-1].affectedEdges>=v.affectedEdges));
 assert.match(S.alignmentPanel({id:'unova:anville-town'}),/data-anville-review-grid/);
});


test('Measured source movement labels and conditional corridor preserve source-local evidence',()=>{
 const q=S.alignmentReview({id:'unova:anville-town'}),shift=S.alignmentReview({id:'unova:anville-town'},-5),ground=q.planes[0].map.plane,other=q.planes[1].map.plane;
 const points=S.alignmentMovementPoints(q),p=points[0];
 assert.equal(points.length,65);
 assert.equal(points.filter(x=>x.component==='North').length,43);
 assert.equal(points.filter(x=>x.component==='South').length,22);
 assert.ok(S.alignmentSelectedEvidence(q,ground,p).some(x=>x.component===p.component&&x.status===p.status));
 assert.deepEqual(S.alignmentSelectedEvidence(q,other,p),[]);
 assert.deepEqual(S.alignmentSelectedEvidence(q,ground,null),[]);
 const html=S.alignmentDiagram(q,ground,{movement:true}),without=S.alignmentDiagram(q,ground),shifted=S.alignmentDiagram(shift,ground);
 assert.match(html,/North local /);assert.match(html,/South local /);
 assert.equal((html.match(/data-anville-review-movement="contradiction"/g)||[]).length,3);
 const corridor=x=>x.match(/data-anville-conditional-corridor points="([^"]+)"/)?.[1];
 assert.equal(corridor(html),corridor(shifted));assert.equal(corridor(html).split(' ').length,10);
 assert.equal(corridor(S.alignmentDiagram(q,other)),undefined);
 assert.doesNotMatch(without,/data-anville-review-movement=/);
 assert.equal(q.routable,false);assert.equal(q.corridor.routable,false);
});

test('Anville alignment nudges clamp and reset; endpoint markers remain candidate-only',()=>{
 const q=S.alignmentReview({id:'unova:anville-town'}),p=q.planes[0],plane=p.map.plane;
 assert.equal(S.alignmentOffsetAction(-3.75,'left'),-4);
 assert.equal(S.alignmentOffsetAction(-3.75,'right'),-3.5);
 assert.equal(S.alignmentOffsetAction(-7.5,'left'),-7.5);
 assert.equal(S.alignmentOffsetAction(3.75,'right'),3.75);
 assert.equal(S.alignmentOffsetAction(2,'reset'),-3.75);
 assert.equal(S.alignmentOffsetAction(2,'invalid'),null);
 const walk=p.map.cells.filter(c=>c.terrain==='walk'&&c.status==='candidate');
 const unknown={col:1000,row:1000};
 const html=S.alignmentDiagram(q,plane,{start:walk[0],end:walk[1]});
 assert.match(html,/data-anville-review-marker="start"/);
 assert.match(html,/data-anville-review-marker="end"/);
 assert.doesNotMatch(S.alignmentDiagram(q,plane,{start:unknown}),/data-anville-review-marker=/);
 assert.match(S.alignmentPanel({id:'unova:anville-town'}),/data-anville-review-offset-action="reset"/);
 assert.equal(q.routable,false);
});

test('Recovered Anville player view exposes original house artwork without certifying navigation',()=>{
 const M=require('../v5-built-in-area-maps.js'),r={id:'unova:anville-town'},ids=['interior-n','interior-sw','interior-se'];
 assert.equal(M.available(r.id,null,r),true);
 assert.equal(M.available(r.id,null,{id:'unova:route-8'}),false);
 assert.equal(M.activeRoom(r.id,'invalid',null,r).id,'town');
 const town=M.render(r.id,{selected:'town'},null,r);
 assert.match(town,/data-builtin-view="anville-exterior"/);
 for(const [i,id] of ids.entries()){
  const h=M.render(r.id,{selected:id},null,r),hidden=M.render(r.id,{selected:id,landmarks:false},null,r);
  assert.equal(M.room(r.id,id,null,r).id,id);
  assert.match(h,new RegExp('data-anville-room-drawing="'+id+'"'));
  assert.match(h,new RegExp('data-builtin-room="'+id+'" aria-pressed="true"'));
  const exitId=id==='interior-n'?'town':'south-edge';
  assert.ok(h.includes('data-anville-map-passage="room-exit" data-builtin-room="'+exitId+'"'));
  assert.ok(h.includes('data-builtin-room="'+exitId+'">Exit to exterior</button>'));
  assert.match(h,/<details data-anville-town-overview><summary>Town overview<\/summary><svg/);
  assert.equal((h.match(/data-anville-room-outline=/g)||[]).length,[11,10,14][i]);
  assert.equal((h.match(/data-anville-room-npc/g)||[]).length,[2,2,1][i]);
  assert.doesNotMatch(hidden,/data-anville-room-npc/);
  assert.match(h,/<details data-anville-room-review>/);
  assert.match(h,/no gameplay arrival or route certified/);
  assert.doesNotMatch(h,/<image|<iframe/);
  assert.equal((h.match(/data-builtin-view="anville-exterior"/g)||[]).length,1);
 }
});

test('All eight Anville reference views restore historical exterior highlights and passage targets',()=>{
 const M=require('../v5-built-in-area-maps.js'),r={id:'unova:anville-town'};
 const links={town:['rail-yard','interior-n','south-edge'],'rail-yard':['town','station'],station:['rail-yard'],'north-grass':[],'south-edge':['interior-sw','interior-se','town']};
 for(const [id,targets] of Object.entries(links)){
  assert.equal(M.activeRoom(r.id,id,null,r).id,id);
  for(const landmarks of [true,false]){
   const h=M.render(r.id,{selected:id,landmarks},null,r);
   assert.match(h,new RegExp('data-builtin-room="'+id+'" aria-pressed="true"'));
   const actual=Array.from(h.matchAll(/data-anville-map-passage="[^"]+" data-builtin-room="([^"]+)"/g),m=>m[1]);
   assert.deepEqual(actual,targets);
   assert.match(h,/no tile routing/);
   assert.doesNotMatch(h,/<image|<iframe/);
   const sectionControls=h.match(/<div class="flex" role="group" aria-label="Inspect Anville Town">([\s\S]*?)<\/div>/)?.[1]||'';
   assert.equal((sectionControls.match(/<button type="button" data-builtin-room=/g)||[]).length,8);
   const references=h.match(/<details data-anville-reference-tasks>([\s\S]*?)<\/details>/)?.[1]||'';
   const inspectionLinks=Array.from(references.matchAll(/<button type="button" data-builtin-room="([^"]+)">Inspect /g),m=>m[1]);
   assert.deepEqual(inspectionLinks,M.anvilleSectionLinks(r.id,r,id).filter(x=>x.view).map(x=>x.view));
  }
 }
});

test('Anville alignment preferences are normalized, character-local and never store preview or image data',()=>{
 const defaults={plane:'wiki-town-ground-hypothesis',offset:-3.75,grid:true,movement:false};
 assert.deepEqual(S.alignmentPreferences(null),defaults);
 assert.deepEqual(S.alignmentPreferences({plane:'__proto__',offset:'0',grid:0,movement:'true'}),defaults);
 for(const value of [-100,-7.5,-5.13,0,3.75,100,NaN,Infinity]){
  const p=S.alignmentPreferences({offset:value});
  assert.ok(p.offset>=-7.5&&p.offset<=3.75);assert.ok(Number.isInteger(p.offset*4));
 }
 const a={},b={},ta=S.alignmentProfileToken(a),tb=S.alignmentProfileToken(b);let saves=0;const save=()=>saves++;
 assert.notEqual(ta,tb);
 const pref={plane:'bridge-upper-appearance',offset:-5.25,grid:false,movement:true,start:{col:0,row:0},imageUrl:'blob:private'};
 assert.equal(S.persistAlignmentPreferences(a,ta,pref,save),true);
 assert.deepEqual(a.anvilleAlignmentV5,{plane:'bridge-upper-appearance',offset:-5.25,grid:false,movement:true});
 assert.equal(S.persistAlignmentPreferences(a,ta,pref,save),true);assert.equal(saves,1);
 assert.equal(S.persistAlignmentPreferences(b,ta,pref,save),false);assert.equal(b.anvilleAlignmentV5,undefined);
 assert.equal(S.persistAlignmentPreferences(b,tb,{offset:0},save),true);assert.equal(saves,2);
 assert.equal(a.anvilleAlignmentV5.offset,-5.25);assert.equal(b.anvilleAlignmentV5.offset,0);
 assert.equal(S.persistAlignmentPreferences(null,ta,pref,save),false);
 assert.equal(S.persistAlignmentPreferences(a,'',pref,save),false);
 assert.equal(saves,2);
});

test('Recovered directed Anville surveys reject inferred crossings and separate origins',()=>{
 const M=require('../v5-built-in-area-maps.js'),id='unova:anville-town',p=(col,row)=>({col,row});
 const move=(rid,start,steps,extra={})=>({id:rid,areaId:id,floor:'Exterior',confirmed:true,source:'synthetic test only',origin:'anchor',plane:'ground',start,steps,...extra});
 const a=move('a',p(0,0),'EEN'),b=move('b',p(2,-1),'W'),q=M.anvilleSurvey(id,[a,b]);
 assert.equal(q.vertices.length,5);assert.equal(q.edges.length,4);assert.equal(q.routable,false);
 assert.equal(M.anvilleSurveyPath(id,[a,b],p(0,0),p(1,-1)).steps.length,5);
 assert.equal(M.anvilleSurveyPath(id,[a,b],p(1,-1),p(0,0)).steps.length,0);
 for(const extra of [{origin:'wrong'},{plane:'wrong'},{floor:'1F'},{confirmed:false},{steps:'X'},{areaId:'unova:route-8'}])assert.throws(()=>M.anvilleSurvey(id,[a,move('c',p(0,0),'E',extra)]));
 assert.throws(()=>M.anvilleSurvey(id,[a,a]));
 const section=(name,floor,plane)=>({id:name,areaId:id,floor,origin:name+'-anchor',plane,records:[move(name+'-record',p(0,0),'EW',{floor,origin:name+'-anchor',plane})]});
 const ground=section('ground','Exterior','ground'),room=section('room','1F','room'),ss=[ground,room];
 const endpoint=(s,col)=>({section:s.id,floor:s.floor,origin:s.origin,plane:s.plane,col,row:0});
 const door={id:'door',areaId:id,confirmed:true,source:'synthetic',kind:'door',access:'observed-only',from:endpoint(ground,1),to:endpoint(room,0)};
 assert.equal(M.anvilleSurveyNetwork(id,ss,[door]).edges.length,5);
 assert.equal(M.anvilleNetworkPath(id,ss,[door],endpoint(ground,0),endpoint(room,1)).steps.length,4);
 assert.equal(M.anvilleNetworkPath(id,ss,[],endpoint(ground,0),endpoint(room,0)).steps.length,0);
 assert.equal(M.anvilleNetworkPath(id,ss,[door],endpoint(room,0),endpoint(ground,0)).steps.length,0);
 for(const access of ['conditional','unknown']){const d={...door,access};assert.equal(M.anvilleSurveyNetwork(id,ss,[d]).edges.length,5);assert.equal(M.anvilleNetworkPath(id,ss,[d],endpoint(ground,0),endpoint(room,0)).steps.length,0)}
 assert.throws(()=>M.anvilleSurveyNetwork(id,ss,[door,{...door,id:'conflict',access:'unknown'}]));
});
test('Recovered Anville references and section graph remain historical and unverified',()=>{
 const M=require('../v5-built-in-area-maps.js'),id='unova:anville-town',r={id},wrong={id:'unova:route-8'},refs=M.anvilleReferences(id,r),t=M.anvilleMapTasks(id,r),g=M.anvilleSectionGraph(id,r);
 assert.equal(refs.length,3);assert.ok(refs.every(x=>!x.routable&&!x.positionVerified&&x.tile===null));
 assert.equal(t.walkthrough.length,4);assert.equal(t.verification.length,11);assert.equal(t.verification.filter(x=>x.observations.length).length,9);assert.ok(t.verification.every(x=>!x.verified));
 assert.equal(g.nodes.length,9);assert.equal(g.edges.length,16);assert.ok(g.edges.every(x=>!x.routable&&!x.tileVerified&&x.fromTile===null&&x.toTile===null));
 assert.deepEqual(M.anvilleSectionSequence(id,r,'gear','se').sections.map(x=>x.id),['gear','station','bridge','town','south','se']);
 assert.deepEqual(M.anvilleSectionSequence(id,r,'se','gear').sections.map(x=>x.id),['se','south','town','bridge','station','gear']);
 assert.deepEqual(M.anvilleSectionLinks(id,r,'north-grass').map(x=>x.view),['town']);
 for(const [k,v] of [['interior-n','town'],['interior-sw','south-edge'],['interior-se','south-edge']])assert.equal(M.anvilleSectionLinks(id,r,k)[0].view,v);
 assert.equal(M.anvilleSectionGraph(id,wrong),null);assert.equal(M.anvilleMapTasks(id,wrong).verification.length,0);
 const h=M.render(id,{selected:'town'},null,r);
 assert.match(h,/<details data-anville-reference-tasks>/);assert.match(h,/Historical item walkthrough \(4 stops\)/);assert.match(h,/Map verification targets · 0 of 11 verified/);assert.equal((h.match(/data-anville-target=/g)||[]).length,11);assert.doesNotMatch(h,/<image|<iframe/);
});

test('Anville terrain review is optional and isolated to the selected surface or room',()=>{
 const M=require('../v5-built-in-area-maps.js'),S=require('../v5-anville-reference-survey.js'),id='unova:anville-town',r={id},prior=globalThis.V5AnvilleReferenceSurvey;
 globalThis.V5AnvilleReferenceSurvey=S;
 try{
 const q=S.alignmentReview(r),surfaces={"town":["wiki-town-ground-hypothesis"],"south-edge":["wiki-town-ground-hypothesis"],"rail-yard":["bridge-upper-appearance"],"station":["station-lower-appearance","station-stairs-appearance"],"north-grass":["north-clearing-appearance","north-paving-appearance"]};
 const counts={...Object.fromEntries(Object.entries(surfaces).map(([k,ns])=>[k,ns.reduce((n,name)=>n+q.planes.find(p=>p.map.plane===name).map.cells.length,0)])),'interior-n':99,'interior-sw':99,'interior-se':99};
 for(const [view,count] of Object.entries(counts)){
 const h=M.render(id,{selected:view,terrainOverlay:true},null,r),off=M.render(id,{selected:view},null,r);
 assert.equal((h.match(/data-anville-(?:room-)?terrain-cell=/g)||[]).length,count);
 assert.match(h,/data-builtin-layer="terrainOverlay" aria-pressed="true"/);
 assert.match(off,/data-builtin-layer="terrainOverlay" aria-pressed="false"/);
 assert.doesNotMatch(off,/data-anville-(?:room-)?terrain-cell=/);
 assert.match(h,/data-anville-terrain-legend/);assert.doesNotMatch(h,/NaN|Infinity/);
 assert.match(h,/pointer-events="none"/);assert.doesNotMatch(h,/<image|<iframe/);
 if(view.startsWith('interior'))assert.ok(h.indexOf('data-anville-room-terrain-overlay')<h.indexOf('data-anville-map-passage="room-exit"'));
 else for(const name of surfaces[view])assert.ok(h.includes('data-terrain-plane="'+name+'"'));
 }
 assert.ok(q.planes.every(p=>!p.routable&&p.map.counts.reviewed===0));
 }finally{if(prior===undefined)delete globalThis.V5AnvilleReferenceSurvey;else globalThis.V5AnvilleReferenceSurvey=prior}
});

test('Anville zoom stays bounded, preserves map selection and never scales room geometry',()=>{
 const M=require('../v5-built-in-area-maps.js'),id='unova:anville-town',r={id};
 let v=M.anvilleViewport();assert.deepEqual(v,{zoom:1,x:169.5,y:172});
 for(let i=0;i<10;i++)v=M.anvilleViewport(v,'in');assert.equal(v.zoom,3);
 for(let i=0;i<20;i++){v=M.anvilleViewport(v,'right');v=M.anvilleViewport(v,'up')}
 assert.equal(v.x,339-339/6);assert.equal(v.y,344/6);
 assert.deepEqual(M.anvilleViewport(v,'reset'),{zoom:1,x:169.5,y:172});
 for(const view of ['town','rail-yard','station','north-grass','south-edge'])for(const zoom of [1,1.5,2,3]){
 const h=M.render(id,{selected:view,viewport:{zoom,x:169.5,y:172}},null,r);
 assert.ok(h.includes('viewBox="'+[169.5-339/(2*zoom),172-344/(2*zoom),339/zoom,344/zoom].join(' ')+'"'));
 assert.ok(h.includes(Math.round(zoom*100)+'% · exterior overview only'));
 assert.ok(h.includes('data-builtin-room="'+view+'" aria-pressed="true"'));
 }
 for(const view of ['interior-n','interior-sw','interior-se']){
 const h=M.render(id,{selected:view,viewport:v},null,r);assert.doesNotMatch(h,/data-anville-viewport-controls/);assert.match(h,/viewBox="0 0 100 100"/);assert.match(h,/viewBox="0 0 339 344"/);
 }
});
test('Anville destinations remain on one map page and use only recorded section connections',()=>{
 const M=require('../v5-built-in-area-maps.js'),id='unova:anville-town',r={id};
 for(const view of ['town','rail-yard','station','north-grass','south-edge','interior-n','interior-sw','interior-se']){
 const rows=M.anvilleDestinationPreviews(id,r,view),h=M.render(id,{selected:view},null,r);
 assert.equal(rows.length,7);assert.ok(rows.every(x=>x.previewOnly&&!x.routable&&!x.tileVerified));
 assert.match(h,/<details data-anville-destinations>/);assert.equal((h.match(/data-anville-destination-action="choose"/g)||[]).length,7);
 for(const d of rows){const v=M.anvilleDestinationAction(id,r,{selected:view},'choose',d.id);assert.deepEqual(v,{selected:view,destination:d.id});
 const next=M.anvilleDestinationAction(id,r,v,'next');assert.deepEqual(next,d.nextView?{selected:d.nextView,destination:d.id}:null);
 const active=M.render(id,{selected:view,destination:d.id},null,r);assert.match(active,/<details data-anville-destinations open>/);assert.ok(active.includes('data-anville-active-destination="'+d.id+'"'));
 assert.deepEqual(M.anvilleDestinationAction(id,r,v,'clear'),{selected:view,destination:null});
 }
 }
 assert.ok(M.anvilleDestinationPreviews(id,r,'north-grass').every(x=>x.steps.length>0&&!x.routable&&!x.tileVerified));
 assert.equal(M.anvilleDestinationPreviews(id,r,'north-grass').find(x=>x.id==='raid-approach').transitionCount,0);
 assert.equal(M.anvilleDestinationAction(id,r,{selected:'town'},'choose','invalid'),null);
});

test('Anville recorded movement retains all 98 source-local positions and safe directed segments',()=>{
 const M=require('../v5-built-in-area-maps.js'),id='unova:anville-town',r={id},points=M.anvilleExteriorPreview(id,r,{},true,true).points;
 assert.equal(points.length,98);assert.equal(new Set(points.map(p=>p.key)).size,98);
 let single=0,multi=0,blocked=0;
 for(const a of points)for(const b of points){
 const q=M.anvilleExteriorPreview(id,r,{start:a.key,end:b.key},true,true);
 assert.equal(q.routable,false);assert.equal(q.previewOnly,true);
 if(q.status==='Recorded candidate path'){
 if(q.crossings.length){multi++;assert.equal(q.steps.length,0);assert.equal(q.segments.length,q.crossings.length+1)}
 else {single++;assert.equal(q.segments.length,1)}
 const d=M.anvillePreviewDirections(q);assert.equal(d.reduce((n,v)=>n+(v.kind==='walk'?v.count:0),0),q.movementCount);
 }else {blocked++;assert.equal(q.status,'No recorded directed path');assert.equal(q.segments.length,0)}
 }
 assert.deepEqual([single,multi,blocked],[1641,794,7169]);
});
test('Anville recorded movement dropdowns reject unknown points and keep manual checks separate',()=>{
 const M=require('../v5-built-in-area-maps.js'),id='unova:anville-town',r={id};
 const empty=M.anvilleRecordedPreviewPanel(r,{});assert.match(empty,/^<details data-anville-recorded-preview open>/);assert.match(empty,/data-anville-beta-trial/);assert.equal((empty.match(/<option value=/g)||[]).length,198);
 let state=M.anvilleRecordedEndpointAction(r,{},'start','north-interior:0,0');
 state=M.anvilleRecordedEndpointAction(r,state,'end','north-house-exterior-followup:0,0');
 let h=M.anvilleRecordedPreviewPanel(r,state);assert.match(h,/Exit northern house/);assert.match(h,/2 recorded movement steps/);
 state=M.anvilleExteriorPreviewAction(id,r,state,'progress','next');assert.match(M.anvilleRecordedPreviewPanel(r,state),/manually checked/);
 const swapped=M.anvilleExteriorPreviewAction(id,r,state,'swap');assert.equal(swapped.start,state.end);assert.equal(swapped.progress,undefined);
 assert.equal(M.anvilleRecordedEndpointAction(r,state,'end','invalid'),null);assert.equal(M.anvilleRecordedEndpointAction({id:'unova:route-8'},state,'end',''),null);
 const cleared=M.anvilleRecordedEndpointAction(r,state,'end','');assert.equal(cleared.end,null);assert.equal(cleared.progress,undefined);
});


test('All measured phase offsets account for directed movements without certifying terrain',()=>{
 const route={id:'unova:anville-town'};
 for(let step=0;step<=30;step++){
  const phase=-7.5+step*.25,q=S.alignmentReview(route,phase),n=q.north;
  assert.equal(n.edges,56);
  assert.equal(n.edgeReview.length,n.edges);
  assert.equal(Object.values(n.edgeCounts).reduce((a,b)=>a+b,0),n.edges);
  assert.equal(n.edgeCounts.compatible,n.best.compatibleEdges);
  assert.ok(n.edgeReview.filter(e=>e.status==='compatible').every(e=>e.fromStatus==='compatible'&&e.toStatus==='compatible'));
  assert.ok(n.groups.every((g,i)=>!i||n.groups[i-1].affectedEdges>=g.affectedEdges));
  for(const g of n.groups){
   const affected=new Set(g.positions.map(p=>p.original.col+','+p.original.row));
   const key=p=>p.col+','+p.row;
   assert.equal(g.affectedEdges,n.edgeReview.filter(e=>e.status!=='compatible'&&(affected.has(key(e.from))||affected.has(key(e.to)))).length);
  }
  assert.ok(!n.joined&&!n.routable&&!n.reviewed);
  assert.ok(q.planes.every(p=>!p.routable&&p.map.counts.reviewed===0));
 }
});


test('Anville section sequences explicitly remain unverified for every endpoint pair',()=>{
 const M=require('../v5-built-in-area-maps.js'),id='unova:anville-town',r={id},g=M.anvilleSectionGraph(id,r);
 const verify=q=>{assert.equal(q.previewOnly,true);assert.equal(q.routable,false);assert.equal(q.tileVerified,false);};
 assert.equal(g.nodes.length,9);
 for(const a of g.nodes)for(const b of g.nodes){
  const q=M.anvilleSectionSequence(id,r,a.id,b.id);verify(q);
  assert.equal(q.sections[0].id,a.id);assert.equal(q.sections.at(-1).id,b.id);
  assert.equal(q.transitions.length,q.sections.length-1);
  q.transitions.forEach((e,i)=>{
   assert.equal(e.from,q.sections[i].id);assert.equal(e.to,q.sections[i+1].id);
   assert.equal(e.routable,false);assert.equal(e.tileVerified,false);
   assert.equal(e.fromTile,null);assert.equal(e.toTile,null);
  });
 }
 for(const q of [M.anvilleSectionSequence(id,r,'missing','town'),M.anvilleSectionSequence(id,r,'town','missing'),M.anvilleSectionSequence(id,{id:'unova:route-8'},'town','north')]){
  verify(q);assert.equal(q.sections.length,0);assert.equal(q.transitions.length,0);
 }
});

test('Historical silhouette uncertainty only demotes ambiguous blocked cells',()=>{
 const raw=S.wikiCandidate({rawEnvelopes:true}),q=S.wikiCandidate(),u=q.boundaryUncertainty;
 const keys=new Set(u.positions.map(p=>p.col+','+p.row));
 assert.equal(keys.size,121);
 assert.equal(q.map.counts.unknown,raw.map.counts.unknown+keys.size);
 assert.equal(q.map.counts.candidate,raw.map.counts.candidate-keys.size);
 assert.equal(q.map.counts.reviewed,0);
 assert.equal(raw.map.cells.length,q.map.cells.length);
 for(const [i,p] of q.map.cells.entries()){
   const original=raw.map.cells[i];
   assert.equal(p.col,original.col);assert.equal(p.row,original.row);
   if(keys.has(p.col+','+p.row)){assert.equal(original.terrain,'blocked');assert.equal(p.terrain,'unknown');assert.equal(p.status,'unknown');}
   else {assert.equal(p.terrain,original.terrain);assert.equal(p.status,original.status);}
 }
 assert.deepEqual(q.path.steps,raw.path.steps);
 assert.equal(q.routable,false);assert.equal(q.path.routable,false);
 assert.match(S.render(null,null),/silhouette-edge cells kept unknown/);
});
test('Historical reference panel validates source bounds and rejects unordered corridor evidence',()=>{
 assert.equal(S.wikiPanel.imageObject,74);assert.equal(S.wikiPanel.width,339);assert.equal(S.wikiPanel.height,344);
 assert.equal(S.wikiFeatures.length,14);
 for(const f of S.wikiFeatures){assert.equal(f.reviewed,false);for(const [x,y] of f.points)assert.ok(x>=0&&x<=339&&y>=0&&y<=344);}
 assert.equal(S.wikiCorridor({corridorSteps:9,edges:[]}),null);
 assert.equal(S.compare(null,null).status,'missing-local-evidence');
 assert.equal(S.compare(null,null).reviewed,false);
 assert.doesNotMatch(S.render(null,null),/<img|<iframe/);
});

test('Measured ground-contact trial refines eastern boundary without altering historical canopy or certifying collision',()=>{
 const route={id:'unova:anville-town'},previous=S.alignmentReview(route,.25,{canopyEnvelope:true}),q=S.alignmentReview(route,.25);
 assert.equal(previous.planes[0].groundContactTrial,false);assert.equal(q.planes[0].groundContactTrial,true);
 assert.deepEqual(previous.north.edgeCounts,{compatible:46,contradiction:0,unresolved:10,outside:0});
 assert.deepEqual(q.north.edgeCounts,{compatible:51,contradiction:0,unresolved:5,outside:0});
 assert.deepEqual(q.north.groups.map(g=>[g.source,g.positions.length,g.affectedEdges]),[['continuous-town-lawn + sw-house-envelope',3,4],['continuous-town-lawn + north-house-envelope',1,1]]);
 assert.deepEqual(q.south,previous.south);
 assert.deepEqual(q.grid,previous.grid);
 assert.equal(S.wikiCandidate().groundContactTrial,false);
 for(const v of [previous,q])assert.ok(v.planes.every(p=>!p.routable&&p.map.counts.reviewed===0));
});

test('Independent approximate house frontage displacement disagrees with terrain-mask fit',()=>{
 const route={id:'unova:anville-town'},q=S.alignmentReview(route,.25),a=q.frontage;
 assert.deepEqual(a.delta,{x:37,y:-59});assert.equal(a.candidates.length,25);
 assert.deepEqual([a.best.dx,a.best.dy,a.best.compatibleEdges],[5,-10,40]);
 assert.deepEqual([a.terrainFit.dx,a.terrainFit.dy,a.terrainFit.compatibleEdges],[5,-9,51]);
 assert.ok(a.best.residual<a.terrainFit.residual);assert.equal(a.disagree,true);
 assert.ok(!a.reviewed&&!a.routable&&!a.joined);
 assert.equal(S.alignmentReview(route,-.25).frontage.best.dy,-10);
 assert.equal(q.north.edgeCounts.unresolved,5);
});
