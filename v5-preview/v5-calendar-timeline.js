/* Calendar layout and read-only projections; no game client or notification access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5CalendarTimeline=api})(globalThis,function(){
'use strict';
const MIN=60000, HOUR=144, MIN_HEIGHT=84;
const categories=['World events','Rematches','Raids','Farming','Rotations','Personal'];
const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function date(k){if(typeof k!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(k))return null;const [y,m,d]=k.split('-').map(Number),v=new Date(y,m-1,d);return key(v)===k?v:null}
function shift(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n)}
function week(d){const start=shift(d,-d.getDay());return Array.from({length:7},(_,i)=>shift(start,i))}
function valid(t){return Number.isFinite(t)&&t>0}
function project(schedules,reports,feed,now=Date.now()){
 const out=[],unknown=[];
 for(const s of schedules||[]){
  if(!valid(s.at)||typeof s.name!=='string')continue;
  const cat=s.cat==='World reports'&&String(s.id).startsWith('rotation:')?'Rotations':s.cat==='Battles'?'Rematches':s.cat==='Raids'||s.cat==='Tasks'&&['Raid','Raids'].includes(s.taskCategory)?'Raids':['Watering','Harvest'].includes(s.cat)||s.cat==='Tasks'&&s.taskCategory==='Farming'?'Farming':'Personal';
  const minutes=s.cat==='Tasks'&&Number.isFinite(s.minutes)&&s.minutes>=1&&s.minutes<=120?s.minutes:null;
  out.push({id:'schedule:'+s.id,title:s.name,category:cat,start:s.at,end:minutes?s.at+minutes*MIN:null,target:s.at,label:s.cat==='Tasks'?'Starts':cat==='Farming'?'Due':cat==='Personal'?'Reset':cat==='Rotations'?'Recheck rotation':'Check eligibility',link:s.cat==='Tasks'?'Dashboard|To-do':cat==='Farming'?'Workshop|Farming':cat==='Rotations'?'Adventure|Rotating encounters':cat==='Raids'&&String(s.id).startsWith('reviewed-raid:')?'Dashboard|Reviewed events':'Dashboard|Timers'});
 }
 for(const r of reports||[]){
  if(!['Alpha','Swarm','Phenomenon'].includes(r.kind)||r.endedAt||r.completedAt||!valid(r.observedAt)||r.observedAt>now)continue;
  const title=r.kind+' · '+r.label,meta=[r.region,r.area].filter(Boolean).join(' · ');
  if(!valid(r.spawnAt)||!valid(r.expiresAt)||r.expiresAt<=r.spawnAt){unknown.push({title,meta,category:'World events',reason:'Local sighting · expiry unknown',link:'Dashboard|Reviewed events'});continue}
  out.push({id:'local:'+r.id,title,meta,category:'World events',start:r.spawnAt,end:r.expiresAt,target:r.expiresAt,label:'Estimated expiry',link:'Dashboard|Reviewed events'});
 }
 for(const r of feed||[]){
  if(!r||!valid(r.observedAt)||r.observedAt>now||!['alpha','swarm','rotation'].includes(r.kind))continue;
  const category=r.kind==='rotation'?'Rotations':'World events',title=r.title,meta=r.kind==='rotation'?'Reported next rotation':[r.region,r.area].filter(Boolean).join(' · ');
  if(!valid(r.expiresAt)||r.expiresAt<=r.observedAt){unknown.push({title,meta,category,reason:'Community report · expiry unknown',link:'World|Sightings'});continue}
  // Discord message time is not a known spawn time. Plot only the reported expiry instant.
  out.push({id:'discord:'+r.id,title,meta,category,start:r.expiresAt,end:null,target:r.expiresAt,label:r.kind==='rotation'?'Reported rotation':'Reported expiry',link:'World|Sightings'});
 }
 const unique=new Map();for(const e of out){if(!unique.has(e.id))unique.set(e.id,e)}
 return {events:[...unique.values()].sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id)),unknown};
}
function onDay(events,d){const lo=+d,hi=+shift(d,1);return events.filter(e=>valid(e.start)&&e.start<hi&&(valid(e.end)&&e.end>e.start?e.end>lo:e.start>=lo))}
function elapsedLabel(e){return e.label==='Starts'?'Started / scheduled time reached':e.label.includes('expiry')?'Estimated window elapsed':e.label==='Reported rotation'?'Reported rotation time reached':e.label==='Recheck rotation'?'Recheck rotation in game':e.label==='Due'?'Due · check in game':'Time reached · check eligibility in game'}
function layout(events,d){
 const lo=+d,hi=+shift(d,1),total=(hi-lo)/MIN,height=total/60*HOUR;
 const rows=onDay(events,d).map(e=>{
  const start=Math.max(lo,e.start),end=valid(e.end)&&e.end>e.start?Math.min(hi,e.end):start;
  const anchor=(start-lo)/MIN/60*HOUR,actualHeight=(end-start)/MIN/60*HOUR;
  const size=Math.max(MIN_HEIGHT,actualHeight-2),top=Math.min(anchor,Math.max(0,height-size));
  return {...e,top,height:size,anchor,visualEnd:top+size};
 }).sort((a,b)=>a.top-b.top||a.start-b.start||a.id.localeCompare(b.id));
 // Interval partitioning using visual extents, so even instantaneous, nearby markers never cover one another.
 let group=[],ends=[],groupEnd=-Infinity;
 function finish(){for(const r of group)r.columns=ends.length;group=[];ends=[];groupEnd=-Infinity}
 for(const r of rows){if(r.top>=groupEnd)finish();let lane=ends.findIndex(t=>t<=r.top);if(lane<0)lane=ends.length;ends[lane]=r.visualEnd;r.lane=lane;group.push(r);groupEnd=Math.max(groupEnd,r.visualEnd)}
 finish();
 return {height,total,rows,columns:Math.max(1,...rows.map(r=>r.columns))};
}
// Calendar export is generated locally from the same projected records shown on screen.
// Point events are transparent zero-duration reminders, never artificial busy intervals.
function calendarFile(events,{now=Date.now(),owner='',lead=10}={}){
 const fmt=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const clean=v=>String(v??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[,;]/g,ch=>'\\'+ch).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'');
 const encoder=new TextEncoder(),fold=line=>{const rows=[];let part='',bytes=0;for(const ch of line){const n=encoder.encode(ch).length;if(bytes+n>75){rows.push(part);part=' ';bytes=1}part+=ch;bytes+=n}rows.push(part);return rows.join('\r\n')};
 const leadMinutes=Number.isInteger(lead)&&lead>=0&&lead<=1440?lead:10,lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PokeMMO Companion//Calendar Timeline//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'],seen=new Set();
 for(const e of events||[]){
  if(typeof e.id!=='string'||seen.has(e.id)||!valid(e.target)||e.target<=now||!valid(e.start))continue;
  seen.add(e.id);
  const interval=valid(e.end)&&e.end>e.start&&e.start>=now,at=interval?e.start:e.target;
  const uid=encodeURIComponent(JSON.stringify([String(owner),e.id]))+'@pokemmo-companion.local';
  const summary=String(e.title??'Activity')+' · '+String(e.label??'Reminder');
  lines.push('BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+fmt(now),'DTSTART:'+fmt(at));
  if(interval)lines.push('DTEND:'+fmt(e.end));
  else lines.push('TRANSP:TRANSPARENT');
  lines.push('SUMMARY:'+clean(summary),'DESCRIPTION:'+clean([e.category,e.meta,'Companion estimate or personal plan; verify game eligibility.'].filter(Boolean).join(' · ')),'CATEGORIES:'+clean(e.category),'BEGIN:VALARM','TRIGGER:'+(leadMinutes&&at-now>=leadMinutes*MIN?'-PT'+leadMinutes+'M':'PT0M'),'ACTION:DISPLAY','DESCRIPTION:'+clean(summary),'END:VALARM','END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 return lines.map(fold).join('\r\n')+'\r\n';
}
return {categories,key,date,shift,week,project,onDay,layout,elapsedLabel,calendarFile,HOUR,MIN_HEIGHT};
});
(function(){
'use strict';
if(typeof document==='undefined'||typeof renderers==='undefined')return;
const C=V5CalendarTimeline,original=renderers.Calendar;
const colors={'World events':'#f2a46e',Rematches:'#84b7ff',Raids:'#e4b5ff',Farming:'#88d3a4',Rotations:'#b49aef',Personal:'#e7c56a'};
const ui=()=>V().ui.calendarTimelineV5??={mode:'day',day:null,hidden:[]};
const time=t=>new Date(t).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
const dayLabel=d=>d.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric',year:'numeric'});
const attr=(x)=>esc(String(x??''));
let viewport=null;
const css='<style>.v5cal{min-width:0;max-width:100%;overflow:hidden}.v5cal-controls{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.v5cal-date{font-size:1.1rem;font-weight:700;flex:1;text-align:center}.v5cal-weekstrip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:10px 0}.v5cal-weekstrip button{padding:6px 2px;min-width:0;line-height:1.35}.v5cal-weekstrip small{display:block}.v5cal-filters{display:flex;gap:8px 12px;flex-wrap:wrap;font-size:.83rem;margin:10px 0}.v5cal-filters label{display:flex;align-items:center;gap:5px}.v5cal-filters input{width:auto;margin:0}.v5cal-scroll{max-width:100%;max-height:620px;overflow:auto;border:1px solid #52607888;border-radius:8px;overscroll-behavior:contain}.v5cal-grid{display:grid;position:relative;min-width:100%;align-items:start}.v5cal-head{position:sticky;top:0;z-index:5;padding:8px;text-align:center;background:var(--card,#263245);color:#f4f7fc;border-bottom:1px solid #52607888;min-height:38px}.v5cal-axis,.v5cal-lane{position:relative;background:repeating-linear-gradient(to bottom,transparent 0,transparent 71px,#7e90ab22 71px,#7e90ab22 72px,transparent 72px,transparent 143px,#7e90ab55 143px,#7e90ab55 144px)}.v5cal-axis{position:sticky;left:0;z-index:4;background-color:var(--card,#263245);color:#f4f7fc}.v5cal-hour{position:absolute;left:4px;font-size:10px;white-space:nowrap}.v5cal-lane{border-left:1px solid #7e90ab44}.v5cal-event{position:absolute;text-align:left!important;display:block!important;white-space:normal!important;overflow-wrap:anywhere;overflow:auto;padding:6px!important;border:1px solid #50637b!important;border-left:4px solid var(--event-color)!important;border-radius:6px!important;background:#223044!important;color:#f4f7fc!important;line-height:1.23!important;font-size:12px!important;min-width:0!important;margin:0!important}.v5cal-event b,.v5cal-event small{display:block}.v5cal-event small{font-size:10px;color:#ccd7e8;margin-top:3px}.v5cal-event .countdown{color:var(--event-color);font-size:11px;font-weight:700;white-space:nowrap}.v5cal-now{position:absolute;left:0;right:0;height:1px;background:#ff8585;z-index:3;pointer-events:none}.v5cal-now[hidden]{display:none}.v5cal-now span{position:absolute;right:4px;top:-16px;font-size:10px;color:#ffaaaa;background:#223044;padding:1px 4px;border-radius:3px}.v5cal-anchor{position:absolute;left:0;width:8px;height:2px;background:var(--event-color);pointer-events:none}.v5cal-month{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.v5cal-month button{min-width:0;padding:6px 2px;min-height:50px}.v5cal-month button small{display:block}.v5cal-note{font-size:.8rem}.v5cal-point{border-top:2px dotted var(--event-color)!important}.v5cal-event:focus-visible{outline:2px solid white;outline-offset:-3px}</style>';
function current(){const u=ui();return C.date(u.day)||C.date(V().ui.day)||new Date(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())}
function data(now){
 const records=V().activity||{},acts=new Map(activities().map(a=>[a.id,a]));
 const taskCategories=new Map(V().tasks.map(t=>['task:'+t.id,t.cat]));
 const schedules=schedules41(now).map(s=>({...s,taskCategory:taskCategories.get(s.id)})).filter(s=>{if(!String(s.id).startsWith('act:'))return true;const suffix=':'+s.at,id=String(s.id);const a=id.endsWith(suffix)?acts.get(id.slice(4,-suffix.length)):null;return !!a&&(!!records[a.id]?.last||!!records[a.id]?.override||['fixed','monthly'].includes(a.mode)&&a.id!=='raid'&&a.id!=='eventraid'&&a.id!=='legend')});
 return C.project(schedules,V().drafts.eventHubV5?.reports||[],typeof rootCalendarReports==='function'?rootCalendarReports():[],now);
}
globalThis.v5CalendarAlertRecords=now=>data(now).events.filter(e=>String(e.id).startsWith('schedule:'));
function button(action,value,label,active=false){return '<button type="button" data-cal-action="'+action+'" data-cal-value="'+attr(value)+'"'+(active?' class="active" aria-pressed="true"':'')+'>'+esc(label)+'</button>'}
function timer(e){if(e.target<=Date.now())return esc(C.elapsedLabel(e));const prefix=e.label==='Check eligibility'?'CD ':e.label==='Starts'?'Starts in ':e.label==='Due'?'Due in ':e.label.includes('expiry')?'Ends in ':e.label==='Reported rotation'?'Rotates in ':e.label==='Recheck rotation'?'Recheck in ':'Reset in ';return '<span data-cal-target="'+e.target+'" data-cal-elapsed="'+attr(C.elapsedLabel(e))+'">'+esc(prefix)+clockMarkup(e.target)+'</span>'}
function block(e){const left=e.lane*100/e.columns,width=100/e.columns,anchor=Math.max(0,Math.min(e.height-3,e.anchor-e.top));const range=e.end?'<small>'+esc(time(e.start)+' – '+time(e.end))+'</small>':'';
 return '<button type="button" class="v5cal-event'+(!e.end?' v5cal-point':'')+'" data-cal-action="open" data-cal-value="'+attr(e.link)+'" style="--event-color:'+colors[e.category]+';top:'+e.top+'px;height:'+e.height+'px;left:calc('+left+'% + 2px);width:calc('+width+'% - 4px)" aria-label="'+attr(e.title+' · '+e.label+' '+time(e.target))+'"><span aria-hidden="true" class="v5cal-anchor" style="top:'+anchor+'px"></span><b>'+esc(e.title)+'</b>'+range+'<small>'+esc(e.label+' · '+time(e.target))+'</small>'+(e.meta?'<small>'+esc(e.meta)+'</small>':'')+'<small>'+ timer(e)+'</small></button>';
}
function timeline(days,events,now){
 const plans=days.map(d=>C.layout(events,d)),h=Math.max(...plans.map(p=>p.height)),weekMode=days.length>1;
 const widths=plans.map(p=>'minmax('+Math.max(weekMode?170:230,p.columns*145)+'px,'+(weekMode?'1fr':'1fr')+')').join(' ');
 const headings='<div class="v5cal-head" style="left:0;z-index:6">Local</div>'+days.map(d=>'<div class="v5cal-head">'+esc(d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))+'</div>').join('');
 const axis='<div class="v5cal-axis" style="height:'+h+'px">'+Array.from({length:Math.ceil(h/C.HOUR)},(_,i)=>'<span class="v5cal-hour" style="top:'+(i*C.HOUR+3)+'px">'+esc(time(+days[0]+i*3600000))+'</span>').join('')+'</div>';
 const lanes=plans.map((p,i)=>'<div class="v5cal-lane" data-cal-day="'+(+days[i])+'" data-cal-end="'+(+C.shift(days[i],1))+'" style="height:'+p.height+'px">'+p.rows.map(block).join('')+'<div class="v5cal-now" '+(now>=+days[i]&&now<+C.shift(days[i],1)?'style="top:'+((now-+days[i])/3600000*C.HOUR)+'px"':'hidden')+'><span>'+esc(time(now))+'</span></div></div>').join('');
 return '<div class="v5cal-scroll" data-cal-scroll tabindex="0" aria-label="Calendar timeline, scroll for other times or days"><div class="v5cal-grid" style="grid-template-columns:58px '+widths+'">'+headings+axis+lanes+'</div></div>';
}
function panel(){
 const u=ui(),d=current(),now=Date.now(),today=C.key(new Date(now)),mode=['day','week','month'].includes(u.mode)?u.mode:'day',days=mode==='week'?C.week(d):[d],all=data(now),hidden=Array.isArray(u.hidden)?u.hidden:[],events=all.events.filter(e=>!hidden.includes(e.category));
 const strip=C.week(d).map(x=>button('date',C.key(x),x.toLocaleDateString(undefined,{weekday:'short'})+' '+x.getDate(),C.key(x)===C.key(d))).join('');
 const filters=C.categories.map(c=>'<label><input type="checkbox" data-cal-filter="'+attr(c)+'" '+(!hidden.includes(c)?'checked':'')+'><span>'+esc(c)+'</span></label>').join('');
 const first=new Date(d.getFullYear(),d.getMonth(),1),monthDays=Array.from({length:42},(_,i)=>C.shift(C.week(first)[0],i));
 const month='<div class="v5cal-month">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<small>'+x+'</small>').join('')+monthDays.map(x=>{const count=C.onDay(events,x).length;return '<button type="button" data-cal-action="date" data-cal-value="'+C.key(x)+'"'+(C.key(x)===C.key(d)?' class="active"':'')+'>'+x.getDate()+'<small>'+ (count?count+' event'+(count===1?'':'s'):'—')+'</small></button>'}).join('')+'</div>';
 const rotations=events.filter(e=>e.category==='Rotations'&&e.target>now).slice(0,3);
 const rotationStrip=rotations.length?'<div class="v5cal-rotations">'+rotations.map(e=>'<div class="vrow"><div><b>'+esc(e.title)+'</b><small>'+esc(e.label)+' · '+esc(timeText(e.target))+'</small></div>'+clockMarkup(e.target)+'</div>').join('')+'</div>':'';
 const view=mode==='month'?month+ '<h3>'+esc(dayLabel(d))+'</h3>'+C.onDay(events,d).map(e=>'<div class="vrow"><div><b>'+esc(e.title)+'</b><small>'+esc(e.label+' · '+time(e.target))+'</small><small>'+timer(e)+'</small></div>'+button('open',e.link,'Open')+'</div>').join(''):timeline(days,events,now);
 const unknown=all.unknown.filter(e=>!hidden.includes(e.category));
 const caption=mode==='month'?d.toLocaleDateString(undefined,{month:'long',year:'numeric'}):mode==='week'?dayLabel(days[0])+' – '+dayLabel(days[6]):dayLabel(d);
 const html=css+section('Calendar','Local time · personal schedules and reported event windows')+'<div class="card v5cal"><div class="v5cal-controls">'+['day','week','month'].map(m=>button('mode',m,m[0].toUpperCase()+m.slice(1),mode===m)).join('')+button('date',today,'Today')+'</div><div class="v5cal-controls">'+button('move','-1','‹')+'<strong class="v5cal-date">'+esc(caption)+'</strong>'+button('move','1','›')+'</div><div class="v5cal-weekstrip">'+strip+'</div><div class="v5cal-filters">'  +filters+'</div>'+(typeof rootCalendarFeedStatus==='function'?rootCalendarFeedStatus():'')+rotationStrip+view+'<p class="v5cal-note">Dotted cards are time markers, not scheduled battle durations. Reported expiry and reset times do not guarantee game eligibility.</p>'+(!events.length?'<p>No timed records for the selected filters.</p>':'')+(unknown.length?'<details><summary>Reports with unknown timing ('+unknown.length+')</summary>'+unknown.map(e=>'<div class="vrow"><div><b>'+esc(e.title)+'</b><small>'+esc(e.meta+' · '+e.reason)+'</small></div>'+button('open',e.link,'Open')+'</div>').join('')+'</details>':'')+'<p class="v5cal-note">Export upcoming records in the selected categories to Outlook, Apple Calendar or another calendar app. Includes 10-minute reminders when enough time remains; no background notification service.</p>'+button('export','','Export upcoming (.ics)')+'</div>'+card('Add an event','<form data-cal-form><label>Event title<input name="name" required maxlength="160"></label><label>Date and time<input name="at" type="datetime-local" required></label><label>Category<select name="cat"><option>Event</option><option>Personal</option><option>Raid</option><option>Farming</option><option>Daily</option><option>Weekly</option><option>Monthly</option></select></label><label>Planned duration (minutes, optional)<input name="minutes" type="number" min="1" max="120"></label><button class="primary" type="submit">Add event</button></form>')+'<p>'+L(V4_LINKS.events,'Official event announcements')+'</p>';
 const owner=state.current,viewKey=owner+'|'+mode+'|'+C.key(d);
 queueMicrotask(()=>{if(sub!=='Calendar'||state.current!==owner)return;const el=document.querySelector('[data-cal-scroll]');if(!el)return;if(viewport?.key===viewKey){el.scrollTop=viewport.top;el.scrollLeft=viewport.left}else{const focus=days.some(x=>C.key(x)===today)?now:events.find(e=>C.onDay([e],d).length)?.start;const t=Number.isFinite(focus)?new Date(focus).getHours():8;el.scrollTop=Math.max(0,(t-1)*C.HOUR);if(mode==='week'){const i=days.findIndex(x=>C.key(x)===C.key(d));const lane=el.querySelectorAll('.v5cal-lane')[i];if(lane)el.scrollLeft=Math.max(0,lane.offsetLeft-58)}}el.addEventListener('scroll',()=>{viewport={key:viewKey,top:el.scrollTop,left:el.scrollLeft}},{passive:true})});
 return html;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cal-action]');if(!b||sub!=='Calendar')return;const u=ui(),d=current(),a=b.dataset.calAction,v=b.dataset.calValue;if(a==='export'){const now=Date.now(),hidden=Array.isArray(u.hidden)?u.hidden:[],rows=data(now).events.filter(x=>!hidden.includes(x.category));downloadText('pokemmo-calendar.ics',C.calendarFile(rows,{now,owner:state.current}),'text/calendar');return}if(a==='open'){const [m,s]=v.split('|');if(moduleTabs[m]?.includes(s))go(m,s);return}if(a==='mode'&&['day','week','month'].includes(v))u.mode=v;else if(a==='date'&&C.date(v)){u.day=v;if(u.mode==='month')u.mode='day'}else if(a==='move'){const n=Number(v);if(![-1,1].includes(n))return;u.day=C.key(u.mode==='month'?new Date(d.getFullYear(),d.getMonth()+n,1):C.shift(d,n*(u.mode==='week'?7:1)))}else return;save();rerender()});
document.addEventListener('change',e=>{const c=e.target.dataset.calFilter;if(sub!=='Calendar'||!C.categories.includes(c))return;const u=ui(),set=new Set(Array.isArray(u.hidden)?u.hidden:[]);if(e.target.checked)set.delete(c);else set.add(c);u.hidden=[...set];save();rerender()});
document.addEventListener('submit',e=>{if(!e.target.hasAttribute('data-cal-form')||sub!=='Calendar')return;e.preventDefault();const f=formData(e.target),at=Date.parse(f.at),minutes=f.minutes?Number(f.minutes):null,name=String(f.name||'').trim();if(!name||!Number.isFinite(at)||minutes!==null&&(!Number.isInteger(minutes)||minutes<1||minutes>120))return;addTask(name,['Event','Personal','Raid','Farming','Daily','Weekly','Monthly'].includes(f.cat)?f.cat:'Event',at,minutes);ui().day=C.key(new Date(at));save();rerender()});
// Update visible time markers without rebuilding the DOM or disturbing form input and scroll.
setInterval(()=>{if(sub!=='Calendar'||document.hidden)return;const now=Date.now();for(const el of document.querySelectorAll('[data-cal-target]')){if(Number(el.dataset.calTarget)<=now)el.textContent=el.dataset.calElapsed}for(const lane of document.querySelectorAll('[data-cal-day]')){const line=lane.querySelector('.v5cal-now'),start=Number(lane.dataset.calDay),end=Number(lane.dataset.calEnd);if(!line)continue;line.hidden=now<start||now>=end;if(!line.hidden){line.style.top=((now-start)/3600000*C.HOUR)+'px';line.firstElementChild.textContent=time(now)}}},1000);
if(typeof original==='function')renderers.Calendar=panel;
})();
