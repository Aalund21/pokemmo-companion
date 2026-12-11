import { summarizeMarketHistory } from '../v5-preview/gtl-history-analytics.mjs';
function runHistoryTests(calc){
 const q={assetKey:"item:example",currency:"pokeyen",from:"2026-12-01T00:00:00Z",to:"2026-12-04T00:00:00Z",bucketMs:86400000};
 const p={minSamples:2,approvedSources:["hub","mmobreeder","verifiedPlayer"],staffMarketAuthorized:true};
 const s={assetKey:q.assetKey,currency:q.currency,source:"verifiedPlayer",reviewed:true,eventKey:"sale-1",metric:"confirmed",observedAt:"2026-12-01T01:00:00Z",total:100,quantity:1};
 const t={...s,eventKey:"sale-2",total:600,quantity:3};
 const u={...s,eventKey:"sale-3",observedAt:"2026-12-02T01:00:00Z",total:200};
 const v={...u,eventKey:"sale-4",total:400};
 const h={...s,source:"hub",metric:"lowest-asking",eventKey:"snap-1",total:90};
 const mirror={...h,source:"mmobreeder"};
 const e={...s,metric:"estimated",eventKey:"estimate-1",total:999};
 const cases=[
 ["median of unit prices",[s,t],r=>r.series.confirmed[0].medianUnitPrice===150],
 ["confirmed quantities",[s,t],r=>r.series.confirmed[0].confirmedUnits==="4"],
 ["trend adjacent",[s,t,u,v],r=>r.series.confirmed[1].changePct===100],
 ["missing bucket",[s,t],r=>r.series.confirmed[1].medianUnitPrice===null&&r.series.confirmed[1].changePct===null],
 ["insufficient samples",[s,u,v],r=>!r.series.confirmed[0].eligible&&r.series.confirmed[1].changePct===null],
 ["no trend across gap",[s,t,{...u,observedAt:"2026-12-03T01:00:00Z"},{...v,observedAt:"2026-12-03T02:00:00Z"}],r=>r.series.confirmed[2].changePct===null],
 ["series separate",[s,h,e],r=>r.series.confirmed[0].medianUnitPrice===100&&r.series.estimated[0].medianUnitPrice===999&&r.series["lowest-asking"][0].medianUnitPrice===90],
 ["mirror dedup",[h,mirror],r=>r.series["lowest-asking"][0].count===1&&r.rejected.duplicate===1],
 ["mirror conflict",[h,{...mirror,total:91}],r=>r.series["lowest-asking"][0].count===0&&r.rejected.conflict===2],
 ["sale duplicate",[s,s],r=>r.series.confirmed[0].count===1&&r.rejected.duplicate===1],
 ["sale conflict",[s,{...s,total:101}],r=>r.series.confirmed[0].count===0&&r.rejected.conflict===2],
 ["same transaction estimate superseded",[s,{...e,eventKey:s.eventKey}],r=>r.series.estimated[0].count===0&&r.rejected.superseded===1],
 ["unknown acquisition stats key segregated",[s,{...s,assetKey:"pokemon:other"}],r=>r.series.confirmed[0].count===1],
 ["currency segregated",[s,{...s,currency:"usd"}],r=>r.series.confirmed[0].count===1],
 ["unapproved provider",[s,h],r=>r.series.confirmed[0].count===1],
 ["external cannot attest sale",[{...h,metric:"confirmed"}],r=>r.rejected.invalid===1],
 ["ask unit must be one",[{...h,quantity:2}],r=>r.rejected.invalid===1],
 ["no ask volume",[h],r=>r.series["lowest-asking"][0].confirmedUnits===null],
 ["no estimate volume",[e],r=>r.series.estimated[0].confirmedUnits===null],
 ["nonpositive price",[{...s,total:0}],r=>r.rejected.invalid===1],
 ["unreviewed",[{...s,reviewed:false}],r=>r.rejected.invalid===1],
 ["end excluded",[{...s,observedAt:q.to}],r=>r.series.confirmed.every(b=>!b.count)],
 ["start included",[{...s,observedAt:q.from}],r=>r.series.confirmed[0].count===1],
 ["zone missing",[{...s,observedAt:"2026-12-01T01:00:00",fetchedAt:q.from}],r=>r.rejected.invalid===1],
 ["same price different sale",[{...s},{...s,eventKey:"different"}],r=>r.series.confirmed[0].count===2],
 ["exact large units",[{...s,quantity:Number.MAX_SAFE_INTEGER},{...t,quantity:Number.MAX_SAFE_INTEGER}],r=>r.series.confirmed[0].confirmedUnits==="18014398509481982"],
 ["private fields not projected",[{...s,characterName:"private-fixture"}],r=>!JSON.stringify(r).includes("private-fixture")],
 ["no auto publishing",[s,h],r=>r.autoPublish===false],
 ["fractional unit price",[{...s,total:5,quantity:2}],r=>r.series.confirmed[0].medianUnitPrice===2.5],
 ["known source only",[{...s,source:"toString"}],r=>r.rejected.invalid===1]
 ];
 for(const [name,rows,check] of cases){let r=calc(rows,q,p);if(!check(r))throw Error(name+" "+JSON.stringify(r));}
 const disabled=calc([s,h,e],q,{...p,staffMarketAuthorized:false});
 if(disabled.rejected.disabled!==2||disabled.series.confirmed[0].count!==1)throw Error("authorization gate");
 const opt=calc([h],q,{...p,approvedSources:[]});if(opt.rejected.disabled!==1)throw Error("provider opt-in");
 for(const bad of [{...q,bucketMs:0},{...q,to:q.from},{...q,bucketMs:7}]){let threw=false;try{calc([],bad,p)}catch{threw=true}if(!threw)throw Error("bad query");}
 return cases.length+5;
}
console.log('GTL history: '+runHistoryTests(summarizeMarketHistory)+' checks passed');
