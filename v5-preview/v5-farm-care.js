/* Local farm care estimates and schedule-adjusted one-batch profitability. */
const V5FarmCare=(function farmCare(A){
'use strict';
const M=60000,H=3600000;
function num(x,min,max){if(x===''||x==null||!Number.isFinite(+x)||+x<min||+x>max)throw Error('Invalid number');return +x}
function int(x,min,max){let v=num(x,min,max);if(!Number.isInteger(v))throw Error('Whole number required');return v}
function nextVisit(week,from,until,duration=10,buffer=30){const w=A.availability(week);duration=int(duration,1,120);buffer=int(buffer,0,120);if(!Number.isFinite(from)||!Number.isFinite(until)||until-from>14*24*H)throw Error('Invalid visit interval');for(let t=Math.ceil(from/(15*M))*15*M;t+duration*M<=until-buffer*M;t+=15*M){let ok=true;for(let m=0;m<duration;m++)if(!A.active(t+m*M,w)){ok=false;break}if(ok)return t}return null}
function inspect(batch,settings,now=Date.now()){
 const start=num(batch.start,1,now),growth=num(batch.growth,1,168),wilt=num(batch.wilt,.25,24),durations=A.visitDurations(settings.duration??10,settings.durations),buffer=int(settings.buffer??30,0,120),mature=start+growth*H,limit=mature+wilt*H;
 if(batch.done)return {state:'Closed',mature,limit,deadline:null,next:null,reason:'Recorded outcome; no more reminders'};
 const visit=(a,b,kind)=>nextVisit(settings.week,a,b,durations[kind],buffer);
 if(now>=limit)return {state:'Past estimated harvest limit',mature,limit,deadline:limit,next:null,reason:'Inspect in game; actual loss is not confirmed'};
 if(now>=mature){const next=visit(now,limit,'harvest');return {state:next===null?'Harvest at risk':'Harvest due',mature,limit,deadline:limit,next,reason:next===null?'No full visit fits before the modeled limit':'Harvest promptly; yield may already be declining'};}
 let o=batch.observation;
 if(!o)return {state:'Moisture unverified',mature,limit,deadline:null,next:null,reason:'Inspect soil and record a new check deadline'};
 const at=num(o.at,start,now),hours=num(o.checkHours,.25,48),checkBy=at+hours*H,deadline=Math.min(mature,checkBy);
 if(checkBy>=mature){const next=visit(mature,limit,'harvest');return {state:next===null?'Harvest at risk':'Growing — harvest planned',mature,limit,deadline:limit,next,reason:'Based on your observed check interval, no further check scheduled before maturity; verify in game'};}
 if(now>=deadline)return {state:'Check overdue',mature,limit,deadline,next:null,reason:'Inspect moisture now; actual condition is unknown'};
 const next=visit(now,deadline,'water');return {state:next===null?'Watering at risk':deadline-now<=buffer*M+durations.water*M?'Check urgently':'Growing — check planned',mature,limit,deadline,next,reason:next===null?'No available full visit fits before the check deadline':'User-entered inspection deadline; check moisture before watering'};
}
function rank(candidates,settings,now=Date.now()){
 if(!Array.isArray(candidates)||candidates.length>20)throw Error('Maximum 20 crop estimates');const rows=[],plans=new Map();
 for(const c of candidates){if(!A.presets[c.strategy]||typeof c.name!=='string'||!c.name.trim())throw Error('Choose a supported timing strategy and name');const plots=int(c.plots,1,100000),low=num(c.low,0,100),expected=num(c.expected,low,100),price=num(c.price,0,1e9),seedCost=num(c.seedCost,0,1e9),fee=num(c.fee,0,100),other=num(c.other,0,1e9);let r=plans.get(c.strategy);if(!r){const cfg={...settings,...A.presets[c.strategy],start:now,limit:1,order:'completion'};r=A.plan(cfg);plans.set(c.strategy,r)}const best=r.choices[0]||null;
 const net=y=>plots*(y*price*(1-fee/100)-seedCost)-other;
 const hours=best?(best.harvest+best.durations.harvest*M-now)/H:null;
 rows.push({name:c.name,strategy:c.strategy,plots,expectedNet:net(expected),lowNet:net(low),feasible:r.feasible,best:best?{...best,water:[...best.water],durations:{...best.durations}}:null,perDay:hours>0?net(expected)*24/hours:null,elapsedHours:hours});}
 return rows.sort((a,b)=>Number(!!b.best)-Number(!!a.best)||(a.best&&b.best?b.perDay-a.perDay||b.lowNet-a.lowNet||a.best.visits-b.best.visits:0));
}
return {nextVisit,inspect,rank};
})(typeof module!=='undefined'&&module.exports?require('./v5-berry-schedule.js'):V5BerrySchedule);
if(typeof module!=='undefined'&&module.exports)module.exports=V5FarmCare;
