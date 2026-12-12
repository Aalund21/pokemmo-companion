(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.V5FossilRevivalEvidence=api;
})(globalThis,function(){
 "use strict";
 const officialSource="https://forums.pokemmo.com/index.php?/topic/183739-changelog-halloween-2024/";
 const stationSource="https://pokemmo.shoutwiki.com/w/index.php?title=Dome_Fossil&oldid=61986";
 const stationRows=[
  ["kanto:cinnabar-island","Kanto","Cinnabar Island","Pokémon Lab"],
  ["hoenn:rustboro-city","Hoenn","Rustboro City","Devon Corporation"],
  ["sinnoh:oreburgh-city","Sinnoh","Oreburgh City","Mining Museum"],
  ["unova:nacrene-city","Unova","Nacrene City","Museum"]
 ];
 const stations=Object.freeze(stationRows.map(([routeId,region,area,location])=>
  Object.freeze({routeId,region,area,location,source:stationSource,status:"source-listed"})));
 const fossilNames=new Set(["helix fossil","dome fossil","old amber","root fossil","claw fossil",
  "skull fossil","armor fossil","plume fossil","cover fossil"]);
 const rule=Object.freeze({
  introduced:"Halloween 2024",evidence:"official-changelog",source:officialSource,
  crossRegion:true,pcOverflow:true
 });
 const unresolved=Object.freeze({
  region:"Johto",area:"Ruins of Alph",routeId:"johto:ruins-of-alph",
  status:"station-not-confirmed",source:stationSource
 });

 // Compatibility is not access. This never supplies a path or records inventory.
 function check(item,routeId,routes){
  const known=typeof item==="string"&&fossilNames.has(item.trim().toLowerCase());
  const station=stations.find(row=>row.routeId===routeId)??null;
  const matches=station&&Array.isArray(routes)?routes.filter(row=>row?.id===station.routeId):[];
  const match=matches.length===1&&matches[0].region===station.region&&matches[0].name===station.area;
  return {
   station,
   status:!known?"unknown-fossil":match?"compatible-check-access":
    routeId===unresolved.routeId?"station-not-confirmed":"station-needs-reference",
   compatible:known&&match?true:null,
   accessConfirmed:false,
   fee:null,
   waitSeconds:null,
   level:null,
   source:officialSource
  };
 }
 return Object.freeze({rule,stations,unresolved,check});
});
