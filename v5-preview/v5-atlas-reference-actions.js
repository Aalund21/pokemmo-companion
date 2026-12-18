'use strict';
/* Candidate objectives, checkpoint links and route/service searches. */
const V5AtlasReferenceActions=function({A,T,selected,routeRefs,getMaps,getRouteTools,getRouteAlternatives,getProfileData,isNamedOwner,store,gridMaps,cross,accessForRoute,setCrossResult,clearPlayResult,notify,rerender,setFocusedMarker,alternativeContext,alternativeKey,setLocalAlternatives}){
const actions=new Set(["candidateObjective","inventoryFilter","checkpointLink","serviceFind","localAlternatives"]);
function handles(k){return actions.has(k)}
async function run(k,{name,u,f}){
if(!handles(k))throw Error('Unknown atlas form action');
if(k==='candidateObjective'){const m=selected();if(!m||m.owner!==name)throw Error('Choose a loaded candidate map');const next=A.candidateObjective(m,routeRefs(),getMaps(),{markIndex:Number(f.mark),key:f.key,col:Number(f.col)-1,row:Number(f.row)-1,confirmed:f.confirmed===true},T,getRouteTools());await store(next);return false;}
else if(k==='inventoryFilter'){getProfileData().ui.atlasInventoryV5={region:f.region,query:f.query,filter:f.filter,page:0}}
else if(k==='checkpointLink'){const m=selected();if(!m||!isNamedOwner(name))throw Error('Choose a loaded map');const i=Number(f.index),p=getRouteTools().linkMarker(routeRefs(),getMaps(),m.id,i,f.key),markers=m.markers.slice();markers[i]=p;await store({...m,markers});return false}
else if(k==='serviceFind'){const gm=gridMaps(),a=gm.find(x=>x.id===f.from);if(!a?.tileGrid.start)throw Error('Mark a start tile');const rows=A.services(getMaps(),f.kind,routeRefs(),T),candidates=[],invalid=[];if(rows.length>100)throw Error('Choose a more specific service type (100 candidates maximum)');for(const x of rows){try{const m=gm.find(m=>m.id===x.mapId);candidates.push({id:JSON.stringify([x.mapId,x.index]),point:{mapId:m.id,...T.cellAt(m.tileGrid,x)}})}catch(e){invalid.push(x)}}const batch=T.multiFindBatch(gm,cross().links,{mapId:a.id,...a.tileGrid.start},candidates,accessForRoute(),u.avoidTrainers===true,u.avoidEncounters===true),errors=invalid.length+batch.rows.filter(x=>x.error).length,found={best:batch.best?{destination:rows.find(x=>JSON.stringify([x.mapId,x.index])===batch.best.id),result:batch.best.result}:null,unreachable:batch.rows.filter(x=>!x.error&&x.status!=='Connected').length};getProfileData().ui.serviceV5={kind:f.kind,from:a.id};if(!found.best){setCrossResult(null);clearPlayResult();notify('No confirmed reachable service. '+errors+' candidates need review.');rerender();return false}const {destination:x,result}=found.best;setCrossResult({owner:name,result});clearPlayResult();setFocusedMarker({owner:name,mapId:x.mapId,index:x.index});u.selected=x.mapId;u.mode='none';notify(x.label+' · '+(result.steps.length-1)+' graph steps; '+found.unreachable+' unreachable candidates; '+errors+' need review');rerender();return false}
else if(k==='localAlternatives'){
 const m=selected();if(!m?.tileGrid?.start||!m.tileGrid.end)throw Error('Choose start and destination on a reviewed grid');
 const now=Date.now(),result=getRouteAlternatives().tiles(m,T,alternativeContext(m,u),{avoidTrainers:u.avoidTrainers===true,avoidEncounters:u.avoidEncounters===true},now);
 setLocalAlternatives({owner:name,map:m,key:alternativeKey(m,u),result,expires:now+60000});u.layers??={};u.layers['Alternate routes']=true;u.mode='none';rerender();return false
  }
return true;
}
return {handles,run};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasReferenceActions;
