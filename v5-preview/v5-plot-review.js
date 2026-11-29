/* Confirmed, individual farm plot observations. No inferred plant growth or moisture. */
const V5PlotReview=(function(){
'use strict';
const stages=['Unknown','Empty','Planted','Growing','Mature','Withered'],moistures=['Unknown','Dry','Moist','Wet','Flooded'];
const str=(x,n)=>{let s=String(x??'').trim();if(!s||s.length>n)throw Error('Missing or invalid plot reference');return s};
const norm=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
function plot(input){return {id:str(input.id,100),region:str(input.region,80),location:str(input.location,120),patch:str(input.patch,100),position:str(input.position,80)}}
function addPlot(plots,input){const p=plot(input);if(plots.length>=1000)throw Error('Plot limit reached');if(plots.some(x=>x.id===p.id||JSON.stringify([x.region,x.location,x.patch,x.position].map(norm))===JSON.stringify([p.region,p.location,p.patch,p.position].map(norm))))throw Error('Plot already registered');return [...plots,p]}
function observation(input,plots,now=Date.now()){
 const plotId=str(input.plotId,100),session=str(input.session,80),event=str(input.event,80),at=Number(input.at),stage=input.stage,moisture=input.moisture,berry=String(input.berry??'').trim(),cycle=str(input.cycle,80);
 if(!plots.some(p=>p.id===plotId)||!stages.includes(stage)||!moistures.includes(moisture)||!Number.isFinite(at)||at<=0||at>now||berry.length>100||input.confirmed!==true)throw Error('Confirm the plot, observation time and observed state');
 if(['Planted','Growing','Mature'].includes(stage)&&!berry)throw Error('Enter berry identity or Unknown');
 return {plotId,session,event,cycle,at,stage,moisture,berry:stage==='Empty'?'':berry,method:'Manual review'};
}
function append(rows,r){if(rows.length>=5000)throw Error('Observation limit reached');if(rows.some(x=>x.plotId===r.plotId&&x.session===r.session&&x.event===r.event))throw Error('This plot observation was already recorded');return [...rows,r]}
function harvestKey(r){return JSON.stringify([r.session,r.event])}
function linkHarvest(links,input,plots,observations,harvests){
 const plotId=str(input.plotId,100),cycle=str(input.cycle,80),key=str(input.harvestKey,200),p=plots.find(x=>x.id===plotId),h=harvests.find(x=>harvestKey(x)===key);
 if(!p||!h||norm(p.region)!==norm(h.region)||norm(p.location)!==norm(h.location)||input.confirmed!==true)throw Error('Confirm a matching plot and harvest notification at the same location');
 const o=observations.filter(x=>x.plotId===plotId&&x.cycle===cycle&&x.at<=h.at&&['Planted','Growing','Mature'].includes(x.stage)&&norm(x.berry)===norm(h.berry));
 if(!o.length)throw Error('Record this berry and planting cycle before linking its harvest');
 if(links.some(x=>x.harvestKey===key||x.plotId===plotId&&x.cycle===cycle))throw Error('Harvest or plot cycle already linked');
 return [...links,{plotId,cycle,harvestKey:key}];
}
function summary(plots,observations,links,harvests){
 const latest=new Map();for(const x of observations){const old=latest.get(x.plotId);if(!old||x.at>=old.at)latest.set(x.plotId,x)}
 const counts=Object.fromEntries(stages.map(x=>[x,0])),by=new Map(),valid=[];
 for(const p of plots)counts[latest.get(p.id)?.stage||'Unknown']++;
 for(const l of links){const p=plots.find(x=>x.id===l.plotId),h=harvests.find(x=>harvestKey(x)===l.harvestKey);if(!p||!h)continue;const evidence=observations.some(x=>x.plotId===p.id&&x.cycle===l.cycle&&x.at<=h.at&&['Planted','Growing','Mature'].includes(x.stage)&&norm(x.berry)===norm(h.berry));if(!evidence||norm(p.region)!==norm(h.region)||norm(p.location)!==norm(h.location))continue;const key=norm(h.berry),r=by.get(key)||{berry:h.berry,cycles:0,total:0,min:h.quantity,max:h.quantity};r.cycles++;r.total+=h.quantity;r.min=Math.min(r.min,h.quantity);r.max=Math.max(r.max,h.quantity);by.set(key,r);valid.push(l)}
 return {counts,latest,linked:valid.length,unresolved:links.length-valid.length,yields:[...by.values()].map(r=>({...r,average:r.total/r.cycles}))};
}
return {stages,moistures,addPlot,observation,append,harvestKey,linkHarvest,summary};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5PlotReview;
