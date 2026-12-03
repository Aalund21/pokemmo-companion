import { makeSavedMarketSearches } from '../v5-preview/saved-market-searches.mjs';
function savedMarketTests(factory){
 const t=factory(),now="2026-12-02T12:00:00Z",expiresAt="2026-12-03T12:00:00Z";
 const q={speciesId:130,ivs:{attack:{min:31}},price:{max:200000}};
 const c={id:"search-1",scope:"private-scope",now,staffAuthorized:true,directoryReadAuthorized:true,ownPublicAlias:"own"};
 const s=t.createSearch(q,c);
 const l={id:"listing-1",revision:1,status:"active",channel:"direct",currency:"pokeyen",ask:100000,expiresAt,sellerAlias:"seller",reviewedProjection:true,attributes:{speciesId:130,ivs:[0,31,0,0,0,0],evs:[0,0,0,0,0,0]},privateSpecimenId:"private-specimen"};
 const first=t.scan(s,[l],c);
 const w=t.wantedDraft(s,{...c,id:"wanted",maxPrice:150000,expiresAt,maxAgeMs:172800000});
 const pc={...c,publicAlias:"buyer",buyerConsent:true,identityReviewed:true};
 const throws=f=>{try{f();return false}catch{return true}};
 const cases=[
 ["valid query",()=>t.validateQuery(q)],
 ["unknown key",()=>!t.validateQuery({...q,secret:true})],
 ["empty search",()=>!t.validateQuery({})],
 ["invalid IV",()=>!t.validateQuery({ivs:{attack:{min:32}}})],
 ["invalid price range",()=>!t.validateQuery({price:{min:50,max:40}})],
 ["zero price",()=>!t.validateQuery({price:{max:0}})],
 ["boolean type",()=>!t.validateQuery({shiny:"false"})],
 ["invalid count group",()=>!t.validateQuery({statGroups:[{mode:"count",min:2,conditions:[{field:"ivs",stat:"hp",range:{min:31}}]}]})],
 ["query copied",()=>s.query!==q&&s.query.ivs!==q.ivs],
 ["scope blocked",()=>throws(()=>t.scan(s,[l],{...c,scope:"other"}))],
 ["permission gate",()=>t.scan(s,[l],{...c,staffAuthorized:false}).status==="disabled"],
 ["read permission",()=>t.scan(s,[l],{...c,directoryReadAuthorized:false}).status==="disabled"],
 ["first match",()=>first.newMatches.length===1],
 ["seen match not repeated",()=>t.scan(first.search,[l],c).newMatches.length===0],
 ["revised listing reappears",()=>t.scan(first.search,[{...l,revision:2}],c).newMatches.length===1],
 ["price mismatch",()=>t.scan(s,[{...l,ask:200001}],c).matches.length===0],
 ["inactive excluded",()=>t.scan(s,[{...l,status:"paused"}],c).matches.length===0],
 ["expired excluded",()=>t.scan(s,[l],{...c,now:expiresAt}).matches.length===0],
 ["self excluded",()=>t.scan(s,[{...l,sellerAlias:"own"}],c).matches.length===0],
 ["unreviewed projection excluded",()=>t.scan(s,[{...l,reviewedProjection:false}],c).matches.length===0],
 ["duplicate listing ID excluded",()=>t.scan(s,[l,{...l,revision:2}],c).matches.length===0],
 ["private top-level not projected",()=>!JSON.stringify(first.matches).includes("private-specimen")],
 ["no notification",()=>first.autoNotify===false],
 ["wanted draft price cap",()=>w.query.price.max===150000&&w.status==="draft"],
 ["existing tighter cap preserved",()=>t.wantedDraft(s,{...c,id:"wanted",maxPrice:300000,expiresAt,maxAgeMs:172800000}).maxPrice===200000],
 ["wanted invalid expiry",()=>throws(()=>t.wantedDraft(s,{...c,id:"wanted",maxPrice:100,expiresAt:now,maxAgeMs:172800000}))],
 ["wanted private",()=>t.wantedPreview(w,{...pc,buyerConsent:false})===null],
 ["wanted approval required",()=>t.wantedPreview(w,{...pc,staffAuthorized:false})===null],
 ["wanted scope required",()=>t.wantedPreview(w,{...pc,scope:"other"})===null],
 ["wanted expires",()=>t.wantedPreview(w,{...pc,now:expiresAt})===null],
 ["preview no publication",()=>t.wantedPreview(w,pc).status==="preview"&&!JSON.stringify(t.wantedPreview(w,pc)).includes("private-scope")]
 ];
 for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Saved market searches: '+savedMarketTests(makeSavedMarketSearches)+' checks passed');
