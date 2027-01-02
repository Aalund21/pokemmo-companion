/* Read-only walking plans. A destination name, floor hint or click rectangle never grants movement. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-tile-path.js'),require('./v5-route-tools.js'),require('./v5-challenge.js'),require('./v5-challenge-reference.js'));
 else root.V5GuideWalk=factory(V5TilePath,V5RouteTools,V5Challenge,V5ChallengeReference);
})(globalThis,function(T,R,C,reference){
'use strict';
const text=s=>typeof s==='string'&&s.trim().length>0&&s.length<=500;
const same=(p,q)=>p.mapId===q.mapId&&p.col===q.col&&p.row===q.row;
const tile=p=>JSON.stringify([p.mapId,p.col,p.row]);
const fail=(reason,pin=null)=>({reason,pin,result:null});
const empty=()=>({stops:[],passages:[]});
const types=['Door','Stairs up','Stairs down','Ladder up','Ladder down','Exit'];
function belongs(m,r){
 const ids=[m.candidateEvidence?.routeId,m.visualReference?.routeId].filter(Boolean);
 return m.region===r.region&&(ids.length?ids.every(id=>id===r.id):m.title.trim().toLowerCase()===r.name.trim().toLowerCase());
}
function current(m,p){
 if(!m||!text(p?.revision)||p.revision!==m.tileGrid.revision)return false;
 try{T.center(m.tileGrid,p);return true}catch{return false}
}
function exactPortal(m,p){
 if(!current(m,p)||!T.landmarkPortalCurrent(m,p))return false;
 const ref=T.portalRef(m,p);
 return p.kind===ref.kind&&p.label===ref.label&&m.tileGrid.portals.filter(q=>p.col===q.col&&p.row===q.row).length===1;
}
// Optional session-only reviews are kept out of atlas links and completion data.
// Each row is bound to a current grid revision, with explicit field and story rules.
function readReview(data,route){
 if(data?.version!==1||data.areaId!==route.id||!Array.isArray(data.stops)||!Array.isArray(data.passages)||
    data.stops.length>500||data.passages.length>1000)throw Error('Choose a version 1 review for this area.');
 const point=p=>text(p?.mapId)&&text(p.revision)&&Number.isInteger(p.col)&&Number.isInteger(p.row)&&p.col>=0&&p.row>=0;
 for(const row of [...data.stops,...data.passages]){
  if(!row||row.reviewed!==true||!text(row.source)||![row.after,row.requires].every(xs=>Array.isArray(xs)&&xs.length<=20&&xs.every(text)&&new Set(xs).size===xs.length)||
    row.until!==undefined&&!text(row.until)||row.visit!==undefined&&!text(row.visit))throw Error('Missing review source, field requirements or story rules.');
 }
 for(const s of data.stops){
  const k=JSON.parse(s.key);
  if(!Array.isArray(k)||k.length!==3||k[0]!==route.id||!['guide-action','story','items','trainers'].includes(k[1])||!text(k[2])||
     JSON.stringify(k)!==s.key||!point(s.point)||!['stand','interact'].includes(s.mode)||k[1]==='trainers'&&s.mode!=='interact')throw Error('Invalid objective or standing tile.');
 }
 for(const p of data.passages){
  if(!types.includes(p.type)||![p.from,p.to].every(x=>point(x)&&text(x.label)&&text(x.kind))||p.from.mapId===p.to.mapId||
     p.type==='Exit'&&(!text(p.destination)||!p.after.length))throw Error('Invalid directional passage or exit gate.');
 }
 return data;
}
// Use only the current run's observed story records. Display order alone is advisory.
function gate(row,events,visit,abilities){
 if(row.visit!==undefined&&row.visit!==visit.current.id)return false;
 if(!row.requires.every(s=>abilities.has(s.trim().toLowerCase())))return false;
 let at=-1;
 for(const id of row.after){
  const e=events.get(id);
  if(!e||e.state!=='observed'||!Number.isSafeInteger(e.at)||e.at<=at)return false;
  at=e.at;
 }
 if(row.until!==undefined){
  const end=events.get(row.until);
  if(!end||end.seen||!['awaiting-observation','needs-evidence'].includes(end.state))return false;
 }
 return true;
}
function storyEvents(route,run,routes,history,now){
 const rows=C.storySequenceEvidence(run,route.region,routes,history,null,null,now);
 const events=new Map(),refs=new Map([...reference.objectives,...reference.storyReviewCandidates].map(x=>[x.id,x]));
 // Restrict once by the same run and time window; preserve malformed-but-
 // comparable timestamps and duplicate records for the original fail-closed
 // per-objective checks. Never retain this index across calls or edits.
 const historyByArea=new Map();
 if(rows.some(row=>refs.has(row.id)))history.forEach(h=>{
  if(h.runId!==run.id||!(h.at>=run.startedAt&&h.at<=now))return;
  const items=historyByArea.get(h.areaId)||[];items.push(h);historyByArea.set(h.areaId,items);
 });
 for(const row of rows){
  const ref=refs.get(row.id);
  if(!ref)continue;
  const keys=ref.targets.length?ref.targets.map(t=>JSON.stringify([row.areaId,...t])):
   [JSON.stringify([row.areaId,row.kind==='review'?'guide-action':'story',row.id])];
  const hits=(historyByArea.get(row.areaId)||[]).filter(h=>keys.includes(h.objective));
  const valid=hits.length===keys.length&&keys.every(k=>hits.filter(h=>h.objective===k&&Number.isSafeInteger(h.at)).length===1);
  events.set(row.id,{state:row.evidenceState,seen:hits.length>0,at:valid?Math.max(...hits.map(h=>h.at)):null,keys});
 }
 return events;
}
function passages(maps,links,review,allowed,route,exit,routes){
 const by=new Map(maps.map(m=>[m.id,m])),out=[],reserved=new Set(review.passages.map(p=>tile(p.from)));
 const source=m=>m&&belongs(m,route);
 // Unscoped atlas connections are intentionally insufficient. Respect recorded
 // direction and revalidate both endpoint revisions and the original evidence.
 for(const l of links){
  const a=by.get(l.from?.mapId),b=by.get(l.to?.mapId);
  if(!source(a)||!source(b)||reserved.has(tile(l.from))||l.kind||(!l.passage&&!l.section))continue;
  if(exactPortal(a,l.from)&&exactPortal(b,l.to)&&T.sectionLinkValid(l,a,b))out.push(l);
 }
 for(const p of review.passages){
  const a=by.get(p.from.mapId),b=by.get(p.to.mapId);
  if(!source(a)||!b||!exactPortal(a,p.from)||!exactPortal(b,p.to)||!allowed(p))continue;
  if(p.type==='Exit'){
   if(!exit||exit.id!==p.destination||!belongs(b,exit)||source(b)||!['Exit','Portal'].includes(p.from.kind)||!['Entrance','Portal'].includes(p.to.kind))continue;
   const edges=R.connections(routes).edges.filter(e=>e.from===route.id&&e.to===exit.id);
   if(edges.length!==1)continue;
   // Only the existing player-confirmed north handoff has an unknown
   // legacy field list. It still needs a separately reviewed tile pair,
   // explicit field requirements and the chronological opening events.
   if(edges[0].requires===null){
    if(route.id!=='unova:nuvema-town'||exit.id!=='unova:route-1'||edges[0].direction!=='north'||
       p.nativeExit!=='verified:nuvema-north'||JSON.stringify(p.after)!==JSON.stringify(['nuvema-starter','nuvema-bianca','nuvema-cheren','nuvema-dex']))continue;
   }else if(!edges[0].requires.every(x=>p.requires.includes(x)))continue;
  }else{
   if(!source(b))continue;
   if(p.type==='Door'){
    if(![p.from.kind,p.to.kind].every(k=>['Exit','Entrance','Portal'].includes(k)))continue;
   }else if(!T.physicalFloor(a)||!T.physicalFloor(b)||T.sameFloor(a,b)||
    ![p.from.kind,p.to.kind].every(k=>k===p.type.split(' ')[0]))continue;
  }
  // This link lives for one calculation only. Never persist a gated passage
  // as an unconditional atlas link or mark it stateIndependent.
  out.push({from:p.from,to:p.to,requires:p.requires,guideType:p.type});
 }
 if(exit){
  const matches=R.portalCoverage(routes,maps,links,T).rows.filter(x=>x.from===route.id&&x.to===exit.id);
  if(matches.length===1&&matches[0].confirmed===1)for(const m of matches[0].matches){
   if(!m.reviewed||!m.requirementsMet||m.routeReference?.key!==matches[0].key||!text(m.routeReference?.note))continue;
   const l=links[m.index];
   const a=by.get(l.from.mapId),b=by.get(l.to.mapId);
   if(!reserved.has(tile(l.from))&&source(a)&&b&&belongs(b,exit)&&exactPortal(a,l.from)&&exactPortal(b,l.to))out.push(l);
  }
 }
 const unique=new Map();
 for(const l of out){
  const k=tile(l.from),prev=unique.get(k);
  unique.set(k,prev===undefined?l:null);
 }
 return [...unique.values()].filter(Boolean);
}
function prepareMap(m,patrol,occupied){
 const g=T.validate(m.tileGrid),cells=g.cells.slice(),blocked=new Set();
 const block=p=>{T.center(g,p);const i=p.row*g.cols+p.col;blocked.add(i);cells[i]='blocked'};
 for(const x of m.markers)if(['Trainer','NPC'].includes(x.kind))block(T.cellAt(g,x));
 for(const t of g.trainers||[])for(const p of t.poses)block(p);
 for(const p of patrol)if(p.mapId===m.id&&p.revision===g.revision)for(const q of p.poses||[])block(q);
 for(const p of occupied)if(p.mapId===m.id)block(p);
 // Keep timers on unoccupied tiles. A clearance cannot clear an actor.
 return {...m,tileGrid:{...g,cells,obstacles:(g.obstacles||[]).filter(o=>!blocked.has(o.row*g.cols+o.col))}};
}
function plan({route,routes=[route],target,prior=[],ctx,history=[],maps,links=[],owner,access=[],position,patrol=[],review,avoidEncounters=false,now=Date.now()}){
 try{
  const run=ctx.run,visit=C.storyGuideVisit(run,route,now);
  if(!text(owner)||!visit.valid||!Number.isSafeInteger(run.startedAt)||run.startedAt>now)return fail('visit');
  const extra=review?readReview(review,route):empty();
  const available=Array.isArray(access)?access:access.byRegion?.[route.region]||[];
  const abilities=new Set(available.map(x=>x.trim().toLowerCase()));
  const events=review?storyEvents(route,run,routes,history,now):new Map();
  const allowed=p=>gate(p,events,visit,abilities);
  let exit=null;
  if(target?.exit){
   if(ctx.exitBlock)return fail('exit-locked');
   const next=C.guideStoryHandoff(run,route,routes,C.storySequenceEvidence(run,route.region,routes,history,null,null,now),ctx.exitBlock,now);
   if(!next||next.advisory||next.travel||next.area.id!==target.exit)return fail('exit-locked');
   exit=next.area;
  }else if(!text(target)||(ctx.blockedObjectives||[]).some(x=>x.key===target))return fail('blocked');
  const local=maps.filter(m=>m.owner===owner&&m.tileGrid&&text(m.tileGrid.revision)&&T.sourceGridEligible(m)&&
   (belongs(m,route)||exit&&belongs(m,exit)));
  if(!local.length)return fail('grid');
  const by=new Map(local.map(m=>[m.id,m]));
  if(by.size!==local.length)return fail('ambiguous-map');
  const mapped=R.mappedObjectives([route],local,ctx.checks);
  const manual=R.manualNavigationStatus(position,local,T);
  const latest=history.filter(h=>h.runId===run.id&&Number.isSafeInteger(h.at)&&h.at>=visit.at&&h.at<=now)
   .reduce((t,h)=>Math.max(t,h.at),visit.at);
  function stop(key,previous){
   const ref=R.checkpoint([route],key);
   if(ref){
    const stage=C.storyGuideTarget(run,route,ref.kind,ref.entry.id,now);
    if(stage&&stage.state!=='active'||ref.entry.identityUnknown||ref.entry.stageUnresolved)return {error:'visit'};
    if(ref.entry.choiceGroup&&!previous&&!(run.choices||[]).some(x=>x.group===JSON.stringify([route.id,ref.entry.choiceGroup])&&x.key===key))return {error:'choice'};
   }
   const hits=mapped.filter(x=>x.key===key),reviews=extra.stops.filter(x=>x.key===key);
   if(hits.length>1||reviews.length>1||hits.length&&reviews.length)return {error:'ambiguous-objective'};
   const x=hits[0],s=reviews[0];
   if(x){
    if(!x.valid||x.conflict||x.excluded||x.repeatable||!(previous?x.done:x.routeAllowed))return {error:'checkpoint'};
    const m=by.get(x.mapId),marker=m.markers[x.index],point={mapId:m.id,...T.cellAt(m.tileGrid,marker)};
    if(!belongs(m,route))return {error:'area'};
    if(R.guidePatrolTarget(route,m,x,point,patrol))return {error:'moving'};
    if(!R.objectiveAccess(x,access).allowed)return {error:'access'};
    return {point,interact:['NPC','Trainer'].includes(marker.kind)};
   }
   if(!s)return {error:'objective'};
   const m=by.get(s.point.mapId);
   if(!current(m,s.point)||!belongs(m,route))return {error:'stale-objective'};
   if(!allowed(s))return {error:'story-gate'};
   const event=[...events.values()].find(e=>e.keys.includes(key));
   if(ref){
    const c=R.completion(route,ref.kind,ref.entry,ctx.checks);
    if(ref.entry.repeat||c.conflict||c.excluded||
     !(previous?c.done:c.routeAllowed)||!R.objectiveAccess({...ref,valid:true},access).allowed)return {error:'access'};
    if(R.guidePatrolTarget(route,m,{...ref,valid:true,mapId:m.id},s.point,patrol))return {error:'moving'};
   }else if(!event||!(previous?event.state==='observed':['awaiting-observation','needs-evidence'].includes(event.state)))return {error:'unbound-story'};
   return {point:s.point,interact:s.mode==='interact'};
  }
  const end=exit?null:stop(target,false);
  if(end?.error)return fail(end.error);
  const edges=passages(local,links,extra,allowed,route,exit,routes);
  const exits=exit?edges.filter(l=>belongs(by.get(l.to.mapId),exit)):[];
  if(exit&&exits.length!==1)return fail('exit-pair');
  const pin=exit?exits[0].to:end.point;
  let from=null,source='previous';
  if(manual.current&&position.at>=latest&&position.at<=now&&belongs(by.get(position.mapId),route)){
   from=manual.point;source='manual';
  }else if(prior.length===1){
   const last=stop(prior[0],true);
   if(!last.error&&!last.interact&&(!history.length||history.some(h=>h.runId===run.id&&h.areaId===route.id&&h.at===latest&&h.objective===prior[0])))from=last.point;
  }
  if(!from)return fail('start',exit?null:pin);
  const occupied=extra.stops.filter(s=>s.mode==='interact'&&current(by.get(s.point.mapId),s.point)).map(s=>s.point);
  const safe=local.map(m=>prepareMap(m,patrol,occupied));
  const portals=new Map(safe.map(m=>[m.id,new Set(m.tileGrid.portals.map(p=>p.row*m.tileGrid.cols+p.col))]));
  if(!exit&&!end.interact&&portals.get(pin.mapId).has(pin.row*by.get(pin.mapId).tileGrid.cols+pin.col))return fail('trigger-tile');
  const departures=new Set(edges.map(l=>tile(l.from)));
  const walkEdge=(id,i,j,landed)=>{
   const blocked=portals.get(id);
   if(!landed&&blocked.has(i))return false;
   if(!blocked.has(j))return true;
   const cols=by.get(id).tileGrid.cols;
   return departures.has(tile({mapId:id,col:j%cols,row:Math.floor(j/cols)}));
  };
  const targets=[];
  if(end?.interact){
   const g=by.get(pin.mapId).tileGrid;
   for(const [dc,dr,id] of [[0,1,'north'],[-1,0,'east'],[0,-1,'south'],[1,0,'west']]){
    const col=pin.col+dc,row=pin.row+dr;
    if(col>=0&&row>=0&&col<g.cols&&row<g.rows&&!portals.get(pin.mapId).has(row*g.cols+col))
     targets.push({id,point:{mapId:pin.mapId,col,row}});
   }
  }else targets.push({id:'stand',point:pin});
  const batch=T.multiFindBatch(safe,edges,from,targets,access,run.rules.avoid===true,avoidEncounters,now,walkEdge);
  if(!batch.best)return fail(batch.rows.some(x=>x.error)?'grid-review':'no-path',exit?null:pin);
  const {result,id}=batch.best;
  if(exit&&!result.crossings.some(c=>same(c.from,exits[0].from)&&same(c.to,exits[0].to)))return fail('exit-pair');
  for(const c of result.crossings){
   const link=edges.find(l=>same(l.from,c.from)&&same(l.to,c.to));
   if(link?.guideType)c.kind=link.guideType;
  }
  return {result,pin,source,facing:id==='stand'?null:id,reason:null};
 }catch{return fail('review')}
}
return {plan,readReview,storyEvents};
});
