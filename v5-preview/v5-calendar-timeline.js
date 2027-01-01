/* Calendar projection only. Nothing here grants game access or creates a notification. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5CalendarTimeline=api})(globalThis,function(){
'use strict';
const modes=['day','week','month'],H=3600000;
function civil(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function read(iso){
 if(typeof iso!=='string'||!/^\d{4}-\d\d-\d\d$/.test(iso))return null;
 const [y,m,d]=iso.split('-').map(Number);if(y<1970||y>9998)return null;
 const v=new Date(y,m-1,d);return civil(v)===iso?v:null;
}
function dayFrom(date,n){return new Date(date.getFullYear(),date.getMonth(),date.getDate()+n)}
function shift(iso,mode,delta){
 const a=read(iso);if(!a||!modes.includes(mode)||![-1,1].includes(delta))return null;
 if(mode!=='month')return civil(dayFrom(a,delta*(mode==='week'?7:1)));
 const start=new Date(a.getFullYear(),a.getMonth()+delta,1);
 return civil(dayFrom(start,Math.min(a.getDate(),new Date(start.getFullYear(),start.getMonth()+1,0).getDate())-1));
}
function period(mode,iso){
 const a=read(iso);if(!a||!modes.includes(mode))return null;
 const first=mode==='month'?new Date(a.getFullYear(),a.getMonth(),1):mode==='week'?dayFrom(a,-a.getDay()):a;
 const days=mode==='month'?new Date(first.getFullYear(),first.getMonth()+1,0).getDate():mode==='week'?7:1;
 const boundaries=Array.from({length:days+1},(_,i)=>+dayFrom(first,i)),start=boundaries[0],end=boundaries[days];
 const ticks=mode==='day'?Array.from({length:Math.ceil((end-start)/(3*H))},(_,i)=>start+i*3*H):boundaries.slice(0,-1);
 const unit=mode==='day'?79:mode==='week'?122:86;
 return {mode,iso,start,end,boundaries,ticks,width:unit*ticks.length,days};
}
function position(p,at){
 if(at<=p.start)return 0;if(at>=p.end)return p.width;
 if(p.mode==='day')return p.width*(at-p.start)/(p.end-p.start);
 const i=p.boundaries.findIndex(t=>t>at)-1;
 return p.width/p.days*(i+(at-p.boundaries[i])/(p.boundaries[i+1]-p.boundaries[i]));
}
function collect(p,items){
 const selected=items.filter(e=>Number.isFinite(e.at)&&(e.until>e.at?e.at<p.end&&e.until>p.start:e.at>=p.start&&e.at<p.end));
 const groups=[],by=new Map();
 for(const e of selected){
  if(e.grouped!==true||e.until>e.at){groups.push(e);continue}
  const k=e.kind+'|'+e.at;
  let x=by.get(k);
  if(!x){x={...e,entries:[]};by.set(k,x);groups.push(x)}
  x.entries.push(e);
 }
 return groups.sort((a,b)=>a.at-b.at||String(a.name).localeCompare(String(b.name)));
}
function place(p,items,minWidth=105,gap=4){
 const lanes=[],placed=[];
 for(const item of items){
  const anchor=position(p,item.at),last=item.until>item.at?position(p,item.until):anchor;
  const width=Math.min(p.width,Math.max(minWidth,last-anchor)),x=Math.max(0,Math.min(anchor,p.width-width));
  let row=lanes.findIndex(end=>x>=end+gap);
  if(row<0)row=lanes.length;
  lanes[row]=x+width;
  // Outputs below preserve the original date and distinguish minimum label width from a true span.
  placed.push({...item,position:{x,width,row,anchor,span:last-anchor}});
 }
 return {height:lanes.length,items:placed};
}
const dateFormats={
 shortDate:{month:'short',day:'numeric'},clock:{hour:'numeric',minute:'2-digit',hour12:true},
 dayTitle:{weekday:'short',month:'short',day:'numeric',year:'numeric'},monthTitle:{month:'long',year:'numeric'},
 tickHour:{hour:'numeric',hour12:true},dayLabel:{weekday:'long',month:'long',day:'numeric'},
 weekday:{weekday:'short'},dayNumber:{day:'numeric'}
};
// Keep the default locale and timezone fresh when the calendar draws again.
function formatScope(create=options=>new Intl.DateTimeFormat(undefined,options)){
 const formats=new Map();
 return (name,at)=>{
  if(!formats.has(name))formats.set(name,create(dateFormats[name]));
  return formats.get(name).format(at);
 };
}
function seasonal(history){
 const out=[],forum='https://forums.pokemmo.com/index.php?/topic/';
 for(const e of history){
  const start=read(e.start),end=read(e.end),claim=read(e.claimEnd);
  if(!start||!end)continue;
  const exact=e.time&&/^\d\d:\d\d$/.test(e.time)?Date.parse(e.end+'T'+e.time+':00Z'):null;
  // The release day is a date-only reference. Known end times use their recorded UTC stamp.
  const until=Number.isFinite(exact)?exact:+dayFrom(end,1),links=[[forum+e.source,'Official patch notes'],...(e.update?[[forum+e.update.source,'December 31 update']]:[]),...(e.guide?[[forum+e.guide[0],e.guide[1]]]:[])];
  out.push({kind:'seasonal',name:e.name,at:+start,until,dateOnly:true,phase:'Event window',meta:e,links});
  if(claim)out.push({kind:'seasonal',name:e.name+' · claim only',at:until,until:e.claimDateOnly?+dayFrom(claim,1):Date.parse(e.claimEnd+'T23:59:00Z'),dateOnly:e.claimDateOnly===true,phase:'Claim only',meta:e,links});
 }
 return out;
}
// Keep a previous-year edition visible only while its published window overlaps
// the current date. Date-only bounds are for drawing, not an exact expiry alarm.
function currentSeasonal(rows,now){
 if(!Number.isFinite(now))return [];
 const year=String(new Date(now).getFullYear());
 const active=new Set(rows.filter(e=>e.phase==='Event window'&&e.at<=now&&e.until>now).map(e=>e.meta));
 return rows.filter(e=>e.meta.start.slice(0,4)===year||e.at<=now&&e.until>now||e.phase==='Claim only'&&e.meta.claimDateOnly===true&&active.has(e.meta));
}
return {modes,civil,read,dayFrom,shift,period,position,collect,place,formatScope,seasonal,currentSeasonal};
});
