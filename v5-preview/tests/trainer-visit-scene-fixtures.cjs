'use strict';
const R=require('../beta-map-content-links.cjs');
const cases=[
 {region:'Kanto',area:'Route 22',route:'kanto:route-22',section:'3_41',code:'BPRE',room:'late-rival-scene',id:'npc:kanto:route-22:gary-late',button:'View early and late rival battles',raw:{key:'object0',type:'object',role:'Native object — role unverified',script:'unresolved',x:25,z:4,graphics:72,movement:10,flag:79},names:['Rival Gary (optional)','Rival Gary (required)'],note:'Guide context: the required late visit follows eight badges. The optional early visit is a separate battle.'},
 ...['victoria','vivi','vicky'].map(name=>({region:'Hoenn',area:'Route 111',route:'hoenn:route-111',section:'0_26',code:'BPEE',room:'winstrate-family-scene',id:'npc:hoenn:route-111:winstrate-'+name,button:'View four family battles',raw:{key:'object0',type:'object',role:'Native object — role unverified',script:'unresolved',x:13,z:114,graphics:19},names:['Winstrate Victor','Winstrate Victoria','Winstrate Vivi','Winstrate Vicky'],note:'Guide context: speak to Victor to start the family sequence; later members have no separate reviewed map position.'}))
];
function markers(c){return [R.regionalMarkerAnnotation(c.code,c.section,c.raw)]}
function directory(c){return {unit:1,names:{[c.section]:c.area},groups:{[c.area]:[c.section]}}}
function card(c,hit){return {...hit.actor,type:'regional',nativeMarkerType:'object',sectionId:c.section,visitGuideScope:true,visitGuideRoom:hit.room,visitGuideActors:[hit.actor]}}
module.exports={cases,markers,directory,card};
