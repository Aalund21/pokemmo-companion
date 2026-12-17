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
const regions=[
 {region:'Kanto',unlock:'Earn 8 Kanto badges',source:'https://forums.pokemmo.com/index.php?/topic/173051-changelog-pokemmo-holiday-special-2023/'},
 {region:'Johto',unlock:'Defeat Ho-Oh in the Johto storyline',source:'https://forums.pokemmo.com/index.php?/topic/159797-pokemmo-heartgoldsoulsilver-12082023/&do=findComment&comment=2025042'}
];
function speciesReference(name){
 const i=cycle.find(row=>row.includes(name))?.indexOf(name);
 if(i==null||!regions[i])return null;
 return {...regions[i],species:name,faq};
}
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
  {id:'roamer:kanto:'+key,region:'Kanto',species:bird,unlock:regions[0].unlock},
  {id:'roamer:johto:'+key,region:'Johto',species:beast,unlock:regions[1].unlock}
 ]};
}
function panel(year,month,L){
 const v=forMonth(year,month);
 return '<div data-roaming-calendar-month="'+v.key+'"><p><b>'+v.label+'</b> · expected from the published monthly cycle</p>'+v.rows.map(x=>'<div class="vrow"><div><b>'+x.region+' · '+x.species+'</b><small>'+x.unlock+'</small></div></div>').join('')+
 '<p><b>Only one of the three Kanto birds and one of the three Johto beasts are available each month.</b> The other two in each region are out of rotation. You can catch the listed legendary once per character in each region that month.</p>'+
 '<p>Exact rollover time is not verified. This is a reference, not a live sighting, reminder, or record of a catch.</p><p>'+L(guide,'Legendary guide')+' · '+L(faq,'Roaming FAQ')+'</p></div>';
}
function calendarHeader(year,month,icons,now=Date.now()){
 const v=forMonth(year,month),until=boundaryEstimate(year,month);
 return '<button type="button" class="calendar-roamers" data-dashboard-roamers="'+v.key+'" data-cal-tool="roamers" aria-haspopup="dialog" aria-label="Roaming legendaries: '+v.rows.map(x=>x.species+' in '+x.region).join(' and ')+'">'+
  '<span class="calendar-roamer-pair">'+v.rows.map(x=>'<span class="calendar-roamer-entry" data-roamer-region="'+x.region+'"><span class="calendar-roamer-icon" aria-hidden="true">'+icons(x.species)+'</span><b>'+x.species+'</b></span>').join('')+'</span>'+
  (until!==null?'<span class="calendar-roamer-clock"><span>Est. reset</span> <strong data-roamer-rollover="'+until+'" title="Estimated: midnight UTC on the first of the month">'+remaining(until,now)+'</strong></span>':'')+'</button>';
}
return {speciesReference,forMonth,panel,calendarHeader,boundaryEstimate,remaining,rotationAt,estimateSource};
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

if(typeof document!=='undefined'&&typeof updateClocks==='function'){
 const oldUpdate=updateClocks;
 let refreshingRotation=false;
 updateClocks=function(){
  const expired=oldUpdate.apply(this,arguments);
  const now=Date.now();let crossed=false;
  for(const el of document.querySelectorAll('[data-roamer-rollover]')){
   const end=Number(el.dataset.roamerRollover);
   if(end<=now)crossed=true;
   const text=V5RoamingCalendar.remaining(end,now);
   if(el.textContent!==text)el.textContent=text;
  }
  // The calendar is a sibling of #content and is replaced after the main render
  // calls updateClocks again. Do not recursively refresh that preceding header.
  if(crossed&&!refreshingRotation&&typeof sub!=='undefined'&&sub==='Overview'&&canRefreshClocks()){
   refreshingRotation=true;
   try{rerender()}finally{refreshingRotation=false}
   return null;
  }
  return expired;
 };

}
