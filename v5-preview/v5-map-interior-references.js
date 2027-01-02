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
 // Exact public original header identities for existing complete native rooms.
 // The generic house numbers are original map names, not verified residents,
 // service availability, PokeMMO access, or measured walking routes.
 // Kanto: https://github.com/pret/pokefirered/blob/master/data/maps/map_groups.json
 // Hoenn: https://github.com/pret/pokeemerald/blob/master/data/maps/map_groups.json
 const originalNamedRoomReferences=Object.freeze([
  ["Kanto","5_0","Viridian City","ViridianCity_House","Viridian City · Original house"],
  ["Kanto","6_4","Pewter City","PewterCity_House1","Pewter City · Original house 1"],
  ["Kanto","6_7","Pewter City","PewterCity_House2","Pewter City · Original house 2"],
  ["Kanto","7_0","Cerulean City","CeruleanCity_House1","Cerulean City · Original house 1"],
  ["Kanto","7_1","Cerulean City","CeruleanCity_House2","Cerulean City · Original house 2"],
  ["Kanto","7_2","Cerulean City","CeruleanCity_House3","Cerulean City · Original house 3"],
  ["Kanto","7_8","Cerulean City","CeruleanCity_House4","Cerulean City · Original house 4"],
  ["Kanto","7_9","Cerulean City","CeruleanCity_House5","Cerulean City · Original house 5"],
  ["Kanto","8_3","Lavender Town","LavenderTown_House1","Lavender Town · Original house 1"],
  ["Kanto","8_4","Lavender Town","LavenderTown_House2","Lavender Town · Original house 2"],
  ["Kanto","9_0","Vermilion City","VermilionCity_House1","Vermilion City · Original house 1"],
  ["Kanto","9_4","Vermilion City","VermilionCity_House2","Vermilion City · Original house 2"],
  ["Kanto","9_7","Vermilion City","VermilionCity_House3","Vermilion City · Original house 3"],
  ["Kanto","10_18","Celadon City","CeladonCity_House1","Celadon City · Original house 1"],
  ["Kanto","11_4","Fuchsia City","FuchsiaCity_House1","Fuchsia City · Original house 1"],
  ["Kanto","11_8","Fuchsia City","FuchsiaCity_House2","Fuchsia City · Original house 2"],
  ["Kanto","11_9","Fuchsia City","FuchsiaCity_House3","Fuchsia City · Original house 3"],
  ["Kanto","14_4","Saffron City","SaffronCity_House","Saffron City · Original house"],
  ["Kanto","15_1","Route 2","Route2_House","Route 2 · Original house"],
  ["Kanto","15_2","Route 2","Route2_EastBuilding","Route 2 · Original east building"],
  ["Kanto","25_0","Route 16","Route16_House","Route 16 · Original house"],
  ["Kanto","1_96","Mt. Ember","MtEmber_RubyPath_B4F","Mt. Ember · Ruby Path B4F"],
  ["Kanto","1_98","Mt. Ember","MtEmber_SummitPath_1F","Mt. Ember · Summit Path 1F"],
  ["Kanto","1_99","Mt. Ember","MtEmber_SummitPath_2F","Mt. Ember · Summit Path 2F"],
  ["Kanto","1_100","Mt. Ember","MtEmber_SummitPath_3F","Mt. Ember · Summit Path 3F"],
  ["Kanto","1_101","Mt. Ember","MtEmber_Summit","Mt. Ember · Summit"],
  ["Kanto","1_102","Mt. Ember","MtEmber_RubyPath_B5F","Mt. Ember · Ruby Path B5F"],
  ["Kanto","1_103","Mt. Ember","MtEmber_RubyPath_1F","Mt. Ember · Ruby Path 1F"],
  ["Kanto","1_104","Mt. Ember","MtEmber_RubyPath_B1F","Mt. Ember · Ruby Path B1F"],
  ["Kanto","1_105","Mt. Ember","MtEmber_RubyPath_B2F","Mt. Ember · Ruby Path B2F"],
  ["Kanto","1_106","Mt. Ember","MtEmber_RubyPath_B3F","Mt. Ember · Ruby Path B3F"],
  ["Kanto","1_107","Mt. Ember","MtEmber_RubyPath_B1F_Stairs","Mt. Ember · Ruby Path B1F stairs"],
  ["Kanto","1_108","Mt. Ember","MtEmber_RubyPath_B2F_Stairs","Mt. Ember · Ruby Path B2F stairs"],
  ["Hoenn","2_0","Oldale Town","OldaleTown_House1","Oldale Town · Original house 1"],
  ["Hoenn","2_1","Oldale Town","OldaleTown_House2","Oldale Town · Original house 2"],
  ["Hoenn","3_0","Dewford Town","DewfordTown_House1","Dewford Town · Original house 1"],
  ["Hoenn","3_5","Dewford Town","DewfordTown_House2","Dewford Town · Original house 2"],
  ["Hoenn","4_3","Lavaridge Town","LavaridgeTown_House","Lavaridge Town · Original house"],
  ["Hoenn","6_8","Verdanturf Town","VerdanturfTown_House","Verdanturf Town · Original house"],
  ["Hoenn","7_2","Pacifidlog Town","PacifidlogTown_House1","Pacifidlog Town · Original house 1"],
  ["Hoenn","7_3","Pacifidlog Town","PacifidlogTown_House2","Pacifidlog Town · Original house 2"],
  ["Hoenn","7_4","Pacifidlog Town","PacifidlogTown_House3","Pacifidlog Town · Original house 3"],
  ["Hoenn","7_5","Pacifidlog Town","PacifidlogTown_House4","Pacifidlog Town · Original house 4"],
  ["Hoenn","7_6","Pacifidlog Town","PacifidlogTown_House5","Pacifidlog Town · Original house 5"],
  ["Hoenn","8_2","Petalburg City","PetalburgCity_House1","Petalburg City · Original house 1"],
  ["Hoenn","8_3","Petalburg City","PetalburgCity_House2","Petalburg City · Original house 2"],
  ["Hoenn","9_10","Slateport City","SlateportCity_House","Slateport City · Original house"],
  ["Hoenn","10_2","Mauville City","MauvilleCity_House1","Mauville City · Original house 1"],
  ["Hoenn","10_4","Mauville City","MauvilleCity_House2","Mauville City · Original house 2"],
  ["Hoenn","11_10","Rustboro City","RustboroCity_House1","Rustboro City · Original house 1"],
  ["Hoenn","11_12","Rustboro City","RustboroCity_House2","Rustboro City · Original house 2"],
  ["Hoenn","11_16","Rustboro City","RustboroCity_House3","Rustboro City · Original house 3"],
  ["Hoenn","12_0","Fortree City","FortreeCity_House1","Fortree City · Original house 1"],
  ["Hoenn","12_5","Fortree City","FortreeCity_House2","Fortree City · Original house 2"],
  ["Hoenn","12_6","Fortree City","FortreeCity_House3","Fortree City · Original house 3"],
  ["Hoenn","12_7","Fortree City","FortreeCity_House4","Fortree City · Original house 4"],
  ["Hoenn","12_8","Fortree City","FortreeCity_House5","Fortree City · Original house 5"],
  ["Hoenn","13_12","Lilycove City","LilycoveCity_House1","Lilycove City · Original house 1"],
  ["Hoenn","13_13","Lilycove City","LilycoveCity_House2","Lilycove City · Original house 2"],
  ["Hoenn","13_14","Lilycove City","LilycoveCity_House3","Lilycove City · Original house 3"],
  ["Hoenn","13_15","Lilycove City","LilycoveCity_House4","Lilycove City · Original house 4"],
  ["Hoenn","14_1","Mossdeep City","MossdeepCity_House1","Mossdeep City · Original house 1"],
  ["Hoenn","14_2","Mossdeep City","MossdeepCity_House2","Mossdeep City · Original house 2"],
  ["Hoenn","14_6","Mossdeep City","MossdeepCity_House3","Mossdeep City · Original house 3"],
  ["Hoenn","14_8","Mossdeep City","MossdeepCity_House4","Mossdeep City · Original house 4"],
  ["Hoenn","15_5","Sootopolis City","SootopolisCity_House1","Sootopolis City · Original house 1"],
  ["Hoenn","15_6","Sootopolis City","SootopolisCity_House2","Sootopolis City · Original house 2"],
  ["Hoenn","15_7","Sootopolis City","SootopolisCity_House3","Sootopolis City · Original house 3"],
  ["Hoenn","15_8","Sootopolis City","SootopolisCity_House4","Sootopolis City · Original house 4"],
  ["Hoenn","15_9","Sootopolis City","SootopolisCity_House5","Sootopolis City · Original house 5"],
  ["Hoenn","15_10","Sootopolis City","SootopolisCity_House6","Sootopolis City · Original house 6"],
  ["Hoenn","15_11","Sootopolis City","SootopolisCity_House7","Sootopolis City · Original house 7"],
  ["Hoenn","24_5","Underwater Sootopolis","Underwater_SootopolisCity","Sootopolis City · Underwater approach"],
  ["Hoenn","24_26","Underwater 128","Underwater_SeafloorCavern","Seafloor Cavern · Underwater entrance"],
  ["Hoenn","24_69","Underwater Sealed Chamber","Underwater_Route134","Route 134 · Underwater approach"],
  ["Hoenn","24_70","Underwater Sealed Chamber","Underwater_SealedChamber","Sealed Chamber · Underwater entrance"],
  ["Hoenn","24_52","New Mauville","NewMauville_Entrance","New Mauville · Entrance"],
 ].map(Object.freeze));
 const originalNamedRoomViews=Object.freeze(originalNamedRoomReferences.map(([region,id,group,header,name])=>Object.freeze([region,name,id,group,group+' · section '+id,name,name,true])));
 const api=Object.freeze({connectionInteriorReference,connectionMapLink,roomReferences,roomMapLink,interiorViews,originalNamedRoomReferences,originalNamedRoomViews});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MapInteriorReferences=api;
})(globalThis);
