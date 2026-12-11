import { createInventoryWealth } from './inventory-wealth-reference.mjs';
// Offline exact-cohort median estimate, not a GTL feed. Caller must authenticate reviewed source permissions, complete relevant attributes, canonical observations across providers and distinct actual transactions/listings. Lineage counts disclosed; sample count alone does not prove independent observations. Confirmed and asking cohorts never mix. No nearest-neighbor estimates or live collection.
export function selectInventoryQuotes(owned,observations,policy){
 const w=createInventoryWealth(),key=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(s);
 const stamp=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s))return NaN;const n=Date.parse(s);return Number.isFinite(n)&&new Date(n).toISOString()===(s.includes(".")?s:s.replace("Z",".000Z"))?n:NaN};
 const int=(v,min=1,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const now=stamp(policy?.now);
 if(!key(policy?.scope)||!Number.isFinite(now)||!int(policy.maxQuoteAgeMs)||!int(policy.minSamples,2,100)||!Array.isArray(owned)||owned.length>50000||!Array.isArray(observations)||observations.length>100000||!Array.isArray(policy.approvedSources)||!["confirmed-comparable","asking-comparable"].includes(policy.basis))throw Error("Invalid reviewed comparable pricing policy");
 const approved=new Map();
 for(const s of policy.approvedSources){if(!key(s?.id)||!key(s.lineage)||approved.has(s.id)||s.authorized!==true||s.reviewed!==true||!Array.isArray(s.allowedBases)||s.allowedBases.some(b=>!["confirmed-comparable","asking-comparable"].includes(b)))throw Error("Invalid source approval");approved.set(s.id,s);}
 const fp=a=>a?.kind==="pokemon"?w.attrsKey(a.attributes):a?.kind==="item"&&key(a.itemKey)?a.itemKey:null;
 const cohort=(kind,fingerprint)=>JSON.stringify([kind,fingerprint]);
 const groups=new Map(),identities=new Map(),conflicts=new Set();let ignored=0;
 for(const o of observations){
   const source=approved.get(o?.sourceId),fingerprint=fp(o),at=stamp(o?.observedAt);
   if(!source||!source.allowedBases.includes(policy.basis)||o.scope!==policy.scope||o.reviewed!==true||o.comparabilityReviewed!==true||o.basis!==policy.basis||o.currency!=="pokeyen"||!fingerprint||!key(o.canonicalObservationId)||!int(o.unitPrice)||!Number.isFinite(at)||at>now||now-at>policy.maxQuoteAgeMs||o.kind==="pokemon"&&o.attributesCompleteReviewed!==true||policy.basis==="confirmed-comparable"&&o.completedSaleReviewed!==true||policy.basis==="asking-comparable"&&o.askReviewed!==true){ignored++;continue;}
   // Canonical IDs identify the actual observation, not provider row IDs; same lineage copies cannot multiply samples.
   const id=o.canonicalObservationId,k=cohort(o.kind,fingerprint),signature=JSON.stringify([k,o.unitPrice,at,o.basis]);
   if(identities.has(id)){const p=identities.get(id);if(p.signature!==signature){conflicts.add(p.k);conflicts.add(k);}continue;}
   const r={id,k,signature,price:o.unitPrice,at,lineage:source.lineage};
   identities.set(id,r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);
 }
 const quotes=[],unpriced=[],seen=new Set(),counts=new Map();
 for(const a of owned)if(a?.scope===policy.scope&&key(a.id))counts.set(a.id,(counts.get(a.id)??0)+1);
 for(const a of owned){
   if(a?.scope!==policy.scope||!key(a.id)||seen.has(a.id))continue;seen.add(a.id);
   const fingerprint=fp(a),k=cohort(a.kind,fingerprint);
   const rows=groups.get(k)??[];
   let reason=null;
   if(counts.get(a.id)!==1||a.identityReviewed!==true||!fingerprint||a.kind==="pokemon"&&a.attributesCompleteReviewed!==true)reason="unreviewed-asset";
   else if(conflicts.has(k))reason="conflicting-observations";
   else if(rows.length<policy.minSamples)reason="insufficient-comparables";
   if(reason){unpriced.push({id:a.id,reason,samples:rows.length});continue;}
   const prices=rows.map(r=>BigInt(r.price)).sort((a,b)=>a<b?-1:a>b?1:0),mid=Math.floor(prices.length/2);
   const median=prices.length%2?prices[mid]:(prices[mid-1]+prices[mid])/2n;
   // Conservative freshness timestamp: oldest observation included, not generated-at time.
   quotes.push({scope:policy.scope,assetId:a.id,fingerprint,unitPrice:Number(median),basis:policy.basis,currency:"pokeyen",reviewed:true,comparabilityReviewed:true,observedAt:new Date(Math.min(...rows.map(r=>r.at))).toISOString(),sampleCount:rows.length,minimum:Number(prices[0]),maximum:Number(prices.at(-1)),lineageCount:new Set(rows.map(r=>r.lineage)).size,method:"median-exact-reviewed-cohort",provenanceFingerprint:JSON.stringify(rows.map(r=>[r.id,r.price,r.at,r.lineage]).sort((a,b)=>a[0].localeCompare(b[0])))});
 }
 return {quotes,unpriced,ignored,basis:policy.basis,automaticMarketAccess:false,realized:false};
}
