/* v5 weekly farm availability planner; local time, no automatic game access. */
const V5BerrySchedule=(function berrySchedule(){
'use strict';
const MIN=60000,H=60*MIN,DAY=24*H,days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const number=(x,min,max)=>{if(x===''||x===null||x===undefined||!Number.isFinite(+x)||+x<min||+x>max)throw Error('Invalid numeric input');return +x};
function clock(s){let m=/^(\d{2}):(\d{2})$/.exec(s);if(!m||+m[1]>24||+m[2]>59||(+m[1]===24&&+m[2]!==0))throw Error('Use HH:MM in 24-hour time');return +m[1]*60+ +m[2]}
function availability(fields){if(!Array.isArray(fields)||fields.length!==7)throw Error('Enter seven days');const week=Array.from({length:7},()=>[]);fields.forEach((raw,d)=>{if(typeof raw!=='string'||raw.length>300)throw Error('Invalid schedule');for(const part of raw.split(',').map(s=>s.trim()).filter(Boolean)){let a=part.split('-').map(x=>x.trim());if(a.length!==2)throw Error(days[d]+': use HH:MM-HH:MM');let lo=clock(a[0]),hi=clock(a[1]);if(lo===1440||lo===hi)throw Error(days[d]+': invalid interval; use 00:00-24:00 for all day');if(hi>lo)week[d].push([lo,hi]);else{week[d].push([lo,1440]);if(hi)week[(d+1)%7].push([0,hi])}}});return week}
function active(t,w){const d=new Date(t),m=d.getHours()*60+d.getMinutes();return w[d.getDay()].some(([a,b])=>m>=a&&m<b)}
function windows(raw,growth){if(typeof raw!=='string'||raw.length>160)throw Error('Invalid watering windows');let a=raw.split(',').map(x=>x.trim()).filter(Boolean).map(s=>{let m=/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(s);if(!m)throw Error('Use hours after planting, e.g. 8-12');let l=number(m[1],0,growth),h=number(m[2],0,growth);if(l>h||h>=growth)throw Error('Watering windows must end before maturity');return [l,h]});if(a.length>10||a.some((x,i)=>i&&x[0]<=a[i-1][1]))throw Error('Use up to ten ordered, nonoverlapping windows');return a}
const presets={
 short:{name:'16h seed berries — immediate water',growth:16,water:'8-12',initial:true,maxGap:12,wilt:8},
 leppa:{name:'20h Leppa — immediate water',growth:20,water:'8-12',initial:true,maxGap:12,wilt:8},
 shortDelayed:{name:'16h seed berries — delayed water',growth:16,water:'4-7',initial:false,maxGap:12,wilt:8},
 leppaDelayed:{name:'20h Leppa — delayed water',growth:20,water:'4-7,12-18',initial:false,maxGap:12,wilt:8},
 long:{name:'44h Lum / Sitrus / selected EV berries',growth:44,water:'10-12,22-24,32-36',initial:true,maxGap:14,wilt:8}
};
function visitDurations(duration=10,durations=null){const d=number(duration,1,120);return Object.fromEntries(['plant','water','harvest'].map(k=>[k,number(durations?.[k]??d,1,120)]))}
function taskMinutes(task,fallback=15){return Number.isFinite(task?.minutes)&&task.minutes>=1&&task.minutes<=120?task.minutes:number(fallback,1,120)}
function reservedTasks(tasks,{start,end,fallback=15,farmingOnly=true}){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!Array.isArray(tasks))throw Error('Invalid calendar reservation window');
 return tasks.filter(t=>!t.done&&(!farmingOnly||t.cat==='Farming')&&Number.isFinite(t.at)&&t.at>0&&t.at<end).map(t=>({id:t.id,name:t.name,start:t.at,end:t.at+taskMinutes(t,fallback)*MIN})).filter(t=>t.end>start);
}
function visitTasks(choice,berry){
 if(typeof berry!=='string'||!berry.trim()||berry.length>80||!choice||!Array.isArray(choice.water))throw Error('Invalid farming plan');
 const d=visitDurations(10,choice.durations),rows=[{name:'Plant'+(choice.initial?' / check water ':' ')+berry,at:choice.plant,minutes:d.plant},...choice.water.map(at=>({name:'Check moisture / water '+berry,at,minutes:d.water})),{name:'Harvest '+berry,at:choice.harvest,minutes:d.harvest}];
 if(rows.some((x,i)=>!Number.isFinite(x.at)||x.at<=0||i&&x.at<rows[i-1].at+rows[i-1].minutes*MIN))throw Error('Invalid or overlapping farm visits');
 return rows;
}
function planSignature(choice,berry){return JSON.stringify(visitTasks(choice,berry))}
function conflicts(visits,blocks){return visits.some(v=>blocks.some(b=>v.at<b.end&&v.at+v.minutes*MIN>b.start))}
function plan({week,start,horizon=7,duration=10,durations=null,buffer=30,growth,water,initial,maxGap,wilt,limit=8,order='delay',blocked=[]}){
 const w=availability(week);start=number(start,1,8640000000000000);horizon=number(horizon,1,7);const d=visitDurations(duration,durations);buffer=number(buffer,0,120);growth=number(growth,1,168);maxGap=number(maxGap,1,48);wilt=number(wilt,.25,24);limit=number(limit,1,30);if(!['delay','completion'].includes(order))throw Error('Invalid schedule ordering');if(typeof initial!=='boolean')throw Error('Choose whether to water at planting');
 if(!Array.isArray(blocked)||blocked.length>2000||blocked.some(x=>!Array.isArray(x)||x.length!==2||!x.every(Number.isFinite)||x[0]>=x[1]))throw Error('Invalid reserved visit intervals');
 const reserved=[];for(const [a,b] of blocked.slice().sort((a,b)=>a[0]-b[0])){let last=reserved[reserved.length-1];if(last&&a<=last[1])last[1]=Math.max(last[1],b);else reserved.push([a,b])}
 let stages=windows(water,growth);if(!initial&&!stages.length)throw Error('Delayed watering requires at least one window');
 const step=15*MIN,earliest=Math.ceil(start/step)*step,end=start+horizon*DAY,latest=end+(growth+wilt)*H;
 // A whole farm visit must be available, including every minute through completion. Local wall time handles DST and overnight shifts.
 function makeSlots(duration){const slots=[];let blockIndex=0;for(let t=earliest;t<=latest;t+=step){while(blockIndex<reserved.length&&reserved[blockIndex][1]<=t)blockIndex++;if(blockIndex<reserved.length&&reserved[blockIndex][0]<t+duration*MIN)continue;let valid=true;for(let m=0;m<Math.ceil(duration);m++)if(!active(t+m*MIN,w)){valid=false;break}if(valid)slots.push(t)}return slots}
 const plantSlots=makeSlots(d.plant),waterSlots=makeSlots(d.water),harvestSlots=makeSlots(d.harvest);
 const lower=(slots,x)=>{let l=0,r=slots.length;while(l<r){let m=(l+r)>>1;if(slots[m]<x)l=m+1;else r=m}return l};
 function between(slots,a,b){return slots.slice(lower(slots,a),lower(slots,b+1))}
 const results=[],counts={plantingSlots:0,waterFailed:0,harvestFailed:0};
 for(const plant of plantSlots){if(plant>end)break;counts.plantingSlots++;let mature=plant+growth*H,deadline=mature+wilt*H,waterStates=[{last:plant,steps:[],margin:Infinity}];
 for(let i=0;i<stages.length;i++){let [lo,hi]=stages[i],next=new Map();for(const t of between(waterSlots,plant+lo*H,plant+hi*H-buffer*MIN-d.water*MIN)){for(const s of waterStates){if(t<s.last+(i===0?d.plant:d.water)*MIN)continue;let gap=t+d.water*MIN-s.last;if((initial||i>0)&&gap>maxGap*H-buffer*MIN)continue;let margin=Math.min(s.margin,plant+hi*H-t-d.water*MIN,(initial||i>0)?maxGap*H-gap:Infinity);let old=next.get(t);if(!old||margin>old.margin)next.set(t,{last:t,steps:[...s.steps,t],margin})}}
 waterStates=[...next.values()];if(!waterStates.length)break}
 waterStates=waterStates.filter(s=>mature-s.last<=maxGap*H-buffer*MIN);if(!waterStates.length){counts.waterFailed++;continue}
 let harvest=between(harvestSlots,Math.max(mature,plant+d.plant*MIN),deadline-buffer*MIN-d.harvest*MIN)[0];if(harvest===undefined){counts.harvestFailed++;continue}
 waterStates.sort((a,b)=>b.margin-a.margin||a.last-b.last);let best=waterStates[0],margin=Math.min(best.margin,deadline-harvest-d.harvest*MIN,maxGap*H-(mature-best.last));
 results.push({plant,mature,harvest,deadline,water:best.steps,initial,marginMinutes:Math.floor(margin/MIN),harvestDelayMinutes:Math.round((harvest-mature)/MIN),visits:2+best.steps.length,durations:{...d},activeMinutes:d.plant+best.steps.length*d.water+d.harvest});}
 // Prefer earlier harvest relative to maturity, then an earlier planting date. Return distinct sessions (at least 1h apart).
 results.sort((a,b)=>order==='completion'?a.harvest-b.harvest||a.plant-b.plant||b.marginMinutes-a.marginMinutes:a.harvestDelayMinutes-b.harvestDelayMinutes||a.plant-b.plant||b.marginMinutes-a.marginMinutes);const choices=[];for(const r of results){if(choices.every(s=>Math.abs(s.plant-r.plant)>=H))choices.push(r);if(choices.length>=limit)break}
 return {choices,counts,feasible:results.length};
}
function compare(settings){return Object.entries(presets).map(([id,p])=>{let r=plan({...settings,...p,limit:1});return {id,name:p.name,growth:p.growth,feasible:r.feasible,best:r.choices[0]||null}}).sort((a,b)=>Number(!!b.best)-Number(!!a.best)||(a.best&&b.best?(a.best.harvestDelayMinutes-b.best.harvestDelayMinutes||a.best.visits-b.best.visits||a.best.plant-b.best.plant||b.best.marginMinutes-a.best.marginMinutes):0));}
function calendarReservations(events,{start,end,fallback=15}){
 if(!Array.isArray(events)||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)throw Error('Invalid calendar window');
 const rows=events.filter(e=>!e.done&&['Watering','Harvest','Tasks'].includes(e.cat)&&Number.isFinite(e.at)&&e.at>0&&e.at<end).map(e=>({id:e.id,name:e.name,start:e.at,end:e.at+taskMinutes(e,fallback)*MIN})).filter(e=>e.end>start).sort((a,b)=>a.start-b.start||a.end-b.end);
 if(rows.length>2000)throw Error('Too many scheduled appointments; shorten the search');return rows;
}
return {calendarReservations,availability,active,windows,plan,compare,presets,days,visitDurations,taskMinutes,reservedTasks,visitTasks,planSignature,conflicts};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BerrySchedule;
