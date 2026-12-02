import { assessPokemonValuation } from '../v5-preview/gtl-valuation-match.mjs';
function runValuationCases(assess) {
  const a={species:"gyarados",form:"normal",level:50,ivs:[31,31,20,0,31,31],evs:[0,252,0,0,4,252],nature:"adamant",ability:"intimidate",gender:"female",shiny:false,alpha:false,traits:[]};
  const id={namespace:"synthetic-gtl",id:"listing-1",verified:true};
  const t={kind:"sale",verifiedCompleted:true,total:350000,currency:"pokeyen",species:"gyarados",occurredAt:"2026-12-02T13:00:00Z",identity:id,attributes:{species:"gyarados"},characterName:"private-fixture"};
  const o={kind:"listing",sourceVerified:true,provider:"synthetic-provider",observationId:"observation-1",identity:id,askingTotal:350000,currency:"pokeyen",observedAt:"2026-12-02T12:00:00Z",attributes:a,accountName:"private-fixture"};
  const p={providerAuthorized:true,staffAuthorized:true,maxAgeMs:7200000};
  const test=(name,tx,obs,policy,expected,check)=>{const r=assess(tx,obs,policy);if(r.status!==expected||check&&!check(r))throw Error(name+": "+JSON.stringify(r));};
  const cases=[
    ["exact",t,[o],p,"confirmed",r=>r.confirmedSale.total===350000],
    ["provider disabled",t,[o],{...p,providerAuthorized:false},"provider-disabled"],
    ["staff disabled",t,[o],{...p,staffAuthorized:false},"provider-disabled"],
    ["no default permission",t,[o],{},"provider-disabled"],
    ["unverified sale",{...t,verifiedCompleted:false},[o],p,"unverified-transaction"],
    ["listing disappearance not a sale",{...t,kind:"disappearance"},[o],p,"unverified-transaction"],
    ["price-only match",{...t,identity:null},[o],p,"candidate-only",r=>r.confirmedSale===null && r.estimate!==null],
    ["untrusted identifier",{...t,identity:{...id,verified:false}},[o],p,"candidate-only"],
    ["different namespace",{...t,identity:{...id,namespace:"other"}},[o],p,"candidate-only"],
    ["conflicting identity",t,[{...o,identity:{...id,id:"listing-2"}}],p,"insufficient-data"],
    ["ambiguous",{...t,identity:null},[o,{...o,observationId:"observation-2"}],p,"ambiguous"],
    ["same listing repeated",t,[o,{...o,observationId:"observation-2",observedAt:"2026-12-02T12:30:00Z"}],p,"confirmed",r=>r.confirmedSale.observedAt.includes("12:30")],
    ["same ID conflicting IVs",t,[o,{...o,attributes:{...a,ivs:[31,31,31,0,31,31]}}],p,"identity-conflict"],
    ["known nature conflict",{...t,attributes:{nature:"jolly"}},[o],p,"identity-conflict"],
    ["different price",t,[{...o,askingTotal:349999}],p,"identity-conflict"],
    ["after sale",t,[{...o,observedAt:"2026-12-02T14:00:00Z"}],p,"identity-conflict"],
    ["stale",t,[{...o,observedAt:"2026-12-01T12:00:00Z"}],p,"identity-conflict"],
    ["missing IVs",t,[{...o,attributes:{...a,ivs:null}}],p,"identity-conflict"],
    ["unknown alpha",t,[{...o,attributes:{...a,alpha:null}}],p,"identity-conflict"],
    ["invalid EV total",t,[{...o,attributes:{...a,evs:[252,252,252,0,0,0]}}],p,"identity-conflict"],
    ["sparse vector",t,[{...o,attributes:{...a,ivs:Array(6)}}],p,"identity-conflict"],
    ["no observation",t,[],p,"insufficient-data"],
    ["unverified source",t,[{...o,sourceVerified:false}],p,"insufficient-data"],
    ["no timestamp zone",{...t,occurredAt:"2026-12-02T13:00:00"},[o],p,"unverified-transaction"],
    ["wrong currency",{...t,currency:"USD"},[o],p,"unverified-transaction"],
    ["private fields omitted",t,[o],p,"confirmed",r=>!JSON.stringify(r).includes("private-fixture") && !("identity" in r.confirmedSale)],
    ["invalid policy",t,[o],{...p,maxAgeMs:0},"invalid-policy"],
    ["genderless recognized",t,[{...o,attributes:{...a,gender:"genderless"}}],p,"confirmed"],
    ["same ID wrong species",t,[{...o,attributes:{...a,species:"magikarp"}}],p,"identity-conflict"],
    ["known species conflict",{...t,attributes:{species:"magikarp"}},[o],p,"conflicting-transaction"]
  ];
  cases.forEach(c=>test(...c));return cases.length;
}
console.log('GTL valuation: '+runValuationCases(assessPokemonValuation)+' checks passed');
