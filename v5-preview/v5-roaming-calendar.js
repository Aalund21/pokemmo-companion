/* Calendar reference only: no timed event, alert, capture or reservation is created. */
const V5RoamingCalendar=(function(){
'use strict';
const guide='https://forums.pokemmo.com/index.php?/topic/187603-the-ultimate-legendary-guide/';
const faq='https://forums.pokemmo.com/index.php?/topic/160729-roaming-legendaries-faq/';
const cycle=[
 ['Zapdos','Entei'],
 ['Moltres','Suicune'],
 ['Articuno','Raikou']
];
// Community reports suggest midnight UTC on the first. The exact server hour is not confirmed.
const estimateSource='https://www.reddit.com/r/pokemmo/comments/1fts5mk/';
function boundaryEstimate(year,month){
 if(!Number.isInteger(year)||year<1970||year>9998||!Number.isInteger(month)||month<1||month>12)return null;
 return Date.UTC(year,month,1);
}
function rotationAt(now){
 const d=new Date(now),year=d.getUTCFullYear(),month=d.getUTCMonth()+1;
 return {year,month,until:boundaryEstimate(year,month)};
}
function remaining(until,now){
 const s=Math.max(0,Math.ceil((until-now)/1000)),pad=n=>String(n).padStart(2,'0');
 return Math.floor(s/86400)+'d '+pad(Math.floor(s/3600)%24)+'h '+pad(Math.floor(s/60)%60)+'m '+pad(s%60)+'s';
}
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
function forMonth(year,month){
 if(!Number.isInteger(year)||year<1||year>9999||!Number.isInteger(month)||month<1||month>12)throw new RangeError('Choose a valid calendar month');
 const [bird,beast]=cycle[(month-1)%cycle.length];
 const key=String(year).padStart(4,'0')+'-'+String(month).padStart(2,'0');
 const days=[31,year%4===0&&(year%100!==0||year%400===0)?29:28,31,30,31,30,31,31,30,31,30,31][month-1];
 // Date-only reference. Do not convert the month boundary to a timestamp or countdown.
 const through={iso:key+'-'+days,label:months[month-1]+' '+days};
 return {key,label:months[month-1]+' '+year,through,kind:'monthly-reference',boundaryTime:null,sources:[guide,faq],rows:[
  {id:'roamer:kanto:'+key,region:'Kanto',species:bird,unlock:'Earn 8 Kanto badges'},
  {id:'roamer:johto:'+key,region:'Johto',species:beast,unlock:'Defeat Ho-Oh in the Johto storyline'}
 ]};
}
function panel(year,month,L){
 const v=forMonth(year,month);
 return '<div data-roaming-calendar-month="'+v.key+'"><p><b>'+v.label+'</b> · expected from the published monthly cycle</p>'+v.rows.map(x=>'<div class="vrow"><div><b>'+x.region+' · '+x.species+'</b><small>'+x.unlock+'</small></div></div>').join('')+
 '<p><b>Only one of the three Kanto birds and one of the three Johto beasts are available each month.</b> The other two in each region are out of rotation. You can catch the listed legendary once per character in each region that month.</p>'+
 '<p>Exact rollover time is not verified. This is a reference, not a live sighting, reminder, or record of a catch.</p><p>'+L(guide,'Legendary guide')+' · '+L(faq,'Roaming FAQ')+'</p></div>';
}
function dashboard(year,month,icons,openCalendar,now=Date.now()){
 const v=forMonth(year,month),until=boundaryEstimate(year,month);
 return '<div data-dashboard-roamers="'+v.key+'"><p class="dashboard-roamer-context"><small>Expected '+v.label+' rotation</small></p><div class="dashboard-roamer-grid">'+
  v.rows.map(x=>'<div class="dashboard-roamer" data-roamer-region="'+x.region+'"><span class="dashboard-roamer-icon" aria-hidden="true">'+icons(x.species)+'</span><div><b>'+x.species+' · '+x.region+'</b><small>Expected through <time datetime="'+v.through.iso+'">'+v.through.label+'</time></small></div>'+(until!==null?'<span class="dashboard-roamer-timer" data-roamer-rollover="'+until+'" title="Estimated: midnight UTC on the first of the month">'+remaining(until,now)+'</span>':'')+'</div>').join('')+'</div>'+
  '<div class="dashboard-roamer-footer"><small>One per region. Estimated rollover: midnight UTC on the 1st; exact game time unverified.</small>'+openCalendar+'</div></div>';
}
return {forMonth,panel,dashboard,boundaryEstimate,remaining,rotationAt,estimateSource};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5RoamingCalendar;
if(typeof renderers!=='undefined'&&typeof renderers.Calendar==='function'){
 const previousCalendar=renderers.Calendar;
 renderers.Calendar=function(){
  const now=new Date(),u=V().ui,y=u.year??now.getFullYear(),m=(u.month??now.getMonth())+1;
  const main=previousCalendar.apply(this,arguments);
  if(!Number.isInteger(y)||y<1||y>9999||!Number.isInteger(m)||m<1||m>12)return main;
  return main+card('Monthly roaming legendaries',V5RoamingCalendar.panel(y,m,L));
 };
}

// Scoped to the Dashboard overview. Community reports and the calendar remain separate.
if(typeof renderers!=='undefined'&&typeof renderers.Overview==='function'&&typeof btn==='function'){
 const previousOverview=renderers.Overview;
 renderers.Overview=function(){
  const now=Date.now(),rotation=V5RoamingCalendar.rotationAt(now);
  const icon=species=>{
   const id=names.indexOf(species)+1;
   return id&&typeof V5ArtUI!=='undefined'?V5ArtUI.trackerIcon(id,species):V5ReferenceIcons.icon('species');
  };
  return card('Roaming legendaries',V5RoamingCalendar.dashboard(rotation.year,rotation.month,icon,btn('go','View calendar','Dashboard|Calendar'),now))+previousOverview.apply(this,arguments);
 };
}

if(typeof document!=='undefined'&&typeof updateClocks==='function'){
 const oldUpdate=updateClocks;
 updateClocks=function(){
  oldUpdate.apply(this,arguments);
  const now=Date.now();let crossed=false;
  for(const el of document.querySelectorAll('[data-roamer-rollover]')){
   const end=Number(el.dataset.roamerRollover);
   if(end<=now)crossed=true;
   el.textContent=V5RoamingCalendar.remaining(end,now);
  }
  if(crossed&&typeof sub!=='undefined'&&sub==='Overview'&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))rerender();
 };
 const style=document.createElement('style');
 style.textContent='.dashboard-roamer{grid-template-columns:38px minmax(0,1fr) auto}.dashboard-roamer-timer{margin-inline-start:auto;flex:none;color:var(--accent);font-size:clamp(.63rem,2.45vw,.8rem);font-weight:750;font-variant-numeric:tabular-nums;white-space:nowrap}';
 document.head.append(style);
}
