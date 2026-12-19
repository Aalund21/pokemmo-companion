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

// Structured, player-entered evidence. Keep moisture intervals descriptive, never derive a safe deadline.
function observation(batch,input,now=Date.now()){
 if(batch.done)throw Error('Closed batch');
 const at=int(input.at,batch.start,now),checkHours=num(input.checkHours,.25,48);
 const history=Array.isArray(batch.observations)?batch.observations:[],last=batch.observation?.at??batch.start;
 if(at<last||history.length>=300||history.some(x=>x.at===at))throw Error('Choose a new chronological check time; maximum 300 observations per batch');
 if(!['checked','watered'].includes(input.action)||!['dry','moist','wet','mixed','unknown'].includes(input.moisture))throw Error('Choose actual inspection action and observed moisture');
 const inspected=int(input.inspected,1,batch.plots);
 const row={at,checkHours,action:input.action,moisture:input.moisture,inspected,note:String(input.note??'').slice(0,200)};
 return {...batch,observation:row,observations:[...history,row]};
}
function harvest(batch,input,now=Date.now()){
 if(batch.done)throw Error('Closed batch');
 const at=int(input.at,Math.max(batch.start,batch.observation?.at??batch.start),now),actual=int(input.actual,0,10000000);
 if(!['complete','partial'].includes(input.coverage))throw Error('Choose full or partial harvest coverage');
 const harvestedPlots=int(input.harvestedPlots,0,batch.plots),lost=input.lostPlots==null||input.lostPlots===''?null:int(input.lostPlots,0,batch.plots);
 if((harvestedPlots===0&&actual>0)||(lost!==null&&harvestedPlots+lost>batch.plots)||(input.coverage==='complete'&&lost!==null&&harvestedPlots+lost!==batch.plots))throw Error('Check harvested and lost plot counts');
 return {...batch,done:at,outcome:'harvested',actual,harvestEvidence:{at,actual,harvestedPlots,lostPlots:lost,coverage:input.coverage}};
}
function seedSample(input,now=Date.now()){
 const name=String(input.name??'').trim(),id=String(input.id??'').trim();
 if(!name||name.length>80||!id||id.length>100||!Array.isArray(input.seeds)||input.seeds.length!==10)throw Error('Choose berry and all ten seed counts');
 return {id,name,at:int(input.at,1,now),crushed:int(input.crushed,1,100000),seeds:input.seeds.map(x=>int(x,0,1000000))};
}
function evidenceSummary(batches,samples){
 const by=new Map(),row=name=>{const k=String(name).trim().toLowerCase();if(!by.has(k))by.set(k,{name:String(name).trim(),batches:0,observations:0,waterings:0,completeHarvests:0,partialHarvests:0,planted:0,harvested:0,lostKnown:0,lossReportedBatches:0,seedSamples:0,crushed:0,seeds:Array(10).fill(0),waterGapSamples:0,minObservedWaterGapHours:null,maxObservedWaterGapHours:null});return by.get(k)};
 for(const b of batches||[]){
  if(typeof b?.name!=='string'||!b.name.trim())continue;const r=row(b.name);r.batches++;
  let last=null;for(const o of Array.isArray(b.observations)?b.observations:[]){
   if(!Number.isFinite(o.at)||o.at<b.start||!['checked','watered'].includes(o.action))continue;r.observations++;
   if(o.action==='watered'){r.waterings++;if(o.inspected===b.plots){if(last!==null&&o.at>last){const gap=(o.at-last)/H;r.waterGapSamples++;r.minObservedWaterGapHours=r.minObservedWaterGapHours===null?gap:Math.min(r.minObservedWaterGapHours,gap);r.maxObservedWaterGapHours=r.maxObservedWaterGapHours===null?gap:Math.max(r.maxObservedWaterGapHours,gap)}last=o.at}else last=null}
  }
  const h=b.harvestEvidence;if(!h||!Number.isSafeInteger(h.actual)||h.actual<0||!Number.isSafeInteger(b.plots)||b.plots<1)continue;
  if(h.coverage==='complete'&&h.lostPlots!==null&&Number.isSafeInteger(h.harvestedPlots)&&Number.isSafeInteger(h.lostPlots)&&h.harvestedPlots>=0&&h.lostPlots>=0&&h.harvestedPlots+h.lostPlots===b.plots){r.completeHarvests++;r.planted+=b.plots;r.harvested+=h.actual;r.lostKnown+=h.lostPlots;r.lossReportedBatches++}
  else r.partialHarvests++;
 }
 const seen=new Set();for(const s of samples||[]){if(!s||seen.has(s.id))continue;let v;try{v=seedSample(s,Number.MAX_SAFE_INTEGER)}catch{continue}seen.add(v.id);const r=row(v.name);r.seedSamples++;r.crushed+=v.crushed;v.seeds.forEach((n,i)=>r.seeds[i]+=n)}
 return [...by.values()].map(r=>({...r,yieldPerPlanted:r.planted?r.harvested/r.planted:null,seedPerBerry:r.crushed?r.seeds.map(n=>n/r.crushed):null,scope:'Personal observations only; not verified future yields or moisture deadlines'})).sort((a,b)=>a.name.localeCompare(b.name));
}
// A manual reading is a snapshot, not a prediction or a recorded watering.
const dropCodes=['0','1','2','3','4','5','flooded','mixed'];
const readingMinutes=15; // UI freshness limit, not a game mechanic.
function patchBatch(batches, key){
 return batches.find(b=>b.patchKey===key&&!b.done)||null;
}
// Loadouts contain planting choices, never batches, observations, or timer state.
const samePatchArea=(row,area)=>!!row&&!!area&&row.region===area.region&&row.location===area.location;
const patchLoadoutName=name=>typeof name==='string'?name.trim().replace(/\s+/g,' '):'';
function patchLoadoutsFor(rows,area){
 return (Array.isArray(rows)?rows:[]).filter(r=>samePatchArea(r,area)&&patchLoadoutName(r.name)&&Array.isArray(r.crops));
}
function patchLoadoutCrops(crops,beds,area,berryNames){
 const keys=new Set(beds.filter(b=>samePatchArea(b.plots?.[0],area)).map(b=>b.key)),allowed=new Set(berryNames),out=new Map();
 for(const crop of Array.isArray(crops)?crops:[])if(keys.has(crop?.key)&&allowed.has(crop.berry)&&!out.has(crop.key))out.set(crop.key,crop.berry);
 return [...out].map(([key,berry])=>({key,berry}));
}
function savePatchLoadout(rows,area,name,crops,beds,berryNames,{overwrite=false}={}){
 name=patchLoadoutName(name);
 if(!name||name.length>48||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(name))throw Error('Enter a loadout name up to 48 characters.');
 if(!area?.region||!area.location)throw Error('Choose a region and area first.');
 crops=patchLoadoutCrops(crops,beds,area,berryNames);
 if(!crops.length)throw Error('Choose at least one berry on your patch cards first.');
 rows=Array.isArray(rows)?rows:[];
 const i=rows.findIndex(r=>samePatchArea(r,area)&&patchLoadoutName(r.name).toLowerCase()===name.toLowerCase());
 if(i>=0&&!overwrite)throw Error('A loadout with that name already exists in this area.');
 if(i<0&&rows.length>=100)throw Error('You’ve reached 100 loadouts on this character. Remove one before saving another.');
 const next={region:area.region,location:area.location,name,crops};
 return i<0?[...rows,next]:rows.map((r,j)=>j===i?next:r);
}
function resolvePatchLoadout(row,area,beds,batches,berryNames){
 if(!samePatchArea(row,area))return {choices:[],active:0,missing:0};
 const eligible=patchLoadoutCrops(row.crops,beds,area,berryNames);
 const choices=eligible.filter(c=>!patchBatch(batches,c.key));
 return {choices,active:eligible.length-choices.length,missing:Math.max(0,(row.crops?.length||0)-eligible.length)};
}
// Scope a fresh history lookup to the currently rendered area. The existing
// single-patch helpers retain their ordering and validation rules.
function patchHistoryReader(keys,batches){
 const histories=new Map(keys.map(key=>[key,[]]));
 for(const batch of batches)histories.get(batch?.patchKey)?.push(batch);
 const rows=key=>histories.get(key)||[];
 const active=new Map([...histories].map(([key,history])=>[key,patchBatch(history,key)]));
 const batch=key=>active.get(key)??null;
 return {
  batch,
  summary:(beds,now)=>summarizePatchArea(beds,batch,now),
  attention:(now)=>countPatchAttention(keys,batch,now),
  lastBerry:key=>lastPatchBerry(rows(key),key),
  lastHarvest:key=>lastPatchHarvest(rows(key),key)
 };
}
const patchMature=(b,now)=>Number.isFinite(b.start)&&b.start>0&&b.start<=now&&Number.isFinite(b.growth)&&b.growth>=1&&b.growth<=168&&now>=b.start+b.growth*H;
// Counts only the selected registered patches. Maturity is modeled, never confirmed.
function patchAreaSummary(beds,batches,now=Date.now()){return summarizePatchArea(beds,key=>patchBatch(batches,key),now)}
function summarizePatchArea(beds,active,now){
 const result={patches:0,plots:0,active:0,empty:0,maturityChecks:0};
 const seen=new Set();
 for(const bed of beds){
  if(!bed?.key||seen.has(bed.key)||!Array.isArray(bed.plots)||!bed.plots.length)continue;
  seen.add(bed.key);result.patches++;result.plots+=bed.plots.length;
  const b=active(bed.key);
  if(!b){result.empty++;continue}
  result.active++;
  if(patchMature(b,now))result.maturityChecks++;
 }
 return result;
}
function lastPatchBerry(batches,key){
 if(!key)return '';
 let latest=null;
 for(const row of batches){
  if(row?.patchKey===key&&Number.isFinite(row.start)&&row.start>0&&(!latest||row.start>=latest.start))latest=row;
 }
 return typeof latest?.name==='string'?latest.name:'';
}
// The most recent explicitly harvested batch, not the most recent planting or clear action.
function lastPatchHarvest(batches,key){
 if(!key||!Array.isArray(batches))return null;
 let latest=null;
 for(const row of batches){
  if(row?.patchKey!==key||row.outcome!=='harvested'||typeof row.name!=='string'||!row.name.trim()||
     !Number.isFinite(row.start)||!Number.isFinite(row.done)||row.done<=0||row.done<row.start||
     !Number.isSafeInteger(row.actual)||row.actual<0||!Number.isSafeInteger(row.plots)||row.plots<1)continue;
  if(!latest||row.done>latest.done||(row.done===latest.done&&row.start>latest.start))latest=row;
 }
 return latest?{name:latest.name,total:latest.actual,plots:latest.plots,at:latest.done,perPlanted:latest.actual/latest.plots}:null;
}
function inspectDrops(batch,now=Date.now()){
 const reading=batch?.dropReading;
 if(!reading||!dropCodes.includes(reading.level)||!Number.isFinite(reading.at)||reading.at>now)return 'Check the drops in game.';
 if(now-reading.at>=readingMinutes*M)return 'Recheck the drops before watering.';
 if(reading.level==='mixed')return 'Check plants separately. Don’t water the whole patch at once.';
 if(reading.level==='flooded')return 'Flooded · Do not water.';
 if(reading.level==='5')return 'Full · Leave it alone.';
 if(reading.level==='0'||reading.level==='1')return 'Low · Water growing plants now.';
 return 'Leave it for now · Recheck when the drops are low.';
}
// Mutually exclusive categories from the existing advice rules, never inferred live soil state.
function patchCareState(batch,now=Date.now()){
 if(!batch||batch.done)return 'untracked';
 if(patchMature(batch,now))return 'maturity';
 const r=batch.dropReading;
 if(!r||!dropCodes.includes(r.level)||!Number.isFinite(r.at)||r.at>now||now-r.at>=readingMinutes*M)return 'check';
 if(r.level==='mixed')return 'mixed';
 if(r.level==='flooded')return 'flooded';
 if(r.level==='0'||r.level==='1')return 'low';
 return 'leave';
}
function patchAttention(keys,batches,now=Date.now()){return countPatchAttention(keys,key=>patchBatch(batches,key),now)}
function countPatchAttention(keys,active,now){
 const counts={maturity:0,check:0,mixed:0,flooded:0,low:0,leave:0,untracked:0};
 for(const key of new Set(keys.filter(Boolean)))counts[patchCareState(active(key),now)]++;
 return counts;
}
// Re-evaluate saved observations; never extrapolate moisture or confirm maturity.
function patchAdvice(batch,now=Date.now()){
 if(!batch||batch.done)return '';
 if(patchCareState(batch,now)==='maturity')return 'Check maturity in game. If ready, harvest instead of watering.';
 return (batch.dropReading?'At check: ':'')+inspectDrops(batch,now);
}
function recordDrops(batch,level,at=Date.now()){
 if(!batch?.patchKey||batch.done||!dropCodes.includes(level)||!Number.isSafeInteger(at)||at<batch.start||at<(batch.dropReading?.at??batch.start))throw Error('Choose an active patch and a valid droplet level.');
 return {...batch,dropReading:{level,at}};
}
function harvestPatch(batch,actual,at=Date.now()){
 if(!batch?.patchKey||batch.done||!Number.isSafeInteger(at)||at<Math.max(batch.start,batch.dropReading?.at??0))throw Error('Choose an active patch.');
 return {...batch,done:at,outcome:'harvested',actual:int(actual,0,10000000)};
}
return {patchLoadoutName,patchLoadoutsFor,savePatchLoadout,resolvePatchLoadout,patchCareState,patchAttention,patchAdvice,patchAreaSummary,lastPatchHarvest,lastPatchBerry,patchHistoryReader,harvestPatch,dropCodes,patchBatch,inspectDrops,recordDrops,nextVisit,inspect,rank,observation,harvest,seedSample,evidenceSummary};
})(typeof module!=='undefined'&&module.exports?require('./v5-berry-schedule.js'):V5BerrySchedule);
if(typeof module!=='undefined'&&module.exports)module.exports=V5FarmCare;
