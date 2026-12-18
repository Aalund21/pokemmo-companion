'use strict';
/* Marker progress, reviewed encounter routing and cross-map controls. */
const V5AtlasMarkerActions=function({A,T,selected,prefs,isBusy,setBusy,isOwner,getProfile,getProfileData,getMaps,gridMaps,cross,accessForRoute,encounterData,routeRefs,atlasSightings,linkedObjectives,getRouteTools,store,setCrossResult,clearPlayResult,setFocusedMarker,setMarkerTap,rerender,notify,confirmChange}){
function checkpoint(e){
 const objective=e.target.closest('[data-atlas-checkpoint-search]');
 if(objective){getProfileData().ui.atlasCheckpointV5=objective.dataset.atlasCheckpointSearch;getProfileData().ui['detail:v5atlas-checkpoint-link']=true;rerender();return true}
 if(e.target.closest('[data-atlas-checkpoint-clear]')){getProfileData().ui.atlasCheckpointV5='';rerender();return true}
 return false;
}
async function huntAction(hunt){
if(isBusy()||!isOwner())return;setBusy(true);try{if(hunt.dataset.atlasZoneRemove!==undefined){const m=selected(),i=Number(hunt.dataset.atlasZoneRemove);if(!m||!m.encounterZones?.[i])return;await store({...m,encounterZones:m.encounterZones.filter((_,j)=>j!==i)})}else{const [id,i]=JSON.parse(hunt.dataset.atlasHuntRoute),m=getMaps().find(x=>x.id===id),z=m?.encounterZones?.[i],a=gridMaps().find(x=>x.id===(cross().from||prefs().selected));if(!a?.tileGrid.start||!z||z.revision!==(m.tileGrid?.revision??null)||!encounterData().has(z.key))throw Error('Choose a valid start map and reviewed encounter zone');const result=T.multiFind(gridMaps(),cross().links,{mapId:a.id,...a.tileGrid.start},{mapId:id,col:z.accessCol,row:z.accessRow},accessForRoute(),prefs().avoidTrainers===true,prefs().avoidEncounters===true);setCrossResult({owner:getProfile(),result});clearPlayResult();setFocusedMarker(null);prefs().selected=id;prefs().mode='none';rerender()}}catch(err){notify(err.message)}finally{setBusy(false)}return
}
async function editAction(edit){
const m=selected();if(!m||isBusy())return;setBusy(true);try{if(edit.dataset.atlasRequired!==undefined){const i=Number(edit.dataset.atlasRequired),p=m.markers[i];if(!p)return;const markers=m.markers.slice();markers[i]={...p,required:!p.required};await store({...m,markers})}else if(edit.dataset.atlasCollected!==undefined){const i=Number(edit.dataset.atlasCollected),p=m.markers[i];if(!p||!['Item','Hidden item'].includes(p.kind))return;const markers=m.markers.slice();markers[i]={...p,collected:!p.collected};await store({...m,markers})}else{const trainers=(m.tileGrid?.trainers||[]).slice(),i=Number(edit.dataset.atlasTrainerToggle??edit.dataset.atlasTrainerRemove);if(!trainers[i])return;if(edit.dataset.atlasTrainerRemove!==undefined)trainers.splice(i,1);else trainers[i]={...trainers[i],defeated:!trainers[i].defeated};await store({...m,tileGrid:{...m.tileGrid,trainers}})}}catch(err){notify(err.message)}finally{setBusy(false)}return
}
function markerButtonAction(markerButton){
if(isBusy()||!isOwner())return;try{const route=markerButton.dataset.atlasMarkerRoute!==undefined,[id,i]=JSON.parse(markerButton.dataset.atlasMarkerRoute??markerButton.dataset.atlasMarkerOpen),m=getMaps().find(x=>x.id===id),p=m?.markers[i];if(!p)throw Error('Marker unavailable');const z=cross(),a=gridMaps().find(x=>x.id===(z.from||prefs().selected));if(route){if(!A.visualMarkerEligible(m,p,routeRefs(),T))throw Error('Source landmark needs review before routing');if(!a?.tileGrid.start||!m.tileGrid)throw Error('Mark a start tile and select its map in cross-map navigation first');const status=A.markerStatus(p,atlasSightings());if(['Caught','Expired','Reported ended','Completed for character','Sighting unavailable','Collected'].includes(status)||linkedObjectives().some(x=>x.mapId===id&&x.index===i&&!x.routeAllowed))throw Error('This objective is no longer a routing target');const link=linkedObjectives().find(x=>x.mapId===id&&x.index===i);if(link){const gate=getRouteTools().objectiveAccess(link,accessForRoute(z.unlocked));if(!gate.allowed&&!confirmChange(gate.status+' — route to the interaction tile only, without assuming the objective is accessible?'))return;}const result=T.multiFind(gridMaps(),z.links,{mapId:a.id,...a.tileGrid.start},{mapId:m.id,...T.cellAt(m.tileGrid,p)},accessForRoute(z.unlocked),prefs().avoidTrainers===true,prefs().avoidEncounters===true);setCrossResult({owner:getProfile(),result});clearPlayResult();}setMarkerTap(null);setFocusedMarker({owner:getProfile(),mapId:id,index:i});prefs().selected=id;prefs().mode='none';getProfileData().ui['detail:v5atlas-cross']=route||getProfileData().ui['detail:v5atlas-cross'];rerender()}catch(err){notify(err.message)}return
}
function crossButtonAction(crossButton){
if(isBusy()||!isOwner())return;if(crossButton.dataset.atlasCrossOpen!==undefined){if(getMaps().some(m=>m.id===crossButton.dataset.atlasCrossOpen)){prefs().selected=crossButton.dataset.atlasCrossOpen;rerender()}}else{const i=Number(crossButton.dataset.atlasCrossRemove),z=cross();if(Number.isInteger(i)&&i>=0&&i<z.links.length){z.links.splice(i,1);setCrossResult(null);clearPlayResult();rerender()}}return
}
function match(e){
 const hunt=e.target.closest('[data-atlas-hunt-route],[data-atlas-zone-remove]');if(hunt)return ()=>huntAction(hunt);
 const edit=e.target.closest('[data-atlas-trainer-toggle],[data-atlas-trainer-remove],[data-atlas-collected],[data-atlas-required]');if(edit)return ()=>editAction(edit);
 const markerButton=e.target.closest('[data-atlas-marker-open],[data-atlas-marker-route]');if(markerButton)return ()=>markerButtonAction(markerButton);
 const crossButton=e.target.closest('[data-atlas-cross-open],[data-atlas-cross-remove]');if(crossButton)return ()=>crossButtonAction(crossButton);
 return null;
}
return {match,checkpoint};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasMarkerActions;
