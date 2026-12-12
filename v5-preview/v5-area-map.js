/* Map-first area play-along, using only private atlas references. */
const V5AreaMap=(function(){
'use strict';
const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase();
/* Explicit route identity and reviewed marker links must agree; a title is only a candidate. */
function identityCompatible(route,map,links=[]){
 if(!route||!map||map.region!==route.region)return false;
 const ids=new Set([map.candidateEvidence?.routeId,map.visualReference?.routeId,...links.filter(x=>x.mapId===map.id&&x.valid).map(x=>x.route?.id)].filter(Boolean));
 return ids.size===0||ids.size===1&&ids.has(route.id);
}
function mapsFor(route,maps,links){
 const counts=new Map();for(const m of maps)counts.set(m.id,(counts.get(m.id)||0)+1);
 return maps.filter(m=>{
  if(counts.get(m.id)!==1||!identityCompatible(route,m,links)||!m.blob||!Number.isFinite(m.width)||!Number.isFinite(m.height)||!(m.width>0&&m.height>0))return false;
  const explicit=m.candidateEvidence?.routeId||m.visualReference?.routeId;
  return explicit===route.id||links.some(x=>x.mapId===m.id&&x.valid&&x.route?.id===route.id)||norm(m.title)===norm(route.name);
 });
}
function markers(route,map,links,showDone=true){
 if(!identityCompatible(route,map,links)||!Array.isArray(map.markers))return [];
 return links.filter(x=>x.valid&&x.mapId===map.id&&x.route?.id===route.id).flatMap(x=>{
  const p=map.markers[x.index];if(!p||p.routeCheckpoint!==x.key||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)return [];
  const status=x.conflict?'review':x.excluded?'excluded':x.done?'done':'remaining';
  if(!showDone&&['done','excluded'].includes(status))return [];
  return [{key:x.key,index:x.index,x:p.x,y:p.y,kind:p.kind,name:x.entry.name,status,repeatable:x.repeatable===true}];
 });
}
function position(map,point,tools,T){
 const z=tools.manualNavigationStatus(point,[map],T);
 if(!z.current||z.mapId!==map.id)return null;
 return {...T.center(map.tileGrid,z.point),at:z.point.at};
}
const symbols=Object.freeze({'Item':'●','Hidden item':'chest','Trainer':'▲','NPC':'■'});
const colors=Object.freeze({remaining:'#dc2626',done:'#15803d',excluded:'#64748b',review:'#b45309'});
/* Classification is supplied by the challenge engine, never inferred from icon type. */
function priority(marker,objective=null,rules=null){
 if(!rules||!objective)return {color:colors.remaining,label:'Remaining — no run classification',role:'remaining'};
 const c=objective.classification;
 if(c!=='required'&&c!=='optional')return {color:'#b45309',label:'Requirement unverified',role:'unknown'};
 if(c==='required')return marker.kind==='NPC'?{color:'#1d4ed8',label:'Required NPC interaction / linked objective',role:'required-npc'}:{color:'#dc2626',label:'Required for story progression',role:'required'};
 if(marker.kind==='Trainer')return {color:'#a16207',label:objective.wanted?'Optional story trainer — included in this run':'Optional story trainer — skip for this run',role:'optional-trainer'};
 if(marker.kind==='NPC')return {color:objective.wanted?'#0f766e':'#64748b',label:objective.wanted?'Optional NPC objective included':'Optional NPC objective not selected',role:objective.wanted?'selected':'not-selected'};
 if(!objective.wanted)return {color:'#64748b',label:'Optional objective not selected',role:'not-selected'};
 return marker.kind==='Hidden item'?{color:'#7e22ce',label:'Hidden item selected for run',role:'hidden'}:{color:'#0f766e',label:'Item selected for run',role:'selected'};
}
function appearance(marker,objective=null,rules=null){
 const status=marker.status;
 if(!Object.hasOwn(colors,status))throw Error('Unknown marker status');
 const q=priority(marker,objective,rules);
 const review=objective&&['identity-review','choice-conflict'].includes(objective.state);
 const blocked=objective?.state==='access-review'||objective?.state==='deferred';
 const label=status==='done'?'Completed':status==='excluded'?'Alternative excluded':status==='review'?'Needs review':q.label;
 return {symbol:marker.kind==='NPC'&&objective?.classification==='required'?'!':Object.hasOwn(symbols,marker.kind)?symbols[marker.kind]:'•',color:status==='remaining'?(review?colors.review:q.color):colors[status],borderStyle:status==='done'?'double':status==='excluded'?'dashed':status==='review'||review||q.role==='unknown'?'dotted':blocked?'dashed':'solid',statusLabel:status==='remaining'&&blocked?label+' · access needs review':label,role:q.role};
}
/* Constant SVG, no game artwork or dynamic markup. */
function iconMarkup(symbol){
 if(symbol==='chest')return '<svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" style="display:block;margin:auto"><path d="M3 8V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2M2 8h16v9H2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M2 11h16M9 10h2v4H9z" fill="currentColor" stroke="currentColor" stroke-width="1.1"/></svg>';
 return ['●','▲','■','!','•'].includes(symbol)?symbol:'•';
}
function runLegend(rules){
 return rules?[['#dc2626','Story-required objective'],['#1d4ed8','Required linked NPC'],['#a16207','Optional story trainer (not necessarily physically avoidable)'],['#0f766e','Optional selected item / NPC'],['#7e22ce','Selected hidden item'],['#64748b','Not selected / excluded'],['#b45309','Requirement unknown / review'],['#15803d','Completed']]:[['#dc2626','Remaining'],['#15803d','Completed'],['#64748b','Alternative excluded'],['#b45309','Needs review']];
}
function reportReference(route,map,marker){
 if(!identityCompatible(route,map))throw Error('Map identity conflicts with area');
 let key;try{key=JSON.parse(marker.key)}catch{throw Error('Invalid checkpoint')}
 if(!Array.isArray(key)||key.length!==3||key[0]!==route.id||!['items','trainers'].includes(key[1])||!Number.isFinite(marker.x)||!Number.isFinite(marker.y)||marker.x<0||marker.x>1||marker.y<0||marker.y>1)throw Error('Invalid checkpoint');
 const entry=route[key[1]]?.find(x=>x.id===key[2]);if(!entry)throw Error('Checkpoint unavailable');
 const grid=map.tileGrid,position=grid&&Number.isInteger(grid.cols)&&grid.cols>0&&Number.isInteger(grid.rows)&&grid.rows>0?'Local grid column '+Math.min(grid.cols,Math.floor(marker.x*grid.cols)+1)+', row '+Math.min(grid.rows,Math.floor(marker.y*grid.rows)+1)+' ('+grid.cols+' × '+grid.rows+' grid)':'Local map position '+(marker.x*100).toFixed(1)+'%, '+(marker.y*100).toFixed(1)+'%';
 return ['PokeMMO Companion — map checkpoint report','Region: '+route.region,'Area: '+route.name,'Checkpoint: '+marker.key,'Reference: '+entry.name,'Type: '+marker.kind,'Status: '+appearance(marker).statusLabel,'Reference floor: '+(entry.floor||'Unspecified'),position,'Issue: '].join('\n');
}
const missingKinds=['Item','Hidden item','Trainer','NPC','Entrance / exit','Terrain / obstacle','Encounter zone','Service','Other'];
function missingReference(route,map,point,kind,description){
 if(!identityCompatible(route,map)||!missingKinds.includes(kind)||!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||point.x<0||point.x>1||point.y<0||point.y>1)throw Error('Select a location and feature type');
 const note=String(description??'').trim();
 if(!note||note.length>300||/[\x00-\x1f\x7f]/.test(note))throw Error('Enter a brief single-line description (1–300 characters)');
 const g=map.tileGrid,valid=g&&Number.isInteger(g.cols)&&g.cols>0&&Number.isInteger(g.rows)&&g.rows>0;
 return ['PokeMMO Companion — missing map feature','Region: '+route.region,'Area: '+route.name,'Feature type: '+kind,'Map floor: '+(map.floor||'Unspecified'),'Local map position: '+(point.x*100).toFixed(1)+'%, '+(point.y*100).toFixed(1)+'%',...(valid?['Local grid column '+Math.min(g.cols,Math.floor(point.x*g.cols)+1)+', row '+Math.min(g.rows,Math.floor(point.y*g.rows)+1)+' ('+g.cols+' × '+g.rows+' grid)']:[]),'Observed feature: '+note,'Status: Unverified report; no marker or progress changed.'].join('\n');
}
/* Text-only status for unplaced reference rows; never implies a map position. */
function referenceStatus(route,kind,entry,checks,tools,challenge,records=[]){
 const c=challenge.objectiveClass(route,kind,entry,records),z=tools.completion(route,kind,entry,checks);
 const classification=c==='required'?'Story required':c==='optional'?'Optional':'Requirement unknown';
 const progress=z.conflict?'Choice needs review':z.excluded?'Alternative excluded':z.done?(z.repeatable?'Previously collected':'Marked complete'):entry.identityUnknown||entry.stageUnresolved?'Identity needs review':'Not marked complete';
 return {classification,progress};
}
return {mapsFor,markers,position,appearance,priority,iconMarkup,runLegend,reportReference,missingKinds,missingReference,referenceStatus};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5AreaMap;
