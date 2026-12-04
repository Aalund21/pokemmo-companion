(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-drop-route.js'),require('./v5-rock-evidence.js'));else root.V5RockRouteBounds=factory(root.V5DropRoute,root.V5RockEvidence);})(globalThis,function boundsFactory(route,rock){
 function fromSamples(rows){const r=rock.summarize(rows);if(r.status!=="bounded-if-fixed"||!r.interval)return null;return {lowerExclusive:r.interval.lowerExclusive,upperInclusive:r.interval.upperInclusive,assumption:"fixed-cooldown",samples:r.samples};}
 function compare(input){
  let n=0;
  const optimistic={...input,sites:input.sites.map(s=>{if(!s.cooldownBounds)return {...s};const b=s.cooldownBounds;if(b.assumption!=="fixed-cooldown"||!Number.isSafeInteger(b.lowerExclusive)||!Number.isSafeInteger(b.upperInclusive)||b.lowerExclusive<0||b.upperInclusive<=b.lowerExclusive||s.cooldown!==null||s.attempts!==1)throw Error("Use an explicit fixed-cooldown interval for one individual resource; leave exact cooldown blank");n++;return {...s,cooldown:b.lowerExclusive};})};
  const conservative={...input,sites:input.sites.map(s=>({...s,cooldown:s.cooldownBounds?s.cooldownBounds.upperInclusive:s.cooldown}))};
  if(!n)return {mode:"ordinary",result:route.optimize(input)};
  const result=route.optimize(conservative),best=result.best;
  return {mode:"conditional-bounds",result,optimisticSameOrder:best?route.simulate(optimistic,best.order):null,assumption:"Fixed cooldown and same conditions; lower endpoint is an unattainable theoretical limit, upper endpoint is an observed bound, not a guarantee of future readiness."};
 }
 return {fromSamples,compare};
});
