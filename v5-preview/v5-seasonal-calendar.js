/* Staff-dated PokeMMO seasonal reference. Not a live feed or a personal calendar. */
(function () {
'use strict';

const forum = 'https://forums.pokemmo.com/index.php?/topic/';
const official = 'https://pokemmo.com/en/';
const index = forum + '187236-index-past-pok%C3%A9mmo-events/';
const checked = '2027-01-01';
const halloween = 'Pumpking, Pumpcat, Wisps and seasonal Alpha encounters';
const christmas = 'Lost Presents and seasonal raids';
const lunar = 'Abundant Shrine, swarms, Zodiac Masters and separate raids for Shaymin';
const history = Object.freeze([
  { name:'Christmas 2026', start:'2026-12-25', end:'2027-01-08', claimEnd:'2027-01-11', claimDateOnly:true, claim:'Three additional days to return remaining Lost Presents and eligible Holiday Swarm catches after the Holiday Charm expires. January 9–11 is an approximate calendar window; check availability in game and turn in early. Costumed swarm catches are not eligible. No extension of raids, shiny bonuses or other event gameplay.', source:'202376-changelog-xmas-2026/', activities:'Find Lost Presents, catch Holiday Swarms for Elfbots, finish all 12 holiday raids for Wish Tags, and play Xmas Randoms for rewards. Wild shiny rate is 15% higher during the event and stacks with normal charms and Donator Status; eggs and other non-wild methods are excluded. The new 2026 Xmas Mysterious Balls also receive the 15% bonus on their own higher base rate.', note:'The December 25 release announced two parts. The holiday window ends with the Holiday Charm timer on January 8, 2027; no exact UTC cutoff or exact den locations are confirmed in this reference. Fixed-damage moves have a lower raid-boss damage cap; Hydro Pump✫ accuracy is now 100% (not ordinary Hydro Pump). Costumed Dratini, Munchlax and Snover families can appear in event balls and rarely in Holiday Swarms; the costumed swarm catches cannot be turned in to Elfbots.', update:{date:'2026-12-31',source:'202544-changelog-december-31st-2026/',summary:'Elfbot Dungeon returned on Elfbot Mountain. Clear frozen doors and floor bosses to reach the summit for Rudolph Stantler and Snow Globe particle rewards. Runs earn Xmas and Santa’s Presents according to progress and difficulty. Endless waves have a top-50 leaderboard prize of Starlight Bobble Hat and Gilded Snow Globe particle. Swarm turn-ins now accept eligible matching monsters directly from your party or PC through a three-slot picker. No separate dungeon closing time or exact entrance route is published in this update. January 1 staff follow-up: Lunar Dance may be used once per Christmas dungeon run. Although it initially displays 10 PP, the first use exhausts its PP.'}, guide:['202257-xmas-2026-the-ultimate-christmas-event-guide/', 'Community Christmas guide (work in progress)'] },
  { name:'Halloween 2026', start:'2026-11-01', end:'2026-11-13', time:'23:59', claimEnd:'2026-11-16', claim:'Unspent candy and swarm turn-ins through November 16, 2026 at 23:59 UTC.', source:'201445-changelog-halloween-2026/', activities:halloween + ', seven raids and access to Newmoon Island.', guide:['201256-halloween-2026-the-ultimate-halloween-event-guide/', 'Community Halloween guide'] },
  { name:'Lunar New Year 2026', start:'2026-02-18', end:'2026-03-06', claim:'Three days after the event to return remaining swarm Pokémon.', source:'196308-changelog-lunar-new-year-2026/#comment-2218184', activities:lunar + ', plus Lunar New Year Randoms.', note:'Staff extended the end from March 3 to March 6.', guide:['195845-lny-2026-the-ultimate-lunar-new-year-event-guide/', 'Community Lunar New Year guide'] },
  { name:'Christmas 2025', start:'2025-12-24', end:'2026-01-08', claim:'Three days after the event to turn in remaining Lost Presents.', source:'194932-changelog-xmas-2025/', activities:christmas + ' for Wish Tags.', guide:['194733-xmas-2025-the-ultimate-christmas-event-guide/', 'Community Christmas guide'] },
  { name:'Halloween 2025', start:'2025-11-01', end:'2025-11-14', time:'23:59', claimEnd:'2025-11-17', claim:'Unspent candy prizes through November 17, 2025 at 23:59 UTC.', source:'192933-changelog-halloween-2025/', activities:halloween + ', seven raids and access to Newmoon Island.', guide:['192700-halloween-2025-the-ultimate-halloween-event-guide/', 'Community Halloween guide'] },
  { name:'Lunar New Year 2025', start:'2025-01-29', end:'2025-02-15', source:'186517-changelog-lunar-new-year-2025/', activities:lunar + '.', guide:['186478-lny-2025-the-ultimate-lunar-new-year-event-guide/', 'Community raid and Zodiac Master guide'] },
  { name:'Christmas 2024', start:'2024-12-25', end:'2025-01-08', claim:'Three days after the event to turn in remaining Lost Presents.', source:'185480-changelog-xmas-2024/', activities:christmas + ' for Wish Tags.', guide:['185552-xmas-2024-the-ultimate-christmas-event-guide/', 'Community Christmas guide'] },
  { name:'Halloween 2024', start:'2024-10-31', end:'2024-11-14', time:'23:59', claimEnd:'2024-11-17', claim:'Unspent candy prizes through November 17, 2024 at 23:59 UTC.', source:'183739-changelog-halloween-2024/', activities:halloween + ', plus seven raids for Strange Chunks.', guide:['183757-halloween-2024-wisp-locations-and-more-community-updated/', 'Community Wisp and Pumpcat guide'] },
  { name:'Lunar New Year 2024', start:'2024-02-14', end:'2024-02-29', time:'00:00', source:'174974-changelog-lunar-new-year-2024/', activities:lunar + '. Zodiac Masters were added during the event.', guide:['187145-lny-2024-the-ultimate-lunar-new-year-event-guide/', 'Community Lunar New Year guide'] },
  { name:'Christmas 2022', start:'2022-12-26', end:'2023-01-05', time:'00:00', finish:'One extra day only to finish existing instances. Leaderboard finalized January 6, 2023 at 00:00 UTC; prizes were mailed.', source:'153339-changelog-the-pokemmo-holiday-special-2022/', activities:'Holiday co-op and leaderboard rewards.', guide:['187190-xmas-2022-the-ultimate-christmas-event-guide/', 'Community Christmas guide'] },
  { name:'Halloween 2022', start:'2022-10-31', end:'2022-11-09', time:'23:59', claim:'Two days after the event to turn in unspent candy.', source:'151186-changelog-halloween-2022-31102022/', activities:'Pumpking, candy and Wisps for seasonal Halloween Alphas.', guide:['187222-halloween-2022-the-ultimate-halloween-event-guide/', 'Community Halloween guide'] },
  { name:'Christmas 2023', start:'2023-12-25', end:'2024-01-02', claim:'Two days after the event to turn in remaining Lost Presents.', source:'173051-changelog-pokemmo-holiday-special-2023/', activities:'Lost Presents, Holiday Swarms and Kanto Articuno.', guide:['187166-xmas-2023-the-ultimate-christmas-event-guide/', 'Community Christmas guide'] },
  { name:'Halloween 2023', start:'2023-10-31', end:'2023-11-12', time:'23:59', claimEnd:'2023-11-14', claim:'Unspent candy prizes through November 14, 2023 at 23:59 UTC.', source:'165844-changelog-halloween-2023/', activities:'Pumpking, seasonal Alpha Swarms and Wisps for seasonal Alpha encounters.', guide:['187179-halloween-2023-the-ultimate-halloween-event-guide/', 'Community Halloween guide'] },
  { name:'Lunar New Year 2023', start:'2023-01-23', end:'2023-02-06', time:'00:00', finish:'Existing Abundant Shrine runs could continue until February 7, 2023 at 00:00 UTC.', source:'154271-changelog-lunar-new-year-2023/', activities:'Abundant Shrine co-op, Zodiac Tablets and mysterious pillars, and holiday swarms.', guide:['187185-lny-2023-the-ultimate-lunar-new-year-event-guide/', 'Community Lunar New Year guide'] },
  { name:'10th Anniversary 2022', start:'2022-06-24', end:'2022-07-08', time:'00:00', source:'147215-changelog-24062022-pokemmos-10th-anniversary-part-2/', activities:'One-time anniversary festival with roaming trainers, Anniversary Medallions and the event boss.', guide:['187231-anniversary-2022-the-ultimate-anniversary-event-guide/', 'Community anniversary guide'] },
].sort((a,b)=>b.start.localeCompare(a.start)).map(e=>Object.freeze({...e,...(e.guide?{guide:Object.freeze(e.guide)}:{}),...(e.update?{update:Object.freeze(e.update)}:{})})));
const watch = Object.freeze(['Christmas / Holiday Special', 'Lunar New Year', 'Halloween']);
const formatter = new Intl.DateTimeFormat('en', { timeZone:'UTC', month:'long', day:'numeric', year:'numeric' });
const dateLabel = iso => formatter.format(new Date(iso + 'T00:00:00Z'));

function forMonth(year, month, events=history) {
  if (!Number.isInteger(year) || year < 1 || year > 9999 || !Number.isInteger(month) || month < 0 || month > 11) return [];
  const key = String(year).padStart(4,'0') + '-' + String(month+1).padStart(2,'0');
  return events.flatMap(e => {
    if (e.start.slice(0,7) > key) return [];
    const lastEarningMonth = e.end.slice(0,7);
    if (lastEarningMonth >= key) return [{event:e, phase:'earning'}];
    if (e.claimEnd && e.claimEnd.slice(0,7) >= key) return [{event:e, phase:'claim-only'}];
    return [];
  });
}

const seasonalFamilies=Object.freeze([
  {label:'Lunar New Year',match:/^Lunar New Year /},
  {label:'Halloween',match:/^Halloween /},
  {label:'Holiday Special',match:/^(?:Christmas|(?:PokeMMO )?Holiday Special) /i},
]);
function currentHolidays(year,events=history,now){
  const today=typeof now==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(now)&&now.slice(0,4)===String(year)?now:null;
  return seasonalFamilies.map(({label,match})=>({
    label,editions:events.filter(e=>match.test(e.name)&&(e.start.slice(0,4)===String(year)||today&&e.start<today&&(e.claimDateOnly?e.claimEnd:e.end)>=today)),
  }));
}
function dateRange(e){return dateLabel(e.start)+' to '+dateLabel(e.end)+(e.time?' at '+e.time+' UTC':'');}
function editionBody(e,{esc,link}){
  return '<p><b>Earning window:</b> '+esc(dateRange(e))+'.</p>'+
    (e.claim?'<p><b>Claim only:</b> '+esc(e.claim)+'</p>':'')+
    (e.finish?'<p><b>Finish only:</b> '+esc(e.finish)+'</p>':'')+
    '<p>'+esc(e.activities)+(e.note?' '+esc(e.note):'')+'</p>'+
    (e.update?'<p><b>'+esc(dateLabel(e.update.date))+' update:</b> '+esc(e.update.summary)+'</p>':'')+
    '<p>'+link(forum+e.source,'Official patch notes')+(e.update?' · '+link(forum+e.update.source,'December 31 update'):'')+(e.guide?' · '+link(forum+e.guide[0],e.guide[1]):'')+'</p>';
}
const editionKey=e=>e.start+'|'+e.source;
function wikiArchive({esc,link}){
  const years=[...new Set(history.map(e=>e.start.slice(0,4)))];
  return '<p>Past editions and official dates. These do not predict future events or create Calendar entries.</p>'+
    years.map(year=>'<details data-season-year="'+year+'"><summary>'+year+'</summary>'+history.filter(e=>e.start.startsWith(year+'-')).map(e=>
      '<details data-season-edition="'+esc(editionKey(e))+'"><summary>'+esc(e.name)+'</summary>'+editionBody(e,{esc,link})+'</details>').join('')+'</details>').join('')+
    '<p>'+link(index,'Community event archive index')+'</p>';
}
function render(year, month, {esc, link}) {
  const shown = forMonth(year, month);
  const row = ({event:e, phase}) => '<li><strong>'+esc(e.name)+'</strong>'+
    (phase==='claim-only'?'<br>Earning window ended in an earlier month.':'<br>Earning window: '+esc(dateLabel(e.start)+' to '+dateLabel(e.end)+(e.time?' at '+e.time+' UTC':''))+'.')+
    (e.claim?'<br><strong>Claim only:</strong> '+esc(e.claim):'')+
    (e.finish?'<br><strong>Finish only:</strong> '+esc(e.finish):'')+
    '<br>'+esc(e.activities)+(e.note?' '+esc(e.note):'')+(e.update?'<br><strong>'+esc(dateLabel(e.update.date))+' update:</strong> '+esc(e.update.summary):'')+'<br>'+link(forum+e.source,'Official patch notes')+(e.update?' · '+link(forum+e.update.source,'December 31 update'):'')+
    (e.guide?' · '+link(forum+e.guide[0],e.guide[1]):'')+'</li>';
  const list = events => '<ul>'+events.map(row).join('')+'</ul>';
  return '<h3>Historical windows in this month</h3>'+
    (shown.length?list(shown):'<p>No verified historical event window for this month in this archive.</p>')+
    '<p class="muted">Starts are listed by the date on the release notes unless staff gave a separate start date. Times are UTC when published. Claim periods do not extend gameplay.</p>'+
    '<details><summary>Browse all verified event windows ('+history.length+')</summary>'+list(history.map(event=>({event,phase:'earning'})))+'</details>'+
    '<h3>Upcoming / watch</h3><p>No next editions with confirmed dates in this reference (checked '+dateLabel(checked)+'). These are not scheduled:</p>'+
    '<ul>'+watch.map(name=>'<li>'+esc(name)+'</li>').join('')+'</ul>'+
    '<p class="muted">Anniversary events are not assumed to recur. This archive is not exhaustive and is not live availability.</p><p>'+
    link(official,'Official PokeMMO news')+' · '+link(index,'Community archive index')+'</p>';
}

const api=Object.freeze({history,forMonth,render,watch,checked,currentHolidays,dateRange,wikiArchive,editionKey});
if (typeof module === 'object' && module.exports) module.exports=api;
else globalThis.V5SeasonalCalendar=api;
if (typeof renderers!=='undefined' && typeof moduleTabs!=='undefined') {
  const page='Seasonal event archive';
  if(!moduleTabs.Adventure.includes(page))moduleTabs.Adventure.push(page);
  renderers[page]=()=>section(page,'Historical dates and guides, separate from the Calendar.')+
    card('Dated editions',wikiArchive({esc,link:L}))+
    btn('go','Historical raid and quest guides','Adventure|Raid reference')+' '+btn('go','Back to Wiki','Adventure|Companion wiki');
  if(typeof document!=='undefined')document.addEventListener('click',e=>{
    const b=e.target.closest('[data-season-wiki]'),edition=b&&history.find(x=>editionKey(x)===b.dataset.seasonWiki);
    if(!edition)return;
    b.closest('dialog')?.close();go('Adventure',page);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(currentModule!=='Adventure'||sub!==page)return;
      const row=[...content.querySelectorAll('[data-season-edition]')].find(x=>x.dataset.seasonEdition===editionKey(edition));
      if(!row)return;
      row.closest('[data-season-year]').open=true;row.open=true;
      const summary=row.querySelector(':scope > summary');summary.focus({preventScroll:true});summary.scrollIntoView({block:'start'});
    }));
  });

}
})();
