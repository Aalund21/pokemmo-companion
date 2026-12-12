// Private per-character display preferences only. No public reputation, blacklist, accusation, reporting, enforcement, or network access. A hidden trader is not labeled a rule violator. Caller authenticates scope and canonical identities, stores privately, and applies revision checks atomically. Unknown identities are never matched by nickname.
export function createPrivateTraderPreferences(){
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const valid=s=>s&&key(s.scope)&&Number.isSafeInteger(s.revision)&&s.revision>=0&&Array.isArray(s.favorites)&&Array.isArray(s.hidden)&&s.favorites.length<=1000&&s.hidden.length<=1000&&s.favorites.every(key)&&s.hidden.every(key)&&new Set(s.favorites).size===s.favorites.length&&new Set(s.hidden).size===s.hidden.length&&!s.favorites.some(x=>s.hidden.includes(x));
 function initial(scope){if(!key(scope))throw Error("Invalid private scope");return {scope,revision:0,favorites:[],hidden:[]};}
 function update(state,action,context){
   const deny=reason=>({ok:false,reason,state});
   if(!valid(state)||state.scope!==context?.scope||context.localOwnerReviewed!==true||action?.expectedRevision!==state.revision||!key(action.traderId)||action.traderId===context.selfId||context.traderIdentityReviewed!==true)return deny("scope-or-identity");
   if(!["favorite","unfavorite","hide","unhide"].includes(action.type))return deny("unsupported-preference");
   const f=new Set(state.favorites),h=new Set(state.hidden),id=action.traderId;
   if(action.type==="favorite"){if(h.has(id))return deny("unhide-first");f.add(id);}
   if(action.type==="unfavorite")f.delete(id);
   if(action.type==="hide"){f.delete(id);h.add(id);}
   if(action.type==="unhide")h.delete(id);
   if(f.size>1000||h.size>1000||state.revision===Number.MAX_SAFE_INTEGER)return deny("preference-limit");
   return {ok:true,state:{scope:state.scope,revision:state.revision+1,favorites:[...f],hidden:[...h]}};
 }
 function view(state,rows,context){
   if(!valid(state)||state.scope!==context?.scope||context.localOwnerReviewed!==true||!Array.isArray(rows)||rows.length>10000)throw Error("Invalid private preference view");
   // Only explicitly reviewed canonical identities are matched. Unknown identities are not inferred from aliases.
   return rows.filter(r=>r?.identityReviewed!==true||!key(r.traderId)||!state.hidden.includes(r.traderId)).map(r=>({row:r,favorite:r?.identityReviewed===true&&key(r.traderId)&&state.favorites.includes(r.traderId)}));
 }
 return {initial,update,view};
}
