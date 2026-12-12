/* Compare recovery policies on identical assumptions; never invent prices or rates. */
(function(root){
'use strict';
function compareRecoveryPolicies({loopApi,input,itemPolicy,healersConfirmed=false,economics={}}){
 if(!loopApi?.simulateRecoveryLoop||!input?.engine||typeof input.engine.plan!=='function')throw Error('Missing recovery simulator');
 const modes=['none','centers','field','items'],rows=[],excluded=[],cache=new Map();
 const n=(x,k)=>{if(x==null||x==='')return null;if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>1e9)throw Error('Invalid '+k);return x};
 const prices={gross:n(economics.grossPerVisit,'gross per visit'),visit:n(economics.costPerVisit,'cost per visit'),travel:n(economics.costPerTransition,'travel cost'),heal:n(economics.costPerHeal,'recovery service cost'),item:n(economics.costPerItem,'owned item opportunity cost')};
 const engine={nodes:input.engine.nodes,plan(q){const k=JSON.stringify([q.from,q.to]);if(!cache.has(k))cache.set(k,input.engine.plan(q));return cache.get(k)}};
 const usable=h=>h.currentAccess===true&&h.repeatable===true&&h.fullPP===true&&h.requiresBattleNow===false&&typeof h.duration==='number'&&h.duration>0&&h.duration<=120;
 for(const mode of modes){
  if(['centers','field'].includes(mode)){
   if(healersConfirmed!==true){excluded.push({mode,reason:'Reconfirm current recovery access and effects before comparing.'});continue}
   if(!(input.healers||[]).some(h=>usable(h)&&(h.kind==='center'||mode==='field'&&h.kind==='field'))){excluded.push({mode,reason:'No eligible confirmed recovery location for this policy.'});continue}
  }
  if(mode==='items'&&itemPolicy?.effectConfirmed!==true){excluded.push({mode,reason:'Confirm owned allocation and actual PP effect.'});continue}
  const policy=mode==='items'?{...itemPolicy,mode}:{mode};
  const result=loopApi.simulateRecoveryLoop({...input,engine,policy,healers:healersConfirmed?input.healers:[]});
  const transitions=result.steps.reduce((s,x)=>s+(x.leg?.walkingTransitions||0),0);
  const travelMinutes=result.steps.reduce((s,x)=>s+(x.leg?.minutes||0),0);
  const waitMinutes=result.steps.reduce((s,x)=>s+(x.wait||0),0);
  const recoveryMinutes=result.steps.filter(x=>x.kind==='heal'||x.kind==='item').reduce((s,x)=>s+x.finish-x.start,0);
  const visitMinutes=result.steps.filter(x=>x.kind==='visit').reduce((s,x)=>s+x.finish-x.start,0);
  const unusedMinutes=Math.max(0,input.horizon-result.finish);
  const charges=[['visit',result.visits,prices.visit],['travel',transitions,prices.travel],['heal',result.heals,prices.heal],['item',result.itemUses,prices.item]];
  const missing=charges.filter(([,qty,price])=>qty>0&&price===null).map(([k])=>k);
  if(result.visits>0&&prices.gross===null)missing.push('gross reward');
  const cost=charges.some(([,qty,price])=>qty>0&&price===null)?null:charges.reduce((s,[,qty,price])=>s+qty*(price??0),0);
  const gross=result.visits===0?0:prices.gross===null?null:result.visits*prices.gross;
  const net=cost===null||gross===null?null:gross-cost;
  rows.push({mode,result,transitions,travelMinutes,waitMinutes,recoveryMinutes,visitMinutes,unusedMinutes,visitsPerHour:result.visits*60/input.horizon,gross,cost,net,netPerHour:net===null?null:net*60/input.horizon,missing});
 }
 const throughput=[...rows].sort((a,b)=>b.visitsPerHour-a.visitsPerHour||a.result.finish-b.result.finish);
 const allPriced=rows.every(x=>x.netPerHour!==null);
 const truncated=rows.some(x=>x.result.limitReached);
 const netRank=allPriced&&!truncated?[...rows].sort((a,b)=>b.netPerHour-a.netPerHour||b.visitsPerHour-a.visitsPerHour):[];
 return {rows,excluded,throughput,netRank,allPriced,truncated,routeQueries:cache.size,notice:'Same starting PP, rock observations and session horizon for each independent conditional simulation. Visits per hour and net per hour use the full session, including unused time. Costs and rewards are user estimates; owned items have opportunity cost, not automatic purchases. Greedy routes, not a guarantee of maximum profit.'};
}
const api={compareRecoveryPolicies};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5RecoveryCompare=api;
})(globalThis);
