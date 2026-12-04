/* Reviewed area-level approaches only. Explicit local Fly departure, field access and landing unlocks are independent. */
(function(root){
function planFlyApproaches(input) {
  'use strict';
  const {origin, destination, flyAccess, departureAccess, flyDestinations = [], routeOptions, isReviewedStep} = input;
  const valid = n => n && typeof n.id === 'string' && n.id.trim() && typeof n.region === 'string' && n.region.trim() && typeof n.area === 'string' && n.area.trim();
  if (!valid(origin) || !valid(destination) || !Array.isArray(flyDestinations) || flyDestinations.length > 200 || typeof routeOptions !== 'function' || typeof isReviewedStep !== 'function') throw Error('Invalid Fly approach inputs');
  if (origin.region !== destination.region) return {status:'interregional', options:[], bounded:true, guidance:'Use regional travel planning before local directions.'};
  const choices = [];
  const state = (value, reason, reasons) => {if(value!==true) reasons.push({state:value===false?'locked':'unknown',reason});};
  function collect(method, start, gates) {
    const result = start.id===destination.id ? {available:[{steps:[],missing:[],available:true}],locked:[]} : routeOptions(start.id,destination.id);
    if (!result || !Array.isArray(result.available) || !Array.isArray(result.locked)) throw Error('Invalid directed route result');
    const rows = [...result.available.map(row=>({row,available:true})),...result.locked.map(row=>({row,available:false}))];
    const seen = new Set();
    for (const {row,available} of rows) {
      if (!row || !Array.isArray(row.steps) || !Array.isArray(row.missing)) throw Error('Invalid route option');
      let at = start.id;
      let reviewed = true;
      for (const step of row.steps) {
        if (!step || step.from!==at || typeof step.to!=='string') throw Error('Noncontiguous route option');
        at=step.to;
        if (step.authority!=='reviewed' || isReviewedStep(step)!==true) reviewed=false;
      }
      if(at!==destination.id) throw Error('Route does not end at selected destination');
      const signature=JSON.stringify(row.steps.map(s=>[s.from,s.to,s.edgeId??null,s.requires??[]]));
      if(seen.has(signature))continue;
      seen.add(signature);
      const reasons=gates.slice();
      if(!reviewed) reasons.push({state:'unknown',reason:'One or more directed connections lack reviewed access evidence.'});
      for(const missing of row.missing) {
        const requirement=typeof missing?.requirement==='string'?missing.requirement:'Unresolved route requirement';
        reasons.push({state:missing?.kind==='unreviewed'?'unknown':missing?.available===false?'locked':'unknown',reason:requirement+(missing?.reason?' — '+missing.reason:'')});
      }
      if(!available && !row.missing.length) reasons.push({state:'unknown',reason:'Route solver did not confirm access.'});
      if(row.available!==true && available) reasons.push({state:'unknown',reason:'Route availability is inconsistent.'});
      const status=reasons.some(r=>r.state==='locked')?'locked':reasons.length?'unknown':'available';
      choices.push({method,start,destination,status,reasons,walkingTransitions:reviewed?row.steps.length:null,steps:reviewed?row.steps:[],geometry:'Area-level only; tile paths require separate verification.'});
    }
    if(!rows.length) choices.push({method,start,destination,status:gates.some(r=>r.state==='locked')?'locked':'unknown',reasons:[...gates,{state:'unknown',reason:'No recorded directed route; coverage may be incomplete.'}],walkingTransitions:null,steps:[],geometry:'No verified area chain.'});
  }
  collect('walk',origin,[]);
  const unique=new Set([origin.id]);
  for (const landing of flyDestinations) {
    if(!valid(landing))throw Error('Invalid Fly destination');
    if(landing.region!==origin.region)continue;
    if(landing.id===origin.id)continue;
    if(unique.has(landing.id))throw Error('Duplicate Fly destination');
    unique.add(landing.id);
    if(origin.id===destination.id)continue;
    const gates=[];
    state(flyAccess,'Regional Fly field use is not confirmed.',gates);
    state(departureAccess,'Fly departure from this location is not confirmed.',gates);
    state(landing.unlocked,'Fly destination is not confirmed unlocked.',gates);
    collect('fly',landing,gates);
  }
  const rank={available:0,locked:1,unknown:2};
  choices.sort((a,b)=>rank[a.status]-rank[b.status]||(a.walkingTransitions??Infinity)-(b.walkingTransitions??Infinity)||Number(a.method==='fly')-Number(b.method==='fly')||a.start.id.localeCompare(b.start.id));
  return {status:choices.some(x=>x.status==='available')?'available':choices.some(x=>x.status==='locked')?'conditional':'unknown', options:choices,bounded:true,guidance:'Ordered by confirmed access and recorded walking transitions, not travel time. Other routes may exist.'};
}
const api={planFlyApproaches};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5FlyApproach=api;
})(globalThis);
