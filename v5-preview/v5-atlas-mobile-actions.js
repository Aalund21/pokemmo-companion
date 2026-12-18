'use strict';
/* Manual navigation, map viewport and view preference forms. */
const V5AtlasMobileActions=function({A,T,prefs,selected,isBusy,isOwner,isNamedOwner,getProfile,getProfileData,getMaps,getRouteTools,getCrossResult,setCrossResult,getPlayResult,clearPlayResult,manualNav,setMobileCenter,setCursorIndex,currentMobileVisit,activeAtlasRoute,cross,accessForRoute,crossAlternativeSignature,getViewport,getImage,confirmChange,notify,save,rerender,checkpointListPrefs,localMarkerPrefs,atlasFlyTarget,wikiFlyPanel,setWikiFlyRequest,mappingQueuePrefs,mappingQueueData,navCoveragePrefs,navCoverageData,getRegions,downloadText}){
const actions=new Set(["checkpointListFilter","localMarkerFilter","wikiFlyCompare","mobileFocus","manualPosition","manualVisit","mappingQueueFilter","mappingQueueExport","navCoverageFilter","navCoverageExport","mapListFilter","select","visualPixelArt","view","layers"]);
function handles(k){return actions.has(k)}
function click(button){if(isBusy()||!isOwner())return;const u=prefs(),key=button.dataset.mobileAtlas,m=selected();if(!m)return;try{if(key==='pick-position'){if(!m.tileGrid)throw Error('Calibrate this map first');u.mode='manual-position';setMobileCenter({owner:getProfile(),mapId:m.id,x:.5,y:.5})}
 else if(key==='clear-position'){manualNav().position=null;u.mode='none'}
 else if(key==='clear-target'){manualNav().destination=null}
 else if(key==='manual-target'){if(!m.tileGrid?.end)throw Error('Mark a destination tile first');manualNav().destination=getRouteTools().manualNavigationPoint(m,m.tileGrid.end,T)}
 else if(key==='route-target'){if(getPlayResult()||getCrossResult()?.owner!==getProfile())throw Error('Choose a single-destination route');const point=getCrossResult().result.steps.at(-1);manualNav().destination=getRouteTools().manualNavigationPoint(getMaps().find(x=>x.id===point.mapId),point,T)}
 else if(key==='resume-route'){if(getPlayResult()&&!confirmChange('Replace the active multi-objective route with a single-destination route?'))return;const d=manualNav(),q=getRouteTools().resumeManualNavigation(getMaps(),cross().links,d.position,d.destination,T,accessForRoute(),{avoidTrainers:u.avoidTrainers===true,avoidEncounters:u.avoidEncounters===true});setCrossResult({owner:getProfile(),result:q.result,alternativeSignature:crossAlternativeSignature()});clearPlayResult();u.selected=q.position.mapId;u.mode='none';setMobileCenter({owner:getProfile(),mapId:u.selected,...T.center(selected().tileGrid,q.position)})}
 else if(key.startsWith('zoom-')){const levels=[100,150,200,300,400],n=levels.indexOf(Number(u.zoom)||100);u.zoom=key==='zoom-fit'?100:levels[Math.max(0,Math.min(4,(n<0?0:n)+(key==='zoom-in'?1:-1)))];const vp=getViewport(),im=getImage();if(vp&&im?.clientWidth&&im?.clientHeight)setMobileCenter({owner:getProfile(),mapId:m.id,x:Math.min(1,(vp.scrollLeft+vp.clientWidth/2)/im.clientWidth),y:Math.min(1,(vp.scrollTop+vp.clientHeight/2)/im.clientHeight)});if(u.mode!=='inspect-tile')u.mode='none'}else if(key==='view-only'){u.mode='none'}else{const q=currentMobileVisit();if(!q)return;const i=q.index+(key==='next'?1:key==='previous'?-1:0);if(i<0||i>=q.total)return;const v=q.visits[i],map=getMaps().find(x=>x.id===v.mapId);if(!map?.tileGrid)return;setCursorIndex(i);u.selected=map.id;u.mode='none';const p=T.center(map.tileGrid,v.points[0]);setMobileCenter({owner:getProfile(),mapId:map.id,...p})}save();rerender()}catch(err){notify(err.message)}}
function run(k,{name,u,f}){
if(!handles(k))throw Error('Unknown atlas form action');
if(k==='checkpointListFilter'){const m=selected();if(!m)throw Error('Choose map');Object.assign(checkpointListPrefs(m),{query:f.query,unlinked:f.unlinked===true,page:0});}
else if(k==='localMarkerFilter'){const m=selected();if(!m)throw Error('Choose map');A.markerPage(m.markers,{query:f.query,kind:f.kind,status:f.status});Object.assign(localMarkerPrefs(m),{query:f.query,kind:f.kind,status:f.status,page:0});}
else if(k==='wikiFlyCompare'){const target=atlasFlyTarget(u);if(!target||!isNamedOwner(name))throw Error('Choose an exact area destination first');const q=wikiFlyPanel(target);if(!q.canonical.some(x=>x[0]===f.from))throw Error('Choose actual current area in this region');setWikiFlyRequest({signature:q.signature,from:f.from,confirmed:f.departure===true,at:Date.now()});}
else if(k==='mobileFocus'){u.mobileFocus=f.focused===true;if(u.mobileFocus)u.mode='none';}
else if(k==='manualPosition'){const m=selected();manualNav().position=getRouteTools().manualNavigationPoint(m,{col:Number(f.col)-1,row:Number(f.row)-1},T);u.mode='none';save()
 }
else if(k==='manualVisit'){const q=currentMobileVisit(),matches=getRouteTools().manualRouteMatches(manualNav().position,activeAtlasRoute(),getMaps(),T),match=matches.find(x=>x.visit===Number(f.visit)&&x.step===Number(f.step));if(!q||!match)throw Error('Route or recorded position changed');setCursorIndex(match.visit);u.selected=manualNav().position.mapId;u.mode='none';setMobileCenter({owner:name,mapId:u.selected,...T.center(selected().tileGrid,manualNav().position)});save()
 }
else if(k==='mappingQueueFilter'){Object.assign(mappingQueuePrefs(),{region:getRegions().includes(f.region)?f.region:'',query:String(f.query||'').slice(0,160),kind:f.kind,page:0});save()
 }
else if(k==='mappingQueueExport'){downloadText('pokemmo-private-mapping-work-queue.json',JSON.stringify(mappingQueueData(),null,2),'application/json');return false
 }
else if(k==='navCoverageFilter'){Object.assign(navCoveragePrefs(),{region:getRegions().includes(f.region)?f.region:'',query:String(f.query||'').slice(0,160),filter:f.filter,page:0});save()
 }
else if(k==='navCoverageExport'){downloadText('pokemmo-private-navigation-readiness.json',JSON.stringify(navCoverageData(),null,2),'application/json');return false
 }
else if(k==='mapListFilter'){getProfileData().ui.atlasMapFilterV5={region:getRegions().includes(f.region)?f.region:'',query:String(f.query||'').slice(0,160)};save()}
else if(k==='select')u.selected=f.id;else if(k==='visualPixelArt'){u.pixelArt=f.sharp===true;save()}
else if(k==='view')Object.assign(u,{zoom:Number(f.zoom),mode:f.mode,kind:f.kind,label:f.label,sightingId:f.sightingId});else if(k==='layers')u.layers=Object.fromEntries([...A.kinds,'Path','Tiles','Trainer paths','Encounter zones','Farm plots','Movement evidence','Terrain suggestions','Position candidates','Reconstruction coverage','Source landmarks','Private reconstruction','Private terrain evidence','Alternate routes'].map(x=>[x,f[x]===true]));
return true;
}
return {handles,click,run};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasMobileActions;
