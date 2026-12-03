import { createDirectTradeTools } from './direct-trade-reference.mjs';
// Offline saved searches and wanted drafts. No network, notifications, publication, payment, or trading. Caller must provide authenticated and sanitized public projections (including nested attributes), reviewed source permissions and private scope. Seen history is bounded; old revisions may reappear after eviction. No automatic fulfillment.
export function makeSavedMarketSearches(){
 const trade=createDirectTradeTools();
 const key=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(s);
 const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 const timestamp=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(s)?Date.parse(s):NaN;
 const keys=["hp","attack","defense","sp_attack","sp_defense","speed"];
 const validRange=(r,max,min=0)=>r&&typeof r==="object"&&!Array.isArray(r)&&Object.keys(r).every(k=>k==="min"||k==="max")&&Object.keys(r).length>0&&int(r.min??min,min,max)&&int(r.max??max,min,max)&&(r.min??min)<=(r.max??max);
 function validateQuery(q){
   if(!q||typeof q!=="object"||Array.isArray(q))return false;
   const scalar=["form","nature","ability","gender","eggGroup","tier"];
   const bool=["shiny","alpha","hiddenAbility"];
   const allowed=["speciesId",...scalar,...bool,"level","price","ivs","evs","perfectCount","requiredMoves","requiredParticles","statGroups"];
   if(!Object.keys(q).length||Object.keys(q).some(k=>!allowed.includes(k)))return false;
   if(q.speciesId!==undefined&&!int(q.speciesId,1,Number.MAX_SAFE_INTEGER))return false;
   if(scalar.some(k=>q[k]!==undefined&&!key(q[k]))||bool.some(k=>q[k]!==undefined&&typeof q[k]!=="boolean"))return false;
   for(const [k,max,min] of [["level",100,1],["price",Number.MAX_SAFE_INTEGER,1],["perfectCount",6,0]])if(q[k]!==undefined&&!validRange(q[k],max,min))return false;
   for(const [k,max] of [["ivs",31],["evs",252]])if(q[k]!==undefined&&(!q[k]||typeof q[k]!=="object"||Array.isArray(q[k])||Object.entries(q[k]).some(([s,r])=>!keys.includes(s)||!validRange(r,max))))return false;
   for(const k of ["requiredMoves","requiredParticles"])if(q[k]!==undefined&&(!Array.isArray(q[k])||q[k].length>32||!Array.from(q[k]).every(key)||new Set(q[k]).size!==q[k].length))return false;
   if(q.statGroups!==undefined){
     if(!Array.isArray(q.statGroups)||q.statGroups.length>12)return false;
     for(const g of q.statGroups){
       if(!g||!["all","any","count"].includes(g.mode)||!Array.isArray(g.conditions)||!g.conditions.length||g.conditions.length>12)return false;
       if(g.conditions.some(c=>!c||!["ivs","evs"].includes(c.field)||!keys.includes(c.stat)||!validRange(c.range,c.field==="ivs"?31:252)))return false;
       if(new Set(g.conditions.map(c=>`${c.field}:${c.stat}`)).size!==g.conditions.length)return false;
       if(g.mode==="count"&&!int(g.min,1,g.conditions.length))return false;
     }
   }
   return true;
 }
 const copy=x=>JSON.parse(JSON.stringify(x));
 function createSearch(query,context){
   if(!validateQuery(query)||!key(context?.scope)||!key(context?.id)||!Number.isFinite(timestamp(context.now)))throw TypeError("Invalid saved search");
   return {id:context.id,scope:context.scope,query:copy(query),createdAt:context.now,seen:[],status:"saved"};
 }
 function scan(search,listings,context){
   if(!search||search.scope!==context?.scope||search.status!=="saved"||!validateQuery(search.query)||!Array.isArray(search.seen)||!Array.isArray(listings)||!Number.isFinite(timestamp(context.now)))throw TypeError("Invalid search scope or listings");
   if(context.staffAuthorized!==true||context.directoryReadAuthorized!==true)return {status:"disabled",matches:[],newMatches:[],search};
   // Caller supplies authenticated active projections only. A revision is part of the observation so repricing can reappear.
   const valid=listings.filter(l=>l?.reviewedProjection===true&&key(l.id)&&int(l.revision,0,Number.MAX_SAFE_INTEGER)&&l.sellerAlias!==context.ownPublicAlias);
   const duplicates=new Map();for(const l of valid)duplicates.set(l.id,(duplicates.get(l.id)||0)+1);
   const matches=trade.search(valid.filter(l=>duplicates.get(l.id)===1),search.query,context.now);
   const previous=new Set(search.seen);
   const project=l=>({id:l.id,revision:l.revision,ask:l.ask,currency:l.currency,sellerAlias:l.sellerAlias,attributes:copy(l.attributes),expiresAt:l.expiresAt});
   const newMatches=matches.filter(l=>!previous.has(`${l.id}:${l.revision}`)).map(project);
   const seen=[...new Set([...search.seen,...matches.map(l=>`${l.id}:${l.revision}`)])].slice(-1000);
   return {status:"reviewed",matches:matches.map(project),newMatches,search:{...search,seen},autoNotify:false};
 }
 function wantedDraft(saved,context){
   if(!saved||saved.scope!==context?.scope||!validateQuery(saved.query)||!int(context.maxPrice,1,Number.MAX_SAFE_INTEGER)||!key(context.id)||!Number.isFinite(timestamp(context.now))||!Number.isFinite(timestamp(context.expiresAt))||timestamp(context.expiresAt)<=timestamp(context.now)||!int(context.maxAgeMs,1,Number.MAX_SAFE_INTEGER)||timestamp(context.expiresAt)-timestamp(context.now)>context.maxAgeMs)throw TypeError("Invalid wanted draft");
   const query=copy(saved.query), cap=Math.min(context.maxPrice,query.price?.max??Number.MAX_SAFE_INTEGER);
   if((query.price?.min??1)>cap)throw TypeError("Conflicting budget");
   query.price={...(query.price??{}),max:cap};
   return {id:context.id,scope:saved.scope,query,maxPrice:cap,currency:"pokeyen",status:"draft",createdAt:context.now,expiresAt:context.expiresAt};
 }
 function wantedPreview(draft,context){
   if(!draft||draft.scope!==context?.scope||draft.status!=="draft"||draft.currency!=="pokeyen"||!validateQuery(draft.query)||!int(draft.maxPrice,1,Number.MAX_SAFE_INTEGER)||draft.query.price?.max!==draft.maxPrice||!key(draft.id)||!key(context.publicAlias)||context.staffAuthorized!==true||context.buyerConsent!==true||context.identityReviewed!==true||!Number.isFinite(timestamp(context.now))||!Number.isFinite(timestamp(draft.expiresAt))||timestamp(draft.expiresAt)<=timestamp(context.now))return null;
   return {id:draft.id,buyerAlias:context.publicAlias,query:copy(draft.query),maxPrice:draft.maxPrice,currency:"pokeyen",expiresAt:draft.expiresAt,status:"preview"};
 }
 return {validateQuery,createSearch,scan,wantedDraft,wantedPreview};
}
