/* Map-first area play-along, using only private atlas references. */
const V5AreaMap=(function(){
'use strict';
const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase();
function mapsFor(route,maps,links){
 return maps.filter(m=>{
  if(m.region!==route.region||!m.blob||!(m.width>0&&m.height>0))return false;
  const explicit=m.candidateEvidence?.routeId||m.visualReference?.routeId||null;
  if(explicit)return explicit===route.id;
  const ids=new Set(links.filter(x=>x.mapId===m.id&&x.valid).map(x=>x.route.id));
  if(ids.size>1||ids.size===1&&!ids.has(route.id))return false;
  return ids.has(route.id)||norm(m.title)===norm(route.name);
 });
}
function markers(route,map,links,showDone=true){
 return links.filter(x=>x.valid&&x.mapId===map.id&&x.route?.id===route.id).flatMap(x=>{
  const p=map.markers[x.index];if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)return [];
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
const symbols=Object.freeze({'Item':'●','Hidden item':'◆','Trainer':'▲','NPC':'■'});
const colors=Object.freeze({remaining:'#dc2626',done:'#15803d',excluded:'#64748b',review:'#b45309'});
function appearance(marker){
 const status=marker.status;
 if(!Object.hasOwn(colors,status))throw Error('Unknown marker status');
 return {symbol:Object.hasOwn(symbols,marker.kind)?symbols[marker.kind]:'•',color:colors[status],borderStyle:status==='done'?'double':status==='excluded'?'dashed':status==='review'?'dotted':'solid',statusLabel:status==='done'?'Completed':status==='excluded'?'Alternative excluded':status==='review'?'Needs review':'Remaining'};
}
function reportReference(route,map,marker){
 let key;try{key=JSON.parse(marker.key)}catch{throw Error('Invalid checkpoint')}
 if(!Array.isArray(key)||key.length!==3||key[0]!==route.id||!['items','trainers'].includes(key[1])||!Number.isFinite(marker.x)||!Number.isFinite(marker.y)||marker.x<0||marker.x>1||marker.y<0||marker.y>1)throw Error('Invalid checkpoint');
 const entry=route[key[1]]?.find(x=>x.id===key[2]);if(!entry)throw Error('Checkpoint unavailable');
 const grid=map.tileGrid,position=grid&&Number.isInteger(grid.cols)&&grid.cols>0&&Number.isInteger(grid.rows)&&grid.rows>0?'Local grid column '+Math.min(grid.cols,Math.floor(marker.x*grid.cols)+1)+', row '+Math.min(grid.rows,Math.floor(marker.y*grid.rows)+1)+' ('+grid.cols+' × '+grid.rows+' grid)':'Local map position '+(marker.x*100).toFixed(1)+'%, '+(marker.y*100).toFixed(1)+'%';
 return ['PokeMMO Companion — map checkpoint report','Region: '+route.region,'Area: '+route.name,'Checkpoint: '+marker.key,'Reference: '+entry.name,'Type: '+marker.kind,'Status: '+appearance(marker).statusLabel,'Reference floor: '+(entry.floor||'Unspecified'),position,'Issue: '].join('\n');
}
const missingKinds=['Item','Hidden item','Trainer','NPC','Entrance / exit','Terrain / obstacle','Encounter zone','Service','Other'];
function missingReference(route,map,point,kind,description){
 if(!route||!map||map.region!==route.region||!missingKinds.includes(kind)||!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||point.x<0||point.x>1||point.y<0||point.y>1)throw Error('Select a location and feature type');
 const note=String(description??'').trim();
 if(!note||note.length>300||/[\x00-\x1f\x7f]/.test(note))throw Error('Enter a brief single-line description (1–300 characters)');
 const g=map.tileGrid,valid=g&&Number.isInteger(g.cols)&&g.cols>0&&Number.isInteger(g.rows)&&g.rows>0;
 return ['PokeMMO Companion — missing map feature','Region: '+route.region,'Area: '+route.name,'Feature type: '+kind,'Map floor: '+(map.floor||'Unspecified'),'Local map position: '+(point.x*100).toFixed(1)+'%, '+(point.y*100).toFixed(1)+'%',...(valid?['Local grid column '+Math.min(g.cols,Math.floor(point.x*g.cols)+1)+', row '+Math.min(g.rows,Math.floor(point.y*g.rows)+1)+' ('+g.cols+' × '+g.rows+' grid)']:[]),'Observed feature: '+note,'Status: Unverified report; no marker or progress changed.'].join('\n');
}
return {mapsFor,markers,position,appearance,reportReference,missingKinds,missingReference};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5AreaMap;
