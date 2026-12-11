import { createPrivateTraderPreferences } from '../v5-preview/private-trader-preferences.mjs';
function preferenceTests(factory){
 const api=factory(),s=api.initial("s"),ctx={scope:"s",localOwnerReviewed:true,traderIdentityReviewed:true,selfId:"me"};
 const go=(state,type,id="trader",context=ctx)=>api.update(state,{type,traderId:id,expectedRevision:state.revision},context);
 const f=go(s,"favorite").state,h=go(f,"hide").state;
 const rows=[{traderId:"trader",identityReviewed:true,alias:"Example"},{traderId:"other",identityReviewed:true},{traderId:"trader",identityReviewed:false}];
 const tests=[["favorite",()=>f.favorites[0]==="trader"],["hide removes favorite",()=>h.hidden[0]==="trader"&&!h.favorites.length],["unhide",()=>!go(h,"unhide").state.hidden.length],["unfavorite",()=>!go(f,"unfavorite").state.favorites.length],["scope",()=>!go(s,"hide","trader",{...ctx,scope:"other"}).ok],["review identity",()=>!go(s,"hide","trader",{...ctx,traderIdentityReviewed:false}).ok],["owner",()=>!go(s,"hide","trader",{...ctx,localOwnerReviewed:false}).ok],["self",()=>!go(s,"hide","me").ok],["no public scam label",()=>!go(s,"scammer").ok],["hidden excludes reviewed only",()=>api.view(h,rows,ctx).length===2],["favorite annotation",()=>api.view(f,rows,ctx)[0].favorite],["unknown identity not inferred",()=>!api.view(f,rows,ctx)[2].favorite],["revision",()=>!api.update(f,{type:"hide",traderId:"trader",expectedRevision:0},ctx).ok],["unhide first",()=>!go(h,"favorite").ok],["input unchanged",()=>s.favorites.length===0&&f.hidden.length===0],["private schema only",()=>Object.keys(h).sort().join(",")==="favorites,hidden,revision,scope"]];
 for(const [n,t] of tests)if(!t())throw Error(n);return tests.length;
}
console.log('Private trader preferences: '+preferenceTests(createPrivateTraderPreferences)+' checks passed');
