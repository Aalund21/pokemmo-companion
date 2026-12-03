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
return {mapsFor,markers,position};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5AreaMap;
