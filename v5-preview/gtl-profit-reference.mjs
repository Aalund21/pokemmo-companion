// Standalone offline reference calculator; no imports, uploads, or app integration.
// Upstream must authenticate and deduplicate transaction identities and allocations, review exact specimen keys, and establish fee semantics. Gross spending excludes fees. No assumed GTL rates.
// Profit is partial when any sale is unresolved; never rank partial profit as complete. Missing allocations may need manual inventory reconciliation. Same-time acquisition is conservatively unresolved. Decimal strings preserve integer precision.
export function reconcileGtlLedger(records, scope, window) {
  // Pure reference logic. Verified fields represent trusted upstream review, not user assertions.
  const int = n => Number.isSafeInteger(n) && n >= 0;
  const pos = n => int(n) && n > 0;
  const key = s => typeof s==="string" && s.trim().length>0 && s.length<=128;
  const time = s => typeof s==="string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(s) ? Date.parse(s) : NaN;
  if (!Array.isArray(records)||!key(scope)||!Number.isFinite(time(window?.start))||!Number.isFinite(time(window?.end))||time(window.start)>=time(window.end)) throw new TypeError("Invalid ledger scope or window");
  const start=time(window.start), end=time(window.end);
  const rows=records.filter(r=>r?.scope===scope);
  const counts=new Map();
  for(const r of rows) if(key(r.id)) counts.set(r.id,(counts.get(r.id)||0)+1);
  const lots=new Map(), entries=[];
  let sales=0n, spending=0n, profit=0n, resolved=0, unresolved=0;
  const validFee=r=>r.feeVerified===true&&int(r.fee);
  const baseValid=r=>key(r.id)&&counts.get(r.id)===1&&r.verified===true&&["purchase","sale"].includes(r.kind)&&key(r.assetKey)&&r.currency==="pokeyen"&&pos(r.quantity)&&pos(r.total)&&Number.isFinite(time(r.occurredAt));
  const sorted=rows.slice().sort((a,b)=>(time(a.occurredAt)||0)-(time(b.occurredAt)||0)||String(a.id).localeCompare(String(b.id)));
  for(const r of sorted) {
    const stamp=time(r.occurredAt), inWindow=stamp>=start&&stamp<end;
    if(!baseValid(r)) {entries.push({id:r.id??null,status:counts.get(r.id)>1?"duplicate":"unverified-or-invalid"});continue;}
    if(stamp>=end) continue;
    if(r.kind==="purchase"){
      if(inWindow) spending+=BigInt(r.total);
      lots.set(r.id,{assetKey:r.assetKey,quantity:r.quantity,used:0,stamp,unitTotal:BigInt(r.total),cost:validFee(r)?BigInt(r.total)+BigInt(r.fee):null});
      entries.push({id:r.id,status:validFee(r)?"purchase":"purchase-fee-unknown"});continue;
    }
    if(inWindow) sales+=BigInt(r.total);
    const allocations=r.allocations;
    let status="profit-unresolved", saleProfit=null;
    const seen=new Set(), plan=[];
    let allocated=0n, cost=0n, unknownCost=false, invalid=false;
    if(Array.isArray(allocations)&&allocations.length){
      for(const a of allocations){
        const lot=lots.get(a?.purchaseId);
        if(!lot||seen.has(a.purchaseId)||!pos(a.quantity)||lot.assetKey!==r.assetKey||lot.stamp>=stamp||a.quantity>lot.quantity-lot.used){invalid=true;break;}
        seen.add(a.purchaseId);allocated+=BigInt(a.quantity);
        // Cumulative integer allocation conserves every Pokéyen across partial sales.
        if(lot.cost===null) unknownCost=true;
        else cost+=lot.cost*BigInt(lot.used+a.quantity)/BigInt(lot.quantity)-lot.cost*BigInt(lot.used)/BigInt(lot.quantity);
        plan.push({lot,quantity:a.quantity});
      }
      if(!invalid&&allocated===BigInt(r.quantity)){
        for(const a of plan)a.lot.used+=a.quantity;
        if(!unknownCost&&validFee(r)&&r.fee<=r.total){saleProfit=BigInt(r.total)-BigInt(r.fee)-cost;status="profit-resolved";}
        else status="fee-or-cost-unknown";
      }else status="allocation-conflict";
    }
    if(inWindow){if(saleProfit!==null){profit+=saleProfit;resolved++;}else unresolved++;}
    entries.push({id:r.id,status,profit:saleProfit===null?null:saleProfit.toString(),inWindow});
  }
  return {grossSales:sales.toString(),grossSpending:spending.toString(),resolvedProfit:profit.toString(),resolvedSales:resolved,unresolvedSales:unresolved,completeProfit:unresolved===0,entries};
}
