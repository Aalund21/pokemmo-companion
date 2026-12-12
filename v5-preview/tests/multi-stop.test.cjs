'use strict';
const test=require('node:test'),fs=require('node:fs'),path=require('node:path');
function checks({M,G,A,R,F,routes}){
 let n=0;const check=(label,fn)=>{fn();n++},assert=(x,m)=>{if(!x)throw Error(m)};
 const nodes=['S','A','B','C','D','E','F','G','H','I'].map(id=>({id,area:id,region:'Unova'})).concat({id:'K',area:'A',region:'Kanto'});
 const calls=[],make=(edges,fly={})=>({nodes,plan(q){calls.push(q);const d=edges[q.from+'>'+q.to],v=fly[q.from+'>'+q.to],options=[];if(d!==undefined)options.push({status:d===null?'unknown':'available',method:'walk',walkingTransitions:d,steps:[],reasons:d===null?[{reason:'unreviewed'}]:[]});if(v!==undefined&&q.departureAccess===true&&q.landings.length)options.push({status:'available',method:'fly',walkingTransitions:v,start:nodes[1],steps:[],reasons:[]});return {options}}});
 const stops=(...ids)=>ids.map(areaId=>({areaId,label:'Visit '+areaId})),plan=(engine,s,extra={})=>M.planMultiStop({engine,originId:'S',stops:s,...extra});
 check('global visit count outranks locally shortest first stop',()=>{const q=plan(make({'S>A':1,'S>B':2,'B>A':1,'A>C':1}),stops('A','B','C'));assert(q.visits.map(v=>v.node.id).join('')==='BAC'&&q.complete,'visit count')});
 check('minimize transitions for equal coverage',()=>{const q=plan(make({'S>A':4,'S>B':1,'A>B':1,'B>A':2}),stops('A','B'));assert(q.walkingTransitions===3&&q.visits[0].node.id==='B','cost')});
 check('multiple activities share one stop',()=>{const q=plan(make({'S>A':2}),[{areaId:'A',label:'Berry'},{areaId:'A',label:'Item'},{areaId:'A',label:'Berry'}]);assert(q.visits.length===1&&q.visits[0].activities.length===2,'group')});
 check('origin activity costs zero',()=>{const q=plan(make({'S>A':1}),stops('S','A'));assert(q.visits[0].node.id==='S'&&q.visits[0].leg===null&&q.walkingTransitions===1,'origin')});
 check('unknown leg remains skipped',()=>{const q=plan(make({'S>A':1,'A>B':null}),stops('A','B'));assert(!q.complete&&q.skipped[0].node.id==='B'&&q.skipped[0].reasons.includes('unreviewed'),'unknown')});
 check('no reverse inferred',()=>{const q=plan(make({'A>S':1}),stops('A'));assert(!q.complete&&q.visits.length===0,'reverse')});
 check('Fly only initial leg',()=>{calls.length=0;const q=plan(make({'S>A':5,'A>B':4},{'S>A':1,'A>B':0}),stops('A','B'),{departureAccess:true,landings:[{areaId:'A',unlocked:true}]});assert(q.walkingTransitions===5&&q.visits[0].leg.method==='fly'&&q.visits[1].leg.method==='walk'&&calls.filter(x=>x.from!=='S').every(x=>x.landings.length===0),'fly')});
 check('unconfirmed departure never enables Fly',()=>{const q=plan(make({'S>A':5},{'S>A':0}),stops('A'),{landings:[{areaId:'A',unlocked:true}]});assert(q.walkingTransitions===5,'unknown departure')});
 check('cross-region stop rejected',()=>{let ok=false;try{plan(make({}),stops('K'))}catch{ok=true}assert(ok,'region')});
 check('nine distinct areas rejected',()=>{let ok=false;try{plan(make({}),stops('A','B','C','D','E','F','G','H','I'))}catch{ok=true}assert(ok,'bound')});
 check('bounded pair queries and all eight reachable',()=>{const edges={};for(const a of nodes)for(const b of nodes)if(a.id!==b.id)edges[a.id+'>'+b.id]=1;const q=plan(make(edges),stops('A','B','C','D','E','F','G','H'));assert(q.complete&&q.visits.length===8&&q.queries<=64,'bound')});
 const engine=A.buildFlyAreaPlanner({routes,graphApi:G,alternativesApi:R,flyApi:F});
 check('real catalog Route 8 unknown crossing stays unconfirmed',()=>{const q=M.planMultiStop({engine,originId:G.key('Unova','Route 8'),stops:[{areaId:G.key('Unova','Tubeline Bridge'),label:'Visit bridge'}]});assert(!q.complete&&q.visits.length===0,'real gate')});
 check('all five regions accept own starting-area activity',()=>{for(const region of ['Kanto','Johto','Hoenn','Sinnoh','Unova']){const id=engine.nodes.find(x=>x.region===region).id,q=M.planMultiStop({engine,originId:id,stops:[{areaId:id,label:'Check location'}]});assert(q.complete&&q.walkingTransitions===0,'region '+region)}});
 return n;
}
test('bounded multi-stop trip contracts',()=>{const routes=new Function(fs.readFileSync(path.join(__dirname,'..','v5-route-data.js'),'utf8')+'\nreturn V5Routes')();checks({M:require('../v5-multi-stop.js'),G:require('../v5-path-graph.js'),A:require('../v5-fly-area-adapter.js'),R:require('../v5-route-alternatives.js'),F:require('../v5-fly-approach.js'),routes})});
