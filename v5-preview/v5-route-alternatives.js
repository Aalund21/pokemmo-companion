/* Bounded, directed alternative routes; never assumes unknown terrain is traversable. */
(function(root){
'use strict';
const norm=s=>String(s).trim().toLowerCase();
function access(region,requirement,ctx){
 const r=String(requirement),lower=norm(r),checks=ctx.checks||{},strict=ctx.strict===true,manual=ctx.unlocked||[];
 const gate=/^(badge|story):(gym[0-7]|story[0-9]{1,2})$/i.exec(r);
 if(gate&&((norm(gate[1])==='badge'&&gate[2].startsWith('gym'))||(norm(gate[1])==='story'&&gate[2].startsWith('story')))){
  const key=gate[2].toLowerCase(),available=checks[region+':'+key]===true;
  return {region,requirement:r,available,reason:available?'Progress recorded':'Required milestone not recorded: '+key,kind:'progress',guidance:null};
 }
 const reference=(ctx.references||[]).find(x=>x.region===region&&norm(x.ability)===lower);
 const rule=(ctx.status||[]).find(x=>x.region===region&&norm(x.ability)===lower);
 const field=(ctx.fieldAbilities||[]).some(x=>norm(x)===lower)||!!reference;
 let available=false,reason;
 if(strict&&field){available=rule?.available===true;reason=available?'Confirmed regional field access':rule?.missing?.join('; ')||'Regional field-use rule not recorded'}
 else if(/^zone:/i.test(r)){available=(ctx.zones||[]).includes(JSON.stringify([region,r]));reason=available?'Zone access confirmed':'Zone access not confirmed'}
 else{available=manual.some(x=>norm(x)===lower);reason=available?'Manually marked available':'Access not recorded'}
 const guidance=reference?{location:reference.location||'Unknown',badge:reference.badgeName||'',status:reference.status,note:reference.note||''}:null;
 return {region,requirement:r,available,reason,kind:field?'field':'access',guidance};
}
function enumerate({from,to,adj,edgeKey,edgeAccess,startAccess=[],maxSearch=100,maxPaths=8}){
 if(!Number.isInteger(maxSearch)||maxSearch<2||maxSearch>200||!Number.isInteger(maxPaths)||maxPaths<1||maxPaths>12)throw Error('Invalid route search limits');
 const options=new Map(),attempts=new Set(),queue=[];let searches=0;
 function bfs(relaxed,banned){
  if(!relaxed&&startAccess.some(x=>!x.available))return null;
  const prev=new Map([[from,null]]),q=[from];
  for(let i=0;i<q.length;i++){
   const at=q[i];if(at===to){const steps=[];let x=at;while(prev.get(x)){const e=prev.get(x);steps.unshift(e);x=e.from}return steps}
   for(const e of adj(at)){if(banned===edgeKey(e)||prev.has(e.to)||!relaxed&&edgeAccess(e).some(x=>!x.available))continue;prev.set(e.to,e);q.push(e.to)}
  }
  return null;
 }
 function run(relaxed,banned=null){
  const attempt=JSON.stringify([relaxed,banned]);if(attempts.has(attempt)||searches>=maxSearch)return;
  attempts.add(attempt);searches++;const steps=bfs(relaxed,banned);if(steps===null)return;
  const id=JSON.stringify(steps.map(edgeKey));if(options.has(id))return;
  const req=new Map();for(const a of startAccess.concat(steps.flatMap(edgeAccess)))req.set(JSON.stringify([a.region,norm(a.requirement)]),a);
  const requirements=[...req.values()],missing=requirements.filter(x=>!x.available);
  const row={id,steps,requirements,missing,available:missing.length===0};
  options.set(id,row);queue.push(row);
 }
 run(false);run(true);
 // Seek a different corridor by removing one edge of a previously found route. Never mutate the source graph.
 for(let i=0;i<queue.length&&searches<maxSearch;i++){
  const steps=queue[i].steps;if(!steps.length)continue;
  const indices=[...new Set([0,steps.length-1,...Array.from({length:Math.min(12,steps.length)},(_,j)=>Math.floor(j*(steps.length-1)/Math.max(1,Math.min(12,steps.length)-1)))])];
  for(const j of indices){run(false,edgeKey(steps[j]));run(true,edgeKey(steps[j]));if(searches>=maxSearch)break}
  if(options.size>=maxPaths*4)break;
 }
 const all=[...options.values()].sort((a,b)=>a.steps.length-b.steps.length||a.missing.length-b.missing.length||a.id.localeCompare(b.id));
 const available=all.filter(x=>x.available).slice(0,maxPaths),locked=all.filter(x=>!x.available).slice(0,maxPaths);
 return {available,locked,searches,bounded:true,status:available.length?'Available under recorded access':locked.length?'All discovered routes require additional access':'No recorded route found — coverage may be incomplete'};
}
function areas(g,from,to,ctx,includeManual=true){
 const nodes=new Map(g.nodes.map(n=>[n.id,n]));if(!nodes.has(from)||!nodes.has(to))throw Error('Choose known areas');
 const adj=new Map();for(const [i,e] of g.edges.entries()){if(!includeManual&&e.authority==='manual')continue;const x={...e,edgeId:String(i)};if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push(x)}
 return enumerate({from,to,adj:n=>adj.get(n)||[],edgeKey:e=>e.edgeId,edgeAccess:e=>e.requires.map(r=>access(nodes.get(e.from).region,r,ctx)),maxSearch:100,maxPaths:6});
}
function tiles(map,T,ctx,settings={},now=Date.now()){
 const g=T.validate(map.tileGrid);if(!g.start||!g.end)return {available:[],locked:[],status:'Choose start and destination',bounded:true,searches:0};
 const cells=T.obstacleState(g,now).cells,risk=settings.avoidTrainers?T.trainerRisk(g):new Set(),all=new Set(T.fieldAbilities.map(norm));
 const pass=i=>!risk.has(i)&&T.canTraverse(cells[i],all,settings.avoidEncounters===true);
 const id=p=>p.row*g.cols+p.col,start=id(g.start),end=id(g.end),point=i=>({col:i%g.cols,row:Math.floor(i/g.cols)});
 if(!pass(start)||!pass(end))return {available:[],locked:[],status:'Start or destination lacks reviewed traversable terrain',bounded:true,searches:0};
 const required=i=>(T.terrain[cells[i]]?.requires||[]).map(r=>access(map.region,r,ctx));
 const dirs=[[0,-1,'north'],[1,0,'east'],[0,1,'south'],[-1,0,'west']];
 const adj=i=>{const p=point(i),out=[];for(const [dx,dy,d] of dirs){if(dirs.some(x=>x[2]===cells[i])&&cells[i]!==d)continue;const c=p.col+dx,r=p.row+dy;if(c<0||r<0||c>=g.cols||r>=g.rows)continue;const to=r*g.cols+c;if(pass(to))out.push({from:i,to})}return out};
 const result=enumerate({from:start,to:end,adj,edgeKey:e=>e.from+':'+e.to,edgeAccess:e=>required(e.to),startAccess:required(start),maxSearch:32,maxPaths:4});
 for(const r of result.available.concat(result.locked))r.points=[point(start),...r.steps.map(e=>point(e.to))];
 return result;
}
const api={access,enumerate,areas,tiles};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5RouteAlternatives=api;
})(globalThis);
