/* Unified horizontal calendar for the current character; reuse reviewed references and existing timers. */
(function(){
'use strict';
const C=V5CalendarTimeline,HOUR=3600000,labels={sighting:'Reported encounters',reset:'Cooldown resets',personal:'Personal events',raid:'Raid reminders',farming:'Farming',breeding:'Breeding',seasonal:'Seasonal'};
const onOverview=()=>currentModule==='Dashboard'&&sub==='Overview';
const modes={day:'Daily',week:'Weekly',month:'Monthly'},categories=['Personal','Event','Raid','Farming','Breeding','Training'],repeatUnits={hour:'Hourly',day:'Daily',week:'Weekly',month:'Monthly'};
const history=V5SeasonalCalendar.history,seasonal=C.seasonal(history);
const cache=new WeakMap();
const nowDay=()=>C.civil(new Date());
function prefs(){
 const u=V().ui,p=u.calendarTimelineV5??={};
 if(!C.read(p.day))p.day=C.read(u.day)?u.day:nowDay();
 if(!C.modes.includes(p.mode))p.mode='week';
 if(!Array.isArray(p.hiddenKinds))p.hiddenKinds=[];
 if(!Array.isArray(p.hiddenEntries))p.hiddenEntries=[];
 return p;
}
function kind(k){
 if(/reset/i.test(k))return 'reset';
 if(/farm|crop|harvest|watering/i.test(k))return 'farming';
 if(/raid/i.test(k))return 'raid';
 if(/breeding|incuba|egg hatch/i.test(k))return 'breeding';
 return 'personal';
}
function visibilityKey(e,at=e.at){
 if(e.manual)return JSON.stringify(['manual',e.manual,at]);
 if(e.timerId)return JSON.stringify(['timer',e.timerId,at]);
 if(e.kind==='sighting')return JSON.stringify([e.kind,!!e.community,e.report?.id??e.name,at]);
 return JSON.stringify([e.kind,e.name,e.category??'',at]);
}
function visibilityKeys(e){
 if(e.entries?.length)return e.entries.map(x=>visibilityKey(x));
 return e.slots?e.slots.map(at=>visibilityKey(e,at)):[visibilityKey(e)];
}
function repeating(e){return !!(e.repeatUnit||e.intervalDays>0)&&(e.count==null||e.count>1);}
function events(p,hidden){
 const f=V(),hub=f.drafts.eventHubV5||{},now=Date.now(),out=upcoming({includeManual:false,calendar:true}).filter(e=>{
  // Preserve hides from before the calendar had per-timer identity.
  return !e.timerId||!hidden.has(visibilityKey({kind:kind(e.kind),name:e.name,category:e.kind},e.at));
 }).map(e=>{
  const group=kind(e.kind),until=Number.isFinite(e.minutes)&&e.minutes>0?e.at+e.minutes*60000:undefined;
  return {...e,name:e.timerLabel||e.name,kind:group,category:e.timerCategory||e.kind,until,grouped:group==='reset'&&!e.timerId};
 });
 for(const e of f.eventsV5||[])try{
  const times=V5Planner.eventSeries(e,p.start,p.end-1);
  const item={name:e.name,kind:'personal',category:e.category||'Manual event',manual:e.id,repeats:repeating(e)};
  // Compact the hourly series in week/month views; list all exact times in the popup.
  if(e.repeatUnit==='hour'&&p.mode!=='day'){
   const byDay=new Map();
   for(const at of times){if(hidden.has(visibilityKey(item,at)))continue;const key=C.civil(new Date(at));if(!byDay.has(key))byDay.set(key,[]);byDay.get(key).push(at);}
   for(const slots of byDay.values())out.push({...item,at:slots[0],slots:slots.length>1?slots:null});
  }else for(const at of times)out.push({...item,at});
 }catch{}
 for(const r of V5Events.raidReminders(hub.raids||[]))out.push({...r,kind:'raid',category:'Personal estimate'});
 // Unknown expiry is a point in time, not a reason to drop a saved sighting.
 for(const r of hub.reports||[])if(Number.isFinite(r.observedAt)&&r.observedAt<=now){
  const ends=[r.expiresAt,r.endedAt].filter(t=>Number.isFinite(t)&&t>=r.observedAt);
  out.push({name:r.label,kind:'sighting',at:r.observedAt,until:ends.length?Math.min(...ends):undefined,category:r.kind,report:r});
 }
 for(const r of window.V5Rotations?.latest(f.drafts.rotationsObservedV5?.rows||[])||[]){
  const site=V5Rotations.siteInfo(r.site);
  if(site.historicalOnly||!Number.isFinite(r.at)||r.at>now)continue;
  const report={id:JSON.stringify([r.site,r.area,r.slot,r.label,r.at]),region:site.region,area:r.area,site:site.name,slot:r.slot,resetAt:r.resetAt};
  out.push({name:r.label,kind:'sighting',at:r.at,until:r.resetAt??undefined,category:'Rotation',report});
 }
 return [...out,...C.currentSeasonal(seasonal,now),...(window.v5CalendarCommunityWindows?.()||[])];
}
const nav=(label,attr,value='',className='')=>'<button type="button" class="'+className+'" '+attr+'="'+esc(value)+'">'+esc(label)+'</button>';
function label(p,fmt){
 if(p.mode==='day')return fmt('dayTitle',p.start);
 if(p.mode==='month')return fmt('monthTitle',p.start);
 return fmt('shortDate',p.start)+' – '+fmt('shortDate',p.end-1)+', '+new Date(p.end-1).getFullYear();
}
function rangeText(e){
 if(e.kind==='seasonal'){
  if(e.phase==='Claim only')return e.meta.claimDateOnly?'Turn-ins only · approximate dates':e.meta.claim||'Claim only; event gameplay has ended.';
  return e.meta.start+' to '+e.meta.end+(e.meta.time?' at '+e.meta.time+' UTC':' · exact times not listed');
 }
 return timeText(e.at)+(e.until>e.at?' to '+timeText(e.until):'');
}
function eventName(e){return e.entries?.length>1?e.entries.length+' cooldown resets':e.name}
const axisOffset=(p,x)=>(100*x/p.width).toFixed(6)+'%';
function weekDay(at,fmt,today){
 const d=new Date(at),date=C.civil(d);
 return '<button type="button" data-cal-day="'+date+'" aria-label="'+esc(fmt('dayLabel',d))+'"'+(date===today?' aria-current="date"':'')+'><span>'+esc(fmt('weekday',d))+'</span><b>'+esc(fmt('dayNumber',d))+'</b></button>';
}
function monthDay(at,fmt,today){
 const d=new Date(at),date=C.civil(d);
 return '<button type="button" data-cal-day="'+date+'" aria-label="'+esc(fmt('dayLabel',d))+'"'+(date===today?' aria-current="date"':'')+'>'+d.getDate()+'</button>';
}
function lanes(p,rows,fmt){
 const byKind=Object.keys(labels).map(k=>[k,rows.filter(e=>e.kind===k)]).filter(([,list])=>list.length);
 return byKind.map(([k,list])=>{
  // Size short events proportionally so every view retains a tappable label and fits its container.
  const layout=C.place(p,list,p.width*(k==='sighting'?.31:.21),p.width*.007);
  return '<section class="calendar-track" data-cal-track="'+k+'" aria-label="'+labels[k]+'"><h3>'+labels[k]+'</h3><div class="calendar-lane" style="--cal-rows:'+layout.height+'">'+layout.items.map(e=>{
   const {x,width,row,anchor,span}=e.position;
   const sighting=e.kind==='sighting';
   const badge=sighting?(e.community&&e.current===false?'Last reported':e.category)+' · '+fmt('clock',e.at):
    e.slots?e.slots.length+' times':e.kind==='seasonal'?(e.phase==='Claim only'?'Claim only':'Dated event'):fmt('clock',e.at)+(span>0?' → '+fmt('clock',e.until):'');
   return '<button type="button" class="calendar-block" data-cal-event="'+e.key+'"'+(sighting?' data-cal-sighting="'+sightingKind(e.category)+'"':'')+' style="left:'+axisOffset(p,x)+';width:'+axisOffset(p,width)+';top:'+(row*39)+'px" aria-label="'+esc(eventName(e)+' · '+rangeText(e))+'">'+
    (span===0?'<i class="calendar-point" aria-hidden="true" style="left:'+(100*Math.max(0,Math.min(width-5,anchor-x))/width).toFixed(4)+'%"></i>':'')+
    '<span class="calendar-block-label"><b>'+esc(sighting?(e.report?.species||eventName(e)):eventName(e))+'</b><small>'+esc(badge)+'</small></span></button>';
  }).join('')+'</div></section>';
 }).join('');
}
function roamerHeader(now){
 if(typeof V5RoamingCalendar==='undefined')return '';
 const {year,month}=V5RoamingCalendar.rotationAt(now);
 return V5RoamingCalendar.calendarHeader(year,month,species=>{
  const id=names.indexOf(species)+1;
  return id&&typeof V5ArtUI!=='undefined'?V5ArtUI.trackerIcon(id,species):V5ReferenceIcons.icon('species');
 },now);
}
function render(){
 const u=prefs(),p=C.period(u.mode,u.day),owner=V();
 const hidden=new Set(u.hiddenEntries.flatMap(x=>Array.isArray(x?.keys)?x.keys:[])),hiddenKinds=new Set(u.hiddenKinds);
 const rows=C.collect(p,events(p,hidden).filter(e=>!hiddenKinds.has(e.kind)&&!hidden.has(visibilityKey(e)))).map((e,key)=>({...e,key}));
 const fmt=C.formatScope(),liveNow=Date.now(),today=C.civil(new Date(liveNow)),nowMark=liveNow>=p.start&&liveNow<p.end?C.position(p,liveNow):null;
 cache.set(owner,{rows,period:p});
 const daily=p.mode==='day',week=p.mode==='week';
 const endLabel=daily?fmt('tickHour',p.end):'';
 const endTick=daily?'<div class="calendar-day-end"><span aria-label="'+esc(endLabel+' next day')+'">'+esc(endLabel)+'</span></div>':'';
 const ticks=p.ticks.map((t,i)=>{
  const start=daily&&i===0;
  const major=daily?(i%2===0&&p.end-t>=4*HOUR):((i%7===0&&i<p.days-3)||i===p.days-1);
  const label=week?weekDay(t,fmt,today):daily?(p.end-t>=2*HOUR?'<span>'+esc(fmt('tickHour',t))+'</span>':''):monthDay(t,fmt,today);
  return '<div class="calendar-tick"'+(start?' data-cal-day-start':'')+(major?' data-cal-major':'')+' style="left:'+axisOffset(p,C.position(p,t))+'">'+label+'</div>';
 }).join('');
 return '<section class="card calendar-timeline" aria-label="Calendar" data-calendar-view="'+p.mode+'"><div class="calendar-toolbar"><div class="calendar-title-row"><h2 tabindex="-1">Calendar</h2>'+roamerHeader(liveNow)+'</div>'+
  '<div class="calendar-tools">'+nav('+ Add event','data-cal-tool','add','primary')+nav('Seasonal dates','data-cal-tool','archive')+nav('Manage','data-cal-tool','manage')+'<button type="button" data-vact="ics" data-value="" aria-label="Export upcoming to calendar">Export</button></div>'+
  '<div role="group" aria-label="Calendar view" class="calendar-views">'+C.modes.map(m=>'<button type="button" data-cal-mode="'+m+'" aria-pressed="'+(u.mode===m)+'">'+modes[m]+'</button>').join('')+'</div>'+
  '<div class="calendar-navigation"><button type="button" data-cal-shift="-1" aria-label="Previous period">‹</button><strong>'+esc(label(p,fmt))+'</strong><button type="button" data-cal-shift="1" aria-label="Next period">›</button>'+
  '<span class="calendar-date-actions">'+nav('Today','data-cal-tool','today')+nav('Jump to date','data-cal-tool','date')+'</span></div></div>'+
  '<small class="calendar-tip">Local time · '+(daily?'midnight to midnight':'tap a date for its day view')+'.</small>'+
  '<div class="calendar-scroll" data-cal-scroll role="group" aria-label="'+modes[p.mode]+' calendar timeline"><div class="calendar-axis" style="--cal-days:'+p.days+'">'+
   '<div class="calendar-ticks">'+ticks+endTick+'</div>'+
   ('<span class="calendar-now"'+(nowMark===null?' hidden':' style="left:'+axisOffset(p,nowMark)+'"')+' aria-hidden="true"></span>')+
   (lanes(p,rows,fmt)||'<p class="calendar-no-items">No visible events in this period.</p>')+
  '</div></div></section>';
}
function cut(s,n){return String(s||'').slice(0,n)}
let modal=null;
const dialogOwner=new WeakMap(),detailEntry=new WeakMap();
function dialog(trigger,title,body){
 if(modal?.open)modal.close();
 const el=document.createElement('dialog');modal=el;dialogOwner.set(el,V());el.className='calendar-timeline-dialog';el.setAttribute('aria-labelledby','calendar-dialog-title');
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
 el.addEventListener('close',()=>{el.remove();if(modal===el)modal=null;if(trigger.isConnected)trigger.focus({preventScroll:true});else if(el.querySelector('[data-cal-manage]')&&onOverview())focusManage()},{once:true});
 document.body.append(el);el.showModal();return el;
}
const sightingKind=category=>({Alpha:'alpha',Swarm:'swarm',Phenomenon:'pheno',Rotation:'rotation'}[category]||'other');
function sightingDetails(e){
 const r=e.report||{},type=sightingKind(e.category),location=[r.region,r.site,r.area].filter(Boolean).join(' · ');
 const rows=Array.isArray(r.sections)?r.sections.filter(x=>x.name!=='Legendary Roamers').map(x=>
  '<div><dt>'+esc(x.name)+'</dt><dd>'+esc(x.undiscovered?'Undiscovered':x.value)+'</dd></div>').join(''):'';
 const when=(label,at)=>'<div><dt>'+label+'</dt><dd>'+esc(timeText(at))+'</dd></div>';
 const facts=(Number.isInteger(r.channel)?'<div><dt>Channel</dt><dd>'+esc(r.channel)+'</dd></div>':'')+
  (r.slot&&r.slot!=='unknown'?'<div><dt>Slot</dt><dd>'+esc(r.slot)+'</dd></div>':'')+
  (r.approach?'<div><dt>Reported approach</dt><dd>'+esc(r.approach)+'</dd></div>':'')+
  (r.hm?'<div><dt>Reported HMs</dt><dd>'+esc(r.hm)+'</dd></div>':'');
 const fields=globalThis.V5LatestWorldReports?.reportFacts(r)||[];
 const data=fields.map(([key,value])=>'<div><dt>'+esc(key)+'</dt><dd>'+esc(value)+'</dd></div>').join('');
 const nextAlpha=globalThis.V5LatestWorldReports?.alphaWindow(r);
 const extra=data||r.notes||r.moves?.length||nextAlpha?'<details class="cal-sighting-extra"><summary>Report details</summary>'+
  (data?'<dl class="cal-sighting-facts">'+data+'</dl>':'')+
  (r.moves?.length?'<p><b>Reported moves:</b> '+esc(r.moves.join(', '))+'</p>':'')+
  (nextAlpha?'<p><b>Reported next Alpha window:</b> '+esc(timeText(nextAlpha.from)+' – '+timeText(nextAlpha.to))+' · Estimate only</p>':'')+
  (r.notes?'<p>'+esc(r.notes)+'</p>':'')+'</details>':'';
 const encounter=typeof V5Routes!=='undefined'?(e.community?globalThis.V5LatestWorldReports?.sightingDestination({...r,kind:type},V5Routes):globalThis.V5LatestWorldReports?.localSightingDestination(r,V5Routes)):null;
 const route=typeof V5Routes!=='undefined'?globalThis.V5LatestWorldReports?.exactArea({...r,kind:type},V5Routes):null;
 const areaId=!encounter?.mapArea&&route&&typeof window.v5ShowLocalAreaImage==='function'?route.id:null;
 const encounterActions=encounter?'<div class="calendar-manage-actions"><a data-cal-native-map href="'+esc(globalThis.V5LatestWorldReports.areaMapUrl({region:encounter.region,name:encounter.mapArea||encounter.area}))+'">Open area map</a><button data-cal-sighting-directions type="button">Directions</button></div><small>Reported area only; exact encounter tile unverified.</small>'+(encounter.mapArea?'<small>Directions reach '+esc(encounter.area)+'; final chamber access is unverified.</small>':''):'';
 const locationLink=e.community?globalThis.v5CommunityProviderLocationLink?.(r)||'':'';
 const exactLink=e.community&&(r.hasRouteIllustration||r.hasReportMedia)?globalThis.v5CalendarCommunityReportLink?.(r,'Original illustration')||'':'';
 const localMapArea=encounter?{region:encounter.region,name:encounter.mapArea||encounter.area}:route&&!route.referenceOnly?route:null;
 const previewUrl=globalThis.V5LatestWorldReports?.sightingMapUrl(localMapArea);
 const preview=previewUrl?'<div class="sighting-inline-map" data-cal-inline-map><iframe loading="lazy" title="'+esc(localMapArea.name+' area map')+'" src="'+esc(previewUrl)+'"></iframe><small>Area map · exact encounter spot unverified</small></div>':'';
 const map=areaId||locationLink||exactLink||encounterActions||preview?'<section class="cal-sighting-map-section"><h4>Map</h4>'+preview+encounterActions+
  (locationLink||exactLink?'<p class="cal-sighting-source">'+[locationLink,exactLink].filter(Boolean).join(' · ')+'</p>':'')+
  (areaId?'<details class="cal-sighting-extra" data-cal-sighting-map><summary>Preview local map</summary><div hidden aria-live="polite"></div></details>':'')+'</section>':'';
 const line=e.community&&e.current===false?'Last reported · current status unverified':r.endedAt?'Marked ended':e.until>Date.now()?'Within reported window · verify in game':Number.isFinite(r.expiresAt)||Number.isFinite(r.resetAt)?'Reported window ended · recheck in game':'No end time reported';
 const link=e.community?window.v5CalendarCommunityReportLink?.(r)||'':'';
 return {areaId,encounter,markup:'<article class="cal-sighting-detail" data-cal-sighting="'+type+'"><p class="calendar-event-kind">'+esc(e.category+(e.community?' · Community report':' · Private observation'))+'</p>'+
  (location?'<p class="cal-sighting-location">'+esc(location)+'</p>':'')+
  '<p class="cal-sighting-status">'+esc(line)+'</p><dl class="cal-sighting-times">'+when('Observed',e.at)+
  (Number.isFinite(r.endedAt)?when('Marked ended',r.endedAt):r.resetAt?when('Entered reset',r.resetAt):Number.isFinite(r.expiresAt)?when(r.expirySource==='directly-entered'?'Reported end':'Estimated end',r.expiresAt):'')+'</dl>'+
  (facts||rows?'<dl class="cal-sighting-facts">'+facts+rows+'</dl>':'')+extra+map+(link?'<p class="cal-sighting-source">'+link+'</p>':'')+'</article>'};
}
function detail(trigger,e){
 const hide=nav(e.slots?'Hide these times from calendar':'Hide from calendar','data-cal-hide',e.key);
 const remove=e.manual?nav(e.repeats?'Delete series':'Delete event','data-cal-remove',e.manual,'danger'):'';
 const actions='<div class="calendar-manage-actions">'+hide+remove+'</div>';
 if(e.kind==='sighting'){
  const body=sightingDetails(e);
  const win=dialog(trigger,eventName(e),body.markup+actions);
  if(body.areaId){
   const map=win.querySelector('[data-cal-sighting-map]');
   map.addEventListener('toggle',()=>{const target=map.querySelector('div');target.hidden=!map.open;if(map.open)window.v5ShowLocalAreaImage?.(body.areaId,target);else target.replaceChildren();});
  }
  if(body.encounter)win.querySelector('[data-cal-sighting-directions]')?.addEventListener('click',()=>{if(window.V5FlyNavigation?.openSighting?.(body.encounter))win.close()});
  detailEntry.set(win,e);return;
 }
 const meta=e.meta;
 const head='<p class="calendar-event-kind">'+esc(labels[e.kind]+(e.category||e.phase?' · '+(e.category||e.phase):''))+'</p><p><b>'+esc(rangeText(e))+'</b></p>';
 const summary=e.kind==='seasonal'?(e.phase==='Claim only'?'<p>Event gameplay has ended.</p>'+(meta.claimDateOnly&&meta.claim?'<p>'+esc(meta.claim)+'</p>':''):'<p>'+esc(meta.activities)+'</p>'+[meta.note,meta.update?meta.update.date+' update: '+meta.update.summary:null,meta.claim,meta.finish].filter(Boolean).map(s=>'<p>'+esc(s)+'</p>').join('')+'<p><small>Release date and official end are used where listed. Claim periods do not extend gameplay.</small></p>'):
  e.kind==='raid'?'<p>Personal estimate. Check eligibility in game.</p>'+(window.v5RaidWikiLink?.(e.boss)||btn('go','Raid guide in Wiki','Adventure|Raid reference')):
  e.kind==='reset'?'<p>Estimated reset'+(e.entries?.length>1?' times':'')+'; confirm in game.</p>'+(e.entries?.length>1?'<ul>'+e.entries.map(x=>'<li>'+esc(x.name)+'</li>').join('')+'</ul>':''):'';
 const fmt=C.formatScope();
 const times=e.slots?'<p>'+e.slots.length+' occurrences that day: '+e.slots.map(at=>esc(fmt('clock',at))).join(', ')+'</p>':'';
 const links=e.links?.length?'<p class="calendar-event-links">'+e.links.map(([u,n])=>L(u,n)).join(' · ')+'</p>':'';
 const seasonalWiki=e.kind==='seasonal'&&meta?'<div class="calendar-event-links">'+nav('Full event guide in Wiki','data-season-wiki',V5SeasonalCalendar.editionKey(meta))+'</div>':'';
 const win=dialog(trigger,eventName(e),head+summary+times+links+seasonalWiki+actions);
 detailEntry.set(win,e);
 win.addEventListener('click',x=>{if(x.target.closest('[data-vact="go"]'))win.close()});
}
function manageBody(){
 const u=prefs(),rows=V().eventsV5||[];
 const shown=Object.entries(labels).map(([key,label])=>'<label class="calendar-manage-check"><input type="checkbox" data-cal-show="'+key+'"'+(u.hiddenKinds.includes(key)?'':' checked')+'> '+esc(label)+'</label>').join('');
 const hidden=u.hiddenEntries.map((entry,i)=>'<div class="calendar-manage-row"><div><b>'+esc(entry.name)+'</b><small>'+esc(timeText(entry.at))+'</small></div>'+nav('Restore','data-cal-restore',i)+'</div>').join('');
 const saved=rows.map(r=>'<div class="calendar-manage-row"><div><b>'+esc(r.name)+'</b><small>'+esc(timeText(r.start))+'</small></div>'+nav(repeating(r)?'Delete series':'Delete event','data-cal-remove',r.id,'danger')+'</div>').join('');
 return '<p>Hide events here without changing reports, tasks or timers elsewhere.</p><fieldset><legend>Show on Calendar</legend>'+shown+'</fieldset>'+
  '<details data-cal-hidden-list '+(hidden?'open':'')+'><summary>Hidden entries ('+u.hiddenEntries.length+')</summary>'+(hidden||'<p>No hidden entries.</p>')+'</details>'+
  '<details data-cal-saved-list><summary>Saved personal events ('+rows.length+')</summary>'+(saved||'<p>No saved personal events.</p>')+'</details>';
}
function manage(trigger){
 const d=dialog(trigger,'Manage Calendar','<div data-cal-manage>'+manageBody()+'</div>'),owner=V();
 d.addEventListener('change',e=>{
  const key=e.target.dataset.calShow;if(V()!==owner||!Object.hasOwn(labels,key))return;
  const u=prefs();u.hiddenKinds=u.hiddenKinds.filter(x=>x!==key);if(!e.target.checked)u.hiddenKinds.push(key);
  save();rerender();
 });
}
function refreshManage(){
 const area=modal?.querySelector('[data-cal-manage]');
 if(!area)return false;
 const opened=area.querySelector('[data-cal-saved-list]')?.open;
 area.innerHTML=manageBody();
 const list=area.querySelector('[data-cal-saved-list]');list.open=opened===true;
 (opened?list.querySelector('summary'):area.querySelector('[data-cal-hidden-list] summary'))?.focus({preventScroll:true});
 return true;
}
function focusManage(){document.querySelector('[data-cal-tool="manage"]')?.focus({preventScroll:true});}
function archive(trigger){
 const year=new Date().getFullYear(),S=V5SeasonalCalendar,today=C.civil(new Date());
 const inGrace=e=>e.claimDateOnly===true&&today>e.end&&today<=e.claimEnd;
 const rows=S.currentHolidays(year,S.history,today).map(group=>group.editions.length?group.editions.map(e=>
  '<div class="calendar-season-row"><div><b>'+esc(group.label)+'</b><small>'+esc(inGrace(e)?'Turn-ins only · approximate through '+e.claimEnd:S.dateRange(e))+'</small></div>'+
  '<button type="button" data-cal-archive="'+esc(inGrace(e)?today:e.start)+'" aria-label="'+esc(e.name)+'">View</button></div>').join(''):
  '<div class="calendar-season-row"><div><b>'+esc(group.label)+'</b><small>No confirmed date in this reference.</small></div><span class="calendar-season-tba">TBA</span></div>').join('');
 const d=dialog(trigger,'Seasonal dates · '+year,'<div class="calendar-season-this-year">'+rows+'</div>'+
  '<p class="calendar-event-kind">TBA entries are not scheduled.</p>'+btn('go','Past events in Wiki','Adventure|Seasonal event archive'));
 d.addEventListener('click',e=>{if(e.target.closest('[data-vact="go"]'))d.close()});
}
function add(trigger){
 const u=prefs(),stamp=u.day===nowDay()?dt(Date.now()):u.day+'T12:00',owner=V();
 const d=dialog(trigger,'Add event','<form data-cal-add><label>Title<input name="name" required maxlength="100"></label>'+
  '<label class="calendar-start">Local start<input name="start" type="datetime-local" value="'+esc(stamp)+'" required></label>'+
  '<details class="calendar-category"><summary aria-label="Event category">Category: <strong>Personal</strong></summary>'+
  '<fieldset><legend class="calendar-sr-only">Event category</legend>'+categories.map((k,i)=>'<label><input type="radio" name="category" value="'+esc(k)+'"'+(!i?' checked':'')+'><span>'+esc(k)+'</span></label>').join('')+'</fieldset></details>'+
  '<div class="calendar-repeat-grid"><label>Repeat<select name="repeatUnit" data-v5-native-select><option value="">Does not repeat</option>'+
  Object.entries(repeatUnits).map(([unit,label])=>'<option value="'+unit+'">'+label+'</option>').join('')+'</select></label>'+
  '<label data-cal-repeat-every hidden><span>Every (hours)</span><input name="repeatEvery" type="number" inputmode="numeric" value="1" min="1" max="365" required disabled></label></div>'+
  '<label class="calendar-end-repeat" data-cal-end hidden><input name="limit" type="checkbox" disabled>Stop after a set number</label>'+
  '<label data-cal-count hidden>Total times, including the first<input type="number" inputmode="numeric" name="count" value="4" min="1" max="366" required disabled><small>Example: repeat weekly 4 times, then stop.</small></label>'+
  '<p role="alert" hidden></p><button type="submit" class="primary">Add event</button></form>');
 const form=d.querySelector('form'),unit=form.elements.repeatUnit,every=form.querySelector('[data-cal-repeat-every]'),end=form.querySelector('[data-cal-end]'),count=form.querySelector('[data-cal-count]');
 const updateRepeat=()=>{
  const on=!!unit.value,limited=on&&form.elements.limit.checked;
  every.hidden=end.hidden=!on;count.hidden=!limited;
  form.elements.repeatEvery.disabled=form.elements.limit.disabled=!on;form.elements.count.disabled=!limited;
  every.querySelector('span').textContent='Every ('+unit.value+'s)';
 };
 form.addEventListener('change',e=>{
  if(e.target===unit||e.target===form.elements.limit)updateRepeat();
  if(e.target.name==='category'){const category=form.querySelector('.calendar-category');category.querySelector('strong').textContent=e.target.value;category.open=false;category.querySelector('summary').focus({preventScroll:true});}
 });
 form.addEventListener('submit',e=>{
  e.preventDefault();
  if(V()!==owner)return;
  const data=formData(form);
  try{
   const name=cut(data.name,100).trim(),start=+new Date(data.start),repeatUnit=data.repeatUnit;
   if(!name||!categories.includes(data.category))throw Error('Enter an event title and category.');
   const rows=owner.eventsV5??=[];if(rows.length>=500)throw Error('Maximum 500 saved calendar events.');
   const repeat=repeatUnit?{repeatUnit,repeatEvery:Number(data.repeatEvery),...(data.limit?{count:Number(data.count)}:{})}:{intervalDays:0,count:1};
   V5Planner.eventSeries({start,...repeat},start,start);
   rows.push({id:uid(),name,start,category:data.category,...repeat});
   const day=C.civil(new Date(start));d.close();selectDate(day);
  }catch(err){const alert=form.querySelector('[role="alert"]');alert.hidden=false;alert.textContent=err.message;}
 });
}
function selectDate(day,mode){
 const t=C.read(day);if(!t)return;
 const u=prefs();u.day=day;if(C.modes.includes(mode))u.mode=mode;
 // Keep the previous calendar date preferences interoperable with saved profiles.
 Object.assign(V().ui,{day,month:t.getMonth(),year:t.getFullYear()});
 save();rerender();
}
document.addEventListener('click',e=>{
 if(!onOverview())return;
 const b=e.target.closest('button[data-cal-event],button[data-cal-mode],button[data-cal-shift],button[data-cal-tool],button[data-cal-day],button[data-cal-archive],button[data-cal-close],button[data-cal-remove],button[data-cal-hide],button[data-cal-restore]');
 if(!b)return;
 const u=prefs(),x=b.dataset,host=b.closest('dialog');
 if(host&&dialogOwner.get(host)!==V())return;
 if(x.calClose!==undefined){modal?.close();return;}
 if(x.calArchive){modal?.close();selectDate(x.calArchive,'month');return;}
 if(x.calMode){selectDate(u.day,x.calMode);document.querySelector('[data-cal-mode="'+x.calMode+'"]')?.focus({preventScroll:true});return;}
 if(x.calShift){const day=C.shift(u.day,u.mode,Number(x.calShift));selectDate(day);document.querySelector('[data-cal-shift="'+x.calShift+'"]')?.focus({preventScroll:true});return;}
 if(x.calDay){selectDate(x.calDay,'day');document.querySelector('[data-cal-mode="day"]')?.focus({preventScroll:true});return;}
 if(x.calEvent!==undefined){const entry=cache.get(V())?.rows[Number(x.calEvent)];if(entry)detail(b,entry);return;}
 if(x.calHide!==undefined){
  const entry=detailEntry.get(host);
  if(!entry)return;
  if(u.hiddenEntries.length>=500){alert('Restore an entry before hiding another.');return;}
  u.hiddenEntries.push({keys:visibilityKeys(entry),name:eventName(entry),at:entry.at,manual:entry.manual});
  modal?.close();save();rerender();focusManage();return;
 }
 if(x.calRestore!==undefined){
  const i=Number(x.calRestore);
  if(Number.isInteger(i)&&i>=0&&i<u.hiddenEntries.length){u.hiddenEntries.splice(i,1);save();rerender();refreshManage();}
  return;
 }
 if(x.calRemove){
  const rows=V().eventsV5||[],i=rows.findIndex(z=>z.id===x.calRemove);
  if(i>=0&&confirm(repeating(rows[i])?'Delete this event and all its repeats?':'Delete this event?')){
   const [deleted]=rows.splice(i,1);
   u.hiddenEntries=u.hiddenEntries.filter(entry=>entry.manual!==deleted.id);
   save();rerender();
   if(!refreshManage()){modal?.close();focusManage();}
  }
  return;
 }
 if(x.calTool==='manage'){manage(b);return;}
 if(x.calTool==='today'){selectDate(nowDay());return;}
 if(x.calTool==='archive'){archive(b);return;}
 if(x.calTool==='add'){add(b);return;}
 if(x.calTool==='roamers'){
  const {year,month}=V5RoamingCalendar.rotationAt(Date.now());
  const through=V5RoamingCalendar.forMonth(year,month).through;
  dialog(b,'Roaming legendaries','<p>Expected through <time datetime="'+through.iso+'">'+through.label+'</time>. Estimated rollover: midnight UTC on the 1st; exact game time unverified.</p>'+V5RoamingCalendar.panel(year,month,L));return;
 }
 if(x.calTool==='date'){
  const d=dialog(b,'Jump to date','<form><label>Date<input name="date" type="date" min="1970-01-01" max="9998-12-31" value="'+esc(u.day)+'" required></label><button class="primary" type="submit">Go to date</button></form>');
  d.querySelector('form').addEventListener('submit',x=>{x.preventDefault();const day=formData(x.target).date;if(C.read(day)){d.close();selectDate(day);}});
 }
});
const style=document.createElement('style');style.textContent=`
.calendar-timeline{min-width:0;overflow:hidden}.calendar-timeline h2{margin:0}.calendar-toolbar{display:grid;gap:6px}.calendar-tools,.calendar-views,.calendar-navigation{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.calendar-toolbar button,.calendar-tick button{min-height:34px;padding:3px 7px;font-size:.8rem}.calendar-views button[aria-pressed="true"]{background:var(--accent);color:var(--bg);font-weight:700}.calendar-navigation strong{font-size:.86rem;margin-inline:2px}.calendar-tip{display:block;margin:5px 0;color:var(--muted)}
.calendar-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;min-width:0}
.calendar-toolbar .calendar-roamers{display:grid;justify-items:center;gap:2px;min-width:0;min-height:44px;max-width:100%;padding:3px 5px;background:var(--input);color:var(--text);border:1px solid var(--border);border-radius:8px;line-height:1.08}
.calendar-roamer-pair{display:flex;align-items:center;justify-content:center;gap:5px}
.calendar-roamer-entry{display:inline-flex;align-items:center;gap:1px;white-space:nowrap;font-size:clamp(.61rem,2.9vw,.75rem)}
.calendar-roamer-icon{display:grid;place-items:center;width:clamp(16px,5.6vw,22px);height:20px;overflow:hidden}
.calendar-roamer-icon .tracker-dex-icon,.calendar-roamer-icon img,.calendar-roamer-icon canvas,.calendar-roamer-icon svg{width:100%;height:100%;object-fit:contain}
.calendar-roamer-clock{display:flex;align-items:center;justify-content:center;gap:4px;color:var(--muted);white-space:nowrap;font-size:clamp(.59rem,2.7vw,.7rem)}
.calendar-roamer-clock strong{color:var(--accent);font-weight:750;font-variant-numeric:tabular-nums}
.calendar-scroll{overflow:clip;border:1px solid var(--border);border-radius:8px;max-width:100%;background:var(--input)}.calendar-axis{width:100%;position:relative;isolation:isolate;padding-bottom:4px}.calendar-ticks{height:37px;border-bottom:1px solid var(--border)}
.calendar-tick{position:absolute;top:0;bottom:0;border-left:1px solid var(--border);pointer-events:none;min-width:0}.calendar-tick>button,.calendar-tick>span{white-space:nowrap;display:inline-flex;align-items:center;min-height:34px;border:0;border-radius:0;padding:0 4px;color:var(--text);background:transparent;pointer-events:auto;font-size:.74rem}
[data-calendar-view="day"] .calendar-tick:not([data-cal-day-start])>span{transform:translateX(-50%)}
.calendar-day-end{position:absolute;right:0;top:0;bottom:0;border-right:1px solid var(--border);pointer-events:none}
.calendar-day-end span{display:flex;align-items:center;min-height:34px;padding:0 5px;white-space:nowrap;font-size:.74rem;color:var(--muted)}
[data-calendar-view="month"] .calendar-tick{width:calc(100% / var(--cal-days))}
[data-calendar-view="month"] .calendar-tick button{display:grid;place-items:center;width:100%;padding:0;font-size:.73rem}
[data-calendar-view="month"] .calendar-tick button[aria-current="date"]{color:var(--accent);background:var(--panel)}
@media(max-width:800px){
 [data-calendar-view="day"] .calendar-tick:not([data-cal-major])>span,[data-calendar-view="month"] .calendar-tick:not([data-cal-major])>button{display:none}
 [data-calendar-view="month"] .calendar-tick:not([data-cal-major]){border-color:transparent}
 [data-calendar-view="month"] .calendar-tick[data-cal-major]:not(:last-child) button{width:32px;min-width:32px}
 [data-calendar-view="month"] .calendar-tick:last-child button{position:absolute;right:0;width:32px;min-width:32px}
 [data-calendar-view="day"] .calendar-tick>span,.calendar-day-end span{font-size:.69rem}
}
[data-calendar-view="week"] .calendar-tick{width:calc(100% / 7)}
[data-calendar-view="week"] .calendar-tick button{display:grid;place-content:center;gap:0;width:100%;min-width:0;padding:2px 0;font-size:clamp(.64rem,2.55vw,.78rem);line-height:1.15;touch-action:manipulation;text-align:center}
[data-calendar-view="week"] .calendar-tick button[aria-current="date"]{color:var(--accent);background:var(--panel)}
.calendar-now{position:absolute;top:37px;bottom:0;border-left:2px solid var(--accent);opacity:.85;pointer-events:none}.calendar-track{position:relative;margin:4px 0}.calendar-track h3{display:table;margin:0 0 2px 4px;background:var(--input);border-radius:4px;padding:0 3px;color:var(--muted);font-size:.7rem}.calendar-lane{height:calc(var(--cal-rows) * 39px);position:relative}
.calendar-block{box-sizing:border-box;position:absolute;display:block;text-align:left;height:35px;min-height:35px;min-width:0;border:1px solid #ffffff38;background:var(--block,#365473);color:#fff;overflow:visible;padding:2px 5px;border-radius:6px;line-height:1.06}
.calendar-block-label{display:block;width:min(100%,214px);overflow:hidden}.calendar-block b,.calendar-block small{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.calendar-block b{font-size:.73rem}.calendar-block small{font-size:.6rem;color:#f3f5ff}.calendar-point{position:absolute;top:0;width:5px;height:2px;background:#fff}
.calendar-track[data-cal-track="seasonal"]{--block:#70409a}.calendar-track[data-cal-track="sighting"]{--block:#994264}
.calendar-track[data-cal-track="raid"]{--block:#a13545}.calendar-track[data-cal-track="reset"]{--block:#8b580f}.calendar-track[data-cal-track="farming"]{--block:#256947}.calendar-track[data-cal-track="breeding"]{--block:#554e9b}.calendar-no-items{padding:6px}
.calendar-timeline-dialog{width:min(calc(100% - 14px),420px);max-width:none;max-height:85dvh;inset:0;margin:auto;overflow-x:hidden;overflow-y:auto;box-sizing:border-box;color:var(--text);background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:10px}
@media(max-width:390px){.calendar-navigation{display:grid;grid-template-columns:36px minmax(0,1fr) 36px;grid-template-areas:"prev title next" "actions actions actions"}.calendar-navigation>[data-cal-shift="-1"]{grid-area:prev}.calendar-navigation>strong{grid-area:title;text-align:center}.calendar-navigation>[data-cal-shift="1"]{grid-area:next}.calendar-date-actions{grid-area:actions}}
.calendar-date-actions{display:flex;gap:4px;align-items:center}
.calendar-timeline-dialog::backdrop{background:#071017c9}.calendar-timeline-dialog header{display:flex;align-items:start;justify-content:space-between;position:static;gap:7px;background:none;border:0;padding:0}.calendar-timeline-dialog h3{margin:0;font-size:1rem}.calendar-timeline-dialog header button{min-height:34px;padding:3px 7px}.calendar-timeline-dialog p{margin:7px 0;font-size:.84rem}.calendar-event-kind{color:var(--muted)}.calendar-event-links a{display:inline-block}.calendar-timeline-dialog form,.calendar-timeline-dialog label{display:grid;min-width:0;gap:4px;font-size:.8rem}.calendar-timeline-dialog form,.calendar-timeline-dialog label{grid-template-columns:minmax(0,1fr)}.calendar-timeline-dialog form{gap:8px}.calendar-timeline-dialog input,.calendar-timeline-dialog select{width:100%;min-width:0;font-size:16px}.calendar-manage-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.calendar-timeline-dialog [data-cal-manage] fieldset{min-inline-size:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0}.calendar-timeline-dialog .calendar-manage-check{display:flex;align-items:center;gap:5px}.calendar-timeline-dialog .calendar-manage-check input{width:auto}.calendar-manage-row{display:flex;align-items:center;justify-content:space-between;gap:5px;margin:6px 0}.calendar-manage-row div{min-width:0;overflow-wrap:anywhere}.calendar-manage-row small{display:block;color:var(--muted)}
.calendar-timeline-dialog [hidden]{display:none!important}
.calendar-timeline-dialog input,.calendar-timeline-dialog select{box-sizing:border-box;min-inline-size:0;max-inline-size:100%;margin:0}
.calendar-timeline-dialog input:is([type="date"],[type="datetime-local"]){display:block;min-height:42px;-webkit-appearance:none;appearance:none;overflow:hidden;text-overflow:ellipsis}
.calendar-timeline-dialog input::-webkit-date-and-time-value{text-align:left;min-height:1.2em;margin:0;overflow:hidden;text-overflow:ellipsis}
.calendar-timeline-dialog input::-webkit-datetime-edit{max-width:100%;overflow:hidden}
.calendar-category{margin:0;padding:0;border:0;background:transparent}
.calendar-category summary{padding:8px 10px;border:1px solid var(--border);border-radius:8px;background:var(--input);cursor:pointer;font-size:.86rem}
.calendar-category fieldset{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;min-inline-size:0;margin:5px 0 0;padding:0;border:0}
.calendar-category fieldset label{position:relative}.calendar-category input[type=radio]{position:absolute;inset:0;opacity:0;height:100%;cursor:pointer}
.calendar-category fieldset span{padding:7px 2px;text-align:center;border:1px solid var(--border);border-radius:6px;overflow-wrap:anywhere}
.calendar-category input:checked+span{color:var(--accent);border-color:var(--accent)}.calendar-category input:focus-visible+span{outline:2px solid var(--text)}
.calendar-sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.calendar-repeat-grid{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:6px}
.calendar-repeat-grid>label:only-child,.calendar-repeat-grid:has([data-cal-repeat-every][hidden])>label:first-child{grid-column:1/-1}
.calendar-timeline-dialog .calendar-end-repeat{display:flex;align-items:center;gap:6px}.calendar-end-repeat input{width:auto;min-height:0}

/* Sightings are readable without opening a separate page or implying an active window. */
[data-cal-sighting="alpha"]{--sighting-ink:#914366}[data-cal-sighting="swarm"]{--sighting-ink:#53509a}[data-cal-sighting="pheno"]{--sighting-ink:#176965}[data-cal-sighting="rotation"]{--sighting-ink:#754963}
.calendar-block[data-cal-sighting]{--block:var(--sighting-ink,#726080)}
.cal-sighting-detail{min-width:0;margin:8px 0 0;border:1px solid var(--border);border-inline-start:3px solid var(--sighting-ink,#726080);border-radius:8px;padding:7px 9px;background:var(--input);overflow-wrap:anywhere}
.cal-sighting-detail .calendar-event-kind,.cal-sighting-detail .cal-sighting-status{font-size:.74rem;margin:0 0 4px}.cal-sighting-detail .cal-sighting-status{color:var(--muted)}
.cal-sighting-detail .cal-sighting-location{font-weight:750;font-size:.95rem;margin:0 0 4px}
.cal-sighting-times,.cal-sighting-facts{display:grid;gap:4px;margin:6px 0}.cal-sighting-times{grid-template-columns:repeat(2,minmax(0,1fr))}
.cal-sighting-times>div,.cal-sighting-facts>div{padding:4px 6px;border:1px solid var(--border);border-radius:5px;min-width:0}
.cal-sighting-detail dt{font-size:.7rem;color:var(--muted)}.cal-sighting-detail dd{margin:0;font-size:.8rem;line-height:1.25}
.cal-sighting-extra{padding:5px 0;margin:0;border:0;background:transparent;font-size:.8rem}.cal-sighting-extra img{display:block;max-width:100%;max-height:190px;object-fit:contain}

.calendar-season-this-year{margin-block:5px}.calendar-season-row{display:flex;align-items:center;justify-content:space-between;gap:7px;padding:6px 0;border-bottom:1px solid var(--border)}
.calendar-season-row>div{min-width:0}.calendar-season-row b,.calendar-season-row small{display:block}.calendar-season-row small{font-size:.72rem;color:var(--muted)}
.calendar-season-row button,.calendar-season-tba{flex:none;white-space:nowrap;min-height:36px;font-size:.76rem;padding:4px 6px}
.calendar-season-tba{display:grid;place-items:center;color:var(--muted);font-weight:700}

`;document.head.append(style);
const host=document.getElementById('v5OverviewCalendar');
// Update the mounted time marker only, without rebuilding the calendar or dialogs.
function updateNowMarker(marker,p,now){
 if(!marker||!p)return;
 const visible=now>=p.start&&now<p.end;
 marker.hidden=!visible;
 if(visible){const left=axisOffset(p,C.position(p,now));if(marker.style.left!==left)marker.style.left=left}
}
V5VisibleTicker.add(15000,now=>{
 if(document.hidden||host.hidden||!onOverview())return;
 updateNowMarker(host.querySelector('.calendar-now'),cache.get(V())?.period,now);
});
const previousRender=window.render;
window.render=function(){
 previousRender.apply(this,arguments);
 const shown=onOverview();
 host.hidden=!shown;
 if(shown)host.innerHTML=render();
 else {
  if(modal?.open)modal.close();
  if(host.firstChild)host.replaceChildren();
 }
};
})();
