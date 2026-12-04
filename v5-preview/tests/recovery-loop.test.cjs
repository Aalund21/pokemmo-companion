'use strict';
const test=require('node:test'),fs=require('node:fs'),path=require('node:path');
function verify({L,G,R,F,A,routes}){
 let count=0;const check=(m,fn)=>{fn();count++},assert=(x,m)=>{if(!x)throw Error(m)};
 const nodes=['S','A','B','C','D'].map(id=>({id,area:id,region:'Hoenn'})),make=(edges)=>({nodes,plan({from,to}){const d=edges[from+'>'+to];return {options:d===undefined?[]:[{method:'walk',status:d===null?'unknown':'available',walkingTransitions:d,steps:[]}]}}});
 const site=(id,areaId,extras={})=>({id,areaId,label:id,ready:0,cooldown:5,duration:1,ppCost:2,reviewed:true,...extras});
 const h=(areaId,kind='center',extras={})=>({areaId,kind,label:kind,duration:1,currentAccess:true,repeatable:true,fullPP:true,requiresBattleNow:false,...extras});
 const plan=(engine,sites,extra={})=>L.simulateRecoveryLoop({engine,originId:'S',sites,policy:{mode:'none'},pp:{max:4,current:4},minutesPerTransition:1,horizon:30,...extra});
 check('no healing stops at resource limit',()=>{const q=plan(make({'S>A':1}),[site('rock','A')]);assert(q.visits===2&&q.remainingPP===0&&q.heals===0,'no heal')});
 check('revisit waits after simulated completion',()=>{const q=plan(make({'S>A':1}),[site('rock','A')]);assert(q.steps[1].start===7&&q.steps[1].wait===5,'cooldown')});
 check('existing estimated readiness respected',()=>{const q=plan(make({'S>A':1}),[site('rock','A',{ready:10})]);assert(q.steps[0].start===10&&q.steps[0].wait===9,'ready')});
 check('center recovery detour follows directed route',()=>{const q=plan(make({'S>A':1,'A>C':1,'C>A':1}),[site('rock','A')],{policy:{mode:'centers'},healers:[h('C')],horizon:14});assert(q.heals===1&&q.steps.some(x=>x.kind==='heal'&&x.areaId==='C')&&q.visits===3,'center')});
 check('Centers-only excludes field healer',()=>{const q=plan(make({'S>A':1,'A>C':1,'C>A':1}),[site('rock','A')],{policy:{mode:'centers'},healers:[h('C','field')]});assert(q.visits===2&&q.heals===0,'center only')});
 check('field mode accepts confirmed field healer',()=>{const q=plan(make({'S>A':1,'A>C':1,'C>A':1}),[site('rock','A')],{policy:{mode:'field'},healers:[h('C','field')],horizon:14});assert(q.heals===1&&q.visits===3,'field')});
 check('unverified field recovery excluded',()=>{for(const change of [{fullPP:false},{requiresBattleNow:true},{repeatable:false},{currentAccess:false}]){const q=plan(make({'S>A':1,'A>C':1,'C>A':1}),[site('rock','A')],{policy:{mode:'field'},healers:[h('C','field',change)]});assert(q.heals===0&&q.visits===2,'unverified')}});
 check('no inferred reverse healer route',()=>{const q=plan(make({'S>A':1,'A>C':1}),[site('rock','A')],{policy:{mode:'centers'},healers:[h('C')]});assert(q.heals===0&&q.visits===2,'reverse')});
 check('owned item allocation caps recovery',()=>{const q=plan(make({'S>A':1}),[site('rock','A')],{policy:{mode:'items',stock:2,restore:1,duration:1,effectConfirmed:true}});assert(q.visits===3&&q.itemUses===2&&q.remainingStock===0,'stock')});
 check('unconfirmed items rejected',()=>{let ok=false;try{plan(make({'S>A':1}),[site('rock','A')],{policy:{mode:'items',stock:2,restore:1,duration:1,effectConfirmed:false}})}catch{ok=true}assert(ok,'confirm')});
 check('item PP capped at maximum',()=>{const q=plan(make({'S>A':1}),[site('rock','A')],{pp:{max:4,current:0},policy:{mode:'items',stock:1,restore:20,duration:1,effectConfirmed:true}});assert(q.visits===2&&q.itemUses===1&&q.steps[0].ppAfter===4,'cap')});
 check('unreviewed route excluded',()=>{const q=plan(make({'S>A':null}),[site('rock','A')]);assert(q.visits===0&&q.excluded.length===1,'unknown')});
 check('multiple rocks compete by earliest finish',()=>{const q=plan(make({'S>A':1,'S>B':2,'B>A':1}),[site('a','A',{ready:10}),site('b','B')]);assert(q.steps[0].id==='b','order')});
 check('no mutation of actual inputs',()=>{const sites=[site('rock','A')],pp={max:4,current:4},policy={mode:'items',stock:2,restore:1,duration:1,effectConfirmed:true},before=JSON.stringify([sites,pp,policy]);plan(make({'S>A':1}),sites,{pp,policy});assert(JSON.stringify([sites,pp,policy])===before,'mutation')});
 check('bounded zero-PP loop',()=>{const q=plan(make({'S>A':1}),[site('rock','A',{ppCost:0,cooldown:1})],{maxVisits:3});assert(q.visits===3&&q.limitReached,'bound')});
 check('real catalog unreviewed Unova Route 8 bridge crossing excluded',()=>{const e=A.buildFlyAreaPlanner({routes,graphApi:G,alternativesApi:R,flyApi:F}),s=G.key('Unova','Route 8'),d=G.key('Unova','Tubeline Bridge'),q=L.simulateRecoveryLoop({engine:e,originId:s,sites:[site('test',d)],policy:{mode:'none'},pp:{max:4,current:4},minutesPerTransition:1,horizon:30});assert(q.visits===0,'real gate')});
 return count;
}
test('recovery-aware farming loop contracts',()=>{const routes=new Function(fs.readFileSync(path.join(__dirname,'..','v5-route-data.js'),'utf8')+'\nreturn V5Routes')();verify({L:require('../v5-recovery-loop.js'),G:require('../v5-path-graph.js'),R:require('../v5-route-alternatives.js'),F:require('../v5-fly-approach.js'),A:require('../v5-fly-area-adapter.js'),routes})});
