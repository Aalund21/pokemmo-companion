/* Compare party recovery policies with item-specific costs and shared route cache. */
(function(root){
'use strict';
function comparePartyPolicies({partyApi,input,confirmed=false,economics={}}){
 if(!partyApi?.optimizePartyLoop||!input?.engine?.plan)throw Error('Party simulator required');
 const n=(x,k)=>{if(x==null||x==='')return null;if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>1e9)throw Error('Invalid '+k);return x};
 const prices={gross:n(economics.grossPerVisit,'gross per visit'),visit:n(economics.costPerVisit,'cost per visit'),travel:n(economics.costPerTransition,'travel cost'),heal:n(economics.costPerHeal,'recovery cost')};
 const items=input.policy?.items||[],itemPrices=new Map(items.map(x=>[x.id,n(Object.hasOwn(economics.itemPrices||{},x.id)?economics.itemPrices[x.id]:null,'item opportunity cost')]));
 const memo=new Map(),engine={nodes:input.engine.nodes,plan(q){const k=JSON.stringify([q.from,q.to]);if(!memo.has(k))memo.set(k,input.engine.plan(q));return memo.get(k)}};
 const rows=[],excluded=[];
 for(const mode of ['none','centers','field','items']){
  if(mode==='centers'||mode==='field'){
   if(!confirmed||!(input.healers||[]).some(h=>(h.kind==='center'||mode==='field'&&h.kind==='field')&&h.currentAccess===true&&h.repeatable===true&&h.fullPartyPP===true&&h.requiresBattleNow===false&&Number.isFinite(h.duration)&&h.duration>0&&h.duration<=120)){excluded.push({mode,reason:'No currently confirmed eligible full-party recovery stop.'});continue}
  }
  if(mode==='items'&&(!confirmed||!items.length||!items.every(x=>x.effectConfirmed===true))){excluded.push({mode,reason:'Confirm owned stock and item effects first.'});continue}
  const result=partyApi.optimizePartyLoop({...input,engine,policy:{mode,items}});
  const transitions=result.steps.reduce((s,x)=>s+(x.leg?.walkingTransitions||0),0),travel=result.steps.reduce((s,x)=>s+(x.leg?.minutes||0),0),wait=result.steps.reduce((s,x)=>s+(x.wait||0),0),recovery=result.steps.filter(x=>x.kind==='heal'||x.kind==='item').reduce((s,x)=>s+x.finish-x.start,0),farming=result.steps.filter(x=>x.kind==='visit').reduce((s,x)=>s+x.finish-x.start,0);
  const charges=[['visit',result.visits,prices.visit],['travel',transitions,prices.travel],['heal',result.heals,prices.heal]];
  const used=items.map(x=>({id:x.id,label:x.label,quantity:result.steps.filter(s=>s.kind==='item'&&s.itemId===x.id).reduce((a,s)=>a+s.quantity,0)}));
  used.forEach(x=>charges.push([x.label,x.quantity,itemPrices.get(x.id)]));
  const missing=charges.filter(([,q,p])=>q>0&&p===null).map(([k])=>k);
  if(result.visits>0&&prices.gross===null)missing.push('gross per visit');
  const gross=result.visits===0?0:prices.gross===null?null:result.visits*prices.gross,cost=charges.some(([,q,p])=>q>0&&p===null)?null:charges.reduce((s,[,q,p])=>s+q*(p??0),0),net=gross===null||cost===null?null:gross-cost;
  rows.push({mode,result,transitions,travel,wait,recovery,farming,unused:Math.max(0,input.horizon-result.finish),used,gross,cost,net,visitsPerHour:result.visits*60/input.horizon,netPerHour:net===null?null:net*60/input.horizon,missing});
 }
 const limited=rows.some(x=>x.result.limitReached||x.result.searchLimited),allPriced=rows.every(x=>x.netPerHour!==null);
 const throughput=[...rows].sort((a,b)=>b.visitsPerHour-a.visitsPerHour||a.result.finish-b.result.finish);
 const netRank=allPriced&&!limited?[...rows].sort((a,b)=>b.netPerHour-a.netPerHour||b.visitsPerHour-a.visitsPerHour):[];
 return {rows,excluded,throughput,netRank,limited,allPriced,routeQueries:memo.size,notice:'Independent simulations with the same party, rock observations and full session duration, including idle time. Earnings are manually estimated per visit, not per successful drop. Item costs use the actual modeled item type; unknown values stay unknown. No global optimum or guaranteed earnings.'};
}
const api={comparePartyPolicies};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5PartyCompare=api;
})(globalThis);
