'use strict';
const test=require('node:test');
function verify({P,C}){
 let count=0;const check=(m,fn)=>{fn();count++},assert=(x,m)=>{if(!x)throw Error(m)};
 let calls=0;const engine={nodes:['A','B'].map(id=>({id,area:id,region:'Hoenn'})),plan({from,to}){calls++;return {options:[{status:'available',method:'walk',walkingTransitions:1,steps:[]}]}}};
 const pools=[{id:'pp',member:'Slot 1',move:'Thief',max:4,current:2}],sites=[{id:'rock',areaId:'A',label:'Rock',ready:10,cooldown:1,duration:1,costs:{pp:2},reviewed:true}],healers=[{areaId:'B',kind:'center',label:'Center',duration:3,currentAccess:true,repeatable:true,fullPartyPP:true,requiresBattleNow:false}];
 const items=[{id:'cheap',label:'Cheap recovery',target:'move',restore:1,stock:2,duration:1,effectConfirmed:true},{id:'full',label:'Full recovery',target:'move',restore:'full',stock:1,duration:1,effectConfirmed:true}];
 const input={engine,originId:'A',pools,sites,healers,policy:{mode:'centers',items},minutesPerTransition:1,horizon:13};
 const economics={grossPerVisit:100,costPerVisit:10,costPerTransition:2,costPerHeal:3,itemPrices:{cheap:4,full:20}};
 const compare=(extra={})=>C.comparePartyPolicies({partyApi:P,input,confirmed:true,economics,...extra});
 check('proactive recovery fits initial waiting window',()=>{const q=P.optimizePartyLoop(input);assert(q.baselineVisits===1&&q.visits===2&&q.strategy==='two-visit lookahead'&&q.steps[0].kind==='heal','proactive')});
 check('no unnecessary healing on equal result',()=>{const q=P.optimizePartyLoop({...input,horizon:11});assert(q.visits===1&&q.heals===0&&q.strategy==='immediate-deficit','baseline')});
 check('no heal policy never detours',()=>{const q=P.optimizePartyLoop({...input,policy:{mode:'none'}});assert(q.heals===0&&q.visits===1,'none')});
 check('unconfirmed healer not used proactively',()=>{const q=P.optimizePartyLoop({...input,healers:[{...healers[0],fullPartyPP:false}]});assert(q.visits===1&&q.heals===0,'unconfirmed')});
 check('no invented reverse route',()=>{const q=P.optimizePartyLoop({...input,engine:{nodes:engine.nodes,plan:({from})=>({options:from==='A'?[{status:'available',method:'walk',walkingTransitions:1,steps:[]}]:[]})}});assert(q.visits===1&&q.heals===0,'directed')});
 check('all policies use same initial budget',()=>{const q=compare();assert(q.rows.length===4&&q.rows.every(x=>x.visitsPerHour===x.result.visits*60/13),'horizon')});
 check('time components sum to horizon',()=>{for(const x of compare().rows)assert(Math.abs(x.travel+x.wait+x.recovery+x.farming+x.unused-13)<1e-8,'time')});
 check('item charges match actual consumed type',()=>{const q=compare({input:{...input,horizon:20}}),x=q.rows.find(x=>x.mode==='items');assert(x.used.some(i=>i.quantity>0)&&x.cost===x.result.visits*10+x.transitions*2+x.used.reduce((s,i)=>s+i.quantity*economics.itemPrices[i.id],0),'prices')});
 check('unknown used item cost withholds rankings',()=>{const q=compare({input:{...input,horizon:20},economics:{...economics,itemPrices:{}}});assert(q.rows.find(x=>x.mode==='items').net===null&&!q.netRank.length,'unknown')});
 check('unknown unused item cost irrelevant',()=>{const q=compare({input:{...input,horizon:11},economics:{...economics,itemPrices:{}}});assert(q.allPriced,'unused')});
 check('unconfirmed policies excluded',()=>{const q=compare({confirmed:false});assert(q.rows.length===1&&q.excluded.length===3,'excluded')});
 check('visit caps withhold profit ranking',()=>{const q=compare({input:{...input,maxVisits:1}});assert(q.limited&&!q.netRank.length,'cap')});
 check('shared graph cache',()=>{calls=0;const q=compare();assert(calls===q.routeQueries&&calls===2,'cache')});
 check('actual inputs unchanged',()=>{const before=JSON.stringify([pools,sites,healers,items]);compare();assert(before===JSON.stringify([pools,sites,healers,items]),'immutable')});
 check('selected simulation and comparison reuse directed walking queries without changing output',()=>{const A=require('../v5-fly-area-adapter.js'),run=e=>[P.optimizePartyLoop({...input,engine:e}),compare({input:{...input,engine:e}})];calls=0;const old=run(engine),before=calls;calls=0;const newer=run(A.memoizeWalkingPlanner(engine)),after=calls;assert(JSON.stringify(old)===JSON.stringify(newer),'identical output');assert(after>0&&after<before,'fewer searches '+before+' -> '+after);calls=0;run(A.memoizeWalkingPlanner(engine));assert(calls===after,'fresh wrapper')});
 return count;
}
test('party proactive recovery and comparative economics',()=>verify({P:require('../v5-party-loop.js'),C:require('../v5-party-compare.js')}));
