/* Unified horizontal calendar for the current character; reuse reviewed references and existing timers. */
(function(){
'use strict';
const C=V5CalendarTimeline,labels={seasonal:'Seasonal',roamer:'Roaming legendaries',sighting:'Reported encounters',raid:'Raid reminders',reset:'Cooldown resets',farming:'Farming',breeding:'Breeding',personal:'Personal events'};
const modes={day:'Daily',week:'Weekly',month:'Monthly'},categories=['Event','Raid','Personal','Daily','Weekly','Monthly','Farming','Breeding','Training'];
const history=V5SeasonalCalendar.history,seasonal=C.seasonal(history);
const cache=new WeakMap(),fmt=(d,o)=>new Intl.DateTimeFormat(undefined,o).format(d);
const shortDate=d=>fmt(d,{month:'short',day:'numeric'}),hour=d=>fmt(d,{hour:'numeric',minute:'2-digit',hour12:true});
const nowDay=()=>C.civil(new Date());
function prefs(){
 const u=V().ui,p=u.calendarTimelineV5??={};
 if(!C.read(p.day))p.day=C.read(u.day)?u.day:nowDay();
 if(!C.modes.includes(p.mode))p.mode='week';
 return p;
}
function kind(k){
 if(/reset/i.test(k))return 'reset';
 if(/farm|crop|harvest|watering/i.test(k))return 'farming';
 if(/raid/i.test(k))return 'raid';
 if(/breeding|incuba|egg hatch/i.test(k))return 'breeding';
 return 'personal';
}
function roamers(p){
 const rows=[];
 for(let d=new Date(new Date(p.start).getFullYear(),new Date(p.start).getMonth(),1);+d<p.end;d=new Date(d.getFullYear(),d.getMonth()+1,1)){
  const next=new Date(d.getFullYear(),d.getMonth()+1,1),v=V5RoamingCalendar.forMonth(d.getFullYear(),d.getMonth()+1);
  for(const r of v.rows)rows.push({kind:'roamer',name:r.species+' · '+r.region,at:+d,until:+next,dateOnly:true,meta:{...r,through:v.through.label,label:v.label},links:v.sources.map((u,i)=>[u,i?'Roaming FAQ':'Legendary guide'])});
 }
 return rows;
}
function events(p){
 const f=V(),hub=f.drafts.eventHubV5||{},now=Date.now(),out=upcoming().filter(e=>e.kind!=='Manual event').map(e=>{
  const group=kind(e.kind),until=Number.isFinite(e.minutes)&&e.minutes>0?e.at+e.minutes*60000:undefined;
  return {...e,kind:group,category:e.kind,until,grouped:group==='reset'};
 });
 for(const e of f.eventsV5||[])try{
  for(const at of V5Planner.eventSeries(e,p.start,p.end-1))out.push({name:e.name,kind:kind(e.category||'Event'),category:e.category||'Manual event',at,manual:e.id,repeats:e.intervalDays>0&&e.count>1});
 }catch{}
 for(const r of V5Events.raidReminders(hub.raids||[]))out.push({...r,kind:'raid',category:'Personal estimate'});
 for(const r of hub.reports||[])if(!r.endedAt&&Number.isFinite(r.expiresAt)&&r.observedAt<=now&&r.expiresAt>now)out.push({name:r.label,kind:'sighting',at:r.observedAt,until:r.expiresAt,category:r.kind,region:r.region,area:r.area});
 return [...out,...seasonal,...roamers(p),...(window.v5CalendarCommunityWindows?.()||[])];
}
const nav=(label,attr,value='',className='')=>'<button type="button" class="'+className+'" '+attr+'="'+esc(value)+'">'+esc(label)+'</button>';
function label(p){
 if(p.mode==='day')return fmt(p.start,{weekday:'short',month:'short',day:'numeric',year:'numeric'});
 if(p.mode==='month')return fmt(p.start,{month:'long',year:'numeric'});
 return shortDate(p.start)+' – '+shortDate(p.end-1)+', '+new Date(p.end-1).getFullYear();
}
function tickLabel(p,at){
 if(p.mode==='day')return hour(at);
 if(p.mode==='month')return fmt(at,{weekday:'short',day:'numeric'});
 return fmt(at,{weekday:'short',month:'short',day:'numeric'});
}
function rangeText(e){
 if(e.kind==='seasonal'){
  if(e.phase==='Claim only')return e.meta.claim||'Claim only; event gameplay has ended.';
  return e.meta.start+' to '+e.meta.end+(e.meta.time?' at '+e.meta.time+' UTC':' · exact times not listed');
 }
 if(e.kind==='roamer')return e.meta.label+' · expected through '+e.meta.through;
 return timeText(e.at)+(e.until>e.at?' to '+timeText(e.until):'');
}
function eventName(e){return e.entries?.length>1?e.entries.length+' cooldown resets':e.name}
const axisOffset=(p,x)=>p.mode==='week'?(100*x/p.width).toFixed(6)+'%':x.toFixed(2)+'px';
function weekDay(at){
 const d=new Date(at),date=C.civil(d),today=date===nowDay();
 return '<button type="button" data-cal-day="'+date+'" aria-label="'+esc(fmt(d,{weekday:'long',month:'long',day:'numeric'}))+'"'+(today?' aria-current="date"':'')+'><span>'+esc(fmt(d,{weekday:'short'}))+'</span><b>'+esc(fmt(d,{day:'numeric'}))+'</b></button>';
}
function lanes(p,rows){
 const byKind=Object.keys(labels).map(k=>[k,rows.filter(e=>e.kind===k)]).filter(([,list])=>list.length);
 return byKind.map(([k,list])=>{
  // Fitted week keeps the same time positions with a readable minimum event label.
  const layout=C.place(p,list,p.mode==='week'?154:105,p.mode==='week'?0:4);
  return '<section class="calendar-track" data-cal-track="'+k+'" aria-label="'+labels[k]+'"><h3>'+labels[k]+'</h3><div class="calendar-lane" style="--cal-rows:'+layout.height+'">'+layout.items.map(e=>{
   const {x,width,row,anchor,span}=e.position;
   const badge=e.kind==='roamer'?'Expected rotation':e.kind==='seasonal'?(e.phase==='Claim only'?'Claim only':'Dated event'):hour(e.at)+(span>0?' → '+hour(e.until):'');
   return '<button type="button" class="calendar-block" data-cal-event="'+e.key+'" style="left:'+axisOffset(p,x)+';width:'+axisOffset(p,width)+';top:'+(row*39)+'px" aria-label="'+esc(eventName(e)+' · '+rangeText(e))+'">'+
    (span===0?'<i class="calendar-point" aria-hidden="true" style="left:'+(100*Math.max(0,Math.min(width-5,anchor-x))/width).toFixed(4)+'%"></i>':'')+
    '<span class="calendar-block-label"><b>'+esc(eventName(e))+'</b><small>'+esc(badge)+'</small></span></button>';
  }).join('')+'</div></section>';
 }).join('');
}
function render(){
 const u=prefs(),p=C.period(u.mode,u.day),owner=V(),rows=C.collect(p,events(p)).map((e,key)=>({...e,key}));
 const old=cache.get(owner),frame=state.current+'|'+p.mode+'|'+p.iso;
 const liveNow=Date.now(),nowMark=liveNow>=p.start&&liveNow<p.end?C.position(p,liveNow):null;
 const origin=C.position(p,+C.read(u.day)),week=p.mode==='week',offset=week?0:old?.frame===frame?old.scroll:Math.max(0,(p.mode==='day'?(nowMark??p.width*.33):origin)-12);
 cache.set(owner,{frame,scroll:offset,rows});
 queueMicrotask(()=>{const scroller=document.querySelector('[data-cal-scroll]');if(sub==='Calendar'&&scroller?.dataset.calScroll===frame)scroller.scrollLeft=offset});
 const ticks=p.ticks.map(t=>'<div class="calendar-tick" style="left:'+axisOffset(p,C.position(p,t))+'">'+(week?weekDay(t):p.mode==='day'?'<span>'+esc(tickLabel(p,t))+'</span>':nav(tickLabel(p,t),'data-cal-day',C.civil(new Date(t))))+'</div>').join('');
 return '<section class="card calendar-timeline" aria-label="Calendar" data-calendar-view="'+p.mode+'"><div class="calendar-toolbar"><h2>Calendar</h2>'+
  '<div class="calendar-tools">'+nav('+ Add event','data-cal-tool','add','primary')+nav('Seasonal dates','data-cal-tool','archive')+'<button type="button" data-vact="ics" data-value="" aria-label="Export upcoming to calendar">Export</button></div>'+
  '<div role="group" aria-label="Calendar view" class="calendar-views">'+C.modes.map(m=>'<button type="button" data-cal-mode="'+m+'" aria-pressed="'+(u.mode===m)+'">'+modes[m]+'</button>').join('')+'</div>'+
  '<div class="calendar-navigation"><button type="button" data-cal-shift="-1" aria-label="Previous period">‹</button><strong>'+esc(label(p))+'</strong><button type="button" data-cal-shift="1" aria-label="Next period">›</button>'+
  nav('Today','data-cal-tool','today')+nav('Jump to date','data-cal-tool','date')+'</div></div>'+
  '<small class="calendar-tip">Local time · '+(week?'tap a date for its day view':'swipe left or right to see more'+(p.mode==='day'?'':'; tap a date for its day view'))+'.</small>'+
  '<div class="calendar-scroll" data-cal-scroll="'+esc(frame)+'" '+(week?'role="group" aria-label="Weekly calendar timeline"':'tabindex="0" aria-label="Scrollable calendar timeline"')+'><div class="calendar-axis" style="width:'+(week?'100%':p.width+'px')+'">'+
   '<div class="calendar-ticks">'+ticks+'</div>'+
   (nowMark!==null?'<span class="calendar-now" style="left:'+axisOffset(p,nowMark)+'" aria-hidden="true"></span>':'')+
   (lanes(p,rows)||'<p class="calendar-no-items">No dated events in this period.</p>')+
  '</div></div></section>';
}
function cut(s,n){return String(s||'').slice(0,n)}
let modal=null;
function dialog(trigger,title,body){
 if(modal?.open)modal.close();
 const el=document.createElement('dialog');modal=el;el.className='calendar-timeline-dialog';el.setAttribute('aria-labelledby','calendar-dialog-title');
 el.innerHTML='<header><h3 id="calendar-dialog-title">'+esc(title)+'</h3><button type="button" data-cal-close autofocus>Close</button></header>'+body;
 // Dismiss on a tap that starts and ends on the backdrop, not on a drag from the dialog.
 const outside=e=>{
  if(e.target!==el)return false;
  const r=el.getBoundingClientRect();
  return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
 };
 let backdropPressed=false;
 el.addEventListener('pointerdown',e=>{backdropPressed=outside(e)});
 el.addEventListener('pointercancel',()=>{backdropPressed=false});
 el.addEventListener('click',e=>{if(backdropPressed&&outside(e))el.close();backdropPressed=false;});
 el.addEventListener('close',()=>{el.remove();if(modal===el)modal=null;if(trigger.isConnected)trigger.focus({preventScroll:true})},{once:true});
 document.body.append(el);el.showModal();return el;
}
function detail(trigger,e){
 const meta=e.meta;
 const head='<p class="calendar-event-kind">'+esc(labels[e.kind]+(e.category||e.phase?' · '+(e.category||e.phase):''))+'</p><p><b>'+esc(rangeText(e))+'</b></p>';
 const summary=e.kind==='seasonal'?(e.phase==='Claim only'?'<p>Event gameplay has ended.</p>':'<p>'+esc(meta.activities)+'</p>'+[meta.note,meta.claim,meta.finish].filter(Boolean).map(s=>'<p>'+esc(s)+'</p>').join('')+'<p><small>Release date and official end are used where listed. Claim periods do not extend gameplay.</small></p>'):
  e.kind==='roamer'?'<p>'+esc(meta.unlock)+'. One of the three per region this month, and only one catch per character in this region. Exact rollover time is unverified.</p>':
  e.kind==='sighting'?'<p>'+esc([e.region,e.area].filter(Boolean).join(' · '))+'</p><p>Reported window, not confirmed game availability.</p>'+btn('go','Open Sightings','World|Sightings'):
  e.kind==='raid'?'<p>Personal estimate. Check eligibility in game.</p>'+btn('go','Open raid reference','World|Raid reference'):
  e.kind==='reset'?'<p>Estimated reset'+(e.entries?.length>1?' times':'')+'; confirm in game.</p>'+(e.entries?.length>1?'<ul>'+e.entries.map(x=>'<li>'+esc(x.name)+'</li>').join('')+'</ul>':''):'';
 const links=e.links?.length?'<p class="calendar-event-links">'+e.links.map(([u,n])=>L(u,n)).join(' · ')+'</p>':'';
 const remove=e.manual?nav(e.repeats?'Remove saved series':'Remove saved event','data-cal-remove',e.manual):'';
 const win=dialog(trigger,eventName(e),head+summary+links+remove);
 win.addEventListener('click',x=>{if(x.target.closest('[data-vact="go"]'))win.close()});
}
function archive(trigger){
 dialog(trigger,'Seasonal dates','<p>These are the dated events in the reference archive. No new dates are assumed for Halloween, Lunar New Year or the Holiday Special.</p><div class="calendar-season-picks">'+
  history.map(e=>nav(e.name,'data-cal-archive',e.start)).join('')+'</div>');
}
function add(trigger){
 const u=prefs(),stamp=u.day===nowDay()?dt(Date.now()):u.day+'T12:00',owner=V();
 const d=dialog(trigger,'Add event','<form data-cal-add><label>Title<input name="name" required maxlength="100"></label>'+
  '<div class="calendar-form-grid"><label>Local start<input name="start" type="datetime-local" value="'+esc(stamp)+'" required></label>'+
  '<label>Category<select name="category" data-v5-native-select>'+categories.map(k=>'<option>'+esc(k)+'</option>').join('')+'</select></label></div>'+
  '<details><summary>Repeat</summary><div class="calendar-form-grid"><label>Every N days<input name="interval" type="number" value="0" min="0" max="365" required></label>'+
  '<label>Occurrences<input name="count" type="number" value="1" min="1" max="366" required></label></div><small>Repeats use 24-hour intervals.</small></details><p role="alert" hidden></p><button type="submit" class="primary">Add event</button></form>');
 d.querySelector('form').addEventListener('submit',e=>{
  e.preventDefault();
  if(V()!==owner)return;
  const data=formData(e.target);
  try{
   const name=cut(data.name,100).trim(),start=+new Date(data.start),intervalDays=Number(data.interval),count=Number(data.count);
   if(!name||!categories.includes(data.category))throw Error('Enter an event title and category.');
   const rows=owner.eventsV5??=[];if(rows.length>=500)throw Error('Maximum 500 saved calendar events.');
   V5Planner.eventSeries({start,intervalDays,count},0,Number.MAX_SAFE_INTEGER);
   rows.push({id:uid(),name,start,intervalDays,count,category:data.category});
   const day=C.civil(new Date(start));d.close();selectDate(day);
  }catch(err){const alert=e.target.querySelector('[role="alert"]');alert.hidden=false;alert.textContent=err.message;}
 });
}
function selectDate(day,mode){
 const t=C.read(day);if(!t)return;
 const u=prefs();u.day=day;if(C.modes.includes(mode))u.mode=mode;
 // Keep the previous calendar date preferences interoperable with saved profiles.
 Object.assign(V().ui,{day,month:t.getMonth(),year:t.getFullYear()});
 save();rerender();
}
document.addEventListener('scroll',e=>{
 if(sub!=='Calendar'||!e.target.matches?.('[data-cal-scroll]'))return;
 const ctx=cache.get(V());if(ctx?.frame===e.target.dataset.calScroll)ctx.scroll=e.target.scrollLeft;
},true);
document.addEventListener('click',e=>{
 if(sub!=='Calendar')return;
 const b=e.target.closest('button[data-cal-event],button[data-cal-mode],button[data-cal-shift],button[data-cal-tool],button[data-cal-day],button[data-cal-archive],button[data-cal-close],button[data-cal-remove]');
 if(!b)return;
 const u=prefs(),x=b.dataset;
 if(x.calClose!==undefined){modal?.close();return;}
 if(x.calArchive){modal?.close();selectDate(x.calArchive,'month');return;}
 if(x.calMode){selectDate(u.day,x.calMode);document.querySelector('[data-cal-mode="'+x.calMode+'"]')?.focus({preventScroll:true});return;}
 if(x.calShift){const day=C.shift(u.day,u.mode,Number(x.calShift));selectDate(day);document.querySelector('[data-cal-shift="'+x.calShift+'"]')?.focus({preventScroll:true});return;}
 if(x.calDay){selectDate(x.calDay,'day');document.querySelector('[data-cal-mode="day"]')?.focus({preventScroll:true});return;}
 if(x.calEvent!==undefined){const entry=cache.get(V())?.rows[Number(x.calEvent)];if(entry)detail(b,entry);return;}
 if(x.calRemove){
  const rows=V().eventsV5||[],i=rows.findIndex(z=>z.id===x.calRemove);
  if(i>=0&&confirm('Remove this saved calendar event and any repeats?')){rows.splice(i,1);modal?.close();save();rerender();}
  return;
 }
 if(x.calTool==='today'){cache.delete(V());selectDate(nowDay());return;}
 if(x.calTool==='archive'){archive(b);return;}
 if(x.calTool==='add'){add(b);return;}
 if(x.calTool==='date'){
  const d=dialog(b,'Jump to date','<form><label>Date<input name="date" type="date" min="1970-01-01" max="9998-12-31" value="'+esc(u.day)+'" required></label><button class="primary" type="submit">Go to date</button></form>');
  d.querySelector('form').addEventListener('submit',x=>{x.preventDefault();const day=formData(x.target).date;if(C.read(day)){d.close();selectDate(day);}});
 }
});
const style=document.createElement('style');style.textContent=`
.calendar-timeline{min-width:0;overflow:hidden}.calendar-timeline h2{margin:0}.calendar-toolbar{display:grid;gap:6px}.calendar-tools,.calendar-views,.calendar-navigation{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.calendar-toolbar button,.calendar-tick button{min-height:34px;padding:3px 7px;font-size:.8rem}.calendar-views button[aria-pressed="true"]{background:var(--accent);color:var(--bg);font-weight:700}.calendar-navigation strong{font-size:.86rem;margin-inline:2px}.calendar-tip{display:block;margin:5px 0;color:var(--muted)}
.calendar-scroll{overflow-x:auto;overflow-y:hidden;border:1px solid var(--border);border-radius:8px;max-width:100%;background:var(--input);scrollbar-color:var(--muted) var(--input)}.calendar-axis{position:relative;isolation:isolate;padding-bottom:4px}.calendar-ticks{height:37px;border-bottom:1px solid var(--border)}
.calendar-tick{position:absolute;top:0;bottom:0;border-left:1px solid var(--border);pointer-events:none;min-width:0}.calendar-tick>button,.calendar-tick>span{white-space:nowrap;display:inline-flex;align-items:center;min-height:34px;border:0;border-radius:0;padding:0 4px;color:var(--text);background:transparent;pointer-events:auto;font-size:.74rem}
[data-calendar-view="week"] .calendar-scroll{overflow-x:clip}
[data-calendar-view="week"] .calendar-tick{width:calc(100% / 7)}
[data-calendar-view="week"] .calendar-tick button{display:grid;place-content:center;gap:0;width:100%;min-width:0;padding:2px 0;font-size:clamp(.64rem,2.55vw,.78rem);line-height:1.15;touch-action:manipulation;text-align:center}
[data-calendar-view="week"] .calendar-tick button[aria-current="date"]{color:var(--accent);background:var(--panel)}
[data-calendar-view="week"] .calendar-block-label{position:static}
.calendar-now{position:absolute;top:37px;bottom:0;border-left:2px solid var(--accent);opacity:.85;pointer-events:none}.calendar-track{position:relative;margin:4px 0}.calendar-track h3{position:sticky;left:4px;display:table;margin:0 0 2px 4px;background:var(--input);border-radius:4px;padding:0 3px;color:var(--muted);font-size:.7rem}.calendar-lane{height:calc(var(--cal-rows) * 39px);position:relative}
.calendar-block{box-sizing:border-box;position:absolute;display:block;text-align:left;height:35px;min-height:35px;min-width:0;border:1px solid #ffffff38;background:var(--block,#365473);color:#fff;overflow:visible;padding:2px 5px;border-radius:6px;line-height:1.06}
.calendar-block-label{position:sticky;left:5px;display:block;width:min(100%,214px);overflow:hidden}.calendar-block b,.calendar-block small{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.calendar-block b{font-size:.73rem}.calendar-block small{font-size:.6rem;color:#f3f5ff}.calendar-point{position:absolute;top:0;width:5px;height:2px;background:#fff}
.calendar-track[data-cal-track="seasonal"]{--block:#70409a}.calendar-track[data-cal-track="roamer"]{--block:#1e6982}.calendar-track[data-cal-track="sighting"]{--block:#994264}
.calendar-track[data-cal-track="raid"]{--block:#a13545}.calendar-track[data-cal-track="reset"]{--block:#8b580f}.calendar-track[data-cal-track="farming"]{--block:#256947}.calendar-track[data-cal-track="breeding"]{--block:#554e9b}.calendar-no-items{padding:6px}
.calendar-timeline-dialog{width:min(calc(100% - 14px),420px);max-width:none;max-height:85dvh;overflow:auto;box-sizing:border-box;color:var(--text);background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:10px}
.calendar-timeline-dialog::backdrop{background:#071017c9}.calendar-timeline-dialog header{display:flex;align-items:start;justify-content:space-between;position:static;gap:7px;background:none;border:0;padding:0}.calendar-timeline-dialog h3{margin:0;font-size:1rem}.calendar-timeline-dialog header button{min-height:34px;padding:3px 7px}.calendar-timeline-dialog p{margin:7px 0;font-size:.84rem}.calendar-event-kind{color:var(--muted)}.calendar-event-links a{display:inline-block}.calendar-timeline-dialog form,.calendar-timeline-dialog label{display:grid;min-width:0;gap:4px;font-size:.8rem}.calendar-timeline-dialog form{gap:8px}.calendar-timeline-dialog input,.calendar-timeline-dialog select{width:100%;min-width:0;font-size:16px}.calendar-form-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:6px}.calendar-season-picks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.calendar-season-picks button{min-height:36px;font-size:.78rem;white-space:normal;padding:4px}
`;document.head.append(style);
renderers.Calendar=render;
})();
