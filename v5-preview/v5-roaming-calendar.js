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
function dashboard(year,month,icons,openCalendar){
 const v=forMonth(year,month);
 return '<div data-dashboard-roamers="'+v.key+'"><p class="dashboard-roamer-context"><small>Expected '+v.label+' rotation</small></p><div class="dashboard-roamer-grid">'+
  v.rows.map(x=>'<div class="dashboard-roamer" data-roamer-region="'+x.region+'"><span class="dashboard-roamer-icon" aria-hidden="true">'+icons(x.species)+'</span><div><b>'+x.species+' · '+x.region+'</b><small>Expected through <time datetime="'+v.through.iso+'">'+v.through.label+'</time></small></div></div>').join('')+'</div>'+
  '<div class="dashboard-roamer-footer"><small>One per region this month. Exact rollover time isn’t verified.</small>'+openCalendar+'</div></div>';
}
return {forMonth,panel,dashboard};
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
  const now=new Date();
  const icon=species=>{
   const id=names.indexOf(species)+1;
   return id&&typeof V5ArtUI!=='undefined'?V5ArtUI.trackerIcon(id,species):V5ReferenceIcons.icon('species');
  };
  return card('Roaming legendaries',V5RoamingCalendar.dashboard(now.getFullYear(),now.getMonth()+1,icon,btn('go','View calendar','Dashboard|Calendar')))+previousOverview.apply(this,arguments);
 };
}
