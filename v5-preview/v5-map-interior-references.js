/* Exact original-map room identities, never travel geometry. */
(function(root){
 'use strict';
 // These source-listed connections lead to rooms already inside native
 // map groups, not independent regional route-library nodes. Original
 // public header identities only; no inferred entrances or legal access.
 // https://github.com/pret/pokefirered/blob/master/data/maps/map_groups.json
 // https://github.com/pret/pokeheartgold/blob/master/include/constants/maps.h
 // https://github.com/pret/pokeplatinum/blob/main/generated/map_headers.txt
 const connectionInteriors=Object.freeze([
  {region:'Kanto',from:'kanto:celadon-city',name:'Celadon Department Store',direction:'interior',group:'Celadon City',rooms:[['10_0','1F'],['10_1','2F'],['10_2','3F'],['10_3','4F'],['10_4','5F'],['10_5','Roof'],['10_6','Elevator']],short:'Department Store'},
  {region:'Kanto',from:'kanto:cinnabar-island',name:'Pokémon Lab',direction:'interior',group:'Cinnabar Island',rooms:[['12_1','Entrance'],['12_2','Lounge'],['12_3','Research room'],['12_4','Experiment room']],short:'Pokémon Lab'},
  {region:'Kanto',from:'kanto:saffron-city',name:'Fighting Dojo',direction:'interior',group:'Saffron City',rooms:[['14_2','']],short:'Fighting Dojo'},
  {region:'Johto',from:'johto:goldenrod-tunnel',name:'Goldenrod Department Store',direction:'warehouse branch',group:'Goldenrod City',connectionSection:'200',rooms:[['191','1F'],['192','2F'],['193','3F'],['194','4F'],['195','5F'],['196','6F'],['200','Basement']],short:'Department Store'},
  {region:'Sinnoh',from:'sinnoh:route-213',name:'Hotel Grand Lake',direction:'interior',group:'Grand Lake',rooms:[['376','Lobby'],['377','East house'],['378','Northwest house'],['379','Northeast house']],short:''},
  {region:'Sinnoh',from:'sinnoh:veilstone-city',name:'Veilstone Department Store',direction:'interior',group:'Veilstone City',rooms:[['137','1F'],['138','2F'],['139','3F'],['140','4F'],['141','5F'],['142','Elevator'],['566','Basement']],short:'Department Store'}
 ].map(r=>Object.freeze({...r,rooms:Object.freeze(r.rooms.map(Object.freeze))})));
 const edgeMatches=(r,e)=>r.from===e?.from&&r.region===e.region&&r.name===e.name&&r.direction===e.direction;
 function connectionInteriorReference(edge){
  if(edge?.to!==null||edge.status!=='Destination not in library'||edge.requires!==null||edge.referenceOnly===true)return null;
  const r=connectionInteriors.find(r=>edgeMatches(r,edge));
  if(!r)return null;
  const entrySection=r.connectionSection||r.rooms[0][0],floor=r.rooms.find(([id])=>id===entrySection)[1];
  return {name:r.name,mapName:r.connectionSection?r.name+' '+floor:r.name,region:r.region,group:r.group,entrySection,sections:r.rooms.map(([id])=>id),access:'unverified'};
 }
 function roomView(r,id,floor,i){
  const display=r.name+(floor?' · '+floor:''),room=[r.short,floor].filter(Boolean).join(' ');
  const named=room?r.group+' · '+room:r.group;
  return [r.region,i===0?r.name:r.name+' '+floor,id,r.group,r.group+' · section '+id,display,named,true];
 }
 const interiorViews=Object.freeze(connectionInteriors.flatMap(r=>r.rooms.map(([id,floor],i)=>Object.freeze(roomView(r,id,floor,i)))));
 const href=(region,mapName,protocol)=>/^https?:$/.test(protocol||'')?'./unova-local-review.html?'+new URLSearchParams({region,area:mapName}):null;
 function connectionMapLink(edge,protocol){
  const ref=connectionInteriorReference(edge),url=ref&&href(ref.region,ref.mapName,protocol);
  return url?{...ref,href:url}:null;
 }
 // Only the six known source edges may reveal their original named rooms.
 // A duplicate or conflicting source edge cannot select an arbitrary entry.
 function roomReferences(edges){
  const list=Array.isArray(edges)?edges:[],out=[];
  for(const spec of connectionInteriors){
   const hits=list.filter(e=>edgeMatches(spec,e));
   if(hits.length!==1)continue;
   const ref=connectionInteriorReference(hits[0]);if(!ref)continue;
   for(const [i,[section,floor]] of spec.rooms.entries()){
    const [region,mapName,,group,,name]=roomView(spec,section,floor,i);
    out.push({id:JSON.stringify([spec.from,'interior',section]),from:spec.from,region,group,section,mapName,name,building:spec.name,entry:section===ref.entrySection,access:'unverified'});
   }
  }
  return out;
 }
 function roomMapLink(edges,key,protocol){
  if(typeof key!=='string'||key.length>240)return null;
  const hits=roomReferences(edges).filter(r=>r.id===key),r=hits[0],url=hits.length===1&&href(r.region,r.mapName,protocol);
  return url?{...r,href:url}:null;
 }
 const api=Object.freeze({connectionInteriorReference,connectionMapLink,roomReferences,roomMapLink,interiorViews});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MapInteriorReferences=api;
})(globalThis);
