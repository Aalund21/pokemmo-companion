'use strict';
// Independent existing registry census, not generated from Guide descriptors.
// The approved source registry requires native trainer ID for the four actors
// in Route 114 and Route 124; keep those exact original IDs in the fixture.
const R=require('../beta-map-content-links.cjs'),{rows:cases}=require('./paired-trainer-scene-fixtures.json');
function markers(c){return cases.filter(x=>x.code===c.code&&x.section===c.section).flatMap(x=>x.actors.map(a=>R.regionalMarkerAnnotation(x.code,x.section,{...a.raw})))}
function directory(c){
 const relevant=cases.filter(x=>x.region===c.region);
 const names={},groups={};
 for(const x of relevant){names[x.section]=x.label;const g=groups[x.group]??=[];if(!g.includes(x.section))g.push(x.section)}
 for(const [region,group,id] of [['Kanto','Route 21','3_40'],['Sinnoh','Route 204','345']])if(c.region===region){names[id]=group;groups[group].push(id)}
 return {unit:['Kanto','Hoenn'].includes(c.region)?1:32,names,groups};
}
function card(c,hit,a){return {...a,type:'regional',nativeMarkerType:'object',sectionId:c.section,pairedGuideScope:true,pairedGuideRoom:hit.room,pairedGuideActors:hit.actors}}
module.exports={cases,markers,directory,card};
