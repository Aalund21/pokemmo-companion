'use strict';
const test=require('node:test'),fs=require('node:fs'),path=require('node:path');
function verify({P,G,R,F,A,routes}){
 const nodes=['S','A','B','C'].map(id=>({id,region:'Unova',area:id})).concat({id:'K',region:'Kanto',area:'A'}),calls=[];
 const make=(edges,flights={})=>({nodes,plan(q){calls.push(q);const d=edges[q.from+'>'+q.to],f=flights[q.from+'>'+q.to],options=[];if(d!==undefined)options.push({status:d===null?'unknown':'available',method:'walk',walkingTransitions:d,steps:[],reasons:d===null?[{reason:'Gate unreviewed'}]:[]});if(f!==undefined&&q.departureAccess===true&&q.landings.length)options.push({status:'available',method:'fly',walkingTransitions:f,steps:[],start:nodes[1],reasons:[]});return {options}}});
 const task=(id,areaId,extras={})=>({id,areaId,label:id,duration:1,ready:0,deadline:null,required:false,...extras}),plan=(engine,activities,extra={})=>P.planTimedTrip({engine,originId:'S',activities,minutesPerTransition:2,flyMinutes:3,...extra});
 let count=0;const check=(m,fn)=>{fn();count++},assert=(x,m)=>{if(!x)throw Error(m)};
 check('time window beats input order',()=>{const q=plan(make({'S>A':1,'S>B':1,'A>B':1,'B>A':1}),[task('berry','A',{duration:5}),task('alpha','B',{deadline:4})]);assert(q.complete&&q.visits[0].id==='alpha','deadline order')});
 check('readiness waits before task',()=>{const q=plan(make({'S>A':1}),[task('ready','A',{ready:10,duration:3,deadline:13})]);assert(q.complete&&q.visits[0].wait===8&&q.finish===13,'wait')});
 check('deadline means finish not arrival',()=>{const q=plan(make({'S>A':1}),[task('late','A',{duration:3,deadline:4})]);assert(!q.complete&&q.skipped[0].reason.includes('finish exceeds'),'finish')});
 check('required activity takes priority over optional count',()=>{const q=plan(make({'S>A':1,'S>B':1,'B>C':1}),[task('required','A',{required:true}),task('optional1','B'),task('optional2','C')]);assert(q.requiredIncluded===1&&q.visits.length===1,'required')});
 check('same area repeated activities can have different time windows',()=>{const q=plan(make({'S>A':1}),[task('water','A',{deadline:4}),task('harvest','A',{ready:12,deadline:14})]);assert(q.complete&&q.visits[1].leg.minutes===0&&q.finish===13,'repeat')});
 check('Fly overhead can make walking preferable',()=>{const q=plan(make({'S>A':1},{'S>A':0}),[task('hunt','A')],{departureAccess:true,landings:[{areaId:'A',unlocked:true}]});assert(q.visits[0].leg.method==='walk','overhead')});
 check('Fly used only from initial departure',()=>{calls.length=0;const q=plan(make({'S>A':5,'A>B':2},{'S>A':0,'A>B':0}),[task('one','A'),task('two','B')],{departureAccess:true,landings:[{areaId:'A',unlocked:true}]});assert(q.complete&&q.visits[0].leg.method==='fly'&&q.visits[1].leg.method==='walk'&&calls.filter(x=>x.from==='A').every(x=>x.landings.length===0),'fly scope')});
 check('unknown route cannot be timed as reachable',()=>{const q=plan(make({'S>A':null}),[task('hunt','A')]);assert(q.skipped.length===1&&q.skipped[0].reason.includes('unreviewed'),'unknown')});
 check('origin activities have zero travel',()=>{const q=plan(make({}),[task('heal','S',{duration:5})]);assert(q.finish===5&&q.visits[0].leg.minutes===0,'origin')});
 check('reject missing manual estimate',()=>{let rejected=false;try{plan(make({}),[task('a','S')],{minutesPerTransition:null})}catch{rejected=true}assert(rejected,'estimate')});
 check('reject invalid time window',()=>{let rejected=false;try{plan(make({}),[task('a','S',{ready:5,deadline:4})])}catch{rejected=true}assert(rejected,'window')});
 check('reject cross-region activity',()=>{let rejected=false;try{plan(make({}),[task('a','K')])}catch{rejected=true}assert(rejected,'region')});
 check('duplicate activity ID rejected',()=>{let rejected=false;try{plan(make({}),[task('a','S'),task('a','S')])}catch{rejected=true}assert(rejected,'duplicate')});
 check('earliest finish breaks equal-count ties',()=>{const q=plan(make({'S>A':4,'S>B':1,'A>B':1,'B>A':1}),[task('a','A'),task('b','B')]);assert(q.visits[0].id==='b'&&q.finish===6,'finish order')});
 check('full catalog unknown Route 8 crossing stays excluded',()=>{const engine=A.buildFlyAreaPlanner({routes,graphApi:G,alternativesApi:R,flyApi:F}),id=G.key('Unova','Route 8');const q=P.planTimedTrip({engine,originId:id,activities:[task('bridge',G.key('Unova','Tubeline Bridge'),{required:true,deadline:60})],minutesPerTransition:2,flyMinutes:3});assert(q.requiredIncluded===0&&!q.complete,'real gate')});
 return count;
}
test('timed trip windows and route access contracts',()=>{const routes=new Function(fs.readFileSync(path.join(__dirname,'..','v5-route-data.js'),'utf8')+'\nreturn V5Routes')();verify({P:require('../v5-timed-trip.js'),G:require('../v5-path-graph.js'),R:require('../v5-route-alternatives.js'),F:require('../v5-fly-approach.js'),A:require('../v5-fly-area-adapter.js'),routes})});
