// Offline reviewed breeding-plan accounting only. Not a genetic solver. Caller must independently validate PokeMMO parent compatibility, inheritance, costs, ownership and tradeability; reviewed flags are not client trust. Each parent ID is consumed once. All costs represent projected cash expense unless owned-parent basis/opportunity separately supplied; no fee defaults, actual sales, ranking or publishing. Historical basis and replacement opportunity estimates are distinct. Decimal strings preserve exact integer totals.
export function estimateBreedingPlan(plan,policy){
 const key=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(s);
 const money=x=>Number.isSafeInteger(x)&&x>=0;
 const stamp=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(s)?Date.parse(s):NaN;
 const now=stamp(policy?.now);
 const fail=reason=>({status:"blocked",reason,estimatedProfit:null,realizedProfit:null});
 if(!plan||!key(plan.scope)||plan.scope!==policy?.scope||!Array.isArray(plan.parents)||!Array.isArray(plan.steps)||!plan.steps.length||plan.parents.length>256||plan.steps.length>255||!key(plan.finalId)||!Number.isFinite(now)||!money(policy.maxQuoteAgeMs)||policy.maxQuoteAgeMs===0)return fail("invalid-plan");
 const quote=q=>q&&q.reviewed===true&&money(q.amount)&&q.currency==="pokeyen"&&Number.isFinite(stamp(q.observedAt))&&stamp(q.observedAt)<=now&&now-stamp(q.observedAt)<=policy.maxQuoteAgeMs&&["confirmed","asking","manual-estimate"].includes(q.basis);
 const ids=new Set(),live=new Map(),steps=[];
 const add=(id,value)=>{if(!key(id)||ids.has(id))return false;ids.add(id);live.set(id,value);return true;};
 const value=q=>quote(q)?BigInt(q.amount):null;
 const sum=arr=>arr.some(x=>x===null)?null:arr.reduce((a,b)=>a+b,0n);
 const known=n=>n===null?null:n.toString();
 for(const p of plan.parents){
   if(!p||p.scope!==plan.scope||p.availabilityReviewed!==true||p.eligible!==true||!["owned","purchase"].includes(p.kind))return fail("parent-unavailable");
   const buy=p.kind==="purchase"?value(p.purchaseQuote):0n;
   const basis=p.kind==="purchase"?buy:(p.basisReviewed===true&&money(p.costBasis)?BigInt(p.costBasis):null);
   const economic=p.kind==="purchase"?buy:value(p.opportunityQuote);
   if(!add(p.id,{cash:buy,basis,economic}))return fail("duplicate-parent");
 }
 for(const s of plan.steps){
   if(!s||s.rulesReviewed!==true||s.pairingValid!==true||s.outcomeReviewed!==true||!Array.isArray(s.parents)||s.parents.length!==2||s.parents[0]===s.parents[1]||!s.parents.every(x=>live.has(x))||!key(s.outputId)||ids.has(s.outputId)||!Array.isArray(s.costs)||s.costs.length>32||s.costsReviewed!==true)return fail("unreviewed-or-invalid-step");
   const a=live.get(s.parents[0]),b=live.get(s.parents[1]);
   const costIds=new Set(),quotes=[];
   for(const c of s.costs){if(!c||!key(c.id)||costIds.has(c.id)||!["brace","everstone","gender","service","other"].includes(c.kind)||!Number.isSafeInteger(c.quantity)||c.quantity<1)return fail("invalid-step-cost");costIds.add(c.id);const v=value(c.quote);quotes.push(v===null?null:v*BigInt(c.quantity));}
   const extra=sum(quotes),n={cash:sum([a.cash,b.cash,extra]),basis:sum([a.basis,b.basis,extra]),economic:sum([a.economic,b.economic,extra])};
   live.delete(s.parents[0]);live.delete(s.parents[1]);add(s.outputId,n);
   steps.push({outputId:s.outputId,incrementalCost:known(extra),cashToDate:known(n.cash),basisToDate:known(n.basis),economicToDate:known(n.economic)});
 }
 if(live.size!==1||!live.has(plan.finalId))return fail("unused-or-missing-output");
 const final=live.get(plan.finalId),sale=plan.saleQuote;
 if(!quote(sale)||sale.amount===0||sale.targetReviewed!==true)return {status:"price-unresolved",cashCost:known(final.cash),costBasis:known(final.basis),economicCost:known(final.economic),steps,estimatedProfit:null,realizedProfit:null};
 const fee=plan.saleFeeReviewed===true&&money(plan.saleFee)&&plan.saleFee<=sale.amount?BigInt(plan.saleFee):null;
 const net=fee===null?null:BigInt(sale.amount)-fee;
 const profit=cost=>net===null||cost===null?null:net-cost;
 const economicProfit=profit(final.economic);
 return {status:final.cash!==null&&final.basis!==null&&final.economic!==null&&fee!==null?"estimated":"partial-estimate",cashCost:known(final.cash),costBasis:known(final.basis),economicCost:known(final.economic),estimatedSale:known(BigInt(sale.amount)),saleQuoteBasis:sale.basis,estimatedNetProceeds:known(net),estimatedProfit:known(profit(final.basis)),estimatedEconomicProfit:known(economicProfit),cashSurplus:known(profit(final.cash)),breakEvenBeforeSaleFee:known(final.economic),steps,realizedProfit:null,autoRank:false};
}
