import { planBerryRun } from '../v5-preview/berry-run-reference.mjs';
function routeCases(plan){
 const start=1000000000,M=60000;
 const nodes=[{id:"town",region:"Unova",name:"Test town"},{id:"farm-a",region:"Unova",name:"Test farm A"},{id:"farm-b",region:"Unova",name:"Test farm B"},{id:"port",region:"Hoenn",name:"Test port"}];
 const edge=(id,from,to,method,minutes,gates=[])=>({id,from,to,method,minutes,gates,reviewed:true,accessReviewed:true,steps:[`Reviewed ${method} to ${to}`]});
 const edges=[edge("w","town","farm-a","walk",10),edge("f","town","farm-a","fly",2,["fly","fly:farm-a"]),edge("b","farm-a","farm-b","walk",3),edge("back","farm-b","farm-a","walk",3),{...edge("ship","farm-b","port","captain",5,["port"]),interregionalReviewed:true}];
 const stop=(id,node,deadline=null)=>({id,node,action:"harvest",targetIds:[id+"-plot"],minutes:2,readyAt:start,deadline,accessReviewed:true,available:true,readinessReviewed:true});
 const a=stop("a","farm-a"),b=stop("b","farm-b",start+30*M),c=stop("c","port");
 const p={scope:"s",profileScope:"s",startNode:"town",start,maxMinutes:60,nodes,edges,stops:[a,b,c],enabledStopIds:["a","b","c"],confirmedGates:["fly","fly:farm-a","port"]};
 const r=(x=p)=>plan(x),throws=f=>{try{f();return false}catch{return true}};
 const tests=[
 ["urgent first",()=>r().route[0].id==="b"],
 ["flight chosen",()=>r().route[0].legs[0].method==="fly"],
 ["walk alternative",()=>r({...p,confirmedGates:["port"]}).route[0].legs[0].method==="walk"],
 ["flight destination required",()=>r({...p,confirmedGates:["fly","port"]}).route[0].legs[0].method==="walk"],
 ["cross region reviewed",()=>r().route.some(x=>x.legs.some(l=>l.method==="captain"))],
 ["port gate",()=>!r({...p,confirmedGates:["fly","fly:farm-a"]}).route.some(x=>x.id==="c")],
 ["disabled excluded",()=>r({...p,enabledStopIds:["a"]}).route.length===1],
 ["access unknown excluded",()=>r({...p,stops:[{...a,accessReviewed:false},b,c]}).omitted.some(x=>x.id==="a")],
 ["not ready excluded",()=>r({...p,stops:[{...a,readyAt:start+M},b,c]}).omitted.some(x=>x.reason==="not-ready")],
 ["expired deadline not assumed loss",()=>r({...p,stops:[{...a,readyAt:start-M,deadline:start},b,c]}).omitted.some(x=>x.reason==="deadline-passed-review-in-game")],
 ["budget duration",()=>r({...p,maxMinutes:1}).route.length===0],
 ["unreviewed graph excluded",()=>r({...p,edges:edges.map(e=>({...e,reviewed:false}))}).route.length===0],
 ["unknown stop selection",()=>throws(()=>r({...p,enabledStopIds:["bad"]}))],
 ["scope isolation",()=>throws(()=>r({...p,profileScope:"other"}))],
 ["duplicate plot targets",()=>throws(()=>r({...p,stops:[a,{...b,targetIds:a.targetIds},c]}))],
 ["no automation",()=>r().automaticGameActions===false],
 ["actual instructions",()=>r().route[0].legs[0].steps[0].includes("Reviewed fly")],
 ["wild collection supported",()=>r({...p,stops:[{...a,action:"collect"},b,c]}).route.some(x=>x.action==="collect")]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Berry run: '+routeCases(planBerryRun)+' checks passed');
