'use strict';
/* Expanded draft annotation recovery forms and inventory filters. The controller owns shared state, event guards and final rendering. */
const V5AtlasExpansionActions=function({A,T,selected,isOwner,getMaps,getPlotReview,farmData,relocateExpandedPlots,encounterData,save,store,cross,clearRouteResults,rerender,expansionReviewPrefs,reconstructionInventoryPrefs}){
const actions=new Set(["expansionPlotsApply","expansionBedApply","expansionZonesApply","expansionPathApply","expansionConnectionsApply","expansionAnnotationFilter","expansionAnnotationApply","reconstructionInventoryFilter"]);
function handles(k){return actions.has(k)}
async function run(k,{name,u,f}){
if(!handles(k))throw Error('Unknown atlas form action');
if(k==='expansionPlotsApply'||k==='expansionBedApply'){const m=selected();if(!m?.reconstruction?.expansion||!isOwner(name))throw Error('Open expanded draft');const keys=k==='expansionBedApply'?JSON.parse(f.keys):Array.from({length:30},(_,i)=>i).filter(i=>f['pick'+i]===true).map(i=>f['key'+i]);if(k==='expansionBedApply'&&!A.expansionPlotReview(m,getMaps(),farmData().plots,T,getPlotReview()).beds.some(b=>b.keys.length===12&&JSON.stringify(b.keys)===JSON.stringify(keys)))throw Error('Complete bed changed; review again');await relocateExpandedPlots(m,keys,f.confirmed===true,name);return false}
else if(k==='expansionZonesApply'){const m=selected();if(!m?.reconstruction?.expansion||!isOwner(name))throw Error('Open expanded draft');const keys=Array.from({length:30},(_,i)=>i).filter(i=>f['pick'+i]===true).map(i=>f['key'+i]);const next=A.applyExpansionZones(m,getMaps(),encounterData(),keys,f.confirmed===true,T);u.layers??={};u.layers['Encounter zones']=true;save();await store(next);return false}
else if(k==='expansionPathApply'){const m=selected();if(!m?.reconstruction?.expansion||!isOwner(name))throw Error('Open expanded draft');const next=A.applyExpansionPath(m,getMaps(),f.key,f.confirmed===true,T);u.layers??={};u.layers.Path=true;u.mode='none';save();await store(next);return false}
else if(k==='expansionConnectionsApply'){const m=selected();if(!m?.reconstruction?.expansion||!isOwner(name))throw Error('Open expanded draft');const keys=Array.from({length:20},(_,i)=>i).filter(i=>f['pick'+i]===true).map(i=>f['key'+i]);const z=cross();z.links=A.applyExpansionConnections(m,getMaps(),z.links,keys,f.confirmed===true,T);clearRouteResults();save();rerender();return false}
else if(k==='expansionAnnotationFilter'){const m=selected();if(!m?.reconstruction?.expansion)throw Error('Open expanded draft');Object.assign(expansionReviewPrefs(m),{query:f.query,filter:f.filter,category:['terrain','trainers'].includes(f.category)?f.category:'annotations',page:0});save();rerender();return false}
else if(k==='expansionAnnotationApply'){const m=selected();if(!m?.reconstruction?.expansion)throw Error('Open expanded draft');const keys=Array.from({length:30},(_,i)=>i).filter(i=>f['pick'+i]===true).map(i=>f['key'+i]);await store(A.applyExpansionAnnotations(m,getMaps(),keys,f.confirmed===true,T));return false}
else if(k==='reconstructionInventoryFilter'){Object.assign(reconstructionInventoryPrefs(),{region:f.region,query:f.query,filter:f.filter,page:0});save();rerender();return false}
return true;
}
return {handles,run};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasExpansionActions;
