'use strict';
const Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs'),{read,routes,sectionFor,release,image}=require('./regional-room-appearance-fixtures.cjs');
const routeId='johto:bell-tower',trainerId='npc:johto:bell-tower:roof-ho-oh-boss-encounter',id='340',region='Johto',code='IPKE',unit=32,r=routes.get(routeId),ref=read(r.name,region),key=JSON.stringify([routeId,'trainers',trainerId]),goal=Q.guideObjectiveDescriptor(ref,key);
const actor={key:'o0',type:'object',script:2,graphics:232,x:15,z:18,movement:0,flag:580};
const record=L.regionalActorRecords.find(m=>m.trainerId===trainerId),boss=L.regionalMarkerAnnotation(code,id,record);
const markers=[actor,boss],s=sectionFor(markers,unit),directory={unit,names:{[id]:goal.label,other:'Bell Tower · Other floor'},groups:{'Bell Tower':[id,'other']}},sprites=Object.fromEntries(markers.map(m=>[m.graphics,{src:image,w:16,h:24}]));
module.exports={routeId,trainerId,id,region,code,unit,r,ref,key,goal,actor,boss,markers,s,directory,sprites,release,image};
