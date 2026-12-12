import { matchOwnedToWanted } from '../v5-preview/owned-wanted-matches.mjs';
function runWantedMatches(match){
 const now="2026-12-02T12:00:00Z",expiresAt="2026-12-03T12:00:00Z";
 const owned={scope:"s",privateSpecimenId:"private-p",tradeable:true,attributes:{speciesId:130,ivs:[31,31,20,0,31,31],evs:[0,252,0,0,4,252],nature:"adamant",shiny:false}};
 const w={id:"w",buyerAlias:"buyer",status:"active",reviewedProjection:true,currency:"pokeyen",maxPrice:200,expiresAt,query:{speciesId:130,ivs:{attack:{min:31}},price:{max:200}}};
 const p={scope:"s",now,minimumAsk:100,staffAuthorized:true,directoryReadAuthorized:true,ownershipCurrent:true,attributesReviewed:true,ownPublicAlias:"self"};
 const r=(ws=[w],policy=p,o=owned)=>match(o,ws,policy);
 const cases=[
 ["match",()=>r().matches.length===1],
 ["max is not sale",()=>r().matches[0].buyerMaxPrice===200&&r().matches[0].minimumCompatibleAsk===100],
 ["honor buyer minimum",()=>r([{...w,query:{...w.query,price:{min:150,max:200}}}]).matches[0].minimumCompatibleAsk===150],
 ["over budget",()=>r([w],{...p,minimumAsk:201}).matches.length===0],
 ["exact IV mismatch",()=>r([{...w,query:{...w.query,ivs:{defense:{min:31}}}}]).matches.length===0],
 ["nature mismatch",()=>r([{...w,query:{...w.query,nature:"jolly"}}]).matches.length===0],
 ["unknown attribute not false",()=>r([{...w,query:{...w.query,alpha:false}}]).matches.length===0],
 ["wrong species",()=>r([{...w,query:{...w.query,speciesId:129}}]).matches.length===0],
 ["scope",()=>r([w],{...p,scope:"other"}).status==="invalid"],
 ["staff approval",()=>r([w],{...p,staffAuthorized:false}).status==="disabled"],
 ["read approval",()=>r([w],{...p,directoryReadAuthorized:false}).status==="disabled"],
 ["stale ownership",()=>r([w],{...p,ownershipCurrent:false}).status==="review-ownership"],
 ["untradeable",()=>r([w],p,{...owned,tradeable:false}).status==="review-ownership"],
 ["unknown tradeability",()=>r([w],p,{...owned,tradeable:null}).status==="review-ownership"],
 ["unreviewed stats",()=>r([w],{...p,attributesReviewed:false}).status==="review-ownership"],
 ["draft excluded",()=>r([{...w,status:"draft"}]).matches.length===0],
 ["expired",()=>r([w],{...p,now:expiresAt}).matches.length===0],
 ["self excluded",()=>r([{...w,buyerAlias:"self"}]).matches.length===0],
 ["unreviewed",()=>r([{...w,reviewedProjection:false}]).matches.length===0],
 ["duplicate ID excluded",()=>r([w,w]).matches.length===0],
 ["conflicting price cap",()=>r([{...w,maxPrice:201}]).matches.length===0],
 ["no real money",()=>r([{...w,currency:"usd"}]).matches.length===0],
 ["sort highest ceiling",()=>r([w,{...w,id:"higher",maxPrice:300,query:{...w.query,price:{max:300}}}]).matches[0].wantedId==="higher"],
 ["no private projection",()=>!JSON.stringify(r()).includes("private-p")],
 ["no automatic actions",()=>!r().autoContact&&!r().autoList&&!r().autoSell],
 ["negotiation required",()=>r().matches[0].requiresManualNegotiation]
 ];for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Owned wanted matches: '+runWantedMatches(matchOwnedToWanted)+' checks passed');
