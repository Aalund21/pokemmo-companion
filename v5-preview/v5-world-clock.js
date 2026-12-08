/* Offline PokeMMO clock companion. No server, game client or profile access. */
const V5WorldClock=(()=>{
 'use strict';
 // Standard monthly cycle: https://pikammo.fr/Pokemmo/en/guide/saisons
 const ordinary=['Spring','Summer','Autumn','Winter'];
 // Dated staff override only; do not predict a future Shiny Wars.
 // https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/
 const eventStart=Date.UTC(2026,7,1),eventEnd=Date.UTC(2026,7,29),week=7*86400000;
 const eventSeasons=['Summer','Autumn','Winter','Spring'];
 function seasonAt(now){
  if(now>=eventStart&&now<eventEnd)return {season:eventSeasons[Math.floor((now-eventStart)/week)],source:'Shiny Wars 2026'};
  return {season:ordinary[new Date(now).getUTCMonth()%ordinary.length],source:'monthly estimate'};
 }
 const seasonIcons={Spring:'🌱',Summer:'☀',Autumn:'🍂',Winter:'❄'};
 function nextSeasonAt(now){
  const current=seasonAt(now).season;
  let candidate=now;
  // A documented weekly override takes precedence over the normal UTC monthly cycle.
  for(let i=0;i<4;i++){
   const d=new Date(candidate),month=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);
   const boundary=candidate>=eventStart&&candidate<eventEnd
    ?Math.min(eventEnd,eventStart+(Math.floor((candidate-eventStart)/week)+1)*week)
    :candidate<eventStart?Math.min(month,eventStart):month;
   const next=seasonAt(boundary);
   if(next.season!==current)return {...next,at:boundary};
   candidate=boundary;
  }
  return null;
 }
 const gameDayMs=6*3600000;
 function nextGameDayAt(now){return (Math.floor(now/gameDayMs)+1)*gameDayMs}
 function mountClock(hero){
  if(!hero||hero.hasAttribute('data-v5-clock-home'))return;
  const doc=hero.ownerDocument;
  const time=doc.createElement('div');time.id='gameClock';
  const countdown=doc.createElement('span');countdown.className='countdown';
  // Override the old dashboard's 27px hero countdown in the persistent compact header.
  countdown.style.fontSize='inherit';
  const make=(tag,copy)=>{const node=doc.createElement(tag);if(copy)node.textContent=copy;return node};
  const game=make('div'),local=make('div'),meta=make('div'),season=make('span'),icon=make('span'),seasonText=make('span'),nextDay=make('span');
  hero.dataset.v5ClockHome='';
  Object.assign(hero.style,{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',alignItems:'start',gap:'6px 12px',padding:'8px 10px',marginBottom:'8px',borderRadius:'12px'});
  Object.assign(time.style,{fontSize:'1.2rem',fontWeight:'750',lineHeight:'1.15',fontVariantNumeric:'tabular-nums'});
  game.append(make('small','In-game'),time);
  const localTime=make('div');localTime.dataset.v5ClockLocal='';
  localTime.title='Based on your device time zone and daylight saving settings.';
  Object.assign(localTime.style,{fontSize:'1.05rem',fontWeight:'700',lineHeight:'1.26',fontVariantNumeric:'tabular-nums'});
  local.append(make('small','Local time'),localTime);
  Object.assign(meta.style,{gridColumn:'1 / -1',display:'flex',rowGap:'2px',columnGap:'10px',flexWrap:'wrap',justifyContent:'space-between',fontSize:'.8rem',lineHeight:'1.2'});
  icon.setAttribute('aria-hidden','true');icon.dataset.v5ClockSeasonIcon='';
  seasonText.dataset.v5ClockSeason='';
  season.append(icon,seasonText);
  meta.append(season);
  nextDay.append('Next game day in ',countdown);
  meta.append(nextDay);
  hero.replaceChildren(game,local,meta);
 }
 function formatGameTime(value){
  const hit=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if(!hit)return value;
  const hour=Number(hit[1]);
  return (hour%12||12)+':'+hit[2]+(hour<12?' AM':' PM');
 }
 function formatLocalTime(now,timeZone){
  return new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',hour12:true,timeZoneName:'short',timeZone}).format(now);
 }
 let localMinute=null,localClock='';
 function readLocalTime(now){
  const minute=Math.floor(now/60000);
  // Re-read the device zone as the minute changes; do not poll location or persist a timezone.
  if(minute!==localMinute){localClock=formatLocalTime(now);localMinute=minute}
  return localClock;
 }
 function paint(host,now=Date.now()){
  if(!host)return;
  const season=host.querySelector('[data-v5-clock-season]');
  const local=host.querySelector('[data-v5-clock-local]');
  const localText=readLocalTime(now);
  if(local.textContent!==localText)local.textContent=localText;
  const current=seasonAt(now),next=nextSeasonAt(now);
  const text=current.season+(next?' → '+next.season:'');
  if(season.textContent!==text)season.textContent=text;
  const tooltip='In-game season: '+current.source+(next?'. Next change: '+new Date(next.at).toISOString().slice(0,10)+' UTC.':'')+' Not local area weather.';
  if(season.title!==tooltip)season.title=tooltip;
  const icon=host.querySelector('[data-v5-clock-season-icon]');
  const glyph=seasonIcons[current.season]+' ';
  if(icon&&icon.textContent!==glyph)icon.textContent=glyph;
 }
 return {seasonAt,nextSeasonAt,nextGameDayAt,formatGameTime,formatLocalTime,mountClock,paint};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5WorldClock;
else{
 // Keep one clock and countdown outside the section that is replaced on navigation.
 const appClock=document.getElementById('v5AppClock');
 V5WorldClock.mountClock(appClock);
 const nextGameDayCountdown=appClock?.querySelector('.countdown');
 const readGameClockBeforeAmPm=gameClock;
 gameClock=function(){return V5WorldClock.formatGameTime(readGameClockBeforeAmPm())};
 const updateClocksBeforeWorldSeason=updateClocks;
 updateClocks=function(){
  const now=Date.now(),target=String(V5WorldClock.nextGameDayAt(now));
  if(nextGameDayCountdown&&nextGameDayCountdown.dataset.countdown!==target)nextGameDayCountdown.dataset.countdown=target;
  const expired=updateClocksBeforeWorldSeason();
  V5WorldClock.paint(appClock,now);
  return expired;
 };
}
