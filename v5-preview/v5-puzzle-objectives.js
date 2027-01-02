/* Objective-specific reference selection, never a confirmed tile route. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-puzzle-references.js'):root.V5PuzzleReferences);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleObjectives=a})(globalThis,function(R){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Only explicit target bindings; no inference from fuzzy names or arbitrary floor labels.
// Checkpoint indices refer to the existing source-listed sequence, not game commands.
const bindings={
 'hoenn:abandoned-ship':{
  'item:b1f-locked-rooms-room-1-key-2':[0,1,2],
  'item:b1f-locked-rooms-room-4-key-4':[0,1,2,3],
  'item:b1f-locked-rooms-room-6-key-5':[0,1,2,3,4],
  'item:b1f-locked-rooms-room-2-key-3':[0,1,2,3,4,5],
  'item:b1f-locked-rooms-scanner-6':[0,1,2,3,4,5,6]
 },
 'kanto:pokemon-mansion':{'item:secret-key-14':[0,1,2]},
 'kanto:silph-co':{
  'item:5f-card-key':[0],'item:7f-lapras':[1],
  'trainer:npc:kanto:silph-co:7f-rival-gary':[1],
  'trainer:npc:kanto:silph-co:11f-boss-giovanni':[3],
  'item:11f-master-ball':[3]
 },
 'hoenn:mirage-tower':{'item:4f-claw-fossil':[0,1,2],'item:4f-root-fossil':[0,1,2]},
 'sinnoh:solaceon-ruins':{'item:hm-defog':[0,1,2,3,4,5,6],'item:mind-plate':[0,1,2,3,4,5,6],'item:nugget':[0,1,2,3,4,5,6],'item:potion':[0,1,2,3,4,5,6]},
 'johto:ilex-forest':{'item:cut':[0,1]},
 'johto:ice-path':{'item:waterfall':[0,1]}
};
function choices(route){
 if(!R.reference(route?.id))return [];
 const rows=[];
 for(const [kind,items] of [['item',route.items],['trainer',route.trainers]]){
  if(!Array.isArray(items))continue;
  const counts=new Map();for(const x of items)counts.set(x?.id,(counts.get(x?.id)||0)+1);
  for(const x of items)if(typeof x?.id==='string'&&counts.get(x.id)===1&&typeof x.name==='string')rows.push({id:kind+':'+x.id,kind,name:x.name,floor:x.floor||null,location:x.location||null,requires:Array.isArray(x.requires)?x.requires.slice():null,choiceGroup:x.choiceGroup||null});
 }
 // A connection is a reference target, not necessarily an accessible exit.
 const cs=Array.isArray(route.connections)?route.connections:[];
 for(let n=0;n<cs.length;n++){const x=cs[n];if(x?.referenceOnly!==true&&typeof x?.name==='string')rows.push({id:'connection:'+n,kind:'connection',name:x.name,floor:null,location:x.direction||null,requires:Array.isArray(x.requires)?x.requires.slice():null,choiceGroup:null});}
 return rows;
}
// A checkpoint is a previously recorded acquisition, not proof that the key
// is still in the bag, a door is open, or the character is in that room.
const acquisitionSteps={
 'hoenn:abandoned-ship':{2:'b1f-locked-rooms-room-1-key-2',3:'b1f-locked-rooms-room-4-key-4',4:'b1f-locked-rooms-room-6-key-5',5:'b1f-locked-rooms-room-2-key-3',6:'b1f-locked-rooms-scanner-6'},
 'kanto:silph-co':{0:'5f-card-key'},
 'kanto:pokemon-mansion':{2:'secret-key-14'},
 'johto:ice-path':{1:'waterfall'},
 'johto:ilex-forest':{1:'cut'}
};
function progress(route,target,checks){
 if(target.kind==='connection')return 'not-tracked';
 const kind=target.kind==='item'?'items':'trainers',id=target.id.slice(target.kind.length+1);
 const entries=(route[kind]||[]).filter(x=>x.id===id);
 if(entries.length!==1)return 'unknown';
 const entry=entries[0],read=x=>checks?.[JSON.stringify([route.id,kind,x.id])]===true;
 if(kind==='items'&&entry.choiceGroup){
  const chosen=route.items.filter(x=>x.choiceGroup===entry.choiceGroup&&read(x));
  if(chosen.length>1)return 'conflicting-choice';
  if(chosen.length===1&&chosen[0].id!==id)return 'alternative-recorded';
 }
 if(read(entry))return kind==='items'&&entry.repeat?'previously-collected-repeatable':'recorded-complete';
 return 'not-recorded';
}
// Access guidance consumes the same regional field-rule snapshot as the atlas.
// Unknown requirements and unconfirmed item/story conditions never unlock a route.
const clean=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^bicycle$/,'bike');
// Exact source location names, plus reviewed explicit qualifiers. Do not
// fuzzy-match a nearby town when the actual acquisition area is missing.
const aliases={
 'Kanto|Pokémon Tower, Lavender Town, 1F':'kanto:pokemon-tower',
 'Unova|Celestial Tower rooftop':'unova:celestial-tower',
 'Unova|Pinwheel Forest area':'unova:pinwheel-forest',
 'Kanto|S.S. Anne':'kanto:s-s-anne'
};
function acquisitionArea(region,location,routes){
 if(typeof location!=='string'||!location.trim()||!Array.isArray(routes)||routes.length>2000)return null;
 const exact=routes.filter(r=>r?.region===region&&r.name===location);
 const alias=aliases[region+'|'+location];
 const rows=exact.length?exact:alias?routes.filter(r=>r?.region===region&&r.id===alias):[];
 return rows.length===1&&routes.filter(r=>r?.id===rows[0].id).length===1?{id:rows[0].id,name:rows[0].name,region,referenceOnly:true}:null;
}
// The bounded review may compare many directed chains over the same
// regional source catalog. Keep its graph local to this synchronous call,
// and still evaluate every leg with the exact requested access rules.
function referenceQuery(rows,tools){
 let graph;
 return (from,to,options)=>typeof tools.connections==='function'&&typeof tools.referencePathFromConnections==='function'
  ?tools.referencePathFromConnections(graph??=tools.connections(rows),from,to,options)
  :tools.referencePath(rows,from,to,options);
}
// These are hypothetical area-to-area reference chains. They cannot establish
// actual player location, walkability, story access, travel time or reversibility.
function acquisitionApproaches(route,destination,context){
 if(!destination||typeof context?.tools?.referencePath!=='function'||!Array.isArray(context.routes)||context.routes.length>2000)return null;
 const rows=context.routes.filter(x=>x.region===route.region);
 const ids=new Set(rows.map(x=>x.id));
 if(ids.size!==rows.length||!ids.has(route.id)||!ids.has(destination.id)||destination.region!==route.region)return null;
 if(route.id===destination.id)return {status:'same-area-reference',outbound:[],returning:[],routable:false};
 const available=context.snapshot==null?null:context.snapshot.byRegion?.[route.region]||[],path=referenceQuery(rows,context.tools);
 const list=(from,to)=>{
  const result=[],seen=new Set();
  function add(q,mode){
   if(q.status!=='Source-listed chain')return;
   const key=JSON.stringify(q.steps.map(x=>[x.from,x.to,x.direction,x.requires]));
   if(seen.has(key))return;seen.add(key);
   const access=new Set((available||[]).map(clean));
   result.push({mode,areas:[from,...q.steps.map(x=>x.to)],names:[rows.find(x=>x.id===from).name,...q.steps.map(x=>rows.find(y=>y.id===x.to).name)],required:q.required.slice(),missing:available===null?null:q.required.filter(x=>!access.has(clean(x))),unknownRequirements:q.unknownRequirements,throughWarnings:q.throughWarnings.map(x=>({area:x.area,note:x.note})),routable:false});
  }
  if(available!==null)add(path(from,to,{available,avoidUnreviewedThrough:true}),'field-filtered-reference');
  add(path(from,to,{available:null}),'unrestricted-reference');
  return result;
 };
 return {status:'reference-only',outbound:list(route.id,destination.id),returning:list(destination.id,route.id),routable:false};
}
// Bounded analysis of candidate outbound chains, not a global reachability proof.
// In particular a missing ability on the RETURN leg is not a prerequisite
// for obtaining that same ability on the outbound leg.
function dependencyReview(route,ability,context,initialApproaches=null){
 const refs=Array.isArray(context?.hmEntries)?context.hmEntries:[],rows=[],memo=new Map(),maxNodes=12,maxDepth=4;
 let truncated=false;
 function visit(name,ancestors,depth,provided){
  const key=clean(name);
  if(ancestors.some(x=>clean(x)===key))return {ability:name,status:'candidate-cycle',cycle:[...ancestors,name],options:[]};
  if(depth>=maxDepth||rows.length>=maxNodes){truncated=true;return {ability:name,status:'review-limit',options:[]};}
  const matches=refs.filter(x=>x.region===route.region&&clean(x.ability)===key),ref=matches.length===1?matches[0]:null,area=acquisitionArea(route.region,ref?.location,context?.routes);
  const node={ability:name,area:area?.name??null,status:'acquisition-unresolved',options:[]};rows.push(node);
  if(!area)return node;
  if(!memo.has(area.id))memo.set(area.id,provided||acquisitionApproaches(route,area,context));
  const q=memo.get(area.id);
  if(q?.status==='same-area-reference'){node.status='internal-path-unresolved';return node}
  if(!q?.outbound.length){node.status='no-source-chain';return node}
  node.status='candidate-approaches';
  for(const option of q.outbound){
   const missing=option.missing,unique=[...new Map((missing||[]).map(x=>[clean(x),x])).values()];
   const children=unique.map(x=>visit(x,[...ancestors,name],depth+1,null));
   const cyclic=children.some(x=>x.status==='candidate-cycle'||x.options?.some(y=>y.candidateCycle));
   node.options.push({mode:option.mode,missing,unknownRequirements:option.unknownRequirements,candidateCycle:cyclic,dependencies:children,fieldClear:missing!==null&&missing.length===0&&!option.unknownRequirements});
  }
  return node;
 }
 const root=visit(ability,[],0,initialApproaches);
 return {root,reviewedNodes:rows.length,truncated,routable:false};
}
function dependencyHTML(review){
 if(!review)return '';
 const render=(node,depth=0)=>{
  const status=node.status==='candidate-cycle'?'Circular prerequisite on this candidate chain: '+node.cycle.join(' → '):node.status==='acquisition-unresolved'?'Acquisition reference unresolved':node.status==='no-source-chain'?'No outbound source chain established':node.status==='internal-path-unresolved'?'Internal acquisition path unverified':node.status==='review-limit'?'Further dependency review needed':'Candidate acquisition approaches';
  return '<li><b>'+esc(node.ability)+'</b> · '+esc(status)+(node.area?' · '+esc(node.area):'')+(node.options.length?'<ul>'+node.options.map(o=>'<li>'+esc(o.mode==='field-filtered-reference'?'Field-filtered approach':'Unrestricted approach')+(o.fieldClear?' · No missing listed field requirements':o.missing?.length?' · Requires before acquisition: '+esc(o.missing.join(', ')):' · Requirements not fully evaluated')+(o.candidateCycle?' · Candidate dependency cycle':'')+(o.dependencies.length?'<ul>'+o.dependencies.map(x=>render(x,depth+1)).join('')+'</ul>':'')+'</li>').join('')+'</ul>':'')+'</li>';
 };
 return '<details><summary>Review prerequisite dependencies</summary><p>Each candidate starts at the objective area. A circular candidate does not prove every approach is blocked. No ability is granted by this analysis.</p><ul>'+render(review.root)+'</ul>'+(review.truncated?'<p>Review limit reached; additional dependencies remain unresolved.</p>':'')+'</details>';
}
// Compare bounded, hypothetical acquisition itineraries. Future field use is
// assumed ONLY for comparison after the corresponding stop, never persisted.
function prerequisiteItinerary(route,option,context){
 const base={status:'unresolved',plans:[],searched:0,truncated:false,routable:false,automatic:false};
 if(!Array.isArray(option)||!option.length||!context?.snapshot||typeof context.tools?.referencePath!=='function'||!Array.isArray(context.routes)||context.routes.length>2000)return base;
 const rows=context.routes.filter(x=>x.region===route.region),ids=new Set(rows.map(x=>x.id));
 if(ids.size!==rows.length||!ids.has(route.id))return base;
 const available=context.snapshot.byRegion?.[route.region]||[],initial=new Set(available.map(clean)),refs=Array.isArray(context.hmEntries)?context.hmEntries:[];
 const roots=[...new Map(option.map(x=>[clean(x.ability),x.ability])).values()].filter(x=>!initial.has(clean(x)));
 if(!roots.length)return {...base,status:'no-missing-listed-abilities'};
 const names=new Map(roots.map(x=>[clean(x),x]));
 // Include potential earlier abilities exposed by the existing dependency
 // review, but do not assume that every branch's prerequisites are mandatory.
 function collect(node){if(!node)return;if(node.status!=='candidate-cycle'&&!initial.has(clean(node.ability)))names.set(clean(node.ability),node.ability);for(const o of node.options||[])for(const d of o.dependencies||[])collect(d)}
 for(const x of option)collect(x.dependencies?.root);
 if(names.size>6)return {...base,status:'review-limit',truncated:true};
 const candidates=[];
 for(const [key,name] of names){
  const matches=refs.filter(x=>x.region===route.region&&clean(x.ability)===key),ref=matches.length===1?matches[0]:null,area=acquisitionArea(route.region,ref?.location,rows);
  if(area)candidates.push({key,name,area,referenceStatus:ref.status||'unverified',badge:ref.badgeName||null});
 }
 if(roots.some(x=>!candidates.some(c=>c.key===clean(x))))return {...base,status:'acquisition-unresolved'};
 const cache=new Map(),path=referenceQuery(rows,context.tools);let searched=0,truncated=false;
 function leg(from,to,assumed){
  if(from===to)return {areas:[from],names:[rows.find(x=>x.id===from).name],hops:0};
  const key=JSON.stringify([from,to,[...assumed].sort()]);if(cache.has(key))return cache.get(key);
  if(searched>=48){truncated=true;return null}
  searched++;
  const access=[...available,...candidates.filter(c=>assumed.has(c.key)).map(c=>c.name)];
  const q=path(from,to,{available:access,avoidUnreviewedThrough:true});
  const value=q.status==='Source-listed chain'&&!q.unknownRequirements?{areas:[from,...q.steps.map(x=>x.to)],names:[rows.find(x=>x.id===from).name,...q.steps.map(x=>rows.find(y=>y.id===x.to).name)],hops:q.steps.length}:null;
  cache.set(key,value);return value;
 }
 const goals=new Set(roots.map(clean)),queue=[{at:route.id,assumed:new Set(),stops:[],hops:0}],plans=[];
 for(let i=0;i<queue.length&&i<96;i++){
  const state=queue[i];
  if([...goals].every(k=>state.assumed.has(k))){
   const back=leg(state.at,route.id,state.assumed);
   if(back)plans.push({stops:state.stops,returnLeg:back,hops:state.hops+back.hops,conditional:true,routable:false});
   continue;
  }
  if(state.stops.length>=4){truncated=true;continue}
  const areas=[...new Set(candidates.filter(c=>!state.assumed.has(c.key)).map(c=>c.area.id))];
  for(const id of areas){
   const stop=candidates.filter(c=>c.area.id===id&&!state.assumed.has(c.key));
   const path=leg(state.at,id,state.assumed);if(!path)continue;
   // Co-located references are grouped for convenience, not proof that
   // all acquisitions or badge/story conditions can be completed together.
   const assumed=new Set([...state.assumed,...stop.map(c=>c.key)]);
   if(queue.length>=96){truncated=true;break}
   queue.push({at:id,assumed,stops:[...state.stops,{area:stop[0].area,abilities:stop.map(c=>({name:c.name,badge:c.badge,referenceStatus:c.referenceStatus})),leg:path,requiresActualConfirmation:true}],hops:state.hops+path.hops});
  }
 }
 plans.sort((a,b)=>a.hops-b.hops||a.stops.length-b.stops.length);
 return {...base,status:plans.length?'conditional-itineraries':'no-complete-source-itinerary',plans:plans.slice(0,3),searched,truncated};
}
function itineraryHTML(q){
 if(!q)return '';
 return '<details><summary>Compare combined prerequisite stops</summary><p>Conditional reference itinerary from the objective area and back. Future abilities are hypothetical until acquired and field use is confirmed; this is not a verified route or a time estimate.</p>'+(q.plans.length?q.plans.map((p,i)=>'<h5>Candidate '+(i+1)+' · '+p.hops+' listed area connections</h5><ol>'+p.stops.map(s=>'<li>'+esc(s.leg.names.join(' → '))+'<small> · Check acquisition and field eligibility for '+esc(s.abilities.map(a=>a.name+(a.badge?' ('+a.badge+')':'')).join(', '))+'</small></li>').join('')+'<li>Return reference: '+esc(p.returnLeg.names.join(' → '))+'</li></ol>').join(''):'<p>No complete conditional itinerary established; use individual acquisition references.</p>')+(q.truncated?'<p>Search limit reached; other approaches may exist.</p>':'')+'</details>';
}
function accessFor(route,target,context){
 const tools=context?.tools;
 if(typeof tools?.requirementStatus!=='function')return null;
 const entries=target.kind==='connection'?[route.connections?.[Number(target.id.slice(11))]]:(route[target.kind==='item'?'items':'trainers']||[]).filter(x=>x.id===target.id.slice(target.kind.length+1));
 if(entries.length!==1||!entries[0]||target.kind==='connection'&&entries[0].referenceOnly===true)return null;
 const snapshot=context.snapshot??null,available=snapshot===null?null:snapshot.byRegion?.[route.region]||[];
 const access=tools.requirementStatus(entries[0],available);
 const refs=Array.isArray(context.hmEntries)?context.hmEntries:[];
 const approaches=new Map(),dependencies=new Map();
 const guidance=ability=>{
  const k=clean(ability),matches=refs.filter(x=>x.region===route.region&&clean(x.ability)===k),actual=snapshot?.status?.filter(x=>x.region===route.region&&clean(x.ability)===k)||[],ref=matches.length===1?matches[0]:null;
  const area=acquisitionArea(route.region,ref?.location,context.routes);
  if(area&&!approaches.has(area.id)&&approaches.size<6)approaches.set(area.id,acquisitionApproaches(route,area,context));
  if(area&&approaches.has(area.id)&&!dependencies.has(k)&&dependencies.size<6)dependencies.set(k,dependencyReview(route,ability,context,approaches.get(area.id)));
  return {ability,kind:ref||actual.length===1?'regional-field':'other-requirement',missing:actual.length===1?actual[0].missing.slice():['No confirmed access rule'],location:ref?.location??null,badge:ref?.badgeName??null,referenceStatus:ref?.status??null,note:ref?.note??null,sourceKeys:ref?.sources?.slice()||[],acquisitionArea:area,approaches:area?approaches.get(area.id)||null:null,dependencies:dependencies.get(k)||null};
 };
 const options=access.status==='Listed field access missing'?access.missing.map(option=>option.map(guidance)):[];
 return {...access,guidance:options,itineraries:options.map((o,i)=>i<3&&o.length>1?prerequisiteItinerary(route,o,context):null),routable:false};
}
function approachesHTML(q){
 if(!q)return '';
 if(q.status==='same-area-reference')return '<small>Acquisition is listed in this area; exact internal path unknown.</small>';
 const rows=(title,options)=>'<h5>'+title+'</h5>'+(options.length?options.map(o=>'<p><b>'+esc(o.mode==='field-filtered-reference'?'Field-filtered source chain':'Unrestricted source chain')+'</b>: '+esc(o.names.join(' → '))+(o.missing?.length?' · Missing listed access: '+esc(o.missing.join(', ')):'')+(o.unknownRequirements?' · Unresolved requirements':'')+'</p>').join(''):'<p>No directed source chain established.</p>');
 return '<details><summary>Compare source-listed approaches</summary><p>Hypothetical start at the objective area, not your current position. Field-filtered chains still need story and tile review.</p>'+rows('Objective area to acquisition',q.outbound)+rows('Acquisition back to objective area',q.returning)+'</details>';
}
function accessHTML(q,links=true){
 if(!q)return '';
 const explanation=q.status==='Listed field access met'?'Listed field requirements met; exact path and other story gates are not verified.':q.status==='Listed field access missing'?'Listed requirements not yet met in the current regional access records.':q.status==='Not evaluated'?'Regional field access evaluation is disabled.':'Requirements unresolved; verify the actual conditions.';
 return '<h4>Objective access</h4><p>'+esc(explanation)+'</p>'+(q.options.length>1?'<p>Alternative requirement sets (any one listed set): '+esc(q.options.map(x=>x.join(' + ')||'None listed').join(' OR '))+'</p>':'')+q.guidance.map((option,n)=>'<div><b>'+esc(q.guidance.length>1?'Option '+(n+1):'Missing or unconfirmed requirements')+'</b><ul>'+option.map(x=>'<li>'+esc(x.ability+' · '+x.missing.join(', '))+(x.location?'<small> · Candidate acquisition: '+esc(x.location)+(x.badge?' · Listed badge: '+esc(x.badge):'')+(x.referenceStatus?' · '+esc(x.referenceStatus):'')+'</small>':'')+(links&&x.acquisitionArea&&x.approaches?.status!=='same-area-reference'?'<button type="button" data-puzzle-acquisition="'+esc(x.acquisitionArea.id)+'">Open acquisition area: '+esc(x.acquisitionArea.name)+'</button><small>Reference navigation only; travel not verified.</small>':'') +approachesHTML(x.approaches)+dependencyHTML(x.dependencies)+(x.note?'<small> · '+esc(x.note)+'</small>':'')+(x.kind==='other-requirement'?'<small> · Check item, equipment or story condition separately; not an HM unlock.</small>':'')+'</li>').join('')+'</ul>'+itineraryHTML(q.itineraries?.[n])+'</div>').join('')+'<small>Access records are manual; references alone never unlock abilities.</small>';
}
function plan(route,id,checks={},context=null){
 const ref=R.reference(route?.id),target=choices(route).find(x=>x.id===id);
 if(!ref||!target)return null;
 const indices=bindings[route.id]?.[id],cp=ref.checkpoint;
 const valid=Array.isArray(indices)&&cp&&indices.every(n=>Number.isInteger(n)&&n>=0&&n<cp.steps.length);
 const steps=valid?indices.map(n=>cp.steps[n]):[];
 const targetStatus=progress(route,target,checks);
 const details=valid?indices.map(n=>{
  const itemId=acquisitionSteps[route.id]?.[n],entries=itemId?(route.items||[]).filter(x=>x.id===itemId):[];
  const recorded=entries.length===1&&checks?.[JSON.stringify([route.id,'items',itemId])]===true;
  return {instruction:cp.steps[n],acquisitionId:entries.length===1?itemId:null,recordedAcquisition:recorded,requiresRecheck:recorded};
 }):[];
 return {target,steps,details,targetStatus,access:accessFor(route,target,context),recordedAcquisitions:details.filter(x=>x.recordedAcquisition).length,status:steps.length?'source-checkpoints':'target-location-only',source:steps.length?cp.source:route.source?.url||null,limit:steps.length?cp.limit:'No target-specific puzzle path established. Use the area reference and confirm access in game.',exactPathVerified:false,routable:false,automatic:false};
}
function renderPlan(q,links=true){return q?'<h4>'+esc(q.target.name)+'</h4><p>'+esc([q.target.floor,q.target.location,q.target.requires===null?'Requirements unknown':q.target.requires.length?'Listed requirements: '+q.target.requires.join(', '):'No requirements listed'].filter(Boolean).join(' · '))+'</p>'+(q.target.choiceGroup?'<p>Alternative reward; check your previous choice. Do not assume both rewards are obtainable.</p>':'')+(q.targetStatus==='recorded-complete'?'<p>Objective already marked complete in this character’s records. Reference retained for revisits.</p>':q.targetStatus==='previously-collected-repeatable'?'<p>Previously collected; current repeat availability is unknown.</p>':q.targetStatus==='alternative-recorded'?'<p>Another reward in this choice group is already recorded. Review the choice before attempting this target.</p>':q.targetStatus==='conflicting-choice'?'<p>Conflicting reward choices recorded. Resolve the existing collection records before planning.</p>':'')+(q.details.length?'<ol>'+q.details.map(s=>'<li>'+esc(s.instruction)+(s.recordedAcquisition?'<small> · Acquisition recorded; confirm current possession or access. Walking and door access are not inferred.</small>':'')+'</li>').join('')+'</ol>':'') +accessHTML(q.access,links)+'<p>'+esc(q.limit)+'</p><small>Exact tile path not verified.</small>':'';}
function hasSourceBinding(route,id){const ref=R.reference(route?.id),indices=bindings[route?.id]?.[id];return !!(ref?.checkpoint&&Array.isArray(indices)&&indices.length&&indices.every(n=>Number.isInteger(n)&&n>=0&&n<ref.checkpoint.steps.length)&&choices(route).some(x=>x.id===id));}
function render(route,selected='',checks={},context=null){
 const rows=choices(route);if(!rows.length)return '';
 const q=plan(route,selected,checks,context);
 return '<details '+(q?'open':'')+'><summary>Choose puzzle objective</summary><p>Choose an item, battle or connection. This selects reference guidance only, not a live route or completion.</p><form data-puzzle-objective="1"><input type="hidden" name="area" value="'+esc(route.id)+'"><label>Target<select name="objective"><option value="">General area reference</option>'+['item','trainer','connection'].map(k=>'<optgroup label="'+esc(k==='item'?'Items':k==='trainer'?'Battles':'Connections')+'">'+rows.filter(x=>x.kind===k).map(x=>'<option value="'+esc(x.id)+'" '+(q?.target.id===x.id?'selected':'')+'>'+esc(x.name+(x.floor?' · '+x.floor:''))+'</option>').join('')+'</optgroup>').join('')+'</select></label><button type="submit">Show objective</button></form>'+renderPlan(q)+'</details>';
}
return {choices,plan,render,renderPlan,hasSourceBinding,progress,accessFor,acquisitionArea,acquisitionApproaches,dependencyReview,prerequisiteItinerary};
});
