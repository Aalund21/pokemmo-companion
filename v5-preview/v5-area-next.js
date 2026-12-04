/* Local next-stop review. Uses the existing graph, not straight-line distances. */
const V5AreaNext=(function(){
'use strict';
function calculate({route,map,links,checks,position,access,run=null,objectives=null,avoidTrainers=false,avoidEncounters=false,now=Date.now()},R,T){
 const out={status:'',rows:[],excluded:[],best:null,reviewedAt:now};
 if(!map?.tileGrid)return {...out,status:'Calibrate this map before reviewing walking distances'};
 const start=R.manualNavigationStatus(position,[map],T);
 if(!start.current||start.mapId!==map.id)return {...out,status:'Confirm your current position on this map'};
 if(access===null||access===undefined)return {...out,status:'Enable reviewed regional field access first'};
 if(run&&!Array.isArray(objectives?.rows))return {...out,status:'Review active playthrough objectives first'};
 const byKey=new Map((objectives?.rows||[]).map(x=>[x.key,x])),targets=[];
 for(const link of links){
  if(link.mapId!==map.id||link.route?.id!==route.id||link.done||link.excluded||link.repeatable)continue;
  const row=byKey.get(link.key),name=link.entry?.name||'Unresolved checkpoint';
  const reject=reason=>out.excluded.push({key:link.key,name,reason});
  if(!link.valid||!link.routeAllowed||link.conflict){reject('Invalid or unresolved checkpoint');continue}
  if(link.entry?.choiceGroup&&!run){reject('Choose an alternative gift first');continue}
  if(run&&row?.state!=='selected'){reject(row?.state||'Not selected by current run');continue}
  const gate=R.objectiveAccess(link,access);if(!gate.allowed){reject(gate.status);continue}
  const p=map.markers[link.index];if(!p){reject('No reviewed interaction marker');continue}
  try{targets.push({id:link.key,name,required:row?.required===true,point:{mapId:map.id,...T.cellAt(map.tileGrid,p)}})}catch{reject('Interaction position needs review')}
 }
 if(!targets.length)return {...out,status:'No eligible mapped objectives on this floor; review remaining checklist'};
 if(targets.length>100)return {...out,status:'Too many targets for one local review; review a smaller map section'};
 const q=T.multiFindBatch([map],[],start.point,targets,access,run?run.rules.avoid===true:avoidTrainers,avoidEncounters,now);
 const byTarget=new Map(targets.map(x=>[x.id,x]));
 out.rows=q.rows.map(x=>({...x,...byTarget.get(x.id)})).sort((a,b)=>Number(b.required)-Number(a.required)||(a.steps??Infinity)-(b.steps??Infinity)||a.name.localeCompare(b.name));
 // Never substitute a convenient optional stop for an unreachable mandatory one.
 const required=out.rows.filter(x=>x.required),pendingRequired=(objectives?.rows||[]).some(x=>x.required&&!['done','alternative-excluded','choice-pending','repeatable'].includes(x.state)),pool=required.length?required:pendingRequired?[]:out.rows;
 out.best=pool.find(x=>x.steps!==null&&!x.error)||null;
 out.status=out.best?'Next reviewed interaction — verify story and access in game':required.length||pendingRequired?'Required objectives need path or reference review; optional stops not substituted':'No reviewed path to eligible mapped objectives';
 return out;
}
return {calculate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5AreaNext;
