/* Actual Wiki → original-map reference, with synthetic terrain & existing exact source metadata. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{createServer}=require('../beta-server.cjs'),Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs');
const pw=require('playwright'),{release,image}=require('./guide-arrival-expansion-fixtures.cjs');
const refs=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
function marker(code,section,key){
 const hits=[...L.regionalRecords,...L.regionalActorRecords].filter(r=>r.code===code&&r.section===section&&r.key===key);assert.equal(hits.length,1);
 const r=hits[0];return L.regionalMarkerAnnotation(code,section,{...r,...(r.originalName?{nativeItemName:r.originalName}:{})});
}
function room(bounds,markers){const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h,image:'terrain'}],markers}}
const hiker=marker('CPUE','258','o10'),curtis=marker('CPUE','258','o1');
const pc={unit:32,names:{258:'Oreburgh Gate · 1F',259:'Oreburgh Gate · B1F',350:'Route 206',347:'Route 205',348:'Route 205 · section 348',349:'Route 205',209:'Mt. Coronet · 3F',293:'Iron Island · B2F left room'},groups:{'Oreburgh Gate':['258','259'],'Route 206':['350'],'Route 205':['347','348','349'],'Mt. Coronet':['209'],'Iron Island':['293']}};
const pg={unit:32,names:{95:'Route 41',96:'National Park',487:'National Park · section 487',124:'Victory Road · 1F',178:'Victory Road · 2F',179:'Victory Road · 3F'},groups:{'Route 41':['95'],'National Park':['96','487'],'Victory Road':['124','178','179']}};
const pk={unit:32,names:{'3_44':'Route 25','1_48':'Silph Co. · 2F'},groups:{'Route 25':['3_44'],'Silph Co.':['1_48']}};
const ph={unit:1,names:{'26_13':'Safari Zone · Southeast'},groups:{'Safari Zone':['26_13']}};
const sections={BPEE:{'26_13':room([0,0,1,1],[])},BPRE:{'3_44':room([0,0,1,1],[]),'1_48':room([0,0,1,1],[])},CPUE:{258:room([0,0,1,1],[hiker,curtis]),259:room([0,0,1,1],[]),350:room([0,0,1,1],[]),347:room([0,0,1,1],[]),348:room([0,0,1,1],[]),349:room([0,0,1,1],[]),209:room([0,0,1,1],[]),293:{...room([0,0,1,1],[]),complete_terrain:false}},IPKE:{95:room([0,0,1,1],[marker('IPKE','95','b3'),marker('IPKE','95','b4')]),96:room([2,1,3,2],[marker('IPKE','96','o1')]),487:room([2,1,3,2],[marker('IPKE','487','o1')]),179:room([0,0,1,1],[])}};
const rewardRooms=require('../v5-map-story-reference-data.js').additionalRegionalCollectionRooms.filter(x=>x.battleReward);
for(const s of rewardRooms){const dir={CPUE:pc,BPEE:ph,BPRE:pk}[s.code];dir.names[s.section]=s.label;dir.groups[s.group]=[s.section];sections[s.code][s.section]=room([0,0,1,1],[]);}
const gymRewardRooms=require('../v5-map-story-reference-data.js').wikiRewardRooms.filter(s=>s.trainer);
const storyRewardRooms=require('../v5-map-story-reference-data.js').wikiRewardRooms.filter(s=>s.storyRoles);
for(const s of gymRewardRooms){
 const dir={CPUE:pc,BPEE:ph,BPRE:pk}[s.code],m=marker(s.code,s.section,s.trainer.key),bounds=s.code==='CPUE'?[0,0,1,1]:[0,0,Math.max(1,m.x+1),Math.max(1,m.z+1)];
 dir.names[s.section]=s.label;(dir.groups[s.group]??=[]).push(s.section);
 sections[s.code][s.section]={bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3],image:'terrain'}],markers:[m]};
}
for(const s of storyRewardRooms){
 const dir={IPKE:pg,BPEE:ph,BPRE:pk}[s.code],markers=s.storyRoles.map(t=>marker(s.code,s.section,t.key)),bounds=s.code==='IPKE'?[0,0,1,1]:[0,0,Math.max(1,...markers.map(m=>m.x+1)),Math.max(1,...markers.map(m=>m.z+1))];
 dir.names[s.section]=s.label;(dir.groups[s.group]??=[]).push(s.section);
 sections[s.code][s.section]={bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3],image:'terrain'}],markers};
}
const groupedGiftRooms=require('../v5-map-story-reference-data.js').wikiGroupedGiftRooms;
for(const s of groupedGiftRooms){
 const dir={IPKE:pg,BPEE:ph}[s.code],markers=s.markers.map(t=>marker(s.code,s.section,t.key)),bounds=s.code==='IPKE'?[0,0,1,1]:[0,0,Math.max(1,...markers.map(m=>m.x+1)),Math.max(1,...markers.map(m=>m.z+1))];
 dir.names[s.section]=s.label;(dir.groups[s.group]??=[]).push(s.section);
 sections[s.code][s.section]={bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3],image:'terrain'}],markers};
}
const giftVariants=Object.values(require('../v5-map-story-reference-data.js').wikiGiftVariantRefs);
for(const [id,label] of [['1_0','Littleroot Town · Brendan’s house 1F'],['1_2','Littleroot Town · May’s house 1F']]){
 ph.names[id]=label;(ph.groups['Littleroot Town']??=[]).push(id);
 const markers=giftVariants.flatMap(s=>s.members.filter(m=>m[0]===id).map(m=>marker('BPEE',id,m[1])));
 sections.BPEE[id]={bounds:[0,0,12,10],complete_terrain:true,cells:[{x:0,z:0,w:12,h:10,image:'terrain'}],markers};
}
const reviewedTrainerScenes=require('../v5-map-story-reference-data.js').wikiReviewedTrainerScenes;
for(const s of reviewedTrainerScenes.filter(s=>s.region!=='Unova')){
 const dir={IPKE:pg,BPEE:ph}[s.code],markers=s.marks.map(m=>marker(s.code,s.section,m.key)),bounds=s.code==='IPKE'?[0,0,2,1]:[0,0,Math.max(1,...markers.map(m=>m.x+1)),Math.max(1,...markers.map(m=>m.z+1))];
 dir.names[s.section]=s.label;(dir.groups[s.group]??=[]).push(s.section);
 sections[s.code][s.section]={bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3],image:'terrain'}],markers};
}
const pairedNpcRooms=require('../v5-map-story-reference-data.js').wikiPairedNpcRooms;
for(const s of pairedNpcRooms){
 pc.names[s.section]=s.label;(pc.groups[s.group]??=[]).push(s.section);
 sections.CPUE[s.section]=room([0,0,1,1],s.pairs.flatMap(p=>p.markers.map(m=>marker(s.code,s.section,m.key))));
}
const npcSceneRooms=require('../v5-map-story-reference-data.js').wikiNpcSceneRooms;
for(const s of npcSceneRooms){
 const dir={IPKE:pg,BPEE:ph,BPRE:pk}[s.code],m=marker(s.code,s.section,s.trainer.key),bounds=s.code==='IPKE'?[0,0,1,1]:[0,0,Math.max(1,m.x+1),Math.max(1,m.z+1)];
 dir.names[s.section]=s.label;(dir.groups[s.group]??=[]).push(s.section);
 sections[s.code][s.section]={bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3],image:'terrain'}],markers:[m]};
}
const unresolvedTrainerRooms=[
 {route:'sinnoh:oreburgh-city',region:'Sinnoh',area:'Oreburgh City',name:'Youngster Darius',id:'npc:sinnoh:oreburgh-city:youngster-darius',code:'CPUE',section:'47',label:'Oreburgh City · Gym',key:'o3',bounds:[0,0,1,1]},
 {route:'johto:violet-city',region:'Johto',area:'Violet City',name:'Bird Keeper Abe',id:'npc:johto:violet-city:bird-keeper-abe',code:'IPKE',section:'135',label:'Violet City · Gym',key:'o1',bounds:[0,0,1,1]},
 {route:'hoenn:route-118',region:'Hoenn',area:'Route 118',name:'Aroma Lady Rose',id:'npc:hoenn:route-118:aroma-lady-rose',code:'BPEE',section:'0_33',label:'Route 118',key:'object13',bounds:[0,0,80,20]},
 {route:'kanto:route-9',region:'Kanto',area:'Route 9',name:'Picnicker Alicia',id:'npc:kanto:route-9:picnicker-alicia',code:'BPRE',section:'3_27',label:'Route 9',key:'object0',bounds:[0,0,72,20]}
];
pk.unit=1;
for(const s of unresolvedTrainerRooms){
 const dir={CPUE:pc,IPKE:pg,BPEE:ph,BPRE:pk}[s.code],m=marker(s.code,s.section,s.key),[x,z,x1,z1]=s.bounds;
 dir.names[s.section]=s.label;dir.groups[s.area]=[s.section];
 sections[s.code][s.section]={bounds:s.bounds,complete_terrain:true,cells:[{x,z,w:x1-x,h:z1-z,image:'terrain'}],markers:[m]};
}
const wikiPairRooms=require('../v5-map-story-reference-data.js').wikiTrainerGroupRooms.filter(s=>['johto:azalea-town','sinnoh:lost-tower','kanto:kindle-road'].includes(s.routeId)&&!s.name.includes('Beth'));
for(const s of wikiPairRooms){
 const code={Johto:'IPKE',Sinnoh:'CPUE',Kanto:'BPRE'}[s.region],dir={IPKE:pg,CPUE:pc,BPRE:pk}[code];dir.names[s.section]=s.label;dir.groups[s.group]=[s.section];sections[code][s.section]=room([0,0,1,1],s.markers.map(m=>marker(code,s.section,m.key)));
}
const firstVisitFloors=require('../v5-map-story-reference-data.js').additionalRegionalTrainerRooms;
for(const s of firstVisitFloors){ph.names[s.section]=s.label;(ph.groups[s.group]??=[]).push(s.section);sections.BPEE[s.section]=room([0,0,1,1],[]);}
for(const id of ['124','178'])sections.IPKE[id]=room([0,0,1,1],[]);
const reviewedGiftRoles=[
 {route:'johto:route-30',region:'Johto',area:'Route 30',code:'IPKE',section:'127',label:'Route 30 · Apricorn house',marker:'o0',id:'interaction:johto:route-30:apricorn-man',name:'Man in southern house',bounds:[0,0,1,1]},
 {route:'sinnoh:iron-island',region:'Sinnoh',area:'Iron Island',code:'CPUE',section:'288',label:'Iron Island',marker:'o1',id:'interaction:sinnoh:iron-island:riley-strength',name:'Riley (Strength gift)',bounds:[3,15,4,16]},
 {route:'johto:new-bark-town',region:'Johto',area:'New Bark Town',code:'IPKE',section:'61',label:'New Bark Town · Professor Elm’s lab 1F',marker:'o2',id:'interaction:johto:new-bark-town:elm-assistant',name:"Elm's assistant",bounds:[0,0,1,1]},
 {route:'kanto:pewter-city',region:'Kanto',area:'Pewter City',code:'BPRE',section:'6_0',label:'Pewter City · Museum 1F',marker:'object2',id:'interaction:kanto:pewter-city:museum-scientist',name:'Museum scientist',bounds:[0,0,28,11]},
 {route:'kanto:pewter-city',region:'Kanto',area:'Pewter City',code:'BPRE',section:'3_2',label:'Pewter City',marker:'object6',id:'interaction:kanto:pewter-city:east-exit-npc',name:'NPC at east exit',bounds:[0,0,48,40]},
 {route:'hoenn:littleroot-town',region:'Hoenn',area:'Littleroot Town',code:'BPEE',section:'1_4',label:'Littleroot Town · Professor Birch’s lab',marker:'object2',id:'interaction:hoenn:littleroot-town:rival',name:'Rival',bounds:[0,0,13,13]},
 {route:'sinnoh:sandgem-town',region:'Sinnoh',area:'Sandgem Town',code:'CPUE',section:'422',label:'Sandgem Town · Pokémon Research Lab',marker:'o4',id:'interaction:sinnoh:sandgem-town:oak',name:'Professor Oak',bounds:[0,0,1,1]},
 {route:'johto:route-29',region:'Johto',area:'Route 29',code:'IPKE',section:'33',label:'Route 29',marker:'o6',id:'interaction:johto:route-29:catch-tutorial',name:'Lyra or Ethan',bounds:[18,12,21,13]}
];
for(const s of reviewedGiftRoles){const dir={CPUE:pc,IPKE:pg,BPEE:ph,BPRE:pk}[s.code],m=marker(s.code,s.section,s.marker),[x,z,x1,z1]=s.bounds;dir.names[s.section]=s.label;(dir.groups[s.area]??=[]).push(s.section);sections[s.code][s.section]={bounds:s.bounds,complete_terrain:true,cells:[{x,z,w:x1-x,h:z1-z,image:'terrain'}],markers:[m]};}
const mom=L.records.find(r=>r.area==='Nuvema Town'&&r.id==='xtransceiver'),actor={key:mom.key,type:mom.type,script:mom.script,x:6.5/32,y:5.5/32,sprite:147,sw:16,sh:16,...L.markerAnnotation(mom.area,mom.key,mom.type,{kind:mom.type,script:mom.script,sprite:mom.sprite,anchor:mom.anchor})};
assert(Q.guideObjectiveMarker(Q.guideObjectiveDescriptor(refs('Nuvema Town','Unova'),JSON.stringify(['unova:nuvema-town','items','xtransceiver'])),'390',[actor]));
const unova={version:'v122',release,areas:[{name:'Nuvema Town',views:[{label:'Outdoor',kind:'native',zone:389,matrix:'0',w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]},{label:'Section 390',kind:'native',zone:390,w:1,h:1,cells:[{x:0,y:0,id:1,size:1}],markers:[actor]},{label:'Player’s room · 2F',kind:'native',zone:391,w:1,h:1,cells:[{x:0,y:0,id:2,size:1}],markers:[]}]}],regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:'Nuvema Town'}],labels:[{name:'Nuvema Town',x:5.5,y:5.5}],access:[]}]};
for(const s of reviewedTrainerScenes.filter(s=>s.region==='Unova')){
 const v={...s.view,label:s.view.zoneOnly?'Outdoor map':s.label,matrix:'0',kind:'native',cells:s.view.cells.map((c,i)=>({...c,id:i})),markers:s.view.anchors.map(m=>({...m}))};
 const prior=unova.areas.find(a=>a.name===s.area);if(prior){prior.views=prior.views.filter(x=>x.zone!==v.zone);prior.views.push(v);}else unova.areas.push({name:s.area,views:[v]});
}
const sourceItemRooms=require('../v5-map-story-reference-data.js').wikiSourceItemRooms.filter(s=>s.region==='Unova');
for(const area of [...new Set(sourceItemRooms.filter(s=>!s.contextOnly).map(s=>s.area))]){
 const s=sourceItemRooms.find(s=>s.area===area),v=s.view,markers=v.requiredPortal?[{key:'source-exit',type:'warp',x:v.requiredPortal.x,y:v.requiredPortal.y,destination:{name:v.requiredPortal.name,zone:v.requiredPortal.zone}}]:[];
 const view={...v,label:s.label,kind:'native',cells:v.cells.map((c,i)=>({...c,id:i})),markers};
 const other={...view,zone:area==='Icirrus City'?113:239,matrix:area==='Icirrus City'?'0':null,label:'Other original view',markers:[]};
 const a=unova.areas.find(a=>a.name===area);if(a){a.views.push(view);}else unova.areas.push({name:area,views:[other,view]});
}
const sharedNpcScenes=require('../v5-map-story-reference-data.js').wikiSharedNpcSceneRooms;
for(const s of sharedNpcScenes){
 const dir={BPEE:ph,CPUE:pc,IPKE:pg}[s.code],ids=dir.groups[s.group]??=[];
 for(const id of (s.pairLabelSections||s.section).split('|')){dir.names[id]=s.label;if(!ids.includes(id))ids.push(id);sections[s.code][id]??=room([0,0,1,1],[])}
}
const regionalSourceBuildings=[...require('../v5-map-story-reference-data.js').wikiSourceItemRooms.filter(s=>s.region!=='Unova'),...require('../v5-map-story-reference-data.js').wikiSourceNpcRooms.filter(s=>s.region!=='Unova')];
for(const s of regionalSourceBuildings){
 const dir={BPEE:ph,BPRE:pk,CPUE:pc,IPKE:pg}[s.code];dir.names[s.section]=s.label;const ids=dir.groups[s.group]??=[];if(!ids.includes(s.section))ids.push(s.section);sections[s.code][s.section]??=room([0,0,1,1],[]);
}
const sourceTrainerRooms=require('../v5-map-story-reference-data.js').wikiSourceTrainerRooms;
for(const s of sourceTrainerRooms.filter(s=>s.region!=='Unova')){
 const dir={BPEE:ph,BPRE:pk,CPUE:pc,IPKE:pg}[s.code];dir.names[s.section]=s.label;const ids=dir.groups[s.group]??=[];if(!ids.includes(s.section))ids.push(s.section);sections[s.code][s.section]??=room([0,0,1,1],[]);
}
const unovaSourceNpcRooms=require('../v5-map-story-reference-data.js').wikiSourceNpcRooms.filter(s=>s.region==='Unova');
for(const s of unovaSourceNpcRooms){
 const v=s.view,area=unova.areas.find(a=>a.name===s.area),existing=area?.views.find(m=>m.zone===v.zone);
 const anchors=v.anchors.map(a=>({...a,x:.1,y:.2}));
 if(existing)existing.markers.push(...anchors);
 else{
  const row={...v,label:s.label,kind:'native',markers:anchors,cells:v.cells.map((c,i)=>({...c,id:i}))};
  if(area)area.views.push(row);else unova.areas.push({name:s.area,views:[row]});
 }
}
const unovaGiftRoles=[
 {area:'Route 1',route:'unova:route-1',id:'interaction:unova:route-1:juniper',name:'Professor Juniper',item:'juniper-pokeball'},
 {area:'Striaton City',route:'unova:striaton-city',id:'interaction:unova:striaton-city:gym-guide',name:'Gym guide',item:'gym-water'},
 {area:'Castelia City',route:'unova:castelia-city',id:'interaction:unova:castelia-city:battle-scientist',name:'Scientist (Scope Lens)',item:'scope'}
];
for(const q of unovaGiftRoles){const r=L.records.find(x=>x.area===q.area&&x.id===q.item),zone=Number(r.key.split(':')[0]),m={key:r.key,type:r.type,script:r.script,x:(r.anchor[2]+.5)/32,y:(r.anchor[3]+.5)/32,sprite:r.sprite,sw:16,sh:16,...L.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})};unova.areas.push({name:q.area,views:[{label:'Section '+zone,kind:'native',zone,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[m]}]});}
const exteriorItems=require('../v5-map-story-reference-data.js').additionalUnovaCollectibleAreas;
for(const area of [...new Set(exteriorItems.map(s=>s.area))]){
 const q=exteriorItems.find(s=>s.area===area),exterior=q.view;
 unova.areas.push({name:area,views:[{...exterior,label:q.label,kind:'native',cells:exterior.cells.map((c,i)=>({...c,id:i})),markers:[]}]});
}
for(const s of [...sourceItemRooms.filter(s=>s.contextOnly),...sourceTrainerRooms.filter(s=>s.region==='Unova')]){
 const v=s.view,nativeArea=s.mapArea||(s.routeId==='unova:shopping-mall-nine'?'Shopping Mall':s.area),a=unova.areas.find(a=>a.name===nativeArea),existing=a?.views.find(m=>m.zone===v.zone);
 if(!existing){const markers=v.anchors.map(m=>({...m,x:.2,y:.3}));if(nativeArea==='Shopping Mall'){
  const r=L.records.find(x=>x.key==='350:actor:7');Object.assign(markers[0],{...L.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor}),sprite:r.sprite,sw:16,sh:16});
 }
 const row={...v,label:s.label,kind:'native',cells:v.cells.map((c,i)=>({...c,id:i})),markers};if(a)a.views.push(row);else unova.areas.push({name:nativeArea,views:[row]});} else if(s.contextOnly)for(const anchor of v.anchors){if(!existing.markers.some(m=>m.key===anchor.key))existing.markers.push({...anchor,x:.2,y:.3});}
}
// Synthetic terrain for the original gate-zone lookup; fixtures are not player positions.
const crossGate=unova.areas.find(a=>a.name==='Bridge Gate'),eastGate=crossGate.views.find(v=>v.zone===380);
crossGate.views.unshift({...eastGate,zone:384,label:'Section 384',markers:[]});
unova.areas.push({name:'Marvelous Bridge',views:[{...eastGate,zone:263,label:'Outdoor map',markers:[]} ]});
// Both original reviewed seasonal layouts, independent of any actual trainer placement.
for(const s of [...sourceTrainerRooms,...sourceItemRooms].filter(x=>x.seasonalViews)){
 const area=unova.areas.find(a=>a.name===s.area),v=s.seasonalViews.winter;if(!area.views.some(x=>x.zone===v.zone))area.views.push({...v,label:'Reviewed winter '+v.zone,kind:'native',cells:v.cells.map((c,i)=>({...c,id:i})),markers:v.anchors.map(m=>({...m,x:.2,y:.3}))});
 const standard=area.views.find(x=>x.zone===s.view.zone);standard.label='Reviewed standard '+s.view.zone;
}
const mallWorkerRecord=L.records.find(x=>x.key==='350:actor:7'),mallWorker={key:mallWorkerRecord.key,type:'actor',script:mallWorkerRecord.script,x:.2,y:.3,sprite:mallWorkerRecord.sprite,sw:16,sh:16,...L.markerAnnotation(mallWorkerRecord.area,mallWorkerRecord.key,mallWorkerRecord.type,{kind:mallWorkerRecord.type,script:mallWorkerRecord.script,sprite:mallWorkerRecord.sprite,anchor:mallWorkerRecord.anchor})};
const mallTrainerActors=[3098,3108,3097,3107].map((script,i)=>({key:'350:actor:'+(20+i),type:'actor',script,x:.25+i*.1,y:.5,sprite:7,sw:16,sh:16}));
unova.areas.push({name:'Shopping Mall',views:[{zone:350,kind:'native',label:'Mall',w:1,h:1,cells:[{x:0,y:0,size:1,id:0}],markers:[mallWorker,...mallTrainerActors]}]});
// Synthetic runtime-script fixtures only; these are not measured game zones.
pc.names['51']='Oreburgh City · Northwest condominium';(pc.groups['Oreburgh City']??=[]).push('51');
sections.CPUE['51']=room([0,0,1,1],[marker('CPUE','51','o2')]);
const scriptTrainerFixtures=require('../v5-map-story-reference-data.js').wikiUnovaScriptTrainers.filter(s=>['Lass Kara','Biker Phillip','Parasol Lady Mariah'].includes(s.name));
for(const [i,s] of scriptTrainerFixtures.entries()){
 const zone=900+i,m={key:zone+':actor:0',type:'actor',script:s.script,x:.5,y:.5,sprite:7,sw:16,sh:16};
 const row={label:'Section '+zone,kind:'native',zone,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[m]},existing=unova.areas.find(a=>a.name===s.area);if(existing)existing.views.push(row);else unova.areas.push({name:s.area,views:[row]});
}
const theaterView={kind:'native',matrix:null,zone:77,label:'Section 77',w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[{key:'77:0',type:'warp',conditional:false,arrivalKey:'62:6',x:.42,y:.64,footprint:[3,1],destination:{name:'Nimbasa City',zone:62,matrix:'0'}}]};
const gateView={kind:'native',matrix:null,zone:51,label:'Section 51',w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[{key:'51:0',type:'warp',conditional:false,arrivalKey:'32:0',x:.5,y:.1,destination:{name:'Castelia City',zone:32}},{key:'51:1',type:'warp',conditional:false,arrivalKey:'326:1',x:.5,y:.9,destination:{name:'Route 4',zone:326}}]};
unova.areas.push({name:'Musical Theater',views:[theaterView]},{name:'Castelia Gate',views:[gateView]});
async function check(browser,origin,password,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];let unavailable=false,wrong=false,duplicate=false,duplicateUnova=false,duplicateUnovaScript=false,referenceUnavailable=false,wrongCrossGate=false,missingWinter=false;
 page.on('pageerror',e=>errors.push(e.stack));
 // Advance test time normally, offset only the original-map lookup date used by the season estimate.
 await context.addInitScript(()=>{try{const season=sessionStorage.getItem('wiki-fixture-season');if(!season||new URLSearchParams(location.search).get('locate')!=='1')return;const actual=Date.now.bind(Date),offset=Date.UTC(season==='winter'?2026:2027,season==='winter'?11:0,2,12)-actual();Date.now=()=>actual()+offset;}catch{}});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/api/map-npc-references')return unavailable||referenceUnavailable?r.fulfill({status:503,body:'fixture unavailable'}):r.fulfill({json:refs(u.searchParams.get('area'),u.searchParams.get('region'))});
  if(u.pathname==='/api/unova-map/v122/npc-references')return r.fulfill({json:refs(u.searchParams.get('area'),'Unova')});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const code=u.pathname.match(/^\/api\/incremental-map\/v1\/current\/([A-Z]+)$/)?.[1];
  if(code&&['CPUE','IPKE','BPRE','BPEE'].includes(code))return unavailable?r.fulfill({status:503,body:'fixture unavailable'}):r.fulfill({json:{schema:1,release,region:code,payload:code==='CPUE'?(wrong?{...pc,names:{258:'Other Area · 1F',259:'Oreburgh Gate · B1F'},groups:{'Other Area':['258'],'Oreburgh Gate':['259']}}:pc):code==='IPKE'?pg:code==='BPEE'?ph:pk}});
  const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/([A-Z]+)\/sections\/([0-9_]+)$/);
  if(m&&sections[m[1]]?.[m[2]]){
   let s=sections[m[1]][m[2]];if(duplicate&&m[1]==='CPUE'&&m[2]==='258')s={...s,markers:[...s.markers,hiker]};
   return r.fulfill({json:{schema:1,region:m[1],release,sectionId:m[2],payload:{region:m[1],sectionId:m[2],section:s,images:{terrain:image},sprites:{}}}});
  }
  if(/\/api\/unova-map\/(?:current|v122)\/catalog$/.test(u.pathname))return r.fulfill({json:duplicateUnova?{...unova,areas:[{...unova.areas[0],views:[...unova.areas[0].views,{...unova.areas[0].views[1],label:'Alternate player house'}]}]}:duplicateUnovaScript?{...unova,areas:unova.areas.map(a=>a.name===scriptTrainerFixtures[0].area?{...a,views:[...a.views,{...a.views[0],zone:999,label:'Synthetic duplicate script',markers:a.views[0].markers.map(m=>({...m,key:'999:actor:0'}))}]}:a)}:wrongCrossGate?{...unova,areas:unova.areas.map(a=>a.name==='Bridge Gate'?{...a,views:a.views.filter(v=>v.zone!==380)}:a)}:missingWinter?{...unova,areas:unova.areas.map(a=>({...a,views:a.views.filter(v=>![301,302,308].includes(v.zone))}))}:unova});
  if(/\/api\/unova-map\/(?:current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/png',body:Buffer.from(image.split(',')[1],'base64')});
  if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
  if(u.pathname.startsWith('/api/')&&unavailable)return r.fulfill({status:503,body:'fixture unavailable'});
  return r.continue();
 });
 const lookup=page.locator('[data-wiki-map-lookup]'),pin=page.locator('[data-wiki-location-pin]'),line=page.locator('[data-guide-reference-path],#guideReferenceCorridor');
 async function fit(){assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow');assert.equal(await line.count(),0,'lookup must never present a walking route');}
 async function wiki(areaId,searchText,kind,query,exactId){
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Companion wiki'));
  await page.getByRole('button',{name:'Find an area',exact:true}).click();const root=page.locator('[data-area-browser]');
  await root.locator('#ab-search').fill(searchText);await root.locator('[data-ab-action=open][data-ab-value="'+areaId+'"]').click();
  if(kind==='items'){await root.getByRole('button',{name:'Items & gifts',exact:true}).click();await root.getByRole('searchbox',{name:'Find item or gift'}).fill(query);}
  else if(kind==='npcs'){await root.getByRole('button',{name:'NPCs',exact:true}).click();await root.getByRole('searchbox',{name:'Find NPC or service'}).fill(query);await root.locator('[data-ab-npc]'+(exactId?'[data-ab-npc="'+exactId+'"]':'')+' summary').click();}
  else{await root.getByRole('button',{name:'Trainers',exact:true}).click();await root.getByRole('searchbox',{name:'Find trainer'}).fill(query);await root.locator('[data-ab-trainer-results] [data-ab-action=trainer]'+(exactId?'[data-ab-value="'+exactId+'"]':'')).click();}
  const a=(exactId&&kind==='items'?root.locator('[data-ab-item-row="'+exactId+'"]'):exactId&&kind==='npcs'?root.locator('[data-ab-npc="'+exactId+'"]'):root).getByRole('link',{name:'Find on map',exact:true});assert.equal(await a.count(),1);
  assert.ok(await a.evaluate(el=>{el.scrollIntoView({block:'center'});const b=el.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return (hit===el||el.contains(hit))&&b.height>=44;}),'tappable map lookup');
  const href=new URL(await a.getAttribute('href'),origin);assert.equal(href.searchParams.get('locate'),'1');
  await a.click();await page.waitForURL(/locate=1/);return href.href;
 }
 async function derivedReward(areaId,searchText,npcName,npcId,itemId){
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Companion wiki'));
  await page.getByRole('button',{name:'Find an area',exact:true}).click();const root=page.locator('[data-area-browser]');
  await root.locator('#ab-search').fill(searchText);await root.locator('[data-ab-action=open][data-ab-value="'+areaId+'"]').click();
  await root.getByRole('button',{name:'NPCs',exact:true}).click();await root.getByRole('searchbox',{name:'Find NPC or service'}).fill(npcName);
  const card=root.locator('[data-ab-npc="'+npcId+'"]');await card.locator('summary').click();assert.match(await card.innerText(),/Item-derived lead/);
  assert.equal(await card.getByRole('link',{name:'Find on map',exact:true}).count(),0);
  const a=card.getByRole('link',{name:'Find reward on map',exact:true});assert.equal(await a.count(),1);const href=new URL(await a.getAttribute('href'),origin);assert.deepEqual(JSON.parse(href.searchParams.get('goal')),[areaId,'items',itemId]);
  assert.ok(await a.evaluate(el=>{el.scrollIntoView({block:'center'});const b=el.getBoundingClientRect();return b.height>=44;}),'tappable reward map lookup');
  await a.click();await page.waitForURL(/locate=1/);
 }
 try{
  const item=await wiki('sinnoh:oreburgh-gate','Sinnoh Oreburgh Gate','items','rock smash');await pin.waitFor();assert.match(await lookup.innerText(),/HM - Rock Smash.*west entrance.*Marked original-map reference/s);assert.equal(await pin.getAttribute('cx'),'7.5');await fit();
  await page.getByLabel('Browse sections in this area').selectOption('259');await page.getByRole('heading',{name:/Oreburgh Gate · B1F/}).waitFor();assert.equal(await pin.count(),0);assert.match(await lookup.innerText(),/No individual marker shown/);
  await page.getByLabel('Browse sections in this area').selectOption('258');await pin.waitFor();
  console.log(width,'Wiki item opens exact floor; section browsing clear/restore');
  await wiki('sinnoh:oreburgh-gate','Sinnoh Oreburgh Gate','trainers','Curtis');await pin.waitFor();assert.equal(await pin.getAttribute('cx'),'17.5');assert.match(await lookup.innerText(),/Camper Curtis.*Marked original-map reference/s);await fit();console.log(width,'Wiki trainer opens exact original actor');
  const npc=await wiki('sinnoh:oreburgh-gate','Sinnoh Oreburgh Gate','npcs','Hiker');await pin.waitFor();assert.equal(await pin.getAttribute('cx'),'7.5');assert.match(await lookup.innerText(),/Hiker.*Marked original-map reference/s);await fit();
  await wiki('unova:nuvema-town','Unova Nuvema Town','npcs','Looker');await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('[data-wiki-map-lookup]')?.textContent.includes('Original reference room only'));assert.match(await lookup.innerText(),/Looker.*Original reference room only/s);assert.equal(await pin.count(),0);await fit();
  console.log(width,'NPC card opens exact gift giver and automatic dialogue room');
  await wiki('kanto:route-25','Kanto Route 25','items','S.S. Ticket');
  assert.equal(new URL(page.url()).searchParams.get('area'),'Route 25');
  await page.waitForFunction(()=>document.querySelector('[data-wiki-map-lookup]')?.textContent.includes('Help Bill restore his normal form in Sea Cottage'));
  await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});assert.match(await lookup.innerText(),/S\.S\. Ticket.*Help Bill restore his normal form in Sea Cottage.*Original reference room only/s);
  assert.equal(await pin.count(),0);await fit();console.log(width,'Bill’s ticket opens original Sea Cottage, no pickup pin');
  await derivedReward('kanto:route-25','Kanto Route 25','Bill','interaction-derived:kanto:route-25:bill','ss-ticket');
  await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});assert.match(await lookup.innerText(),/S\.S\. Ticket.*Original reference room only/s);assert.equal(await pin.count(),0);await fit();console.log(width,'derived Bill reward opens the same cottage, no NPC pin');
  await derivedReward('sinnoh:oreburgh-city','Sinnoh Oreburgh City','Northwestern condo NPC','interaction-derived:sinnoh:oreburgh-city:nw','nw-dusk');
  await pin.waitFor();assert.match(await lookup.innerText(),/Dusk Ball.*Marked original-map reference/s);await fit();console.log(width,'derived clue opens canonical reward marker, not a new NPC');
  for(const [id,name] of [['prop','Prop Case'],['echo','Echoed Voice']]){
   const url=await wiki('unova:nimbasa-city','Unova Nimbasa City','items',name,id);
   assert.equal(new URL(url).searchParams.get('area'),'Musical Theater');await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   console.log(width,name,'canonical gift opens the separately named Theater');
  }
  const biancaGate=await wiki('unova:castelia-city','Unova Castelia City','trainers','Rival Bianca','npc:unova:castelia-city:rival-bianca');
  assert.equal(new URL(biancaGate).searchParams.get('area'),'Castelia Gate');await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();console.log(width,'Bianca canonical Castelia battle opens separate north Gate room');
  for(const [area,search,item,id] of [['sinnoh:route-206','Sinnoh Route 206','PP Up','pp'],['sinnoh:mt-coronet','Sinnoh Mt. Coronet','Super Repel','3f-super-repel-1'],['hoenn:safari-zone','Hoenn Safari Zone','Nugget','nugget-hidden'],['johto:route-41','Johto Route 41','Stardust','dust-ne']]){
   // Filter by canonical full item name or unique source location to avoid same-name pickups.
   const query=area==='sinnoh:mt-coronet'?'NW rock':area==='hoenn:safari-zone'?'Near hidden PP Up':item;
   await wiki(area,search,'items',query,id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   console.log(width,item,'reviewed room only, no false pickup pin');
  }


  for(const [area,search,item,id] of [['sinnoh:route-205','Sinnoh Route 205','Repel','repel-n'],['kanto:silph-co','Kanto Silph Co.','Thunder Wave','2f-tm-thunder-wave']]){
   await wiki(area,search,'items',item,id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   console.log(width,item,'exact original floor only');
  }
  for(const s of rewardRooms){
   await wiki(s.routeId,s.region+' '+s.area,'items',s.name,s.id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   assert.ok((await lookup.innerText()).includes(s.name));
   console.log(width,s.name,'source battle prerequisite room only, no pickup pin');
  }
  for(const s of gymRewardRooms){
   await wiki(s.routeId,s.region+' '+s.area,'items',s.item.name,s.item.id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   assert.ok((await lookup.innerText()).includes(s.item.name));console.log(width,s.item.name,'gym reward room only, no extra pickup');
  }
  for(const s of storyRewardRooms.filter(s=>s.item.id!=='ss-ticket')){
   await wiki(s.routeId,s.region+' '+s.area,'items',s.item.name,s.item.id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   assert.ok((await lookup.innerText()).includes(s.item.name));console.log(width,s.item.name,'story reward room only, no extra pickup');
  }
  for(const s of npcSceneRooms){
   await wiki(s.routeId,s.region+' '+s.area,'npcs',s.npc.name,s.npc.id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   assert.ok((await lookup.innerText()).includes(s.npc.name));console.log(width,s.npc.name,'NPC story/reward room, no new battle');
  }
  for(const s of exteriorItems){
   await wiki(s.routeId,s.region+' '+s.area,'items',s.item.name,s.item.id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   assert.ok((await lookup.innerText()).includes(s.item.name));console.log(width,s.item.name,'original area only, no pickup pin');
  }
  for(const s of scriptTrainerFixtures){
   const url=await wiki(s.routeId,'Unova '+s.area,'trainers',s.name,s.id);await pin.waitFor();
   assert.match(await lookup.innerText(),/Battle stage, roster and current placement are unverified/);assert.match(await lookup.innerText(),/Marked original-map reference/);await fit();
   console.log(width,s.name,'synthetic unique script reference only, no battle stage inferred');
   if(width===390&&s===scriptTrainerFixtures[0]){
    duplicateUnovaScript=true;await page.goto(url);await page.getByLabel('Map section',{exact:true}).waitFor();await page.waitForFunction(()=>document.querySelector('[data-wiki-map-lookup]')?.textContent.includes('No individual marker shown'));assert.equal(await pin.count(),0);duplicateUnovaScript=false;console.log(width,'duplicate script across original views stays unpinned');
   }
  }
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Companion wiki'));
  await page.getByRole('button',{name:'Find an area',exact:true}).click();
  var rewardRoot=page.locator('[data-area-browser]');await rewardRoot.locator('#ab-search').fill('Hoenn Rustboro City');await rewardRoot.locator('[data-ab-action=open][data-ab-value="hoenn:rustboro-city"]').click();
  await rewardRoot.getByRole('button',{name:'NPCs',exact:true}).click();await rewardRoot.getByRole('searchbox',{name:'Find NPC or service'}).fill('Mr. Stone');
  var stone=rewardRoot.locator('[data-ab-npc="interaction:hoenn:rustboro-city:mr-stone"]');await stone.locator('summary').click();
  var stoneReward=stone.locator('[data-ab-reward-map="stone-letter"]');await stoneReward.waitFor();
  assert.deepEqual(JSON.parse(new URL(await stoneReward.getAttribute('href'),origin).searchParams.get('goal')),['hoenn:rustboro-city','items','stone-letter']);
  await stoneReward.click();await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});assert.match(await lookup.innerText(),/Letter.*Original reference room only/s);assert.equal(await pin.count(),0);await fit();console.log(width,'explicit Mr. Stone card opens exact Letter reward map directly');
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Companion wiki'));
  await page.getByRole('button',{name:'Find an area',exact:true}).click();
  var trainerRewardRoot=page.locator('[data-area-browser]');await trainerRewardRoot.locator('#ab-search').fill('Hoenn Route 119');await trainerRewardRoot.locator('[data-ab-action=open][data-ab-value="hoenn:route-119"]').click();
  await trainerRewardRoot.getByRole('button',{name:'Trainers',exact:true}).click();await trainerRewardRoot.getByRole('searchbox',{name:'Find trainer'}).fill('Rival Brendan');await trainerRewardRoot.locator('[data-ab-trainer-results] [data-ab-action=trainer][data-ab-value="npc:hoenn:route-119:rival-brendan-may"]').click();
  await trainerRewardRoot.locator('[data-ab-trainer-rewards] summary').click();
  var trainerMap=trainerRewardRoot.locator('[data-ab-trainer-reward-map]');await trainerMap.waitFor();
  assert.deepEqual(JSON.parse(new URL(await trainerMap.getAttribute('href'),origin).searchParams.get('goal')),['hoenn:route-119','items','fly']);
  await trainerMap.click();await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});assert.match(await lookup.innerText(),/Fly.*Original reference room only/s);assert.equal(await pin.count(),0);await fit();console.log(width,'trainer prerequisite card opens canonical Fly reward map without progression');
  for(const s of regionalSourceBuildings){
   const t=s.item||s.npc;await wiki(s.routeId,s.region+' '+s.area,s.item?'items':'npcs',t.name,t.id);await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);if(s.item?.id==='red-under'||s.item?.id==='green-shard-1'){await page.getByRole('heading',{name:new RegExp(s.area+' · Underwater')}).waitFor();}await fit();console.log(width,t.name,s.area,'source-listed building or exterior context, no actor or pickup pin');
  }
  for(const s of sharedNpcScenes){
   await wiki(s.routeId,s.region+' '+s.area,'npcs',s.npc.name,s.npc.id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);
   assert.equal(await pin.count(),0);await fit();
   const picked=page.getByLabel('Browse sections in this area').locator('option:checked');
   if(await picked.count())assert.equal(await picked.getAttribute('value'),s.section);
   console.log(width,s.npc.name,'exact group scene room only, no individual actor');
  }
  for(const s of sourceTrainerRooms)for(const t of s.trainers){
   if(s.seasonalViews)await page.evaluate(()=>sessionStorage.setItem('wiki-fixture-season','standard'));
   const href=await wiki(s.routeId,s.region+' '+s.area,'trainers',t.name,t.id);await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();console.log(width,t.name,s.area,'source-only trainer room or area');
   if(s.seasonalViews){
    const selected=page.locator('select[aria-label="Map section"]').locator('option:checked');
    assert.equal(await selected.textContent(),'Reviewed standard '+s.view.zone);
    try{await page.evaluate(()=>sessionStorage.setItem('wiki-fixture-season','winter'));await page.goto(href);await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});assert.equal(await selected.textContent(),'Reviewed winter '+s.seasonalViews.winter.zone);await fit();assert.equal(await pin.count(),0);
     missingWinter=true;await page.goto(href);await page.getByRole('heading',{name:s.area,exact:true}).waitFor();assert.equal(await page.locator('[data-wiki-location-room]').count(),0);assert.equal(await pin.count(),0);await fit();
    }finally{missingWinter=false;await page.evaluate(()=>sessionStorage.removeItem('wiki-fixture-season'))}
    console.log(width,s.area,'reviewed seasonal layout selection; missing winter does not invent a target');
   }
   if(s.mapArea){await page.getByRole('heading',{name:s.mapArea,exact:true}).waitFor();assert.equal(await page.locator('select[aria-label="Map section"]').locator('option:checked').textContent(),'Section 380');
    wrongCrossGate=true;try{await page.goto(href);await page.getByRole('heading',{name:s.area,exact:true}).waitFor();assert.equal(await page.locator('[data-wiki-location-room]').count(),0);assert.equal(await pin.count(),0);await fit();}finally{wrongCrossGate=false}
    console.log(width,'Marvelous Bridge canonical trainer opens exact east gate; missing gate cannot select west or a fake pin');
   }
  }
  for(const [id,name] of [['waitress-flo','Waitress Flo'],['rich-boy-manuel','Rich Boy Manuel'],['waiter-bert','Waiter Bert'],['lady-isabel','Lady Isabel']]){
   await wiki('unova:shopping-mall-nine','Unova Shopping Mall Nine','trainers',name,'npc:unova:shopping-mall-nine:'+id);await pin.waitFor();assert.match(await lookup.innerText(),/Marked original-map reference/);await fit();console.log(width,name,'Shopping Mall exact original script map reference');
  }
  await wiki('unova:shopping-mall-nine','Unova Shopping Mall Nine','items','Thunderstone','thunderstone');await pin.waitFor();assert.match(await lookup.innerText(),/Thunderstone.*Marked original-map reference/s);await fit();console.log(width,'Shopping Mall canonical reward opens the native short-name area');
  await page.goto(origin+'/unova-local-review.html?region=Unova&area=Shopping+Mall+Nine');await page.getByRole('heading',{name:'Shopping Mall',exact:true}).waitFor();await fit();console.log(width,'Shopping Mall canonical area overview opens the original mall');
  for(const s of unovaSourceNpcRooms){
   await wiki(s.routeId,s.region+' '+s.area,'npcs',s.npc.name,s.npc.id);await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();console.log(width,s.npc.name,s.area,'source-only original Unova home or exterior context');
  }
  for(const s of sourceItemRooms){
   if(s.seasonalViews)await page.evaluate(()=>sessionStorage.setItem('wiki-fixture-season','standard'));
   const href=await wiki(s.routeId,s.region+' '+s.area,'items',s.item.name,s.item.id);await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();console.log(width,s.item.name,'source-only original room or area, no item pin');
   if(s.seasonalViews){const selected=page.locator('select[aria-label="Map section"]').locator('option:checked');assert.equal(await selected.textContent(),'Reviewed standard '+s.view.zone);
    try{await page.evaluate(()=>sessionStorage.setItem('wiki-fixture-season','winter'));await page.goto(href);await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});assert.equal(await selected.textContent(),'Reviewed winter '+s.seasonalViews.winter.zone);await fit();assert.equal(await pin.count(),0);
     if(s.item.id==='shadow-health'){missingWinter=true;await page.goto(href);await page.getByRole('heading',{name:s.area,exact:true}).waitFor();assert.equal(await page.locator('[data-wiki-location-room]').count(),0);assert.equal(await pin.count(),0);await fit();}
    }finally{missingWinter=false;await page.evaluate(()=>sessionStorage.removeItem('wiki-fixture-season'));}
   }
  }
  for(const s of reviewedTrainerScenes){
   await wiki(s.routeId,s.region+' '+s.area,'trainers',s.trainer.name,s.trainer.id);await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   console.log(width,s.trainer.name,'one original group room, no primary actor or extra battle inferred');
  }
  for(const s of pairedNpcRooms){
   for(const p of s.pairs){
    await wiki(s.routeId,s.region+' '+s.area,'npcs',p.npc.name,p.npc.id);
    await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
    assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
    console.log(width,p.npc.name,'shared source containment room, not a wild encounter or separate battle');
   }
  }
  for(const s of groupedGiftRooms){
   const targets=[...s.gifts.map(t=>['items',t]),...s.npcs.map(t=>['npcs',t]),...(s.includeTrainer?[['trainers',s.trainer]]:[])];
   for(const [kind,t] of targets){
    await wiki(s.routeId,s.region+' '+s.area,kind,t.name,t.id);
    await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
    assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
    console.log(width,t.name,'original shared story room, no arbitrary actor pin');
   }
  }
  for(const s of unresolvedTrainerRooms){
   await wiki(s.route,s.region+' '+s.area,'trainers',s.name);
   await pin.waitFor();assert.match(await lookup.innerText(),/Battle stage, roster and current placement are unverified/);
   assert.match(await lookup.innerText(),/Marked original-map reference/);assert.ok((await lookup.innerText()).includes(s.name));
   await fit();console.log(width,s.name,'Wiki-only source marker; no battle stage or walking route inferred');
  }
  for(const s of wikiPairRooms){
   await wiki(s.routeId,s.region+' '+s.area,'trainers',s.name);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Battle stage, roster and current placement are unverified/);
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   console.log(width,s.name,'paired trainer room only; no arbitrary primary pin');
  }
  for(const s of firstVisitFloors){
   const t=s.trainers[0];await wiki(s.routeId,s.region+' '+s.area,'trainers',t.name,t.id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   console.log(width,t.name,'first-visit floor, no invented actor or battle order');
  }
  for(const [id,name] of [['razor-fang-1f-1','Razor Fang'],['max-revive-2f-4','Max Revive'],['hm-rock-climb-3f-7','Rock Climb']]){
   await wiki('johto:victory-road','Johto Victory Road','items',name,id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   console.log(width,name,'Johto Victory Road original floor, no pickup pin');
  }
  for(const s of reviewedGiftRoles){
   await wiki(s.route,s.region+' '+s.area,'npcs',s.name,s.id);await pin.waitFor();
   assert.match(await lookup.innerText(),/Marked original-map reference/);assert.ok((await lookup.innerText()).includes(s.name));await fit();
   console.log(width,s.name,'exact original gift-role map reference');
  }
  for(const s of unovaGiftRoles){await wiki(s.route,'Unova '+s.area,'npcs',s.name,s.id);await pin.waitFor();assert.match(await lookup.innerText(),/Marked original-map reference/);await fit();console.log(width,s.name,'Unova source gift role locates exact original actor');}
  if(width===390){
   referenceUnavailable=true;await page.goto(npc);await page.getByRole('heading',{name:/Oreburgh Gate · 1F/}).waitFor();assert.match(await lookup.innerText(),/Hiker.*west entrance.*No individual marker shown/s);assert.equal(await pin.count(),0);await fit();referenceUnavailable=false;
   duplicate=true;await page.goto(npc);await page.getByRole('heading',{name:/Oreburgh Gate · 1F/}).waitFor();assert.equal(await pin.count(),0);await fit();duplicate=false;
   await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Companion wiki'));await page.getByRole('button',{name:'Find an area',exact:true}).click();const root=page.locator('[data-area-browser]');await root.locator('#ab-search').fill('Unova Route 3');await root.locator('[data-ab-action=open][data-ab-value="unova:route-3"]').click();await root.getByRole('button',{name:'NPCs',exact:true}).click();await root.getByRole('searchbox',{name:'Find NPC or service'}).fill('Breeder Adelaide');await root.locator('[data-ab-npc] summary').click();assert.equal(await root.getByRole('link',{name:'Find on map',exact:true}).count(),0);assert.match(await root.locator('[data-ab-npc]').innerText(),/Item-derived lead/);assert.equal(await root.getByRole('link',{name:'Find reward on map',exact:true}).count(),0);
   console.log(width,'NPC reference-only fallback, duplicate marker rejection and derived card exclusion');
  }
  await wiki('johto:national-park','Johto National Park','items','Soothe Bell');const choose=page.getByLabel('Choose section',{exact:true});await choose.waitFor();assert.equal(await pin.count(),0);assert.equal(await choose.locator('option').count(),2);
  await choose.selectOption('487');await page.getByRole('button',{name:'Open area',exact:true}).click();await pin.waitFor();assert.match(await lookup.innerText(),/Soothe Bell.*Marked original-map reference/s);await fit();console.log(width,'Ambiguous original states preserve explicit section chooser');
  for(const s of giftVariants){
   await wiki(s.routeId,s.region+' '+s.area,'items',s.item.name,s.item.id);
   const picker=page.getByLabel('Choose section',{exact:true});await picker.waitFor();assert.equal(await pin.count(),0);assert.equal(await picker.locator('option').count(),2);assert.deepEqual((await picker.locator('option').evaluateAll(os=>os.map(o=>o.value))).sort(),['1_0','1_2']);
   const search=page.getByLabel('Find area or floor',{exact:true});await search.fill('Professor Birch');assert.equal(await picker.locator('option[value="1_4"]').count(),1);await search.fill(s.area);assert.equal(await picker.locator('option').count(),2);
   await picker.selectOption('1_2');await page.getByRole('button',{name:'Open area',exact:true}).click();await pin.waitFor();
   assert.match(await lookup.innerText(),/Marked original-map reference/);await fit();
   console.log(width,s.item.name,'explicit player home variant; no automatic guide destination');
  }
  for(const s of Object.values(require('../v5-map-story-reference-data.js').wikiGiftNpcVariantRefs)){
   await wiki(s.routeId,'Hoenn Littleroot Town','npcs',s.npc.name,s.npc.id);
   const picker=page.getByLabel('Choose section',{exact:true});await picker.waitFor();assert.equal(await pin.count(),0);
   assert.deepEqual((await picker.locator('option').evaluateAll(os=>os.map(o=>o.value))).sort(),['1_0','1_2']);
   await picker.selectOption('1_2');await page.getByRole('button',{name:'Open area',exact:true}).click();
   await page.getByRole('heading',{name:/May’s house 1F/}).waitFor();if(s.originalActorReference){await pin.waitFor();assert.match(await lookup.innerText(),/Marked original-map reference/);}else{assert.equal(await pin.count(),0);assert.match(await lookup.innerText(),/No individual marker shown/);}await fit();
   console.log(width,s.npc.name,'explicit home context, named original actor only');
  }
  const unovaLink=await wiki('unova:nuvema-town','Unova Nuvema Town','items','Xtransceiver');await pin.waitFor();assert.match(await lookup.innerText(),/Xtransceiver.*Marked original-map reference/s);await fit();console.log(width,'Unova exact floor opens selected item');
  if(width===390){
   duplicateUnova=true;await page.goto(unovaLink);
   await page.getByLabel('Map section',{exact:true}).waitFor();assert.equal(await page.getByLabel('Map section',{exact:true}).locator('option').count(),4);assert.equal(await pin.count(),0);await fit();duplicateUnova=false;
   await wiki('johto:victory-road','Johto Victory Road','trainers','Silver');await page.locator('[data-wiki-location-room]').waitFor();assert.match(await lookup.innerText(),/Rival Silver.*Original reference room only/s);assert.equal(await pin.count(),0);await fit();console.log(width,'Moving NPC room and duplicate Unova views remain unpinned');
   // Existing area planner keeps start blank, never guesses player position.
   await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Companion wiki'));await page.getByRole('button',{name:'Find an area',exact:true}).click();const root=page.locator('[data-area-browser]');await root.locator('#ab-search').fill('Sinnoh Oreburgh Gate');await root.locator('[data-ab-action=open][data-ab-value="sinnoh:oreburgh-gate"]').click();await root.getByRole('button',{name:'Exits & access',exact:true}).click();await root.getByRole('button',{name:'Review all approach routes and regional access',exact:true}).click();
   assert.deepEqual(await page.evaluate(()=>({from:V().drafts.pathGraphV5.from,to:V().drafts.pathGraphV5.to})),{from:'',to:JSON.stringify(['sinnoh','oreburgh gate'])});
   console.log(width,'Area-level directions planner opens exact destination without a guessed start');
  }
  // Deliberately wrong/duplicate native identity must never become a target pin.
  if(width===390){for(const mode of ['wrong','duplicate']){
    wrong=mode==='wrong';duplicate=mode==='duplicate';
    await page.goto(item);await page.getByRole('heading',{name:wrong?/Other Area · 1F/:/Oreburgh Gate · 1F/}).waitFor();assert.equal(await pin.count(),0);assert.match(await lookup.innerText(),/No individual marker shown/);await fit();
   }wrong=duplicate=false;}
  unavailable=true;await page.goto(item);await page.locator('[data-reference-fallback="Sinnoh"]').waitFor({timeout:30000});assert.match(await lookup.innerText(),/HM - Rock Smash.*west entrance.*No individual marker shown/s);assert.equal(await pin.count(),0);await fit();console.log(width,'No native map fallback retains source directions only');
  assert.deepEqual(errors,[]);console.log(width,'PASS');
 }finally{await context.close()}
}
(async()=>{const password='synthetic-wiki-lookup-12345',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;
 const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of process.env.LOOKUP_WIDTH?[Number(process.env.LOOKUP_WIDTH)]:[320,390,1280]){await check(browser,origin,password,width);console.log(name,width,'PASS')}}finally{await browser.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
