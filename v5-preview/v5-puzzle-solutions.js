/* Reviewed puzzle-state guidance. No automated inputs or game integration.
 * Only exact independently reviewed states and transitions are traversed.
 * Observations from incomplete recordings are not automatically solutions. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleSolutions=a})(globalThis,function(){
'use strict';
const token=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,120}$/.test(v);
const label=(v,n=240)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\x00-\x1f\x7f]/.test(v);
const stamp=(v,now)=>Number.isSafeInteger(v)&&v>0&&v<=now;
const statesMax=500,actionsMax=2000;
const tile=p=>p&&Number.isSafeInteger(p.col)&&Number.isSafeInteger(p.row)&&p.col>=0&&p.row>=0&&p.col<200&&p.row<200;
const sameTile=(a,b)=>a.col===b.col&&a.row===b.row;
// Movement instructions are generated only from reviewed contiguous tiles.
// This is not a shortcut finder: never split a diagonal into an invented path.
function cardinalMoves(points){
 if(!Array.isArray(points)||points.length<2||points.length>20001||!points.every(tile))throw Error('Reviewed contiguous tile sequence required');
 const runs=[];
 for(let i=1;i<points.length;i++){
  const dx=points[i].col-points[i-1].col,dy=points[i].row-points[i-1].row;
  if(Math.abs(dx)+Math.abs(dy)!==1)throw Error('Each walking step must move exactly one tile up, down, left or right');
  const direction=dx===1?'right':dx===-1?'left':dy===1?'down':'up';
  if(runs.at(-1)?.direction===direction)runs.at(-1).count++;
  else runs.push({direction,count:1});
 }
 return runs;
}
function movement(a,states){
 if(a.movement===undefined)return null;
 const m=a.movement,from=states.get(a.from)?.position,to=states.get(a.to[0])?.position;
 if(!m||m.kind!=='walk'||a.kind!=='deterministic'||!token(m.mapId)||!token(m.mapRevision)||!from||!to||!tile(from)||!tile(to)||from.mapId!==m.mapId||to.mapId!==m.mapId||from.mapRevision!==m.mapRevision||to.mapRevision!==m.mapRevision)throw Error('Walking instructions require matching reviewed endpoints on one map revision');
 const runs=cardinalMoves(m.tiles);
 if(!sameTile(from,m.tiles[0])||!sameTile(to,m.tiles.at(-1)))throw Error('Walking tiles must match the reviewed puzzle states');
 return runs;
}
const directions=Object.freeze({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]});
const crossingKinds=['ice-slide','spinner','cannon','warp','ledge','drop','stairs','elevator','current'];
const mechanismKinds=['switch','boulder','door','panel','npc','item','reset'];
const position=p=>tile(p)&&token(p.mapId)&&token(p.mapRevision);
const samePosition=(a,b)=>position(a)&&position(b)&&a.mapId===b.mapId&&a.mapRevision===b.mapRevision&&sameTile(a,b);
function manualAction(a,states){
 if(a.manualAction===undefined)return null;
 const x=a.manualAction,from=states.get(a.from)?.position;
 if(a.movement!==undefined||!x||!position(from)||!position(x.target)||from.mapId!==x.target.mapId||from.mapRevision!==x.target.mapRevision||!label(x.landmark)||!['step-on','interact'].includes(x.trigger)||!Object.hasOwn(directions,x.direction)||!Array.isArray(x.outcomes)||x.outcomes.length!==a.to.length||new Set(x.outcomes.map(o=>o?.stateId)).size!==a.to.length)throw Error('Reviewed manual action needs exact trigger, cardinal direction and every outcome');
 const isCrossing=crossingKinds.includes(x.kind),isMechanism=mechanismKinds.includes(x.kind);
 if(!isCrossing&&!isMechanism||isMechanism&&x.trigger!=='interact')throw Error('Unknown or unsupported manual action type');
 const [dx,dy]=directions[x.direction];
 if(x.target.col-from.col!==dx||x.target.row-from.row!==dy)throw Error('Trigger must be one adjacent tile in the specified cardinal direction');
 const outcomes=x.outcomes.map(o=>{
  if(!a.to.includes(o?.stateId)||!samePosition(o.landing,states.get(o.stateId)?.position))throw Error('Landing must match the exact reviewed outcome state');
  if(isMechanism&&x.kind!=='boulder'&&x.kind!=='reset'&&!samePosition(from,o.landing))throw Error('Stationary mechanism cannot imply an unreviewed crossing');
  if(x.kind==='boulder'&&!samePosition(from,o.landing)&&!samePosition(x.target,o.landing))throw Error('Boulder interaction must remain at the start or advance to the adjacent target');
  return {stateId:o.stateId,landing:{mapId:o.landing.mapId,mapRevision:o.landing.mapRevision,col:o.landing.col,row:o.landing.row},description:states.get(o.stateId).description};
 });
 return {kind:x.kind,trigger:x.trigger,direction:x.direction,landmark:x.landmark,target:{mapId:x.target.mapId,mapRevision:x.target.mapRevision,col:x.target.col,row:x.target.row},outcomes,forcedCrossing:isCrossing,manualOnly:true,requiresObservationAfter:a.kind==='observe-outcome'};
}
function validate(model){
 if(!model||!token(model.id)||!token(model.revision)||!token(model.areaId)||!token(model.rulesVersion)||!label(model.title)||model.reviewStatus!=='accepted'||!Array.isArray(model.states)||model.states.length<1||model.states.length>statesMax||!Array.isArray(model.actions)||model.actions.length>actionsMax||!Array.isArray(model.goals)||!model.goals.length)throw Error('Reviewed versioned puzzle required');
 const states=new Map(),signatures=new Set(),actions=new Set(),goals=new Set(model.goals);
 if(goals.size!==model.goals.length)throw Error('Duplicate goal');
 for(const s of model.states){
  if(!token(s?.id)||states.has(s.id)||!token(s.configuration)||signatures.has(s.configuration)||!label(s.description)||s.reviewStatus!=='accepted'||!token(s.evidenceId))throw Error('Unreviewed or ambiguous puzzle configuration');
  states.set(s.id,s);signatures.add(s.configuration);
 }
 for(const g of goals)if(!states.has(g))throw Error('Unknown puzzle goal');
 const adj=new Map();
 for(const a of model.actions){
  if(!token(a?.id)||actions.has(a.id)||!states.has(a.from)||!label(a.instruction)||a.reviewStatus!=='accepted'||!token(a.evidenceId)||!['deterministic','observe-outcome'].includes(a.kind)||!Array.isArray(a.to)||!a.to.length||a.to.length>30||new Set(a.to).size!==a.to.length||a.to.some(t=>!states.has(t))||a.kind==='deterministic'&&a.to.length!==1||!Array.isArray(a.requires)||a.requires.length>20||new Set(a.requires).size!==a.requires.length||a.requires.some(r=>!token(r)))throw Error('Invalid reviewed puzzle action');
  movement(a,states);manualAction(a,states);
  actions.add(a.id);const rows=adj.get(a.from)||[];rows.push(a);adj.set(a.from,rows);
 }
 return {states,adj,goals};
}
function solve(model,observation,profile,now=Date.now(),goalId=null){
 const g=validate(model),empty=(status,extra={})=>({status,steps:[],alternatives:[],competitive:false,automatic:false,...extra});
 if(!token(profile?.id)||!token(profile.progressRevision)||!observation||observation.profileId!==profile.id||observation.progressRevision!==profile.progressRevision||observation.puzzleId!==model.id||observation.revision!==model.revision||observation.rulesVersion!==model.rulesVersion||observation.areaId!==model.areaId||observation.reviewStatus!=='accepted'||!stamp(observation.checkedAt,now)||!token(observation.evidenceId))return empty('observe-current-state');
 const starts=[...g.states.values()].filter(s=>s.configuration===observation.configuration);
 if(starts.length!==1)return empty('observe-current-state');
 if(goalId!==null&&!g.goals.has(goalId))return empty('choose-reviewed-goal');
 const isGoal=id=>goalId===null?g.goals.has(id):id===goalId;
 const start=starts[0].id;
 if(isGoal(start))return empty('solved',{stateId:start});
 const unlocked=new Set(Array.isArray(profile.unlocked)?profile.unlocked:[]);
 const missing=a=>a.requires.filter(r=>!unlocked.has(r));
 function paths(relaxed){
  const q=[{id:start,path:[]}],seen=new Set([start]);
  for(let i=0;i<q.length;i++){
   const n=q[i];if(isGoal(n.id))return n.path;
   for(const a of g.adj.get(n.id)||[]){
    if(a.kind!=='deterministic'||!relaxed&&missing(a).length||seen.has(a.to[0]))continue;
    seen.add(a.to[0]);q.push({id:a.to[0],path:[...n.path,a]});
   }
  }
  return null;
 }
 const format=a=>({actionId:a.id,instruction:a.instruction,expectedState:a.kind==='deterministic'?a.to[0]:null,expectedConfiguration:a.kind==='deterministic'?g.states.get(a.to[0]).description:null,missing:missing(a),observeBeforeContinuing:a.kind==='observe-outcome',movement:movement(a,g.states),movementVerified:a.movement!==undefined,manualAction:manualAction(a,g.states)});
 const direct=paths(false);
 if(direct)return {status:'verified-solution',stateId:start,steps:direct.map(format),alternatives:[],competitive:false,automatic:false};
 // A nondeterministic action is only a reviewed observation option, never a
 // promised route to the goal. Search deterministic reachable states first.
 const q=[{id:start,path:[]}],seen=new Set([start]),options=[];
 for(let i=0;i<q.length;i++){
  const n=q[i];
  for(const a of g.adj.get(n.id)||[]){
   if(missing(a).length)continue;
   if(a.kind==='observe-outcome'){options.push({steps:[...n.path,a].map(format),possibleStates:a.to.map(id=>({id,description:g.states.get(id).description}))});continue}
   if(!seen.has(a.to[0])){seen.add(a.to[0]);q.push({id:a.to[0],path:[...n.path,a]})}
  }
 }
 const locked=paths(true);
 if(options.length)return empty('observe-outcome',{stateId:start,alternatives:options.sort((a,b)=>a.steps.length-b.steps.length).slice(0,12),lockedSteps:locked?.map(format)||[]});
 if(locked)return empty('locked',{stateId:start,lockedSteps:locked.map(format)});
 return empty('solution-not-verified',{stateId:start});
}
// The next instruction is recalculated from the player's actual reviewed
// configuration. An unexpected state never advances the old sequence.
function resume(model,previous,observation,profile,now=Date.now(),goalId=null){
 const result=solve(model,observation,profile,now,goalId);
 const expected=previous?.steps?.[0]?.expectedState??null;
 return {...result,replanned:expected!==null&&result.stateId!==expected,expectedState:expected};
}
return {validate,solve,resume,cardinalMoves};
});
