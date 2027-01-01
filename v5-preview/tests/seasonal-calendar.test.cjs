const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const file = path.join(__dirname, '../v5-seasonal-calendar.js');
const reference = require(file);
const {history, forMonth, render} = reference;
const esc = v => String(v).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const link = (url,label) => '<a href="'+esc(url)+'">'+esc(label)+'</a>';
const helpers = {esc,link};
const visibleMonth = (year,month) => render(year, month, helpers).split('<details>')[0];

test('all 15 indexed seasonal editions have an official source and coherent windows', () => {
  const buckets = {};
  for (const e of history) {
    const family = e.name.replace(/ \d{4}$/,'');
    buckets[family] = (buckets[family]||0)+1;
    assert.match(e.source,/^\d+-changelog-/);
    assert.match(e.start,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(e.end,/^\d{4}-\d{2}-\d{2}$/);
    assert.ok(e.start <= e.end);
    if(e.claimEnd) assert.ok(e.claimEnd>e.end);
    assert.ok(e.activities);
    assert.ok(e.guide);
  }
  assert.deepEqual(buckets,{Halloween:5,'Lunar New Year':4,Christmas:5,'10th Anniversary':1});
  assert.match(visibleMonth(2026,2), /March 6, 2026/);
  assert.match(visibleMonth(2022,6), /July 8, 2022 at 00:00 UTC/);
  assert.match(visibleMonth(2023,1), /Finish only.*February 7, 2023 at 00:00 UTC/);
  assert.match(visibleMonth(2024,10), /November 14, 2024 at 23:59 UTC.*Claim only.*November 17, 2024 at 23:59 UTC/);
});

test('month selection crosses New Year and keeps a hypothetical published later claim distinct', () => {
  assert.match(visibleMonth(2025,11), /Christmas 2025/);
  assert.match(visibleMonth(2026,0), /Christmas 2025/);
  assert.doesNotMatch(visibleMonth(2026,1), /Christmas 2025|Halloween 2026/);
  for(const [year, month] of [[2026,-1],[2026,12],[2026,1.8],[Infinity,0],[2027,11]]) assert.deepEqual(forMonth(year,month),[]);
  const e = {start:'2025-11-15', end:'2025-11-30', claimEnd:'2025-12-03'};
  assert.equal(forMonth(2025,10,[e])[0].phase,'earning');
  assert.equal(forMonth(2025,11,[e])[0].phase,'claim-only');
  assert.deepEqual(forMonth(2026,0,[e]),[]);
});

test('the unannounced watch is an editorial list, never a scheduled action', () => {
  const watch = render(2026,11,helpers).split('<h3>Upcoming / watch</h3>')[1];
  assert.match(watch,/No next editions with confirmed dates/);
  assert.match(watch,/Christmas.*Lunar New Year.*Halloween/);
  assert.match(watch,/checked January 1, 2027/);
  assert.doesNotMatch(watch.replace('(checked January 1, 2027)',''),/\b2027\b|<button|<form|data-vact|\.ics/);
});

test('current holidays do not reuse prior year dates or assume an anniversary recurs',()=>{
  const rows=reference.currentHolidays(2026);
  assert.deepEqual(rows.map(x=>[x.label,x.editions.map(e=>e.name)]),[
    ['Lunar New Year',['Lunar New Year 2026']],['Halloween',['Halloween 2026']],['Holiday Special',['Christmas 2026']],
  ]);
  assert.ok(reference.currentHolidays(2027).every(r=>r.editions.length===0));
  const announced={name:'Holiday Special 2027',start:'2027-12-23',end:'2028-01-03'};
  assert.deepEqual(reference.currentHolidays(2027,[announced])[2].editions,[announced]);
});
test('the browser loader registers the historical Wiki view without appending it to Calendar',()=>{
  const renderers={Calendar(){return 'Existing Calendar';}},moduleTabs={Adventure:[]};
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{renderers,moduleTabs,section:(t,b)=>t+b,card:(t,b)=>t+b,esc,L:link,btn:(act,name,target)=>act+name+target});
  assert.deepEqual(moduleTabs.Adventure,['Seasonal event archive']);
  assert.equal(renderers.Calendar(),'Existing Calendar');
  const wiki=renderers['Seasonal event archive']();
  assert.match(wiki,/Christmas 2025.*194932-changelog-xmas-2025/);
  assert.match(wiki,/10th Anniversary 2022/);
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const loader='<script src="v5-seasonal-calendar.js"></script>';
  assert.equal(html.split(loader).length,2);
  assert.ok(html.indexOf(loader)>html.indexOf('const renderers='));
  assert.ok(html.indexOf(loader)<html.indexOf('<script>restoreProfile()'));
});


test('Christmas 2026 official dates, precise bonus scope, and cross-year window remain source-backed',()=>{
 const e=history.find(x=>x.name==='Christmas 2026');assert(e);
 assert.equal(e.source,'202376-changelog-xmas-2026/');
 assert.equal(e.start,'2026-12-25');assert.equal(e.end,'2027-01-08');
 assert.equal(e.time,undefined);assert.equal(e.claimEnd,'2027-01-11');assert.equal(e.claimDateOnly,true);
 assert.match(e.activities,/all 12 holiday raids/);assert.match(e.activities,/15% higher/);
 assert.match(e.activities,/eggs and other non-wild methods are excluded/);
 assert.match(e.claim,/Three additional days/);assert.match(e.note,/Holiday Charm timer/);
 assert.equal(forMonth(2027,0).find(x=>x.event===e).phase,'earning');
 assert.deepEqual(reference.currentHolidays(2027,history,'2027-01-02')[2].editions,[e]);
 assert.deepEqual(reference.currentHolidays(2027,history,'2027-01-09')[2].editions,[e]);
 assert.deepEqual(reference.currentHolidays(2027,history,'2027-01-11')[2].editions,[e]);
 assert.deepEqual(reference.currentHolidays(2027,history,'2027-01-12')[2].editions,[]);
 assert.match(e.claim,/approximate calendar window/);assert.match(e.claim,/Costumed swarm catches are not eligible/);
 assert.match(visibleMonth(2027,0),/Christmas 2026/);
});


test('Christmas community walkthrough stays edition-specific and explicitly unverified',()=>{
 const e=history.find(x=>x.name==='Christmas 2026');
 assert.deepEqual(e.guide,['202257-xmas-2026-the-ultimate-christmas-event-guide/','Community Christmas guide (work in progress)']);
 const wiki=reference.wikiArchive(helpers), key=reference.editionKey(e);
 const body=wiki.split('data-season-edition="'+key+'"')[1].split('</details>')[0];
 assert.equal(body.split('202257-xmas-2026-the-ultimate-christmas-event-guide/').length,2);
 assert.ok(body.indexOf('Official patch notes')<body.indexOf('Community Christmas guide (work in progress)'));
 assert.match(body,/no exact UTC cutoff or exact den locations are confirmed/);
 assert.match(body,/Elfbot Dungeon returned on Elfbot Mountain/);
 assert.match(body,/202544-changelog-december-31st-2026/);
 assert.match(body,/Claim only:/);
 assert.deepEqual(history.find(x=>x.name==='Christmas 2025').guide,['194733-xmas-2025-the-ultimate-christmas-event-guide/','Community Christmas guide']);
});

test('December 31 update supplements the existing holiday edition; no invented dungeon end or extra window',()=>{
 const e=history.find(x=>x.name==='Christmas 2026'),update=e.update;
 assert.equal(update.date,'2026-12-31');assert.equal(update.source,'202544-changelog-december-31st-2026/');
 assert.match(update.summary,/Rudolph Stantler.*Snow Globe/);assert.match(update.summary,/top-50.*Starlight Bobble Hat.*Gilded Snow Globe/);
 assert.match(update.summary,/party or PC.*three-slot picker/);assert.match(update.summary,/No separate dungeon closing time/);assert.match(update.summary,/January 1 staff follow-up: Lunar Dance may be used once per Christmas dungeon run.*initially displays 10 PP.*first use exhausts its PP/);
 assert.equal(e.claimEnd,'2027-01-11');assert.equal(forMonth(2026,11).filter(x=>x.event===e).length,1);
 assert.match(visibleMonth(2026,11),/December 31, 2026 update:.*Elfbot Dungeon/);
 const events=require('../v5-calendar-timeline.js').seasonal(history).filter(x=>x.meta===e);
 assert.equal(events.length,2);assert.ok(events[0].links.some(([u])=>u.includes(update.source)));
});
