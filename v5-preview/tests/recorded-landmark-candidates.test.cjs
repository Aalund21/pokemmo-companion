const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
const input={confirmed:true,cols:8,rows:8,origin:[0,0],alongX:[1,0],alongY:[0,1],check:{col:4,row:4,point:[.5,.5]}};
test('recorded landmark review associates exact frame item evidence and exposes candidate terrain suggestions without activating markers',()=>{
 const route='unova:relic-castle',q=A.groundRecordedMarkerReview(route,'rc-c-b1-revive-ground',input,5,T),r=q.rows.find(x=>x.label==='Revive candidate before pickup');assert.ok(r);assert.equal(r.observationId,'rc-c-revive');assert.equal(r.positionVerified,false);assert.equal(r.walkable,false);assert.ok(r.cells.length);assert.ok(r.cells.every(c=>typeof c.suggestion==='string'));assert.equal(r.masked+r.unmasked,r.cells.length);
 const b=A.groundRecordedMarkerReview(route,'rc-d-b2-fire-spin-ground',input,5,T);for(const x of b.rows){assert.equal(x.masked,x.cells.filter(c=>c.suggestion==='Masked / occluded').length);if(x.masked)assert.match(x.status,/Masked candidate/)}assert.ok(q.rows.filter(x=>x.kind==='player').every(x=>!x.observationId));
});
test('larger source uncertainty cannot silently remove masked candidate flags',()=>{
 const route='unova:relic-castle',patches=A.recordedGroundGeometry(route);let count=0;for(const p of patches){const q=A.groundRecordedMarkerReview(route,p.id,input,10,T);for(const x of q.rows){if(x.masked){count++;assert.match(x.status,/review required/);assert.equal(x.positionVerified,false)}}}assert.ok(count>0);
});

test('assembly landmark suggestions keep source coordinates and reject masked or conflicting cells without saving',()=>{
 const p=A.recordedGroundGeometry('unova:relic-castle').find(x=>x.id==='rc-c-b1-revive-ground'),q=A.groundTileSingleAssembly(p,input,T),before=JSON.stringify(q),r=A.groundObjectSuggestions(q).find(x=>x.label==='Revive candidate before pickup');assert.ok(r);assert.equal(r.patchId,p.id);assert.equal(r.positionVerified,false);assert.equal(r.routeEnabled,false);assert.equal(JSON.stringify(q),before);assert.ok(r.cell);const c=q.cells[r.cell.row*q.canvas.cols+r.cell.col];c.status='Conflicting suggestions';assert.equal(A.groundObjectSuggestions(q).find(x=>x.label===r.label).canPrepare,false);c.status='Single source';c.observations.find(x=>x.patchId===p.id).suggestion='Masked / occluded';assert.equal(A.groundObjectSuggestions(q).find(x=>x.label===r.label).status,'Occluded source tile');
});


test('landmark handoff distinguishes reviewed, relocated, duplicate and stale source observations',()=>{
 const p=A.recordedGroundGeometry('unova:relic-castle').find(x=>x.id==='rc-c-b1-revive-ground'),q=A.groundTileSingleAssembly(p,input,T),m=A.groundObjectSuggestions(q).find(x=>x.label==='Revive candidate before pickup'),evidence=m.clip+' @ '+m.at+'s · '+m.patchId;
 const f={...m.cell,kind:m.kind,label:m.label,patchId:m.patchId,evidence,note:'Synthetic direct observation',confirmed:true};const original=A.groundObjectRecord(q,f),find=records=>A.groundObjectSuggestionReview(q,records,[],T).rows.find(x=>x.label===m.label);
 assert.equal(find([original]).state,'Source position reviewed');assert.equal(find([original]).canPrepare,false);assert.deepEqual(find([original]).pending,['Interaction position']);
 const another=A.groundObjectRecord(q,{...f,col:(f.col+1)%q.canvas.cols});assert.equal(find([another]).state,'Different position reviewed — compare');assert.equal(find([original,another]).state,'Multiple matching observations — compare');
 const wrong=A.groundObjectRecord(q,{...f,evidence:'Different recording'});assert.equal(find([wrong]).recordKeys.length,0);assert.equal(find([{...original,signature:'outdated'}]).recordKeys.length,0);
});


test('editing a current object preserves its source, replaces only that record and rejects stale edits',()=>{
 const p=A.recordedGroundGeometry('unova:relic-castle').find(x=>x.id==='rc-c-b1-revive-ground'),q=A.groundTileSingleAssembly(p,input,T),m=A.groundObjectSuggestions(q).find(x=>x.label==='Revive candidate before pickup');const f={...m.cell,kind:m.kind,label:m.label,patchId:m.patchId,evidence:'Synthetic source',note:'Initial review',confirmed:true};const old=A.groundObjectRecord(q,f),other=A.groundObjectRecord(q,{...f,label:'Another object'}),records=[old,other],edit={...f,replaceKey:old.key,replaceContext:old.context,interaction:{...m.cell},note:'Interaction reviewed'};
 const next=A.groundObjectReplace(q,records,edit,[],T);assert.equal(next.length,2);assert.deepEqual(next[0].interaction,m.cell);assert.notEqual(next[0].key,old.key);assert.equal(next[1],other);assert.equal(records[0],old);assert.throws(()=>A.groundObjectReplace(q,next,edit,[],T));assert.throws(()=>A.groundObjectReplace(q,records,{...edit,evidence:'Different source'},[],T));assert.throws(()=>A.groundObjectReplace(q,records,{...edit,replaceContext:'stale'},[],T));assert.throws(()=>A.groundObjectReplace(q,records,{...edit,label:other.label,interaction:null},[],T));
});


test('recorded candidates appear in a separate selectable review layer and tile inspection, never in active object or occupancy data',()=>{
 const route='unova:relic-castle',p=A.recordedGroundGeometry(route).find(x=>x.id==='rc-c-b1-revive-ground'),q=A.groundTileSingleAssembly(p,input,T),bundle=A.groundNavigationCandidate(route,[q],[],[],[],T),c=bundle.canvases[0],m=c.landmarkCandidates.find(x=>x.label==='Revive candidate before pickup');assert.ok(m.cell);assert.equal(c.objects.length,0);assert.equal(c.objectives.length,0);assert.equal(c.cells[m.cell.row*c.canvas.cols+m.cell.col].occupied,false);assert.equal(m.routeEnabled,false);
 const svg=A.groundLayeredMap(bundle,c.id,['landmarks'],T).svg;assert.match(svg,/data-layer="landmarks"/);assert.match(svg,/Revive candidate before pickup/);assert.doesNotMatch(A.groundLayeredMap(bundle,c.id,['objects'],T).svg,/Revive candidate before pickup/);const x=A.groundTileInspect(bundle,c.id,{context:c.context,...m.cell});assert.ok(x.landmarkCandidates.some(v=>v.label===m.label));assert.equal(x.objects.length,0);
});


test('source surface evidence is inspectable and independently toggleable without classifying collision',()=>{
 const route='unova:relic-castle',p=A.recordedGroundGeometry(route).find(x=>x.id==='rc-c-b1-revive-ground'),q=A.groundTileSingleAssembly(p,input,T),bundle=A.groundNavigationCandidate(route,[q],[],[],[],T),c=bundle.canvases[0],m=c.cells.find(x=>x.sourceObservations.some(o=>o.suggestion==='Visible surface — collision unverified'));assert.ok(m);assert.equal(m.terrain,'unknown');assert.equal(c.counts.reviewed,0);assert.equal(m.sourceObservations[0].patchId,p.id);assert.notEqual(m.sourceObservations[0].surface,q.cells[m.row*c.canvas.cols+m.col].observations[0].surface);
 const x=A.groundTileInspect(bundle,c.id,{context:c.context,col:m.col,row:m.row});assert.equal(x.cell.sourceObservations[0].at,p.at);assert.match(A.groundLayeredMap(bundle,c.id,['surface-evidence'],T).svg,/data-layer="surface-evidence"/);assert.doesNotMatch(A.groundLayeredMap(bundle,c.id,['terrain'],T).svg,/data-layer="surface-evidence"/);assert.equal(bundle.routeEnabled,false);
});


test('direct tile inspection saves only to the matching current canvas and source signature',()=>{
 const route='unova:relic-castle',p=A.recordedGroundGeometry(route).find(x=>x.id==='rc-c-b1-revive-ground'),q=A.groundTileSingleAssembly(p,input,T),b=A.groundNavigationCandidate(route,[q],[],[],[],T),c=b.canvases[0],x=c.cells.find(x=>x.sourceObservations.length);const f={context:c.context,signature:x.sourceSignature,col:x.col,row:x.row,patchId:p.id,mode:'walk-observed',terrain:'walk',evidence:'Synthetic movement reference',note:'Synthetic direct movement',confirmed:true};const records=A.groundFieldSaveAt([q],[],f,T);assert.equal(records.length,1);assert.equal(A.groundFieldReview(q,records,T).reviewed,1);assert.throws(()=>A.groundFieldSaveAt([q],[],{...f,signature:'stale'},T));assert.throws(()=>A.groundFieldSaveAt([q,q],[],f,T));assert.throws(()=>A.groundFieldSaveAt([q],[],{...f,confirmed:false},T));const after=A.groundNavigationCandidate(route,[q],[],records,[],T).canvases[0];assert.equal(after.cells[x.row*c.canvas.cols+x.col].fieldObservations[0].terrain,'walk');assert.equal(after.routeEnabled,false);
});
