'use strict';
const test=require('node:test');
function verify({C,L}){
 let count=0;const check=(m,fn)=>{fn();count++},assert=(x,m)=>{if(!x)throw Error(m)};
 let queries=0;const nodes=['S','A','B','C'].map(id=>({id,region:'Hoenn',area:id})),engine={nodes,plan({from,to}){queries++;const d={'S>A':1,'A>B':1,'B>A':1,'A>C':2,'C>A':2}[from+'>'+to];return {options:d===undefined?[]:[{method:'walk',status:'available',walkingTransitions:d,steps:[]}]}}};
 const h=(areaId,kind)=>({areaId,kind,label:kind,duration:1,currentAccess:true,repeatable:true,fullPP:true,requiresBattleNow:false});
 const input={engine,originId:'S',sites:[{id:'rock',areaId:'A',label:'Rock',ready:0,cooldown:5,duration:1,ppCost:2,reviewed:true}],healers:[h('B','field'),h('C','center')],pp:{max:4,current:4},minutesPerTransition:1,horizon:30},itemPolicy={effectConfirmed:true,stock:2,restore:2,duration:1},economics={grossPerVisit:100,costPerVisit:10,costPerTransition:2,costPerHeal:0,costPerItem:30};
 const compare=(extra={})=>C.compareRecoveryPolicies({loopApi:L,input,itemPolicy,healersConfirmed:true,economics,...extra}),row=(q,m)=>q.rows.find(x=>x.mode===m);
 check('all four policies share fixed horizon',()=>{const q=compare();assert(q.rows.length===4&&q.rows.every(x=>x.visitsPerHour===x.result.visits*2),'horizon')});
 check('no-heal baseline includes idle session time',()=>{const x=row(compare(),'none');assert(x.result.visits===2&&x.visitsPerHour===4&&x.unusedMinutes===22,'baseline')});
 check('time categories add to session',()=>{for(const x of compare().rows)assert(Math.abs(x.travelMinutes+x.waitMinutes+x.recoveryMinutes+x.visitMinutes+x.unusedMinutes-30)<1e-8,'time totals')});
 check('owned item opportunity cost counted',()=>{const x=row(compare(),'items');assert(x.result.itemUses===2&&x.cost===x.result.visits*10+x.transitions*2+60,'cost')});
 check('healer travel and service cost counted',()=>{const x=row(compare({economics:{...economics,costPerHeal:20}}),'centers');assert(x.result.heals>0&&x.cost===x.result.visits*10+x.transitions*2+x.result.heals*20,'heal cost')});
 check('net rate fixed horizon',()=>{const q=compare();assert(q.allPriced&&q.rows.every(x=>x.netPerHour===2*(x.gross-x.cost)),'net')});
 check('unknown required item price withholds ranking',()=>{const q=compare({economics:{...economics,costPerItem:null}});assert(row(q,'items').net===null&&row(q,'none').net!==null&&!q.allPriced&&!q.netRank.length,'unknown')});
 check('known zero cost distinct from blank',()=>{const q=compare({economics:{...economics,costPerItem:0}});assert(q.allPriced&&row(q,'items').cost!==null,'zero')});
 check('unknown gross never becomes inferred income',()=>{const q=compare({economics:{}});assert(q.rows.every(x=>x.gross===null&&x.netPerHour===null),'unknown gross')});
 check('unconfirmed policy not ranked',()=>{const q=compare({healersConfirmed:false,itemPolicy:{effectConfirmed:false}});assert(q.rows.length===1&&q.excluded.length===3,'exclusions')});
 check('field-only healer does not qualify for center policy',()=>{const q=compare({input:{...input,healers:[h('B','field')]}});assert(q.excluded.some(x=>x.mode==='centers')&&row(q,'field'),'center')});
 check('negative net retained',()=>{const q=compare({economics:{...economics,grossPerVisit:0,costPerVisit:100}});assert(q.rows.every(x=>x.net<0),'loss')});
 check('visit limit disclosed',()=>{const q=compare({input:{...input,maxVisits:1}});assert(q.truncated&&!q.netRank.length&&q.rows.every(x=>x.result.limitReached),'cap')});
 check('shared route queries across policies',()=>{queries=0;const q=compare();assert(queries===q.routeQueries&&queries>0&&queries<=12,'cache')});
 check('no input mutation',()=>{const before=JSON.stringify([input.sites,input.healers,input.pp,itemPolicy,economics]);compare();assert(before===JSON.stringify([input.sites,input.healers,input.pp,itemPolicy,economics]),'mutation')});
 check('selected simulation and comparison reuse directed walking queries without changing output',()=>{const A=require('../v5-fly-area-adapter.js'),run=e=>[L.simulateRecoveryLoop({...input,engine:e,policy:{mode:'field'}}),compare({input:{...input,engine:e}})];queries=0;const old=run(engine),before=queries;queries=0;const newer=run(A.memoizeWalkingPlanner(engine)),after=queries;assert(JSON.stringify(old)===JSON.stringify(newer),'identical output');assert(after>0&&after<before,'fewer searches '+before+' -> '+after);queries=0;run(A.memoizeWalkingPlanner(engine));assert(queries===after,'fresh wrapper')});
 return count;
}
test('recovery strategy comparative economics',()=>verify({C:require('../v5-recovery-compare.js'),L:require('../v5-recovery-loop.js')}));
