/* Offline PokeMMO clock companion. No server, game client or profile access. */
const V5WorldClock=(()=>{
 'use strict';
 // Standard monthly cycle: https://pikammo.fr/Pokemmo/en/guide/saisons
 const ordinary=['Spring','Summer','Autumn','Winter'];
 // Dated staff override only; do not predict a future Shiny Wars.
 // https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/
 const eventStart=Date.UTC(2026,7,1),eventEnd=Date.UTC(2026,7,29),week=7*86400000;
 const eventSeasons=['Summer','Autumn','Winter','Spring'];
 const compactPages=new Set(['Route library','Locations','Map atlas','Guide','Regions','Hunting resources','EV locations','Encounters']);
 function seasonAt(now){
  if(now>=eventStart&&now<eventEnd)return {season:eventSeasons[Math.floor((now-eventStart)/week)],source:'Shiny Wars 2026'};
  return {season:ordinary[new Date(now).getUTCMonth()%ordinary.length],source:'monthly estimate'};
 }
 function label(now){
  const s=seasonAt(now);
  return 'Season: '+s.season+' ('+s.source+')';
 }
 function paint(container,page,readClock,now=Date.now()){
  const home=page==='Overview',compact=compactPages.has(page);
  if(!container||(!home&&!compact))return;
  let host=home?container.querySelector('#gameClock')?.parentElement:container.querySelector('[data-v5-clock-strip]');
  const doc=container.ownerDocument;
  if(!host&&compact){
   host=doc.createElement('p');
   host.className='muted tiny';
   host.dataset.v5ClockStrip='';
   host.title='Calculated offline from the UTC-based game clock. Check the game HUD if an event changes the schedule.';
   host.append('In-game time: ');
   const time=doc.createElement('strong');time.dataset.v5ClockTime='';
   host.append(time,' · ');
   container.prepend(host);
  }
  if(!host)return;
  let season=host.querySelector('[data-v5-clock-season]');
  if(!season){
   season=doc.createElement(home?'small':'span');
   season.dataset.v5ClockSeason='';
   season.title='Based on the regular UTC month cycle or a documented event override. Not a live game reading.';
   host.append(season);
  }
  const text=label(now);
  if(season.textContent!==text)season.textContent=text;
  if(compact){
   const time=host.querySelector('[data-v5-clock-time]'),clock=readClock();
   if(time.textContent!==clock)time.textContent=clock;
  }
 }
 return {seasonAt,paint};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5WorldClock;
else{
 // Keep the existing dashboard clock and its single update loop.
 const updateClocksBeforeWorldSeason=updateClocks;
 updateClocks=function(){
  updateClocksBeforeWorldSeason();
  V5WorldClock.paint(content,sub,gameClock);
 };
}
