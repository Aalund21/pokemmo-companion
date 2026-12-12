/* Explicit personal gameplay evidence, integrated with existing local trackers. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PersonalEvents=a})(globalThis,function(){
'use strict';
const H=3600000;
function timestamp(v,now){const t=typeof v==='number'?v:Date.parse(v);if(!Number.isFinite(t)||t<=0||t>now)throw Error('Enter the actual past or present event time');return t}
function required(v,max){const s=String(v??'').trim();if(!s||s.length>max)throw Error('Enter a valid label');return s}
function number(v,min,max,whole=false){if(v===''||v==null||!Number.isFinite(+v)||+v<min||+v>max||whole&&!Number.isInteger(+v))throw Error('Invalid numeric value');return +v}
function dex(existing,history,names,input,now=Date.now()){
 if(input.confirmed!==true||!['catch','evolution','seen'].includes(input.kind))throw Error('Confirm personal observation');
 const species=number(input.species,1,Math.min(649,names.length),true),at=timestamp(input.at,now);
 if(typeof names[species-1]!=='string')throw Error('Unknown species');
 if(input.ot===true&&input.kind==='seen')throw Error('A sighting does not prove original-trainer ownership');
 const event={species,kind:input.kind,at,ot:input.ot===true,shiny:input.shiny===true,alpha:input.alpha===true,source:'reviewed personal observation'};
 const previous=history.find(e=>e.species===species&&e.kind===event.kind&&e.at===at);
 if(previous){if(['ot','shiny','alpha'].some(k=>previous[k]!==event[k]))throw Error('Conflicting duplicate; review the existing entry');return {dex:existing,history,applied:false}}
 if(history.length>=2000)throw Error('History limit reached');
 const flags={...existing[species],seen:true};for(const k of ['ot','shiny','alpha'])if(event[k])flags[k]=true;
 return {dex:{...existing,[species]:flags},history:[...history,event],applied:true};
}
function farm(batches,history,catalog,input,now=Date.now()){
 if(input.confirmed!==true||!['plant','water','inspect','harvest','loss'].includes(input.kind))throw Error('Confirm the actual action');
 const at=timestamp(input.at,now),kind=input.kind;
 let batch,updated,rows=batches;
 if(kind==='plant'){
  const berry=catalog.find(b=>b.name===input.berry);if(!berry)throw Error('Select a catalog berry');
  const location=required(input.location,120),plots=number(input.plots,1,100000,true),id=required(input.newId,120);
  if(batches.some(b=>b.name===berry.name&&b.location===location&&b.start===at&&b.plots===plots))return {batches,history,applied:false};
  if(batches.some(b=>!b.done&&String(b.location).trim().toLowerCase()===location.toLowerCase()))throw Error('An active batch already uses this location; select a distinct bed or existing batch');
  if(batches.some(b=>b.id===id))throw Error('Duplicate batch ID');
  batch={id,name:berry.name,location,plots,start:at,growth:number(berry.hours,1,168),wilt:8,observation:null,done:0,timingSource:'catalog estimate; growth/wilt verified only where documented'};
  updated=batch;rows=[...batches,batch];
 }else{
  batch=batches.find(b=>b.id===input.id);if(!batch)throw Error('Select an existing batch');
  const previous=history.find(e=>e.batchId===batch.id&&e.kind===kind&&e.at===at);
  if(previous){
   if(kind==='harvest'&&previous.quantity!==number(input.quantity,0,1000000000,true))throw Error('Conflicting harvest quantity; review the existing action');
   if((kind==='water'||kind==='inspect')&&previous.checkHours!==number(input.checkHours,.25,48))throw Error('Conflicting inspection deadline; review the existing action');
   return {batches,history,applied:false};
  }
  if(batch.done)throw Error('Batch already closed');
  if(at<batch.start||at<(batch.observation?.at||batch.start)||history.some(e=>e.batchId===batch.id&&e.at>at))throw Error('Action precedes the latest known batch observation');
  updated={...batch};
  if(kind==='water'||kind==='inspect'){
   const checkHours=number(input.checkHours,.25,48);
   updated.observation={at,checkHours,note:kind==='water'?'Reviewed watering; moisture not inferred':'Reviewed inspection; moisture not inferred'};
  }else{
   if(kind==='harvest'){updated.actual=number(input.quantity,0,1000000000,true);updated.outcome='harvested'}else updated.outcome='confirmed loss';
   updated.done=at;
  }
  rows=batches.map(b=>b.id===batch.id?updated:b);
 }
 if(history.length>=2000)throw Error('History limit reached');
 const event={kind,batchId:batch.id,at,source:'reviewed personal action'};if(kind==='harvest')event.quantity=updated.actual;if(kind==='water'||kind==='inspect')event.checkHours=updated.observation.checkHours;
 return {batches:rows,history:[...history,event],applied:true};
}
function maturityReminders(batches,now=Date.now()){
 return batches.filter(b=>!b.done&&Number.isFinite(b.start)&&Number.isFinite(b.growth)&&b.growth>0&&b.start<=now).map(b=>({id:'reviewed-maturity:'+b.id+':'+b.start,at:b.start+b.growth*H,name:'Inspect maturity: '+b.name+' · '+(b.location||b.plots+' plots'),cat:'Harvest'})).filter(e=>e.at>=now);
}
return {dex,farm,maturityReminders};
});
