'use strict';
/* Encounter zones, hunt, objective and playthrough forms. The controller owns event guards, busy state and final rendering. */
const V5AtlasPlayActions=function({A,T,getRouteTools,selected,store,huntPrefs,encounterData,playPrefs,setPlayResult,refreshChallengePath,getCrossResult,manualNav,save,rerender,clearChallengePreview,gridMaps,allPlayCandidates,playSaved,linkedObjectives,cross,accessForRoute,clearCrossResult,markerFilters,objectiveFilters,clearWalkthroughAudit}){
const actions=new Set(["huntSearch","zoneAdd","playFilter","challengeFind","playFind","markerSearch","objectiveReviewFilter"]);
function handles(k){return actions.has(k)}
// true requests the controller's normal render; false means the action already handled it or was cancelled.
async function run(k,{name,u,f}){
if(!handles(k))throw Error('Unknown atlas form action');
if(k==='huntSearch'){Object.assign(huntPrefs(),{query:f.query,area:String(f.area||'').trim(),region:f.region,method:f.method,horde:f.horde,season:f.season,speciesId:null,zonePage:0,refPage:0})}
else if(k==='zoneAdd'){const m=selected();if(!m?.tileGrid)throw Error('Create a tile grid first');if((m.encounterZones||[]).length>=100)throw Error('Maximum 100 zones per map');const input={...f};for(const k of ['left','top','right','bottom','accessCol','accessRow'])input[k]=Number(f[k])-1;const z=A.encounterZone(m,input,encounterData());await store({...m,encounterZones:[...(m.encounterZones||[]),z]});return false}
else if(k==='playFilter'){const z=playPrefs();Object.assign(z,{mode:f.mode,region:f.region,strictObjectives:f.strictObjectives===true,query:f.query||'',page:0,avoid:f.mode===z.mode?z.avoid:['progress','items','gather'].includes(f.mode)});setPlayResult(null)}
else if(k==='challengeFind'){refreshChallengePath(true,f.exitConfirmed===true,f.ordered===true);if(getCrossResult()?.challenge){u.layers??={};u.layers.Path=true;u.mode='none';const m=manualNav().position;if(m?.mapId)u.selected=m.mapId;}save();rerender();return false;}
else if(k==='playFind'){clearChallengePreview();const z=playPrefs(),gm=gridMaps(),a=gm.find(m=>m.id===f.from),b=gm.find(m=>m.id===f.to);if(!a?.tileGrid.start||!b?.tileGrid.end)throw Error('Mark start and final destination tiles first');const targets=A.selectedObjectives(allPlayCandidates(z),playSaved(z));getRouteTools().validateObjectiveSelection(linkedObjectives(),targets.map(x=>x.id));const result=T.objectivePlan(gm,cross().links,{mapId:a.id,...a.tileGrid.start},{mapId:b.id,...b.tileGrid.end},targets,accessForRoute(),f.avoid===true,u.avoidEncounters===true);Object.assign(z,{from:a.id,to:b.id,avoid:f.avoid===true});setPlayResult({owner:name,result,selectionSignature:JSON.stringify(playSaved(z))});clearCrossResult();}
else if(k==='markerSearch'){Object.assign(markerFilters(),{query:f.query,kind:f.kind,region:f.region,activeOnly:f.activeOnly===true,exactLabel:f.exactLabel===true,page:0})}
else if(k==='objectiveReviewFilter'){const z=objectiveFilters();Object.assign(z,{region:f.region||'',query:f.query||'',kind:f.kind,status:f.status,completionFilter:f.completionFilter,page:0,readyPage:0});clearWalkthroughAudit();rerender();return false}
return true;
}
return {handles,run};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasPlayActions;
