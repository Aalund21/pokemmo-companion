// Local direct-trade directory prototype, no network or game client access. Official trade context: https://support.pokemmo.com/knowledgebase/article/the-gtl-system. Existing normalized owned fields object_id, species_id, iv, ev from v5-core.js. Optional attributes require reviewed adapter mapping; do not assume raw export schema. All trust/permission flags and canonical IDs must be validated upstream. Public preview is not a publication; account/scope/specimen identifiers remain private. Actual trade takes place manually in game. No RMT, escrow, automation, or public leaderboard credit implied.
export function createDirectTradeTools(){
 const statKeys=["hp","attack","defense","sp_attack","sp_defense","speed"];
 const pos=n=>Number.isSafeInteger(n)&&n>0;
 const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 const key=s=>typeof s==="string"&&/^[a-zA-Z0-9_.:-]{1,128}$/.test(s);
 const stamp=x=>{if(typeof x!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(x))return NaN;const n=Date.parse(x),canonical=x.includes(".")?x.replace(/\.(\d{1,3})Z$/,(_,v)=>"."+v.padEnd(3,"0")+"Z"):x.replace("Z",".000Z");return Number.isFinite(n)&&new Date(n).toISOString()===canonical?n:NaN};
 const vector=(v,max)=>Array.isArray(v)&&v.length===6&&Array.from(v).every(n=>int(n,0,max));
 const fields=["form","nature","ability","gender","shiny","alpha","hiddenAbility","eggGroup","level","tier","moves","particles"];
 const normalizeExtras=x=>{
   const o={};
   for(const f of fields){
     const v=x?.[f];
     if(v===undefined||v===null){o[f]=null;continue;}
     if(["shiny","alpha","hiddenAbility"].includes(f))o[f]=typeof v==="boolean"?v:null;
     else if(f==="level")o[f]=int(v,1,100)?v:null;
     else if(["moves","particles"].includes(f))o[f]=Array.isArray(v)&&v.length<100&&Array.from(v).every(key)?[...new Set(v)]:null;
     else o[f]=key(v)?v:null;
   }
   return o;
 };
 function fromOwned(record,extras,context){
   // Input is the existing normalized local owned-export record, not a live client read.
   if(!context||!key(context.scope)||context.ownershipReviewed!==true||!record||!key(record.object_id)||!pos(record.species_id)||!vector(record.iv,31)||!vector(record.ev,252)||record.ev.reduce((a,b)=>a+b,0)>510)throw TypeError("Review the owned record first");
   const a={speciesId:record.species_id,ivs:[...record.iv],evs:[...record.ev],...normalizeExtras(extras)};
   // Scope and specimen ID remain private. Explicit tradeability, never inferred from the species.
   return {scope:context.scope,privateSpecimenId:record.object_id,attributes:a,tradeable:context.tradeable===true?true:context.tradeable===false?false:null};
 }
 function comparableSearch(owned,mode="minimum"){
   if(!["minimum","exact"].includes(mode)||!owned?.attributes)throw TypeError("Invalid comparison");
   const a=owned.attributes,range=(n,max)=>({min:n,max:mode==="exact"?n:max});
   const q={speciesId:a.speciesId,ivs:Object.fromEntries(statKeys.map((k,i)=>[k,range(a.ivs[i],31)])),evs:mode==="exact"?Object.fromEntries(statKeys.map((k,i)=>[k,range(a.evs[i],252)])):{}};
   for(const f of ["form","nature","ability","gender","shiny","alpha","hiddenAbility"])if(a[f]!==null)q[f]=a[f];
   if(mode==="exact"){for(const f of ["eggGroup","tier"])if(a[f]!==null)q[f]=a[f];if(a.level!==null)q.level={min:a.level,max:a.level};if(a.moves!==null)q.requiredMoves=[...a.moves];if(a.particles!==null)q.requiredParticles=[...a.particles];}
   return q;
 }
 function listingDraft(owned,price,context){
   if(!owned||owned.scope!==context?.scope||owned.tradeable!==true||!pos(price)||!key(context?.listingId)||!Number.isFinite(stamp(context?.now))||!Number.isFinite(stamp(context?.expiresAt))||stamp(context.expiresAt)<=stamp(context.now))throw TypeError("Listing requires confirmed tradeability, price, scope and expiry");
   return {id:context.listingId,scope:owned.scope,privateSpecimenId:owned.privateSpecimenId,attributes:JSON.parse(JSON.stringify(owned.attributes)),currency:"pokeyen",ask:price,createdAt:context.now,expiresAt:context.expiresAt,status:"draft",revision:0,channel:"direct"};
 }
 function publicListingPreview(draft,policy){
   if(!draft||draft.status!=="draft"||policy?.staffAuthorized!==true||policy?.sellerConsent!==true||policy?.sellerIdentityReviewed!==true||!key(policy?.publicSellerAlias)||!Number.isFinite(stamp(policy?.now))||stamp(policy.now)>=stamp(draft.expiresAt))return null;
   // Only a projection for review. No network, listing is not published by this method.
   const a=draft.attributes;if(!a||!pos(a.speciesId)||!vector(a.ivs,31)||!vector(a.evs,252)||a.evs.reduce((x,y)=>x+y,0)>510||!pos(draft.ask)||draft.currency!=="pokeyen"||!key(draft.id))return null;
   return {id:draft.id,sellerAlias:policy.publicSellerAlias,attributes:{speciesId:a.speciesId,ivs:[...a.ivs],evs:[...a.evs],...normalizeExtras(a)},currency:"pokeyen",ask:draft.ask,expiresAt:draft.expiresAt,status:"preview",channel:"direct"};
 }
 function rangeMatch(v,r,max){
   if(!r||typeof r!=="object")return false;
   const lo=r.min??0,hi=r.max??max;
   return int(lo,0,max)&&int(hi,0,max)&&lo<=hi&&int(v,0,max)&&v>=lo&&v<=hi;
 }
 function matches(listing,q,now){
   if(!listing||listing.status!=="active"||listing.channel!=="direct"||listing.currency!=="pokeyen"||!Number.isFinite(stamp(now))||!Number.isFinite(stamp(listing.expiresAt))||stamp(listing.expiresAt)<=stamp(now)||!pos(listing.ask))return false;
   if(!q||typeof q!=="object")return false;
   const allowed=["speciesId","form","nature","ability","gender","shiny","alpha","hiddenAbility","eggGroup","tier","level","price","ivs","evs","perfectCount","requiredMoves","requiredParticles","statGroups"];
   if(Object.keys(q).some(k=>!allowed.includes(k)))return false;
   const a=listing.attributes;if(!a||!pos(a.speciesId)||!vector(a.ivs,31)||!vector(a.evs,252))return false;
   for(const f of ["speciesId","form","nature","ability","gender","shiny","alpha","hiddenAbility","eggGroup","tier"])if(q[f]!==undefined&&(a[f]===null||a[f]===undefined||q[f]!==a[f]))return false;
   if(q.price!==undefined&&!rangeMatch(listing.ask,q.price,Number.MAX_SAFE_INTEGER))return false;
   if(q.level!==undefined&&!rangeMatch(a.level,q.level,100))return false;
   for(const [field,max] of [["ivs",31],["evs",252]])if(q[field]!==undefined){
     if(!q[field]||typeof q[field]!=="object"||Object.keys(q[field]).some(k=>!statKeys.includes(k)))return false;
     if(Object.entries(q[field]).some(([k,r])=>!rangeMatch(a[field][statKeys.indexOf(k)],r,max)))return false;
   }
   if(q.perfectCount!==undefined&&!rangeMatch(a.ivs.filter(v=>v===31).length,q.perfectCount,6))return false;
   for(const [filter,f] of [["requiredMoves","moves"],["requiredParticles","particles"]])if(q[filter]!==undefined&&(!Array.isArray(q[filter])||!Array.isArray(a[f])||!q[filter].every(v=>key(v)&&a[f].includes(v))))return false;
   if(q.statGroups!==undefined){
     if(!Array.isArray(q.statGroups))return false;
     for(const g of q.statGroups){
       if(!g||!["all","any","count"].includes(g.mode)||!Array.isArray(g.conditions)||!g.conditions.length)return false;
       if(g.conditions.some(c=>!c||!["ivs","evs"].includes(c.field)||!statKeys.includes(c.stat)||!c.range||!rangeMatch(c.range.min??0,c.range,c.field==="ivs"?31:252)))return false;
       const distinct=new Set(g.conditions.map(c=>`${c.field}:${c.stat}`));if(distinct.size!==g.conditions.length)return false;
       const n=g.conditions.filter(c=>rangeMatch(a[c.field][statKeys.indexOf(c.stat)],c.range,c.field==="ivs"?31:252)).length;
       if(g.mode==="all"&&n!==g.conditions.length||g.mode==="any"&&n===0||g.mode==="count"&&(!int(g.min,1,g.conditions.length)||n<g.min))return false;
     }
   }
   return true;
 }
 function search(listings,q,now){
   if(!Array.isArray(listings))throw TypeError("Expected listings");
   return listings.filter(l=>matches(l,q,now)).sort((a,b)=>a.ask-b.ask||a.id.localeCompare(b.id));
 }
 function recordCompletedTrade(draft,evidence,context){
   const out=(status,transaction=null)=>({status,transaction});
   if(!draft||draft.scope!==context?.scope||!["draft","active"].includes(draft.status)||draft.channel!=="direct")return out("invalid-listing");
   if(!evidence||evidence.scope!==context.scope||evidence.listingId!==draft.id||evidence.privateSpecimenId!==draft.privateSpecimenId||!key(evidence.tradeId)||!pos(evidence.actualTotal)||evidence.currency!=="pokeyen"||!Number.isFinite(stamp(evidence.occurredAt))||stamp(evidence.occurredAt)<stamp(draft.createdAt)||!Number.isFinite(stamp(context.now))||stamp(evidence.occurredAt)>stamp(context.now))return out("invalid-evidence");
   if(context?.previousTradeIds?.includes(evidence.tradeId)||context?.completedListingIds?.includes(draft.id))return out("duplicate-review");
   if(evidence.independentlyReviewed!==true||evidence.completed!==true)return out("pending-review");
   return out("reviewed",{channel:"direct",kind:"sale",currency:"pokeyen",total:evidence.actualTotal,quantity:1,occurredAt:evidence.occurredAt,tradeId:evidence.tradeId,fee:evidence.feeReviewed===true&&int(evidence.fee,0,evidence.actualTotal)?evidence.fee:null,scope:context.scope,privateSpecimenId:draft.privateSpecimenId});
 }
 return {fromOwned,comparableSearch,listingDraft,publicListingPreview,search,recordCompletedTrade};
}
